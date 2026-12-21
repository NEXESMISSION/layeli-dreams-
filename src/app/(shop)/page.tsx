import Link from "next/link";
import type { Metadata } from "next";
import { pageMeta, jsonLd } from "@/lib/seo";
import { ArrowRight, Banknote, BookOpen, Camera, ChevronDown, Eye, Gift, Heart, Pencil, ShieldCheck, Sparkles, Truck, WandSparkles } from "lucide-react";
import { CustomStoryBanner } from "@/components/shop/CustomStoryBanner";
import { db } from "@/lib/db";
import { hasCouplesStories } from "@/lib/catalog";
import { getI18n } from "@/i18n/server";
import { StoryCard } from "@/components/shop/StoryCard";
import { ContactButtons } from "@/components/shop/ContactButtons";
import { Stars } from "@/components/icons";

export const dynamic = "force-dynamic";

const STEP_ICONS = [BookOpen, Camera, Gift];
const FAQ = [7, 8, 1, 2, 3, 4, 5, 6];

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return pageMeta({ title: t("seo.home_title"), description: t("seo.home_desc"), path: "/", lang, absoluteTitle: true });
}

export default async function HomePage() {
  const { t } = await getI18n();
  // questions fréquentes lisibles par Google et les assistants IA
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((n) => ({ "@type": "Question", name: t(`faq.${n}.q`), acceptedAnswer: { "@type": "Answer", text: t(`faq.${n}.a`) } })),
  };
  const [featured, covers, couples] = await Promise.all([
    db.story.findMany({ where: { active: true, featured: true, custom: false }, orderBy: { sortOrder: "asc" }, take: 8 }),
    db.story.findMany({ where: { active: true, custom: false }, orderBy: { sortOrder: "asc" }, take: 3, select: { coverUrl: true } }),
    hasCouplesStories(),
  ]);
  const kidsCover = featured.find((s) => s.audience === "kids")?.coverUrl ?? "/covers/lune.svg";
  const coupleCover = featured.find((s) => s.audience === "couples")?.coverUrl ?? "/covers/amour.svg";
  const why = [
    { icon: Heart, n: 1 },
    { icon: ShieldCheck, n: 2 },
    { icon: Eye, n: 3 },
    { icon: Banknote, n: 4 },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(faqLd)} />
      {/* HERO */}
      <section className="relative overflow-hidden">
        <Stars className="pointer-events-none absolute end-4 top-6 w-28 text-gold/70" />
        <div className="container-x grid items-center gap-10 pt-6 pb-12 md:grid-cols-2 md:pt-16 md:pb-20">
          <div>
            <span className="chip bg-white text-night-700 shadow-soft">
              <Sparkles className="size-3.5 text-gold" /> {t("home.badge")}
            </span>
            <h1 className="mt-4 text-[2.35rem] leading-[1.08] font-semibold sm:text-5xl lg:text-6xl">
              {t("home.title_1")} <span className="text-coral-500 italic rtl:not-italic">{t("home.title_em")}</span> {t("home.title_2")}
            </h1>
            <p className="mt-4 max-w-md text-[17px] text-muted">{t("home.subtitle")}</p>
            <div className={couples ? "mt-7 grid grid-cols-2 gap-2.5 sm:flex" : "mt-7 flex"}>
              <Link href="/histoires?pour=enfants" className="btn-primary">{t("home.cta_kid")}</Link>
              {couples && <Link href="/histoires?pour=couples" className="btn-ghost">{t("home.cta_couple")}</Link>}
            </div>
            <Link href="/sur-mesure" className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-extrabold text-night-700 underline decoration-coral-300 decoration-2 underline-offset-4">
              <WandSparkles className="size-4 text-coral-500" /> {t("custom.hero_link")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink/70">
              <li className="flex items-center gap-1.5"><Banknote className="size-4 text-night-500" /> {t("home.cod")}</li>
              <li className="flex items-center gap-1.5"><Truck className="size-4 text-night-500" /> {t("home.everywhere")}</li>
              <li className="flex items-center gap-1.5"><Eye className="size-4 text-night-500" /> {t("home.preview")}</li>
              <li className="flex items-center gap-1.5"><Pencil className="size-4 text-night-500" /> {t("home.crayons")}</li>
            </ul>
          </div>

          {/* Livres en éventail */}
          <div className="relative mx-auto h-[300px] w-full max-w-[360px] sm:h-[400px] sm:max-w-[440px]" dir="ltr">
            <div className="absolute inset-x-6 bottom-0 h-10 rounded-[50%] bg-night-900/10 blur-xl" />
            {covers[1] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={covers[1].coverUrl} alt="" className="absolute top-8 left-0 w-[44%] -rotate-12 rounded-2xl shadow-lift" />
            )}
            {covers[2] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={covers[2].coverUrl} alt="" className="absolute top-8 right-0 w-[44%] rotate-12 rounded-2xl shadow-lift" />
            )}
            {covers[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={covers[0].coverUrl} alt="" className="absolute top-0 left-1/2 w-[52%] -translate-x-1/2 rounded-2xl shadow-lift ring-4 ring-white" />
            )}
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white py-1.5 ps-1.5 pe-4 shadow-lift" dir="auto">
              <span className="flex size-9 items-center justify-center rounded-full bg-coral-100">
                <Camera className="size-4 text-coral-600" />
              </span>
              <span className="text-sm font-bold whitespace-nowrap">{t("home.photo_to_book")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* AVANT / APRÈS : la photo envoyée → le portrait du héros → une page à colorier */}
      <section className="container-x mb-14" aria-labelledby="proof">
        <div className="relative overflow-hidden rounded-[32px] bg-white px-5 py-8 shadow-soft ring-1 ring-ink/5 sm:px-10 sm:py-10">
          <Stars className="pointer-events-none absolute end-5 top-5 w-24 text-gold/70" />
          <p className="text-[13px] font-extrabold tracking-[.18em] text-coral-500 uppercase rtl:tracking-normal">{t("proof.kicker")}</p>
          <h2 id="proof" className="mt-1.5 text-2xl font-semibold sm:text-3xl">{t("proof.title")}</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-muted sm:text-base">{t("proof.text")}</p>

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

          <div className="mt-8 flex flex-col items-start gap-3 border-t border-ink/5 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">{t("proof.example")}</p>
            <Link href="/histoires?pour=enfants" className="btn-primary">
              {t("proof.cta")} <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section className="container-x" aria-labelledby="how">
        <h2 id="how" className="text-2xl font-semibold sm:text-3xl">{t("home.how_title")}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((n, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <li key={n} className="card flex gap-4 p-5 sm:flex-col">
                <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-night-50 text-night-600">
                  <Icon className="size-5" />
                  <span className="absolute -end-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-coral-500 text-[11px] font-extrabold text-white">{n}</span>
                </span>
                <div>
                  <h3 className="font-sans text-base font-extrabold">{t(`how.${n}.t`)}</h3>
                  <p className="mt-1 text-[15px] text-muted">{t(`how.${n}.d`)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* CATÉGORIES (seulement s'il y a des histoires pour couples : sinon le bouton du haut suffit) */}
      {couples && (
      <section className="container-x mt-12 grid gap-3 sm:grid-cols-2">
        {[
          { href: "/histoires?pour=enfants", kicker: t("home.kids_kicker"), title: t("home.kids_title"), cover: kidsCover, bg: "bg-sky-soft", k: "text-night-600" },
          { href: "/histoires?pour=couples", kicker: t("home.couples_kicker"), title: t("home.couples_title"), cover: coupleCover, bg: "bg-rose-soft", k: "text-coral-600" },
        ].map((c) => (
          <Link key={c.href} href={c.href} className={`group relative flex h-44 overflow-hidden rounded-3xl p-6 sm:h-52 ${c.bg}`}>
            <div className="relative z-10 max-w-[60%]">
              <p className={`text-sm font-bold ${c.k}`}>{c.kicker}</p>
              <h3 className="mt-1 text-2xl font-semibold">{c.title}</h3>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold">
                {t("home.discover")} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.cover} alt="" className="absolute -end-4 -bottom-10 w-36 rotate-12 rounded-2xl shadow-lift transition group-hover:rotate-6 sm:w-40 rtl:-rotate-12 rtl:group-hover:-rotate-6" />
          </Link>
        ))}
      </section>
      )}

      {/* HISTOIRES EN VEDETTE */}
      <section className="container-x mt-14" aria-labelledby="featured">
        <div className="flex items-end justify-between gap-4">
          <h2 id="featured" className="text-2xl font-semibold sm:text-3xl">{t("home.featured")}</h2>
          <Link href="/histoires" className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-night-600">
            {t("home.see_all")} <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
          {featured.map((s, i) => (
            <StoryCard key={s.id} story={s} priority={i < 2} />
          ))}
        </div>
      </section>

      {/* HISTOIRE SUR MESURE */}
      <section className="container-x mt-12">
        <CustomStoryBanner />
      </section>

      {/* POURQUOI NOUS */}
      <section className="container-x mt-14">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {why.map(({ icon: Icon, n }) => (
            <div key={n} className="rounded-3xl bg-white p-4 ring-1 ring-ink/5 sm:p-5">
              <Icon className="size-6 text-coral-500" />
              <p className="mt-3 font-extrabold">{t(`why.${n}.t`)}</p>
              <p className="mt-0.5 text-sm text-muted">{t(`why.${n}.d`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="container-x mt-14 max-w-3xl" aria-labelledby="faq">
        <h2 id="faq" className="text-2xl font-semibold sm:text-3xl">{t("home.faq")}</h2>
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

      {/* CONTACT */}
      <section className="container-x mt-14">
        <div className="relative overflow-hidden rounded-[32px] bg-night-800 px-6 py-10 text-white sm:px-10">
          <Stars className="absolute end-6 top-4 w-32 text-gold/60" />
          <h2 className="max-w-md text-2xl font-semibold sm:text-3xl">{t("home.help_title")}</h2>
          <p className="mt-2 max-w-md text-white/70">{t("home.help_text")}</p>
          <ContactButtons className="mt-6 max-w-lg" />
        </div>
      </section>
    </>
  );
}
