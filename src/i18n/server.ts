import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { makeT, messagesFor, type Lang } from "./dict";

export const LANG_COOKIE = "ld_lang";

/** Ce que Next donne à chaque page sous src/app/[lang]/ */
export type LangProps<P = object> = { params: Promise<{ lang: string } & P> };

/** La langue de la page qu'on prépare */
const page = cache(() => ({ lang: null as Lang | null }));

/**
 * Les textes d'une page prête d'avance. Chaque page et chaque layout commence par là : la langue vient de l'adresse interne
 * (/fr/… ou /ar/…, voir src/proxy.ts), jamais du visiteur. Sans ça, la page serait refaite à chaque clic.
 */
export async function i18nFor(params: LangProps["params"]) {
  page().lang = (await params).lang === "ar" ? "ar" : "fr";
  return getI18n();
}

/** Langue de la page en cours ; dans une action (commande, message), celle du visiteur */
export const getLang = cache(async (): Promise<Lang> => {
  const own = page().lang;
  if (own) return own;
  const h = await headers();
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c === "ar" || c === "fr") return c;
  const accept = h.get("accept-language") ?? "";
  return /^\s*ar\b/i.test(accept) ? "ar" : "fr";
});

export const getI18n = cache(async () => {
  const lang = await getLang();
  const messages = messagesFor(lang);
  return { lang, messages, t: makeT(messages), dir: lang === "ar" ? ("rtl" as const) : ("ltr" as const) };
});

/** Champs d'une histoire dans la bonne langue (français si l'arabe est vide) */
export function localizeStory<T extends { title: string; tagline: string; description: string; titleAr: string | null; taglineAr: string | null; descriptionAr: string | null }>(
  s: T,
  lang: Lang,
) {
  if (lang !== "ar") return { title: s.title, tagline: s.tagline, description: s.description };
  return { title: s.titleAr || s.title, tagline: s.taglineAr || s.tagline, description: s.descriptionAr || s.description };
}
