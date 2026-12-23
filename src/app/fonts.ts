import { Fraunces, Nunito, Tajawal } from "next/font/google";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"], preload: false });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });
// La police arabe du site (titres et texte). Pour en changer : cette ligne suffit.
// 3 graisses suffisent : le navigateur prend la plus proche pour les autres. Les lettres latines ne se chargent que si la page en a.
const arabic = Tajawal({ subsets: ["arabic"], weight: ["500", "700", "800"], variable: "--font-arabic", display: "swap" });

/** Les trois polices, à poser sur <html> */
export const FONTS = `${fraunces.variable} ${nunito.variable} ${arabic.variable}`;
