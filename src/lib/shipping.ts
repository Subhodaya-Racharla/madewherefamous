import { createAdminClient } from "./supabase/server";
import { addPickup, assignAwb, createShipment, isShiprocketConfigured, requestPickup } from "./shiprocket";

const PROGRESS = ["placed", "rider_assigned", "picked_up", "in_transit", "out_for_delivery", "delivered"];

type Item = { id: string; food_id: string; shop_id: string | null; name: string; unit_price: number; quantity: number };

/**
 * Gives every "any partner shop" item a shop (an approved shop that sells it and has had the fewest recent orders),
 * and records each item's shop price for the payment split.
 */
export async function assignShops(orderId: string) {
  const db = createAdminClient();
  const { data } = await db.from("order_items").select("id,food_id,shop_id,name,unit_price,quantity").eq("order_id", orderId);
  const items = (data ?? []) as Item[];
  const open = items.filter((i) => !i.shop_id);

  const { data: offers } = !open.length ? { data: [] as { shop_id: string; food_id: string }[] } : await db
    .from("shop_products")
    .select("shop_id,food_id,in_stock,shops!inner(status)")
    .in("food_id", [...new Set(open.map((i) => i.food_id))])
    .eq("in_stock", true)
    .eq("shops.status", "approved");
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const { data: recent } = await db.from("shipments").select("shop_id").gte("created_at", since);
  const load = new Map<string, number>();
  for (const r of recent ?? []) load.set(r.shop_id, (load.get(r.shop_id) ?? 0) + 1);

  for (const it of open) {
    const choices = (offers ?? []).filter((o) => o.food_id === it.food_id).map((o) => o.shop_id as string);
    if (!choices.length) throw new Error(`No partner shop has "${it.name}" in stock`);
    // prefer a shop already used in this order (one parcel), else the least busy
    const already = items.find((x) => x.shop_id && choices.includes(x.shop_id))?.shop_id;
    const pick = already ?? choices.sort((a, b) => (load.get(a) ?? 0) - (load.get(b) ?? 0))[0];
    it.shop_id = pick;
    load.set(pick, (load.get(pick) ?? 0) + 1);
    await db.from("order_items").update({ shop_id: pick }).eq("id", it.id);
  }
  // snapshot what each shop gets per unit
  const { data: prices } = await db
    .from("shop_products")
    .select("shop_id,food_id,shop_price")
    .in("shop_id", [...new Set(items.map((i) => i.shop_id!))]);
  for (const it of items) {
    const p = prices?.find((x) => x.shop_id === it.shop_id && x.food_id === it.food_id)?.shop_price;
    if (p == null) throw new Error(`No shop price set for "${it.name}" (Admin → Shops)`);
    await db.from("order_items").update({ shop_price: p }).eq("id", it.id);
    (it as Item & { shop_price?: number }).shop_price = p;
  }
  const shops = [...new Set(items.map((i) => i.shop_id))];
  if (shops.length === 1) await db.from("orders").update({ assigned_shop_id: shops[0] }).eq("id", orderId);
  return items as (Item & { shop_price: number })[];
}

/** Registers the shop's pickup address in Shiprocket the first time it ships. */
async function ensurePickup(shop: {
  id: string; slug: string; name: string; owner_name: string | null; phone: string | null; email: string | null;
  address_line: string | null; city: string | null; state: string | null; pincode: string | null; shiprocket_pickup: string | null;
}) {
  if (shop.shiprocket_pickup) return shop.shiprocket_pickup;
  const phone = (shop.phone ?? "").replace(/\D/g, "").slice(-10);
  if (!shop.address_line || !shop.city || !shop.state || !/^\d{6}$/.test(shop.pincode ?? "") || phone.length !== 10) {
    throw new Error(`Shop "${shop.name}" needs full address, city, state, pincode and phone (Admin → Shops)`);
  }
  const nickname = `MWF-${shop.slug}`.replace(/[^A-Za-z0-9-]/g, "").slice(0, 36);
  try {
    await addPickup({
      nickname,
      name: shop.owner_name || shop.name,
      email: shop.email || process.env.SHIPROCKET_EMAIL!,
      phone,
      address: shop.address_line,
      city: shop.city,
      state: shop.state,
      pincode: shop.pincode!,
    });
  } catch (e) {
    // "already exists" is fine; anything else is a real problem
    if (!/exist/i.test(String(e))) throw e;
  }
  await createAdminClient().from("shops").update({ shiprocket_pickup: nickname }).eq("id", shop.id);
  return nickname;
}

export type ShipResult = { ok: boolean; message: string };

/** Books couriers for a paid order: one shipment per shop, pickup from the shop, delivery to the customer. */
export async function shipOrder(orderId: string, { force = false } = {}): Promise<ShipResult> {
  if (!isShiprocketConfigured()) return { ok: false, message: "Shiprocket isn't connected yet" };
  const db = createAdminClient();
  const [{ data: order }, { data: settings }] = await Promise.all([
    db.from("orders").select("*,order_items(id,food_id,shop_id,name,unit_price,quantity)").eq("id", orderId).single(),
    db.from("settings").select("*").eq("id", 1).single(),
  ]);
  if (!order) return { ok: false, message: "Order not found" };
  if (order.payment_status !== "paid") return { ok: false, message: "Order isn't paid" };
  if (!force && settings && settings.auto_ship === false) return { ok: false, message: "Auto-ship is off" };

  const notes: string[] = [];
  try {
    const items = order.order_items as Item[];
    if (items.some((i) => !i.shop_id)) await assignShops(orderId);
    const { data: fresh } = await db.from("order_items").select("id,food_id,shop_id,name,unit_price,quantity").eq("order_id", orderId);
    items.splice(0, items.length, ...((fresh ?? []) as Item[]));
    const byShop = new Map<string, Item[]>();
    for (const i of items) byShop.set(i.shop_id!, [...(byShop.get(i.shop_id!) ?? []), i]);

    const { data: foods } = await db.from("famous_foods").select("id,weight_grams").in("id", items.map((i) => i.food_id));
    const a = order.address;
    let n = 0;
    for (const [shopId, shopItems] of byShop) {
      n++;
      const { data: existing } = await db.from("shipments").select("*").eq("order_id", orderId).eq("shop_id", shopId).maybeSingle();
      if (existing?.awb) continue; // already booked
      const { data: row } = existing
        ? { data: existing }
        : await db.from("shipments").insert({ order_id: orderId, shop_id: shopId }).select("*").single();
      try {
        const { data: shop } = await db.from("shops").select("*").eq("id", shopId).single();
        const pickup = await ensurePickup(shop);
        const grams =
          shopItems.reduce((g, i) => g + (foods?.find((f) => f.id === i.food_id)?.weight_grams ?? 500) * i.quantity, 0) + 100;
        const sr =
          row?.sr_shipment_id
            ? { srOrderId: row.sr_order_id, shipmentId: row.sr_shipment_id }
            : await createShipment({
                orderId: byShop.size > 1 ? `${order.order_no}-${n}` : order.order_no,
                orderDate: new Date(order.created_at),
                pickupNickname: pickup,
                customer: {
                  name: a.receiver_name,
                  phone: a.receiver_phone,
                  email: process.env.SHIPROCKET_EMAIL!,
                  address: [a.flat, a.area].filter(Boolean).join(", "),
                  address2: a.landmark ?? "",
                  city: a.city,
                  state: a.state,
                  pincode: a.pincode,
                },
                items: shopItems.map((i) => ({ name: i.name, sku: i.food_id.slice(0, 12), units: i.quantity, price: i.unit_price })),
                subTotal: shopItems.reduce((t, i) => t + i.unit_price * i.quantity, 0),
                box: {
                  length: settings?.box_length_cm ?? 20,
                  breadth: settings?.box_breadth_cm ?? 15,
                  height: settings?.box_height_cm ?? 10,
                  weightKg: Math.max(0.5, Math.round(grams / 100) / 10),
                },
              });
        await db.from("shipments").update({ sr_order_id: sr.srOrderId, sr_shipment_id: sr.shipmentId, error: null }).eq("id", row!.id);
        const { awb, courier } = await assignAwb(sr.shipmentId!);
        await requestPickup(sr.shipmentId!).catch(() => {}); // pickup can also be scheduled from the Shiprocket panel
        await db
          .from("shipments")
          .update({ awb, courier, status: "booked", last_update: "Courier booked", error: null, updated_at: new Date().toISOString() })
          .eq("id", row!.id);
        await db.from("order_events").insert({ order_id: orderId, status: "rider_assigned", place: shop.name, note: `${courier} · AWB ${awb}` });
        notes.push(`${shop.name}: ${courier} (${awb})`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await db.from("shipments").update({ status: "failed", error: msg, updated_at: new Date().toISOString() }).eq("id", row!.id);
        notes.push(msg);
      }
    }
    await refreshOrderStatus(orderId);
  } catch (e) {
    notes.push(e instanceof Error ? e.message : String(e));
  }
  const { data: ships } = await db.from("shipments").select("awb").eq("order_id", orderId);
  const ok = (ships ?? []).length > 0 && (ships ?? []).every((s) => s.awb);
  return { ok, message: notes.join(" · ") || (ok ? "Booked" : "Nothing to book") };
}

/** The order moves forward only when every parcel has reached that step. */
export async function refreshOrderStatus(orderId: string) {
  const db = createAdminClient();
  const { data: ships } = await db.from("shipments").select("status,awb").eq("order_id", orderId);
  const booked = (ships ?? []).filter((s) => s.awb);
  if (!booked.length) return;
  const step = (s: string) => (s === "booked" ? PROGRESS.indexOf("rider_assigned") : PROGRESS.indexOf(s));
  const min = Math.min(...booked.map((s) => step(s.status)).filter((i) => i >= 0));
  if (!Number.isFinite(min)) return;
  const { data: o } = await db.from("orders").select("status").eq("id", orderId).single();
  const next = PROGRESS[min];
  if (o && PROGRESS.indexOf(o.status) < min) await db.from("orders").update({ status: next }).eq("id", orderId);
}
