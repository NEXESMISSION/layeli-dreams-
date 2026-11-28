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
        title: { default: "Layeli Dreams — قصص للقراءة والتلوين بوجه طفلكم", template: "%s · Layeli Dreams" },
        description: "أرسلوا صورة ونحن نصنع كتابًا هو في نفس الوقت قصة وكتاب تلوين، بوجه طفلكم أو وجهيكما. وقصص حسب الطلب. توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
      }
    : {
        title: { default: "Layeli Dreams — Histoires à lire et à colorier, avec le visage de votre enfant", template: "%s · Layeli Dreams" },
        description:
          "Envoyez une photo : nous créons un livre qui est à la fois une histoire et un livre de coloriage, avec le visage de votre enfant ou de votre couple. Et des histoires sur mesure. Livraison partout en Tunisie, paiement à la livraison.",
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
