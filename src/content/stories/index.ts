import { KIDS_CLASSICS } from "./kids-classics";
import { KIDS_JOBS } from "./kids-jobs";
import { KIDS_FAMILY } from "./kids-family";
import { COUPLES } from "./couples";
import type { StoryContent } from "./types";

export * from "./types";

/** Texte complet de chaque histoire, par adresse (slug) de l'histoire */
export const STORY_CONTENT: Record<string, StoryContent> = Object.fromEntries(
  [...KIDS_CLASSICS, ...KIDS_JOBS, ...KIDS_FAMILY, ...COUPLES].map((s) => [s.slug, s]),
);

export function getStoryContent(slug: string): StoryContent | null {
  return STORY_CONTENT[slug] ?? null;
}
