"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, MoveHorizontal } from "lucide-react";
import { Lili } from "@/components/icons";
import { NameField } from "@/components/shop/NameField";
import { PackBand } from "@/components/shop/PackBand";
import { useShop } from "@/components/shop/ShopProvider";
import { cn } from "@/lib/format";
import { openCategories } from "@/lib/categories";
import { HERO_SIZES } from "@/lib/images";
import type { Lang } from "@/i18n/dict";
import { Pic } from "@/components/Pic";
import { OpenBook } from "./OpenBook";
import { Ribbon } from "./Ribbon";
import { Steps } from "./Steps";
import { Products } from "./tiles";
import { Worlds } from "./Worlds";
import css from "./home.module.css";

export type HomeStory = { slug: string; title: string; /** le prénom d'exemple sur la couverture */ sample: string; coverUrl: string; gender: "boy" | "girl" | null; price: number };
export type InsidePage = { url: string; v: string };
export type HomeData = { lang: Lang; stories: HomeStory[]; /** des pages d'un vrai livre, celui qu'on peut feuilleter */ inside: { slug: string; pages: InsidePage[] } | null; /** l'histoire sur mesure, si elle est en ligne */ customPrice: number | null };

/** Sa photo d'un côté, son dessin de l'autre : on tire la barre. Elle bouge une fois toute seule pour montrer le geste. */
function BeforeAfter({ rtl }: { rtl: boolean }) {
  const { t } = useShop();
  const [x, setX] = useState(100);
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const auto = useRef(0);
  // en arabe la photo est à droite, en français à gauche : on lit toujours la photo d'abord
  const cut = rtl ? 100 - x : x;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setX(50);
      return;
    }
    const t0 = performance.now() + 500;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1900));
      // de la photo entière vers le dessin, puis retour au milieu
      const e = k < 0.62 ? 100 - 88 * (1 - (1 - k / 0.62) ** 3) : 12 + 36 * (1 - (1 - (k - 0.62) / 0.38) ** 3);
      setX(e);
      if (k < 1) auto.current = requestAnimationFrame(step);
    };
    auto.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(auto.current);
  }, []);

  const move = (clientX: number) => {
    const b = box.current!.getBoundingClientRect();
    const p = Math.min(97, Math.max(3, ((clientX - b.left) / b.width) * 100));
    setX(rtl ? 100 - p : p);
  };
  return (
    <div
      ref={box}
      className={cn(css.tile, css.pic, css.slider)}
      onPointerDown={(e) => {
        cancelAnimationFrame(auto.current);
        held.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e.clientX);
      }}
      onPointerMove={(e) => held.current && move(e.clientX)}
      onPointerUp={() => (held.current = false)}
      onPointerCancel={() => (held.current = false)}
    >
      <Pic url="/accueil/photo.webp" sizes={HERO_SIZES} alt={t("l1.alt_photo")} priority />
      <Pic url="/accueil/dessin.webp" sizes={HERO_SIZES} alt={t("l1.alt_page")} style={{ clipPath: rtl ? `inset(0 ${100 - cut}% 0 0)` : `inset(0 0 0 ${cut}%)` }} />
      <span aria-hidden className={css.bar} style={{ transform: `translateX(${cut}%)` }}>
        <span className={css.grip}><MoveHorizontal className="size-6" /></span>
      </span>
      <input
        type="range"
        min={3}
        max={97}
        value={Math.round(x)}
        onChange={(e) => {
          cancelAnimationFrame(auto.current);
          setX(Number(e.target.value));
        }}
        aria-label={t("l5.drag")}
        className="sr-only"
      />
      <span className="pointer-events-none absolute start-3 bottom-3 rounded-full bg-night-900/75 px-3.5 py-1.5 text-[13px] font-extrabold text-white transition-opacity" style={{ opacity: x > 26 ? 1 : 0 }}>{t("l5.photo")}</span>
      <span className="pointer-events-none absolute end-3 bottom-3 rounded-full bg-coral-600 px-3.5 py-1.5 text-[13px] font-extrabold text-white transition-opacity" style={{ opacity: x < 74 ? 1 : 0 }}>{t("l5.draw")}</span>
    </div>
  );
}

/** Combien de couvertures dans une rangée : assez pour qu'on ne voie pas la boucle */
const ROW = 10;
const fill = (l: HomeStory[]) => (l.length ? Array.from({ length: Math.max(ROW, l.length) }, (_, i) => l[i % l.length]) : l);

/**
 * L'accueil : son visage dans le livre, les couvertures qui défilent avec son prénom, le livre qui tourne ses pages,
 * comment commander, ce qu'il aime, et les deux autres produits. Un seul bouton : il mène à toutes les histoires.
 */
export function Home({ stories, inside, lang, customPrice }: HomeData) {
  const { t, price, count, ready } = useShop();
  const rtl = lang === "ar";
  const categories = useMemo(() => openCategories(stories.map((s) => s.slug)), [stories]);
  // deux rangées, jamais la même histoire dans les deux (sauf s'il y en a trop peu)
  const [one, two] = useMemo(() => {
    const few = stories.length < 2 * ROW;
    return [fill(few ? stories : stories.slice(0, ROW)), fill(few ? [...stories].reverse() : stories.slice(ROW, 2 * ROW))];
  }, [stories]);
  // le même prix partout : on l'écrit tel quel ; sinon, « dès … »
  const low = Math.min(...stories.map((s) => s.price));
  const from = stories.every((s) => s.price === low) ? price(low) : t("cu.from", { price: price(low) });

  // Téléphone : le puzzle, les stickers et le sur mesure ont leur bouton, celui du livre s'efface devant eux.
  // On regarde la ligne à 70 % de la hauteur de l'écran : est-elle sur ces cartes ?
  const others = useRef<HTMLDivElement>(null);
  const [aside, setAside] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setAside(e.isIntersecting), { rootMargin: "-70% 0px -30% 0px" });
    seen.observe(others.current!);
    return () => seen.disconnect();
  }, []);

  const order = (
    <Link href="/histoires" className="btn-primary min-h-[60px] w-full px-8 text-[17px] whitespace-nowrap max-[349px]:px-4 max-[349px]:text-[15px] min-[900px]:w-auto min-[900px]:min-h-[56px] min-[900px]:px-6 min-[1200px]:text-lg">
      {t("ln.make")} · {from} <ArrowRight className="size-5 rtl:rotate-180" />
    </Link>
  );

  return (
    <div className="mx-auto max-w-[1500px] px-3 pt-1 min-[640px]:px-4 min-[900px]:px-8">
      <div className={css.grid}>
        {/* Le titre ; sur ordinateur, le prénom et le bouton sont dedans */}
        <section className={cn(css.tile, css.head)}>
          <h1 className="font-semibold text-balance">{t("l5.title")}</h1>
          <p className="font-bold text-balance">{t("hm.sub")}</p>
          <div className={css.act}><NameField />{order}</div>
        </section>

        <BeforeAfter rtl={rtl} />

        {/* Les histoires défilent ; son prénom s'écrit sur toutes */}
        <section aria-label={t("cat.all_title")} className={css.flow}>
          <NameField className={css.nameHere} />
          <Ribbon stories={one} />
          <Ribbon stories={two} back />
        </section>
      </div>

      {/* Dedans : le vrai livre tourne ses pages ; le bouton l'ouvre pour de vrai */}
      {inside && (
        <section className={cn(css.block, css.inside)}>
          <div className={css.say}>
            <h2>{t("hm.inside")}</h2>
            <p>{t("hm.inside_text")}</p>
            <Link href={`/histoires/${inside.slug}?lire=1`} className={css.read}><Lili pose="read" className="size-10" /> {t("pv.open")}</Link>
          </div>
          <OpenBook pages={inside.pages} />
        </section>
      )}

      <section className={css.block}>
        <h2 className={css.h2}>{t("hm.how")}</h2>
        <Steps stories={stories} />
      </section>

      {/* Ce qu'il aime : une enseigne au néon par thème, ses histoires juste dessous */}
      {categories.length > 1 && <Worlds stories={stories} categories={categories} className={css.block} />}

      {/* Plusieurs histoires, moins cher */}
      <div className={cn(css.block, "empty:hidden")}><PackBand stories={stories} /></div>

      {/* Les autres produits, en grand */}
      <div ref={others} className={cn(css.block, "empty:hidden")}>
        <Products custom={customPrice} />
      </div>

      {/* Téléphone et tablette : le bouton reste sous le pouce (au téléphone, un panier commencé a déjà sa barre au même endroit) */}
      <div className={cn("sticky bottom-0 z-20 -mx-3 bg-gradient-to-t from-(--page) from-55% to-transparent px-3 pt-8 pb-[max(14px,env(safe-area-inset-bottom))] transition-[translate,visibility] duration-300 min-[640px]:-mx-4 min-[640px]:px-4 min-[900px]:hidden", aside && "invisible translate-y-full", ready && count > 0 && "max-md:hidden")}>{order}</div>
    </div>
  );
}
