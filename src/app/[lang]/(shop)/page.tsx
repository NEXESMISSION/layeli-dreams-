import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Home } from "@/components/home/Home";
import { homeData } from "@/components/home/data";
import { i18nFor, type LangProps } from "@/i18n/server";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.home_title"), description: t("seo.home_desc"), path: "/", lang, absoluteTitle: true });
}

export default async function HomePage({ params }: LangProps) {
  await i18nFor(params);
  const data = await homeData();
  // plus aucune histoire en ligne : la liste (puzzle, sur mesure) au lieu d'une page en panne
  if (!data.stories.length) redirect("/histoires");
  return (
    <>
      {/* l'accueil est couleur lavande (les tuiles blanches ressortent) et plus large : la barre du haut et le bas de page suivent */}
      <style>{":root{--page:#f3eefb;--wide:89.75rem;--side:2rem}"}</style>
      <Home {...data} />
    </>
  );
}
