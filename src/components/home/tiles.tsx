"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useShop } from "@/components/shop/ShopProvider";
import { cn } from "@/lib/format";
import { CUSTOM_PICTURE, PUZZLE_PICTURE, imgSet } from "@/lib/images";
import css from "./products.module.css";

/** Un produit : sa photo en grand, son nom et son prix, ce que c'est en une phrase, et le bouton. Toute la carte se touche. */
function Product({ href, img, y, alt, title, price, text, cta }: { href: string; img: string; /** le haut de la photo quand la carte est large, en % */ y: string; alt: string; title: string; price: string; text: string; cta: string }) {
  return (
    <Link href={href} className={css.card}>
      <div className={css.photo} style={{ ["--y" as string]: y }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" {...imgSet(img, "(min-width: 1500px) 711px, (min-width: 700px) 48vw, 90vw")} alt={alt} width={1440} height={1440} />
      </div>
      <div className={css.words}>
        <div className={css.line}>
          <h2 className={css.name}>{title}</h2>
          <p className={css.price}>{price}</p>
        </div>
        <p className={css.say}>{text}</p>
        <span className={cn("btn-primary", css.cta)}>
          {cta} <ArrowRight className="size-5 rtl:rotate-180" />
        </span>
      </div>
    </Link>
  );
}

/**
 * Le puzzle photo et l'histoire sur mesure : les mêmes deux cartes sur l'accueil et sous les histoires.
 * Prix du puzzle à 0 dans l'admin = pas de puzzle ; `custom` : le prix du sur mesure, null s'il n'est pas en ligne.
 */
export function Products({ custom }: { custom: number | null }) {
  const { t, lang, price, settings } = useShop();
  const puzzle = settings.puzzlePrice > 0;
  if (!puzzle && custom === null) return null;
  return (
    <div className={cn(css.pair, (!puzzle || custom === null) && css.alone)}>
      {puzzle && <Product href="/puzzle" img={PUZZLE_PICTURE.src(lang)} y="4%" alt={t("pz.shot_1")} title={t("pz.nav")} price={price(settings.puzzlePrice)} text={t("pz.card_say")} cta={t("pz.choose")} />}
      {custom !== null && <Product href="/sur-mesure" img={CUSTOM_PICTURE.src(lang)} y="72%" alt={t("cu.alt")} title={t("cu.card")} price={t("cu.from", { price: price(custom) })} text={t("cu.say")} cta={t("cu.cta")} />}
    </div>
  );
}
