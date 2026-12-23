import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cache } from "react";
import { StoriesPage } from "@/components/shop/StoriesPage";
import { i18nFor, type LangProps } from "@/i18n/server";
import { openLists, storiesAtBuild, type ListKey } from "@/lib/catalog";
import { db } from "@/lib/db";
import { pageMeta } from "@/lib/seo";
import { withLang } from "@/lib/site";

type Props = LangProps<{ pour: string }>;
const SEO: Record<ListKey, string> = { garcons: "boys", filles: "girls", couples: "couples" };

const lists = cache(async () => openLists(await db.story.findMany({ where: { active: true, custom: false }, select: { slug: true, audience: true } })));

export async function generateStaticParams() {
  return (await storiesAtBuild()) ? (await lists()).map((pour) => ({ pour })) : [];
}

/** Une liste vide n'a pas de page : son adresse (vieux lien, ancien résultat de Google) mène à toutes les histoires */
async function open(params: Props["params"]) {
  const { pour } = await params;
  const { t, lang } = await i18nFor(params);
  const list = (await lists()).find((k) => k === pour);
  if (!list) redirect(withLang("/histoires", lang));
  return { list, t, lang };
}

/** /histoires?pour=filles : la même page que /histoires, déjà filtrée, avec son propre titre pour Google (adresse interne : voir src/proxy.ts) */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { list, t, lang } = await open(params);
  return pageMeta({ title: t(`seo.${SEO[list]}_title`), description: t(`seo.${SEO[list]}_desc`), path: `/histoires?pour=${list}`, lang });
}

export default async function Page({ params }: Props) {
  const { list, lang } = await open(params);
  return <StoriesPage lang={lang} pour={list} />;
}
