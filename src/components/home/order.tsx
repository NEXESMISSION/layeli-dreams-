"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import type { Lang } from "@/i18n/dict";
import { BrandIcon } from "@/components/icons";
import { BookCover } from "@/components/shop/BookCover";
import { OrderForm, type OrderStory } from "@/components/shop/OrderForm";
import { useShop } from "@/components/shop/ShopProvider";
import { cn } from "@/lib/format";
import { useOverlay } from "@/lib/use-overlay";

export type HomeStory = OrderStory & { title: string; /** le prénom d'exemple sur la couverture */ sample: string };
export type HomeData = { lang: Lang; stories: HomeStory[]; /** l'histoire sur mesure, si elle est en ligne */ customPrice: number | null };

/** Choisir l'histoire, écrire le prénom, mettre la photo : la commande de l'accueil. `mixed` : il y a des histoires pour garçons et pour filles */
export function QuickOrder({ stories, slug, onSlug, mixed }: { stories: HomeStory[]; slug: string; onSlug: (slug: string) => void; mixed: boolean }) {
  const { t, lang, price, settings } = useShop();
  const story = stories.find((s) => s.slug === slug) ?? stories[0];
  const two = stories.length === 2;
  /** les flèches du clavier passent d'une couverture à l'autre */
  function onKeys(e: React.KeyboardEvent<HTMLDivElement>) {
    const ahead = lang === "ar" ? -1 : 1;
    const step = ({ ArrowRight: ahead, ArrowLeft: -ahead, ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (stories.indexOf(story) + step + stories.length) % stories.length;
    onSlug(stories[next].slug);
    (e.currentTarget.children[next] as HTMLElement).focus();
  }
  return (
    // ordinateur : les couvertures d'un côté, le formulaire de l'autre, tout se voit sans descendre
    <div className="md:grid md:grid-cols-[236px_minmax(0,1fr)] md:gap-x-7">
      {/* deux histoires : deux grandes couvertures ; sinon trois par rangée. Le titre est déjà écrit sur la couverture. */}
      <div role="radiogroup" aria-label={t("home.stories_title")} onKeyDown={onKeys} className="mb-3.5 flex flex-wrap justify-center gap-3 md:mb-0 md:content-start">
        {stories.map((s) => {
          const on = s.slug === story.slug;
          const who = mixed && s.gender && t(s.gender === "girl" ? "card.girl" : "card.boy");
          return (
            <button key={s.slug} type="button" role="radio" aria-checked={on} aria-label={who ? `${s.title}, ${who}` : s.title} onClick={() => onSlug(s.slug)} tabIndex={on ? 0 : -1} className={cn("rounded-[16px]", two ? "w-[calc((100%-12px)/2)] md:w-full" : "w-[calc((100%-24px)/3)] md:w-[calc((100%-12px)/2)]")}>
              <span className={cn("relative block overflow-hidden rounded-[16px] transition duration-300", on && "shadow-lift ring-[3px] ring-coral-500 ring-offset-2")}>
                <BookCover slug={s.slug} lang={lang} title={s.title} name={s.sample} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} sizes={two ? "240px" : "130px"} />
                {/* en bas à droite : le titre est en haut, le logo en bas à gauche */}
                {on && (
                  <span className="absolute right-1.5 bottom-1.5 flex size-6 animate-pop items-center justify-center rounded-full bg-coral-500 text-white">
                    <Check className="size-4" strokeWidth={3.5} />
                  </span>
                )}
              </span>
              {mixed && s.gender && (
                <span className={cn("mt-2 flex items-center justify-center gap-1 text-[14px] leading-tight font-extrabold", on ? "text-coral-700" : "text-ink/65")}>
                  <BrandIcon name={s.gender} className="size-6" /> {who}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div>
        <OrderForm key={story.photosRequired} story={story} cta={`${t("ln.order")} · ${price(story.price)}`} />
        <p className="mt-3 text-center text-[13px] leading-relaxed font-bold text-balance text-ink/65">
          {t("ln.note")} {t("ln.fee", { fee: settings.deliveryFee ? price(settings.deliveryFee) : t("cart.free") })}
        </p>
      </div>
    </div>
  );
}

/** La commande qui monte du bas de l'écran, comme les commentaires sur Instagram. Ordinateur : une fenêtre au centre. */
export function OrderSheet({ open, onClose, ...order }: { open: boolean; onClose: () => void; stories: HomeStory[]; slug: string; onSlug: (slug: string) => void }) {
  const { t } = useShop();
  const [mounted, setMounted] = useState(false);
  // montée à la première ouverture, ensuite seulement cachée : le prénom et la photo restent
  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);
  const box = useOverlay(open && mounted, onClose);
  if (!mounted) return null;
  // toutes pour le même enfant : on le dit une fois, sous le titre ; sinon, sous chaque couverture
  const mixed = order.stories.some((s) => s.gender !== order.stories[0].gender);
  const who = mixed ? null : order.stories[0].gender;
  return createPortal(
    <div ref={box} tabIndex={-1} className={cn("fixed inset-0 z-[80] items-end justify-center outline-none sm:items-center", open ? "flex" : "hidden")} role="dialog" aria-modal="true" aria-label={t("ln.order")}>
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={onClose} className="absolute inset-0 animate-fade-in cursor-default bg-night-900/60 backdrop-blur-[3px]" />
      {/* deux boîtes : les coins ronds coupent la barre de défilement */}
      <div className="relative flex max-h-[94svh] w-full max-w-[460px] animate-slide-up overflow-hidden rounded-t-[30px] bg-cream shadow-lift sm:max-h-[97svh] sm:rounded-[30px] md:max-w-[760px] lg:max-w-[800px]">
      <div className="w-full overflow-y-auto overscroll-contain px-5 pt-5 pb-6 [scrollbar-width:thin] sm:px-7 sm:py-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.55rem] leading-tight font-semibold">{t("home.stories_title")}</h2>
            <p className="mt-0.5 flex items-center gap-1 text-[14px] leading-tight font-extrabold text-ink/65">
              {who && <BrandIcon name={who} className="size-6" />}
              <span className="first-letter:uppercase">{who && `${t(who === "girl" ? "story.for_girl" : "story.for_boy")} · `}{t("ln.color")}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/5 transition hover:bg-ink/10">
            <X className="size-5" />
          </button>
        </div>
        <QuickOrder {...order} mixed={mixed} />
      </div>
      </div>
    </div>,
    document.body,
  );
}
