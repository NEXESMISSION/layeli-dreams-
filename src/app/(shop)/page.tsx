import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta, jsonLd } from "@/lib/seo";
import { ArrowRight, ChevronDown } from "lucide-react";
import { db } from "@/lib/db";
import { getI18n } from "@/i18n/server";
import { StoryCard } from "@/components/shop/StoryCard";
import { Lili, LiliSays, Stars, type LiliPose } from "@/components/icons";

export const dynamic = "force-dynamic";

/* Accueil volontairement simple : 1. qui on est  2. la preuve (photo → héros)  3. les histoires  4. 3 étapes  5. 4 questions */
const STEPS: { n: number; pose: LiliPose }[] = [
  { n: 1, pose: "read" },
  { n: 2, pose: "camera" },
  { n: 3, pose: "gift" },
];
const FAQ = [7, 1, 2, 8];

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return pageMeta({ title: t("seo.home_title"), description: t("seo.home_desc"), path: "/", lang, absoluteTitle: true });
}

export default async function HomePage() {
  const { t } = await getI18n();
  // questions fréquentes lisibles par Google et les assistants IA (toutes, même celles qu'on n'affiche pas ici)
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [7, 8, 1, 2, 3, 4, 5, 6].map((n) => ({ "@type": "Question", name: t(`faq.${n}.q`), acceptedAnswer: { "@type": "Answer", text: t(`faq.${n}.a`) } })),
  };
  const stories = await db.story.findMany({ where: { active: true, custom: false }, orderBy: { sortOrder: "asc" }, take: 8 });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd)} />

      {/* 1. HÉROS */}
      <section className="relative overflow-hidden">
        <Stars className="pointer-events-none absolute end-4 top-6 w-28 text-gold/70" />
        <div className="container-x grid items-center gap-8 pt-6 pb-14 md:grid-cols-2 md:pt-14 md:pb-20">
          <div className="text-center md:text-start">
            <p className="inline-flex items-center gap-2 rounded-full bg-white py-1 ps-1 pe-4 text-sm font-extrabold text-night-700 shadow-soft">
              <Lili pose="hello" className="size-9" /> {t("home.lili_hi")}
            </p>
            <h1 className="mt-5 text-[2.4rem] leading-[1.08] font-semibold text-balance sm:text-5xl lg:text-6xl">{t("home.h_title")}</h1>
            <p className="mx-auto mt-4 max-w-md text-[18px] text-muted md:mx-0">{t("home.h_sub")}</p>
            <Link href="/histoires" className="btn-primary mt-7 px-8 text-[17px]">
              {t("home.h_cta")} <ArrowRight className="size-5 rtl:rotate-180" />
            </Link>
            <p className="mt-4 text-sm font-bold text-ink/55">{t("home.h_small")}</p>
          </div>

          {/* Les livres + Lili */}
          <div className="relative mx-auto h-[300px] w-full max-w-[360px] sm:h-[400px] sm:max-w-[440px]" dir="ltr">
            <div className="absolute inset-x-6 bottom-0 h-10 rounded-[50%] bg-night-900/10 blur-xl" />
            {stories[1] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={stories[1].coverUrl} alt="" className="absolute top-8 left-0 w-[44%] -rotate-12 rounded-2xl shadow-lift" />
            )}
            {stories[2] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={stories[2].coverUrl} alt="" className="absolute top-8 right-0 w-[44%] rotate-12 rounded-2xl shadow-lift" />
            )}
            {stories[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={stories[0].coverUrl} alt="" className="absolute top-0 left-1/2 w-[52%] -translate-x-1/2 rounded-2xl shadow-lift ring-4 ring-white" />
            )}
            <Lili pose="read" className="absolute -bottom-3 left-1/2 size-28 -translate-x-1/2 sm:size-32" />
          </div>
        </div>
      </section>

      {/* 2. LA PREUVE : la photo envoyée → le héros → sa page à colorier */}
      <section className="container-x" aria-labelledby="proof">
        <div className="rounded-[32px] bg-white px-5 py-8 shadow-soft ring-1 ring-ink/5 sm:px-10 sm:py-10">
          <h2 id="proof" className="text-center text-2xl font-semibold sm:text-3xl">{t("proof.title")}</h2>
          <ol className="mt-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-x-2 gap-y-8 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1.7fr)] sm:gap-x-4">
            <li className="text-center">
              <div className="relative mx-auto w-full max-w-[200px] -rotate-3 rounded-md bg-white p-2 pb-3 shadow-lift ring-1 ring-ink/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/demo/adam-photo.webp" alt={t("proof.step1")} width={520} height={669} loading="lazy" className="aspect-[4/5] w-full rounded-sm object-cover object-[50%_30%]" />
              </div>
              <p className="mt-3 text-sm font-extrabold">{t("proof.step1")}</p>
            </li>
            <li aria-hidden className="self-center pb-8 text-coral-400"><ArrowRight className="size-6 rtl:rotate-180 sm:size-7" /></li>
            <li className="text-center">
              <div className="mx-auto aspect-square w-full max-w-[200px] overflow-hidden rounded-full bg-white shadow-lift ring-[6px] ring-gold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/demo/adam-heros.webp" alt={t("proof.step2")} width={520} height={520} loading="lazy" className="size-full object-cover" />
              </div>
              <p className="mt-3 text-sm font-extrabold">{t("proof.step2")}</p>
            </li>
            <li aria-hidden className="hidden self-center pb-8 text-coral-400 sm:block"><ArrowRight className="size-7 rtl:rotate-180" /></li>
            <li className="col-span-3 text-center sm:col-span-1">
              <div className="mx-auto w-full max-w-[420px] rotate-1 rounded-2xl bg-white p-2 shadow-lift ring-1 ring-ink/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/demo/adam-page.webp" alt={t("proof.step3")} width={960} height={640} loading="lazy" className="w-full rounded-xl" />
              </div>
              <p className="mt-3 text-sm font-extrabold">{t("proof.step3")}</p>
            </li>
          </ol>
          <LiliSays pose="draw" tone="lavender" className="mx-auto mt-8 max-w-md" title={t("home.lili_proof")} />
        </div>
      </section>

      {/* 3. LES HISTOIRES */}
      <section className="container-x mt-16" aria-labelledby="stories">
        <h2 id="stories" className="text-center text-2xl font-semibold sm:text-3xl">{t("home.stories_title")}</h2>
        <div className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:gap-x-6">
          {stories.map((s, i) => (
            <StoryCard key={s.id} story={s} priority={i < 2} />
          ))}
        </div>
      </section>

      {/* 4. COMMENT ÇA MARCHE : 3 étapes, Lili montre chacune */}
      <section className="container-x mt-16" aria-labelledby="how">
        <h2 id="how" className="text-center text-2xl font-semibold sm:text-3xl">{t("home.how_title")}</h2>
        <ol className="mx-auto mt-6 grid max-w-4xl gap-3 sm:grid-cols-3">
          {STEPS.map(({ n, pose }) => (
            <li key={n} className="card flex items-center gap-4 p-4 sm:flex-col sm:p-6 sm:text-center">
              <span className="relative shrink-0">
                <Lili pose={pose} className="size-20 sm:size-28" />
                <span className="absolute -start-1 top-0 flex size-7 items-center justify-center rounded-full bg-coral-500 text-sm font-extrabold text-white ring-4 ring-white">{n}</span>
              </span>
              <div>
                <h3 className="font-sans text-[17px] font-extrabold">{t(`how.${n}.t`)}</h3>
                <p className="mt-1 text-[15px] text-muted">{t(`how.${n}.d`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. QUESTIONS */}
      <section className="container-x mt-16 max-w-2xl" aria-labelledby="faq">
        <div className="flex items-center justify-center gap-3">
          <Lili pose="explain" className="size-16 rtl:-scale-x-100" />
          <h2 id="faq" className="text-2xl font-semibold sm:text-3xl">{t("home.faq")}</h2>
        </div>
        <div className="mt-5 space-y-2.5">
          {FAQ.map((n) => (
            <details key={n} className="group card px-5 py-1 open:pb-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-extrabold [&::-webkit-details-marker]:hidden">
                {t(`faq.${n}.q`)}
                <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
              </summary>
              <p className="text-[15px] text-muted">{t(`faq.${n}.a`)}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
