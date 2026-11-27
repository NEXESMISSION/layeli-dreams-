import "server-only";
import type { Order, OrderItem } from "@prisma/client";
import { getCourierToken, getSettings } from "./settings";

/**
 * Connexion avec la société de livraison.
 *
 * Mode "manual" : l'équipe crée le colis sur le site du livreur et colle le numéro de suivi dans l'admin.
 * Mode "api"    : le bouton « Envoyer au livreur » crée le colis automatiquement.
 *
 * Quand vous recevez la documentation API de votre livreur (Best Delivery ou autre),
 * adaptez uniquement `buildCourierPayload` et `extractTracking` ci-dessous.
 */

type OrderWithItems = Order & { items: OrderItem[] };

export function buildCourierPayload(order: OrderWithItems) {
  const articles = order.items.reduce((n, i) => n + i.quantity, 0);
  return {
    reference: order.code,
    client: {
      nom: order.customerName,
      telephone: order.phone,
      telephone2: order.phone2 ?? "",
      gouvernorat: order.governorate,
      ville: order.city,
      adresse: order.address,
    },
    colis: {
      designation: order.items.map((i) => `${i.quantity}x ${i.storyTitle}`).join(", "),
      nombreArticles: articles,
      // montant à encaisser à la livraison, en dinars
      prix: order.total / 1000,
      commentaire: order.notes ?? "",
      fragile: false,
      echange: false,
    },
  };
}

const TRACKING_KEYS = ["tracking", "trackingNumber", "tracking_number", "barcode", "barCode", "code_barre", "codeBarre", "colis_id", "id", "code"];
const STATUS_KEYS = ["status", "statut", "etat", "state", "libelle"];

function deepFind(obj: unknown, keys: string[], depth = 0): string | null {
  if (!obj || typeof obj !== "object" || depth > 4) return null;
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    const v = rec[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  for (const v of Object.values(rec)) {
    const found = deepFind(v, keys, depth + 1);
    if (found) return found;
  }
  return null;
}

export function extractTracking(body: unknown) {
  return deepFind(body, TRACKING_KEYS);
}

async function callCourier(url: string, init: RequestInit) {
  const token = await getCourierToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}`, "X-API-KEY": token } : {}),
      ...init.headers,
    },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* réponse non JSON */
  }
  return { ok: res.ok, status: res.status, body };
}

export async function createCourierShipment(order: OrderWithItems): Promise<
  { ok: true; trackingNumber: string } | { ok: false; error: string }
> {
  const s = await getSettings();
  if (s.courierMode !== "api" || !s.courierCreateUrl) {
    return { ok: false, error: "Connexion API non configurée (Paramètres → Livraison). Utilisez le numéro de suivi manuel." };
  }
  try {
    const r = await callCourier(s.courierCreateUrl, {
      method: "POST",
      body: JSON.stringify(buildCourierPayload(order)),
    });
    if (!r.ok) return { ok: false, error: `Le livreur a répondu ${r.status}. ${typeof r.body === "string" ? r.body.slice(0, 200) : JSON.stringify(r.body).slice(0, 200)}` };
    const tracking = extractTracking(r.body);
    if (!tracking) return { ok: false, error: "Colis créé mais aucun numéro de suivi trouvé dans la réponse du livreur." };
    return { ok: true, trackingNumber: tracking };
  } catch (e) {
    return { ok: false, error: `Impossible de joindre le livreur : ${(e as Error).message}` };
  }
}

export async function fetchCourierStatus(trackingNumber: string): Promise<
  { ok: true; status: string; delivered: boolean } | { ok: false; error: string }
> {
  const s = await getSettings();
  if (s.courierMode !== "api" || !s.courierStatusUrl) {
    return { ok: false, error: "URL de suivi API non configurée." };
  }
  try {
    const url = s.courierStatusUrl.replace("{tracking}", encodeURIComponent(trackingNumber));
    const r = await callCourier(url, { method: "GET" });
    if (!r.ok) return { ok: false, error: `Le livreur a répondu ${r.status}.` };
    const status = deepFind(r.body, STATUS_KEYS) ?? "Inconnu";
    const delivered = /\b(livr[ée]e?|delivered)\b/i.test(status) && !/non|en cours|retour|not/i.test(status);
    return { ok: true, status, delivered };
  } catch (e) {
    return { ok: false, error: `Impossible de joindre le livreur : ${(e as Error).message}` };
  }
}

/** Lien de suivi public chez le livreur (si configuré) */
export function publicTrackingUrl(template: string, tracking: string | null) {
  if (!template || !tracking) return null;
  return template.replace("{tracking}", encodeURIComponent(tracking));
}
