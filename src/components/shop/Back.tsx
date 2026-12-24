"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { trail } from "@/lib/trail";
import { calm } from "./fly";
import { useShop } from "./ShopProvider";

type Entries = { currentEntry: { index: number } | null; entries(): { url: string | null }[] };

/** Combien de pas en arrière pour retrouver la page du site d'où elle vient ; 0 : elle est arrivée ici directement (pub, lien partagé) */
function steps() {
  const nav = (window as unknown as { navigation?: Entries }).navigation;
  if (!nav?.currentEntry) return trail.pages > 1 ? 1 : 0;
  const at = nav.currentEntry.index, all = nav.entries();
  for (let i = at - 1; i >= 0 && all[i]?.url; i--) if (new URL(all[i].url!).pathname !== window.location.pathname) return at - i;
  return 0;
}

/** « Retour » : exactement là où elle était (même catégorie, même endroit du mur), et la couverture retourne à sa place. Arrivée directement : toutes les histoires. */
export function Back({ slug }: { slug: string }) {
  const { t } = useShop();
  const router = useRouter();
  const leave = (n: number) => (n ? window.history.go(-n) : router.push("/histoires"));
  return (
    <Link
      href="/histoires"
      className="inline-flex h-11 items-center gap-2 rounded-full bg-white ps-3.5 pe-5 text-[15px] font-extrabold text-ink shadow-soft transition-transform active:scale-95 md:text-base"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const n = steps();
        if (!document.startViewTransition || calm()) return leave(n);
        let book: HTMLElement | undefined;
        const flight = document.startViewTransition(
          () =>
            new Promise<void>((ok) => {
              leave(n);
              const t0 = performance.now();
              const look = () => {
                if (document.querySelector("[data-cover]") && performance.now() - t0 < 450) return void setTimeout(look, 16);
                // un instant pour que la page retrouve sa place, puis la même couverture, si elle est à l'écran
                setTimeout(() => {
                  book = [...document.querySelectorAll<HTMLElement>(`a[href="/histoires/${slug}"] [data-book]`)].find((el) => {
                    const b = el.getBoundingClientRect();
                    return b.width && b.top > -b.height / 2 && b.top < window.innerHeight - b.height / 2 && b.left > -b.width / 2 && b.left < window.innerWidth - b.width / 2;
                  });
                  if (book) book.style.viewTransitionName = "ld-cover";
                  ok();
                }, 40);
              };
              look();
            }),
        );
        flight.ready.catch(() => {});
        flight.finished.catch(() => {}).finally(() => book && (book.style.viewTransitionName = ""));
      }}
    >
      <ArrowLeft className="size-5 rtl:rotate-180" strokeWidth={2.6} /> {t("common.back")}
    </Link>
  );
}
