"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Carousel } from "./carousel";
import { ProductRow } from "./product-row";
import type { Food } from "@/lib/types";

export function HomeFeed({ foods }: { foods: Food[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return foods;
    return foods.filter((f) => `${f.town} ${f.name} ${f.description ?? ""}`.toLowerCase().includes(s));
  }, [q, foods]);

  return (
    <>
      <div className="px-4 pb-4">
        <label className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 shadow-sm focus-within:border-brand">
          <Search size={20} className="text-brand" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search pootharekulu, kaja, laddu…"
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </label>
      </div>

      {!q && <Carousel foods={foods.filter((f) => f.in_carousel)} />}

      <section className="px-4 pt-7">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.18em] text-muted">
            {q ? `Results for “${q}”` : "All famous foods"}
          </h2>
          <span className="text-xs text-muted">{filtered.length} items</span>
        </div>
        <div className="rounded-3xl bg-white px-4 shadow-sm">
          {filtered.map((f) => (
            <ProductRow key={f.id} food={f} />
          ))}
          {!filtered.length && <p className="py-10 text-center text-sm text-muted">Nothing found. Try another name.</p>}
        </div>
      </section>
    </>
  );
}
