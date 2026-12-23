"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useShop } from "../ShopProvider";
import type { BookV2 } from "@/content/books-v2";
import { personalize } from "@/content/stories/types";
import livres from "@/content/books-3d.json";
import { Pic } from "@/components/Pic";
import { cn } from "@/lib/format";
import { Livre3D as Moteur, type Etat3D } from "./moteur";

const PAGES = livres as Record<string, Partial<Record<string, string[]>>>;
const lire = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.blob();
};
/** Les pages du livre imprimé, à la taille de cet écran (design/books-v2/pages-3d.py) */
const adresses = (slug: string, lang: string, largeur: 800 | 1200) =>
  (PAGES[slug]?.[lang] ?? []).map((v, i) => `/books-v2/${slug}/3d-${lang}-${String(i + 1).padStart(2, "0")}-${largeur}.avif?v=${v}`);

/** Téléphone debout : une page, presque toute la largeur ; ailleurs : deux pages côte à côte. Au-delà de deux points par pixel, l'œil ne voit plus rien. */
function largeur(): 800 | 1200 {
  const { innerWidth: w, innerHeight: h, devicePixelRatio: d } = window;
  const page = w < 640 && w < h ? w * 0.92 : Math.min(w / 2, h - 150);
  return page * Math.min(d || 1, 2) > 860 ? 1200 : 800;
}

/** Le doigt arrive sur le bouton : la couverture part déjà */
export function prepare(slug: string, lang: string) {
  for (const u of adresses(slug, lang, largeur()).slice(0, 2)) void lire(u).catch(() => {});
}

/**
 * Le livre en vrai, en 3D : exactement les pages qui seront imprimées, qu'on tourne au doigt ou à la souris.
 * `cover` : la couverture à plat, déjà à l'écran ; le livre prend sa place dès qu'il est prêt.
 * `onFail` : cet appareil ne sait pas l'afficher, StoryPreview montre les pages à plat.
 */
export function Livre3D({ book, title, order, cover, onOrder, onClose, onFail }: { book: BookV2; title: string; order: string; cover: React.RefObject<HTMLDivElement | null>; onOrder: () => void; onClose: () => void; onFail: () => void }) {
  const { t, lang } = useShop();
  const rtl = lang === "ar";
  const scene = useRef<HTMLDivElement>(null), haut = useRef<HTMLDivElement>(null), bas = useRef<HTMLDivElement>(null);
  const livre = useRef<Moteur | null>(null);
  const [etat, setEtat] = useState<Etat3D | null>(null);
  const [pret, setPret] = useState(false);
  const [tourne, setTourne] = useState(false); // la première page est tournée : plus besoin d'expliquer
  const rate = useEffectEvent(onFail);

  useEffect(() => {
    let ici = true, invite = 0, fin = () => {};
    const ouvrir = () => {
      const place = scene.current!, plate = cover.current, toile = document.createElement("canvas");
      toile.className = "block size-full touch-none outline-none";
      place.append(toile);
      let m: Moteur;
      try {
        m = new Moteur(toile, {
          son: false, retour: true, avance: 7, exigeant: true,
          changement: (e) => { setEtat(e); if (!e.debut) setTourne(true); },
        });
      } catch {
        toile.remove();
        rate();
        return;
      }
      livre.current = m;
      // la place libre entre les boutons : le livre s'y met au milieu
      const mesurer = () => {
        if (!haut.current || !bas.current) return; // la fenêtre se ferme
        const h = innerHeight, couche = h <= 480, large = innerWidth >= 640;
        m.marges = couche ? { haut: 8, bas: 8, cote: 76 } : { haut: haut.current.getBoundingClientRect().bottom, bas: h - bas.current.getBoundingClientRect().top, cote: large ? 76 : 0 };
        m.reveiller();
      };
      mesurer();
      const taille = new ResizeObserver(mesurer);
      taille.observe(place);
      const u = adresses(book.slug, lang, largeur()), n = u.length;
      // en attendant, la couverture à plat devient nette : c'est la même image que celle du livre
      const nette = new Image();
      fin = () => {
        taille.disconnect();
        m.detruire();
        toile.remove();
        nette.remove();
        livre.current = null;
      };
      if (!n) return rate();
      nette.alt = "";
      nette.className = "absolute inset-0 size-full";
      nette.src = u[0];
      nette.decode().then(() => ici && plate?.append(nette), () => {});
      m.montrer({ lang, pages: u.map((url, i) => ({ c: i < 2 || i > n - 3 ? 1 : 0, lire: () => lire(url) })) }).then(
        async () => {
          await Promise.allSettled(plate?.getAnimations().map((a) => a.finished) ?? []); // elle finit d'arriver
          if (!ici) return;
          if (plate) {
            m.poserSur(plate.getBoundingClientRect());
            plate.animate({ opacity: [1, 0] }, { duration: 120, delay: 100, fill: "both" });
          }
          setPret(true);
          // la couverture se soulève un peu, de temps en temps : « ouvrez-moi »
          const inviter = (fois: number) => { invite = window.setTimeout(() => { m.inviter(); if (fois) inviter(fois - 1); }, fois === 3 ? 1300 : 5200); };
          inviter(3);
        },
        () => ici && rate(),
      );
    };
    // d'abord l'écran (la couverture qui s'envole), ensuite seulement la carte graphique : un téléphone lent répond tout de suite
    let apres = 0;
    const image = requestAnimationFrame(() => { apres = window.setTimeout(ouvrir); });
    return () => {
      ici = false;
      cancelAnimationFrame(image);
      clearTimeout(apres);
      clearTimeout(invite);
      fin();
    };
  }, [book.slug, lang, cover]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const m = livre.current, suite = rtl ? "ArrowLeft" : "ArrowRight", retour = rtl ? "ArrowRight" : "ArrowLeft";
      if (!m) return;
      if (e.key === suite || e.key === "PageDown") m.suivante();
      else if (e.key === retour || e.key === "PageUp") m.precedente();
      else if (e.key === "Home") m.aller(0);
      else if (e.key === "End") m.aller(m.combien);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [rtl]);

  const name = t(book.model === "girl" ? "reader.default_girl" : "reader.default_boy");
  /** ce qui est écrit sur la page, pour ceux qui écoutent le site */
  const dit = (n: number) => {
    const p = book.pages[n - 3];
    return n === 1 ? title : p ? personalize(p[lang], { name, gender: book.model }) : n > 2 ? (n === book.pages.length + 3 ? book.letter : book.back)?.alt[lang] ?? "" : "";
  };
  const debut = etat?.debut ?? true, fin = etat?.fin ?? false;
  const fleche = "flex size-12 shrink-0 items-center justify-center rounded-full transition disabled:pointer-events-none";
  const avant = { type: "button" as const, onClick: () => livre.current?.precedente(), disabled: debut, "aria-label": t("reader.prev"), children: <ChevronLeft className="size-6 rtl:rotate-180" /> };
  const apres = { type: "button" as const, onClick: () => livre.current?.suivante(), disabled: fin, "aria-label": t("reader.next"), children: <ChevronRight className="size-6 rtl:rotate-180" /> };

  return (
    <div className="absolute inset-0 overflow-hidden text-night-800 select-none animate-fade-in">
      <div ref={scene} aria-hidden className={cn("absolute inset-0 transition-opacity duration-120", !pret && "pointer-events-none opacity-0")} />
      <p className="sr-only" aria-live="polite">{pret && etat?.pages.map(dit).join(" ")}</p>

      <div ref={haut} className="absolute inset-x-0 top-0 flex items-center gap-3 px-3 pt-3 pb-1 sm:px-5 sm:pt-5 couche:pointer-events-none couche:pt-3">
        {book.photo && (
          // la photo qui a servi à dessiner, à côté du livre
          <Pic url={book.photo} sizes="56px" alt={t("hero.photo")} width={520} height={669} className="size-12 shrink-0 rounded-full object-cover object-[50%_22%] ring-2 ring-white sm:size-14 couche:invisible" />
        )}
        <div className="min-w-0 flex-1 couche:invisible">
          <p className="truncate font-display text-lg leading-tight font-semibold sm:text-xl rtl:leading-normal rtl:font-bold">{title}</p>
          {book.photo && <p className="truncate text-[13px] font-bold text-night-800/70">{t("pv.from_photo")}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full bg-white/80 transition hover:bg-white">
          <X className="size-6" />
        </button>
      </div>

      {/* grand écran et téléphone couché : une flèche de chaque côté du livre */}
      <button {...avant} className={cn(fleche, "absolute start-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white disabled:opacity-0 sm:start-5 max-sm:hidden couche:flex")} />
      <button {...apres} className={cn(fleche, "absolute end-3 top-1/2 -translate-y-1/2 bg-night-800 text-white hover:bg-night-700 disabled:opacity-0 sm:end-5 max-sm:hidden couche:flex")} />

      <div ref={bas} className="pb-safe absolute inset-x-0 bottom-0 couche:inset-x-auto couche:end-3">
        <div className="mx-auto flex max-w-sm flex-col gap-3 px-3 pt-1 pb-4 couche:p-0 couche:pb-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-6 sm:pb-6">
          <div className="flex items-center gap-3 couche:hidden">
            {/* téléphone : les flèches sous la page */}
            <button {...avant} className={cn(fleche, "bg-white/80 disabled:opacity-35 sm:hidden")} />
            <div className="relative flex h-10 flex-1 items-center sm:w-64 sm:flex-none">
              <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-night-800/15 transition-opacity duration-300", pret ? !tourne && "opacity-0" : "animate-pulse")}>
                <div className="h-full rounded-full bg-night-800 transition-[width] duration-500" style={{ width: `${(etat?.part ?? 0) * 100}%` }} />
              </div>
              <p className={cn("absolute inset-x-0 text-center text-[15px] leading-tight font-bold whitespace-nowrap transition-opacity duration-300", (tourne || !pret) && "opacity-0")} aria-hidden={tourne}>{t("pv.pull")}</p>
            </div>
            <button {...apres} className={cn(fleche, "bg-night-800 text-white disabled:opacity-35 sm:hidden")} />
          </div>
          <button type="button" onClick={onOrder} className="btn-primary w-full gap-1.5 text-[17px] sm:w-auto sm:min-w-72 couche:min-w-0 couche:px-4 couche:text-[15px]">
            {t("pv.order")}
            <span className="couche:hidden">· {order}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
