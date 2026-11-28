import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getI18n, localizeStory } from "@/i18n/server";
import { getStoryContent } from "@/content/stories";
import { BookReader } from "@/components/shop/BookReader";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [story, { lang, t }] = await Promise.all([db.story.findUnique({ where: { slug } }), getI18n()]);
  if (!story) return {};
  const title = localizeStory(story, lang).title;
  return pageMeta({
    title: `${t("reader.read")} · ${title}`,
    description: t("seo.read_desc", { title }),
    path: `/histoires/${story.slug}/lire`,
    lang,
    image: `/og/${story.slug}`,
  });
}

/** Lecture de l'histoire complète, avec le prénom de l'enfant */
export default async function ReadStoryPage({ params }: Props) {
  const { slug } = await params;
  const story = await db.story.findUnique({ where: { slug } });
  if (!story || !story.active) notFound();
  const content = getStoryContent(slug);
  if (!content || story.custom) redirect(`/histoires/${slug}`);

  return (
    <BookReader
      story={{
        slug: story.slug,
        titles: { fr: story.title, ar: story.titleAr || story.title },
        coverUrl: story.coverUrl,
        audience: story.audience === "couples" ? "couples" : "kids",
      }}
      content={content}
    />
  );
}
