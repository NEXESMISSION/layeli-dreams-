"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, MoveHorizontal } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { BookCover } from "@/components/shop/BookCover";
import { useShop } from "@/components/shop/ShopProvider";
import { readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { imgSet } from "@/lib/images";
import { OrderSheet, type HomeData } from "./order";
import { Products } from "./tiles";
import css from "./home.module.css";

/** La largeur de la grande tuile (le visage dépasse un peu : elle est plus haute que large sur ordinateur) */
const PIC = "(min-width: 900px) 46vw, 100vw";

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
      {/* eslint-disable @next/next/no-img-element */}
      <img {...imgSet("/accueil/photo.webp", PIC)} alt={t("l1.alt_photo")} fetchPriority="high" />
      <img {...imgSet("/accueil/dessin.webp", PIC)} alt={t("l1.alt_page")} fetchPriority="high" style={{ clipPath: rtl ? `inset(0 ${100 - cut}% 0 0)` : `inset(0 0 0 ${cut}%)` }} />
      {/* eslint-enable @next/next/no-img-element */}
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

/**
 * L'accueil : tout ce qu'on vend et tout ce qu'il faut savoir tient dans des tuiles, sans rien lire de long.
 * Un bouton : créer son livre. Les tuiles mènent au reste : toutes les histoires, le puzzle, le sur mesure.
 */
export function Home({ stories, lang, customPrice }: HomeData) {
  const { t, price, settings, count, ready } = useShop();
  const rtl = lang === "ar";
  const [slug, setSlug] = useState(stories[0].slug);
  const [sheet, setSheet] = useState(false);
  const close = useCallback(() => setSheet(false), []);
  const story = stories.find((s) => s.slug === slug) ?? stories[0];
  const shown = stories.slice(0, 2);
  const d = (n: number) => ({ ["--d" as string]: n });

  // elle avait déjà mis un prénom ou des photos (autre page, langue changée, page rechargée) : la fenêtre s'ouvre sur cette histoire
  useEffect(() => {
    const begun = stories.find((s) => Object.keys(readDraft(s.slug)).length > 0);
    if (begun) setSlug(begun.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Téléphone : le puzzle et le sur mesure ont leur bouton, celui du livre s'efface devant eux.
  // On regarde la ligne à 70 % de la hauteur de l'écran : est-elle sur ces deux cartes ?
  const others = useRef<HTMLDivElement>(null);
  const [aside, setAside] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setAside(e.isIntersecting), { rootMargin: "-70% 0px -30% 0px" });
    seen.observe(others.current!);
    return () => seen.disconnect();
  }, []);

  const order = (
    // un vrai lien : tant que la page n'est pas tout à fait chargée, un appui mène aux histoires au lieu de ne rien faire
    <Link
      href="/histoires"
      prefetch={false}
      data-here // il ouvre une fenêtre, pas une page : Instant.tsx n'attend rien
      onClick={(e) => {
        e.preventDefault();
        setSheet(true);
      }}
      className="btn-primary min-h-[60px] w-full px-8 text-[17px] max-[349px]:px-4 max-[349px]:text-[15px] min-[900px]:w-auto min-[900px]:text-lg min-[900px]:max-[1199px]:px-6"
    >
      {t("ln.make")} · {price(story.price)} <ArrowRight className="size-5 rtl:rotate-180" />
    </Link>
  );

  return (
    <div className="mx-auto max-w-[1500px] px-3 pt-1 min-[640px]:px-4 min-[900px]:px-8">
      <div className={css.grid}>
        {/* Le titre ; sur ordinateur, le bouton est dedans */}
        <section className={cn(css.tile, css.head)}>
          <div className={css.headIn}>
            <h1 className="font-semibold text-balance">{t("l5.title")}</h1>
            <p className="font-bold text-balance">
              <span className="min-[900px]:hidden">{t("l5.sub")}</span>
              {t("l5.sub_wide").split("\n").map((line) => (
                <span key={line} className="block max-[900px]:hidden">{line}</span>
              ))}
            </p>
            <div className="shrink-0 text-center max-[900px]:hidden">
              {order}
              <Link href="/histoires" className="mt-2 block text-[15px] font-bold text-white/80 underline-offset-4 hover:text-white hover:underline">
                {t("cat.all_title")}
              </Link>
            </div>
          </div>
        </section>

        <BeforeAfter rtl={rtl} />

        {/* Les histoires : chaque couverture ouvre la sienne */}
        <section className={css.cov} style={{ ["--n" as string]: shown.length }}>
          <Link href="/histoires" className={css.all}>
            <h2>{t("home.stories_title")}</h2>
            <span>
              {t("l5.all")} <ArrowRight className="size-4 rtl:rotate-180" />
            </span>
          </Link>
          {shown.map((s, i) => (
            <Link key={s.slug} href={`/histoires/${s.slug}`} className={cn(css.tile, css.book)} style={d(2 + i)}>
              <BookCover slug={s.slug} lang={lang} title={s.title} name={s.sample} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} alt={t("card.cover_alt", { title: s.title })} sizes="(min-width: 1500px) 440px, (min-width: 900px) 30vw, 47vw" />
            </Link>
          ))}
        </section>

        {/* Les deux autres produits, en grand */}
        <div ref={others} className="col-span-full empty:hidden">
          <Products custom={customPrice} />
        </div>

        {/* Le délai, la livraison, la confiance (téléphone ; sur ordinateur, c'est écrit à côté du bouton) */}
        <div className={cn(css.tile, css.day, "flex items-center gap-4 bg-lavender px-5 py-4")} style={d(5)}>
          <p className="m-0 flex-1 leading-none">
            <span style={{ direction: "ltr", unicodeBidi: "isolate" }} className="font-display text-[3.4rem] leading-none font-semibold whitespace-nowrap text-night-800">4–8</span>
            <span className="mt-1 block text-[15px] leading-tight font-extrabold text-ink/75">{t("l5.days")}</span>
            <span className="mt-1 block text-[13px] leading-tight font-bold text-ink/65">{t("l5.fee", { fee: settings.deliveryFee ? price(settings.deliveryFee) : t("cart.free") })}</span>
          </p>
          <BrandIcon name="van" className="size-[84px] shrink-0" />
        </div>
        <div className={cn(css.tile, css.see, "bg-white px-5 pt-4 pb-5 max-[349px]:px-3.5")} style={d(6)}>
          <BrandIcon name="chat" className="size-11" />
          <p className="m-0 mt-2.5 text-[16px] leading-snug font-extrabold text-balance max-[349px]:text-[14px]">{t("l5.check")}</p>
        </div>
        <div className={cn(css.tile, css.pay, "bg-white px-5 pt-4 pb-5 max-[349px]:px-3.5")} style={d(7)}>
          <BrandIcon name="cash" className="size-11" />
          <p className="m-0 mt-2.5 text-[16px] leading-snug font-extrabold text-balance max-[349px]:text-[14px]">{t("l5.cod")}</p>
        </div>
      </div>

      {/* Téléphone et tablette : le bouton reste sous le pouce (au téléphone, un panier commencé a déjà sa barre au même endroit) */}
      <div className={cn("sticky bottom-0 z-20 -mx-3 bg-gradient-to-t from-(--page) from-55% to-transparent px-3 pt-8 pb-[max(14px,env(safe-area-inset-bottom))] transition-[translate,visibility] duration-300 min-[640px]:-mx-4 min-[640px]:px-4 min-[900px]:hidden", aside && "invisible translate-y-full", ready && count > 0 && "max-md:hidden")}>{order}</div>

      <OrderSheet open={sheet} onClose={close} stories={stories} slug={slug} onSlug={setSlug} />
    </div>
  );
}
