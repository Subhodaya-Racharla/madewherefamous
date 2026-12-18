import { createClient, getUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { OrderList, type OrderRow } from "./order-list";

export const metadata = { title: "My Orders — MadeWhereFamous" };

export default async function OrdersPage() {
  if (!isSupabaseConfigured) {
    return <p className="px-4 py-20 text-center text-sm text-muted">Orders appear here once the store is live.</p>;
  }
  // Logged-in customers see all their orders; guests see the ones placed on this phone.
  const user = await getUser();
  let serverOrders: OrderRow[] = [];
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("orders")
      .select("id,order_no,grand_total,status,created_at,order_items(name,quantity)")
      .eq("customer_id", user.id)
      .neq("status", "awaiting_payment")
      .order("created_at", { ascending: false });
    serverOrders = (data as OrderRow[]) ?? [];
  }
  return (
    <div className="px-4">
      <h1 className="font-display text-[28px] font-semibold">My Orders</h1>
      <OrderList serverOrders={serverOrders} />
    </div>
  );
}
