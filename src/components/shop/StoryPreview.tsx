"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useShop } from "./ShopProvider";
import { BookCover } from "./BookCover";
import { BookPage, bookLength, usePager } from "./BookPages";
import type { BookV2 } from "@/content/books-v2";
import { Lili } from "@/components/icons";
import { Pic } from "@/components/Pic";
import { cn } from "@/lib/format";
import { COVER_SIZES } from "@/lib/images";
import { useOverlay } from "@/lib/use-overlay";

/** Revient au formulaire de commande de la page (OrderForm l'écoute) */
export function openOrder() {
  window.dispatchEvent(new Event("ld:order"));
}

/** Le livre en 3D arrive à part, quand la page de l'histoire est finie : elle reste aussi légère */
type Book3D = typeof import("./livre3d/Livre3D");
let book3d: Promise<Book3D> | undefined;
const load3d = () => (book3d ??= import("./livre3d/Livre3D").catch((e) => { book3d = undefined; throw e; }));

/**
 * Bouton « Voir l'histoire » : une fenêtre s'ouvre et on feuillette le vrai livre, en 3D,
 * avec un seul bouton « Commander » toujours visible. Un vieux téléphone (ou des animations refusées) : les mêmes pages, à plat.
 */
export function StoryPreview({ book, story }: { book: BookV2; story: { title: string; coverUrl: string; price: number } }) {
  const { t, lang, price } = useShop();
  const [open, setOpen] = useState(false);
  const [flat, setFlat] = useState(false);
  const [real, setReal] = useState<Book3D | null>(null);
  const close = () => setOpen(false);
  const box = useOverlay(open, close);

  // La couverture de la page s'envole au milieu de l'écran, tout de suite : le livre en 3D prend sa place dès qu'il est prêt
  const cover = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = cover.current;
    if (!open || !el) return;
    const b = el.getBoundingClientRect(), a = document.querySelector("[data-cover]")?.getBoundingClientRect();
    const from = a && a.bottom > 60 && a.top < window.innerHeight - 60
      ? { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` }
      : { opacity: 0, transform: "scale(0.94)" };
    el.animate([from, { opacity: 1, transform: "none" }], { duration: 340, easing: "cubic-bezier(0.3, 0.85, 0.25, 1)" });
  }, [open]);

  const show = () => {
    setOpen(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setFlat(true);
    else load3d().then(setReal, () => setFlat(true));
  };
  const showRef = useRef(show);
  useEffect(() => {
    // ?lire=1 (ancien lien « /lire », assistants IA) : la page s'ouvre directement sur la lecture
    if (new URLSearchParams(window.location.search).get("lire") === "1") {
      window.history.replaceState(null, "", window.location.pathname);
      showRef.current();
    }
    const id = setTimeout(() => void load3d().catch(() => {}), 2500);
    return () => clearTimeout(id);
  }, []);
  const soon = () => void load3d().then((m) => m.prepare(book.slug, lang), () => {});

  function order() {
    close();
    // on laisse la fenêtre se fermer avant de montrer le formulaire
    setTimeout(openOrder, 60);
  }

  return (
    <>
      <button type="button" onClick={show} onPointerEnter={soon} onTouchStart={soon} onFocus={soon} className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-lavender text-[16px] font-extrabold text-night-800 transition hover:bg-night-800 hover:text-white active:scale-[0.98] md:h-14 md:text-[17px]">
        <Lili pose="read" className="size-10 md:size-11" /> {t("pv.open")}
      </button>

      {open && createPortal(
        <div ref={box} tabIndex={-1} className={cn("fixed inset-0 z-[70] outline-none", flat && "flex flex-col bg-night-900/70 backdrop-blur-sm animate-fade-in")} role="dialog" aria-modal="true" aria-label={story.title}>
          {flat ? <FlatBook book={book} story={story} onClose={close} onOrder={order} /> : (
            <>
              <div className="absolute inset-0 bg-[#efebfb] animate-fade-in" />
              {real && <real.Livre3D book={book} title={story.title} order={price(story.price)} cover={cover} onClose={close} onOrder={order} onFail={() => setFlat(true)} />}
              {/* presque la place du livre en 3D : entre le titre et les boutons */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-17 sm:pb-4 couche:pb-0">
                <div ref={cover} className="relative w-[min(86vw,calc(100dvh-15rem))] overflow-hidden rounded-[3px] shadow-lift sm:w-[min(68vw,calc((100dvh-162px)*0.87))] couche:w-[calc(100dvh-2rem)]">
                  <BookCover slug={book.slug} lang={lang} title={story.title} name={t(book.model === "girl" ? "reader.default_girl" : "reader.default_boy")} forLabel={t("book.cover_for")} gender={book.model} coverUrl={story.coverUrl} priority sizes={COVER_SIZES} />
                </div>
              </div>
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

/** Les pages du livre à plat, une par une */
function FlatBook({ book, story, onClose, onOrder }: { book: BookV2; story: { title: string; coverUrl: string; price: number }; onClose: () => void; onOrder: () => void }) {
  const { t, lang, price } = useShop();
  const total = bookLength(book); // la couverture, les pages, le mot des parents, le dos
  const { i, go, swipe } = usePager(total, lang === "ar");
  const name = t(book.model === "girl" ? "reader.default_girl" : "reader.default_boy");
  // téléphone debout : titre, page, boutons, de haut en bas ; couché : la page prend toute la hauteur, le reste est à côté
  return (
    <div className="mx-auto grid h-full w-full max-w-2xl grid-rows-[auto_1fr_auto] px-3 pt-3 sm:px-5 sm:pt-6 couche:max-w-4xl couche:grid-cols-[auto_1fr] couche:grid-rows-[auto_1fr] couche:gap-x-6 couche:py-3 couche:sm:pt-3">
      {/* En-tête */}
      <div className="flex items-center gap-3 text-white couche:col-start-2">
        {book.photo && (
          // la photo qui a servi à dessiner, à côté des pages
          <Pic url={book.photo} sizes="56px" alt={t("hero.photo")} width={520} height={669} className="size-12 shrink-0 rounded-full object-cover object-[50%_22%] ring-2 ring-white sm:size-14" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight font-semibold sm:text-xl rtl:leading-normal">{story.title}</p>
          {book.photo && <p className="truncate text-[13px] font-bold text-white/75">{t("pv.from_photo")}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
          <X className="size-6" />
        </button>
      </div>

      {/* La page */}
      <div className="flex min-h-0 items-center justify-center py-3 couche:col-start-1 couche:row-span-2 couche:row-start-1 couche:py-0">
        <div className="relative w-[min(100%,calc(100dvh-13.5rem))] couche:w-[calc(100dvh-1.5rem)]">
          <div className="@container relative aspect-square w-full overflow-hidden rounded-2xl bg-white shadow-lift select-none" {...swipe}>
            <BookPage i={i} book={book} title={story.title} coverUrl={story.coverUrl} name={name} />
          </div>
          <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={t("reader.prev")}
            className="absolute top-1/2 -start-6 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-lift transition disabled:opacity-0 max-sm:hidden couche:hidden">
            <ChevronLeft className="size-6 rtl:rotate-180" />
          </button>
          <button type="button" onClick={() => go(1)} disabled={i === total - 1} aria-label={t("reader.next")}
            className="absolute top-1/2 -end-6 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-night-800 text-white shadow-lift transition disabled:opacity-0 max-sm:hidden couche:hidden">
            <ChevronRight className="size-6 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Avancement + Commander */}
      <div className="pb-safe couche:col-start-2 couche:self-end"><div className="pb-4 couche:pb-0">
        {/* téléphone : les flèches sont ici, sous la page, jamais sur le dessin */}
        <div className="mx-auto mb-3 flex max-w-sm items-center gap-3 couche:max-w-none">
          <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={t("reader.prev")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-30 sm:hidden couche:flex">
            <ChevronLeft className="size-6 rtl:rotate-180" />
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((i + 1) / total) * 100}%` }} />
          </div>
          <p dir="ltr" className="shrink-0 text-[13px] font-extrabold text-white/80 tabular-nums">{i + 1} / {total}</p>
          <button type="button" onClick={() => go(1)} disabled={i === total - 1} aria-label={t("reader.next")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink disabled:opacity-30 sm:hidden couche:flex">
            <ChevronRight className="size-6 rtl:rotate-180" />
          </button>
        </div>
        <button type="button" onClick={onOrder} className="btn-primary w-full text-[17px]">
          {t("pv.order")} · {price(story.price)}
        </button>
      </div></div>
    </div>
  );
}
