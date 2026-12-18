import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/orders";
import { createAdminClient } from "@/lib/supabase/server";

// Razorpay Dashboard → Settings → Webhooks → URL: https://<your-domain>/api/razorpay/webhook
// Events: payment.captured, order.paid, transfer.processed, transfer.failed (for Route payouts to shops). Put the same secret in RAZORPAY_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "bad signature" }, { status: 400 });

  const event = JSON.parse(raw);
  const payment = event?.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    await markOrderPaid(payment.order_id, payment.id);
  }
  // Route: record when a shop's share is paid out (or fails)
  const tr = event?.payload?.transfer?.entity;
  if ((event.event === "transfer.processed" || event.event === "transfer.failed") && tr?.recipient) {
    const db = createAdminClient();
    const { data: shop } = await db.from("shops").select("id").eq("razorpay_account_id", tr.recipient).maybeSingle();
    const { data: order } = await db.from("orders").select("id").eq("razorpay_order_id", tr.source).maybeSingle();
    const { data: byPayment } = order ? { data: null } : await db.from("orders").select("id").eq("razorpay_payment_id", tr.source).maybeSingle();
    const orderId = order?.id ?? byPayment?.id;
    if (shop && orderId) {
      await db
        .from("transfers")
        .update({
          status: event.event === "transfer.processed" ? "processed" : "failed",
          razorpay_transfer_id: tr.id,
          error: tr.error?.description ?? null,
        })
        .eq("order_id", orderId)
        .eq("shop_id", shop.id);
    }
  }
  return NextResponse.json({ ok: true });
}
