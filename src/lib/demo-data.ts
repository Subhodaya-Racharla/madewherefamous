import type { Food, Settings, Shop } from "./types";

// Sample catalogue used until Supabase is connected, so the site can be previewed.
export const demoFoods: Food[] = [
  { id: "f1", slug: "atreyapuram-pootharekulu-sugar", name: "Pootharekulu (Sugar & Ghee)", town: "Atreyapuram", description: "Paper-thin rice sheets layered with sugar and pure ghee.", unit: "Box of 10", price: 410, in_carousel: true, sort_order: 1 },
  { id: "f2", slug: "atreyapuram-pootharekulu-jaggery", name: "Pootharekulu (Jaggery)", town: "Atreyapuram", description: "The classic jaggery version, rich and earthy.", unit: "Box of 10", price: 430, in_carousel: false, sort_order: 2 },
  { id: "f3", slug: "atreyapuram-pootharekulu-dryfruit", name: "Pootharekulu (Dry Fruit)", town: "Atreyapuram", description: "Loaded with cashew, almond and pista.", unit: "Box of 10", price: 560, in_carousel: false, sort_order: 3 },
  { id: "f4", slug: "tapeswaram-kaja", name: "Madatha Kaja", town: "Tapeswaram", description: "Flaky, layered and soaked in sugar syrup.", unit: "500 g", price: 380, in_carousel: true, sort_order: 4 },
  { id: "f5", slug: "bandar-laddu", name: "Laddu", town: "Bandar", description: "Soft besan laddu from Machilipatnam.", unit: "500 g", price: 360, in_carousel: true, sort_order: 5 },
  { id: "f6", slug: "kakinada-kaja", name: "Kotaiah Kaja", town: "Kakinada", description: "The juicy, syrup-filled kaja Kakinada is famous for.", unit: "500 g", price: 340, in_carousel: true, sort_order: 6 },
];

export const demoShops: Shop[] = [
  { id: "s1", slug: "sample-shop-atreyapuram-1", name: "Sample Shop 1", owner_name: "Owner name", town: "Atreyapuram", story: "Sample listing. Real partner shops appear here once they register and you approve them.", since_year: 1995, rating: 4.6, food_ids: ["f1", "f2", "f3"] },
  { id: "s2", slug: "sample-shop-atreyapuram-2", name: "Sample Shop 2", owner_name: "Owner name", town: "Atreyapuram", story: "Sample listing for layout preview.", since_year: 2008, rating: 4.4, food_ids: ["f1", "f2"] },
  { id: "s3", slug: "sample-shop-tapeswaram", name: "Sample Shop 3", owner_name: "Owner name", town: "Tapeswaram", story: "Sample listing for layout preview.", since_year: 1980, rating: 4.7, food_ids: ["f4"] },
];

export const demoSettings: Settings = { delivery_fee: 40, free_delivery_above: 800 };
