/**
 * Adresse publique du site. Quand vous aurez votre propre nom de domaine (ex. layelidreams.tn),
 * mettez-le dans la variable NEXT_PUBLIC_SITE_URL sur Vercel : tout le référencement suivra.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://layeli-dreams.vercel.app").replace(/\/+$/, "");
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
