import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Banknote, Clock, MapPin, Truck } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { TrackForm } from "@/components/shop/TrackForm";
import { GOVERNORATES } from "@/lib/constants";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return pageMeta({ title: t("dl.title"), description: t("dl.subtitle"), path: "/livraison", lang });
}

export default async function DeliveryPage() {
  const [s, { t, lang }] = await Promise.all([getSettings(), getI18n()]);
  const info = [
    { icon: Clock, title: t("dl.delay"), text: lang === "ar" ? s.deliveryDelayAr || s.deliveryDelay : s.deliveryDelay },
    {
      icon: Truck,
      title: t("dl.fee"),
      text:
        s.deliveryFee === 0
          ? t("dl.free")
          : `${formatPrice(s.deliveryFee, lang)}${s.freeDeliveryFrom > 0 ? ` · ${t("dl.free_from", { price: formatPrice(s.freeDeliveryFrom, lang) })}` : ""}`,
    },
    { icon: Banknote, title: t("dl.pay"), text: t("dl.pay_text") },
    { icon: MapPin, title: t("dl.partner"), text: s.courierName ? t("dl.partner_text", { name: s.courierName }) : t("home.everywhere") },
  ];

  return (
    <div className="container-x pt-6">
      <h1 className="text-3xl font-semibold sm:text-4xl">{t("dl.title")}</h1>
      <p className="mt-2 max-w-xl text-muted">{t("dl.subtitle")}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <TrackForm />
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            {info.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl bg-white p-4 ring-1 ring-ink/5">
                <Icon className="size-5 text-coral-500" />
                <p className="mt-2 text-sm font-extrabold">{title}</p>
                <p className="mt-0.5 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <p className="font-extrabold">{t("dl.zones")}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {GOVERNORATES.map((g) => (
                <li key={g} className="rounded-full bg-sand px-3 py-1 text-[13px] font-semibold text-ink/75">{g}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
