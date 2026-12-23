/**
 * Découpe une image en vraies pièces de puzzle (petites languettes, toutes différentes).
 * Utilisé par l'aperçu de la page /puzzle et par les photos du produit (marketing/puzzle).
 */

type Pt = [number, number];
/** Un bord entre deux pièces : 10 points = 3 courbes de Bézier */
type Edge = Pt[];

export type JigsawPiece = { c: number; r: number; /** le contour, en SVG */ path: string; /** la case, sans les languettes */ x: number; y: number; w: number; h: number };
export type Jigsaw = {
  cols: number;
  rows: number;
  w: number;
  h: number;
  pieces: JigsawPiece[];
  /** toutes les lignes de coupe à l'intérieur (sans le tour) */
  cuts: string;
  /** jusqu'où une languette peut dépasser de sa case */
  overflow: number;
};

/** Le puzzle vendu : 120 pièces, 29 × 20 cm (couché) ou 20 × 29 cm (debout) */
export const PUZZLE = { pieces: 120, long: 12, short: 10, longCm: 29, shortCm: 20, ratio: 29 / 20 } as const;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v: number) => Math.round(v * 100) / 100;
const curves = (e: Edge) => `C${e.slice(1).map((p) => `${n(p[0])} ${n(p[1])}`).join(" ")}`;

export function makeJigsaw({ cols, rows, w, h, seed = 7, tab = 0.1, jitter = 0.035 }: { cols: number; rows: number; w: number; h: number; seed?: number; tab?: number; jitter?: number }): Jigsaw {
  const r01 = rng(seed);
  const j = () => (r01() * 2 - 1) * jitter;
  const cw = w / cols, ch = h / rows;

  /** Une ligne de bords qui se suivent : la courbe reste douce d'une pièce à l'autre */
  function line(count: number, at: (along: number, across: number, k: number) => Pt): Edge[] {
    const out: Edge[] = [];
    let lastE = j();
    let lastFlip = r01() > 0.5;
    for (let k = 0; k < count; k++) {
      const flip = r01() > 0.5;
      const a = k === 0 ? j() : flip === lastFlip ? -lastE : lastE;
      const [b, c, d, e] = [j(), j(), j(), j()];
      const s = flip ? -1 : 1;
      const p = (along: number, across: number) => at(along, across * s, k);
      out.push([
        p(0, 0), p(0.2, a), p(0.5 + b + d, -tab + c), p(0.5 - tab + b, tab + c),
        p(0.5 - 2 * tab + b - d, 3 * tab + c), p(0.5 + 2 * tab + b - d, 3 * tab + c), p(0.5 + tab + b, tab + c),
        p(0.5 + b + d, -tab + c), p(0.8, e), p(1, 0),
      ]);
      lastE = e;
      lastFlip = flip;
    }
    return out;
  }

  // la languette garde la même taille dans les deux sens, même si les cases ne sont pas carrées
  const m = Math.min(cw, ch);
  const hor: Edge[][] = []; // hor[r][c] : le bord entre (c, r-1) et (c, r)
  for (let r = 1; r < rows; r++) hor[r] = line(cols, (al, ac, k) => [(k + 0.5 + (al - 0.5) * (Math.abs(al - 0.5) < 0.31 ? m / cw : 1)) * cw, r * ch + ac * m]);
  const ver: Edge[][] = []; // ver[c][r] : le bord entre (c-1, r) et (c, r)
  for (let c = 1; c < cols; c++) ver[c] = line(rows, (al, ac, k) => [c * cw + ac * m, (k + 0.5 + (al - 0.5) * (Math.abs(al - 0.5) < 0.31 ? m / ch : 1)) * ch]);

  const back = (e: Edge): Edge => [...e].reverse();
  const pieces: JigsawPiece[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * ch;
      const top = r === 0 ? `L${n(x + cw)} ${n(y)}` : curves(hor[r][c]);
      const right = c === cols - 1 ? `L${n(x + cw)} ${n(y + ch)}` : curves(ver[c + 1][r]);
      const bottom = r === rows - 1 ? `L${n(x)} ${n(y + ch)}` : curves(back(hor[r + 1][c]));
      const left = c === 0 ? `L${n(x)} ${n(y)}` : curves(back(ver[c][r]));
      pieces.push({ c, r, x, y, w: cw, h: ch, path: `M${n(x)} ${n(y)}${top}${right}${bottom}${left}Z` });
    }

  const cut = (e: Edge) => `M${n(e[0][0])} ${n(e[0][1])}${curves(e)}`;
  const cuts = [...hor.slice(1).flat(), ...ver.slice(1).flat()].map(cut).join("");
  return { cols, rows, w, h, pieces, cuts, overflow: m * (3 * tab + jitter + 0.02) };
}
