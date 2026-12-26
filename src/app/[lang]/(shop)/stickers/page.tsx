import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StickerMaker } from "@/components/shop/StickerMaker";
import { TrackOnView } from "@/components/shop/Tracking";
import { i18nFor, type LangProps } from "@/i18n/server";
import { STICKER_PACKS } from "@/lib/constants";
import { STICKERS_PICTURE } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { jsonLd, pageMeta } from "@/lib/seo";
import { SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.stickers_title"), description: t("seo.stickers_desc"), path: "/stickers", lang, image: "/stickers/partage.jpg" });
}

/** Pack de stickers : pour qui, ses photos, ses mots, on commande. Prix dans Admin → Paramètres (0 = page cachée). */
export default async function StickersPage({ params }: LangProps) {
  const [{ t, lang }, settings] = await Promise.all([i18nFor(params), getSettings()]);
  if (settings.stickersPrice <= 0) redirect("/histoires");

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: t("seo.stickers_title"),
    description: t("seo.stickers_desc"),
    image: STICKER_PACKS.map((p) => absUrl(STICKERS_PICTURE(p))),
    sku: "pack-stickers",
    brand: { "@type": "Brand", name: "Layeli Dreams" },
    offers: {
      "@type": "Offer",
      url: absUrl(withLang("/stickers", lang)),
      price: dtValue(settings.stickersPrice),
      priceCurrency: "TND",
      availability: "https://schema.org/InStock",
      seller: { "@id": `${SITE_URL}/#store` },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <TrackOnView event={{ type: "view_item", item: { id: "pack-stickers", name: "Pack de stickers", price: settings.stickersPrice } }} />
      <StickerMaker />
    </>
  );
}
