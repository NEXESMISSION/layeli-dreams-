"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CARD_SIZES } from "@/lib/images";
import { hasPack } from "@/lib/pack";
import { useChildName } from "@/lib/child-name";
import { Ask } from "./Ask";
import { BookCover } from "./BookCover";
import { Tiers } from "./PackParts";
import { useShop } from "./ShopProvider";
import css from "./pack.module.css";

type Cover = { slug: string; title: string; coverUrl: string; gender: "boy" | "girl" | null; price: number };

/** « Plus d'histoires, moins cher » : trois couvertures, les remises, un bouton (accueil et page des histoires) */
export function PackBand({ stories, page = false }: { stories: Cover[]; /** la page /pack elle-même : le bouton est WhatsApp */ page?: boolean }) {
  const { t, lang, settings } = useShop();
  const name = useChildName().trim();
  // le même enfant sur les trois
  const three = stories.filter((s) => s.gender === "boy").slice(1, 4);
  if (!hasPack(settings) || three.length < 3) return null;
  const inner = (
    <>
      <div className={css.fan} aria-hidden>
        {three.map((s) => (
          <span key={s.slug}>
            <BookCover slug={s.slug} lang={lang} title={s.title} name={name || t("reader.default_boy")} forLabel={t("book.cover_for")} gender={s.gender} coverUrl={s.coverUrl} sizes={CARD_SIZES} bare />
          </span>
        ))}
      </div>
      <div className={css.words}>
        <div className={css.title}>{page ? <h1>{t("pk.title")}</h1> : <h2>{t("pk.title")}</h2>}</div>
        <Tiers low={Math.min(...stories.map((s) => s.price))} />
        {page ? (
          <div className="w-full">
            <Ask title={t("ask.pack")} path="/pack" className="[&_p]:text-white/85 [&_p_a]:text-white [&_p_a]:decoration-white/40" />
            <Link href="/histoires" className="btn-ghost mt-2 min-h-14 w-full text-[17px]">{t("ask.see")}</Link>
          </div>
        ) : (
        <span className="btn-primary min-h-14 w-full px-8 text-[17px] min-[800px]:w-auto">{t("pk.cta")} <ArrowRight className="size-5 rtl:rotate-180" /></span>
        )}
      </div>
    </>
  );
  return page ? <div className={css.band}>{inner}</div> : <Link href="/pack" className={css.band}>{inner}</Link>;
}
