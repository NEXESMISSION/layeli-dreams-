import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { getMetaCapiToken, getSettings } from "./settings";
import { SITE_URL } from "./site";

/**
 * API Conversions de Meta : envoie la commande (Purchase) ou la demande (Lead) depuis le serveur.
 * Plus fiable que le pixel seul (bloqueurs de pub, iPhone…). Le même event_id que le pixel
 * permet à Meta de ne compter l'événement qu'une fois.
 * Ne fait rien tant que l'ID du pixel et le jeton ne sont pas réglés dans Admin → Paramètres.
 */
const GRAPH_VERSION = "v24.0";

const sha = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

/** "22 123 456" → "21622123456" (format attendu par Meta : indicatif pays, chiffres seulement) */
function normalizePhone(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.length === 8) return `216${d}`;
  return d.replace(/^00/, "");
}

export type MetaServerEvent = {
  name: "Purchase" | "Lead";
  eventId: string;
  /** millimes */
  value?: number;
  contentIds?: string[];
  numItems?: number;
  user: { phone?: string; name?: string; city?: string; governorate?: string };
};

/** Programmé après la réponse : n'ajoute aucun temps d'attente pour le client */
export function sendMetaEvent(e: MetaServerEvent) {
  after(async () => {
    try {
      const [settings, token] = await Promise.all([getSettings(), getMetaCapiToken()]);
      const pixel = settings.metaPixelId;
      if (!pixel || !token) return;

      const [h, c] = await Promise.all([headers(), cookies()]);
      const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || undefined;
      const [first, ...rest] = (e.user.name ?? "").trim().split(/\s+/).filter(Boolean);
      const phone = e.user.phone ? normalizePhone(e.user.phone) : "";

      const user_data: Record<string, unknown> = {
        country: [sha("tn")],
        client_ip_address: ip,
        client_user_agent: h.get("user-agent") ?? undefined,
        fbp: c.get("_fbp")?.value,
        fbc: c.get("_fbc")?.value,
      };
      if (phone) user_data.ph = [sha(phone)];
      if (first) user_data.fn = [sha(first)];
      if (rest.length) user_data.ln = [sha(rest.join(" "))];
      if (e.user.city) user_data.ct = [sha(e.user.city.replace(/\s+/g, ""))];
      if (e.user.governorate) user_data.st = [sha(e.user.governorate.replace(/\s+/g, ""))];

      const body = {
        data: [
          {
            event_name: e.name,
            event_time: Math.floor(Date.now() / 1000),
            event_id: e.eventId,
            action_source: "website",
            event_source_url: h.get("referer") || SITE_URL,
            user_data,
            custom_data:
              e.value !== undefined
                ? { currency: "TND", value: e.value / 1000, content_ids: e.contentIds, content_type: "product", num_items: e.numItems }
                : undefined,
          },
        ],
        ...(settings.metaTestEventCode ? { test_event_code: settings.metaTestEventCode } : {}),
        access_token: token,
      };

      await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixel}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      });
    } catch {
      /* le suivi publicitaire ne doit jamais gêner une commande */
    }
  });
}
