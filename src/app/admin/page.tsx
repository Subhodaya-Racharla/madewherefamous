import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient, getProfile, isSupabaseConfigured } from "@/lib/supabase/server";
import { rupees } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/status";
import { isShiprocketConfigured, trackingUrl } from "@/lib/shiprocket";
import {
  addTown, bookCourier, deleteFood, deleteShop, deleteTown, saveFood, saveSettings, saveShop, saveShopProduct, saveTown,
} from "./actions";
import { ImageInput } from "@/components/image-input";
import { DeleteButton } from "@/components/confirm-button";

export const metadata = { title: "Admin — MadeWhereFamous", robots: { index: false, follow: false } };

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
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-bold text-brand">View site</Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm font-bold text-muted">Log out</button>
          </form>
        </div>
      </div>
      <nav className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        {TABS.map((x) => (
          <Link key={x} href={`/admin?tab=${x}`} className={`rounded-full px-4 py-2 text-sm font-bold capitalize ${tab === x ? "bg-brand text-white" : "bg-white"}`}>
            {x}
          </Link>
        ))}
      </nav>

      <div className="mt-5 space-y-4 pb-10">
        {tab === "orders" && <Orders />}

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
                  <label className="col-span-2 flex items-center gap-2 text-xs font-bold text-muted">
                    Packed weight (grams, for courier)
                    <input name="weight_grams" type="number" defaultValue={f?.weight_grams ?? 500} className={`${input} w-24`} />
                  </label>
                  <ImageInput current={f?.image_url} />
                  <input name="description" placeholder="Short description" defaultValue={f?.description ?? ""} className={`${input} col-span-2`} />
                  <input name="sort_order" type="number" placeholder="Order" defaultValue={f?.sort_order ?? 0} className={input} />
                  <div className="flex items-center gap-3 text-sm">
                    <label className="flex items-center gap-1"><input type="checkbox" name="visible" defaultChecked={f?.visible ?? true} /> Visible</label>
                    <label className="flex items-center gap-1"><input type="checkbox" name="in_carousel" defaultChecked={f?.in_carousel ?? true} /> Carousel</label>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className={btn}>{f ? "Save" : "Add food"}</button>
                  {f && (
                    <DeleteButton
                      action={deleteFood}
                      message={`Delete ${f.name}? If it was ever ordered, it will be hidden instead.`}
                    />
                  )}
                </div>
              </form>
            ))}
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs font-extrabold uppercase tracking-wider text-muted">Towns</p>
              {towns?.map((t) => (
                <form key={t.id} action={saveTown} className="flex gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <input name="name" defaultValue={t.name} className={input} required />
                  <input name="district" defaultValue={t.district ?? ""} placeholder="District" className={input} />
                  <button className={btn}>Save</button>
                  <DeleteButton
                    action={deleteTown}
                    label=""
                    message={`Delete ${t.name}? This only works if no food or shop uses this town.`}
                  />
                </form>
              ))}
              <form action={addTown} className="flex gap-2 border-t border-dashed border-line pt-3">
                <input name="name" placeholder="New town" className={input} required />
                <input name="district" placeholder="District" className={input} />
                <button className={btn}>Add</button>
              </form>
            </div>
          </>
        )}

        {tab === "shops" &&
          [...(shops ?? []), null].map((s) => (
            <div key={s?.id ?? "new"} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
              <form action={saveShop} className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-muted">
                  {s ? s.name : "Add a shop"}
                  {s?.shiprocket_pickup && <span className="ml-2 normal-case text-leaf">✓ courier pickup set</span>}
                  {s?.razorpay_account_id && <span className="ml-2 normal-case text-leaf">✓ auto-payout</span>}
                </p>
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
                  <input name="email" placeholder="Email (optional)" defaultValue={s?.email ?? ""} className={input} />
                  <p className="col-span-2 pt-1 text-xs font-bold text-muted">Pickup address (the courier collects from here)</p>
                  <input name="address_line" placeholder="Shop no., street, area" defaultValue={s?.address_line ?? ""} className={`${input} col-span-2`} />
                  <input name="city" placeholder="City / village" defaultValue={s?.city ?? ""} className={input} />
                  <input name="pincode" placeholder="Pincode" inputMode="numeric" defaultValue={s?.pincode ?? ""} className={input} />
                  <input name="state" placeholder="State" defaultValue={s?.state ?? "Andhra Pradesh"} className={`${input} col-span-2`} />
                  <p className="col-span-2 pt-1 text-xs font-bold text-muted">Razorpay Route linked account (shop gets paid automatically)</p>
                  <input name="razorpay_account_id" placeholder="acc_XXXXXXXXXXXX (blank = you pay the shop yourself)" defaultValue={s?.razorpay_account_id ?? ""} className={`${input} col-span-2`} />
                  <ImageInput current={s?.image_url} />
                  <textarea name="story" placeholder="Short story of the shop" defaultValue={s?.story ?? ""} className={`${input} col-span-2`} />
                  <select name="status" defaultValue={s?.status ?? "approved"} className={input}>
                    {["approved", "pending", "paused", "rejected"].map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button className={btn}>{s ? "Save shop" : "Add shop"}</button>
                  {s && (
                    <DeleteButton
                      action={deleteShop}
                      message={`Delete ${s.name}? If it has orders, it will be marked rejected instead.`}
                    />
                  )}
                </div>
              </form>
              {s && (
                <div className="border-t border-dashed border-line pt-3">
                  <p className="mb-2 text-xs font-bold text-muted">What this shop sells · shop price (what the shop gets). Clear the price and Save to remove.</p>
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
            <p className="pt-2 text-sm font-bold">Courier box size (cm)</p>
            <div className="grid grid-cols-3 gap-2">
              <input name="box_length_cm" type="number" defaultValue={settings?.box_length_cm ?? 20} className={input} aria-label="Length" />
              <input name="box_breadth_cm" type="number" defaultValue={settings?.box_breadth_cm ?? 15} className={input} aria-label="Breadth" />
              <input name="box_height_cm" type="number" defaultValue={settings?.box_height_cm ?? 10} className={input} aria-label="Height" />
            </div>
            <label className="flex items-center gap-2 pt-2 text-sm font-bold">
              <input type="checkbox" name="auto_ship" defaultChecked={settings?.auto_ship ?? true} /> Book courier automatically when an order is paid
            </label>
            <p className="text-xs text-muted">Shiprocket: {isShiprocketConfigured() ? "connected ✓" : "not connected yet"}</p>
            <button className={btn}>Save</button>
          </form>
        )}
      </div>
    </div>
  );
}

async function Orders() {
  const d = createAdminClient();
  const { data: orders } = await d
    .from("orders")
    .select("*,order_items(name,quantity),shipments(*,shops(name)),transfers(*,shops(name))")
    .neq("status", "awaiting_payment")
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(50);
  if (!orders?.length) return <p className="py-10 text-center text-sm text-muted">No paid orders yet.</p>;
  type Ship = { id: string; awb: string | null; courier: string | null; status: string; last_update: string | null; error: string | null; shops: { name: string } | null };
  type Tr = { id: string; amount: number; status: string; shops: { name: string } | null };
  return (
    <>
      {orders.map((o) => {
        const ships = (o.shipments ?? []) as Ship[];
        const trs = (o.transfers ?? []) as Tr[];
        const needsBooking = o.payment_status === "paid" && (!ships.length || ships.some((x) => !x.awb));
        return (
          <div key={o.id} className="space-y-2 rounded-2xl bg-white p-4 text-sm shadow-sm">
            <div className="flex justify-between">
              <Link href={`/orders/${o.id}`} className="font-bold">#{o.order_no}</Link>
              <span className="text-muted">{new Date(o.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
            </div>
            <p>{(o.order_items as { name: string; quantity: number }[]).map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
            <p className="text-muted">
              {o.address.receiver_name} · {o.address.receiver_phone} ·{" "}
              {[o.address.flat, o.address.area, o.address.landmark, o.address.city, o.address.state, o.address.pincode].filter(Boolean).join(", ")}
            </p>
            <p className="font-bold">
              {rupees(o.grand_total)} · {o.payment_status} · <span className="text-brand">{STATUS_LABEL[o.status] ?? o.status}</span>
            </p>
            {ships.map((x) => (
              <p key={x.id} className={`rounded-lg px-2.5 py-1.5 text-xs ${x.error ? "bg-brand/10 text-brand-dark" : "bg-sand"}`}>
                🚚 {x.shops?.name}: {x.awb ? (
                  <>
                    {x.courier} ·{" "}
                    <a className="font-bold underline" target="_blank" href={trackingUrl(x.awb)}>AWB {x.awb}</a> · {x.last_update ?? x.status}
                  </>
                ) : (
                  x.error ?? "waiting to book"
                )}
              </p>
            ))}
            {trs.map((x) => (
              <p key={x.id} className="rounded-lg bg-leaf/10 px-2.5 py-1.5 text-xs">
                💸 {x.shops?.name}: {rupees(x.amount)} ·{" "}
                {x.status === "manual" ? "pay this shop yourself (no linked account)" : x.status}
              </p>
            ))}
            {needsBooking && (
              <form action={bookCourier}>
                <input type="hidden" name="id" value={o.id} />
                <button className={btn}>{ships.length ? "Try booking courier again" : "Book courier"}</button>
              </form>
            )}
          </div>
        );
      })}
    </>
  );
}
