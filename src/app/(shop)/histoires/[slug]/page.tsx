import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { getBook } from "@/content/books";
import { storyGender } from "@/lib/catalog";
import { StoryPreview } from "@/components/shop/StoryPreview";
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
  // vrai livre de coloriage disponible pour cette histoire ?
  const book = getBook(story.slug);
  const gender = couples ? null : storyGender(story.slug);

  const url = absUrl(withLang(`/histoires/${story.slug}`, lang));
  const listPath = couples ? "/histoires?pour=couples" : gender === "girl" ? "/histoires?pour=filles" : "/histoires?pour=garcons";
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
          { "@type": "PropertyValue", name: lang === "ar" ? "النوع" : "Format", value: lang === "ar" ? "قصة + كتاب تلوين، مربّع 20 × 20 سم، مع 6 أقلام تلوين" : "Histoire + coloriage, carré 20 × 20 cm, 6 crayons offerts" },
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
      <Link href="/histoires" className="inline-flex items-center gap-1 text-sm font-bold text-muted">
        <ChevronLeft className="size-4 rtl:rotate-180" /> {t("cat.all_title")}
      </Link>

      <div className="mt-4 grid gap-7 md:grid-cols-2 md:items-center md:gap-12">
        <div className="relative mx-auto w-full max-w-[230px] sm:max-w-[300px] md:max-w-[380px]">
          <div className="absolute inset-x-8 -bottom-3 h-8 rounded-[50%] bg-night-900/15 blur-xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.coverUrl} alt={t("card.cover_alt", { title })} className="relative aspect-[2/3] w-full rounded-[26px] object-cover shadow-lift" />
        </div>

        <div className="mx-auto w-full max-w-md md:mx-0">
          <div className="flex flex-wrap items-center gap-2">
            {(couples || gender) && (
              <span className="chip gap-1 bg-white ps-1 text-night-700 shadow-soft">
                <BrandIcon name={couples ? "couple" : gender === "girl" ? "girl" : "boy"} className="size-6" />
                {couples ? t("story.for_couples") : t(gender === "girl" ? "story.for_girl" : "story.for_boy")}
                {!couples && story.ageRange ? ` · ${ageLabel(story.ageRange, lang)}` : ""}
              </span>
            )}
            <InCartChip />
          </div>
          <h1 className="mt-3 text-3xl leading-tight font-semibold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-[17px] text-muted">{tagline}</p>
          <p className="mt-3 text-2xl font-extrabold text-coral-600">{formatPrice(story.price, lang)}</p>

          <div className="mt-6 space-y-2.5">
            <StoryWizard
              story={{
                id: story.id,
                slug: story.slug,
                titles: { fr: story.title, ar: story.titleAr || story.title },
                coverUrl: story.coverUrl,
                audience: couples ? "couples" : "kids",
                price: story.price,
                photosRequired: story.photosRequired,
                gender,
              }}
              editLineId={modifier}
              autoOpen={creer === "1"}
            />
            {book && <StoryPreview book={book} story={{ title, coverUrl: story.coverUrl, price: story.price }} />}
          </div>

          <ul className="mt-6 space-y-2 text-[15px] font-bold text-ink/80">
            <li className="flex items-center gap-3"><BrandIcon name="cash" className="size-8" /> {t("home.cod")}</li>
            <li className="flex items-center gap-3"><BrandIcon name="van" className="size-8" /> {settings.freeDeliveryFrom > 0 ? t("story.free_from", { price: formatPrice(settings.freeDeliveryFrom, lang) }) : t("home.everywhere")}</li>
            <li className="flex items-center gap-3"><BrandIcon name="eye" className="size-8" /> {t("story.preview")}</li>
          </ul>

          <div className="mt-6 space-y-3 border-t border-ink/5 pt-5 text-[15px] leading-relaxed text-ink/75">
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
