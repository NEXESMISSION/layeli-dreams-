import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { makeT, messagesFor, type Lang } from "./dict";

export const LANG_COOKIE = "ld_lang";

/** Langue du visiteur : ?lang= dans l'adresse, sinon choix enregistré, sinon langue du téléphone, sinon français */
export const getLang = cache(async (): Promise<Lang> => {
  const h = await headers();
  // posé par src/proxy.ts quand l'adresse contient ?lang=ar ou ?lang=fr
  const forced = h.get("x-ld-lang");
  if (forced === "ar" || forced === "fr") return forced;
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
