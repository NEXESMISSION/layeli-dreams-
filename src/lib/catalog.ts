import { db } from "@/lib/db";
import { getBook } from "@/content/books";

/**
 * Y a-t-il au moins une histoire pour couples en ligne ?
 * Sinon le site cache tout ce qui mène aux couples (menu, accueil, onglet) : rien ne mène à une page vide.
 * Dès qu'une histoire couple est remise « En ligne » dans l'admin, tout réapparaît.
 */
export async function hasCouplesStories(): Promise<boolean> {
  return (await db.story.count({ where: { active: true, custom: false, audience: "couples" } })) > 0;
}

/**
 * Pour qui est l'histoire : un garçon OU une fille (jamais les deux).
 * C'est le livre qui le dit (champ `model` dans src/content/books/<slug>.ts, « boy » par défaut).
 * Le client n'a donc plus à choisir : le héros est déjà un garçon ou une fille.
 */
export type HeroGender = "boy" | "girl";
export function storyGender(slug: string): HeroGender | null {
  const book = getBook(slug);
  return book ? (book.model ?? "boy") : null;
}
