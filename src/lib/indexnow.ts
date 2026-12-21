import "server-only";
import { db } from "./db";
import { SITE_URL, absUrl, withLang } from "./site";

/**
 * IndexNow : prévient Bing (qui alimente aussi ChatGPT Search et Copilot), Yandex, Seznam…
 * dès qu'une page change. Cette clé est publique par nature : elle est servie dans /<clé>.txt.
 */
export const INDEXNOW_KEY = "25bf1b26bb1acf64ecfeaa1e50aa56cc";

/** Pages publiques fixes (sans ?lang) */
export const STATIC_PATHS = ["/", "/histoires", "/histoires?pour=garcons", "/histoires?pour=filles", "/histoires?pour=couples", "/sur-mesure", "/livraison", "/contact"];

/** Fiche + lecteur d'une histoire, en français et en arabe */
export function storyUrls(slug: string) {
  return [`/histoires/${slug}`, `/histoires/${slug}/lire`].flatMap((p) => [absUrl(p), absUrl(withLang(p, "ar"))]);
}

export async function allPublicUrls() {
  const stories = await db.story.findMany({ where: { active: true, custom: false }, select: { slug: true } });
  return [...STATIC_PATHS.flatMap((p) => [absUrl(p), absUrl(withLang(p, "ar"))]), ...stories.flatMap((s) => storyUrls(s.slug))];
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
