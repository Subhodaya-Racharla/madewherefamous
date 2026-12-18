import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star } from "lucide-react";
import { getFoods, getShop } from "@/lib/data";
import { FoodArt } from "@/components/food-art";
import { ProductRow } from "@/components/product-row";

export default async function ShopPage({ params }: PageProps<"/shops/[slug]">) {
  const { slug } = await params;
  const [shop, foods] = await Promise.all([getShop(slug), getFoods()]);
  if (!shop) notFound();
  const menu = foods.filter((f) => shop.food_ids.includes(f.id));

  return (
    <div>
      <div className="relative">
        <FoodArt src={shop.image_url} town={shop.town} name={shop.name} large className="h-60 w-full" />
        <Link href="/shops" aria-label="Back" className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow">
          <ArrowLeft size={20} />
        </Link>
      </div>
      <div className="relative -mt-6 rounded-t-3xl bg-cream px-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[28px] font-semibold leading-tight">{shop.name}</h1>
            <p className="text-sm text-muted">
              {shop.town}
              {shop.owner_name ? ` · ${shop.owner_name}` : ""}
              {shop.since_year ? ` · Since ${shop.since_year}` : ""}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-lg bg-leaf px-2 py-1 text-sm font-bold text-white">
            {shop.rating.toFixed(1)} <Star size={13} fill="currentColor" />
          </span>
        </div>
        {shop.story && <p className="mt-3 text-[14px] leading-relaxed text-muted">{shop.story}</p>}

        <h2 className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-muted">Menu</h2>
        <div className="mt-1 rounded-3xl bg-white px-4 shadow-sm">
          {menu.map((f) => (
            <ProductRow key={f.id} food={f} shop={{ id: shop.id, name: shop.name }} />
          ))}
          {!menu.length && <p className="py-10 text-center text-sm text-muted">Nothing in stock right now.</p>}
        </div>
      </div>
    </div>
  );
}
