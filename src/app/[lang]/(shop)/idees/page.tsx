import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IDEES } from "@/content/idees";
import { i18nFor, type LangProps } from "@/i18n/server";
import { jsonLd, pageMeta } from "@/lib/seo";
import { absUrl, withLang } from "@/lib/site";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.ideas_title"), description: t("seo.ideas_desc"), path: "/idees", lang });
}

/** Toutes les idées cadeaux, une ligne chacune */
export default async function IdeasPage({ params }: LangProps) {
  const { t, lang } = await i18nFor(params);
  const ld = { "@context": "https://schema.org", "@type": "ItemList", itemListElement: IDEES.map((i, n) => ({ "@type": "ListItem", position: n + 1, url: absUrl(withLang(`/idees/${i.slug}`, lang)), name: i[lang].titre })) };
  return (
    <div className="container-x max-w-3xl pt-5 md:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <h1 className="text-center text-3xl font-semibold sm:text-4xl">{t("id.title")}</h1>
      <ul className="mt-6 space-y-2.5">
        {IDEES.map((i) => (
          <li key={i.slug}>
            <Link href={`/idees/${i.slug}`} className="card flex items-center gap-4 px-5 py-4">
              <span className="min-w-0 flex-1 text-[17px] leading-snug font-extrabold">{i[lang].titre}</span>
              <ArrowRight className="size-5 shrink-0 text-coral-600 rtl:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
