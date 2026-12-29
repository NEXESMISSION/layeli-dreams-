import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { i18nFor, type LangProps } from "@/i18n/server";
import { CustomRequestForm } from "@/components/shop/CustomRequestForm";
import { ProductLayout } from "@/components/shop/ProductLayout";
import { pageMeta, jsonLd } from "@/lib/seo";
import { CUSTOM_PICTURE, PRODUCT_SIZES } from "@/lib/images";
import { Pic } from "@/components/Pic";
import { shareImage } from "@/lib/share";
import { SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.custom_title"), description: t("seo.custom_desc"), path: "/sur-mesure", lang, image: shareImage("sur-mesure", lang) });
}

/** Histoire sur mesure, au même prix que les autres. Elle la raconte ici en quelques mots, ou sur WhatsApp : on écrit et on dessine le reste. */
export default async function CustomStoryPage({ params }: LangProps) {
  const [story, { t, lang }] = await Promise.all([db.story.findFirst({ where: { custom: true, active: true } }), i18nFor(params)]);
  if (!story) redirect("/histoires");

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: t("custom.title"),
    description: t("seo.custom_desc"),
    url: absUrl(withLang("/sur-mesure", lang)),
    image: [absUrl(CUSTOM_PICTURE), absUrl(shareImage("sur-mesure", lang))],
    provider: { "@id": `${SITE_URL}/#store` },
    areaServed: { "@type": "Country", name: "Tunisia" },
    offers: { "@type": "Offer", price: dtValue(story.price), priceCurrency: "TND" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd)} />
      <ProductLayout
        picture={
          <Pic url={CUSTOM_PICTURE} sizes={PRODUCT_SIZES} alt={t("cu.alt")} width={1440} height={1440} priority className="aspect-square w-full rounded-2xl object-cover shadow-lift md:rounded-[22px]" />
        }
        title={t("cu.title")}
        text={t("cu.text")}
        price={formatPrice(story.price, lang)}
      >
        <CustomRequestForm story={{ slug: story.slug, title: story.title, price: story.price }} />
      </ProductLayout>
    </>
  );
}
