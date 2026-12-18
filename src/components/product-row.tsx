import { AddButton } from "./add-button";
import { FoodArt } from "./food-art";
import { rupees } from "@/lib/pricing";
import type { Food } from "@/lib/types";

export function ProductRow({ food, shop }: { food: Food; shop?: { id: string; name: string } }) {
  return (
    <div className="flex gap-4 border-b border-line py-4 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{food.town}</p>
        <h3 className="mt-0.5 text-[17px] font-bold leading-snug">
          {food.town} {food.name}
        </h3>
        <p className="mt-1 text-[15px] font-semibold">
          {rupees(food.price)} <span className="text-xs font-medium text-muted">· {food.unit}</span>
        </p>
        {food.description && <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{food.description}</p>}
      </div>
      <div className="relative w-32 shrink-0 pb-4">
        <FoodArt src={food.image_url} town={food.town} name={food.name} className="h-28 w-32 rounded-2xl" />
        <div className="absolute -bottom-0 left-1/2 -translate-x-1/2">
          <AddButton food={food} shop={shop} />
        </div>
      </div>
    </div>
  );
}
