import { isBook } from "./constants";

/**
 * Le pack : plus elle prend d'histoires, moins elle paie. Rien à choisir, aucun code : la remise suit le nombre d'histoires du panier.
 * Avec une histoire, le puzzle et les stickers coûtent moins cher aussi (un de chaque par histoire).
 * Le navigateur et le serveur comptent avec cette même fonction : le total affiché est toujours celui de la commande.
 */
export type PackRates = {
  /** remise en %, dès 2, 3 et 4 histoires (0 = pas de remise à ce niveau) */
  pack2: number;
  pack3: number;
  pack4: number;
  /** en millimes, en moins sur le puzzle et sur les stickers quand il y a une histoire */
  packPuzzle: number;
  packStickers: number;
};
export const PACK_KEYS = ["pack2", "pack3", "pack4", "packPuzzle", "packStickers"] as const;

type Line = { audience: string; unitPrice: number; quantity: number };

/** La remise pour n histoires, en % : jamais moins que pour une histoire de moins */
export const packRate = (n: number, r: PackRates) => Math.max(0, ...([[2, r.pack2], [3, r.pack3], [4, r.pack4]] as const).filter(([min]) => n >= min).map(([, p]) => p));

/** Ce qu'elle gagne, en dinars ronds, sur les histoires ; puis sur le puzzle et les stickers */
export function packDiscount(lines: Line[], r: PackRates) {
  const books = lines.filter((l) => isBook(l.audience));
  const stories = books.reduce((n, l) => n + l.quantity, 0);
  const full = books.reduce((n, l) => n + l.unitPrice * l.quantity, 0);
  const onStories = Math.round((full * packRate(stories, r)) / 100_000) * 1000;
  const extra = (audience: string, less: number) => {
    let left = stories, sum = 0;
    for (const l of lines) {
      if (l.audience !== audience) continue;
      const n = Math.min(left, l.quantity);
      left -= n;
      sum += n * Math.min(less, l.unitPrice);
    }
    return sum;
  };
  return { stories, discount: Math.min(full, onStories) + extra("puzzle", r.packPuzzle) + extra("stickers", r.packStickers) };
}

/** Le pack est en vente (Admin → Paramètres : tout à 0 = pas de pack) */
export const hasPack = (r: PackRates) => Math.max(r.pack2, r.pack3, r.pack4) > 0;

