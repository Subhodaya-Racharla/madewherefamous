import { NextResponse } from "next/server";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Returns the status of orders saved on this phone (guests). Order ids are private random links.
export async function POST(req: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ orders: [] });
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = (Array.isArray(body?.ids) ? body!.ids : []).filter((x): x is string => typeof x === "string" && UUID.test(x)).slice(0, 50);
  if (!ids.length) return NextResponse.json({ orders: [] });
  const { data } = await createAdminClient()
    .from("orders")
    .select("id,order_no,grand_total,status,created_at,order_items(name,quantity)")
    .in("id", ids)
    .neq("status", "awaiting_payment")
    .order("created_at", { ascending: false });
  return NextResponse.json({ orders: data ?? [] });
}
