import { after } from "next/server";
import { createAdminClient } from "./supabase/server";
import { shipOrder } from "./shipping";

/** Marks an order paid exactly once (safe to call from both the verify route and the webhook). */
export async function markOrderPaid(razorpayOrderId: string, paymentId: string) {
  const db = createAdminClient();
  const { data: updated } = await db
    .from("orders")
    .update({ payment_status: "paid", status: "placed", razorpay_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq("razorpay_order_id", razorpayOrderId)
    .eq("payment_status", "pending")
    .select("id")
    .maybeSingle();

  if (updated) {
    await db.from("order_events").insert({ order_id: updated.id, status: "placed", note: "Payment received" });
    // Book the courier right after we answer the customer (never delays or breaks the payment).
    after(async () => {
      try {
        await shipOrder(updated.id);
      } catch (e) {
        console.error("auto-ship failed", e);
      }
    });
  }
  const { data } = await db.from("orders").select("id").eq("razorpay_order_id", razorpayOrderId).maybeSingle();
  return data?.id ?? null;
}
