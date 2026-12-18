"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Info, LogIn, LogOut, Mail, MapPin, Menu, Package, Store, User, X, Shield } from "lucide-react";
import { useCart } from "./cart-provider";

type Me = { name: string | null; email: string | null; isAdmin: boolean } | null;

export function AppHeader({ me }: { me: Me }) {
  const { address } = useCart();
  const [open, setOpen] = useState(false);

  const place = address?.map_address?.split(",").slice(0, 2).join(",") || "Set delivery location";

  return (
    <>
      <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <Link href="/cart#location" className="flex min-w-0 flex-1 items-start gap-1.5">
            <MapPin className="mt-0.5 shrink-0 text-brand" size={22} fill="currentColor" stroke="white" />
            <span className="min-w-0">
              <span className="flex items-center gap-0.5 text-[15px] font-extrabold leading-tight">
                {address ? address.flat || "Home" : "Hyderabad"} <ChevronDown size={16} strokeWidth={3} />
              </span>
              <span className="block truncate text-xs text-muted">{place}</span>
            </span>
          </Link>
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white"
          >
            <Menu size={20} />
          </button>
          <Link
            href={me ? "/orders" : "/login"}
            aria-label="Profile"
            className="grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-bold text-cream"
          >
            {me?.name ? me.name.charAt(0).toUpperCase() : <User size={18} />}
          </Link>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <nav className="absolute right-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-cream p-5 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-xl font-semibold">
                Made<span className="italic text-brand">Where</span>Famous
              </span>
              <button aria-label="Close" onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>
            {me && (
              <p className="mb-4 rounded-xl bg-sand px-3 py-2 text-sm">
                Hi <b>{me.name ?? me.email}</b>
              </p>
            )}
            <ul className="space-y-1 text-[15px] font-semibold" onClick={() => setOpen(false)}>
              <MenuLink href="/orders" icon={<Package size={18} />} label="My Orders" />
              <MenuLink href="/about" icon={<Info size={18} />} label="About" />
              <MenuLink href="/contact" icon={<Mail size={18} />} label="Contact" />
              <MenuLink href="/seller" icon={<Store size={18} />} label="List your shop" />
              {me?.isAdmin && <MenuLink href="/admin" icon={<Shield size={18} />} label="Admin" />}
            </ul>
            <div className="mt-auto">
              {me ? (
                <form action="/auth/signout" method="post">
                  <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold text-muted">
                    <LogOut size={18} /> Log out
                  </button>
                </form>
              ) : (
                <Link href="/login" onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 rounded-xl bg-brand py-3 font-bold text-white">
                  <LogIn size={18} /> Log in
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

function MenuLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-sand">
        <span className="text-brand">{icon}</span>
        {label}
      </Link>
    </li>
  );
}
