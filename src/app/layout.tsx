import type { Metadata, Viewport } from "next";
import { Cairo, Fraunces, Nunito } from "next/font/google";
import { getI18n } from "@/i18n/server";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["SOFT", "opsz"] });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
// Police arabe recommandée par l'identité de marque : Cairo (titres et texte)
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const [{ lang, t }, settings] = await Promise.all([getI18n(), getSettings()]);
  const description = t("seo.home_desc");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("seo.home_title"), template: `%s · ${SITE_NAME}` },
    description,
    keywords: t("seo.keywords").split(",").map((k) => k.trim()),
    applicationName: SITE_NAME,
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "shopping",
    formatDetection: { telephone: false, email: false, address: false },
    // grandes images et extraits complets dans Google (et ses réponses IA)
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    // codes de validation Google Search Console et Bing Webmaster Tools (Admin → Paramètres)
    verification: {
      ...(settings.googleVerification ? { google: settings.googleVerification } : {}),
      ...(settings.bingVerification ? { other: { "msvalidate.01": settings.bingVerification } } : {}),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: t("seo.home_title"),
      description,
      locale: lang === "ar" ? "ar_TN" : "fr_TN",
      images: [{ url: "/og/layeli", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", title: t("seo.home_title"), description, images: ["/og/layeli"] },
  };
}

export const viewport: Viewport = {
  themeColor: "#fff8ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, dir } = await getI18n();
  return (
    <html
      lang={lang}
      dir={dir}
      className={`${fraunces.variable} ${nunito.variable} ${cairo.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>{children}</body>
    </html>
  );
}
