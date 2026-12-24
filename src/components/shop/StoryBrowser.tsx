"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { memo, Suspense, useCallback, useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import type { ListKey } from "@/lib/catalog";
import { inCategory, mixed, openCategories, type Category } from "@/lib/categories";
import { useChildName } from "@/lib/child-name";
import { cn } from "@/lib/format";
import { CARD_SIZES } from "@/lib/images";
import type { Lang } from "@/i18n/dict";
import { BookCover } from "./BookCover";
import { CategoryRow } from "./CategoryRow";
import { Chosen } from "./Chosen";
import { calm, fly } from "./fly";
import { NameField } from "./NameField";
import { glow } from "./Neon";
import { NeonBoard } from "./NeonRow";
import neon from "./neon.module.css";
import { useShop } from "./ShopProvider";
import css from "./stories.module.css";

const FILTERS = [
  { key: null, label: "cat.tab_all", title: "home.stories_title", icon: null },
  { key: "garcons", label: "cat.tab_boys", title: "ft.boys", icon: "boy" },
  { key: "filles", label: "cat.tab_girls", title: "ft.girls", icon: "girl" },
  { key: "couples", label: "nav.couples", title: "home.couples_title", icon: "couple" },
] as const;

export type BrowserItem = { slug: string; /** les listes où elle se range */ lists: ListKey[]; title: string; /** l'histoire en une phrase */ line: string; /** le prénom d'exemple sur la couverture */ sample: string; forLabel: string; gender: "boy" | "girl" | null; coverUrl: string; price: number };
const address = ({ pour, theme }: Choice) => {
  const q = [pour && `pour=${pour}`, theme && `theme=${theme}`].filter(Boolean).join("&");
  return `/histoires${q && `?${q}`}`;
};

type Choice = { pour: string | null; theme: string | null };

/** L'adresse a changé (filtre, menu, touche Retour) : la liste suit. À part, pour que la page reste prête d'avance. */
function Follow({ onChange }: { onChange: (a: Choice) => void }) {
  const q = useSearchParams(), pour = q.get("pour"), theme = q.get("theme");
  // avant de peindre : quand elle revient d'une histoire, le mur est déjà le sien et la page retrouve sa place
  useLayoutEffect(() => onChange({ pour, theme }), [pour, theme, onChange]);
  return null;
}

/** Elle a demandé à tout voir : c'est encore ouvert quand elle revient d'une histoire */
let wasOpen = false;

/** Au téléphone, combien de couvertures avant le bouton « voir toutes » */
const FIRST = 12;

/** Un livre du mur. Il se penche vers la souris et dit son histoire en une phrase ; un clic, et sa couverture s'envole jusqu'à sa page. */
const Card = memo(function Card({ s, name, lang, i, alt, go }: { s: BrowserItem; name: string; lang: Lang; i: number; alt: string; go: string }) {
  const router = useRouter();
  const href = `/histoires/${s.slug}`;
  return (
    <Link
      href={href}
      data-slug={s.slug}
      className={cn(css.card, i >= FIRST && css.later)}
      onClick={(e) => fly(e, href, router)}
    >
      <span data-book className={css.book}>
        <BookCover slug={s.slug} lang={lang} title={s.title} name={name || s.sample} forLabel={s.forLabel} gender={s.gender} coverUrl={s.coverUrl} alt={alt} priority={i < 2} sizes={CARD_SIZES} bare />
        <span aria-hidden className={css.light} />
        <span aria-hidden className={css.line}>
          {s.line}
          <b>{go} <ArrowRight className="size-4 rtl:rotate-180" /></b>
        </span>
      </span>
    </Link>
  );
});

/**
 * Toutes les histoires. En haut, la scène de nuit : le prénom de l'enfant (il s'écrit aussitôt sur toutes les couvertures), garçon ou fille,
 * et les catégories en enseignes au néon (NeonBoard), toutes sous les yeux. Dessous, le mur : quand on choisit, les livres glissent à leur nouvelle place.
 * Rien ne se recharge, et l'adresse suit (/histoires?theme=espace se partage et se retrouve). Le puzzle et le sur mesure (`more`) sont toujours dessous.
 */
export function StoryBrowser({ items, more, custom, pour: first }: { items: BrowserItem[]; more: React.ReactNode; /** l'histoire sur mesure est en vente */ custom: boolean; /** le filtre de la page, telle qu'elle est prête d'avance */ pour: string | null }) {
  const { t, lang, price } = useShop();
  const [asked, setAsked] = useState<Choice>({ pour: first, theme: null });
  const [open, setOpen] = useState(() => wasOpen);
  const follow = useCallback((a: Choice) => setAsked((b) => (a.pour === b.pour && a.theme === b.theme ? b : a)), []);
  const name = useDeferredValue(useChildName()).trim();

  const slugs = items.map((i) => i.slug);
  const categories = openCategories(slugs);
  const theme = categories.find((c) => c.id === asked.theme) ?? null;
  // un filtre qui n'a rien du tout ne se propose pas
  const filters = FILTERS.filter((f) => !f.key || items.some((i) => i.lists.includes(f.key)));
  const on = filters.find((f) => f.key === asked.pour) ?? filters[0];
  const inside = (c: Category | null) => (c ? inCategory(c) : mixed(slugs)).flatMap((s) => items.find((i) => i.slug === s) ?? []).filter((i) => !on.key || i.lists.includes(on.key));
  const shown = inside(theme);
  const low = Math.min(...items.map((i) => i.price));
  // les cases vides à la fin du mur, selon le nombre de colonnes
  const n = shown.length, rest = { r2: n % 2, r4: (4 - (n % 4)) % 4, r6: (6 - (n % 6)) % 6 };

  /* Le mouvement du mur : où était chaque livre juste avant, puis il glisse jusqu'à sa nouvelle place ; ceux qui arrivent se posent l'un après l'autre. */
  const wall = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), before = useRef<Map<string, DOMRect> | null>(null), last = useRef<string | null>(null);
  const books = () => [...wall.current!.querySelectorAll<HTMLElement>("[data-slug]")];
  const go = (a: Choice, fromBar = false) => {
    // la barre du haut : on revient à la scène, où la catégorie choisie est ouverte
    if (fromBar) window.scrollTo({ top: 0, behavior: "instant" });
    before.current = fromBar ? null : new Map(books().map((el) => [el.dataset.slug!, el.getBoundingClientRect()]));
    setAsked(a); // tout de suite ; l'adresse suit
    window.history.replaceState(null, "", address(a));
    // petit téléphone : les histoires sont sous le pli, la page descend juste assez pour les montrer
    const top = wall.current!.getBoundingClientRect().top, h = window.innerHeight;
    if (!fromBar && top > h * 0.8) requestAnimationFrame(() => window.scrollBy({ top: top - h * 0.5, behavior: calm() ? "instant" : "smooth" }));
  };

  const list = shown.map((s) => s.slug).join();
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    const same = last.current === null || last.current === list;
    last.current = list;
    if (same || calm()) return;
    let k = 0;
    const at = books().map((el) => [el, el.getBoundingClientRect()] as const);
    for (const [el, b] of at) {
      if (!b.width || b.bottom < 0 || b.top > window.innerHeight + 80) continue;
      const a = was?.get(el.dataset.slug!);
      if (a?.width) el.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(0.3, 0.9, 0.25, 1)" });
      else el.animate([{ opacity: 0, transform: "translateY(26px) scale(0.9)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: Math.min(k++ * 28, 340), easing: "cubic-bezier(0.2, 0.9, 0.3, 1.15)", fill: "backwards" });
    }
  }, [list]);

  // la scène est passée : les catégories restent sous la main, en une ligne
  const [dock, setDock] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setDock(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-90px 0px 0px" });
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, []);

  /** Le livre sous la souris se penche vers elle */
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const card = (e.target as Element).closest<HTMLElement>("[data-slug]");
    if (!card) return;
    const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    card.style.cssText = `--rx:${((0.5 - y) * 13).toFixed(1)}deg;--ry:${((x - 0.5) * 15).toFixed(1)}deg;--mx:${(x * 100).toFixed(0)}%;--my:${(y * 100).toFixed(0)}%`;
  };

  return (
    <>
      <Suspense>
        <Follow onChange={follow} />
      </Suspense>

      <section ref={stage} className={cn(css.stage, neon.night)} style={{ "--glow": glow(theme?.id ?? null) } as React.CSSProperties}>
        <div className={css.title}>
          <h1>{t(on.title)}</h1>
          <p>
            {t(on.key === "filles" ? "cat.lead_girls" : "cat.lead")} <span className={css.price}>{items.every((i) => i.price === low) ? price(low) : t("cu.from", { price: price(low) })}</span>
          </p>
        </div>

        <div className={css.tools}>
          <NameField />

          {/* un seul genre d'histoires : rien à filtrer */}
          {filters.length > 2 && (
            <nav className={css.who} aria-label={t("cat.filter")} style={{ "--n": filters.length, "--at": filters.indexOf(on) } as React.CSSProperties}>
              {filters.map((f) => {
                const to = { pour: f.key, theme: theme?.id ?? null };
                return (
                  <Link
                    key={f.label}
                    href={address(to)}
                    prefetch={false}
                    aria-current={f.key === on.key ? "true" : undefined}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                      e.preventDefault();
                      go(to);
                    }}
                  >
                    {/* un rond clair sous l'icône : leurs cheveux sont de la couleur de la nuit */}
                    {f.icon && <span><BrandIcon name={f.icon} className="size-6" /></span>}
                    {t(f.label)}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        {categories.length > 1 && <NeonBoard categories={categories} on={theme?.id ?? null} count={(c) => inside(c).length} onPick={(id) => go({ pour: on.key, theme: id })} />}
      </section>

      {categories.length > 1 && (
        <div className={css.dock} data-on={dock || undefined} inert={!dock}>
          <div className={css.phone}>
            <Chosen who={on.key ? { label: t(on.label), icon: on.icon && <BrandIcon name={on.icon} className="size-7" /> } : null} theme={theme} n={n} onTop={() => window.scrollTo({ top: 0, behavior: calm() ? "instant" : "smooth" })} onClear={() => go({ pour: null, theme: null }, true)} />
          </div>
          <CategoryRow categories={categories} on={theme?.id ?? null} onPick={(id) => go({ pour: on.key, theme: id }, true)} />
        </div>
      )}

      <div ref={wall} className={cn(css.wall, !open && n > FIRST && css.short)} data-named={name ? "" : undefined} onPointerMove={tilt}>
        {n === 0 && <p className="col-span-full py-10 text-center font-bold text-ink/70">{t("cat.none")}</p>}
        {shown.map((s, i) => (
          <Card key={s.slug} s={s} i={i} lang={lang} name={s.gender ? name : ""} alt={t("card.cover_alt", { title: s.title })} go={t("card.choose")} />
        ))}
        {custom && n > 0 && (
          <Link href="/sur-mesure" className={cn(css.other, css.later)} data-r2={rest.r2} data-r4={rest.r4} data-r6={rest.r6} style={{ "--r2": rest.r2, "--r4": rest.r4, "--r6": rest.r6 } as React.CSSProperties}>
            <strong>{t("cat.other")}</strong>
            <span><ArrowRight className="size-5 rtl:rotate-180" /></span>
          </Link>
        )}
        <div className={css.more}>
          <button type="button" className="btn-primary min-h-[56px] w-full text-[17px]" onClick={() => setOpen((wasOpen = true))}>{t("cat.see_all", { n })}</button>
        </div>
      </div>
      <div className="mt-2.5 min-[640px]:mt-3.5">{more}</div>
    </>
  );
}
