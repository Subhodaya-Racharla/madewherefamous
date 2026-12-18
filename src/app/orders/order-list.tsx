"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { myOrders } from "@/lib/my-orders";
import { rupees } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/status";

export type OrderRow = {
  id: string;
  order_no: string;
  grand_total: number;
  status: string;
  created_at: string;
  order_items: { name: string; quantity: number }[];
};

export function OrderList({ serverOrders }: { serverOrders: OrderRow[] }) {
  const [phoneOrders, setPhoneOrders] = useState<OrderRow[] | null>(null);

  useEffect(() => {
    const ids = myOrders().map((o) => o.id);
    if (!ids.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhoneOrders([]);
      return;
    }
    fetch("/api/orders/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) })
      .then((r) => r.json())
      .then((d) => setPhoneOrders(d.orders ?? []))
      .catch(() => setPhoneOrders([]));
  }, []);

  const seen = new Set(serverOrders.map((o) => o.id));
  const all = [...serverOrders, ...(phoneOrders ?? []).filter((o) => !seen.has(o.id))].sort(
    (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
  );

  if (phoneOrders === null && !serverOrders.length) return <p className="py-16 text-center text-sm text-muted">Loading…</p>;
  if (!all.length) return <p className="py-16 text-center text-sm text-muted">No orders yet.</p>;

  return (
    <div className="mt-4 space-y-3">
      {all.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-muted">#{o.order_no}</p>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${o.status === "delivered" ? "bg-leaf/15 text-leaf" : "bg-turmeric/20 text-ink"}`}>
              {STATUS_LABEL[o.status] ?? o.status}
            </span>
          </div>
          <p className="mt-2 line-clamp-1 font-bold">{o.order_items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
          <p className="mt-1 text-sm text-muted">
            {rupees(o.grand_total)} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </p>
        </Link>
      ))}
    </div>
  );
}
