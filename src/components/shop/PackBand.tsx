"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_SIZES } from "@/lib/images";
import { hasPack } from "@/lib/pack";
import { useChildName } from "@/lib/child-name";
import { BookCover } from "./BookCover";
import { Tiers } from "./PackParts";
import { useShop } from "./ShopProvider";
import css from "./pack.module.css";

type Cover = { slug: string; title: string; coverUrl: string; gender: "boy" | "girl" | null; price: number };

/** « Plus d'histoires, moins cher » : trois couvertures, les remises, un bouton (accueil et page des histoires) */
export function PackBand({ stories }: { stories: Cover[] }) {
  const { t, lang, settings } = useShop();
  const name = useChildName().trim();
  // le même enfant sur les trois
  const three = stories.filter((s) => s.gender === "boy").slice(1, 4);
  if (!hasPack(settings) || three.length < 3) return null;
  return (
    <Link href="/pack" className={css.band}>
      <div className={css.fan} aria-hidden>
        {three.map((s) => (
          <span key={s.slug}>
            <BookCover slug={s.slug} lang={lang} title={s.title} name={name || t("reader.default_boy")} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} sizes={CARD_SIZES} bare />
          </span>
        ))}
      </div>
      <div className={css.words}>
        <div className={css.title}><h2>{t("pk.title")}</h2></div>
        <Tiers low={Math.min(...stories.map((s) => s.price))} />
        <span className="btn-primary min-h-14 w-full px-8 text-[17px] min-[800px]:w-auto">{t("pk.cta")} <ArrowRight className="size-5 rtl:rotate-180" /></span>
      </div>
    </Link>
  );
}
