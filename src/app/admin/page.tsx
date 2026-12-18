import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient, getProfile, isSupabaseConfigured } from "@/lib/supabase/server";
import { rupees } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/status";
import { addTown, saveFood, saveSettings, saveShop, saveShopProduct, setOrderStatus } from "./actions";

export const metadata = { title: "Admin — MadeWhereFamous" };

const TABS = ["orders", "foods", "shops", "settings"] as const;
const input = "w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-brand";
const btn = "rounded-lg bg-ink px-3 py-2 text-sm font-bold text-cream";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  if (!isSupabaseConfigured) return <p className="p-6 text-sm">Connect Supabase to use the admin panel.</p>;
  const me = await getProfile();
  if (!me) redirect("/login?next=/admin");
  if (me.role !== "admin") return <p className="p-6 text-sm">This page is only for the admin.</p>;

  const { tab: t } = await searchParams;
  const tab = (TABS as readonly string[]).includes(String(t)) ? String(t) : "orders";
  const d = createAdminClient();
  const [{ data: towns }, { data: foods }, { data: shops }, { data: sp }, { data: settings }] = await Promise.all([
    d.from("towns").select("*").order("name"),
    d.from("famous_foods").select("*").order("sort_order"),
    d.from("shops").select("*").order("created_at"),
    d.from("shop_products").select("*"),
    d.from("settings").select("*").eq("id", 1).single(),
  ]);
  const townName = (id: string) => towns?.find((x) => x.id === id)?.name ?? "";

  return (
    <div className="px-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[28px] font-semibold">Admin</h1>
        <Link href="/" className="text-sm font-bold text-brand">View site</Link>
      </div>
      <nav className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {TABS.map((x) => (
          <Link key={x} href={`/admin?tab=${x}`} className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${tab === x ? "bg-brand text-white" : "bg-white"}`}>
            {x}
          </Link>
        ))}
      </nav>

      <div className="mt-5 space-y-4 pb-10">
        {tab === "orders" && <Orders shops={shops ?? []} />}

        {tab === "foods" && (
          <>
            {[...(foods ?? []), null].map((f) => (
              <form key={f?.id ?? "new"} action={saveFood} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{f ? `${townName(f.town_id)} ${f.name}` : "Add a famous food"}</p>
                <input type="hidden" name="id" defaultValue={f?.id ?? ""} />
                <div className="grid grid-cols-2 gap-2">
                  <input name="name" placeholder="Name e.g. Pootharekulu (Jaggery)" defaultValue={f?.name} className={input} required />
                  <select name="town_id" defaultValue={f?.town_id ?? ""} className={input} required>
                    <option value="">Town…</option>
                    {towns?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <input name="customer_price" type="number" placeholder="Customer price ₹" defaultValue={f?.customer_price} className={input} required />
                  <input name="unit" placeholder="Box of 10 / 500 g" defaultValue={f?.unit} className={input} />
                  <input name="image_url" placeholder="Photo URL" defaultValue={f?.image_url ?? ""} className={`${input} col-span-2`} />
                  <input name="description" placeholder="Short description" defaultValue={f?.description ?? ""} className={`${input} col-span-2`} />
                  <input name="sort_order" type="number" placeholder="Order" defaultValue={f?.sort_order ?? 0} className={input} />
                  <div className="flex items-center gap-3 text-sm">
                    <label className="flex items-center gap-1"><input type="checkbox" name="visible" defaultChecked={f?.visible ?? true} /> Visible</label>
                    <label className="flex items-center gap-1"><input type="checkbox" name="in_carousel" defaultChecked={f?.in_carousel ?? true} /> Carousel</label>
                  </div>
                </div>
                <button className={btn}>{f ? "Save" : "Add food"}</button>
              </form>
            ))}
            <form action={addTown} className="flex gap-2 rounded-2xl bg-white p-4 shadow-sm">
              <input name="name" placeholder="New town" className={input} required />
              <input name="district" placeholder="District" className={input} />
              <button className={btn}>Add</button>
            </form>
          </>
        )}

        {tab === "shops" &&
          [...(shops ?? []), null].map((s) => (
            <div key={s?.id ?? "new"} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
              <form action={saveShop} className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{s ? s.name : "Add a shop"}</p>
                <input type="hidden" name="id" defaultValue={s?.id ?? ""} />
                <div className="grid grid-cols-2 gap-2">
                  <input name="name" placeholder="Shop name" defaultValue={s?.name} className={input} required />
                  <select name="town_id" defaultValue={s?.town_id ?? ""} className={input} required>
                    <option value="">Town…</option>
                    {towns?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <input name="owner_name" placeholder="Owner name" defaultValue={s?.owner_name ?? ""} className={input} />
                  <input name="phone" placeholder="Phone" defaultValue={s?.phone ?? ""} className={input} />
                  <input name="since_year" type="number" placeholder="Since year" defaultValue={s?.since_year ?? ""} className={input} />
                  <input name="upi_id" placeholder="UPI ID" defaultValue={s?.upi_id ?? ""} className={input} />
                  <input name="image_url" placeholder="Photo URL" defaultValue={s?.image_url ?? ""} className={`${input} col-span-2`} />
                  <textarea name="story" placeholder="Short story of the shop" defaultValue={s?.story ?? ""} className={`${input} col-span-2`} />
                  <select name="status" defaultValue={s?.status ?? "approved"} className={input}>
                    {["approved", "pending", "paused", "rejected"].map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
                <button className={btn}>{s ? "Save shop" : "Add shop"}</button>
              </form>
              {s && (
                <div className="border-t border-dashed border-line pt-3">
                  <p className="mb-2 text-xs font-bold text-muted">What this shop sells · shop price (what we pay) — leave price empty to remove</p>
                  {foods?.filter((f) => f.town_id === s.town_id).map((f) => {
                    const row = sp?.find((x) => x.shop_id === s.id && x.food_id === f.id);
                    return (
                      <form key={f.id} action={saveShopProduct} className="mb-1.5 flex items-center gap-2 text-sm">
                        <input type="hidden" name="shop_id" value={s.id} />
                        <input type="hidden" name="food_id" value={f.id} />
                        <span className="min-w-0 flex-1 truncate">{f.name}</span>
                        <input name="shop_price" type="number" placeholder="₹" defaultValue={row?.shop_price ?? ""} className={`${input} w-20`} />
                        <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="in_stock" defaultChecked={row?.in_stock ?? true} /> Stock</label>
                        {row && <span className="w-14 text-right text-xs font-bold text-leaf">+{rupees(f.customer_price - row.shop_price)}</span>}
                        <button className="rounded-md bg-sand px-2 py-1.5 text-xs font-bold">Save</button>
                      </form>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

        {tab === "settings" && (
          <form action={saveSettings} className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            <label className="block text-sm font-bold">Delivery fee (₹)
              <input name="delivery_fee" type="number" defaultValue={settings?.delivery_fee} className={input} />
            </label>
            <label className="block text-sm font-bold">Free delivery above (₹)
              <input name="free_delivery_above" type="number" defaultValue={settings?.free_delivery_above} className={input} />
            </label>
            <button className={btn}>Save</button>
          </form>
        )}
      </div>
    </div>
  );
}

async function Orders({ shops }: { shops: { id: string; name: string }[] }) {
  const d = createAdminClient();
  const { data: orders } = await d
    .from("orders")
    .select("*,order_items(name,quantity,shop_id)")
    .neq("status", "awaiting_payment")
    .order("created_at", { ascending: false })
    .limit(50);
  if (!orders?.length) return <p className="py-10 text-center text-sm text-muted">No paid orders yet.</p>;
  return (
    <>
      {orders.map((o) => (
        <form key={o.id} action={setOrderStatus} className="space-y-2 rounded-2xl bg-white p-4 text-sm shadow-sm">
          <input type="hidden" name="id" value={o.id} />
          <div className="flex justify-between">
            <b>#{o.order_no}</b>
            <span className="text-muted">{new Date(o.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
          </div>
          <p>{(o.order_items as { name: string; quantity: number }[]).map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
          <p className="text-muted">
            {o.address.receiver_name} · {o.address.receiver_phone} · {o.address.flat}, {o.address.landmark}{" "}
            <a className="font-bold text-brand" target="_blank" href={`https://www.google.com/maps/search/?api=1&query=${o.address.lat},${o.address.lng}`}>Map</a>
          </p>
          <p className="font-bold">{rupees(o.grand_total)} · {o.payment_status}</p>
          <div className="grid grid-cols-2 gap-2">
            <select name="status" defaultValue={o.status} className={input}>
              {Object.entries(STATUS_LABEL).filter(([k]) => k !== "awaiting_payment").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select name="assigned_shop_id" defaultValue={o.assigned_shop_id ?? ""} className={input}>
              <option value="">Assign shop…</option>
              {shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input name="place" placeholder="Place (e.g. Ravulapalem)" className={input} />
            <button className={btn}>Update</button>
          </div>
        </form>
      ))}
    </>
  );
}
