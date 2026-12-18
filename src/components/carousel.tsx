"use client";
import { useEffect, useRef, useState } from "react";
import { FoodArt } from "./food-art";
import { AddButton } from "./add-button";
import { rupees } from "@/lib/pricing";
import type { Food } from "@/lib/types";

export function Carousel({ foods }: { foods: Food[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  if (!foods.length) return null;

  return (
    <section aria-label="Famous foods">
      <div ref={ref} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
        {foods.map((f) => (
          <article key={f.id} className="w-full shrink-0 snap-center px-4">
            <div className="relative overflow-hidden rounded-3xl bg-ink text-white shadow-xl shadow-ink/10">
              <FoodArt src={f.image_url} town={f.town} name={f.name} large showTown={false} className="h-56 w-full sm:h-72" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-turmeric">Made in {f.town}</p>
                  <h2 className="mt-1 font-display text-[26px] font-semibold leading-tight">
                    {f.town} {f.name}
                  </h2>
                  <p className="mt-1 text-sm text-white/80">
                    {rupees(f.price)} · {f.unit}
                  </p>
                </div>
                <AddButton food={f} />
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-1.5">
        {foods.map((f, i) => (
          <button
            key={f.id}
            aria-label={`Show ${f.name}`}
            onClick={() => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: "smooth" })}
            className={`h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-brand" : "w-1.5 bg-ink/20"}`}
          />
        ))}
      </div>
    </section>
  );
}
