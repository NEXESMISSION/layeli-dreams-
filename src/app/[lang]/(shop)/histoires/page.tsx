import type { Metadata } from "next";
import { StoriesPage } from "@/components/shop/StoriesPage";
import { i18nFor, type LangProps } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("cat.all_title"), description: t("seo.all_desc"), path: "/histoires", lang });
}

export default async function Page({ params }: LangProps) {
  const { lang } = await i18nFor(params);
  return <StoriesPage lang={lang} />;
}
