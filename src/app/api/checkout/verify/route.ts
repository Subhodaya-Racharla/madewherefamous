import { NextResponse } from "next/server";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/orders";

export async function POST(req: Request) {
  // No login needed: the Razorpay signature proves the payment is genuine.
  const b = (await req.json().catch(() => null)) as
    | { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string }
    | null;
  if (!b?.razorpay_order_id || !b.razorpay_payment_id || !b.razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
  }
  if (!verifyPaymentSignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }
  const orderId = await markOrderPaid(b.razorpay_order_id, b.razorpay_payment_id);
  return NextResponse.json({ ok: true, orderId });
}
