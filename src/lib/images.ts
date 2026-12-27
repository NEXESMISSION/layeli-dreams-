import sets from "@/content/images.json";
import type { Inside, StickerPack } from "./constants";

/** L'empreinte de l'image (elle change avec elle), puis les largeurs qui existent */
type Sizes = [version: string, ...widths: number[]];
const AVIF = sets.avif as unknown as Record<string, Sizes>;
const WEBP = sets.webp as unknown as Record<string, Sizes>;
const files = (url: string, [v, ...widths]: Sizes, ext: "avif" | "webp") => widths.map((w) => ({ w, src: `${url.replace(/\.\w+$/, "")}-${w}.${ext}?v=${v}` }));
const list = (l: { w: number; src: string }[]) => l.map((f) => `${f.src} ${f.w}w`).join(", ");

/** Une image à toutes ses tailles : `avif` pour presque tous les téléphones, `src` pour les vieux (iOS 15 et avant) */
export type Picture = { src: string; srcSet?: string; sizes?: string; avif?: string };

/**
 * Les images du site sont des aperçus, au plus léger (design/images/alleger.py), et chaque écran ne charge que la taille qu'il lui faut.
 * `sizes` : la largeur affichée, comme en HTML. Une image inconnue (couverture envoyée depuis l'admin…) reste telle quelle.
 */
export function picture(url: string, sizes: string): Picture {
  if (AVIF[url]) return { src: `${url}?v=${AVIF[url][0]}`, avif: list(files(url, AVIF[url], "avif")), sizes };
  if (!WEBP[url]) return { src: url };
  const all = files(url, WEBP[url], "webp");
  return { src: all[all.length - 1].src, ...(all.length > 1 ? { srcSet: list(all), sizes } : {}) };
}

/** Son aperçu flou (200 octets, dans la page elle-même), montré pendant que la vraie image arrive : les grandes images seulement */
export const preview = (url: string) => (sets.flou as Record<string, string | undefined>)[url];

/**
 * Un téléphone a deux ou trois points par pixel : la taille exacte pèserait trois fois plus lourd sans que l'œil y gagne.
 * On lui annonce donc une image moins large (`px` × 3 points = la largeur du fichier voulu).
 */
const phone = (px: number, others: string) => `(max-width: 640px) ${px}px, ${others}`;

/*
 * Chaque image annonce la même largeur partout où on la voit : le téléphone ne la charge qu'une fois, page après page,
 * et src/components/shop/Instant.tsx prépare exactement le même fichier pour la page suivante.
 */
/** Une couverture : il y en a toujours deux par ligne, ou une à côté d'un formulaire */
export const COVER_SIZES = phone(133, "(min-width: 1024px) 540px, 46vw");
/** La même dans la liste des histoires : au téléphone le même fichier, sur ordinateur six par ligne */
export const CARD_SIZES = phone(133, "(min-width: 640px) 230px, 46vw");
/** Les deux autres produits : la même photo sur l'accueil, sous les histoires et sur leur page (design/accueil/images.py) */
export const PRODUCT_SIZES = phone(213, "(min-width: 1024px) 711px, (min-width: 700px) 48vw, 94vw");
export const PUZZLE_PICTURE = (lang: string) => `/puzzle/photo-${lang}.webp`;
/** Une photo par pack : la première est aussi celle des cartes et du panier */
export const STICKERS_PICTURE = (pack: StickerPack = "love") => `/stickers/${pack}.webp`;
/** La même page du livre, à colorier ou en couleur */
export const INSIDE_PICTURE = (who: "boy" | "girl" | "couple", inside: Inside) => `/interieur/${who}-${inside}.webp`;
export const CUSTOM_PICTURE = "/accueil/sur-mesure.webp";
/** Sa photo et son dessin, en haut de l'accueil */
export const HERO_SIZES = phone(213, "(min-width: 1560px) 610px, (min-width: 1100px) 39vw, (min-width: 900px) 46vw, 94vw");
