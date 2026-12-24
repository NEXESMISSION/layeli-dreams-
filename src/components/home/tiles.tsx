"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useShop } from "@/components/shop/ShopProvider";
import { cn } from "@/lib/format";
import { CUSTOM_PICTURE, PRODUCT_SIZES, PUZZLE_PICTURE } from "@/lib/images";
import { Pic } from "@/components/Pic";
import css from "./products.module.css";

/** Un produit : sa photo en grand, son nom et son prix, ce que c'est en une phrase, et le bouton. Toute la carte se touche. */
function Product({ href, img, y, alt, title, price, text, cta, court }: { href: string; img: string; /** le haut de la photo quand la carte est large, en % */ y: string; alt: string; title: string; price: string; text: string; cta: string; /** le mot du bouton quand la carte est petite */ court: string }) {
  return (
    <Link href={href} className={css.card}>
      <div className={css.photo} style={{ ["--y" as string]: y }}>
        <Pic loading="lazy" url={img} sizes={PRODUCT_SIZES} alt={alt} width={1440} height={1440} />
      </div>
      <div className={css.words}>
        <div className={css.line}>
          <h2 className={css.name}>{title}</h2>
          <p className={css.price}>{price}</p>
        </div>
        <p className={css.say}>{text}</p>
        <span className={cn("btn-primary", css.cta)}>
          <span className={css.long}>{cta}</span>
          <span className={css.court}>{court}</span>
          <ArrowRight className="size-5 rtl:rotate-180" />
        </span>
      </div>
    </Link>
  );
}

/**
 * Le puzzle photo et l'histoire sur mesure : les mêmes deux cartes sur l'accueil et sous les histoires.
 * Prix du puzzle à 0 dans l'admin = pas de puzzle ; `custom` : le prix du sur mesure, null s'il n'est pas en ligne.
 */
export function Products({ custom, deux = false }: { custom: number | null; /** deux par ligne même au téléphone, comme les histoires juste au-dessus */ deux?: boolean }) {
  const { t, lang, price, settings } = useShop();
  const puzzle = settings.puzzlePrice > 0;
  if (!puzzle && custom === null) return null;
  return (
    <div className={cn(css.pair, !puzzle || custom === null ? css.alone : deux && css.deux)}>
      {puzzle && <Product href="/puzzle" img={PUZZLE_PICTURE(lang)} y="4%" alt={t("pz.shot_1")} title={t("pz.nav")} price={price(settings.puzzlePrice)} text={t("pz.card_say")} cta={t("pz.choose")} court={t("card.choose")} />}
      {custom !== null && <Product href="/sur-mesure" img={CUSTOM_PICTURE} y="72%" alt={t("cu.alt")} title={t("cu.card")} price={t("cu.from", { price: price(custom) })} text={t("cu.say")} cta={t("cu.cta")} court={t("card.choose")} />}
    </div>
  );
}
