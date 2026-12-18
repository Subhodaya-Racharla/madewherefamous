"use client";
// Orders placed on this phone, so guests can find them again without logging in.
export type SavedOrder = { id: string; no: string; total: number; at: number };
const KEY = "mwf-orders";

export function myOrders(): SavedOrder[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function rememberOrder(o: SavedOrder) {
  try {
    const list = [o, ...myOrders().filter((x) => x.id !== o.id)].slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
}
