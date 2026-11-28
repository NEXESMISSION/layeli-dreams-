import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronDown, MessageCircleHeart, PenLine, Gift, WandSparkles } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { getI18n, localizeStory } from "@/i18n/server";
import { CustomRequestForm } from "@/components/shop/CustomRequestForm";
import { pageMeta, jsonLd } from "@/lib/seo";
import { SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return pageMeta({ title: t("seo.custom_title"), description: t("custom.text"), path: "/sur-mesure", lang, image: "/og/histoire-sur-mesure" });
}

/** Histoire sur mesure : on explique, le client dit pour qui, puis on continue sur WhatsApp ou au téléphone */
export default async function CustomStoryPage() {
  const [story, { t, lang }] = await Promise.all([db.story.findFirst({ where: { custom: true, active: true } }), getI18n()]);
  if (!story) redirect("/histoires");
  const { title, tagline } = localizeStory(story, lang);
  const price = formatPrice(story.price, lang);

  const steps = [
    { icon: Gift, t: t("sm.how1_t"), d: t("sm.how1_d") },
    { icon: MessageCircleHeart, t: t("sm.how2_t"), d: t("sm.how2_d") },
    { icon: PenLine, t: t("sm.how3_t"), d: t("sm.how3_d") },
  ];

  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: title,
    description: t("custom.text"),
    url: absUrl(withLang("/sur-mesure", lang)),
    image: absUrl(story.coverUrl),
    provider: { "@id": `${SITE_URL}/#store` },
    areaServed: { "@type": "Country", name: "Tunisia" },
    offers: { "@type": "Offer", price: dtValue(story.price), priceCurrency: "TND" },
  };

  return (
    <div className="container-x pt-6 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(serviceLd)} />
      <div className="grid gap-8 lg:grid-cols-[1fr_440px] lg:items-start lg:gap-12">
        <div>
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={story.coverUrl} alt="" className="w-24 shrink-0 rotate-3 rounded-2xl shadow-lift sm:w-32 rtl:-rotate-3" />
            <div>
              <span className="chip bg-night-800 text-white">
                <WandSparkles className="size-3.5" /> {t("custom.badge")}
              </span>
              <h1 className="mt-2 text-3xl leading-tight font-semibold sm:text-4xl">{title}</h1>
              <p className="mt-1 font-extrabold text-coral-600">{t("custom.from", { price })}</p>
            </div>
          </div>
          <p className="mt-5 text-[17px] text-muted">{tagline}</p>

          <h2 className="mt-8 text-2xl font-semibold">{t("sm.how_title")}</h2>
          <ol className="mt-4 space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="card flex gap-4 p-4">
                <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-night-50 text-night-600">
                  <s.icon className="size-5" />
                  <span className="absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-coral-500 text-[11px] font-extrabold text-white">{i + 1}</span>
                </span>
                <div>
                  <p className="font-extrabold">{s.t}</p>
                  <p className="mt-0.5 text-[15px] text-muted">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 hidden space-y-2.5 lg:block">
            <Faq q={t("sm.faq1_q")} a={t("sm.faq1_a", { price })} />
            <Faq q={t("sm.faq2_q")} a={t("sm.faq2_a")} />
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <CustomRequestForm />
          <div className="mt-6 space-y-2.5 lg:hidden">
            <Faq q={t("sm.faq1_q")} a={t("sm.faq1_a", { price })} />
            <Faq q={t("sm.faq2_q")} a={t("sm.faq2_a")} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="group card px-5 py-1 open:pb-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-extrabold [&::-webkit-details-marker]:hidden">
        {q}
        <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
      </summary>
      <p className="text-[15px] text-muted">{a}</p>
    </details>
  );
}
