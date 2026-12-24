"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { Pic } from "@/components/Pic";
import { BookCover } from "@/components/shop/BookCover";
import { useShop } from "@/components/shop/ShopProvider";
import { useChildName } from "@/lib/child-name";
import { cn } from "@/lib/format";
import { CARD_SIZES } from "@/lib/images";
import type { HomeStory } from "./Home";
import css from "./steps.module.css";

/** Commander, en trois petites scènes qui bougent : on comprend sans lire. Elles ne tournent que quand on les voit. */
export function Steps({ stories }: { stories: HomeStory[] }) {
  const { t, lang, price, settings } = useShop();
  const name = useChildName().trim();
  const box = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.12 });
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  const cover = (s: HomeStory) => <BookCover slug={s.slug} lang={lang} title={s.title} name={(s.gender && name) || s.sample} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} sizes={CARD_SIZES} bare />;

  return (
    <ol ref={box} className={css.steps} data-on={on || undefined}>
      <li className={css.step}>
        <div aria-hidden className={cn(css.scene, css.pick)}>
          {stories.slice(0, 3).map((s, i) => <div key={s.slug} style={{ "--i": i } as React.CSSProperties}>{cover(s)}</div>)}
        </div>
        <p><b>1</b><span>{t("hm.step1")}</span></p>
      </li>
      <li className={css.step}>
        <div aria-hidden className={cn(css.scene, css.photos)}>
          {["face", "side", "body"].map((k, i) => (
            <div key={k} style={{ "--i": i } as React.CSSProperties}>
              <Pic url={`/photo-guide/${k}.webp`} sizes="100px" alt="" loading="lazy" width={208} height={208} />
              <i><Check className="size-4" strokeWidth={4} /></i>
            </div>
          ))}
        </div>
        <p><b>2</b><span>{t("hm.step2")}</span></p>
      </li>
      <li className={css.step}>
        <div aria-hidden className={cn(css.scene, css.send)}>
          <div className={css.bubble}>{cover(stories[0])}<i><BrandIcon name="heart" className="size-6" /></i></div>
          <div className={css.road}><BrandIcon name="van" className={css.van} /></div>
        </div>
        <p>
          <b>3</b>
          <span>
            {t("hm.step3")}
            <small>{t("l5.fee", { fee: settings.deliveryFee ? price(settings.deliveryFee) : t("cart.free") })}</small>
          </span>
        </p>
      </li>
    </ol>
  );
}
