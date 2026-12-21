import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getI18n } from "@/i18n/server";
import { StoryCard } from "@/components/shop/StoryCard";
import { ArrowRight } from "lucide-react";
import { BrandIcon, Lili, LiliSays } from "@/components/icons";
import { cn } from "@/lib/format";
import { pageMeta, jsonLd } from "@/lib/seo";
import { absUrl, withLang } from "@/lib/site";
import { hasCouplesStories, storyGender } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ pour?: string }> }): Promise<Metadata> {
  const [{ pour }, { t, lang }] = await Promise.all([searchParams, getI18n()]);
  if (pour === "garcons" || pour === "filles" || pour === "enfants")
    return pageMeta({ title: t("seo.kids_title"), description: t("seo.kids_desc"), path: `/histoires?pour=${pour}`, lang });
  if (pour === "couples")
    return pageMeta({ title: t("seo.couples_title"), description: t("seo.couples_desc"), path: "/histoires?pour=couples", lang });
  return pageMeta({ title: t("cat.all_title"), description: t("seo.all_desc"), path: "/histoires", lang });
}

const TABS = [
  { key: "tout", label: "cat.tab_all", icon: null },
  { key: "garcons", label: "cat.tab_boys", icon: "boy" },
  { key: "filles", label: "cat.tab_girls", icon: "girl" },
  { key: "couples", label: "nav.couples", icon: "couple" },
] as const;

export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ pour?: string }> }) {
  const { pour } = await searchParams;
  const [{ t, lang }, couples] = await Promise.all([getI18n(), hasCouplesStories()]);
  // pas d'histoire pour couples en ligne : pas d'onglet « Couples »
  const tabs = TABS.filter((x) => couples || x.key !== "couples");
  // ancien lien « ?pour=enfants » → toutes les histoires
  const tab = tabs.find((x) => x.key === pour) ?? tabs[0];
  const all = await db.story.findMany({
    where: { active: true, custom: false, ...(tab.key === "couples" ? { audience: "couples" } : {}) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
  const stories =
    tab.key === "garcons" ? all.filter((s) => s.audience === "kids" && storyGender(s.slug) === "boy")
    : tab.key === "filles" ? all.filter((s) => s.audience === "kids" && storyGender(s.slug) === "girl")
    : all;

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
      <h1 className="text-3xl font-semibold sm:text-4xl">{tab.key === "couples" ? t("home.couples_title") : t("cat.all_title")}</h1>
      <p className="mt-2 max-w-xl text-muted">{tab.key === "couples" ? t("cat.couples_text") : t("cat.simple")}</p>

      <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist">
        {tabs.map((x) => (
          <Link
            key={x.key}
            href={x.key === "tout" ? "/histoires" : `/histoires?pour=${x.key}`}
            role="tab"
            aria-selected={x.key === tab.key}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full py-2 text-sm font-extrabold transition",
              x.icon ? "ps-1.5 pe-5" : "px-5",
              x.key === tab.key ? "bg-night-800 text-white" : "bg-white text-ink/70 ring-1 ring-ink/10",
            )}
          >
            {x.icon && <BrandIcon name={x.icon} className="size-7" />}
            {t(x.label)}
          </Link>
        ))}
      </div>

      {stories.length === 0 ? (
        <div className="card mt-8 flex flex-col items-center p-8 text-center text-muted">
          <Lili pose="sleep" className="size-28" />
          <p className="mt-2">{t("cat.empty")}</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
          {stories.map((s, i) => (
            <StoryCard key={s.id} story={s} priority={i < 4} />
          ))}
        </div>
      )}

      {/* Une autre idée ? → histoire sur mesure (Lili le dit simplement) */}
      <Link href="/sur-mesure" className="mx-auto mt-12 block max-w-md">
        <LiliSays pose="draw" title={t("cat.custom_q")}>
          <span className="inline-flex items-center gap-1 font-extrabold text-coral-600">
            {t("cat.custom_a")} <ArrowRight className="size-4 rtl:rotate-180" />
          </span>
        </LiliSays>
      </Link>
    </div>
  );
}
