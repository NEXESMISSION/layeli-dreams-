"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BookCover } from "@/components/shop/BookCover";
import { calm, fly } from "@/components/shop/fly";
import { glow } from "@/components/shop/Neon";
import { NeonRow } from "@/components/shop/NeonRow";
import { useShop } from "@/components/shop/ShopProvider";
import { inCategory, type Category } from "@/lib/categories";
import { useChildName } from "@/lib/child-name";
import { cn } from "@/lib/format";
import { CARD_SIZES } from "@/lib/images";
import type { HomeStory } from "./Home";
import css from "@/components/shop/neon.module.css";

/** L'enseigne qu'elle a choisie : encore allumée quand elle revient d'une histoire */
let kept: string | null = null;

/** Ce qu'il aime : on touche une enseigne, ses histoires sortent juste dessous. Tant qu'on n'a rien touché, elles s'allument à tour de rôle. */
export function Worlds({ stories, categories, className }: { stories: HomeStory[]; categories: Category[]; className?: string }) {
  const { t, lang } = useShop();
  const router = useRouter();
  const name = useChildName().trim();
  const box = useRef<HTMLElement>(null);
  const [on, setOn] = useState(() => kept ?? categories[0].id);
  const [mine, setMine] = useState(() => !!kept); // elle a choisi : plus rien ne change tout seul
  const now = categories.find((c) => c.id === on) ?? categories[0];

  useEffect(() => {
    if (mine || calm()) return;
    let id = 0;
    const seen = new IntersectionObserver(([e]) => {
      clearInterval(id);
      if (e.isIntersecting) id = window.setInterval(() => setOn((a) => categories[(categories.findIndex((c) => c.id === a) + 1) % categories.length].id), 3800);
    }, { threshold: 0.45 });
    seen.observe(box.current!);
    return () => {
      clearInterval(id);
      seen.disconnect();
    };
  }, [mine, categories]);

  const books = inCategory(now).flatMap((slug) => stories.find((s) => s.slug === slug) ?? []).slice(0, 5);
  return (
    <section ref={box} className={cn(className, css.night, css.worlds)} style={{ "--glow": glow(now.id) } as React.CSSProperties} onPointerDown={() => setMine(true)} onPointerEnter={(e) => e.pointerType === "mouse" && setMine(true)} onFocus={() => setMine(true)}>
      <h2>{t("hm.worlds")}</h2>
      <NeonRow categories={categories} on={now.id} onPick={(id) => id && setOn((kept = id))} />
      <div className={css.books}>
        {books.map((s, i) => (
          <Link key={`${now.id}-${s.slug}`} href={`/histoires/${s.slug}`} className={css.book} style={{ "--i": i } as React.CSSProperties} onClick={(e) => fly(e, `/histoires/${s.slug}`, router)}>
            <span data-book className="block overflow-hidden rounded-[inherit]">
              <BookCover slug={s.slug} lang={lang} title={s.title} name={(s.gender && name) || s.sample} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} alt={t("card.cover_alt", { title: s.title })} sizes={CARD_SIZES} bare />
            </span>
          </Link>
        ))}
      </div>
      <Link href={`/histoires?theme=${now.id}`} className={css.go}>{t("hm.more")} <ArrowRight className="size-5 rtl:rotate-180" /></Link>
    </section>
  );
}
