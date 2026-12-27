"use client";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/format";
import { CARD_SIZES } from "@/lib/images";
import { packRate } from "@/lib/pack";
import type { PackStory } from "@/lib/pack-stories";
import { BookCover } from "./BookCover";
import { useShop } from "./ShopProvider";
import css from "./pack.module.css";

/** Les remises, côte à côte : 2, 3, 4 et plus. `on` : combien d'histoires elle a ; `low` : le prix d'une histoire, pour dire quand la livraison est offerte */
export function Tiers({ on = 0, low }: { on?: number; low: number }) {
  const { t, settings } = useShop();
  const rates = ([2, 3, 4] as const).map((n) => ({ n, rate: packRate(n, settings) })).filter((x, i, all) => x.rate > (all[i - 1]?.rate ?? 0));
  // la même règle que la commande : le prix de n histoires, remise enlevée, dépasse-t-il le seuil ?
  const free = (n: number, rate: number) => settings.deliveryFee > 0 && settings.freeDeliveryFrom > 0 && low * n - Math.round((low * n * rate) / 100_000) * 1000 >= settings.freeDeliveryFrom;
  const at = rates.filter((x) => on >= x.n).at(-1)?.n;
  return (
    <ul className={css.tiers} style={{ "--n": rates.length } as React.CSSProperties}>
      {rates.map(({ n, rate }) => (
        <li key={n} data-on={n === at || undefined}>
          <span>{t(n === 4 ? "pk.four" : "pk.stories", { n })}</span>
          <b dir="ltr">-{rate}%</b>
          {free(n, rate) && <small>{t("pk.free")}</small>}
        </li>
      ))}
    </ul>
  );
}

/** Une couverture à toucher : elle porte déjà le prénom. `mark` : « 2× » quand elle est pour deux enfants */
export function PickCard({ story, name, on, mark, onPick, small = false, fresh = false }: { story: PackStory; name: string; on: boolean; mark?: string; onPick: () => void; small?: boolean; fresh?: boolean }) {
  const { t, lang } = useShop();
  return (
    <button type="button" aria-pressed={on} aria-label={story.titles[lang]} onClick={onPick} className={cn(css.pick, fresh && css.fresh)}>
      <span className={css.book}>
        <BookCover slug={story.slug} lang={lang} title={story.titles[lang]} name={name || t(story.gender === "girl" ? "reader.default_girl" : "reader.default_boy")} forLabel={t("book.cover_for")} gender={story.gender} coverUrl={story.coverUrl} sizes={small ? "133px" : CARD_SIZES} bare />
      </span>
      <span aria-hidden className={css.mark}>{on ? (mark ? <b dir="ltr" className="text-[15px] leading-none font-extrabold">{mark}</b> : <Check className="size-5" strokeWidth={3.5} />) : <Plus className="size-5" strokeWidth={3} />}</span>
    </button>
  );
}
