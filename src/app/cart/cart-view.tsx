"use client";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, MapPin, ShieldCheck } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { LocationPicker } from "@/components/location-picker";
import { deliveryFeeFor, rupees } from "@/lib/pricing";
import type { Settings } from "@/lib/types";
import { Minus, Plus } from "lucide-react";
import { rememberOrder } from "@/lib/my-orders";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void };
  }
}

export function CartView({ settings, paymentsReady }: { settings: Settings; paymentsReady: boolean }) {
  const { items, total, add, remove, address, setAddress, clear } = useCart();
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const fee = deliveryFeeFor(total, settings);
  const grand = total + fee;
  const toFree = settings.free_delivery_above - total;

  async function pay() {
    setError("");
    if (!address || !address.pincode) {
      setEditing(true);
      document.getElementById("location")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (!paymentsReady) return;
    setPaying(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ foodId: i.foodId, shopId: i.shopId ?? null, qty: i.qty })),
          address,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start payment");
      if (!window.Razorpay) throw new Error("Payment window didn't load. Check your internet and try again.");

      const rzp = new window.Razorpay({
        key: data.keyId,
        order_id: data.razorpayOrderId,
        amount: data.amount,
        currency: "INR",
        name: "MadeWhereFamous",
        description: `Order ${data.orderNo}`,
        prefill: { name: address.receiver_name, contact: address.receiver_phone },
        theme: { color: "#c8283a" },
        handler: async (r: RazorpayResponse) => {
          const v = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          });
          if (v.ok) {
            rememberOrder({ id: data.orderId, no: data.orderNo, total: grand, at: Date.now() });
            clear();
            router.push(`/orders/${data.orderId}?placed=1`);
          } else {
            setError("Payment received but not verified yet. Check My Orders in a minute.");
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on("payment.failed", () => setError("Payment failed. You can try again."));
      rzp.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPaying(false);
    }
  }

  if (!items.length) {
    return (
      <div className="px-4 py-20 text-center">
        <p className="font-display text-2xl font-semibold">Your cart is empty</p>
        <p className="mt-1 text-sm text-muted">Add some famous foods from the home page.</p>
        <Link href="/" className="mt-6 inline-block rounded-2xl bg-brand px-6 py-3 font-bold text-white">
          Browse foods
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <h1 className="font-display text-[28px] font-semibold">Cart</h1>

      {/* Address */}
      <section id="location" className="rounded-3xl bg-white p-4 shadow-sm">
        {address && address.pincode && !editing ? (
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 shrink-0 text-brand" size={20} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold">Delivering to {address.receiver_name}</p>
              <p className="text-muted">
                {[address.flat, address.area, address.landmark].filter(Boolean).join(", ")}
              </p>
              <p className="text-xs text-muted">
                {[address.city, address.state, address.pincode].filter(Boolean).join(", ") || address.map_address}
              </p>
            </div>
            <button onClick={() => setEditing(true)} className="text-sm font-extrabold text-brand">
              Change
            </button>
          </div>
        ) : (
          <>
            <p className="mb-3 font-bold">Your delivery details</p>
            <LocationPicker
              initial={address}
              onSave={(a) => {
                setAddress(a);
                setEditing(false);
              }}
            />
          </>
        )}
      </section>

      {/* Items */}
      <section className="rounded-3xl bg-white px-4 shadow-sm">
        {items.map((i) => (
          <div key={i.key} className="flex items-center gap-3 border-b border-line py-4 last:border-0">
            <div className="min-w-0 flex-1">
              <p className="font-bold leading-snug">
                {i.town} {i.name}
              </p>
              <p className="text-xs text-muted">
                {i.unit}
                {i.shopName ? ` · from ${i.shopName}` : " · best partner shop"}
              </p>
            </div>
            <div className="flex h-8 w-[84px] items-center justify-between rounded-lg border border-brand/30 text-brand">
              <button aria-label="Remove one" onClick={() => remove(i.key)} className="grid h-full w-7 place-items-center">
                <Minus size={14} strokeWidth={3} />
              </button>
              <span className="text-sm font-bold">{i.qty}</span>
              <button aria-label="Add one" onClick={() => add(i)} className="grid h-full w-7 place-items-center">
                <Plus size={14} strokeWidth={3} />
              </button>
            </div>
            <p className="w-16 text-right text-sm font-bold tabular-nums">{rupees(i.qty * i.price)}</p>
          </div>
        ))}
      </section>

      {/* Bill */}
      <section className="rounded-3xl bg-white p-4 text-sm shadow-sm">
        <p className="mb-2 font-bold">Bill details</p>
        <Row label="Item total" value={rupees(total)} />
        <Row label="Delivery fee" value={fee === 0 ? "FREE" : rupees(fee)} />
        {toFree > 0 && <p className="mt-1 text-xs font-semibold text-leaf">Add {rupees(toFree)} more for free delivery</p>}
        <div className="mt-3 flex justify-between border-t border-dashed border-line pt-3 text-base font-extrabold">
          <span>To pay</span>
          <span>{rupees(grand)}</span>
        </div>
        <p className="mt-2 flex items-center gap-1 text-xs text-muted">
          <ShieldCheck size={14} /> No extra charges. Prepaid only, secured by Razorpay.
        </p>
      </section>

      {error && <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand-dark">{error}</p>}
      {!paymentsReady && (
        <p className="rounded-xl bg-turmeric/15 p-3 text-xs text-ink">
          Preview mode: payments switch on once Supabase and Razorpay keys are added.
        </p>
      )}

      <div className="sticky bottom-[76px] z-30 -mx-4 bg-gradient-to-t from-cream via-cream to-transparent px-4 pb-2 pt-4">
        <button
          onClick={pay}
          disabled={paying || (Boolean(address) && !paymentsReady)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-[16px] font-extrabold text-white shadow-lg shadow-brand/25 disabled:opacity-50"
        >
          {paying && <Loader2 className="animate-spin" size={18} />}
          {!address ? "Add delivery details" : `Pay ${rupees(grand)}`}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-0.5 text-muted">
      <span>{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}
