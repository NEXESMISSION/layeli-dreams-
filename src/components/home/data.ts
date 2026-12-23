import "server-only";
import { db } from "@/lib/db";
import { storyGender } from "@/lib/catalog";
import { getI18n, localizeStory } from "@/i18n/server";
import type { HomeData } from "./order";

/** Les histoires et les prix, tels qu'ils sont dans l'admin */
export async function homeData(): Promise<HomeData> {
  const [{ t, lang }, all] = await Promise.all([getI18n(), db.story.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] })]);
  const stories = all
    .filter((s) => !s.custom && s.audience !== "couples")
    .map((s) => {
      const gender = storyGender(s.slug);
      return {
        id: s.id,
        slug: s.slug,
        titles: { fr: s.title, ar: s.titleAr || s.title },
        coverUrl: s.coverUrl,
        audience: "kids" as const,
        price: s.price,
        photosRequired: s.photosRequired,
        gender,
        title: localizeStory(s, lang).title,
        sample: t(gender === "girl" ? "reader.default_girl" : "reader.default_boy"),
      };
    });
  return { lang, stories, customPrice: all.find((s) => s.custom)?.price ?? null };
}
