import ready from "@/content/partage.json";
import type { SiteLang } from "./site";

/**
 * L'image qui s'affiche quand on partage une page (WhatsApp, Facebook, Google…).
 * Dessinées avec les vraies couvertures par design/partage/rendre.mjs, qui écrit aussi la liste de celles qui existent.
 * Une histoire qui n'a pas encore la sienne passe par /og/<histoire> : sa couverture et le logo.
 */
export const shareImage = (key: string, lang: SiteLang) => ((ready as string[]).includes(key) ? `/partage/${key}-${lang}.jpg` : `/og/${key}`);
