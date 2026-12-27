import "server-only";
import { cache } from "react";
import { db } from "./db";
import { PACK_KEYS, type PackRates } from "./pack";

/** pack2… : la remise du pack (src/lib/pack.ts) */
export type ShopSettings = PackRates & {
  shopName: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  /** la fiche Google Maps, quand elle existe */
  googleMaps: string;
  address: string;
  /** millimes */
  deliveryFee: number;
  /** millimes, 0 = jamais gratuit */
  freeDeliveryFrom: number;
  /** millimes, 0 = puzzle caché du site */
  puzzlePrice: number;
  /** millimes, 0 = stickers cachés du site */
  stickersPrice: number;
  deliveryDelay: string;
  deliveryDelayAr: string;
  courierName: string;
  /** "manual" = numéro de suivi saisi à la main, "api" = envoi automatique */
  courierMode: "manual" | "api";
  courierCreateUrl: string;
  courierStatusUrl: string;
  courierTrackingUrl: string;
  /* Référencement & publicité */
  googleVerification: string;
  bingVerification: string;
  gaMeasurementId: string;
  metaPixelId: string;
  metaTestEventCode: string;
  tiktokPixelId: string;
};

/** Secret : jamais envoyé au navigateur, lu uniquement côté serveur. */
export const COURIER_TOKEN_KEY = "courierApiToken";
/** Secret : jeton de l'API Conversions de Meta (envoi des commandes côté serveur). */
export const META_CAPI_TOKEN_KEY = "metaCapiToken";

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "Layeli Dreams",
  phone: "",
  whatsapp: "",
  email: "",
  instagram: "https://www.instagram.com/layeli.dreams/",
  facebook: "https://www.facebook.com/profile.php?id=61587092615241",
  tiktok: "",
  googleMaps: "",
  address: "Sfax, Tunisie",
  deliveryFee: 8000,
  freeDeliveryFrom: 150000,
  puzzlePrice: 39900,
  stickersPrice: 19900,
  pack2: 10,
  pack3: 15,
  pack4: 20,
  packPuzzle: 10000,
  packStickers: 5000,
  deliveryDelay: "Chez vous en 2 à 3 jours",
  deliveryDelayAr: "تصلكم خلال 2 إلى 3 أيام",
  courierName: "Best Delivery",
  courierMode: "manual",
  courierCreateUrl: "",
  courierStatusUrl: "",
  courierTrackingUrl: "",
  googleVerification: "",
  bingVerification: "",
  gaMeasurementId: "",
  metaPixelId: "",
  metaTestEventCode: "",
  tiktokPixelId: "",
};

const NUMERIC_KEYS = new Set<keyof ShopSettings>(["deliveryFee", "freeDeliveryFrom", "puzzlePrice", "stickersPrice", ...PACK_KEYS]);

export const getSettings = cache(async (): Promise<ShopSettings> => {
  const rows = await db.setting.findMany();
  const s: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (!(r.key in DEFAULT_SETTINGS)) continue;
    // champ jamais rempli dans l'admin : on garde nos pages officielles
    if (r.value === "" && (r.key === "instagram" || r.key === "facebook")) continue;
    s[r.key] = NUMERIC_KEYS.has(r.key as keyof ShopSettings) ? Number(r.value) || 0 : r.value;
  }
  if (s.courierMode !== "api") s.courierMode = "manual";
  return s as ShopSettings;
});

export async function getCourierToken(): Promise<string> {
  const row = await db.setting.findUnique({ where: { key: COURIER_TOKEN_KEY } });
  return row?.value ?? "";
}

export async function getMetaCapiToken(): Promise<string> {
  const row = await db.setting.findUnique({ where: { key: META_CAPI_TOKEN_KEY } });
  return row?.value ?? "";
}

export async function saveSettings(values: Partial<ShopSettings> & { [COURIER_TOKEN_KEY]?: string; [META_CAPI_TOKEN_KEY]?: string }) {
  await db.$transaction(
    Object.entries(values)
      .filter(([, v]) => v !== undefined)
      .map(([key, value]) =>
        db.setting.upsert({
          where: { key },
          create: { key, value: String(value) },
          update: { value: String(value) },
        }),
      ),
  );
}

export function deliveryFeeFor(subtotal: number, s: Pick<ShopSettings, "deliveryFee" | "freeDeliveryFrom">) {
  if (s.freeDeliveryFrom > 0 && subtotal >= s.freeDeliveryFrom) return 0;
  return s.deliveryFee;
}

/** Réglages publics (sans secret) pour le site */
export type PublicSettings = Omit<
  ShopSettings,
  "courierCreateUrl" | "courierStatusUrl" | "courierMode" | "metaTestEventCode" | "googleVerification" | "bingVerification"
>;

export function toPublicSettings(s: ShopSettings): PublicSettings {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { courierCreateUrl, courierStatusUrl, courierMode, metaTestEventCode, googleVerification, bingVerification, ...pub } = s;
  return pub;
}
