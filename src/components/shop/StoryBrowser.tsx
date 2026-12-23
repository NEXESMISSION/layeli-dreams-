"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BrandIcon } from "@/components/icons";
import type { ListKey } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { useShop } from "./ShopProvider";
import css from "./stories.module.css";

const FILTERS = [
  { key: null, label: "cat.tab_all", title: "home.stories_title", icon: null },
  { key: "garcons", label: "cat.tab_boys", title: "ft.boys", icon: "boy" },
  { key: "filles", label: "cat.tab_girls", title: "ft.girls", icon: "girl" },
  { key: "couples", label: "nav.couples", title: "home.couples_title", icon: "couple" },
] as const;

export type BrowserItem = { slug: string; /** les listes où elle se range */ lists: ListKey[]; card: React.ReactNode };

/** L'adresse a changé (filtre, menu, touche Retour) : la liste suit. À part, pour que la page reste prête d'avance. */
function Follow({ onChange }: { onChange: (pour: string | null) => void }) {
  const pour = useSearchParams().get("pour");
  useEffect(() => onChange(pour), [pour, onChange]);
  return null;
}

/**
 * Toutes les histoires, avec un filtre qui répond tout de suite : rien ne se recharge, l'adresse suit
 * (/histoires?pour=filles se partage et se retrouve). Le puzzle et le sur mesure (`more`) sont toujours dessous.
 */
export function StoryBrowser({ items, more, pour: asked }: { items: BrowserItem[]; more: React.ReactNode; /** le filtre de la page, telle qu'elle est prête d'avance */ pour: string | null }) {
  const { t } = useShop();
  const [pour, setPour] = useState(asked);
  // un filtre vide ne se propose pas
  const filters = FILTERS.map((f) => ({ ...f, n: items.filter((i) => !f.key || i.lists.includes(f.key)).length })).filter((f) => !f.key || f.n > 0);
  const on = filters.find((f) => f.key === pour) ?? filters[0];
  const shown = items.filter((i) => !on.key || i.lists.includes(on.key));

  return (
    <>
      <Suspense>
        <Follow onChange={setPour} />
      </Suspense>
      <h1 className="text-center text-3xl font-semibold sm:text-4xl">{t(on.title)}</h1>

      {/* un seul genre d'histoires : rien à filtrer */}
      {filters.length > 2 && (
        <nav className="no-scrollbar -mx-3 mt-3 -mb-[18px] flex overflow-x-auto px-3 pt-2.5 pb-7 min-[640px]:-mx-4 min-[640px]:px-4 lg:mx-0" aria-label={t("cat.filter")}>
          <div className="mx-auto flex rounded-full bg-white p-1.5 shadow-soft sm:gap-1">
            {filters.map((f) => {
              const href = f.key ? `/histoires?pour=${f.key}` : "/histoires";
              const active = f.key === on.key;
              return (
                <Link
                  key={f.label}
                  href={href}
                  prefetch={false}
                  aria-current={active ? "true" : undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    window.history.replaceState(null, "", href);
                  }}
                  className={cn(
                    "inline-flex h-11 shrink-0 items-center gap-1 rounded-full text-[14px] font-extrabold whitespace-nowrap transition-colors sm:h-12 sm:gap-1.5 sm:text-[16px]",
                    f.icon ? "ps-1.5 pe-3 sm:ps-2 sm:pe-5" : "px-3 sm:px-5",
                    active ? "bg-night-800 text-white" : "text-ink/70 hover:bg-lavender hover:text-ink",
                  )}
                >
                  {/* un rond clair sous l'icône choisie : leurs cheveux sont de la couleur du bouton */}
                  {f.icon && <span className={cn("rounded-full p-0.5", active && "bg-white")}><BrandIcon name={f.icon} className="size-7 sm:size-8" /></span>}
                  <span className="inline-flex items-baseline gap-1">
                    {t(f.label)}
                    <span className={cn("text-[13px] max-[349px]:hidden", active ? "text-white/70" : "text-ink/65")}>{f.n}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      <div className={cn("mt-4", css.list, shown.length > 2 && css.many, items.length > 3 && css.four)}>
        {shown.map((i) => (
          <div key={`${on.label}-${i.slug}`} className="animate-step">{i.card}</div>
        ))}
      </div>
      <div className={shown.length > 2 ? "mt-12 sm:mt-16" : "mt-2.5 min-[900px]:mt-3.5"}>{more}</div>
    </>
  );
}
