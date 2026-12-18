"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Info, Mail, MapPin, Menu, Package, Store, User, X } from "lucide-react";
import { useCart } from "./cart-provider";
import { LocationPicker } from "./location-picker";

export function AppHeader() {
  const { address, setAddress } = useCart();
  const [open, setOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);

  const place = address?.map_address?.split(",").slice(0, 2).join(",") || "Set delivery location";

  return (
    <>
      <header className="sticky top-0 z-30 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/80">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <button
            onClick={() => setLocOpen(true)}
            aria-label="Set delivery location"
            className="flex min-w-0 flex-1 items-start gap-1.5 text-left"
          >
            <MapPin className="mt-0.5 shrink-0 text-brand" size={22} fill="currentColor" stroke="white" />
            <span className="min-w-0">
              <span className="flex items-center gap-0.5 text-[15px] font-extrabold leading-tight">
                {address ? address.flat || "Home" : "Hyderabad"} <ChevronDown size={16} strokeWidth={3} />
              </span>
              <span className="block truncate text-xs text-muted">{place}</span>
            </span>
          </button>
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white"
          >
            <Menu size={20} />
          </button>
          <Link
            href="/orders"
            aria-label="Profile"
            className="grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-bold text-cream"
          >
            <User size={18} />
          </Link>
        </div>
      </header>

      {locOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
          <button aria-label="Close location" className="absolute inset-0 bg-ink/40" onClick={() => setLocOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[90vh] max-w-2xl overflow-y-auto rounded-t-3xl bg-cream p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-lg font-extrabold">Delivery location</p>
              <button aria-label="Close" onClick={() => setLocOpen(false)}>
                <X />
              </button>
            </div>
            <LocationPicker
              initial={address}
              onSave={(a) => {
                setAddress(a);
                setLocOpen(false);
              }}
            />
          </div>
        </div>
      )}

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
            <ul className="space-y-1 text-[15px] font-semibold" onClick={() => setOpen(false)}>
              <MenuLink href="/orders" icon={<Package size={18} />} label="My Orders" />
              <MenuLink href="/about" icon={<Info size={18} />} label="About" />
              <MenuLink href="/contact" icon={<Mail size={18} />} label="Contact" />
              <MenuLink href="/seller" icon={<Store size={18} />} label="List your shop" />
            </ul>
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
