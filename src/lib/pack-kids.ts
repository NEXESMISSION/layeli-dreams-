import type { Inside } from "./constants";
import type { PackStory } from "./pack-stories";
import type { CartPhoto } from "@/components/shop/ShopProvider";

/**
 * Les enfants du pack : un seul, deux frères, trois cousins… Chacun a ses histoires, ses photos et son intérieur.
 * La même histoire peut être pour deux enfants : ce sont deux livres.
 */
export type Who = "boy" | "girl";
export type Kid = { id: string; gender: Who; name: string; age: string; photos: CartPhoto[]; inside: Inside; words: string | null; stories: string[] };

/** Au plus par commande : le serveur en accepte 20 avec le puzzle et les stickers */
export const MAX_STORIES = 12;
export const MAX_KIDS = 6;

const without = (k: Kid, story: string): Kid => ({ ...k, stories: k.stories.filter((s) => s !== story) });
const plus = (k: Kid, story: string): Kid => (k.stories.includes(story) ? k : { ...k, stories: [...k.stories, story] });
const change = (kids: Kid[], id: string, f: (k: Kid) => Kid) => kids.map((k) => (k.id === id ? f(k) : k));

export const countStories = (kids: Kid[]) => kids.reduce((n, k) => n + k.stories.length, 0);

const newKid = (kids: Kid[], gender: Who, stories: string[], name = ""): Kid => ({
  id: `k${Math.max(0, ...kids.map((k) => Number(k.id.slice(1)) || 0)) + 1}`,
  gender,
  name,
  age: "",
  photos: [],
  inside: "coloring",
  words: null,
  stories,
});

/** Le mur de couvertures : touchée, l'histoire va au premier enfant ; retouchée, elle s'en va de partout */
export function togglePick(kids: Kid[], story: Pick<PackStory, "id" | "gender">, name = ""): Kid[] {
  if (kids.some((k) => k.stories.includes(story.id))) return kids.map((k) => without(k, story.id)).filter((k) => k.stories.length || k.name || k.photos.length);
  if (countStories(kids) >= MAX_STORIES) return kids;
  const first = kids.find((k) => k.gender === story.gender);
  return first ? change(kids, first.id, (k) => plus(k, story.id)) : [...kids, newKid(kids, story.gender, [story.id], name)];
}

/** Un enfant de plus : son frère a plusieurs histoires ? La dernière est pour lui, elle change ça d'un appui */
export function addKid(kids: Kid[], gender: Who): Kid[] {
  const from = kids.filter((k) => k.gender === gender && k.stories.length > 1).sort((a, b) => b.stories.length - a.stories.length)[0];
  const moved = from?.stories.at(-1);
  return [...(from && moved ? change(kids, from.id, (k) => without(k, moved)) : kids), newKid(kids, gender, moved ? [moved] : [])];
}

/** On retire un enfant : ses histoires vont à son frère (ou sa sœur) s'il y en a, sinon elles partent avec lui */
export function dropKid(kids: Kid[], id: string): Kid[] {
  const gone = kids.find((k) => k.id === id), rest = kids.filter((k) => k.id !== id);
  const heir = rest.find((k) => k.gender === gone?.gender);
  return gone && heir ? change(rest, heir.id, (k) => gone.stories.filter((s) => !rest.some((r) => r.stories.includes(s))).reduce(plus, k)) : rest;
}

/** Entre frères : on touche une histoire dans la case d'un enfant, elle passe à lui ; la sienne, elle va à l'autre. Aucune ne se perd. */
export function giveStory(kids: Kid[], id: string, story: string): Kid[] {
  const kid = kids.find((k) => k.id === id);
  if (!kid) return kids;
  const others = kids.filter((k) => k.id !== id && k.gender === kid.gender), owner = others.find((k) => k.stories.includes(story));
  if (!kid.stories.includes(story)) return change(owner ? change(kids, owner.id, (k) => without(k, story)) : kids, id, (k) => plus(k, story));
  if (!owner && !others.length) return kids;
  const less = change(kids, id, (k) => without(k, story));
  return owner ? less : change(less, others[0].id, (k) => plus(k, story));
}

/** « Ajouter ou retirer » : seulement pour cet enfant ; son frère peut avoir la même */
export function toggleFor(kids: Kid[], id: string, story: string): Kid[] {
  const has = kids.find((k) => k.id === id)?.stories.includes(story);
  if (!has && countStories(kids) >= MAX_STORIES) return kids;
  return change(kids, id, (k) => (has ? without(k, story) : plus(k, story)));
}
