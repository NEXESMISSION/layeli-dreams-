"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { usePath } from "@/lib/use-path";
import { flushLeaving, here, note } from "@/lib/measure";
import { NOT_OURS } from "@/lib/sources";

const TYPED = /^(INPUT|TEXTAREA|SELECT)$/;
const word = (s?: string | null) => (s && /^[\w.-]{1,40}$/.test(s) ? s : null);

/** Regarde la visite se dérouler : pages, temps vraiment passé, jusqu'où on descend, où ça bloque. Rien ne s'affiche. */
export function Measure() {
  const path = usePath(), q = useSearchParams(), theme = `${q.get("theme") ?? ""}|${q.get("pour") ?? ""}`;
  const page = useRef({ path: "", since: 0, seen: 0, scroll: 0 });

  useEffect(() => {
    const p = page.current;
    const leave = () => {
      if (!p.path) return;
      const spent = (p.seen + (p.since ? performance.now() - p.since : 0)) / 1000;
      if (spent >= 1) note("leave", { path: p.path, value: Math.min(spent, 1800), scroll: p.scroll });
      p.seen = 0;
      p.since = document.hidden ? 0 : performance.now();
    };
    leaving.current = leave;
    const down = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      p.scroll = Math.max(p.scroll, h > 60 ? Math.min(100, Math.round((scrollY / h) * 100)) : 100);
    };
    const eyes = () => {
      if (document.hidden) {
        leave();
        p.since = 0;
        flushLeaving();
      } else p.since = performance.now();
    };
    // elle quitte le site : la page n'est pas toujours déclarée « cachée » avant
    const gone = () => {
      leave();
      flushLeaving();
    };
    // le dernier champ touché : c'est là qu'on abandonne. Jamais ce qui est écrit dedans.
    let last = "";
    const typing = (e: FocusEvent) => {
      const el = e.target as HTMLInputElement;
      const id = TYPED.test(el.tagName) && el.closest("form") ? word(el.name) ?? word(el.id) : null;
      if (id && el.type !== "hidden" && id + p.path !== last) note("field", { name: id });
      if (id) last = id + p.path;
    };
    // quatre appuis de suite au même endroit : quelque chose ne répond pas
    let taps: { x: number; y: number; t: number }[] = [];
    const tap = (e: MouseEvent) => {
      const el = e.target as Element, now = performance.now();
      const out = el.closest?.<HTMLAnchorElement>("a[href^=http]");
      if (out && out.host !== location.host && !/wa\.me$/.test(out.host)) note("out", { name: out.host });
      taps = [...taps.filter((a) => now - a.t < 1200 && Math.hypot(a.x - e.clientX, a.y - e.clientY) < 30), { x: e.clientX, y: e.clientY, t: now }];
      if (taps.length === 4) note("rage", { name: word(el.closest("[id]")?.id) ?? el.tagName.toLowerCase() });
    };
    let errors = 0;
    const broken = (m: unknown) => {
      const s = String((m as Error)?.message ?? m ?? "");
      // une extension du navigateur ou l'application Facebook autour de la page : pas nous
      if (s && !NOT_OURS.test(s) && errors++ < 3) note("error", { name: s.slice(0, 140) });
    };
    const onError = (e: ErrorEvent) => broken(e.error ?? e.message), onReject = (e: PromiseRejectionEvent) => broken(e.reason);
    // le temps avant de voir la page, à l'arrivée
    let paint = 0, watch: PerformanceObserver | undefined;
    const speed = () => {
      if (paint) note("speed", { value: paint });
      paint = 0;
      watch?.disconnect();
    };
    try {
      watch = new PerformanceObserver((l) => (paint = l.getEntries().at(-1)?.startTime ?? paint));
      watch.observe({ type: "largest-contentful-paint", buffered: true });
    } catch {
      /* navigateur ancien */
    }
    const slow = setTimeout(speed, 8000);

    addEventListener("scroll", down, { passive: true });
    document.addEventListener("visibilitychange", eyes);
    addEventListener("pagehide", gone);
    document.addEventListener("focusin", typing);
    document.addEventListener("click", tap, true);
    addEventListener("error", onError);
    addEventListener("unhandledrejection", onReject);
    return () => {
      clearTimeout(slow);
      watch?.disconnect();
      removeEventListener("scroll", down);
      document.removeEventListener("visibilitychange", eyes);
      removeEventListener("pagehide", gone);
      document.removeEventListener("focusin", typing);
      document.removeEventListener("click", tap, true);
      removeEventListener("error", onError);
      removeEventListener("unhandledrejection", onReject);
    };
  }, []);

  const leaving = useRef<() => void>(() => {});
  useEffect(() => {
    const p = page.current, now = here();
    if (p.path === now) return;
    leaving.current();
    Object.assign(p, { path: now, seen: 0, scroll: 0, since: document.hidden ? 0 : performance.now() });
    note("page");
  }, [path, theme]);

  return null;
}
