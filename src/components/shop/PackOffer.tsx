"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus, X } from "lucide-react";
import { Pic } from "@/components/Pic";
import { PUZZLE_ID, PUZZLE_TITLES, STICKERS_ID, STICKERS_TITLES } from "@/lib/constants";
import { cn } from "@/lib/format";
import { PRODUCT_SIZES, PUZZLE_PICTURE, STICKERS_PICTURE } from "@/lib/images";
import { packDiscount } from "@/lib/pack";
import type { PackStory } from "@/lib/pack-stories";
import { useOverlay } from "@/lib/use-overlay";
import { PickCard } from "./PackParts";
import { cropAxis, isPortrait } from "./PuzzleBoard";
import { sameKid, useShop, type CartItem } from "./ShopProvider";
import css from "./pack.module.css";

/** Le sens et le cadrage de sa photo sur le puzzle, comme sur la page du puzzle (elle peut les changer là-bas) */
const frame = (thumb: string) =>
  new Promise<{ format?: "portrait" | "landscape"; crop?: string }>((ok) => {
    if (!thumb) return ok({});
    const im = new Image();
    im.onload = () => {
      const size = { w: im.naturalWidth, h: im.naturalHeight };
      ok({ format: isPortrait(size) ? "portrait" : "landscape", crop: cropAxis(size) === "y" ? "50,25" : "50,50" });
    };
    im.onerror = () => ok({});
    im.src = thumb;
  });

/**
 * Dans la commande : une histoire de plus pour le même enfant, d'un seul appui (même prénom, mêmes photos), et ce qu'elle y gagne.
 * Puis le puzzle et les stickers avec ses photos, moins chers avec une histoire.
 */
export function PackOffer({ stories }: { stories: PackStory[] }) {
  const { items, settings, subtotal, stories: count, discount, deliveryFee, addItem, removeItem, t, lang, price } = useShop();
  const [open, setOpen] = useState(false);
  /** l'enfant choisi quand il y en a plusieurs ; sinon le dernier ajouté */
  const [asked, setAsked] = useState<string | null>(null);
  const books = items.filter((i) => i.audience === "kids" && i.personalization.gender && i.photos.length > 0);
  const children = books.filter((i, at) => !books.slice(0, at).some((j) => sameKid(i, j)));
  const chosen = books.find((i) => i.lineId === asked), last = chosen ?? books.at(-1);
  if (!last) return null;
  const { heroName: name, gender, inside, age, lang: bookLang } = last.personalization;
  const lineOf = (s: PackStory) => items.find((i) => i.storyId === s.id && sameKid(i, last));
  const same = stories.filter((s) => s.gender === gender);
  const others = same.filter((s) => !lineOf(s));

  const add = (s: PackStory) => addItem({ storyId: s.id, slug: s.slug, titles: s.titles, coverUrl: s.coverUrl, audience: "kids", unitPrice: s.price, quantity: 1, personalization: { heroName: name, age, gender, inside, lang: bookLang }, photos: last.photos });
  const toggle = (s: PackStory) => {
    const line = lineOf(s);
    if (line) removeItem(line.lineId);
    else add(s);
  };

  const next = others[0] && packDiscount([...items, { audience: "kids", unitPrice: others[0].price, quantity: 1 }], settings).discount;
  const net = others[0] ? subtotal + discount + others[0].price - next : 0;
  const free = deliveryFee > 0 && settings.freeDeliveryFrom > 0 && net >= settings.freeDeliveryFrom;
  const n = count + 1;

  const puzzle = settings.puzzlePrice > 0 && !items.some((i) => i.audience === "puzzle");
  const stickers = settings.stickersPrice > 0 && !items.some((i) => i.audience === "stickers");
  const addPuzzle = async () => {
    const personalization: CartItem["personalization"] = { heroName: name, ...(await frame(last.photos[0].thumb)) };
    addItem({ storyId: PUZZLE_ID, slug: "puzzle-photo", titles: PUZZLE_TITLES, coverUrl: "/puzzle/boite-fr.webp", audience: "puzzle", unitPrice: settings.puzzlePrice, quantity: 1, personalization, photos: last.photos.slice(0, 1) });
  };
  const addStickers = () => addItem({ storyId: STICKERS_ID, slug: "pack-stickers", titles: STICKERS_TITLES, coverUrl: STICKERS_PICTURE("moments"), audience: "stickers", unitPrice: settings.stickersPrice, quantity: 1, personalization: { heroName: "", pack: "moments" }, photos: last.photos });

  return (
    <>
      {others.length > 0 && items.length < 18 && (
        <section className="rounded-[28px] bg-[#e6defa] p-3.5 sm:p-4">
          {children.length > 1 && (
            <div role="group" aria-label={t("pk.who")} className="mb-2.5 flex flex-wrap justify-center gap-1.5">
              {children.map((c) => (
                <button key={c.lineId} type="button" aria-pressed={sameKid(c, last)} onClick={() => setAsked(c.lineId)} className={cn("min-h-11 max-w-full truncate rounded-full px-4 text-[15px] font-extrabold transition", sameKid(c, last) ? "bg-night-800 text-white" : "bg-white text-night-800")}>{c.personalization.heroName}</button>
              ))}
            </div>
          )}
          <h2 className="text-center text-[1.25rem] leading-snug font-semibold text-balance">{t(n <= 4 ? `of.title_${n}` : "of.title", { name })}</h2>
          {next > 0 && (
            <p className="mx-auto mt-1.5 mb-3 w-fit rounded-full bg-gold px-3.5 py-1 text-center text-[14.5px] leading-snug font-extrabold text-ink">
              {t("of.save", { price: price(next) })}{free && ` + ${t("pk.free")}`}
            </p>
          )}
          <div className={`${css.wall} ${css.three}`}>
            {others.slice(0, 3).map((s) => <PickCard key={s.id} story={s} name={name} on={false} onPick={() => add(s)} small fresh />)}
          </div>
          <p className="mt-2.5 text-center text-[14px] font-bold text-ink/75">{t("of.how")}</p>
          {others.length > 3 && <button type="button" onClick={() => setOpen(true)} className="mt-2.5 flex min-h-12 w-full items-center justify-center rounded-full bg-white text-[15.5px] font-extrabold text-night-800 transition active:scale-[0.98]">{t("of.all")}</button>}
        </section>
      )}

      {(puzzle || stickers) && (
        <section className={cn("grid gap-2.5", puzzle && stickers && "grid-cols-2")}>
          {puzzle && <Extra picture={PUZZLE_PICTURE(lang)} title={t("of.puzzle")} full={settings.puzzlePrice} now={settings.puzzlePrice - Math.min(settings.packPuzzle, settings.puzzlePrice)} onAdd={addPuzzle} />}
          {stickers && <Extra picture={STICKERS_PICTURE()} title={t("of.stickers")} full={settings.stickersPrice} now={settings.stickersPrice - Math.min(settings.packStickers, settings.stickersPrice)} onAdd={addStickers} />}
        </section>
      )}

      {open && <Wall stories={same} name={name} isOn={(s) => Boolean(lineOf(s))} onPick={toggle} onClose={() => setOpen(false)} />}
    </>
  );
}

function Extra({ picture, title, full, now, onAdd }: { picture: string; title: string; full: number; now: number; onAdd: () => void }) {
  const { t, price } = useShop();
  return (
    <button type="button" onClick={onAdd} aria-label={`${t("of.add")} : ${title}, ${price(now)}`} className="relative flex w-full items-center gap-2.5 rounded-[24px] bg-white p-2 text-start shadow-soft transition active:scale-[0.98] sm:gap-3 sm:p-2.5">
      <Pic url={picture} sizes={PRODUCT_SIZES} alt="" width={144} height={144} loading="lazy" className="size-[64px] shrink-0 rounded-[18px] object-cover sm:size-[72px]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-extrabold">{title}</span>
        {now < full && <s className="block text-[12.5px] leading-tight font-bold text-muted">{price(full)}</s>}
        <span className="block text-[15px] leading-tight font-extrabold whitespace-nowrap text-coral-600">{price(now)}</span>
      </span>
      <span aria-hidden className="absolute start-[50px] top-[50px] flex size-7 items-center justify-center rounded-full bg-coral-600 text-white ring-2 ring-white sm:static sm:size-11 sm:ring-0"><Plus className="size-4 sm:size-6" strokeWidth={3.5} /></span>
    </button>
  );
}

/** Toutes les histoires pour cet enfant : on touche, c'est dans la commande ; on retouche, ça n'y est plus */
function Wall({ stories, name, isOn, onPick, onClose }: { stories: PackStory[]; name: string; isOn: (s: PackStory) => boolean; onPick: (s: PackStory) => void; onClose: () => void }) {
  const { t, price, discount, subtotal } = useShop();
  const box = useOverlay(true, onClose);
  return createPortal(
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("of.all")} className="fixed inset-0 z-[60] flex flex-col bg-[#f3eefb] outline-none">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4 pb-2">
        <h2 className="text-[1.45rem] leading-tight font-semibold">{t("of.wall", { name })}</h2>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft"><X className="size-5" /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-4">
        <div className={`${css.wall} mx-auto max-w-5xl`}>
          {stories.map((s) => <PickCard key={s.id} story={s} name={name} on={isOn(s)} onPick={() => onPick(s)} />)}
        </div>
      </div>
      <div className="border-t border-ink/5 bg-white px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <p role="status" className="min-w-0 flex-1 leading-tight font-extrabold">
            {discount > 0 && <s className="block text-[14px] font-bold text-muted">{price(subtotal + discount)}</s>}
            <span className="block text-[19px] whitespace-nowrap text-coral-600">{price(subtotal)}</span>
          </p>
          <button type="button" onClick={onClose} className="btn-primary min-h-13 shrink-0 px-7 text-[16.5px]">{t("of.done")}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
