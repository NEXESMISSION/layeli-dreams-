"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicSettings } from "@/lib/settings";
import { makeT, type Lang, type Messages, type TFunction } from "@/i18n/dict";
import { formatPrice as fp } from "@/lib/format";
import { track } from "@/lib/track";

export type CartPhoto = { id: string; thumb: string };

export type CartItem = {
  lineId: string;
  storyId: string;
  slug: string;
  titles: { fr: string; ar: string };
  coverUrl: string;
  audience: "kids" | "couples";
  unitPrice: number;
  quantity: number;
  personalization: {
    heroName: string;
    partnerName?: string;
    age?: string;
    gender?: "boy" | "girl";
    specialDate?: string;
    dedication?: string;
  };
  photos: CartPhoto[];
};

type ShopCtx = {
  settings: PublicSettings;
  lang: Lang;
  t: TFunction;
  price: (millimes: number) => string;
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "lineId">) => string;
  replaceItem: (lineId: string, item: Omit<CartItem, "lineId">) => void;
  updateQty: (lineId: string, qty: number) => void;
  removeItem: (lineId: string) => void;
  clear: () => void;
};

const Ctx = createContext<ShopCtx | null>(null);
const KEY = "ld_cart_v2";

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.titles && i.personalization) : [];
  } catch {
    return [];
  }
}

export function ShopProvider({
  settings,
  lang,
  messages,
  children,
}: {
  settings: PublicSettings;
  lang: Lang;
  messages: Messages;
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setItems(load());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(load());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* stockage plein ou bloqué : le panier reste en mémoire */
    }
  }, [items, ready]);

  useEffect(() => {
    document.documentElement.style.overflow = drawerOpen ? "hidden" : "";
  }, [drawerOpen]);

  const addItem = useCallback((item: Omit<CartItem, "lineId">) => {
    const lineId = crypto.randomUUID();
    setItems((prev) => [...prev, { ...item, lineId }]);
    track({ type: "add_to_cart", item: { id: item.slug, name: item.titles.fr, price: item.unitPrice, quantity: item.quantity } });
    return lineId;
  }, []);

  const replaceItem = useCallback((lineId: string, item: Omit<CartItem, "lineId">) => {
    setItems((prev) => prev.map((i) => (i.lineId === lineId ? { ...item, lineId } : i)));
  }, []);

  const updateQty = useCallback((lineId: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.lineId === lineId ? { ...i, quantity: Math.max(1, Math.min(20, qty)) } : i)));
  }, []);

  const removeItem = useCallback((lineId: string) => setItems((prev) => prev.filter((i) => i.lineId !== lineId)), []);
  const clear = useCallback(() => setItems([]), []);
  const t = useMemo(() => makeT(messages), [messages]);

  const value = useMemo<ShopCtx>(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
    const deliveryFee =
      count === 0 ? 0 : settings.freeDeliveryFrom > 0 && subtotal >= settings.freeDeliveryFrom ? 0 : settings.deliveryFee;
    return {
      settings,
      lang,
      t,
      price: (m: number) => fp(m, lang),
      items,
      ready,
      count,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      addItem,
      replaceItem,
      updateQty,
      removeItem,
      clear,
    };
  }, [items, ready, drawerOpen, settings, lang, t, addItem, replaceItem, updateQty, removeItem, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShop doit être utilisé dans <ShopProvider>");
  return ctx;
}

export function itemTitle(item: Pick<CartItem, "titles">, lang: Lang) {
  return lang === "ar" ? item.titles.ar || item.titles.fr : item.titles.fr;
}

/** "Adam" ou "Yasmine & Karim" */
export function itemHeroes(item: Pick<CartItem, "audience" | "personalization">) {
  const p = item.personalization;
  return item.audience === "couples" && p.partnerName ? `${p.heroName} & ${p.partnerName}` : p.heroName;
}

/** Change la langue du site (enregistrée 1 an) */
export function setLangCookie(lang: Lang) {
  document.cookie = `ld_lang=${lang}; path=/; max-age=31536000; samesite=lax`;
}
