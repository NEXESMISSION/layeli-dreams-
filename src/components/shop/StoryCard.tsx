/** "3–8 ans" → "من 3 إلى 8 سنوات" en arabe (« 3–8 » s'y lirait à l'envers) */
export function ageLabel(range: string, lang: "fr" | "ar") {
  return lang === "ar" ? range.replace(/(\d+)\s*[–-]\s*(\d+)/, "من $1 إلى $2").replace(/\s*ans?\b/i, " سنوات") : range.replace(/ (?=ans?\b)/, "\u00A0");
}
