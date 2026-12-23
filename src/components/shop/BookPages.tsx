"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useShop } from "./ShopProvider";
import { personalize } from "@/content/stories/types";
import type { Bi, BookV2, Box } from "@/content/books-v2";
import { BookCover } from "./BookCover";
import { cn, frTypo } from "@/lib/format";
import { imgSet } from "@/lib/images";

/** Le prénom ressort dans les phrases */
function withName(text: string, name: string) {
  if (!name || !text.includes(name)) return text;
  return text.split(name).flatMap((part, k) => (k ? [<strong key={k} className="text-coral-600">{name}</strong>, part] : [part]));
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Un texte posé dans une case de l'image (le nuage sous le dessin) : la plus grande taille qui tient. */
function FitText({ box, max, className, children }: { box: Box; max: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    const p = el?.firstElementChild as HTMLElement | null;
    if (!el || !p) return;
    let size = max;
    p.style.fontSize = `${size}cqw`;
    for (let k = 0; k < 30 && (p.scrollHeight > el.clientHeight + 1 || p.scrollWidth > el.clientWidth + 1); k++) {
      size *= 0.95;
      p.style.fontSize = `${size}cqw`;
    }
  });
  return (
    <div
      ref={ref}
      className="absolute flex items-center justify-center overflow-hidden text-center"
      style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}
    >
      <p className={cn("m-0", className)} style={{ fontSize: `${max}cqw` }}>{children}</p>
    </div>
  );
}

/** Tourner les pages : flèches du clavier + glisser du doigt */
export function usePager(total: number, rtl: boolean, active = true) {
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((x) => Math.min(total - 1, Math.max(0, x + d))), [total]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, rtl, active]);

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      touchX.current = null;
      if (Math.abs(dx) > 45) go((dx < 0) !== rtl ? 1 : -1);
    },
  };
  return { i, setI, go, swipe };
}

/** La largeur d'une page à l'écran (un peu moins que le vrai chiffre au téléphone : assez net, bien plus léger) */
const PAGE_SIZES = "(min-width: 768px) 600px, 66vw";

/** Combien de pages à tourner : la couverture, l'histoire, puis le mot des parents et le dos s'ils sont dessinés */
export const bookLength = (book: BookV2) => 1 + book.pages.length + (book.letter ? 1 : 0) + (book.back ? 1 : 0);

/** Une page du livre (0 : la couverture, à la fin : le mot des parents et le dos), au format carré 20 × 20 cm, telle qu'elle sera imprimée */
export function BookPage({ i, book, title, coverUrl, name }: { i: number; book: BookV2; title: string; coverUrl: string; name: string }) {
  const { t, lang } = useShop();
  const rtl = lang === "ar";
  const say = (b: Bi) => personalize(rtl ? b.ar : frTypo(b.fr), { name, gender: book.model });
  // après l'histoire, les pages toutes faites
  const ends = [book.letter, book.back].filter((e) => !!e);
  const page = book.pages[i - 1];
  const end = ends[i - 1 - book.pages.length];
  const next = book.pages[i]?.img ?? ends[i - book.pages.length]?.[lang];

  return (
    <>
      {page ? (
        <div className="relative h-full bg-white">
          {/* key : réseau lent, le dessin d'avant part avec sa phrase */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={page.img} {...imgSet(page.img, PAGE_SIZES)} alt="" decoding="sync" className="absolute inset-0 size-full" draggable={false} />
          {/* pre-line : l'arabe passe à la ligne au même endroit que dans le livre imprimé */}
          <FitText box={book.box} max={rtl ? 4.3 : 4} className={cn("font-extrabold text-balance whitespace-pre-line text-ink", rtl ? "leading-[1.36]" : "leading-[1.22]")}>
            {withName(say(page), name)}
          </FitText>
        </div>
      ) : end ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={end[lang]} {...imgSet(end[lang], PAGE_SIZES)} alt={end.alt[lang]} className="absolute inset-0 size-full bg-white" draggable={false} />
      ) : (
        <BookCover slug={book.slug} lang={lang} title={title} name={name} forLabel={t("book.cover_for")} gender={book.model} coverUrl={coverUrl} priority sizes={PAGE_SIZES} />
      )}

      {/* le dessin suivant se charge à l'avance */}
      {next && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={next} {...imgSet(next, PAGE_SIZES)} alt="" className="hidden" />
      )}
    </>
  );
}
