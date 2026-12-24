/**
 * Les couvertures des livres : l'image sans texte, et le titre que le site écrit dessus (avec le prénom).
 * C'est tout ce que le téléphone reçoit ; ce qui est écrit dans les pages reste sur le serveur (lire.ts).
 * couvertures.json et <slug>.json sont écrits par design/books-v2/publish-site.mjs : ne pas les modifier à la main.
 */
import couvertures from "./couvertures.json";

/** Le titre d'une couverture dans une langue ; tailles et hauteur en pour cent de la largeur du livre */
export type CoverTitle = { lines: string[]; size: number; top: number; small?: string; smallSize?: number };
export type CoverV2 = { img: string; fr: CoverTitle; ar: CoverTitle };
/** `model` : l'enfant du livre, un garçon ou une fille ; `cover` : null tant qu'elle n'est pas dessinée (le site garde celle de l'histoire) */
const BOOKS = couvertures as Record<string, { model: "boy" | "girl"; cover: CoverV2 | null }>;

export const coverV2 = (slug: string): CoverV2 | null => BOOKS[slug]?.cover ?? null;
export const modelV2 = (slug: string): "boy" | "girl" | null => BOOKS[slug]?.model ?? null;
