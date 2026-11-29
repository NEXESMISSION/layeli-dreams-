import type { ColoringBook } from "./types";
import { VOYAGE_VERS_LA_LUNE } from "./voyage-vers-la-lune";

export * from "./types";

/** Les histoires qui existent déjà en vrai livre de coloriage (dessins dans public/books/<slug>/) */
const BOOKS: Record<string, ColoringBook> = {
  [VOYAGE_VERS_LA_LUNE.slug]: VOYAGE_VERS_LA_LUNE,
};

export function getBook(slug: string): ColoringBook | null {
  return BOOKS[slug] ?? null;
}
