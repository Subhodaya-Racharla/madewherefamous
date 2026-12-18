import { NextResponse } from "next/server";
import { createAdminClient, getUser } from "@/lib/supabase/server";
import { razorpay } from "@/lib/razorpay";
import { deliveryFeeFor } from "@/lib/pricing";
import { assignShops } from "@/lib/shipping";
import type { Address } from "@/lib/types";

type InItem = { foodId: string; shopId: string | null; qty: number };

export async function POST(req: Request) {
  const user = await getUser(); // optional: guests can order without logging in

  const body = (await req.json().catch(() => null)) as { items?: InItem[]; address?: Address } | null;
  const items = (body?.items ?? []).filter((i) => i && typeof i.foodId === "string" && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 20);
  const a = body?.address;
  if (!items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  if (
    !a ||
    typeof a.lat !== "number" ||
    typeof a.lng !== "number" ||
    !a.flat?.trim() ||
    !a.receiver_name?.trim() ||
    !/^[6-9]\d{9}$/.test(a.receiver_phone ?? "") ||
    !/^[1-9]\d{5}$/.test(a.pincode ?? "") ||
    !a.area?.trim() ||
    !a.city?.trim() ||
    !a.state?.trim()
  ) {
    return NextResponse.json({ error: "Please fill your full delivery address with pincode and phone" }, { status: 400 });
  }

  const db = createAdminClient();

  // Prices always come from the database, never from the browser.
  const foodIds = [...new Set(items.map((i) => i.foodId))];
  const { data: foods, error: fErr } = await db
    .from("famous_foods")
    .select("id,name,customer_price,visible,towns(name)")
    .in("id", foodIds);
  if (fErr) return NextResponse.json({ error: "Could not load products" }, { status: 500 });

  const shopIds = [...new Set(items.map((i) => i.shopId).filter(Boolean))] as string[];
  const { data: shops } = shopIds.length
    ? await db.from("shops").select("id,status").in("id", shopIds)
    : { data: [] as { id: string; status: string }[] };

  const lines = [];
  for (const i of items) {
    const f = foods?.find((x) => x.id === i.foodId);
    if (!f || !f.visible) return NextResponse.json({ error: "An item in your cart is no longer available" }, { status: 400 });
    if (i.shopId && !shops?.find((s) => s.id === i.shopId && s.status === "approved")) {
      return NextResponse.json({ error: "A shop in your cart is not taking orders right now" }, { status: 400 });
    }
    const town = (f.towns as unknown as { name: string } | null)?.name ?? "";
    lines.push({ food_id: f.id, shop_id: i.shopId, name: `${town} ${f.name}`.trim(), unit_price: f.customer_price, quantity: i.qty });
  }

  const { data: settings } = await db.from("settings").select("delivery_fee,free_delivery_above").eq("id", 1).single();
  const itemsTotal = lines.reduce((n, l) => n + l.unit_price * l.quantity, 0);
  const fee = deliveryFeeFor(itemsTotal, settings ?? { delivery_fee: 40, free_delivery_above: 800 });
  const grand = itemsTotal + fee;

  const address = {
    lat: a.lat, lng: a.lng, map_address: String(a.map_address ?? "").slice(0, 300),
    flat: a.flat.trim().slice(0, 150), landmark: String(a.landmark ?? "").trim().slice(0, 150),
    area: a.area!.trim().slice(0, 200), city: a.city!.trim().slice(0, 80), state: a.state!.trim().slice(0, 60),
    pincode: a.pincode!,
    receiver_name: a.receiver_name.trim().slice(0, 80), receiver_phone: a.receiver_phone,
  };

  const { data: order, error: oErr } = await db
    .from("orders")
    .insert({ customer_id: user?.id ?? null, address, items_total: itemsTotal, delivery_fee: fee, grand_total: grand })
    .select("id,order_no")
    .single();
  if (oErr || !order) return NextResponse.json({ error: "Could not create order" }, { status: 500 });

  await db.from("order_items").insert(lines.map((l) => ({ ...l, order_id: order.id })));

  // Pick the shop for each item now, so the payment can be split before money moves.
  let assigned;
  try {
    assigned = await assignShops(order.id);
  } catch (e) {
    await db.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    const msg = e instanceof Error ? e.message : "";
    return NextResponse.json(
      { error: /stock/.test(msg) ? msg.replace(/^No partner shop has/, "Sorry, no shop has") : "Some items can't be ordered right now" },
      { status: 400 },
    );
  }

  // Razorpay Route: each shop with a linked account gets its share automatically; you keep the rest.
  const perShop = new Map<string, number>();
  for (const it of assigned) perShop.set(it.shop_id!, (perShop.get(it.shop_id!) ?? 0) + it.shop_price * it.quantity);
  const { data: shopAccts } = await db.from("shops").select("id,razorpay_account_id").in("id", [...perShop.keys()]);
  const transfers = [];
  for (const [shopId, amount] of perShop) {
    const acc = shopAccts?.find((x) => x.id === shopId)?.razorpay_account_id;
    await db.from("transfers").insert({ order_id: order.id, shop_id: shopId, amount, status: acc ? "scheduled" : "manual" });
    if (acc) transfers.push({ account: acc, amount: amount * 100, currency: "INR", notes: { order_no: order.order_no }, on_hold: false });
  }

  try {
    const rp = await razorpay().orders.create({
      amount: grand * 100,
      currency: "INR",
      receipt: order.order_no,
      notes: { order_id: order.id },
      ...(transfers.length ? { transfers } : {}),
    } as Parameters<ReturnType<typeof razorpay>["orders"]["create"]>[0]);
    await db.from("orders").update({ razorpay_order_id: rp.id }).eq("id", order.id);
    return NextResponse.json({
      orderId: order.id,
      orderNo: order.order_no,
      razorpayOrderId: rp.id,
      amount: rp.amount,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch {
    await db.from("orders").update({ status: "cancelled", payment_status: "failed" }).eq("id", order.id);
    return NextResponse.json({ error: "Payment service is not available right now" }, { status: 502 });
  }
}
