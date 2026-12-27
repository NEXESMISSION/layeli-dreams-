"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PublicSettings } from "@/lib/settings";
import { makeT, type Lang, type Messages, type TFunction } from "@/i18n/dict";
import { formatPrice as fp } from "@/lib/format";
import { isBook, PUZZLE_TITLES, STICKERS_TITLES, type Inside, type StickerPack } from "@/lib/constants";
import { packDiscount, type PackRates } from "@/lib/pack";
import { track } from "@/lib/track";

export type CartPhoto = { id: string; thumb: string };

export type CartItem = {
  lineId: string;
  storyId: string;
  slug: string;
  titles: { fr: string; ar: string };
  coverUrl: string;
  audience: "kids" | "couples" | "puzzle" | "stickers";
  unitPrice: number;
  quantity: number;
  personalization: {
    heroName: string;
    partnerName?: string;
    age?: string;
    gender?: "boy" | "girl";
    specialDate?: string;
    dedication?: string;
    /** livre : à colorier (aussi quand rien n'est écrit), ou juste l'histoire en couleur */
    inside?: Inside;
    /** livre : la langue du texte */
    lang?: Lang;
    /** puzzle : le sens et le cadrage de la photo */
    format?: "landscape" | "portrait";
    crop?: string;
    /** stickers : pour qui */
    pack?: StickerPack;
  };
  photos: CartPhoto[];
};

type Fees = PackRates & Pick<PublicSettings, "deliveryFee" | "freeDeliveryFrom">;

type ShopCtx = {
  settings: PublicSettings;
  lang: Lang;
  t: TFunction;
  price: (millimes: number) => string;
  items: CartItem[];
  ready: boolean;
  count: number;
  /** les histoires du panier, et ce que le pack fait gagner */
  stories: number;
  discount: number;
  /** remise du pack déjà enlevée */
  subtotal: number;
  deliveryFee: number;
  total: number;
  addItem: (item: Omit<CartItem, "lineId">) => string;
  replaceItem: (lineId: string, item: Omit<CartItem, "lineId">) => void;
  /** « Annuler » : un article retiré revient à sa place */
  restoreItem: (item: CartItem, index: number) => void;
  removeItem: (lineId: string) => void;
  clear: () => void;
  /** remet dans le panier les prix du jour (ceux que le serveur comptera), et la livraison quand il la donne aussi */
  syncPrices: (prices: Record<string, number>, fees?: Fees) => void;
};

const Ctx = createContext<ShopCtx | null>(null);
const KEY = "ld_cart_v2";

/** les paniers lus dans le navigateur : jamais réécrits tels quels, sinon un onglet en retard y remettrait des livres déjà commandés */
const stored = new WeakSet<CartItem[]>();

function load(): CartItem[] {
  let items: CartItem[] = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(parsed)) items = parsed.filter((i) => i && i.titles && i.personalization);
    // une vignette n'est écrite qu'une fois (voir save) : les autres livres du même enfant la retrouvent ici
    const thumbs = new Map(items.flatMap((i) => i.photos ?? []).filter((p) => p.thumb).map((p) => [p.id, p.thumb]));
    items = items.map((i) => ({ ...i, photos: (i.photos ?? []).map((p) => ({ ...p, thumb: p.thumb || thumbs.get(p.id) || "" })) }));
  } catch {
    /* illisible ou bloqué : panier vide */
  }
  stored.add(items);
  return items;
}

/** Douze photos pour quatre histoires du même enfant : chaque vignette une seule fois, sinon le stockage du téléphone déborde */
function save(items: CartItem[]) {
  const seen = new Set<string>();
  const light = items.map((i) => ({ ...i, photos: i.photos.map((p) => { const again = seen.has(p.id); seen.add(p.id); return again ? { ...p, thumb: "" } : p; }) }));
  localStorage.setItem(KEY, JSON.stringify(light));
}

/** Le même enfant : même prénom, et au moins une photo en commun (deux cousins peuvent s'appeler pareil) */
export const sameKid = (a: Pick<CartItem, "personalization" | "photos">, b: Pick<CartItem, "personalization" | "photos">) =>
  (a.personalization.heroName ?? "").trim().toLowerCase() === (b.personalization.heroName ?? "").trim().toLowerCase() && a.photos.some((p) => b.photos.some((q) => q.id === p.id));

export function ShopProvider({
  settings: saved,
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
  /** la livraison du jour, si elle a changé depuis que la page est ouverte */
  const [fees, setFees] = useState<Fees | null>(null);
  const settings = useMemo(() => ({ ...saved, ...fees }), [saved, fees]);

  useEffect(() => {
    setItems(load());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(load());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready || stored.has(items)) return;
    try {
      save(items);
    } catch {
      /* stockage plein ou bloqué : le panier reste en mémoire */
    }
  }, [items, ready]);

  /** Rend la ligne du panier où il est : c'est elle que « Modifier » ouvre */
  const addItem = useCallback((item: Omit<CartItem, "lineId">) => {
    // elle refait le même livre, avec la même photo : on le remplace, on n'en ajoute pas un deuxième.
    // le même prénom ne suffit pas : deux cousins peuvent s'appeler pareil, et le premier livre disparaîtrait sans rien dire
    const same = !isBook(item.audience) ? undefined : items.find((i) => i.storyId === item.storyId && sameKid(i, item));
    // site ouvert en http (essai depuis un téléphone sur le Wi-Fi) : randomUUID n'existe pas, le bouton ne ferait rien
    const lineId = same?.lineId ?? crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    // le mot des parents déjà écrit reste, si elle n'en écrit pas un autre
    const dedication = item.personalization.dedication ?? same?.personalization.dedication;
    setItems((prev) =>
      same
        ? prev.map((i) => (i.lineId === lineId ? { ...item, personalization: { ...item.personalization, dedication }, lineId, quantity: i.quantity } : i))
        : [...prev, { ...item, lineId }],
    );
    track({ type: "add_to_cart", item: { id: item.slug, name: item.titles.fr, price: item.unitPrice, quantity: item.quantity } });
    return lineId;
  }, [items]);

  const replaceItem = useCallback((lineId: string, item: Omit<CartItem, "lineId">) => {
    setItems((prev) => prev.map((i) => (i.lineId === lineId ? { ...item, lineId } : i)));
  }, []);

  const restoreItem = useCallback((item: CartItem, index: number) => {
    setItems((prev) => (prev.some((i) => i.lineId === item.lineId) ? prev : [...prev.slice(0, index), item, ...prev.slice(index)]));
  }, []);

  const removeItem = useCallback((lineId: string) => setItems((prev) => prev.filter((i) => i.lineId !== lineId)), []);
  const clear = useCallback(() => setItems([]), []);
  const syncPrices = useCallback((prices: Record<string, number>, fees?: Fees) => {
    if (fees) setFees(fees);
    const today = (i: CartItem) => prices[i.storyId] || i.unitPrice;
    setItems((prev) => (prev.some((i) => today(i) !== i.unitPrice) ? prev.map((i) => ({ ...i, unitPrice: today(i) })) : prev));
  }, []);
  const t = useMemo(() => makeT(messages), [messages]);

  const value = useMemo<ShopCtx>(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0);
    const { stories, discount } = packDiscount(items, settings);
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0) - discount;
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
      stories,
      discount,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      addItem,
      replaceItem,
      restoreItem,
      removeItem,
      clear,
      syncPrices,
    };
  }, [items, ready, settings, lang, t, addItem, replaceItem, restoreItem, removeItem, clear, syncPrices]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShop doit être utilisé dans <ShopProvider>");
  return ctx;
}

export function itemTitle(item: Pick<CartItem, "titles" | "audience">, lang: Lang) {
  if (item.audience === "puzzle") return PUZZLE_TITLES[lang];
  if (item.audience === "stickers") return STICKERS_TITLES[lang];
  return lang === "ar" ? item.titles.ar || item.titles.fr : item.titles.fr;
}

/** Où modifier cet article (livre, puzzle ou stickers) */
export function itemEditHref(item: Pick<CartItem, "audience" | "slug" | "lineId">) {
  return `${item.audience === "puzzle" ? "/puzzle" : item.audience === "stickers" ? "/stickers" : `/histoires/${item.slug}`}?modifier=${item.lineId}`;
}

/** "Adam" ou "Yasmine & Karim" (vide pour un puzzle sans prénom) */
export function itemHeroes(item: Pick<CartItem, "audience" | "personalization">) {
  const p = item.personalization;
  return item.audience === "couples" && p.partnerName ? `${p.heroName} & ${p.partnerName}` : p.heroName;
}

/** Change la langue du site (enregistrée 1 an) */
export function setLangCookie(lang: Lang) {
  document.cookie = `ld_lang=${lang}; path=/; max-age=31536000; samesite=lax`;
}
