/**
 * Adresse publique du site (domaine chez Hostinger, relié au projet Vercel « layeli-dreams »).
 * Pour en changer un jour : la variable NEXT_PUBLIC_SITE_URL sur Vercel, tout le référencement suit.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.layalistories.com").replace(/\/+$/, "");
/** Ancienne adresse, encore dans des liens partagés : ses pages renvoient vers la nouvelle */
export const OLD_HOST = "layeli-dreams.vercel.app";
/** Autres façons d'écrire la marque (le domaine et la page Facebook disent « Layali Stories ») */
export const ALSO_KNOWN_AS = ["Layeli", "Layali Stories", "LayaliStories", "ليالي", "ليالي دريمز"];
export const SITE_NAME = "Layeli Dreams";

export type SiteLang = "fr" | "ar";

/** Adresse complète (https://…) à partir d'un chemin du site */
export function absUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Même page en arabe : on ajoute ?lang=ar (le français est l'adresse sans paramètre) */
export function withLang(path: string, lang: SiteLang) {
  if (lang === "fr") return path;
  return `${path}${path.includes("?") ? "&" : "?"}lang=ar`;
}

/** Prix en dinars pour les données structurées (millimes → "39") */
export function dtValue(millimes: number) {
  return String(Math.round(millimes) / 1000);
}
