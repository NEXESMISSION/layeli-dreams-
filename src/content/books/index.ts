import type { ColoringBook } from "./types";
import { VOYAGE_VERS_LA_LUNE } from "./voyage-vers-la-lune";
import { ROYAUME_DES_REVES } from "./royaume-des-reves";
import { EXPLORATEUR_DE_LA_JUNGLE } from "./explorateur-de-la-jungle";

export * from "./types";

/** Tous les scripts de livres de coloriage (même ceux dont les dessins ne sont pas encore faits) */
export const ALL_BOOKS: ColoringBook[] = [VOYAGE_VERS_LA_LUNE, ROYAUME_DES_REVES, EXPLORATEUR_DE_LA_JUNGLE];

/** Livres dont les dessins sont prêts (public/books/<slug>/) : seuls ceux-là apparaissent sur le site */
const READY = new Set(["voyage-vers-la-lune", "royaume-des-reves", "explorateur-de-la-jungle"]);

export function getBook(slug: string): ColoringBook | null {
  return READY.has(slug) ? (ALL_BOOKS.find((b) => b.slug === slug) ?? null) : null;
}
