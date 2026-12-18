"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Store } from "lucide-react";
import { useCart } from "./cart-provider";
import { rupees } from "@/lib/pricing";

const HIDE_ON = ["/admin", "/login", "/auth"];

export function BottomNav() {
  const path = usePathname();
  const { count, total } = useCart();
  if (HIDE_ON.some((p) => path.startsWith(p))) return null;

  const tabs = [
    { href: "/", label: "Home", icon: Home, active: path === "/" },
    { href: "/shops", label: "Shops", icon: Store, active: path.startsWith("/shops") },
    { href: "/cart", label: "Cart", icon: ShoppingBag, active: path.startsWith("/cart") },
  ];
  const showBar = count > 0 && !path.startsWith("/cart") && !path.startsWith("/orders");

  return (
    <div className="fixed inset-x-0 bottom-0 z-40">
      {showBar && (
        <div className="mx-auto max-w-2xl px-3 pb-2">
          <Link
            href="/cart"
            className="flex items-center justify-between rounded-2xl bg-leaf px-4 py-3 text-white shadow-lg shadow-leaf/30"
          >
            <span className="text-sm font-semibold">
              {count} item{count > 1 ? "s" : ""} added · {rupees(total)}
            </span>
            <span className="text-sm font-extrabold">View cart ›</span>
          </Link>
        </div>
      )}
      <nav className="border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto grid max-w-2xl grid-cols-3">
          {tabs.map(({ href, label, icon: Icon, active }) => (
            <li key={href}>
              <Link
                href={href}
                className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold ${active ? "text-brand" : "text-muted"}`}
              >
                {active && <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-brand" />}
                <span className="relative">
                  <Icon size={22} strokeWidth={active ? 2.6 : 2} />
                  {label === "Cart" && count > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] text-white">
                      {count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
