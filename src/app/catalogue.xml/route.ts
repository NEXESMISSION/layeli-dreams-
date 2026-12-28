import { db } from "@/lib/db";
import { storyGender } from "@/lib/catalog";
import withPicture from "@/content/catalogue.json";
import { getSettings } from "@/lib/settings";
import { SITE_NAME, SITE_URL, absUrl, dtValue } from "@/lib/site";

export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** La vraie histoire avec son titre arabe (marketing/catalogue-meta/images.py) ; le reste passe par /og. */
const picture = (id: string) => ((withPicture as string[]).includes(id) ? `/catalogue/${id}.jpg` : `/og/${id}?carre=1`);

/**
 * Le catalogue que Facebook et Instagram relisent chaque jour (Commerce Manager → flux programmé), au format RSS de Google.
 * L'identifiant de chaque produit est celui qu'envoie le pixel : Facebook peut remontrer exactement l'histoire regardée.
 */
export async function GET() {
  const [stories, s] = await Promise.all([db.story.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }), getSettings()]);
  type P = { id: string; title: string; text: string; path: string; price: number; type: string; gender?: string; ages?: string | null };
  const items: P[] = stories.map((x) =>
    x.custom
      ? { id: x.slug, title: "Histoire sur mesure, avec vos vrais visages", text: x.description, path: "/sur-mesure", price: x.price, type: "Histoire sur mesure" }
      : { id: x.slug, title: `${x.title}, livre personnalisé avec sa photo`, text: x.description, path: `/histoires/${x.slug}`, price: x.price, type: "Livre personnalisé", gender: { boy: "male", girl: "female" }[storyGender(x.slug) as string] ?? "unisex", ages: x.ageRange },
  );
  if (s.puzzlePrice > 0) items.push({ id: "puzzle-photo", title: "Puzzle photo personnalisé, 120 pièces", text: "Votre photo en puzzle de 120 pièces (20 × 29 cm), dans sa boîte. Livraison partout en Tunisie, paiement à la livraison.", path: "/puzzle", price: s.puzzlePrice, type: "Puzzle photo" });
  if (s.stickersPrice > 0) items.push({ id: "pack-stickers", title: "Pack de 12 stickers avec vos photos", text: "12 stickers découpés, faits avec vos photos et vos mots. Livraison partout en Tunisie, paiement à la livraison.", path: "/stickers", price: s.stickersPrice, type: "Stickers" });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
<title>${SITE_NAME}</title><link>${SITE_URL}</link><description>Livres personnalisés, puzzles et stickers avec vos photos, en Tunisie</description>
${items
  .map(
    (p) => `<item><g:id>${esc(p.id)}</g:id><g:title>${esc(p.title.slice(0, 150))}</g:title><g:description>${esc(p.text.slice(0, 4900))}</g:description><g:link>${esc(absUrl(p.path))}</g:link><g:image_link>${esc(absUrl(picture(p.id)))}</g:image_link><g:availability>in stock</g:availability><g:condition>new</g:condition><g:price>${Number(dtValue(p.price)).toFixed(3)} TND</g:price><g:brand>${SITE_NAME}</g:brand><g:product_type>${esc(p.type)}</g:product_type><g:identifier_exists>no</g:identifier_exists>${p.gender ? `<g:gender>${p.gender}</g:gender><g:age_group>kids</g:age_group>` : ""}<g:shipping><g:country>TN</g:country><g:price>${Number(dtValue(p.price >= s.freeDeliveryFrom && s.freeDeliveryFrom > 0 ? 0 : s.deliveryFee)).toFixed(3)} TND</g:price></g:shipping></item>`,
  )
  .join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=600" } });
}
