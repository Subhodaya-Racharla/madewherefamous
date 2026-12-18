import type { Settings } from "./types";

export function deliveryFeeFor(itemsTotal: number, s: Settings) {
  if (itemsTotal === 0) return 0;
  return itemsTotal >= s.free_delivery_above ? 0 : s.delivery_fee;
}

export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
