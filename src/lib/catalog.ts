import { cache } from "react";
import { db } from "@/lib/db";
import { modelV2 } from "@/content/books-v2";

/**
 * Au moment de construire le site : les histoires en ligne, pour préparer leurs pages.
 * null = la base ne répond pas (ou on construit sur l'ordinateur) : les pages se prépareront à la première visite.
 */
export const storiesAtBuild = cache(async (): Promise<string[] | null> => {
  if (process.env.LD_LOCAL === "1") return null;
  try {
    return (await db.story.findMany({ where: { active: true, custom: false }, select: { slug: true } })).map((s) => s.slug);
  } catch (e) {
    // en ligne : la mise en ligne s'arrête et l'ancien site reste, plutôt qu'un site dont aucune page n'est prête d'avance
    if (process.env.VERCEL) throw e;
    return null;
  }
});

/**
 * Pour qui est l'histoire : un garçon OU une fille (jamais les deux).
 * C'est le livre qui le dit (`model` dans design/books-v2/<slug>/story.json).
 * Le client n'a donc plus à choisir : le héros est déjà un garçon ou une fille.
 */
export type HeroGender = "boy" | "girl";
/** quand le livre ne le dit pas : la Lune, et les deux premières histoires, retirées (si on les remet un jour dans l'admin) */
const KNOWN: Record<string, HeroGender> = { "voyage-vers-la-lune": "boy", "explorateur-de-la-jungle": "boy", "royaume-des-reves": "girl" };
export const storyGender = (slug: string): HeroGender | null => modelV2(slug) ?? KNOWN[slug] ?? null;

/** Les listes filtrées : /histoires?pour=garcons… */
const LISTS = { garcons: "boy", filles: "girl", couples: "couple" } as const;
export type ListKey = keyof typeof LISTS;
const KEYS = Object.keys(LISTS) as ListKey[];
type Sorted = { slug: string; audience: string };

/** Les listes où se range une histoire. Créée dans l'admin sans livre dessiné : on ne sait pas pour qui, elle va aux garçons et aux filles. */
export function listsOf(s: Sorted): ListKey[] {
  const who = s.audience === "couples" ? "couple" : storyGender(s.slug);
  return KEYS.filter((k) => LISTS[k] === who || (!who && k !== "couples"));
}

/**
 * Les listes où il y a quelque chose. Les autres n'existent pas pour le visiteur : aucun lien, pas dans Google,
 * et leur adresse mène à /histoires. Dès qu'une histoire est mise « En ligne » dans l'admin, sa liste réapparaît partout.
 */
export const openLists = (stories: Sorted[]): ListKey[] => KEYS.filter((k) => stories.some((s) => listsOf(s).includes(k)));
