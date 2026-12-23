import { elide } from "@/i18n/dict";

/**
 * Texte complet des histoires (lecture / aperçu sur le site).
 *
 * Dans le texte :
 *   {name}      → prénom du héros (ou du 1er amoureux pour les couples)
 *   {partner}   → prénom du 2e amoureux (couples)
 *   [garçon|fille] → première forme pour un garçon, seconde pour une fille
 *                    ex : « prêt[|e] », « [il|elle] », « [صعد|صعدت] »
 */
export type StoryPage = { fr: string; ar: string };

export type StoryContent = {
  slug: string;
  /** Motif décoratif des pages */
  motif: "stars" | "hearts" | "bubbles" | "leaves" | "sparkles" | "clouds";
  /** Dégradé des pages d'illustration [haut, bas] */
  colors: [string, string];
  pages: StoryPage[];
};

export type Personalize = { name: string; partner?: string; gender?: "boy" | "girl" };

/** Remplace {name}, {partner} et [garçon|fille] */
export function personalize(text: string, p: Personalize): string {
  return elide(text, p.name)
    .replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, boy: string, girl: string) => (p.gender === "girl" ? girl : boy))
    .replaceAll("{name}", p.name || "…")
    .replaceAll("{partner}", p.partner || "…");
}
