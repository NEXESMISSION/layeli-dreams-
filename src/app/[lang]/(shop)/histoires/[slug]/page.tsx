import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { BrandIcon } from "@/components/icons";
import { livreALire } from "@/content/books-v2/lire";
import { personalize } from "@/content/stories/types";
import { LiveCover } from "@/components/shop/LiveCover";
import { storiesAtBuild, storyGender } from "@/lib/catalog";
import { StoryPreview } from "@/components/shop/StoryPreview";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { COVER_SIZES } from "@/lib/images";
import { getSettings } from "@/lib/settings";
import { i18nFor, localizeStory, type LangProps } from "@/i18n/server";
import { OrderForm } from "@/components/shop/OrderForm";
import { Back } from "@/components/shop/Back";
import { ProductLayout } from "@/components/shop/ProductLayout";
import { ageLabel } from "@/components/shop/StoryCard";
import { TrackOnView } from "@/components/shop/Tracking";
import { pageMeta, jsonLd, DELIVERY_TIME, NOT_FOUND } from "@/lib/seo";
import { shareImage } from "@/lib/share";
import { SITE_NAME, SITE_URL, absUrl, dtValue, withLang } from "@/lib/site";

type Props = LangProps<{ slug: string }>;

/** Les histoires en ligne, prêtes d'avance ; une nouvelle se prépare à sa première visite */
export async function generateStaticParams() {
  return ((await storiesAtBuild()) ?? []).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [story, { lang, t }] = await Promise.all([db.story.findUnique({ where: { slug } }), i18nFor(params)]);
  if (!story) return NOT_FOUND;
  if (!story.active) return {};
  const s = localizeStory(story, lang);
  const couples = story.audience === "couples";
  return pageMeta({
    title: t(couples ? "seo.story_title_couples" : "seo.story_title_kids", { title: s.title }),
    description: personalize(t(couples ? "seo.story_desc_couples" : "seo.story_desc_kids", { tagline: s.tagline, price: formatPrice(story.price, lang) }), {
      name: "",
      gender: storyGender(slug) ?? "boy",
    }),
    path: `/histoires/${story.slug}`,
    lang,
    image: shareImage(story.slug, lang),
  });
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params;
  const [story, { t, lang }] = await Promise.all([db.story.findUnique({ where: { slug } }), i18nFor(params)]);
  if (!story) notFound();
  // une histoire retirée du site : son ancien lien mène aux autres
  if (!story.active) redirect(withLang("/histoires", lang));
  // l'histoire sur mesure a sa propre page (demande + WhatsApp / appel)
  if (story.custom) redirect("/sur-mesure");

  const settings = await getSettings();
  const couples = story.audience === "couples";
  const { title, tagline, description } = localizeStory(story, lang);
  const book = livreALire(story.slug, lang, title);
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
        image: [absUrl(shareImage(story.slug, lang)), absUrl(story.coverUrl)],
        brand: { "@type": "Brand", name: SITE_NAME },
        category: couples ? "Livres personnalisés pour couples" : "Livres personnalisés pour enfants",
        audience: couples
          ? { "@type": "PeopleAudience", suggestedMinAge: 18 }
          : { "@type": "PeopleAudience", ...(ages[0] ? { suggestedMinAge: ages[0] } : {}), ...(ages[1] ? { suggestedMaxAge: ages[1] } : {}) },
        additionalProperty: [
          { "@type": "PropertyValue", name: lang === "ar" ? "عدد الصفحات" : "Pages", value: story.pages },
          { "@type": "PropertyValue", name: lang === "ar" ? "النوع" : "Format", value: lang === "ar" ? "قصة للتلوين أو بالألوان، مربّعة 20 × 20 سم" : "À colorier ou en couleur, carré 20 × 20 cm" },
        ],
        offers: {
          "@type": "Offer",
          url,
          price: dtValue(story.price),
          priceCurrency: "TND",
          availability: book ? "https://schema.org/InStock" : "https://schema.org/MadeToOrder",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: dtValue(settings.deliveryFee), currency: "TND" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "TN" },
            // pas encore dessinée : aucun délai annoncé
            ...(book ? { deliveryTime: DELIVERY_TIME } : {}),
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

  const name = couples ? `${t("reader.default_p1")} & ${t("reader.default_p2")}` : t(gender === "girl" ? "reader.default_girl" : "reader.default_boy");

  // Un seul but : un prénom, une photo, « Commander ». La couverture montre le livre, un bouton le fait lire.
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productLd)} />
      <TrackOnView event={{ type: "view_item", item: { id: story.slug, name: story.title, price: story.price } }} />
      <ProductLayout
        back={<Back slug={story.slug} />}
        picture={
          // data-cover : c'est elle qui s'envole quand on ouvre le livre (StoryPreview)
          <div data-cover>
          <LiveCover
            slug={story.slug}
            lang={lang}
            title={title}
            name={name}
            forLabel={t(couples ? "cu.for" : "book.cover_for")}
            gender={gender}
            coverUrl={story.coverUrl}
            alt={t("card.cover_alt", { title })}
            priority
            sizes={COVER_SIZES}
            className="rounded-2xl shadow-lift md:rounded-[22px]"
          />
          </div>
        }
        more={book && <StoryPreview pages={book.pages} story={{ slug: story.slug, title, coverUrl: story.coverUrl, price: story.price, model: book.model, photo: book.photo }} />}
        over={
          (couples || gender) && (
            <p className="mb-1 flex items-center gap-1 text-[12px] font-extrabold whitespace-nowrap text-ink/65 min-[390px]:text-[13px] md:mb-1.5 md:text-[15px]">
              <BrandIcon name={couples ? "couple" : gender === "girl" ? "girl" : "boy"} className="size-5 max-[349px]:hidden md:size-6" />
              {couples ? t("story.for_couples") : t(gender === "girl" ? "story.for_girl" : "story.for_boy")}
              {!couples && story.ageRange ? ` · ${ageLabel(story.ageRange, lang)}` : ""}
            </p>
          )
        }
        title={title}
        text={tagline}
        price={formatPrice(story.price, lang)}
        note={`${t("story.pages", { n: story.pages })}\n${t(!couples && !book ? "story.when_new" : "story.when")}`}
      >
        <OrderForm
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
          editable
          readable={!!book}
        />
      </ProductLayout>
    </>
  );
}
