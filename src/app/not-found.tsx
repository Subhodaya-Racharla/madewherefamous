import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-20 text-center">
      <p className="font-display text-2xl font-semibold">Page not found</p>
      <Link href="/" className="mt-4 inline-block font-bold text-brand">Go home</Link>
    </div>
  );
}
