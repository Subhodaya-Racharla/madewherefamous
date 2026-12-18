"use client";
import { Minus, Plus } from "lucide-react";
import { useCart } from "./cart-provider";
import type { Food } from "@/lib/types";

export function AddButton({ food, shop }: { food: Food; shop?: { id: string; name: string } }) {
  const { qtyOf, add, remove } = useCart();
  const key = shop ? `${food.id}:${shop.id}` : food.id;
  const qty = qtyOf(key);

  const item = {
    key,
    foodId: food.id,
    shopId: shop?.id,
    shopName: shop?.name,
    name: food.name,
    town: food.town,
    unit: food.unit,
    price: food.price,
  };

  if (food.available === false && qty === 0) {
    return (
      <span className="grid h-9 w-24 place-items-center rounded-lg border border-line bg-white text-[11px] font-extrabold uppercase tracking-wide text-muted">
        Coming soon
      </span>
    );
  }
  if (qty === 0) {
    return (
      <button
        onClick={() => add(item)}
        className="h-9 w-24 rounded-lg border border-brand/30 bg-white text-sm font-extrabold tracking-wide text-brand shadow-sm active:scale-95 transition"
      >
        ADD
      </button>
    );
  }
  return (
    <div className="flex h-9 w-24 items-center justify-between rounded-lg bg-brand text-white shadow-sm">
      <button aria-label="Remove one" onClick={() => remove(key)} className="grid h-full w-8 place-items-center active:scale-90">
        <Minus size={16} strokeWidth={3} />
      </button>
      <span className="text-sm font-bold tabular-nums">{qty}</span>
      <button aria-label="Add one" onClick={() => add(item)} className="grid h-full w-8 place-items-center active:scale-90">
        <Plus size={16} strokeWidth={3} />
      </button>
    </div>
  );
}
