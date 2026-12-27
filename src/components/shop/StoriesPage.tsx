import { Products } from "@/components/home/tiles";
import type { Lang } from "@/i18n/dict";
import { getI18n, localizeStory } from "@/i18n/server";
import { listsOf, storyGender, type ListKey } from "@/lib/catalog";
import { db } from "@/lib/db";
import { jsonLd } from "@/lib/seo";
import { absUrl, withLang } from "@/lib/site";
import { PackBand } from "./PackBand";
import { StoryBrowser } from "./StoryBrowser";

/** Toutes les histoires. On choisit par catégorie, pour un garçon ou une fille ; le puzzle et le sur mesure sont juste dessous. */
export async function StoriesPage({ lang, pour = null }: { lang: Lang; pour?: ListKey | null }) {
  const active = await db.story.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  const stories = active.filter((s) => !s.custom);
  const custom = active.find((s) => s.custom);

  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: stories.filter((s) => !pour || listsOf(s).includes(pour)).map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absUrl(withLang(`/histoires/${s.slug}`, lang)),
      name: lang === "ar" ? s.titleAr || s.title : s.title,
    })),
  };

  const { t } = await getI18n();
  const items = stories.map((s) => {
    const couples = s.audience === "couples", gender = couples ? null : storyGender(s.slug);
    return {
      slug: s.slug,
      lists: listsOf(s),
      title: localizeStory(s, lang).title,
      line: localizeStory(s, lang).tagline,
      // l'exemple sur la couverture : le livre porte toujours le prénom de l'enfant
      sample: couples ? `${t("reader.default_p1")} & ${t("reader.default_p2")}` : t(gender === "girl" ? "reader.default_girl" : "reader.default_boy"),
      forLabel: t(couples ? "cu.for" : "book.cover_for"),
      gender,
      coverUrl: s.coverUrl,
      price: s.price,
    };
  });

  return (
    <div className="mx-auto max-w-[1500px] px-3 pt-1 min-[640px]:px-4 min-[900px]:px-8">
      {/* la même page que l'accueil : sa couleur, sa largeur */}
      <style>{":root{--page:#f3eefb;--wide:89.75rem;--side:2rem}"}</style>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(listLd)} />
      <StoryBrowser pour={pour} items={items} custom={Boolean(custom)} more={<div className="grid gap-2.5 min-[640px]:gap-3.5"><PackBand stories={items} /><Products custom={custom?.price ?? null} deux /></div>} />
    </div>
  );
}
