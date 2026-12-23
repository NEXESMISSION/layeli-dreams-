"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useShop } from "./ShopProvider";
import { BookPage, bookLength, usePager } from "./BookPages";
import type { BookV2 } from "@/content/books-v2";
import { Lili } from "@/components/icons";
import { useOverlay } from "@/lib/use-overlay";

/** Revient au formulaire de commande de la page (OrderForm l'écoute) */
export function openOrder() {
  window.dispatchEvent(new Event("ld:order"));
}

/**
 * Bouton « Voir l'histoire » : une fenêtre s'ouvre et montre le livre page par page,
 * proprement, avec un seul bouton « Commander » toujours visible.
 */
export function StoryPreview({ book, story }: { book: BookV2; story: { title: string; coverUrl: string; price: number } }) {
  const { t, lang, price } = useShop();
  const rtl = lang === "ar";
  const [open, setOpen] = useState(false);
  const total = bookLength(book); // la couverture, les pages, le mot des parents, le dos
  const { i, setI, go, swipe } = usePager(total, rtl, open);
  const name = t(book.model === "girl" ? "reader.default_girl" : "reader.default_boy");

  // ?lire=1 (ancien lien « /lire », assistants IA) : la page s'ouvre directement sur la lecture
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("lire") !== "1") return;
    window.history.replaceState(null, "", window.location.pathname);
    setOpen(true);
  }, []);

  const box = useOverlay(open, () => setOpen(false));

  function order() {
    setOpen(false);
    // on laisse la fenêtre se fermer avant de montrer le formulaire
    setTimeout(openOrder, 60);
  }

  const show = () => {
    setI(0);
    setOpen(true);
  };

  return (
    <>
      <button type="button" onClick={show} className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-lavender text-[16px] font-extrabold text-night-800 transition hover:bg-night-800 hover:text-white active:scale-[0.98] md:h-14 md:text-[17px]">
        <Lili pose="read" className="size-10 md:size-11" /> {t("pv.open")}
      </button>

      {open && createPortal(
        <div ref={box} tabIndex={-1} className="fixed inset-0 z-[70] flex flex-col bg-night-900/70 outline-none backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-label={story.title}>
          {/* téléphone debout : titre, page, boutons, de haut en bas ; couché : la page prend toute la hauteur, le reste est à côté */}
          <div className="mx-auto grid h-full w-full max-w-2xl grid-rows-[auto_1fr_auto] px-3 pt-3 sm:px-5 sm:pt-6 couche:max-w-4xl couche:grid-cols-[auto_1fr] couche:grid-rows-[auto_1fr] couche:gap-x-6 couche:py-3 couche:sm:pt-3">
            {/* En-tête */}
            <div className="flex items-center gap-3 text-white couche:col-start-2">
              {book.photo && (
                // la photo qui a servi à dessiner, à côté des pages
                // eslint-disable-next-line @next/next/no-img-element
                <img src={book.photo} alt={t("hero.photo")} width={520} height={669} className="size-12 shrink-0 rounded-full object-cover object-[50%_22%] ring-2 ring-white sm:size-14" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg leading-tight font-semibold sm:text-xl rtl:leading-normal">{story.title}</p>
                {book.photo && <p className="truncate text-[13px] font-bold text-white/75">{t("pv.from_photo")}</p>}
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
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
              <button type="button" onClick={order} className="btn-primary w-full text-[17px]">
                {t("pv.order")} · {price(story.price)}
              </button>
            </div></div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
