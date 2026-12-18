"use server";
import { revalidatePath } from "next/cache";
import { createAdminClient, getProfile } from "@/lib/supabase/server";
import { shipOrder } from "@/lib/shipping";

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

type DB = ReturnType<typeof createAdminClient>;
const BUCKET = "images";

/** Uploads the photo from the form (if any) and returns the new image_url; undefined = keep the old one. */
async function imageFrom(d: DB, f: FormData, folder: string): Promise<string | null | undefined> {
  const file = f.get("image_file");
  if (file instanceof File && file.size > 0) {
    await d.storage.createBucket(BUCKET, { public: true }).catch(() => {}); // no-op if it already exists
    const ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await d.storage.from(BUCKET).upload(path, file, { contentType: file.type || "image/jpeg" });
    if (error) throw new Error("Photo upload failed: " + error.message);
    return d.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }
  if (str(f, "remove_image")) return null;
  return undefined;
}

/** Deletes a stored photo when it is replaced or its item is deleted. */
async function dropImage(d: DB, url: string | null | undefined) {
  const marker = `/object/public/${BUCKET}/`;
  if (url && url.includes(marker)) await d.storage.from(BUCKET).remove([url.split(marker)[1]]);
}

export async function saveFood(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  const row = {
    name: str(f, "name"),
    town_id: str(f, "town_id"),
    description: str(f, "description") || null,
    unit: str(f, "unit") || "1 box",
    customer_price: int(f, "customer_price") ?? 0,
    sort_order: int(f, "sort_order") ?? 0,
    weight_grams: int(f, "weight_grams") ?? 500,
    visible: f.get("visible") === "on",
    in_carousel: f.get("in_carousel") === "on",
  };
  if (!row.name || !row.town_id) return;
  const image = await imageFrom(d, f, "foods");
  if (id) {
    if (image !== undefined) {
      const { data: old } = await d.from("famous_foods").select("image_url").eq("id", id).single();
      await dropImage(d, old?.image_url);
    }
    await d.from("famous_foods").update(image === undefined ? row : { ...row, image_url: image }).eq("id", id);
  } else {
    await d.from("famous_foods").insert({ ...row, image_url: image ?? null, slug: `${slugify(row.name)}-${Date.now().toString(36)}` });
  }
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
    email: str(f, "email") || null,
    address_line: str(f, "address_line") || null,
    city: str(f, "city") || null,
    state: str(f, "state") || null,
    pincode: str(f, "pincode").replace(/\D/g, "").slice(0, 6) || null,
    razorpay_account_id: str(f, "razorpay_account_id") || null,
    status: str(f, "status") || "approved",
  };
  if (!row.name || !row.town_id) return;
  const image = await imageFrom(d, f, "shops");
  if (id) {
    const { data: before } = await d.from("shops").select("address_line,city,state,pincode,phone").eq("id", id).single();
    if (
      before &&
      (before.address_line !== row.address_line || before.city !== row.city || before.state !== row.state ||
        before.pincode !== row.pincode || before.phone !== row.phone)
    ) {
      Object.assign(row, { shiprocket_pickup: null });
    }
    if (image !== undefined) {
      const { data: old } = await d.from("shops").select("image_url").eq("id", id).single();
      await dropImage(d, old?.image_url);
    }
    await d.from("shops").update(image === undefined ? row : { ...row, image_url: image }).eq("id", id);
  } else {
    await d.from("shops").insert({ ...row, image_url: image ?? null, slug: `${slugify(row.name)}-${Date.now().toString(36)}` });
  }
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

export async function bookCourier(f: FormData) {
  await db();
  const id = str(f, "id");
  if (id) await shipOrder(id, { force: true });
  revalidatePath("/admin");
}

export async function saveSettings(f: FormData) {
  const d = await db();
  await d
    .from("settings")
    .update({
      delivery_fee: int(f, "delivery_fee") ?? 40,
      free_delivery_above: int(f, "free_delivery_above") ?? 800,
      box_length_cm: int(f, "box_length_cm") ?? 20,
      box_breadth_cm: int(f, "box_breadth_cm") ?? 15,
      box_height_cm: int(f, "box_height_cm") ?? 10,
      auto_ship: f.get("auto_ship") === "on",
    })
    .eq("id", 1);
  revalidatePath("/", "layout");
}

// ───────── Delete ─────────
// Items that already appear in orders can't be removed from the database (order history needs them),
// so those are hidden instead: foods become invisible, shops become "rejected".

export async function deleteFood(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  if (!id) return;
  const { data: old } = await d.from("famous_foods").select("image_url").eq("id", id).single();
  const { error } = await d.from("famous_foods").delete().eq("id", id);
  if (error) await d.from("famous_foods").update({ visible: false, in_carousel: false }).eq("id", id);
  else await dropImage(d, old?.image_url);
  revalidatePath("/", "layout");
}

export async function deleteShop(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  if (!id) return;
  const { data: old } = await d.from("shops").select("image_url").eq("id", id).single();
  const { error } = await d.from("shops").delete().eq("id", id);
  if (error) await d.from("shops").update({ status: "rejected" }).eq("id", id);
  else await dropImage(d, old?.image_url);
  revalidatePath("/", "layout");
}

export async function deleteTown(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  if (!id) return;
  // only works when no food or shop uses this town
  await d.from("towns").delete().eq("id", id);
  revalidatePath("/admin");
}

export async function saveTown(f: FormData) {
  const d = await db();
  const id = str(f, "id");
  const name = str(f, "name");
  if (id && name) await d.from("towns").update({ name, district: str(f, "district") || null }).eq("id", id);
  revalidatePath("/", "layout");
}
