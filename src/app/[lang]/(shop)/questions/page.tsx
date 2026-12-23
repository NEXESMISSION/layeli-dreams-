import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { i18nFor, type LangProps } from "@/i18n/server";
import { getFaq } from "@/lib/faq";
import { jsonLd, pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.faq_title"), description: t("seo.faq_desc"), path: "/questions", lang });
}

/** Les réponses, toutes au même endroit : pour les parents, et pour Google, ChatGPT, Claude, Perplexity… qui les citent */
export default async function QuestionsPage({ params }: LangProps) {
  const { t, lang } = await i18nFor(params);
  const faq = await getFaq(lang);
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="container-x max-w-2xl pt-5 md:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd)} />
      <h1 className="text-center text-3xl font-semibold sm:text-4xl">{t("faq.title")}</h1>
      <div className="mt-6 space-y-2.5">
        {faq.map(({ n, q, a }, i) => (
          <details key={n} open={i === 0} className="group card px-5 py-1 open:pb-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 [&::-webkit-details-marker]:hidden">
              <h2 className="font-sans text-[16.5px] leading-snug font-extrabold tracking-normal">{q}</h2>
              <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
            </summary>
            <p className="text-[16px] leading-relaxed text-ink/75">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
