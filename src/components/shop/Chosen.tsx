"use client";

import { ChevronUp, X } from "lucide-react";
import type { Category } from "@/lib/categories";
import { glow, Neon } from "./Neon";
import { useShop } from "./ShopProvider";
import css from "./chosen.module.css";

/** Au téléphone, quand les thèmes sont passés : ce qui est choisi, et combien d'histoires. On touche : la page remonte aux thèmes ; la croix efface tout. */
export function Chosen({ who, theme, n, onTop, onClear }: { who: { label: string; icon: React.ReactNode } | null; theme: Category | null; n: number; onTop: () => void; onClear: () => void }) {
  const { t, lang } = useShop();
  return (
    <div className={css.bar}>
      <button type="button" className={css.now} aria-label={t("cat.themes")} style={{ "--n": glow(theme?.id ?? null) } as React.CSSProperties} onClick={onTop}>
        {who?.icon}
        {(theme || !who) && <i aria-hidden><Neon id={theme?.id ?? null} /></i>}
        <b>{theme?.court[lang] ?? who?.label ?? t("cat.tab_all")}</b>
        <small>{n}</small>
        <ChevronUp className="ms-auto size-5" strokeWidth={2.6} />
      </button>
      {(who || theme) && <button type="button" className={css.clear} aria-label={t("flt.clear")} onClick={onClear}><X className="size-5" strokeWidth={2.6} /></button>}
    </div>
  );
}
