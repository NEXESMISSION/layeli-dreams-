import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PackBand } from "@/components/shop/PackBand";
import { i18nFor, type LangProps } from "@/i18n/server";
import { hasPack } from "@/lib/pack";
import { getPackStories } from "@/lib/pack-stories";
import { getSettings } from "@/lib/settings";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("seo.pack_title"), description: t("seo.pack_desc"), path: "/pack", lang });
}

/** Plusieurs histoires d'un coup, moins cher. Remises dans Admin → Paramètres (toutes à 0 = page cachée). */
export default async function PackPage({ params }: LangProps) {
  const { lang } = await i18nFor(params);
  const [settings, stories] = await Promise.all([getSettings(), getPackStories()]);
  if (!hasPack(settings) || stories.length < 2) redirect("/histoires");
  return (
    <div className="container-wide pt-4 md:pt-8">
      <PackBand page stories={stories.map((s) => ({ slug: s.slug, title: s.titles[lang], coverUrl: s.coverUrl, gender: s.gender, price: s.price }))} />
    </div>
  );
}
