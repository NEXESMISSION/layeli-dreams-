import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Pic } from "@/components/Pic";
import { LiveCover } from "@/components/shop/LiveCover";
import { IDEES, idee } from "@/content/idees";
import { i18nFor, type LangProps } from "@/i18n/server";
import { storyGender } from "@/lib/catalog";
import { db } from "@/lib/db";
import { formatPrice, frTypo } from "@/lib/format";
import { CARD_SIZES, CUSTOM_PICTURE, PRODUCT_SIZES, PUZZLE_PICTURE, STICKERS_PICTURE } from "@/lib/images";
import { hasPack } from "@/lib/pack";
import { jsonLd, NOT_FOUND, pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { SITE_URL, absUrl, withLang } from "@/lib/site";

type Props = LangProps<{ slug: string }>;
export const generateStaticParams = () => IDEES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, { lang }] = await Promise.all([params, i18nFor(params)]);
  const i = idee(slug);
  return i ? pageMeta({ title: i[lang].seo, description: i[lang].desc, path: `/idees/${slug}`, lang }) : NOT_FOUND;
}

/** Une idée cadeau : deux phrases, les histoires qui vont avec, et les vraies réponses. Pour les parents, Google et les IA. */
export default async function IdeaPage({ params }: Props) {
  const [{ slug }, { lang, t }] = await Promise.all([params, i18nFor(params)]);
  const i = idee(slug);
  if (!i) notFound();
  const [active, settings] = await Promise.all([db.story.findMany({ where: { active: true }, select: { slug: true, title: true, titleAr: true, coverUrl: true, price: true, custom: true } }), getSettings()]);
  const x = i[lang], fr = (s: string) => (lang === "fr" ? frTypo(s) : s), by = new Map(active.map((s) => [s.slug, s]));
  const stories = i.histoires.flatMap((s) => by.get(s) ?? []);
  const custom = active.find((s) => s.custom);
  type More = { href: string; title: string; price: string; img: string | null };
  const more = i.aussi.flatMap((k): More[] =>
    k === "pack" ? (hasPack(settings) ? [{ href: "/pack", title: t("pk.title"), price: "", img: null }] : [])
    : k === "puzzle" ? (settings.puzzlePrice > 0 ? [{ href: "/puzzle", title: t("pz.nav"), price: formatPrice(settings.puzzlePrice, lang), img: PUZZLE_PICTURE(lang) }] : [])
    : k === "stickers" ? (settings.stickersPrice > 0 ? [{ href: "/stickers", title: t("st.nav"), price: formatPrice(settings.stickersPrice, lang), img: STICKERS_PICTURE() }] : [])
    : custom ? [{ href: "/sur-mesure", title: t("cu.card"), price: formatPrice(custom.price, lang), img: CUSTOM_PICTURE }] : [],
  );
  const url = absUrl(withLang(`/idees/${slug}`, lang));
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": url, url, name: x.seo, description: x.desc, inLanguage: lang, isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${SITE_URL}/#store` },
        ...(stories.length ? { mainEntity: { "@type": "ItemList", itemListElement: stories.map((s, n) => ({ "@type": "ListItem", position: n + 1, url: absUrl(withLang(`/histoires/${s.slug}`, lang)), name: lang === "ar" ? s.titleAr || s.title : s.title })) } } : {}) },
      { "@type": "FAQPage", inLanguage: lang, mainEntity: x.qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "BreadcrumbList", itemListElement: [[t("seo.home"), "/"], [t("id.title"), "/idees"], [x.titre, `/idees/${slug}`]].map(([name, p], n) => ({ "@type": "ListItem", position: n + 1, name, item: absUrl(withLang(p, lang)) })) },
    ],
  };
  const others = IDEES.filter((o) => o !== i);
  const k = IDEES.indexOf(i), next = [...others.slice(k), ...others.slice(0, k)].slice(0, 4);

  return (
    <div className="container-x max-w-5xl pt-5 md:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-[1.75rem] leading-tight font-semibold sm:text-4xl">{fr(x.titre)}</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-balance text-ink/75">{fr(x.intro)}</p>
      </div>

      {stories.length > 0 && (
        <ul className="mt-7 grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-4">
          {stories.map((s, n) => {
            const gender = storyGender(s.slug), title = lang === "ar" ? s.titleAr || s.title : s.title;
            return (
              <li key={s.slug}>
                <Link href={`/histoires/${s.slug}`} className="block overflow-hidden rounded-[20px] shadow-soft transition active:scale-[0.97]" aria-label={title}>
                  <LiveCover slug={s.slug} lang={lang} title={title} name={t(gender === "girl" ? "reader.default_girl" : "reader.default_boy")} forLabel={t("book.cover_for")} gender={gender} coverUrl={s.coverUrl} sizes={CARD_SIZES} priority={n < 2} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {more.length > 0 && (
        <ul className={`mt-3.5 grid gap-2.5 sm:gap-3.5 ${more.length > 1 ? "sm:grid-cols-2" : ""} ${more.length > 2 ? "md:grid-cols-3" : ""}`}>
          {more.map((m) => (
            <li key={m.href}>
              <Link href={m.href} className="card flex h-full min-h-20 items-center gap-4 p-3 pe-5">
                {m.img && <Pic url={m.img} sizes={PRODUCT_SIZES} alt="" width={160} height={160} loading="lazy" className="size-20 shrink-0 rounded-[18px] object-cover" />}
                <span className="min-w-0 flex-1 ps-1">
                  <span className="block text-[17px] leading-snug font-extrabold">{m.title}</span>
                  {m.price && <span className="block font-extrabold text-coral-600">{m.price}</span>}
                </span>
                <ArrowRight className="size-5 shrink-0 text-coral-600 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mx-auto mt-10 max-w-2xl space-y-7">
        {x.qa.map(([q, a]) => (
          <section key={q}>
            <h2 className="text-xl font-semibold sm:text-2xl">{fr(q)}</h2>
            <p className="mt-2 text-[16.5px] leading-relaxed text-ink/75">{fr(a)}</p>
          </section>
        ))}
      </div>

      <nav aria-label={t("id.title")} className="mx-auto mt-10 max-w-2xl border-t border-ink/10 pt-6">
        <ul className="space-y-1">
          {next.map((o) => (
            <li key={o.slug}><Link href={`/idees/${o.slug}`} className="flex items-center justify-between gap-3 py-2 font-bold">{fr(o[lang].titre)}<ArrowRight className="size-4 shrink-0 text-coral-600 rtl:rotate-180" /></Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
