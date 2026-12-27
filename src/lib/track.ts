/**
 * Suivi publicitaire côté navigateur : un seul appel envoie l'événement à
 * Meta (Facebook/Instagram), TikTok et Google Analytics 4, selon ce qui est réglé dans l'admin.
 * Les événements envoyés avant le chargement des scripts sont mis en file d'attente.
 */

import { note } from "./measure";

type Item = { id: string; name: string; /** millimes */ price: number; quantity?: number };

export type TrackEvent =
  | { type: "view_item"; item: Item }
  | { type: "add_to_cart"; item: Item }
  | { type: "begin_checkout"; items: Item[]; value: number }
  | { type: "purchase"; id: string; items: Item[]; value: number }
  | { type: "lead"; id: string }
  | { type: "contact"; method: string };

type Fn = (...args: unknown[]) => void;
type W = Window & {
  fbq?: Fn;
  ttq?: { track: Fn; page: Fn };
  gtag?: Fn;
  __ldReady?: boolean;
  __ldQueue?: Sent[];
};

/** `eid` : le même numéro part du navigateur et du serveur, Facebook ne compte l'événement qu'une fois */
type Sent = TrackEvent & { eid: string };

const CUR = "TND";
const dt = (m: number) => Math.round(m) / 1000;
const qty = (i: Item) => i.quantity ?? 1;

export function track(e: TrackEvent) {
  if (typeof window === "undefined") return;
  tellShop(e);
  const sent: Sent = { ...e, eid: "id" in e ? e.id : `${e.type}.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` };
  measure(sent);
  const w = window as W;
  if (!w.__ldReady) {
    (w.__ldQueue ??= []).push(sent);
    return;
  }
  safeSend(w, sent);
}

/**
 * La boutique est prévenue sur Telegram de ce qui se passe avant une commande (src/app/api/etape) :
 * une seule fois par visite pour la même chose. Une commande, un message ou une demande préviennent déjà côté serveur.
 */
function tellShop(e: TrackEvent) {
  try {
    const items = e.type === "add_to_cart" ? [e.item] : e.type === "begin_checkout" ? e.items : [];
    const step =
      e.type === "add_to_cart" ? "cart" : e.type === "begin_checkout" ? "checkout" : e.type === "contact" && (e.method === "whatsapp" || e.method === "phone") ? e.method : null;
    if (!step) return;
    const key = `ld_etape_${step}_${items.map((i) => i.id).sort().join("+")}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const body = { step, items: items.slice(0, 10).map((i) => ({ slug: i.id, quantity: qty(i) })), from: sessionStorage.getItem("ld_from") ?? "", page: window.location.pathname };
    // keepalive : part même si elle quitte la page vers WhatsApp
    void fetch("/api/etape", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
  } catch {
    /* stockage bloqué : la boutique ne le saura pas, le site marche quand même */
  }
}

/** Les mêmes événements, pour nous (Admin → Visiteurs) */
function measure(e: Sent) {
  if (e.type === "view_item") note("product", { name: e.item.id, value: e.item.price, id: e.eid });
  else if (e.type === "add_to_cart") note("cart", { name: e.item.id, value: e.item.price * qty(e.item), id: e.eid });
  else if (e.type === "begin_checkout") note("checkout", { name: e.items.map((i) => i.id).join(",").slice(0, 160), value: e.value, id: e.eid });
  else if (e.type === "purchase") note("order", { name: e.id, value: e.value });
  else if (e.type === "lead") note("lead", { name: e.id });
  else note("contact", { name: e.method, id: e.eid });
}

/** Appelé par <Tracking /> une fois les scripts posés */
export function markTrackingReady() {
  const w = window as W;
  w.__ldReady = true;
  const queue = w.__ldQueue ?? [];
  w.__ldQueue = [];
  for (const e of queue) safeSend(w, e);
}

function safeSend(w: W, e: Sent) {
  try {
    send(w, e);
  } catch {
    /* le suivi ne doit jamais casser le site */
  }
}

function send(w: W, e: Sent) {
  const { fbq, ttq, gtag } = w, once = { eventID: e.eid };
  const ga = (i: Item) => ({ item_id: i.id, item_name: i.name, price: dt(i.price), quantity: qty(i) });
  const tt = (i: Item) => ({ content_id: i.id, content_name: i.name, content_type: "product", price: dt(i.price), quantity: qty(i) });

  switch (e.type) {
    case "view_item": {
      const value = dt(e.item.price);
      fbq?.("track", "ViewContent", { content_ids: [e.item.id], content_name: e.item.name, content_type: "product", value, currency: CUR }, once);
      ttq?.track("ViewContent", { contents: [tt(e.item)], value, currency: CUR });
      gtag?.("event", "view_item", { currency: CUR, value, items: [ga(e.item)] });
      break;
    }
    case "add_to_cart": {
      const value = dt(e.item.price * qty(e.item));
      fbq?.("track", "AddToCart", { content_ids: [e.item.id], content_name: e.item.name, content_type: "product", value, currency: CUR }, once);
      ttq?.track("AddToCart", { contents: [tt(e.item)], value, currency: CUR });
      gtag?.("event", "add_to_cart", { currency: CUR, value, items: [ga(e.item)] });
      break;
    }
    case "begin_checkout": {
      const value = dt(e.value);
      const num_items = e.items.reduce((n, i) => n + qty(i), 0);
      fbq?.("track", "InitiateCheckout", { content_ids: e.items.map((i) => i.id), content_type: "product", num_items, value, currency: CUR }, once);
      ttq?.track("InitiateCheckout", { contents: e.items.map(tt), value, currency: CUR });
      gtag?.("event", "begin_checkout", { currency: CUR, value, items: e.items.map(ga) });
      break;
    }
    case "purchase": {
      const value = dt(e.value);
      const num_items = e.items.reduce((n, i) => n + qty(i), 0);
      // eventID = n° de commande : Meta le rapproche de l'envoi serveur (API Conversions)
      fbq?.("track", "Purchase", { content_ids: e.items.map((i) => i.id), content_type: "product", num_items, value, currency: CUR }, { eventID: e.id });
      ttq?.track("PlaceAnOrder", { contents: e.items.map(tt), value, currency: CUR }, { event_id: e.id });
      gtag?.("event", "purchase", { transaction_id: e.id, currency: CUR, value, items: e.items.map(ga) });
      break;
    }
    case "lead": {
      fbq?.("track", "Lead", { content_name: "histoire-sur-mesure" }, { eventID: e.id });
      ttq?.track("SubmitForm", { content_id: "histoire-sur-mesure" }, { event_id: e.id });
      gtag?.("event", "generate_lead", { lead_source: "sur-mesure" });
      break;
    }
    case "contact": {
      fbq?.("track", "Contact", { content_name: e.method }, once);
      ttq?.track("Contact", { content_id: e.method });
      gtag?.("event", "contact", { method: e.method });
      break;
    }
  }
}
