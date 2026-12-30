import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Pic } from "@/components/Pic";
import { Ask } from "@/components/shop/Ask";
import { ProductLayout } from "@/components/shop/ProductLayout";
import { TrackOnView } from "@/components/shop/Tracking";
import { i18nFor, type LangProps } from "@/i18n/server";
import { STICKER_PACKS } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import { PRODUCT_SIZES, STICKERS_PICTURE } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { jsonLd, pageMeta } from "@/lib/seo";
import { SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.stickers_title"), description: t("seo.stickers_desc"), path: "/stickers", lang, image: "/stickers/partage.jpg" });
}

/** Pack de stickers : les trois exemples, le prix, WhatsApp. Prix dans Admin → Paramètres (0 = page cachée). */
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
      <ProductLayout
        picture={<Pic url={STICKERS_PICTURE()} sizes={PRODUCT_SIZES} alt={t("st.shot_love")} width={1254} height={1254} priority className="aspect-square w-full rounded-2xl object-cover shadow-lift md:rounded-[22px]" />}
        title={t("st.title")}
        text={t("st.say")}
        price={formatPrice(settings.stickersPrice, lang)}
        note={t("st.specs")}
      >
        <ul className="mb-4 grid grid-cols-3 gap-2.5">
          {STICKER_PACKS.map((p) => (
            <li key={p} className="overflow-hidden rounded-2xl bg-white text-center shadow-soft">
              <Pic url={STICKERS_PICTURE(p)} sizes="200px" alt={t(`st.shot_${p}`)} width={400} height={400} loading="lazy" className="aspect-square w-full object-cover" />
              <span className="block px-1 py-2 text-[15px] leading-tight font-extrabold">{t(`st.${p}`)}</span>
            </li>
          ))}
        </ul>
        <Ask title={t("st.nav")} path="/stickers" />
      </ProductLayout>
    </>
  );
}
