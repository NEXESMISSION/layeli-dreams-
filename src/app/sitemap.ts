import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { publicPaths } from "@/lib/indexnow";
import { getSettings } from "@/lib/settings";
import { absUrl, withLang } from "@/lib/site";
import { shareImage } from "@/lib/share";

// toujours à jour : une histoire ajoutée dans l'admin apparaît tout de suite
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** Next écrit les adresses telles quelles dans le XML : « & » doit être échappé sinon Google rejette le fichier */
const xml = (url: string) => url.replace(/&/g, "&amp;");

/** Une page = 2 adresses (français + arabe), chacune annonçant l'autre (hreflang) */
function both(path: string, priority: number, extra: Partial<Entry> = {}): Entry[] {
  const languages = { "fr-TN": xml(absUrl(path)), "ar-TN": xml(absUrl(withLang(path, "ar"))), "x-default": xml(absUrl(path)) };
  return (["fr", "ar"] as const).map((lang) => ({
    url: xml(absUrl(withLang(path, lang))),
    changeFrequency: "weekly",
    priority: lang === "fr" ? priority : Math.max(0.1, priority - 0.1),
    alternates: { languages },
    ...extra,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [active, settings] = await Promise.all([
    db.story.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { slug: true, updatedAt: true, audience: true, custom: true } }),
    getSettings(),
  ]);
  const stories = active.filter((s) => !s.custom);
  const latest = stories.reduce<Date | undefined>((d, s) => (!d || s.updatedAt > d ? s.updatedAt : d), undefined);
  const priority = (p: string) => (p === "/" ? 1 : p.startsWith("/histoires") || p === "/pack" || p === "/puzzle" || p === "/stickers" ? 0.9 : p === "/sur-mesure" ? 0.8 : p.startsWith("/idees") ? 0.7 : 0.5);

  return [
    // seulement les pages qui ont quelque chose à montrer (voir publicPaths)
    ...publicPaths(active, settings).flatMap((p) => both(p, priority(p), latest && p.startsWith("/histoires") ? { lastModified: latest } : {})),
    // both() : le français, puis l'arabe ; chacun avec son image
    ...stories.flatMap((s) => both(`/histoires/${s.slug}`, 0.8, { lastModified: s.updatedAt }).map((e, i) => ({ ...e, images: [absUrl(shareImage(s.slug, i ? "ar" : "fr"))] }))),
  ];
}
