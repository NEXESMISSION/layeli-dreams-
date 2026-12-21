"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useShop } from "./ShopProvider";
import { BookPage, useBookSheets, usePager } from "./ColoringBookReader";
import type { ColoringBook } from "@/content/books/types";
import { Lili } from "@/components/icons";

/** Ouvre l'assistant de commande (StoryWizard l'écoute) */
export function openOrder() {
  window.dispatchEvent(new Event("ld:order"));
}

/**
 * Bouton « Voir l'histoire » : une fenêtre s'ouvre et montre le livre page par page,
 * proprement, avec un seul bouton « Commander » toujours visible.
 */
export function StoryPreview({ book, story }: { book: ColoringBook; story: { title: string; coverUrl: string; price: number } }) {
  const { t, lang, price } = useShop();
  const rtl = lang === "ar";
  const [open, setOpen] = useState(false);
  const sheets = useBookSheets(book);
  const total = sheets.length;
  const { i, setI, go, swipe } = usePager(total, rtl, open);
  const name = t(book.model === "girl" ? "reader.default_girl" : "reader.default_boy");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function order() {
    setOpen(false);
    // on laisse la fenêtre se fermer avant d'ouvrir la commande
    setTimeout(openOrder, 60);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setI(0);
          setOpen(true);
        }}
        className="btn-ghost w-full gap-2 text-[17px]"
      >
        <Lili pose="read" className="-my-3 size-12" /> {t("pv.open")}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[70] flex flex-col bg-night-900/70 backdrop-blur-sm animate-fade-in" role="dialog" aria-modal="true" aria-label={story.title}>
          <div className="mx-auto flex h-full w-full max-w-2xl flex-col px-3 pt-3 sm:px-5 sm:pt-6">
            {/* En-tête */}
            <div className="flex items-center gap-3 text-white">
              <p className="min-w-0 flex-1 truncate font-display text-lg font-semibold sm:text-xl">{story.title}</p>
              <p className="shrink-0 text-sm font-extrabold text-white/70 tabular-nums">{i + 1} / {total}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25">
                <X className="size-6" />
              </button>
            </div>

            {/* La page */}
            <div className="flex min-h-0 flex-1 items-center justify-center py-3">
              <div className="relative w-full" style={{ maxWidth: "min(100%, calc(100dvh - 13.5rem))" }}>
                <div className="@container relative aspect-square w-full overflow-hidden rounded-2xl bg-white shadow-lift select-none" {...swipe}>
                  <BookPage sheet={sheets[i]} next={sheets[i + 1]} book={book} coverUrl={story.coverUrl} name={name} onOrder={order} orderLabel={`${t("pv.order")} · ${price(story.price)}`} />
                </div>
                <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={t("reader.prev")}
                  className="absolute top-1/2 start-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-lift transition disabled:opacity-0 sm:-start-6 sm:size-12">
                  <ChevronLeft className="size-6 rtl:rotate-180" />
                </button>
                <button type="button" onClick={() => go(1)} disabled={i === total - 1} aria-label={t("reader.next")}
                  className="absolute top-1/2 end-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-night-800 text-white shadow-lift transition disabled:opacity-0 sm:-end-6 sm:size-12">
                  <ChevronRight className="size-6 rtl:rotate-180" />
                </button>
              </div>
            </div>

            {/* Avancement + Commander */}
            <div className="pb-safe"><div className="pb-4">
              <div className="mx-auto mb-3 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/20">
                <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((i + 1) / total) * 100}%` }} />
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
