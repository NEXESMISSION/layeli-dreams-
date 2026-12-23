import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { BrandIcon } from "@/components/icons";
import { getSettings } from "@/lib/settings";
import { i18nFor, type LangProps } from "@/i18n/server";
import { TrackForm } from "@/components/shop/TrackForm";
import { arTypo, formatPrice, frTypo } from "@/lib/format";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("dl.title"), description: t("seo.delivery_desc"), path: "/livraison", lang });
}

/** Livraison. Un seul but : savoir où est sa commande (le prix et le délai se lisent en deux lignes). */
export default async function DeliveryPage({ params }: LangProps) {
  const [s, { t, lang }] = await Promise.all([getSettings(), i18nFor(params)]);
  const fee =
    s.deliveryFee === 0
      ? t("dl.free")
      : [t("dl.fee_line", { price: formatPrice(s.deliveryFee, lang) }), s.freeDeliveryFrom > 0 && t("dl.free_line", { price: formatPrice(s.freeDeliveryFrom, lang) })].filter(Boolean).join(lang === "ar" ? "، و" : ", ");
  const delay = lang === "ar" ? arTypo(s.deliveryDelayAr || s.deliveryDelay) : frTypo(s.deliveryDelay);

  return (
    <div className="container-x max-w-xl pt-5 md:pt-10">
      <h1 className="text-center text-3xl font-semibold sm:text-4xl">{t("dl.title")}</h1>
      <ul className="mx-auto mt-4 w-fit max-w-[14.5rem] space-y-2 sm:max-w-none text-[15px] leading-snug font-bold text-ink/75 sm:text-[17px]">
        <li className="flex items-center gap-2.5"><BrandIcon name="van" className="size-9" /> <span className="text-balance">{fee}</span></li>
        {delay && <li className="flex items-center gap-2.5"><BrandIcon name="clock" className="size-9" /> <span className="text-balance">{delay}</span></li>}
      </ul>
      <div className="mt-6"><TrackForm /></div>
    </div>
  );
}
