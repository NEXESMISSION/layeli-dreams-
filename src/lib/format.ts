/** Prix stockés en millimes (1 DT = 1000 millimes) */
export function formatPrice(millimes: number, lang: "fr" | "ar" = "fr"): string {
  const dt = millimes / 1000;
  const hasMillimes = millimes % 1000 !== 0;
  const n = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: hasMillimes ? 3 : 0,
    maximumFractionDigits: 3,
  })
    .format(dt)
    .replace(/ | /g, " ");
  return lang === "ar" ? `${n} د.ت` : `${n} DT`;
}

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
  let digits = input.replace(/[^\d+]/g, "");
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
