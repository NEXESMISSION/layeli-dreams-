import { Products } from "@/components/home/tiles";
import type { Lang } from "@/i18n/dict";
import { listsOf, type ListKey } from "@/lib/catalog";
import { db } from "@/lib/db";
import { jsonLd } from "@/lib/seo";
import { absUrl, withLang } from "@/lib/site";
import { StoryBrowser } from "./StoryBrowser";
import { StoryCard } from "./StoryCard";

/** Toutes les histoires. On choisit (on filtre, s'il y en a pour garçons et pour filles) ; le puzzle et le sur mesure sont juste dessous. */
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
  // la largeur des couvertures (voir stories.module.css)
  const sizes = stories.length > 2 ? "(min-width: 1152px) 362px, (min-width: 700px) 31vw, 47vw" : "(min-width: 1152px) 553px, (min-width: 700px) 48vw, 94vw";

  return (
    <div className="container-wide pt-3 lg:pt-4">
      {/* deux grandes couvertures et leurs boutons tiennent dans l'écran de l'ordinateur : la page (et la barre du haut) se resserre s'il est bas */}
      {stories.length < 3 && <style>{"@media(min-width:1024px){:root{--wide:clamp(58rem,(100svh - 17rem)*2 + 14px,70rem)}}"}</style>}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(listLd)} />
      <StoryBrowser
        pour={pour}
        items={stories.map((s, i) => ({ slug: s.slug, lists: listsOf(s), card: <StoryCard story={s} sizes={sizes} priority={i < 2} /> }))}
        more={<Products custom={custom?.price ?? null} />}
      />
    </div>
  );
}
