import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getI18n } from "@/i18n/server";
import { StoryCard } from "@/components/shop/StoryCard";
import { CustomStoryBanner } from "@/components/shop/CustomStoryBanner";
import { cn } from "@/lib/format";
import { pageMeta, jsonLd } from "@/lib/seo";
import { absUrl, withLang } from "@/lib/site";
import { hasCouplesStories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ pour?: string }> }): Promise<Metadata> {
  const [{ pour }, { t, lang }] = await Promise.all([searchParams, getI18n()]);
  if (pour === "enfants")
    return pageMeta({ title: t("seo.kids_title"), description: t("seo.kids_desc"), path: "/histoires?pour=enfants", lang });
  if (pour === "couples")
    return pageMeta({ title: t("seo.couples_title"), description: t("seo.couples_desc"), path: "/histoires?pour=couples", lang });
  return pageMeta({ title: t("cat.all_title"), description: t("seo.all_desc"), path: "/histoires", lang });
}

const TABS = [
  { key: "tout", label: "cat.tab_all", audience: undefined },
  { key: "enfants", label: "nav.kids", audience: "kids" },
  { key: "couples", label: "nav.couples", audience: "couples" },
] as const;

export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ pour?: string }> }) {
  const { pour } = await searchParams;
  const [{ t, lang }, couples] = await Promise.all([getI18n(), hasCouplesStories()]);
  // pas d'histoire pour couples en ligne : pas d'onglet « Couples »
  const tabs = TABS.filter((x) => couples || x.key !== "couples");
  const tab = tabs.find((x) => x.key === pour) ?? tabs[0];
  const stories = await db.story.findMany({
    where: { active: true, custom: false, ...(tab.audience ? { audience: tab.audience } : {}) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: stories.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absUrl(withLang(`/histoires/${s.slug}`, lang)),
      name: lang === "ar" ? s.titleAr || s.title : s.title,
    })),
  };

  return (
    <div className="container-x pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(listLd)} />
      <h1 className="text-3xl font-semibold sm:text-4xl">
        {tab.key === "enfants" ? t("home.kids_title") : tab.key === "couples" ? t("home.couples_title") : t("cat.all_title")}
      </h1>
      <p className="mt-2 max-w-xl text-muted">{tab.key === "couples" ? t("cat.couples_text") : t("cat.kids_text")}</p>

      <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist">
        {tabs.map((x) => (
          <Link
            key={x.key}
            href={x.key === "tout" ? "/histoires" : `/histoires?pour=${x.key}`}
            role="tab"
            aria-selected={x.key === tab.key}
            className={cn(
              "shrink-0 rounded-full px-5 py-2.5 text-sm font-extrabold transition",
              x.key === tab.key ? "bg-night-800 text-white" : "bg-white text-ink/70 ring-1 ring-ink/10",
            )}
          >
            {t(x.label)}
          </Link>
        ))}
      </div>

      {stories.length === 0 ? (
        <p className="card mt-8 p-8 text-center text-muted">{t("cat.empty")}</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
          {stories.map((s, i) => (
            <StoryCard key={s.id} story={s} priority={i < 4} />
          ))}
        </div>
      )}

      {/* Pas trouvé son bonheur ? → histoire sur mesure */}
      <CustomStoryBanner className="mt-10" />
    </div>
  );
}
