import { Suspense } from "react";
import { getSettings, toPublicSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ContactFab } from "@/components/shop/ContactFab";
import { Tracking } from "@/components/shop/Tracking";
import { jsonLd } from "@/lib/seo";
import { SITE_NAME, SITE_URL, absUrl } from "@/lib/site";
import { hasCouplesStories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const intlPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length === 8 ? `+216${d}` : d ? `+${d.replace(/^00/, "")}` : "";
};

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, { lang, messages, t }, couples] = await Promise.all([getSettings(), getI18n(), hasCouplesStories()]);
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
        alternateName: ["Layeli", "ليالي دريمز"],
        url: SITE_URL,
        logo: absUrl("/brand/logo.png"),
        image: absUrl("/og/layeli"),
        description: t("seo.home_desc"),
        slogan: lang === "ar" ? "حكايتكم تستحق كتاب" : "Votre histoire mérite un livre",
        address: { "@type": "PostalAddress", addressLocality: settings.address.split(",")[0]?.trim() || "Sfax", addressCountry: "TN" },
        areaServed: { "@type": "Country", name: "Tunisia" },
        knowsLanguage: ["fr", "ar"],
        ...(settings.email ? { email: settings.email } : {}),
        ...(phone ? { telephone: phone } : {}),
        ...(phone
          ? { contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", telephone: phone, areaServed: "TN", availableLanguage: ["French", "Arabic"] }] }
          : {}),
        sameAs: [settings.instagram, settings.facebook].filter(Boolean),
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
      <Header couples={couples} />
      <main>{children}</main>
      <Footer settings={pub} couples={couples} />
      <CartDrawer />
      <ContactFab />
    </ShopProvider>
  );
}
