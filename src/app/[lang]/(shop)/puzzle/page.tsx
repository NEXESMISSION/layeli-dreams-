import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pic } from "@/components/Pic";
import { Ask } from "@/components/shop/Ask";
import { ProductLayout } from "@/components/shop/ProductLayout";
import { TrackOnView } from "@/components/shop/Tracking";
import { i18nFor, type LangProps } from "@/i18n/server";
import { formatPrice } from "@/lib/format";
import { PRODUCT_SIZES, PUZZLE_PICTURE } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { jsonLd, pageMeta } from "@/lib/seo";
import { SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.puzzle_title"), description: t("seo.puzzle_desc"), path: "/puzzle", lang, image: `/puzzle/partage-${lang}.jpg` });
}

/** Puzzle photo : l'image, le prix, WhatsApp. Prix dans Admin → Paramètres (0 = page cachée). */
export default async function PuzzlePage({ params }: LangProps) {
  const [{ t, lang }, settings] = await Promise.all([i18nFor(params), getSettings()]);
  if (settings.puzzlePrice <= 0) redirect("/histoires");

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: t("seo.puzzle_title"),
    description: t("seo.puzzle_desc"),
    image: [`/puzzle/photo-${lang}.webp`, `/puzzle/boite-${lang}.webp`, "/puzzle/piece.webp"].map(absUrl),
    sku: "puzzle-photo",
    brand: { "@type": "Brand", name: "Layeli Dreams" },
    offers: {
      "@type": "Offer",
      url: absUrl(withLang("/puzzle", lang)),
      price: dtValue(settings.puzzlePrice),
      priceCurrency: "TND",
      availability: "https://schema.org/InStock",
      seller: { "@id": `${SITE_URL}/#store` },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <TrackOnView event={{ type: "view_item", item: { id: "puzzle-photo", name: "Puzzle photo", price: settings.puzzlePrice } }} />
      <ProductLayout
        picture={<Pic url={PUZZLE_PICTURE(lang)} sizes={PRODUCT_SIZES} alt={t("pz.shot_1")} width={1440} height={1440} priority className="aspect-square w-full rounded-2xl object-cover shadow-lift md:rounded-[22px]" />}
        title={t("pz.title")}
        text={t("pz.say")}
        price={formatPrice(settings.puzzlePrice, lang)}
        note={t("pz.specs")}
      >
        <Ask title={t("pz.nav")} path="/puzzle" />
      </ProductLayout>
    </>
  );
}
