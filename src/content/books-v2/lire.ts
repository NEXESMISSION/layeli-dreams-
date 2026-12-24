import "server-only";
import { makeT, messagesFor, type Lang } from "@/i18n/dict";
import { personalize } from "@/content/stories/types";
import empreintes from "../books-3d.json";
import { modelV2 } from ".";
import dragon from "./mon-petit-dragon.json";
import lune from "./voyage-vers-la-lune.json";

/** Texte en français et en arabe ({name} = prénom, [garçon|fille] = accord) */
type Bi = { fr: string; ar: string };
type Livre = { slug: string; /** la photo qui a servi à dessiner (null : on ne la montre pas) */ photo: string | null; pages: (Bi & { n: number })[]; /** le mot des parents */ letter: Bi; back: Bi };
const LIVRES: Livre[] = [lune, dragon];
const VERSIONS = empreintes as Record<string, Partial<Record<string, string[]>>>;

/**
 * Le livre à feuilleter en ligne (« Voir l'histoire ») : les 24 pages du livre imprimé (design/books-v2/pages-3d.py),
 * avec ce qui y est écrit pour ceux qui écoutent le site. null tant que le livre n'est pas fini.
 */
export function livreALire(slug: string, lang: Lang, titre: string) {
  const l = LIVRES.find((x) => x.slug === slug), versions = VERSIONS[slug]?.[lang], model = modelV2(slug);
  if (!l || !versions || !model) return null;
  const qui = { name: makeT(messagesFor(lang))(model === "girl" ? "reader.default_girl" : "reader.default_boy"), gender: model };
  // la couverture, la page « ce livre est à », l'histoire, le mot des parents, le dos
  const textes = [titre, "", ...l.pages.map((p) => personalize(p[lang], qui)), l.letter[lang], l.back[lang]];
  return { model, photo: l.photo, pages: versions.map((v, i) => ({ url: `/books-v2/${slug}/3d-${lang}-${String(i + 1).padStart(2, "0")}`, v, texte: textes[i] ?? "" })) };
}
