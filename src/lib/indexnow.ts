import "server-only";
import { openLists } from "./catalog";
import { db } from "./db";
import { hasPack, type PackRates } from "./pack";
import { getSettings } from "./settings";
import { IDEES } from "@/content/idees";
import { SITE_URL, absUrl, withLang } from "./site";

/**
 * IndexNow : prévient Bing (qui alimente aussi ChatGPT Search et Copilot), Yandex, Seznam…
 * dès qu'une page change. Cette clé est publique par nature : elle est servie dans /<clé>.txt.
 */
export const INDEXNOW_KEY = "25bf1b26bb1acf64ecfeaa1e50aa56cc";

/**
 * Les pages publiques fixes (sans ?lang). On ne propose jamais une page qui n'a rien à montrer :
 * une liste vide, le puzzle, les stickers ou le sur mesure cachés dans l'admin.
 */
export function publicPaths(active: { slug: string; audience: string; custom: boolean }[], { puzzlePrice, stickersPrice, ...rates }: PackRates & { puzzlePrice: number; stickersPrice: number }): string[] {
  const books = active.filter((s) => !s.custom);
  return [
    "/",
    "/histoires",
    ...openLists(books).map((k) => `/histoires?pour=${k}`),
    ...(hasPack(rates) ? ["/pack"] : []),
    ...(puzzlePrice > 0 ? ["/puzzle"] : []),
    ...(stickersPrice > 0 ? ["/stickers"] : []),
    ...(books.length < active.length ? ["/sur-mesure"] : []),
    "/idees",
    ...IDEES.map((i) => `/idees/${i.slug}`),
    "/questions",
    "/livraison",
    "/contact",
  ];
}

/** La page d'une histoire, en français et en arabe */
export function storyUrls(slug: string) {
  const p = `/histoires/${slug}`;
  return [absUrl(p), absUrl(withLang(p, "ar"))];
}

export async function allPublicUrls() {
  const [active, settings] = await Promise.all([db.story.findMany({ where: { active: true }, select: { slug: true, audience: true, custom: true } }), getSettings()]);
  return [...publicPaths(active, settings).flatMap((p) => [absUrl(p), absUrl(withLang(p, "ar"))]), ...active.filter((s) => !s.custom).flatMap((s) => storyUrls(s.slug))];
}

/** Envoie les adresses à IndexNow. Ne lève jamais d'erreur (le site ne doit pas en souffrir). */
export async function pingIndexNow(urls: string[]): Promise<boolean> {
  const host = new URL(SITE_URL).host;
  if (!urls.length || /localhost|127\.0\.0\.1/.test(host)) return false;
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: urls.slice(0, 10000) }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
