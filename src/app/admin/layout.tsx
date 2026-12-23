import type { Metadata, Viewport } from "next";
import { FONTS } from "../fonts";
import "../globals.css";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin Layeli" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** L'admin : toujours en français, de gauche à droite */
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" dir="ltr" className={FONTS}>
      <body>{children}</body>
    </html>
  );
}
