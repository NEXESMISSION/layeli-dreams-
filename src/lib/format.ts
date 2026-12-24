/**
 * Prix stockés en millimes (1 DT = 1000 millimes) : « 59,900 DT », « 1 250 DT ». Espaces insécables, le prix ne se coupe jamais en deux lignes.
 * Écrit à la main exprès : Intl.NumberFormat fige un téléphone faible une demi-seconde la première fois, et il y a un prix sur chaque page.
 */
export function formatPrice(millimes: number, lang: "fr" | "ar" = "fr"): string {
  const m = Math.abs(Math.round(millimes)), reste = m % 1000;
  const dt = String((m - reste) / 1000).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
  return `${millimes < 0 ? "-" : ""}${dt}${reste ? `,${String(reste).padStart(3, "0")}` : ""}\u00a0${lang === "ar" ? "د.ت" : "DT"}`;
}

/** « 59,900 DT », ou « de 54,900 DT à 59,900 DT » quand les prix ne sont pas les mêmes */
export function priceRange(prices: number[], lang: "fr" | "ar" = "fr"): string {
  const [lo, hi] = [Math.min(...prices), Math.max(...prices)].map((m) => formatPrice(m, lang));
  return lo === hi ? lo : lang === "ar" ? `من ${lo} إلى ${hi}` : `de ${lo} à ${hi}`;
}

/** En français, « : ! ? » restent collés au mot d'avant et une unité à son nombre : jamais seuls au début d'une ligne */
export const frTypo = (x: string) =>
  x
    .replace(/« /g, "«\u00A0")
    .replace(/ ([»:])/g, "\u00A0$1")
    .replace(/ ([!?;])/g, "\u202F$1")
    // « Racontez-nous », « sont-elles », « 24 à 72 » : jamais coupés
    .replace(/(\p{L})-(?=(?:t-)?(?:elles?|ils?|nous|vous|je|tu|on|ce|moi|les?|la)(?!\p{L}))/gu, "$1-\u2060")
    .replace(/(\d) à (?=\d)/g, "$1\u00A0à\u00A0")
    .replace(/(\d) × (?=\d)/g, "$1\u00A0×\u00A0")
    .replace(/(\d) (?=(?:h|cm|pages|jours|pièces|ans)\b)/g, "$1\u00A0");

/** Pareil en arabe : un nombre ne reste jamais seul au bout d'une ligne */
export const arTypo = (x: string) =>
  x.replace(/(\d) × (?=\d)/g, "$1\u00A0×\u00A0").replace(/(\d) إلى (?=\d)/g, "$1\u00A0إلى\u00A0").replace(/(\d|\{n\}) (?=(?:صفحة|سم|قطعة|أيام|ساعة|سنوات))/g, "$1\u00A0");

export function dtToMillimes(value: string | number): number {
  const n = typeof value === "number" ? value : Number(String(value).replace(",", ".").trim());
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 1000);
}

export function millimesToDt(millimes: number): string {
  return (millimes / 1000).toFixed(3).replace(/\.?0+$/, "");
}

export function formatDate(d: Date | string, withTime = true, lang: "fr" | "ar" = "fr"): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-TN-u-nu-latn" : "fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Tunis",
  }).format(date);
}

export function timeAgo(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const s = Math.round((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "à l'instant";
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const days = Math.round(h / 24);
  if (days < 30) return `il y a ${days} j`;
  return formatDate(date, false);
}

/** Numéro tunisien : 8 chiffres, préfixe +216 / 00216 accepté */
export function normalizeTnPhone(input: string): string | null {
  // clavier arabe : ٢٢ ١٢٣ ٤٥٦
  let digits = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[^\d+]/g, "");
  if (digits.startsWith("+216")) digits = digits.slice(4);
  else if (digits.startsWith("00216")) digits = digits.slice(5);
  else if (digits.startsWith("216") && digits.length === 11) digits = digits.slice(3);
  digits = digits.replace(/\D/g, "");
  if (!/^[2-9]\d{7}$/.test(digits)) return null;
  return digits;
}

export function prettyPhone(p: string): string {
  return p.length === 8 ? `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5)}` : p;
}

/** Lien WhatsApp (numéro tunisien de 8 chiffres ou international) */
export function whatsappLink(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const intl = digits.length === 8 ? `216${digits}` : digits;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `tel:${digits.length === 8 ? `+216${digits}` : `+${digits}`}`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
