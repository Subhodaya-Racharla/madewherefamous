import { Store } from "lucide-react";

export const metadata = { title: "List your shop — MadeWhereFamous" };

export default function SellerPage() {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return (
    <div className="px-4 text-center">
      <div className="mx-auto mt-10 grid h-16 w-16 place-items-center rounded-2xl bg-brand text-white">
        <Store size={30} />
      </div>
      <h1 className="mt-4 font-display text-[30px] font-semibold leading-tight">List your shop</h1>
      <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">
        Make a famous food in its home town? Get orders from across India. Free to join.
      </p>
      <p className="mx-auto mt-1 max-w-sm text-[15px] text-muted">మీ షాప్‌ను ఉచితంగా నమోదు చేసుకోండి.</p>
      <p className="mx-auto mt-8 max-w-sm rounded-2xl bg-sand p-4 text-sm">
        Self sign-up is opening soon. Until then, message us and we&apos;ll set you up.
      </p>
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent("I want to list my shop on MadeWhereFamous")}`} className="mt-4 inline-block rounded-2xl bg-leaf px-6 py-3 font-bold text-white">
          Message us on WhatsApp
        </a>
      )}
    </div>
  );
}
