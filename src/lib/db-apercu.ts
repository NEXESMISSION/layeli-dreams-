import fs from "node:fs";
import path from "node:path";
import type { Story } from "@prisma/client";

/**
 * L'aperçu de la prochaine mise en ligne, seulement sur l'ordinateur (voir db.ts) : les histoires se lisent comme si
 * design/books-v2/mise-en-ligne.json était déjà dans la base. Rien n'est écrit. Pour le faire en vrai : mise-en-ligne.mjs.
 */
export type Row = Story & { _count: { items: number } };
type Fields = Record<string, unknown>;
type Args = { where?: Fields; orderBy?: Fields | Fields[]; select?: Fields; include?: Fields } | undefined;

/** Les lectures que le site fait sur les histoires ; les autres vont à la vraie base */
export const PREVIEWED = new Set(["findMany", "findFirst", "findUnique", "count"]);

/** Toutes les histoires de la base, avec le changement par-dessus */
export function withChange(rows: Row[]): Row[] {
  // turbopackIgnore : ce fichier ne part pas en ligne avec le site
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), "design/books-v2/mise-en-ligne.json");
  if (!fs.existsSync(file)) return rows;
  const { ajouter, modifier } = JSON.parse(fs.readFileSync(file, "utf8")) as {
    ajouter: Omit<Row, "createdAt" | "updatedAt" | "_count">[];
    modifier: Record<string, Partial<Story>>;
  };
  // celles qui sont déjà dans la base n'ont plus à être imitées
  const known = new Set(rows.map((r) => r.slug));
  const now = new Date();
  return [...rows.map((r) => ({ ...r, ...modifier[r.slug] })), ...ajouter.filter((a) => !known.has(a.slug)).map((a) => ({ ...a, createdAt: now, updatedAt: now, _count: { items: 0 } }))];
}

/** { active: true }, { id: { in: […] } }, { slug, NOT: { id } } : ce que le site demande, rien de plus */
function fits(row: Fields, where: Fields = {}): boolean {
  return Object.entries(where).every(([k, v]) => {
    if (v === undefined) return true;
    if (k === "NOT") return !fits(row, v as Fields);
    if (v === null || typeof v !== "object") return row[k] === v;
    if ("in" in v) return (v.in as unknown[]).includes(row[k]);
    throw new Error(`db-apercu.ts ne connaît pas la condition ${k} : ${JSON.stringify(v)}`);
  });
}

const compare = (a: unknown, b: unknown) => ((a as number) < (b as number) ? -1 : (a as number) > (b as number) ? 1 : 0);

/** La réponse que Prisma donnerait à cette lecture */
export function answer(rows: Row[], operation: string, args: Args): unknown {
  const { where, orderBy, select, include } = args ?? {};
  const found = (rows as Fields[]).filter((r) => fits(r, where));
  if (operation === "count") return found.length;
  const order = [orderBy ?? []].flat().flatMap((o) => Object.entries(o));
  found.sort((a, b) => order.reduce((d, [k, dir]) => d || compare(a[k], b[k]) * (dir === "desc" ? -1 : 1), 0));
  const list = found.map(({ _count, ...row }) =>
    select ? Object.fromEntries(Object.keys(select).map((k) => [k, k === "_count" ? _count : row[k]])) : include?._count ? { ...row, _count } : row,
  );
  return operation === "findMany" ? list : (list[0] ?? null);
}
