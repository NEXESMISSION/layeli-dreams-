"use client";

import { useEffect, useRef, useState } from "react";
import { calm } from "@/components/shop/fly";
import type { InsidePage } from "./Home";
import css from "./home.module.css";

const Page = ({ p }: { p: InsidePage }) => (
  <picture className="contents">
    <source type="image/avif" srcSet={`${p.url}-560.avif?v=${p.v}`} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`${p.url}.webp?v=${p.v}`} alt="" loading="lazy" draggable={false} />
  </picture>
);

/**
 * Le vrai livre, ouvert, qui tourne ses pages tout seul tant qu'on le regarde ; à la fin il revient au début.
 * `pages` : dans l'ordre de lecture, un nombre pair (la première et la dernière ne bougent pas).
 */
export function OpenBook({ pages }: { pages: InsidePage[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [turned, setTurned] = useState(0);
  const leaves = pages.length / 2 - 1;

  useEffect(() => {
    if (calm()) return;
    let id = 0;
    const next = (wait: number) => {
      id = window.setTimeout(() => {
        setTurned((n) => (n < leaves ? n + 1 : 0));
        next(2800);
      }, wait);
    };
    const seen = new IntersectionObserver(([e]) => {
      clearTimeout(id);
      if (e.isIntersecting) next(1300);
    }, { threshold: 0.4 });
    seen.observe(box.current!);
    return () => {
      clearTimeout(id);
      seen.disconnect();
    };
  }, [leaves]);

  return (
    <div ref={box} aria-hidden className={css.open}>
      <div className={css.start}><Page p={pages[0]} /></div>
      <div className={css.end}><Page p={pages[pages.length - 1]} /></div>
      {Array.from({ length: leaves }, (_, i) => {
        const over = i < turned;
        return (
          <div key={i} className={css.leaf} data-over={over || undefined} style={{ "--z": over ? i + 1 : leaves - i, "--back": leaves - 1 - i } as React.CSSProperties}>
            <div className={css.front}><Page p={pages[2 * i + 1]} /></div>
            <div className={css.back}><Page p={pages[2 * i + 2]} /></div>
          </div>
        );
      })}
    </div>
  );
}
