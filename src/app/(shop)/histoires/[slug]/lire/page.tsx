import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getI18n, localizeStory } from "@/i18n/server";
import { getBook } from "@/content/books";
import { ColoringBookReader } from "@/components/shop/ColoringBookReader";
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

/** Feuilleter le vrai livre de coloriage (seulement pour les histoires qui l'ont déjà) */
export default async function ReadBookPage({ params }: Props) {
  const { slug } = await params;
  const [story, { lang }] = await Promise.all([db.story.findUnique({ where: { slug } }), getI18n()]);
  if (!story || !story.active) notFound();
  const book = getBook(slug);
  if (!book || story.custom) redirect(`/histoires/${slug}`);

  return (
    <ColoringBookReader
      book={book}
      story={{ slug: story.slug, title: localizeStory(story, lang).title, coverUrl: story.coverUrl, price: story.price }}
    />
  );
}
