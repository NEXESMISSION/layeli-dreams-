"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { trail } from "@/lib/trail";
import { usePath } from "@/lib/use-path";
import type { Picture } from "@/lib/images";
import { useShop } from "./ShopProvider";

declare global {
  interface Window {
    ldAlive?: (() => void) | null;
  }
}

/** Charge en silence une image de la page suivante : le même fichier que celui qu'elle choisira (même format, même largeur), comme <Pic> */
function warm(p: Picture, done: () => void) {
  const img = new Image();
  img.fetchPriority = "low";
  img.onload = img.onerror = done;
  if (p.avif) {
    const source = document.createElement("source");
    source.type = "image/avif";
    source.sizes = p.sizes ?? "";
    source.srcset = p.avif;
    document.createElement("picture").append(source, img);
  } else if (p.srcSet) {
    img.sizes = p.sizes ?? "";
    img.srcset = p.srcSet;
  }
  img.src = p.src;
}

type Net = { saveData?: boolean; effectiveType?: string };
const net = () => (navigator as Navigator & { connection?: Net }).connection;

/**
 * Passer d'une page à l'autre sans attendre.
 * 1. Dès que la page est affichée, toutes les autres se chargent en silence (quelques Ko chacune), puis leur grande image :
 *    un clic ne demande plus rien au réseau.
 * 2. Si une page se fait quand même attendre (clic dans la première seconde, réseau très lent), une barre fine le montre tout de suite.
 */
export function Instant({ pages, pictures }: { pages: string[]; pictures: Picture[] }) {
  const router = useRouter();
  const { lang } = useShop();
  const path = usePath();
  const [slow, setSlow] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    // elle a demandé d'économiser ses données : on ne charge que ce qu'elle ouvre
    if (net()?.saveData) return;
    let gone = false;
    const later = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const start = () =>
      later(() => {
        if (gone) return;
        pages.forEach((p) => router.prefetch(p));
        if (/2g|3g/.test(net()?.effectiveType ?? "")) return;
        // les images, l'une après l'autre, quand il n'y a plus rien d'autre à faire
        const queue = [...pictures];
        const next = () => {
          const p = queue.shift();
          if (p && !gone) warm(p, () => later(next));
        };
        window.setTimeout(next, 1500);
      });
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      gone = true;
      window.removeEventListener("load", start);
    };
    // une seule fois par visite : le reste du site garde ce qui est chargé
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // la page est là
  useEffect(() => {
    trail.pages++;
    window.clearTimeout(timer.current);
    setSlow(false);
  }, [path]);

  useEffect(() => {
    // la page répond : ce qu'elle a touché pendant le chargement part maintenant (petit script de [lang]/layout.tsx)
    window.ldAlive?.();
    // data-stay : un lien qui change la page sur place (les catégories), rien ne se charge
    const onClick = (e: MouseEvent) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!a || a.target || "stay" in a.dataset || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== window.location.origin || a.pathname === window.location.pathname) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setSlow(true);
        timer.current = window.setTimeout(() => setSlow(false), 15000);
      }, 120);
    };
    // la touche Retour ramène une page gardée telle quelle : si la langue a changé entre-temps, on la relit
    const relire = () => {
      const kept = /(?:^|; )ld_lang=(fr|ar)/.exec(document.cookie)?.[1];
      if (kept && kept !== lang && !new URLSearchParams(window.location.search).has("lang")) window.location.reload();
    };
    const onShow = (e: PageTransitionEvent) => e.persisted && relire();
    // … ou une page sortie de la mémoire du navigateur ; jamais deux fois de suite
    const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (nav?.type !== "reload") relire();
    // page rechargée avec une fenêtre ouverte (commande, menu, lecture) : elle revient fermée, sa place dans l'historique
    // s'en va aussi, sinon le premier « Retour » ne ferait rien
    const stale = window.history.state?.ldSheet && window.setTimeout(() => {
      const open = [...document.querySelectorAll<HTMLElement>("[role=dialog]")].some((d) => d.offsetHeight > 0);
      if (window.history.state?.ldSheet && !open) window.history.back();
    }, 1000);
    document.addEventListener("click", onClick);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.clearTimeout(stale);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", onShow);
      window.clearTimeout(timer.current);
    };
  }, [lang]);

  if (!slow) return null;
  return (
    <div role="progressbar" aria-label="…" className="pointer-events-none fixed inset-x-0 top-0 z-[95] h-[3px]">
      <div className="h-full origin-left animate-load rounded-e-full bg-coral-500 rtl:origin-right" />
    </div>
  );
}
