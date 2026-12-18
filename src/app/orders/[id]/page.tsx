import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { rupees } from "@/lib/pricing";
import { STATUS_STEPS, stepIndex } from "@/lib/status";
import { trackingUrl } from "@/lib/shiprocket";

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const { placed } = await searchParams;
  // The order id is a long random link, like a Swiggy tracking link, so no login is needed.
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: o } = await createAdminClient()
    .from("orders")
    .select("*,order_items(name,quantity,unit_price),order_events(status,place,created_at),shipments(awb,courier)")
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();

  const current = stepIndex(o.status);
  const events = (o.order_events as { status: string; place: string | null; created_at: string }[]) ?? [];
  const timeOf = (key: string) => {
    const e = events.filter((x) => x.status === key).at(-1);
    if (!e) return null;
    const when = new Date(e.created_at).toLocaleString("en-IN", {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
    });
    return e.place ? `${when} · ${e.place}` : when;
  };
  const ships = ((o.shipments ?? []) as { awb: string | null; courier: string | null }[]).filter((x) => x.awb);

  return (
    <div className="space-y-4 px-4">
      {placed && (
        <div className="rounded-3xl bg-leaf p-5 text-white">
          <CheckCircle2 size={32} />
          <p className="mt-2 font-display text-2xl font-semibold">Order placed!</p>
          <p className="text-sm text-white/85">We&apos;ve got it. Your famous food is being arranged from its home town.</p>
        </div>
      )}
      <div>
        <p className="text-xs font-bold text-muted">Order #{o.order_no}</p>
        <h1 className="font-display text-[26px] font-semibold">Track your order</h1>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-sm">
        {o.status === "cancelled" ? (
          <p className="font-bold text-brand">This order was cancelled.</p>
        ) : o.status === "awaiting_payment" ? (
          <p className="font-bold text-muted">Waiting for payment confirmation.</p>
        ) : (
          <ol className="relative space-y-5">
            {STATUS_STEPS.map((s, i) => {
              const done = i <= current;
              return (
                <li key={s.key} className="relative flex gap-3">
                  {i < STATUS_STEPS.length - 1 && (
                    <span className={`absolute left-[9px] top-6 h-[calc(100%+4px)] w-0.5 ${i < current ? "bg-leaf" : "bg-line"}`} />
                  )}
                  <span className={`z-10 mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 ${done ? "border-leaf bg-leaf" : "border-line bg-white"}`} />
                  <div>
                    <p className={`text-sm font-bold ${done ? "text-ink" : "text-muted"}`}>{s.label}</p>
                    {done && timeOf(s.key) && <p className="text-xs text-muted">{timeOf(s.key)}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {ships.map((x) => (
        <a
          key={x.awb}
          href={trackingUrl(x.awb!)}
          target="_blank"
          rel="noopener"
          className="flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-sm font-bold text-cream"
        >
          <span>🚚 {x.courier} · {x.awb}</span>
          <span>Live tracking ›</span>
        </a>
      ))}

      <section className="rounded-3xl bg-white p-4 text-sm shadow-sm">
        {(o.order_items as { name: string; quantity: number; unit_price: number }[]).map((i, n) => (
          <div key={n} className="flex justify-between py-1">
            <span>
              {i.quantity} × {i.name}
            </span>
            <span className="font-semibold">{rupees(i.quantity * i.unit_price)}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-dashed border-line pt-2 text-muted">
          <span>Delivery</span>
          <span>{o.delivery_fee ? rupees(o.delivery_fee) : "FREE"}</span>
        </div>
        <div className="flex justify-between pt-1 text-base font-extrabold">
          <span>Paid</span>
          <span>{rupees(o.grand_total)}</span>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-4 text-sm shadow-sm">
        <p className="font-bold">Delivering to {o.address.receiver_name}</p>
        <p className="text-muted">
          {[o.address.flat, o.address.area, o.address.landmark, o.address.city, o.address.state, o.address.pincode]
            .filter(Boolean)
            .join(", ")}
        </p>
      </section>

      <Link href="/" className="block text-center text-sm font-bold text-brand">
        Continue shopping
      </Link>
    </div>
  );
}
