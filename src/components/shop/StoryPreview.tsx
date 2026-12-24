"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useShop } from "./ShopProvider";
import { BookCover } from "./BookCover";
import { FERME, Livre } from "./livre/livre";
import { Lili } from "@/components/icons";
import { Pic } from "@/components/Pic";
import { cn } from "@/lib/format";
import { COVER_SIZES } from "@/lib/images";
import { useOverlay } from "@/lib/use-overlay";

/** Revient au formulaire de commande de la page (OrderForm l'écoute) */
export function openOrder() {
  window.dispatchEvent(new Event("ld:order"));
}

/** Une page du livre imprimé (design/books-v2/pages-3d.py) : son adresse sans la taille, son empreinte, et ce qui y est écrit */
export type PageLue = { url: string; v: string; texte: string };
type Story = { slug: string; title: string; coverUrl: string; price: number; model: "boy" | "girl"; photo: string | null };

/** 560 points pour un téléphone, 800 pour un ordinateur : un aperçu, au plus léger */
const adresses = (pages: PageLue[]) => {
  const w = Math.min(window.innerWidth, window.innerHeight) < 640 ? 560 : 800;
  return pages.map((p) => ({ avif: `${p.url}-${w}.avif?v=${p.v}`, webp: `${p.url}.webp?v=${p.v}` }));
};
/** Les premières pages partent avant qu'on ouvre le livre, une seule fois chacune */
const parties = new Set<string>();
const preparer = (pages: PageLue[], combien: number) => {
  for (const { avif } of adresses(pages).slice(0, combien)) {
    if (parties.has(avif)) continue;
    parties.add(avif);
    void fetch(avif, { priority: "low" }).catch(() => parties.delete(avif));
  }
};

/**
 * Bouton « Voir l'histoire » : une fenêtre s'ouvre et on feuillette le vrai livre, au doigt ou à la souris (livre/livre.ts),
 * avec un seul bouton « Commander » toujours visible.
 */
export function StoryPreview({ story, pages }: { story: Story; pages: PageLue[] }) {
  const { t } = useShop();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // ?lire=1 (accueil, ancien lien « /lire », assistants IA) : la page s'ouvre directement sur la lecture.
    // Venue d'une autre page du site, l'adresse change juste après l'affichage : on regarde un instant plus tard
    const lire = setTimeout(() => {
      if (new URLSearchParams(window.location.search).get("lire") !== "1") return;
      window.history.replaceState(null, "", window.location.pathname);
      setOpen(true);
    }, 80);
    return () => clearTimeout(lire);
  }, []);
  useEffect(() => {
    // la page de l'histoire est finie : le début du livre se prépare, sauf si le téléphone économise ses données
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const id = setTimeout(() => preparer(pages, 3), 1200);
    return () => clearTimeout(id);
  }, [pages]);
  const soon = () => preparer(pages, 4);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} onPointerEnter={soon} onTouchStart={soon} onFocus={soon} className="flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-lavender text-[16px] font-extrabold text-night-800 transition hover:bg-night-800 hover:text-white active:scale-[0.98] md:h-14 md:text-[17px]">
        <Lili pose="read" className="size-10 md:size-11" /> {t("pv.open")}
      </button>
      {open && createPortal(<Lecture story={story} pages={pages} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Lecture({ story, pages, onClose }: { story: Story; pages: PageLue[]; onClose: () => void }) {
  const { t, lang, price } = useShop();
  const rtl = lang === "ar";
  const box = useOverlay(true, onClose);
  const toile = useRef<HTMLCanvasElement>(null), place = useRef<HTMLDivElement>(null), livre = useRef<Livre | null>(null);
  const [etat, setEtat] = useState(FERME);
  const [tourne, setTourne] = useState(false); // la première page est tournée : plus besoin d'expliquer

  // La couverture de la page s'envole au milieu de l'écran ; le livre prend sa place, exactement au même endroit
  useLayoutEffect(() => {
    // tout se mesure avant de toucher à quoi que ce soit : l'écran n'est calculé qu'une fois
    const el = place.current!.firstElementChild as HTMLElement, b = el.getBoundingClientRect(), a = document.querySelector("[data-cover]")?.getBoundingClientRect();
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const l = (livre.current = new Livre(toile.current!, {
      adresses: adresses(pages), rtl, place: place.current!, calme,
      changement: (e) => { setEtat(e); if (!e.debut) setTourne(true); },
    }));
    const from = a && a.bottom > 60 && a.top < window.innerHeight - 60
      ? { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})` }
      : { opacity: 0, transform: "scale(0.94)" };
    const vol = el.animate([from, { opacity: 1, transform: "none" }], { duration: calme ? 1 : 300, easing: "cubic-bezier(0.3, 0.85, 0.25, 1)" });
    // la couverture se soulève un peu, de temps en temps : « ouvrez-moi »
    let invite = 0;
    const inviter = (fois: number) => { invite = window.setTimeout(() => { l.inviter(); if (fois) inviter(fois - 1); }, fois === 3 ? 900 : 4800); };
    vol.finished.then(() => { l.arrivee(); inviter(3); }, () => {});
    return () => {
      vol.cancel();
      clearTimeout(invite);
      l.detruire();
      place.current?.style.removeProperty("visibility");
    };
  }, [pages, rtl]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const l = livre.current!, suite = rtl ? "ArrowLeft" : "ArrowRight", retour = rtl ? "ArrowRight" : "ArrowLeft";
      if (e.key === suite || e.key === "PageDown") l.pas(1);
      else if (e.key === retour || e.key === "PageUp") l.pas(-1);
      else if (e.key === "Home" || e.key === "End") l.aller(e.key === "End");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [rtl]);

  function order() {
    onClose();
    // on laisse la fenêtre se fermer avant de montrer le formulaire
    setTimeout(openOrder, 60);
  }

  const fleche = "flex size-12 shrink-0 items-center justify-center rounded-full transition disabled:pointer-events-none";
  const avant = { type: "button" as const, onClick: () => livre.current?.pas(-1), disabled: etat.debut, "aria-label": t("reader.prev"), children: <ChevronLeft className="size-6 rtl:rotate-180" /> };
  const apres = { type: "button" as const, onClick: () => livre.current?.pas(1), disabled: etat.fin, "aria-label": t("reader.next"), children: <ChevronRight className="size-6 rtl:rotate-180" /> };

  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={story.title} className="fixed inset-0 z-[70] overflow-hidden bg-[#efebfb] text-night-800 outline-none select-none animate-fade-in">
      <canvas ref={toile} aria-hidden className="absolute inset-0 size-full cursor-grab touch-pinch-zoom active:cursor-grabbing" />
      <p className="sr-only" aria-live="polite">{etat.pages.map((n) => pages[n - 1].texte).join(" ")}</p>

      {/* la place du livre fermé, entre le titre et les boutons : une page sur un téléphone debout, la moitié du livre ouvert ailleurs */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-17 sm:pb-0 couche:pb-0 sm:portrait:pb-4">
        <div ref={place} className="relative aspect-square w-[min(92vw,calc(100dvh-15rem))] sm:w-[min(calc(50vw-5rem),calc(100dvh-10.5rem))] couche:w-[min(calc(50vw-5rem),calc(100dvh-1.5rem))]">
          <div className="shadow-lift">
            <BookCover slug={story.slug} lang={lang} title={story.title} name={t(story.model === "girl" ? "reader.default_girl" : "reader.default_boy")} forLabel={t("book.cover_for")} gender={story.model} coverUrl={story.coverUrl} priority sizes={COVER_SIZES} />
          </div>
        </div>
        {/* une page qui n'est pas encore arrivée : ça se voit, et on peut continuer à tourner */}
        {etat.attend && (
          <div role="status" aria-label={t("pv.wait")} className="absolute flex flex-col items-center gap-3 animate-attend">
            <span className="relative flex size-24 items-center justify-center rounded-full bg-white shadow-lift">
              <span className="absolute inset-1.5 animate-spin rounded-full border-4 border-lavender border-t-coral-600" />
              <Lili pose="read" className="size-14" />
            </span>
          </div>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-3 px-3 pt-3 pb-1 sm:px-5 sm:pt-5 couche:pt-3">
        {story.photo && (
          // la photo qui a servi à dessiner, à côté du livre
          <Pic url={story.photo} sizes="56px" alt={t("hero.photo")} width={520} height={669} className="size-12 shrink-0 rounded-full bg-lavender object-cover object-[50%_22%] ring-2 ring-white sm:size-14 couche:invisible" />
        )}
        <div className="min-w-0 flex-1 couche:invisible">
          <p className="truncate font-display text-lg leading-tight font-semibold sm:text-xl rtl:leading-normal rtl:font-bold">{story.title}</p>
          {story.photo && <p className="truncate text-[13px] font-bold text-night-800/70">{t("pv.from_photo")}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label={t("common.close")} className="pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full bg-white/80 transition hover:bg-white">
          <X className="size-6" />
        </button>
      </div>

      {/* grand écran et téléphone couché : une flèche de chaque côté du livre */}
      <button {...avant} className={cn(fleche, "absolute start-3 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white disabled:opacity-0 sm:start-5 max-sm:hidden couche:flex")} />
      <button {...apres} className={cn(fleche, "absolute end-3 top-1/2 -translate-y-1/2 bg-night-800 text-white hover:bg-night-700 disabled:opacity-0 sm:end-5 max-sm:hidden couche:flex")} />

      <div className="pb-safe absolute inset-x-0 bottom-0 couche:inset-x-auto couche:end-3">
        <div className="mx-auto flex max-w-sm flex-col gap-3 px-3 pt-1 pb-4 couche:p-0 couche:pb-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-6 sm:pb-6">
          <div className="flex items-center gap-3 couche:hidden">
            {/* téléphone : les flèches sous la page */}
            <button {...avant} className={cn(fleche, "bg-white/80 disabled:opacity-35 sm:hidden")} />
            <div className="relative flex h-10 flex-1 items-center sm:w-64 sm:flex-none">
              <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-night-800/15 transition-opacity duration-300", !tourne && "opacity-0")}>
                <div className="h-full rounded-full bg-night-800 transition-[width] duration-300" style={{ width: `${etat.part * 100}%` }} />
              </div>
              <p className={cn("absolute inset-x-0 text-center text-[15px] leading-tight font-bold whitespace-nowrap transition-opacity duration-300", tourne && "opacity-0")} aria-hidden={tourne}>{t("pv.pull")}</p>
            </div>
            <button {...apres} className={cn(fleche, "bg-night-800 text-white disabled:opacity-35 sm:hidden")} />
          </div>
          <button type="button" onClick={order} className="btn-primary w-full gap-1.5 text-[17px] sm:w-auto sm:min-w-72 couche:min-w-0 couche:px-4 couche:text-[15px]">
            {t("pv.order")}
            <span className="couche:hidden">· {price(story.price)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
