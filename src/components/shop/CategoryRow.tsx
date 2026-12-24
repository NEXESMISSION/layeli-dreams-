"use client";

import Link from "next/link";
import type { Category } from "@/lib/categories";
import { useShop } from "./ShopProvider";
import css from "./stories.module.css";

/**
 * Les catégories, un mot chacune, dans une barre blanche comme celle du haut, quand la scène est passée.
 * Au téléphone elle se fait glisser ; sur ordinateur tout tient sur une ligne.
 */
export function CategoryRow({ categories, on, onPick }: { categories: Category[]; /** celle qui est choisie ; null : toutes ; rien : on n'est pas sur la page des histoires */ on?: string | null; /** sur la page des histoires, rien ne se recharge */ onPick?: (id: string | null) => void }) {
  const { t, lang } = useShop();
  return (
    <nav aria-label={t("cat.themes")} className={css.cats}>
      {[{ id: null, court: { fr: t("cat.tab_all"), ar: t("cat.tab_all") } }, ...categories].map((c) => (
        <Link
          key={c.id}
          href={c.id ? `/histoires?theme=${c.id}` : "/histoires"}
          prefetch={false}
          draggable={false}
          data-stay
          aria-current={on !== undefined && c.id === on ? "true" : undefined}
          className={css.cat}
          onClick={(e) => {
            if (!onPick || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            onPick(c.id);
          }}
        >
          {c.court[lang]}
        </Link>
      ))}
    </nav>
  );
}
