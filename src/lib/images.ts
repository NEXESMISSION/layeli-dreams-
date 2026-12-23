import sets from "@/content/images.json";

const SETS: Record<string, number[]> = sets;
const small = (url: string, w: number) => url.replace(/\.\w+$/, `-${w}.webp`);

/**
 * Les images lourdes du site existent aussi en plus petit (design/images/alleger.py) :
 * chaque écran ne charge que ce qu'il affiche. `sizes` : la largeur affichée, comme en HTML.
 * Une image inconnue (couverture envoyée depuis l'admin…) reste telle quelle.
 */
export function imgSet(url: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  const widths = SETS[url];
  if (!widths) return { src: url };
  return { srcSet: widths.map((w) => `${small(url, w)} ${w}w`).join(", "), sizes, src: small(url, widths[widths.length - 1]) };
}

/** La grande image de chaque page produit : sa largeur affichée (la même ici et dans src/components/shop/Instant.tsx, pour ne la charger qu'une fois) */
export const COVER_SIZES = "(min-width: 1152px) 532px, (min-width: 768px) 46vw, 42vw";
/** Les deux autres produits : la même photo sur l'accueil, sous les histoires et sur leur page (design/accueil/images.py) */
export const PUZZLE_PICTURE = { src: (lang: string) => `/puzzle/photo-${lang}.webp`, sizes: "(min-width: 1152px) 532px, (min-width: 768px) 46vw, (min-width: 480px) 448px, 94vw" };
export const CUSTOM_PICTURE = { src: (_lang: string) => "/accueil/sur-mesure.webp", sizes: COVER_SIZES };

/** La plus petite version, pour une vignette */
export const imgThumb = (url: string) => (SETS[url] ? small(url, SETS[url][0]) : url);
