import { HomeFeed } from "@/components/home-feed";
import { getFoods } from "@/lib/data";

export default async function HomePage() {
  const foods = await getFoods();
  return (
    <>
      <div className="px-4 pb-3 pt-1">
        <h1 className="font-display text-[28px] font-semibold leading-[1.1] tracking-tight">
          Famous foods, <span className="italic text-brand">made where</span> they&apos;re famous.
        </h1>
        <p className="mt-1 text-sm text-muted">Straight from the original shops in each town. Never copies.</p>
      </div>
      <HomeFeed foods={foods} />
      <section className="mx-4 mt-6 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-muted">
        <div className="rounded-2xl bg-sand px-2 py-3">🏠 Made in its own town</div>
        <div className="rounded-2xl bg-sand px-2 py-3">📦 Packed with care</div>
        <div className="rounded-2xl bg-sand px-2 py-3">🔒 Secure online payment</div>
      </section>
    </>
  );
}
