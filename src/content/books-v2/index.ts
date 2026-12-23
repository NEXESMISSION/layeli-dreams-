/**
 * Les livres : 20 pages dessinées d'après la photo de l'enfant (le site y écrit la phrase, le titre et le prénom).
 * Fichiers générés par design/books-v2/publish-site.mjs — ne pas modifier à la main.
 */
import dragon from "./mon-petit-dragon.json";
import lune from "./voyage-vers-la-lune.json";

/** Texte en français et en arabe ({name} = prénom, [garçon|fille] = accord) */
export type Bi = { fr: string; ar: string };
/** Une place dans l'image, en proportion (0 à 1) */
export type Box = { x: number; y: number; w: number; h: number };
export type BookV2Page = Bi & { n: number; img: string };
/** Le titre d'une couverture dans une langue ; tailles et hauteur en pour cent de la largeur du livre */
export type CoverTitle = { lines: string[]; size: number; top: number; small?: string; smallSize?: number };
/** L'image de la couverture, sans texte, et le titre que le site écrit dessus (avec le prénom) */
export type CoverV2 = { img: string; fr: CoverTitle; ar: CoverTitle };
/** Une page toute faite, une image par langue, et son texte pour ceux qui ne la voient pas */
export type ReadyPage = Bi & { alt: Bi };
export type BookV2 = {
  slug: string;
  /** l'enfant du modèle : le livre est pour un garçon ou pour une fille */
  model: "boy" | "girl";
  title: Bi;
  /** la photo qui a servi à dessiner, montrée à côté du titre (null : on ne la montre pas) */
  photo: string | null;
  total: number;
  box: Box;
  /** null tant que la couverture n'est pas dessinée (le site garde celle de l'histoire) */
  cover: CoverV2 | null;
  /** le dos du livre */
  back?: ReadyPage | null;
  /** la dernière page : le mot des parents */
  letter?: ReadyPage | null;
  pages: BookV2Page[];
};

const BOOKS: Record<string, BookV2> = Object.fromEntries(([lune, dragon] as BookV2[]).map((b) => [b.slug, b]));

/** Pages finies à partir desquelles le livre se lit en ligne */
const ENOUGH = 15;

/** Le livre à lire, dès qu'il a assez de pages. Sur l'ordinateur : dès la première, pour voir le travail. */
export function getBookV2(slug: string): BookV2 | null {
  const b = BOOKS[slug];
  if (!b || b.pages.length === 0) return null;
  if (b.pages.length < ENOUGH && process.env.NODE_ENV === "production") return null;
  return b;
}

/** L'enfant du modèle, même si le livre n'est pas fini */
export const modelV2 = (slug: string): BookV2["model"] | null => BOOKS[slug]?.model ?? null;

/** La nouvelle couverture (elle est finie avant les pages) */
export const coverV2 = (slug: string): CoverV2 | null => BOOKS[slug]?.cover ?? null;
