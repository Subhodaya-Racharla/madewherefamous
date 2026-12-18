"use server";
import { revalidatePath } from "next/cache";
import { createAdminClient, getProfile } from "@/lib/supabase/server";

async function db() {
  const me = await getProfile();
  if (me?.role !== "admin") throw new Error("Not allowed");
  return createAdminClient();
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => {
  const n = parseInt(str(f, k), 10);
  return Number.isFinite(n) ? n : null;
};
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export async function saveFood(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  const row = {
    name: str(f, "name"),
    town_id: str(f, "town_id"),
    description: str(f, "description") || null,
    unit: str(f, "unit") || "1 box",
    customer_price: int(f, "customer_price") ?? 0,
    image_url: str(f, "image_url") || null,
    sort_order: int(f, "sort_order") ?? 0,
    visible: f.get("visible") === "on",
    in_carousel: f.get("in_carousel") === "on",
  };
  if (!row.name || !row.town_id) return;
  if (id) await d.from("famous_foods").update(row).eq("id", id);
  else await d.from("famous_foods").insert({ ...row, slug: `${slugify(row.name)}-${Date.now().toString(36)}` });
  revalidatePath("/", "layout");
}

export async function addTown(f: FormData) {
  const d = await db();
  const name = str(f, "name");
  if (name) await d.from("towns").insert({ name, district: str(f, "district") || null });
  revalidatePath("/admin");
}

export async function saveShop(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  const row = {
    name: str(f, "name"),
    owner_name: str(f, "owner_name") || null,
    phone: str(f, "phone") || null,
    town_id: str(f, "town_id"),
    story: str(f, "story") || null,
    since_year: int(f, "since_year"),
    image_url: str(f, "image_url") || null,
    upi_id: str(f, "upi_id") || null,
    status: str(f, "status") || "approved",
  };
  if (!row.name || !row.town_id) return;
  if (id) await d.from("shops").update(row).eq("id", id);
  else await d.from("shops").insert({ ...row, slug: `${slugify(row.name)}-${Date.now().toString(36)}` });
  revalidatePath("/", "layout");
}

export async function saveShopProduct(f: FormData) {
  const d = await db();
  const shop_id = str(f, "shop_id");
  const food_id = str(f, "food_id");
  const shop_price = int(f, "shop_price");
  if (!shop_id || !food_id) return;
  if (shop_price === null) {
    await d.from("shop_products").delete().eq("shop_id", shop_id).eq("food_id", food_id);
  } else {
    await d
      .from("shop_products")
      .upsert({ shop_id, food_id, shop_price, in_stock: f.get("in_stock") === "on" }, { onConflict: "shop_id,food_id" });
  }
  revalidatePath("/", "layout");
}

export async function setOrderStatus(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  const status = str(f, "status");
  const assigned_shop_id = str(f, "assigned_shop_id") || null;
  const place = str(f, "place") || null;
  const { data: before } = await d.from("orders").select("status").eq("id", id).single();
  await d.from("orders").update({ status, assigned_shop_id }).eq("id", id);
  if (before && before.status !== status) {
    await d.from("order_events").insert({ order_id: id, status, place });
  }
  revalidatePath("/admin");
}

export async function saveSettings(f: FormData) {
  const d = await db();
  await d
    .from("settings")
    .update({ delivery_fee: int(f, "delivery_fee") ?? 40, free_delivery_above: int(f, "free_delivery_above") ?? 800 })
    .eq("id", 1);
  revalidatePath("/", "layout");
}
