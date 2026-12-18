import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { rupees } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/status";

export const metadata = { title: "My Orders — MadeWhereFamous" };

export default async function OrdersPage() {
  if (!isSupabaseConfigured) {
    return <p className="px-4 py-20 text-center text-sm text-muted">Orders appear here once the store is live.</p>;
  }
  const user = await getUser();
  if (!user) redirect("/login?next=/orders");
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("id,order_no,grand_total,status,payment_status,created_at,order_items(name,quantity)")
    .neq("status", "awaiting_payment")
    .order("created_at", { ascending: false });

  return (
    <div className="px-4">
      <h1 className="font-display text-[28px] font-semibold">My Orders</h1>
      <div className="mt-4 space-y-3">
        {(orders ?? []).map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-3xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-muted">#{o.order_no}</p>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${o.status === "delivered" ? "bg-leaf/15 text-leaf" : "bg-turmeric/20 text-ink"}`}>
                {STATUS_LABEL[o.status] ?? o.status}
              </span>
            </div>
            <p className="mt-2 line-clamp-1 font-bold">
              {(o.order_items as { name: string; quantity: number }[]).map((i) => `${i.quantity} × ${i.name}`).join(", ")}
            </p>
            <p className="mt-1 text-sm text-muted">
              {rupees(o.grand_total)} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </p>
          </Link>
        ))}
        {!orders?.length && <p className="py-16 text-center text-sm text-muted">No orders yet.</p>}
      </div>
    </div>
  );
}
