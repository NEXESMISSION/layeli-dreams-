import { Suspense } from "react";
import { getSettings, toPublicSettings } from "@/lib/settings";
import { i18nFor, type LangProps } from "@/i18n/server";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { ContactFab } from "@/components/shop/ContactFab";
import { Instant } from "@/components/shop/Instant";
import { Tracking } from "@/components/shop/Tracking";
import { jsonLd } from "@/lib/seo";
import { SITE_NAME, SITE_URL, absUrl, ALSO_KNOWN_AS } from "@/lib/site";
import { shareImage } from "@/lib/share";
import { notFound } from "next/navigation";
import { coverV2 } from "@/content/books-v2";
import { COVER_SIZES, CUSTOM_PICTURE, PRODUCT_SIZES, PUZZLE_PICTURE, STICKERS_PICTURE, picture } from "@/lib/images";
import { openLists } from "@/lib/catalog";
import { db } from "@/lib/db";
import { hasPack } from "@/lib/pack";

/**
 * Toutes les pages de la boutique sont prêtes d'avance : on ne demande rien à la base quand quelqu'un clique.
 * Un changement dans l'admin les refait tout de suite (revalidatePath) ; sinon elles se rafraîchissent une fois par heure.
 */
export const revalidate = 3600;

const intlPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length === 8 ? `+216${d}` : d ? `+${d.replace(/^00/, "")}` : "";
};

export default async function ShopLayout({ children, params }: LangProps & { children: React.ReactNode }) {
  // /truc.png, /wp-login.php… : pas une langue, donc pas une page
  if (!/^(fr|ar)$/.test((await params).lang)) notFound();
  const [settings, { lang, messages, t }, stories] = await Promise.all([
    getSettings(),
    i18nFor(params),
    db.story.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], select: { slug: true, custom: true, audience: true, coverUrl: true } }),
  ]);
  const books = stories.filter((s) => !s.custom), custom = books.length < stories.length, puzzle = settings.puzzlePrice > 0, stickers = settings.stickersPrice > 0;
  // les pages où un clic peut mener (les plus probables d'abord), et leur grande image
  const next = {
    pages: ["/histoires", ...books.slice(0, 8).map((s) => `/histoires/${s.slug}`), ...(hasPack(settings) ? ["/pack"] : []), ...(puzzle ? ["/puzzle"] : []), ...(stickers ? ["/stickers"] : []), ...(custom ? ["/sur-mesure"] : []), "/commande", "/", "/livraison", "/contact", "/questions"],
    pictures: [
      ...books.slice(0, 4).map((s) => picture(coverV2(s.slug)?.img ?? s.coverUrl, COVER_SIZES)),
      ...(puzzle ? [picture(PUZZLE_PICTURE(lang), PRODUCT_SIZES)] : []),
      ...(stickers ? [picture(STICKERS_PICTURE(), PRODUCT_SIZES)] : []),
      ...(custom ? [picture(CUSTOM_PICTURE, PRODUCT_SIZES)] : []),
    ],
  };
  const pub = toPublicSettings(settings);
  const phone = intlPhone(settings.phone || settings.whatsapp);

  // Qui nous sommes, pour Google, Bing et les assistants IA (ChatGPT, Gemini, Perplexity…)
  const identity = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": `${SITE_URL}/#store`,
        name: SITE_NAME,
        alternateName: ALSO_KNOWN_AS,
        url: SITE_URL,
        logo: absUrl("/brand/logo.png"),
        image: absUrl(shareImage("accueil", lang)),
        description: t("seo.home_desc"),
        slogan: t("l1.w1"),
        address: { "@type": "PostalAddress", addressLocality: settings.address.split(",")[0]?.trim() || "Sfax", addressCountry: "TN" },
        areaServed: { "@type": "Country", name: "Tunisia" },
        knowsLanguage: ["fr", "ar"],
        ...(settings.email ? { email: settings.email } : {}),
        ...(phone ? { telephone: phone } : {}),
        ...(phone
          ? { contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: phone, areaServed: "TN", availableLanguage: ["French", "Arabic"] }] }
          : {}),
        sameAs: [settings.instagram, settings.facebook, settings.tiktok, settings.googleMaps].filter(Boolean),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        inLanguage: ["fr-TN", "ar-TN"],
        publisher: { "@id": `${SITE_URL}/#store` },
      },
    ],
  };

  return (
    <ShopProvider settings={pub} lang={lang} messages={messages}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(identity)} />
      <Suspense>
        <Tracking />
      </Suspense>
      <Instant {...next} />
      {/* une page courte sur un grand écran : le bas de page reste en bas */}
      <div className="flex min-h-dvh flex-col">
        <Header lists={openLists(books)} custom={custom} />
        <main className="grow">{children}</main>
        <Footer settings={pub} custom={custom} />
      </div>
      <ContactFab />
    </ShopProvider>
  );
}
