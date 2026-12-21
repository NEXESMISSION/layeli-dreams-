import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { STATIC_PATHS } from "@/lib/indexnow";
import { absUrl, withLang } from "@/lib/site";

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
  const stories = await db.story.findMany({
    where: { active: true, custom: false },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, coverUrl: true, updatedAt: true, audience: true },
  });
  // pas d'histoire pour couples en ligne : la page « couples » n'est pas proposée à Google
  const couples = stories.some((s) => s.audience === "couples");
  const latest = stories.reduce<Date | undefined>((d, s) => (!d || s.updatedAt > d ? s.updatedAt : d), undefined);
  const priorities: Record<string, number> = { "/": 1, "/histoires": 0.9, "/histoires?pour=garcons": 0.9, "/histoires?pour=filles": 0.9, "/histoires?pour=couples": 0.9, "/sur-mesure": 0.8 };

  return [
    ...STATIC_PATHS.filter((p) => couples || p !== "/histoires?pour=couples").flatMap((p) => both(p, priorities[p] ?? 0.5, latest && p.startsWith("/histoires") ? { lastModified: latest } : {})),
    ...stories.flatMap((s) => [
      ...both(`/histoires/${s.slug}`, 0.8, { lastModified: s.updatedAt, images: [absUrl(`/og/${s.slug}`)] }),
      ...both(`/histoires/${s.slug}/lire`, 0.6, { lastModified: s.updatedAt }),
    ]),
  ];
}
