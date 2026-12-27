import "server-only";
import { cache } from "react";
import { storyGender, type HeroGender } from "./catalog";
import { mixed } from "./categories";
import { db } from "./db";

/** Une histoire qu'on peut ajouter d'un appui : on sait pour qui elle est, et une photo suffit */
export type PackStory = { id: string; slug: string; titles: { fr: string; ar: string }; coverUrl: string; gender: HeroGender; price: number };

/** Les histoires d'enfants en ligne, dans le même ordre que la page des histoires */
export const getPackStories = cache(async (): Promise<PackStory[]> => {
  const active = await db.story.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, slug: true, title: true, titleAr: true, coverUrl: true, price: true, audience: true, custom: true, photosRequired: true },
  });
  const rows = active.filter((s) => !s.custom && s.audience !== "couples" && s.photosRequired <= 1);
  const bySlug = new Map(rows.map((s) => [s.slug, s]));
  return mixed(rows.map((s) => s.slug)).flatMap((slug) => {
    const s = bySlug.get(slug)!, gender = storyGender(slug);
    return gender ? [{ id: s.id, slug, titles: { fr: s.title, ar: s.titleAr || s.title }, coverUrl: s.coverUrl, gender, price: s.price }] : [];
  });
});
