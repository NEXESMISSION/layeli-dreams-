"use client";

import { useEffect, useRef } from "react";

const STOPS = 'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select, textarea';

/**
 * Une fenêtre par-dessus la page (le menu, la lecture, la commande) : la page dessous ne défile plus, Échap la ferme,
 * la touche Retour du téléphone aussi (sans quitter la page si `back`), et le clavier reste dedans. Fermée, on revient sur le bouton qui l'a ouverte.
 * À poser sur la fenêtre : ref={…} tabIndex={-1}
 */
/** Un double clic dure au plus ce temps-là */
const DOUBLE = 500;

export function useOverlay(open: boolean, onClose: () => void, back = true) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const shut = () => close.current();
    // beaucoup de gens font un double clic partout : le deuxième tombe dans la fenêtre qui vient de s'ouvrir, il ne doit ni la fermer ni rien ouvrir
    const el = box.current, since = performance.now();
    const calm = (e: MouseEvent) => {
      if (!e.detail || performance.now() - since > DOUBLE) return; // detail 0 : la touche Entrée
      e.preventDefault();
      e.stopPropagation();
    };
    el?.addEventListener("click", calm, true);
    // le dernier bouton utilisé : s'il se désactive (dernière page), la touche Tab continue à partir de lui
    let last: Element | null = null;
    const onFocus = (e: FocusEvent) => (last = e.target as Element);
    el?.addEventListener("focusin", onFocus);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return shut();
      if (e.key !== "Tab" || !box.current) return;
      const stops = [...box.current.querySelectorAll<HTMLElement>(STOPS)].filter((el) => el.offsetParent !== null);
      const at = stops.indexOf(document.activeElement as HTMLElement);
      if (at < 0 && last?.isConnected && last !== box.current) {
        const after = (s: Element) => last!.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING;
        const to = e.shiftKey ? stops.filter((s) => !after(s)).at(-1) : stops.find(after);
        e.preventDefault();
        return (to ?? stops[0])?.focus();
      }
      const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : -1) : at === stops.length - 1 ? 0 : at < 0 ? 0 : -1;
      if (next < 0) return;
      e.preventDefault();
      stops[next]?.focus();
    };
    // la barre de défilement disparaît : sa place est gardée, la page derrière ne saute pas de côté
    const root = document.documentElement, bar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (bar) {
      root.style.paddingRight = `${bar}px`;
      root.style.setProperty("--barre", `${bar}px`); // la bulle de contact, accrochée à l'écran, se décale d'autant
    }
    window.addEventListener("keydown", onKey);
    const frame = requestAnimationFrame(() => box.current?.focus({ preventScroll: true }));
    // page rechargée avec la fenêtre ouverte : sa place dans l'historique existe déjà, on la reprend (sinon un « Retour » ne ferait rien)
    if (back && !window.history.state?.ldSheet) window.history.pushState({ ...window.history.state, ldSheet: true }, "");
    window.addEventListener("popstate", shut);
    return () => {
      cancelAnimationFrame(frame);
      root.style.overflow = "";
      if (bar) {
        root.style.paddingRight = "";
        root.style.removeProperty("--barre");
      }
      el?.removeEventListener("click", calm, true);
      el?.removeEventListener("focusin", onFocus);
      window.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
      window.removeEventListener("popstate", shut);
      if (back && window.history.state?.ldSheet) window.history.back();
    };
  }, [open, back]);

  return box;
}
