import { cache } from "react";
import { demoFoods, demoSettings, demoShops } from "./demo-data";
import { createClient, isSupabaseConfigured } from "./supabase/server";
import type { Food, Settings, Shop } from "./types";

type FoodRow = {
  id: string; slug: string; name: string; description: string | null; unit: string;
  customer_price: number; image_url: string | null; in_carousel: boolean; sort_order: number;
  towns: { name: string } | null;
};

function mapFood(r: FoodRow): Food {
  return {
    id: r.id, slug: r.slug, name: r.name, description: r.description, unit: r.unit,
    price: r.customer_price, image_url: r.image_url, in_carousel: r.in_carousel,
    sort_order: r.sort_order, town: r.towns?.name ?? "",
  };
}

export const getFoods = cache(async (): Promise<Food[]> => {
  if (!isSupabaseConfigured) return demoFoods;
  const supabase = await createClient();
  const [{ data, error }, { data: menu }] = await Promise.all([
    supabase
      .from("famous_foods")
      .select("id,slug,name,description,unit,customer_price,image_url,in_carousel,sort_order,towns(name)")
      .eq("visible", true)
      .order("sort_order"),
    supabase.from("shop_menu").select("food_id").eq("in_stock", true),
  ]);
  if (error) throw error;
  const stocked = new Set((menu ?? []).map((m) => m.food_id as string));
  return (data as unknown as FoodRow[]).map((r) => ({ ...mapFood(r), available: stocked.has(r.id) }));
});

type ShopRow = {
  id: string; slug: string; name: string; owner_name: string | null; story: string | null;
  since_year: number | null; image_url: string | null; rating: number; towns: { name: string } | null;
};

export const getShops = cache(async (): Promise<Shop[]> => {
  if (!isSupabaseConfigured) return demoShops;
  const supabase = await createClient();
  const [{ data: shops, error }, { data: menu }] = await Promise.all([
    supabase.from("shops").select("id,slug,name,owner_name,story,since_year,image_url,rating,towns(name)").eq("status", "approved").order("rating", { ascending: false }),
    supabase.from("shop_menu").select("shop_id,food_id,in_stock"),
  ]);
  if (error) throw error;
  return (shops as unknown as ShopRow[]).map((s) => ({
    id: s.id, slug: s.slug, name: s.name, owner_name: s.owner_name, story: s.story,
    since_year: s.since_year, image_url: s.image_url, rating: Number(s.rating), town: s.towns?.name ?? "",
    food_ids: (menu ?? []).filter((m) => m.shop_id === s.id && m.in_stock).map((m) => m.food_id as string),
  }));
});

export async function getShop(slug: string) {
  const shops = await getShops();
  return shops.find((s) => s.slug === slug) ?? null;
}

export async function getSettings(): Promise<Settings> {
  if (!isSupabaseConfigured) return demoSettings;
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("delivery_fee,free_delivery_above").eq("id", 1).single();
  return data ?? demoSettings;
}
