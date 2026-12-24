"use client";

import Link from "next/link";
import type { Category } from "@/lib/categories";
import { useShop } from "./ShopProvider";
import { Slide } from "./Slide";
import { glow, Neon } from "./Neon";
import css from "./neon.module.css";

type Pick = (id: string | null) => void;

/** Une enseigne : un objet, un mot. Celle qui est choisie brille dans son cadre ; sans aucune histoire, elle est éteinte. */
function Sign({ c, i, on, n, onPick }: { c: Category | null; i: number; on: string | null; /** combien d'histoires, au téléphone */ n?: number; onPick: Pick }) {
  const { t, lang } = useShop();
  const id = c?.id ?? null;
  return (
    <Link
      href={c ? `/histoires?theme=${c.id}` : "/histoires"}
      prefetch={false}
      draggable={false}
      aria-current={id === on ? "true" : undefined}
      aria-disabled={n === 0 || undefined}
      data-stay
      className={css.sign}
      style={{ "--n": glow(id), "--i": i } as React.CSSProperties}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        if (n !== 0) onPick(id);
      }}
    >
      <span aria-hidden className={css.tube}><Neon id={id} /></span>
      <span className={css.word}>{c ? c.court[lang] : t("cat.tab_all")}{n !== undefined && <small> {n}</small>}</span>
    </Link>
  );
}

/** L'accueil : une rangée qui se fait glisser */
export function NeonRow({ categories, on, onPick }: { categories: Category[]; on: string | null; onPick: Pick }) {
  const { t } = useShop();
  return (
    <Slide label={t("cat.themes")} on={on} className={css.wide} rail={css.row}>
      {categories.map((c, i) => <Sign key={c.id} c={c} i={i} on={on} onPick={onPick} />)}
    </Slide>
  );
}

/** La page des histoires : tous les thèmes d'un coup d'œil, rien à ouvrir ni à faire glisser. Quatre par ligne au téléphone, une seule ligne sur ordinateur. */
export function NeonBoard({ categories, on, count, onPick }: { categories: Category[]; on: string | null; count: (c: Category | null) => number; onPick: Pick }) {
  const { t } = useShop();
  return (
    <nav aria-label={t("cat.themes")} className={css.board}>
      {[null, ...categories].map((c, i) => <Sign key={c?.id ?? "all"} c={c} i={i / 2} on={on} n={count(c)} onPick={onPick} />)}
    </nav>
  );
}
