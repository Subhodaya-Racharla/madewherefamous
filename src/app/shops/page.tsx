import Link from "next/link";
import { Star } from "lucide-react";
import { getFoods, getShops } from "@/lib/data";
import { FoodArt } from "@/components/food-art";

export const metadata = { title: "Shops — MadeWhereFamous" };

export default async function ShopsPage({ searchParams }: PageProps<"/shops">) {
  const { town } = await searchParams;
  const [shops, foods] = await Promise.all([getShops(), getFoods()]);

  // One filter per town, labelled with what the town is famous for, e.g. "Atreyapuram Pootharekulu"
  const towns = Array.from(new Set(shops.map((s) => s.town)));
  const famousFor = (t: string) => {
    const f = foods.find((x) => x.town === t);
    return f ? `${t} ${f.name.replace(/\s*\(.*\)/, "")}` : t;
  };
  const selected = typeof town === "string" ? town : null;
  const list = selected ? shops.filter((s) => s.town === selected) : shops;

  return (
    <div className="px-4">
      <h1 className="font-display text-[28px] font-semibold">Partner shops</h1>
      <p className="mt-1 text-sm text-muted">The real shops behind every box. Pick your favourite.</p>

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip href="/shops" active={!selected} label="All" />
        {towns.map((t) => (
          <Chip key={t} href={`/shops?town=${encodeURIComponent(t)}`} active={selected === t} label={famousFor(t)} />
        ))}
      </div>

      <div className="mt-5 space-y-5">
        {list.map((s) => {
          const shopFoods = foods.filter((f) => s.food_ids.includes(f.id));
          return (
            <Link key={s.id} href={`/shops/${s.slug}`} className="block overflow-hidden rounded-3xl bg-white shadow-sm transition active:scale-[0.99]">
              <div className="relative">
                <FoodArt src={s.image_url} town={s.town} name={s.name} large className="h-48 w-full" />
                <span className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-leaf px-2 py-1 text-xs font-bold text-white">
                  {s.rating.toFixed(1)} <Star size={12} fill="currentColor" />
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold leading-tight">{s.name}</h2>
                    <p className="text-sm text-muted">
                      {s.town}
                      {s.owner_name ? ` · ${s.owner_name}` : ""}
                    </p>
                  </div>
                  {s.since_year && (
                    <span className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-ink">Since {s.since_year}</span>
                  )}
                </div>
                {shopFoods.length > 0 && (
                  <p className="mt-2 line-clamp-1 border-t border-dashed border-line pt-2 text-[13px] text-muted">
                    {shopFoods.map((f) => f.name).join(" · ")}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
        {!list.length && <p className="py-16 text-center text-sm text-muted">No shops here yet.</p>}
      </div>
    </div>
  );
}

function Chip({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-bold ${
        active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"
      }`}
    >
      {label}
    </Link>
  );
}
