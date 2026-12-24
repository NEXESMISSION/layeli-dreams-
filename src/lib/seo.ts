import type { Metadata } from "next";
import { shareImage } from "./share";
import { SITE_NAME, withLang, type SiteLang } from "./site";

/**
 * Métadonnées d'une page publique : titre, description, adresse canonique,
 * version arabe/française (hreflang) et aperçu de partage (Facebook, WhatsApp, X…).
 */
export function pageMeta({
  title,
  description,
  path,
  lang,
  image = shareImage("accueil", lang),
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  /** chemin sans ?lang, ex. "/histoires/le-petit-pompier" */
  path: string;
  lang: SiteLang;
  image?: string;
  absoluteTitle?: boolean;
}): Metadata {
  const url = withLang(path, lang);
  const shareTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: { "fr-TN": path, "ar-TN": withLang(path, "ar"), "x-default": path },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: shareTitle,
      description,
      url,
      locale: lang === "ar" ? "ar_TN" : "fr_TN",
      alternateLocale: [lang === "ar" ? "fr_TN" : "ar_TN"],
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [image] },
  };
}

/** Bloc de données structurées schema.org (Google, Bing et moteurs IA le lisent) */
export function jsonLd(data: unknown) {
  // "<" échappé pour qu'aucun texte ne puisse fermer la balise <script>
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

/** Délai annoncé (2 à 3 jours en tout : création et impression, puis transport), au format que Google comprend */
const days = (minValue: number, maxValue: number) => ({ "@type": "QuantitativeValue", minValue, maxValue, unitCode: "DAY" });
export const DELIVERY_TIME = { "@type": "ShippingDeliveryTime", handlingTime: days(1, 2), transitTime: days(1, 1) };

/** Une adresse inconnue. Dans les deux langues : l'onglet s'écrit avant de savoir laquelle est la sienne. */
export const NOT_FOUND: Metadata = { title: "Page introuvable · الصفحة غير موجودة", robots: { index: false } };
