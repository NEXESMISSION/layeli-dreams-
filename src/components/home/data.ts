import "server-only";
import { db } from "@/lib/db";
import { storyGender } from "@/lib/catalog";
import { livreALire } from "@/content/books-v2/lire";
import { mixed } from "@/lib/categories";
import { getI18n, localizeStory } from "@/i18n/server";
import type { HomeData } from "./Home";

/** Les histoires et les prix, tels qu'ils sont dans l'admin */
export async function homeData(): Promise<HomeData> {
  const [{ t, lang }, all] = await Promise.all([getI18n(), db.story.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] })]);
  const stories = all
    .filter((s) => !s.custom && s.audience !== "couples")
    .map((s) => {
      const gender = storyGender(s.slug);
      return {
        slug: s.slug,
        coverUrl: s.coverUrl,
        price: s.price,
        gender,
        title: localizeStory(s, lang).title,
        sample: t(gender === "girl" ? "reader.default_girl" : "reader.default_boy"),
      };
    });
  // l'intérieur d'un vrai livre : quatre doubles pages, les premières de l'histoire (4 à 11)
  const inside = stories.map((s) => ({ slug: s.slug, book: livreALire(s.slug, lang, s.title) })).find((s) => s.book);
  return {
    lang,
    // bien mélangées : filles et garçons, un thème après l'autre
    stories: mixed(stories.map((s) => s.slug)).map((slug) => stories.find((s) => s.slug === slug)!),
    inside: inside ? { slug: inside.slug, pages: inside.book!.pages.slice(3, 11).map(({ url, v }) => ({ url, v })) } : null,
    customPrice: all.find((s) => s.custom)?.price ?? null,
  };
}
