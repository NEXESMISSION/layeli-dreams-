import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, ChevronLeft, Banknote, Eye, Truck, Users, Baby } from "lucide-react";
import { getStoryContent, personalize } from "@/content/stories";
import { ColoringIllustration } from "@/components/shop/BookReader";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { getI18n, localizeStory } from "@/i18n/server";
import { StoryWizard } from "@/components/shop/StoryWizard";
import { StoryCard, ageLabel } from "@/components/shop/StoryCard";
import { InCartChip } from "@/components/shop/InCartChip";
import { TrackOnView } from "@/components/shop/Tracking";
import { pageMeta, jsonLd } from "@/lib/seo";
import { SITE_NAME, SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ modifier?: string; creer?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [story, { lang, t }] = await Promise.all([db.story.findUnique({ where: { slug } }), getI18n()]);
  if (!story) return {};
  const s = localizeStory(story, lang);
  const couples = story.audience === "couples";
  return pageMeta({
    title: t(couples ? "seo.story_title_couples" : "seo.story_title_kids", { title: s.title }),
    description: t(couples ? "seo.story_desc_couples" : "seo.story_desc_kids", { tagline: s.tagline, price: formatPrice(story.price, lang) }),
    path: `/histoires/${story.slug}`,
    lang,
    image: `/og/${story.slug}`,
  });
}

export default async function StoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { modifier, creer } = await searchParams;
  const [story, { t, lang }] = await Promise.all([db.story.findUnique({ where: { slug } }), getI18n()]);
  if (!story || !story.active) notFound();
  // l'histoire sur mesure a sa propre page (demande + WhatsApp / appel)
  if (story.custom) redirect("/sur-mesure");

  const [others, settings] = await Promise.all([
    db.story.findMany({
      where: { active: true, custom: false, id: { not: story.id }, audience: story.audience },
      orderBy: { sortOrder: "asc" },
      take: 4,
    }),
    getSettings(),
  ]);
  const couples = story.audience === "couples";
  const { title, tagline, description } = localizeStory(story, lang);
  const content = getStoryContent(story.slug);
  const sample = couples
    ? { name: t("reader.default_p1"), partner: t("reader.default_p2") }
    : { name: t("reader.default_boy"), gender: "boy" as const };
  const steps = couples
    ? [t("wz.heroes"), t("wz.photos"), t("wz.message"), t("wz.step_review")]
    : [t("wz.hero"), t("wz.photos"), t("wz.message"), t("wz.step_review")];

  const url = absUrl(withLang(`/histoires/${story.slug}`, lang));
  const listPath = couples ? "/histoires?pour=couples" : "/histoires?pour=enfants";
  const ages = story.ageRange?.match(/\d+/g)?.map(Number) ?? [];
  // fiche produit pour Google Shopping, Bing et les assistants IA
  const productLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: title,
        description,
        sku: story.slug,
        url,
        image: [absUrl(`/og/${story.slug}`), absUrl(story.coverUrl)],
        brand: { "@type": "Brand", name: SITE_NAME },
        category: couples ? "Livres personnalisés pour couples" : "Livres personnalisés pour enfants",
        audience: couples
          ? { "@type": "PeopleAudience", suggestedMinAge: 18 }
          : { "@type": "PeopleAudience", ...(ages[0] ? { suggestedMinAge: ages[0] } : {}), ...(ages[1] ? { suggestedMaxAge: ages[1] } : {}) },
        additionalProperty: [
          { "@type": "PropertyValue", name: lang === "ar" ? "عدد الصفحات" : "Pages", value: story.pages },
          { "@type": "PropertyValue", name: lang === "ar" ? "النوع" : "Format", value: lang === "ar" ? "قصة + كتاب تلوين، A4، مع 6 أقلام تلوين" : "Histoire + coloriage, A4, 6 crayons offerts" },
        ],
        offers: {
          "@type": "Offer",
          url,
          price: dtValue(story.price),
          priceCurrency: "TND",
          availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: dtValue(settings.deliveryFee), currency: "TND" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "TN" },
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("seo.home"), item: absUrl(withLang("/", lang)) },
          { "@type": "ListItem", position: 2, name: couples ? t("home.couples_title") : t("home.kids_title"), item: absUrl(withLang(listPath, lang)) },
          { "@type": "ListItem", position: 3, name: title, item: url },
        ],
      },
    ],
  };

  return (
    <div className="container-x pt-4 pb-28 md:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <TrackOnView event={{ type: "view_item", item: { id: story.slug, name: story.title, price: story.price } }} />
      <Link href={couples ? "/histoires?pour=couples" : "/histoires?pour=enfants"} className="inline-flex items-center gap-1 text-sm font-bold text-muted">
        <ChevronLeft className="size-4 rtl:rotate-180" /> {couples ? t("home.couples_title") : t("home.kids_title")}
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-12">
        <div className="md:sticky md:top-24 md:self-start">
          <div className="relative mx-auto max-w-[210px] sm:max-w-[300px] md:max-w-none">
            <div className="absolute inset-x-8 -bottom-3 h-8 rounded-[50%] bg-night-900/15 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={story.coverUrl} alt={t("card.cover_alt", { title })} className="relative aspect-[2/3] w-full rounded-[26px] object-cover shadow-lift" />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${couples ? "bg-rose-soft text-coral-700" : "bg-sky-soft text-night-700"}`}>
              {couples ? <Users className="size-3.5" /> : <Baby className="size-3.5" />}
              {couples ? t("story.for_couples") : `${t("story.for_kids")}${story.ageRange ? ` · ${ageLabel(story.ageRange, lang)}` : ""}`}
            </span>
            <InCartChip />
          </div>
          <h1 className="mt-3 text-3xl leading-tight font-semibold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-[17px] text-muted">{tagline}</p>
          <p className="mt-3 text-2xl font-extrabold text-coral-600">{formatPrice(story.price, lang)}</p>

          {/* Les 4 étapes, annoncées clairement avant de commencer */}
          <ol className="mt-5 grid grid-cols-4 gap-1.5 text-center">
            {steps.map((s, i) => (
              <li key={s} className="rounded-2xl bg-white px-1 py-2.5 ring-1 ring-ink/5">
                <span className="mx-auto mb-1 flex size-6 items-center justify-center rounded-full bg-night-800 text-xs font-extrabold text-white">{i + 1}</span>
                <span className="block text-[12px] leading-tight font-bold text-ink/80">{s}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5">
            <StoryWizard
              story={{
                id: story.id,
                slug: story.slug,
                titles: { fr: story.title, ar: story.titleAr || story.title },
                coverUrl: story.coverUrl,
                audience: couples ? "couples" : "kids",
                price: story.price,
                photosRequired: story.photosRequired,
              }}
              editLineId={modifier}
              autoOpen={creer === "1"}
            />
            {content && (
              <Link href={`/histoires/${story.slug}/lire`} className="btn-ghost mt-2.5 w-full text-[16px]">
                <BookOpen className="size-5 text-night-600" /> {t("reader.read")}
              </Link>
            )}
          </div>

          {/* Aperçu : les 2 premières pages, avec un prénom d'exemple */}
          {content && (
            <Link href={`/histoires/${story.slug}/lire`} className="group mt-6 block overflow-hidden rounded-3xl bg-[#fffaf2] shadow-soft ring-1 ring-ink/5">
              <ColoringIllustration src={story.coverUrl} index={0} label={t("reader.preview_title")} className="h-44" />
              <div className="space-y-3 p-5">
                {content.pages.slice(0, 2).map((pg, i) => (
                  <p key={i} className="font-display text-[1.1rem] leading-relaxed text-ink/85">
                    {personalize(lang === "ar" ? pg.ar : pg.fr, sample)}
                  </p>
                ))}
                <span className="inline-flex items-center gap-1.5 font-extrabold text-coral-600">
                  {t("reader.continue")} <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          )}

          <ul className="mt-6 grid grid-cols-2 gap-2 text-center text-[13px] font-bold sm:grid-cols-4">
            <li className="rounded-2xl bg-white p-3 ring-1 ring-ink/5">
              <BookOpen className="mx-auto mb-1 size-5 text-night-500" />
              {t("story.pages", { n: story.pages })}
            </li>
            <li className="rounded-2xl bg-white p-3 ring-1 ring-ink/5">
              <Eye className="mx-auto mb-1 size-5 text-night-500" />
              {t("story.preview")}
            </li>
            <li className="rounded-2xl bg-white p-3 ring-1 ring-ink/5">
              <Banknote className="mx-auto mb-1 size-5 text-night-500" />
              {t("home.cod")}
            </li>
            <li className="rounded-2xl bg-white p-3 ring-1 ring-ink/5">
              <Truck className="mx-auto mb-1 size-5 text-night-500" />
              {settings.freeDeliveryFrom > 0 ? t("story.free_from", { price: formatPrice(settings.freeDeliveryFrom, lang) }) : t("home.everywhere")}
            </li>
          </ul>

          <div className="mt-6 space-y-3 text-[15px] leading-relaxed text-ink/80">
            {description.split(/\n+/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold">{t("story.also")}</h2>
          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:gap-x-5">
            {others.map((s) => (
              <StoryCard key={s.id} story={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
