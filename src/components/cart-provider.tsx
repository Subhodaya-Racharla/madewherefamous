"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Address, CartItem } from "@/lib/types";

type CartCtx = {
  items: CartItem[];
  count: number;
  total: number;
  qtyOf: (key: string) => number;
  add: (item: Omit<CartItem, "qty">) => void;
  remove: (key: string) => void;
  clear: () => void;
  address: Address | null;
  setAddress: (a: Address | null) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const CART_KEY = "mwf-cart";
const ADDR_KEY = "mwf-address";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [address, setAddressState] = useState<Address | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(load<CartItem[]>(CART_KEY, []));
    setAddressState(load<Address | null>(ADDR_KEY, null));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) save(CART_KEY, items);
  }, [items, loaded]);

  const setAddress = useCallback((a: Address | null) => {
    setAddressState(a);
    save(ADDR_KEY, a);
  }, []);

  const add = useCallback((item: Omit<CartItem, "qty">) => {
    setItems((prev) => {
      const found = prev.find((i) => i.key === item.key);
      if (found) return prev.map((i) => (i.key === item.key ? { ...i, qty: Math.min(i.qty + 1, 20) } : i));
      return [...prev, { ...item, qty: 1 }];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setItems((prev) =>
      prev.flatMap((i) => (i.key !== key ? [i] : i.qty > 1 ? [{ ...i, qty: i.qty - 1 }] : [])),
    );
  }, []);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      total: items.reduce((n, i) => n + i.qty * i.price, 0),
      qtyOf: (key) => items.find((i) => i.key === key)?.qty ?? 0,
      add,
      remove,
      clear: () => setItems([]),
      address,
      setAddress,
    }),
    [items, add, remove, address, setAddress],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be inside CartProvider");
  return c;
}
