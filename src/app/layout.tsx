import type { Metadata, Viewport } from "next";
import { Cairo, Fraunces, Nunito } from "next/font/google";
import { getI18n } from "@/i18n/server";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["SOFT", "opsz"] });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
// Police arabe recommandée par l'identité de marque : Cairo (titres et texte)
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getI18n();
  return lang === "ar"
    ? {
        title: { default: "Layeli Dreams — قصص مخصّصة للأطفال والأزواج", template: "%s · Layeli Dreams" },
        description: "أرسلوا صورة ونحن نصنع قصة مصوّرة فريدة يكون فيها طفلكم أو أنتما الأبطال. توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
      }
    : {
        title: { default: "Layeli Dreams — Histoires personnalisées pour enfants et couples", template: "%s · Layeli Dreams" },
        description:
          "Envoyez une photo, nous créons une histoire illustrée unique où votre enfant ou votre couple est le héros. Livraison partout en Tunisie, paiement à la livraison.",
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
