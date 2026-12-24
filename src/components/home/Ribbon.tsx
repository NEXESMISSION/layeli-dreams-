"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { BookCover } from "@/components/shop/BookCover";
import { calm, fly } from "@/components/shop/fly";
import { useShop } from "@/components/shop/ShopProvider";
import { useChildName } from "@/lib/child-name";
import { cn } from "@/lib/format";
import { CARD_SIZES } from "@/lib/images";
import type { HomeStory } from "./Home";
import css from "./home.module.css";

/** Points par seconde : assez lent pour lire un titre */
const SPEED = 34;

/**
 * Une rangée de couvertures qui défile toute seule, sans fin. On peut l'attraper et la lancer, au doigt ou à la souris ;
 * elle s'arrête sous la souris, et hors de l'écran. Un clic ouvre l'histoire.
 */
export function Ribbon({ stories, back = false }: { stories: HomeStory[]; /** dans l'autre sens */ back?: boolean }) {
  const { t, lang } = useShop();
  const router = useRouter();
  const name = useChildName().trim();
  const box = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), run = useRef<Animation | null>(null);
  const hand = useRef<{ x: number; t: number; v: number; moved: number } | null>(null), dragged = useRef(false);

  useEffect(() => {
    const el = track.current!, half = el.scrollWidth / 2;
    const ends = [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }];
    const a = (run.current = el.animate(back ? ends.reverse() : ends, { duration: (half / SPEED) * 1000, iterations: Infinity }));
    // loin du début : on peut la tirer dans les deux sens
    a.currentTime = (half / SPEED) * 1000 * 50;
    const still = calm();
    if (still) a.pause();
    const seen = new IntersectionObserver(([e]) => (e.isIntersecting && !still ? a.play() : a.pause()));
    seen.observe(box.current!);
    return () => {
      seen.disconnect();
      a.cancel();
    };
  }, [back, stories]);

  const rate = (r: number) => run.current && (run.current.playbackRate = r);
  /** Lâchée : elle garde son élan, puis reprend son allure */
  const release = () => {
    const h = hand.current;
    hand.current = null;
    if (!h) return;
    let r = performance.now() - h.t > 80 ? 0 : Math.max(-40, Math.min(40, h.v / SPEED));
    const ease = () => {
      if (hand.current) return;
      r += (1 - r) * 0.06;
      rate(Math.abs(r - 1) < 0.02 ? 1 : r);
      if (Math.abs(r - 1) >= 0.02) requestAnimationFrame(ease);
    };
    ease();
  };

  return (
    <div
      ref={box}
      dir="ltr"
      className={css.ribbon}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button) return;
        dragged.current = false;
        hand.current = { x: e.clientX, t: performance.now(), v: 0, moved: 0 };
      }}
      onPointerMove={(e) => {
        const h = hand.current, a = run.current;
        if (!h || !a) return;
        const dx = e.clientX - h.x, now = performance.now();
        h.moved += Math.abs(dx);
        if (h.moved < 6) return void (h.x = e.clientX);
        if (!dragged.current) {
          dragged.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        // vers la gauche, c'est le sens de la marche (ou l'inverse, dans l'autre rangée)
        const go = back ? dx : -dx;
        rate(0);
        a.currentTime = Number(a.currentTime) + (go / SPEED) * 1000;
        h.v = 0.6 * h.v + (0.4 * go * 1000) / Math.max(4, now - h.t);
        h.x = e.clientX;
        h.t = now;
      }}
      onPointerUp={() => (dragged.current ? release() : (hand.current = null))}
      onPointerCancel={release}
      onPointerEnter={(e) => e.pointerType === "mouse" && !hand.current && rate(0)}
      onPointerLeave={(e) => e.pointerType === "mouse" && !hand.current && rate(1)}
      onClickCapture={(e) => {
        if (!dragged.current) return;
        dragged.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
      onBlur={() => rate(1)}
    >
      <div ref={track} className={css.track}>
        {[0, 1].map((copy) =>
          stories.map((s, i) => (
            <Link
              key={`${copy}-${i}`}
              href={`/histoires/${s.slug}`}
              // la deuxième copie n'est là que pour l'œil
              aria-hidden={copy ? true : undefined}
              tabIndex={copy ? -1 : undefined}
              draggable={false}
              className={css.cover}
              onClick={(e) => fly(e, `/histoires/${s.slug}`, router)}
              onFocus={(e) => {
                // au clavier : la rangée s'arrête sur celle-ci
                const a = run.current, el = e.currentTarget;
                if (!a || !el.matches(":focus-visible")) return;
                const at = el.offsetLeft / (track.current!.scrollWidth / 2), all = Number(a.effect!.getTiming().duration);
                rate(0);
                a.currentTime = all * (50 + (back ? 1 - at : at));
              }}
            >
              <span data-book dir={lang === "ar" ? "rtl" : "ltr"} className={css.book}>
                <BookCover slug={s.slug} lang={lang} title={s.title} name={(s.gender && name) || s.sample} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} alt={copy ? "" : t("card.cover_alt", { title: s.title })} sizes={CARD_SIZES} bare className={cn(name && "named")} />
              </span>
            </Link>
          )),
        )}
      </div>
    </div>
  );
}
