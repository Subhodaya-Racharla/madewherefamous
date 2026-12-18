export const metadata = { title: "About — MadeWhereFamous" };

export default function AboutPage() {
  return (
    <article className="px-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand">Our promise</p>
      <h1 className="mt-1 font-display text-[32px] font-semibold leading-tight">
        Famous foods, <span className="italic text-brand">made where</span> they&apos;re famous.
      </h1>
      <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink/85">
        <p>
          Every town in Andhra Pradesh has a food it&apos;s known for. Atreyapuram has its paper-thin pootharekulu.
          Tapeswaram has its flaky madatha kaja. Bandar has its laddu.
        </p>
        <p>
          But outside those towns, most of what&apos;s sold under those names is made somewhere else. We fix that. Every
          box on MadeWhereFamous comes from a real shop in the town that made the food famous. Never a copy.
        </p>
        <p>
          We work directly with local shops, pay them on the spot, pack every order with care, and bring it to your door.
        </p>
      </div>
    </article>
  );
}
