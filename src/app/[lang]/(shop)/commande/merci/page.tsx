import type { Metadata } from "next";
import { Thanks } from "@/components/shop/Thanks";
import { i18nFor, type LangProps } from "@/i18n/server";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t } = await i18nFor(params);
  return { title: t("th.title"), robots: { index: false } };
}

export default function ThanksPage() {
  return <Thanks />;
}
