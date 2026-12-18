import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { mapCourierStatus } from "@/lib/shiprocket";
import { refreshOrderStatus } from "@/lib/shipping";

// Shiprocket → Settings → API → Webhooks: URL https://<your-site>/api/courier/updates
// and the same secret in SHIPROCKET_WEBHOOK_TOKEN (Shiprocket sends it in the x-api-key header).
// (Shiprocket rejects webhook URLs containing the word "shiprocket", hence /courier.)
export async function POST(req: Request) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN ?? "";
  const got = req.headers.get("x-api-key") ?? "";
  const ok = expected.length > 0 && got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
  if (!ok) return NextResponse.json({ ok: false }, { status: 401 });

  const p = (await req.json().catch(() => ({}))) as {
    awb?: string | number;
    current_status?: string;
    shipment_status?: string;
    scans?: { location?: string; activity?: string; date?: string; "sr-status-label"?: string }[];
  };
  const awb = p.awb ? String(p.awb) : "";
  const text = p.current_status || p.shipment_status || "";
  if (!awb || !text) return NextResponse.json({ ok: true }); // Shiprocket needs a 200 even for test pings

  const db = createAdminClient();
  const { data: ship } = await db.from("shipments").select("id,order_id,status").eq("awb", awb).maybeSingle();
  if (!ship) return NextResponse.json({ ok: true });

  const mapped = mapCourierStatus(text);
  const lastScan = p.scans?.at(-1);
  await db
    .from("shipments")
    .update({ status: mapped ?? ship.status, last_update: text, updated_at: new Date().toISOString() })
    .eq("id", ship.id);
  if (mapped && mapped !== ship.status && mapped !== "failed") {
    await db.from("order_events").insert({ order_id: ship.order_id, status: mapped, place: lastScan?.location ?? null, note: text });
  }
  if (mapped === "failed") {
    await db.from("order_events").insert({ order_id: ship.order_id, status: "in_transit", place: lastScan?.location ?? null, note: `Courier problem: ${text}` });
  }
  await refreshOrderStatus(ship.order_id);
  return NextResponse.json({ ok: true });
}
