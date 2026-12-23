import type { Metadata, Viewport } from "next";
import { FONTS } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin Layeli" },
  robots: { index: false, follow: false },
  // posée sur l'écran d'accueil d'un téléphone, l'admin devient une appli à part (et peut recevoir les alertes sur iPhone)
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Layeli Admin", statusBarStyle: "default" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

/** L'admin : toujours en français, de gauche à droite */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr" className={FONTS}>
      <body>{children}</body>
    </html>
  );
}
