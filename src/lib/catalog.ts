import { db } from "@/lib/db";

/**
 * Y a-t-il au moins une histoire pour couples en ligne ?
 * Sinon le site cache tout ce qui mène aux couples (menu, accueil, onglet) : rien ne mène à une page vide.
 * Dès qu'une histoire couple est remise « En ligne » dans l'admin, tout réapparaît.
 */
export async function hasCouplesStories(): Promise<boolean> {
  return (await db.story.count({ where: { active: true, custom: false, audience: "couples" } })) > 0;
}
