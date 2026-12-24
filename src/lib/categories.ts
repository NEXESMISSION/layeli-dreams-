import data from "@/content/categories.json";

/**
 * Les catégories du catalogue, écrites par design/catalogue-50/publier.mjs. Deux façons de chercher :
 * par envie (l'aventure, l'espace, les animaux…), ou par message et occasion (partager, un anniversaire, l'Aïd…).
 */
export type Category = { id: string; fr: string; ar: string; /** le mot du bouton */ court: { fr: string; ar: string }; /** l'histoire dont la couverture sert de vignette */ image: string; histoires: string[]; /** les histoires d'une autre catégorie qui y ont aussi leur place */ aussi: string[] };
export const CATEGORIES: Category[] = data.categories;
/** Les premières de la liste : les deux histoires qu'on peut déjà feuilleter (en grand), puis trois autres */
export const PICKS: string[] = data.choix;

/** Celles qui ont au moins une histoire en ligne : les autres n'existent pas pour le visiteur */
export const openCategories = (slugs: string[]) => CATEGORIES.filter((c) => c.histoires.some((s) => slugs.includes(s)));
/** Toutes les histoires d'une catégorie, les siennes d'abord */
export const inCategory = (c: Category) => [...c.histoires, ...c.aussi];

/** Tout le catalogue, bien mélangé : les premières choisies, puis une histoire de chaque catégorie à tour de rôle */
export function mixed(slugs: string[]): string[] {
  const turns = Array.from({ length: Math.max(...CATEGORIES.map((c) => c.histoires.length)) }, (_, i) => CATEGORIES.flatMap((c) => c.histoires[i] ?? [])).flat();
  return [...new Set([...PICKS, ...turns, ...slugs])].filter((s) => slugs.includes(s));
}
