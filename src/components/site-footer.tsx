import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-4 mt-10 border-t border-line pt-5 text-center text-xs text-muted">
      <p className="font-display text-base font-semibold text-ink">
        Made<span className="italic text-brand">Where</span>Famous
      </p>
      <p className="mt-1">Famous foods, made where they&apos;re famous.</p>
      <p className="mt-3 flex justify-center gap-4 font-semibold">
        <Link href="/about">About</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/seller">List your shop</Link>
      </p>
      <p className="mt-4">
        © {new Date().getFullYear()} · Operated by Laxis Solutions · Website by{" "}
        <a href="https://laxis.solutions" target="_blank" rel="noopener" className="font-bold text-ink underline-offset-2 hover:underline">
          Laxis Solutions
        </a>
      </p>
    </footer>
  );
}
