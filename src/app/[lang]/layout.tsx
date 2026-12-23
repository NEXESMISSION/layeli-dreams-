import type { Metadata, Viewport } from "next";
import { FONTS } from "../fonts";
import { i18nFor, type LangProps } from "@/i18n/server";
import { storiesAtBuild } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { shareImage } from "@/lib/share";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "../globals.css";

/** Les deux langues, prêtes dès la mise en ligne. Si la base ne répond pas à ce moment-là, chaque page se prépare à sa première visite. */
export async function generateStaticParams() {
  return (await storiesAtBuild()) ? [{ lang: "fr" }, { lang: "ar" }] : [];
}

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const [{ lang, t }, settings] = await Promise.all([i18nFor(params), getSettings()]);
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
      images: [{ url: shareImage("accueil", lang), width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", title: t("seo.home_title"), description, images: [shareImage("accueil", lang)] },
  };
}

export const viewport: Viewport = {
  themeColor: "#fff8ee",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Arrivée par une adresse avec ?lang=… (publicité, lien partagé) : le choix est enregistré par src/proxy.ts, puis ce mot quitte
 * l'adresse avant que la page démarre. Sinon, changer de langue plus loin puis revenir en arrière redemandait l'ancienne langue
 * et laissait la mauvaise page à l'écran. Les moteurs de recherche, eux, voient l'adresse telle quelle.
 */
const DROP_LANG = `(function(){try{var u=new URL(location.href),l=u.searchParams.get("lang");if(l&&document.cookie.indexOf("ld_lang="+l)>-1&&!/bot|crawl|spider|google|bing/i.test(navigator.userAgent)){u.searchParams.delete("lang");history.replaceState(history.state,"",u)}}catch(e){}})()`;

/**
 * Réseau lent : la page se voit avant de répondre. Le dernier bouton touché est retenu, puis appuyé une fois dès que la page est prête
 * (window.ldAlive, appelé par Instant.tsx) ; et un formulaire sans `action` ne recharge pas la page en effaçant ce qui est écrit.
 * Un bouton que React a déjà pris en main n'est pas retenu, sinon il partirait deux fois.
 */
const EARLY_TAPS = `(function(){var b;function s(e){e.target.hasAttribute("action")||e.preventDefault()}function c(e){var n=e.target.closest("button[type=button],form:not([action]) button");n&&setTimeout(function(){Object.keys(n).some(function(k){return k.indexOf("__react")==0})||(b=n)})}addEventListener("submit",s,true);addEventListener("click",c,true);window.ldAlive=function(){removeEventListener("submit",s,true);removeEventListener("click",c,true);setTimeout(function(){b&&b.isConnected&&b.click()},300);window.ldAlive=null}})()`;

export default async function RootLayout({ children, params }: LangProps & { children: React.ReactNode }) {
  const { lang, dir } = await i18nFor(params);
  return (
    <html lang={lang} dir={dir} className={FONTS}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: DROP_LANG + ";" + EARLY_TAPS }} />
        {children}
      </body>
    </html>
  );
}
