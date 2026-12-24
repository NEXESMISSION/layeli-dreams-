"use client";

import { useCallback, useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/format";
import { calm } from "./fly";
import css from "./slide.module.css";

/**
 * Une rangée qui se fait glisser, et qui le montre : la dernière case est coupée, le bord s'efface, une flèche ronde invite à continuer.
 * Au doigt, à la souris (on l'attrape), à la molette ou par la flèche. La case choisie (`aria-current`) vient au milieu.
 * Quand tout tient à l'écran, il ne reste qu'une rangée normale.
 */
export function Slide({ label, on, className, rail, children }: { label: string; /** la case choisie : quand elle change, la rangée la suit */ on: string | null | undefined; className?: string; rail?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), nav = useRef<HTMLElement>(null), raf = useRef(0), first = useRef(true);
  const hand = useRef<{ x: number; from: number; t: number; v: number; moved: boolean } | null>(null), dragged = useRef(false);

  const glide = useCallback((to: number, ms = 420) => {
    const el = nav.current!, max = el.scrollWidth - el.clientWidth, from = el.scrollLeft;
    const end = getComputedStyle(el).direction === "rtl" ? Math.min(0, Math.max(-max, to)) : Math.max(0, Math.min(max, to));
    cancelAnimationFrame(raf.current);
    if (calm()) return void (el.scrollLeft = end);
    el.style.scrollSnapType = "none"; // sinon le navigateur tire de son côté
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      el.scrollLeft = from + (end - from) * (1 - (1 - k) ** 3);
      if (k < 1) raf.current = requestAnimationFrame(step);
      else el.style.scrollSnapType = "";
    };
    raf.current = requestAnimationFrame(step);
  }, []);
  const stop = () => {
    cancelAnimationFrame(raf.current);
    if (nav.current) nav.current.style.scrollSnapType = "";
  };
  /** Où s'arrêter près de `to` : une case bien au milieu, jamais une icône sous la flèche */
  const settle = (to: number) => {
    const el = nav.current!, b = el.getBoundingClientRect(), mid = b.left + el.clientWidth / 2;
    const stops = [...el.children].map((c) => {
      const x = c.getBoundingClientRect();
      return el.scrollLeft + x.left + x.width / 2 - mid;
    });
    return stops.reduce((a, s) => (Math.abs(s - to) < Math.abs(a - to) ? s : a), stops[0] ?? to);
  };

  // de quel côté il en reste
  useEffect(() => {
    const el = nav.current!, b = box.current!;
    const look = () => {
      const at = Math.abs(el.scrollLeft), max = el.scrollWidth - el.clientWidth;
      b.toggleAttribute("data-prev", at > 6);
      b.toggleAttribute("data-next", at < max - 6);
    };
    look();
    el.addEventListener("scroll", look, { passive: true });
    const size = new ResizeObserver(look);
    size.observe(el);
    return () => {
      el.removeEventListener("scroll", look);
      size.disconnect();
      stop();
    };
  }, []);

  // la case choisie vient au milieu
  useEffect(() => {
    const el = nav.current!, a = el.querySelector<HTMLElement>("[aria-current]"), start = first.current;
    first.current = false;
    if (!a || el.scrollWidth <= el.clientWidth) return;
    const x = a.getBoundingClientRect(), b = el.getBoundingClientRect(), by = x.left + x.width / 2 - b.left - el.clientWidth / 2;
    if (start) el.scrollLeft += by;
    else glide(el.scrollLeft + by);
  }, [on, glide]);

  const page = (way: 1 | -1) => {
    const el = nav.current!, rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    glide(settle(el.scrollLeft + way * rtl * el.clientWidth * 0.72), 520);
  };
  const release = () => {
    const h = hand.current;
    hand.current = null;
    // lâchée en mouvement : elle garde son élan
    if (h?.moved) glide(settle(nav.current!.scrollLeft - (performance.now() - h.t < 80 ? h.v * 220 : 0)), 500);
  };

  return (
    <div ref={box} data-next="" className={cn(css.slide, className)}>
      <nav
        ref={nav}
        aria-label={label}
        className={cn("no-scrollbar", css.rail, rail)}
        onDragStart={(e) => e.preventDefault()}
        onWheel={stop}
        onTouchStart={stop}
        onPointerDown={(e) => {
          stop();
          dragged.current = false;
          if (e.pointerType === "mouse" && !e.button) hand.current = { x: e.clientX, from: e.clientX, t: 0, v: 0, moved: false };
        }}
        onPointerMove={(e) => {
          const h = hand.current;
          if (!h || !(e.buttons & 1)) return void (hand.current = null);
          if (!h.moved && Math.abs(e.clientX - h.from) < 6) return;
          if (!h.moved) {
            h.moved = dragged.current = true;
            e.currentTarget.style.scrollSnapType = "none";
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const dx = e.clientX - h.x, now = performance.now();
          e.currentTarget.scrollLeft -= dx;
          h.v = 0.6 * h.v + (0.4 * dx) / Math.max(4, now - h.t);
          h.x = e.clientX;
          h.t = now;
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={(e) => {
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {children}
      </nav>
      {/* le clavier et les lecteurs d'écran passent déjà d'une case à l'autre */}
      {([-1, 1] as const).map((way) => (
        <button key={way} type="button" tabIndex={-1} aria-hidden className={cn(css.arrow, way < 0 ? css.prev : css.next)} onClick={() => page(way)}>
          <ChevronRight strokeWidth={2.6} />
        </button>
      ))}
    </div>
  );
}
