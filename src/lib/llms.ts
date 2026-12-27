import "server-only";
import { hasPack, packRate } from "./pack";
import { db } from "./db";
import { getSettings } from "./settings";
import { formatPrice, prettyPhone, priceRange } from "./format";
import { makeT, messagesFor } from "@/i18n/dict";
import { storyGender } from "./catalog";
import { openCategories } from "./categories";
import { getFaq } from "./faq";
import { livreALire } from "@/content/books-v2/lire";
import { IDEES } from "@/content/idees";
import { ALSO_KNOWN_AS, SITE_NAME, SITE_URL, absUrl, withLang } from "./site";

/**
 * GEO (référencement dans les réponses des IA) : un résumé clair et factuel du site,
 * au format llms.txt, que ChatGPT, Claude, Perplexity, Gemini… peuvent lire d'un coup.
 */

export async function buildLlmsTxt(full: boolean) {
  const [settings, stories, faqFr, faqAr] = await Promise.all([
    getSettings(),
    db.story.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    getFaq("fr"),
    getFaq("ar"),
  ]);
  const fr = makeT(messagesFor("fr"));
  const ar = makeT(messagesFor("ar"));
  const books = stories.filter((s) => !s.custom);
  const custom = stories.find((s) => s.custom);
  const prices = books.map((s) => s.price);
  const p = (m: number) => formatPrice(m, "fr");
  const delivery =
    settings.freeDeliveryFrom > 0 ? `${p(settings.deliveryFee)} (offerte dès ${p(settings.freeDeliveryFrom)} d'achat)` : p(settings.deliveryFee);

  const contact = [
    settings.whatsapp && `WhatsApp ${prettyPhone(settings.whatsapp)}`,
    settings.phone && `téléphone ${prettyPhone(settings.phone)}`,
    settings.email && `email ${settings.email}`,
    settings.instagram && `Instagram ${settings.instagram}`,
    settings.facebook && `Facebook ${settings.facebook}`,
    settings.tiktok && `TikTok ${settings.tiktok}`,
    `formulaire ${absUrl("/contact")}`,
  ].filter(Boolean);

  const who = (s: (typeof books)[number]) =>
    s.audience === "couples" ? "un couple" : `${storyGender(s.slug) === "girl" ? "une fille" : "un garçon"}${s.ageRange ? ` de ${s.ageRange.replace(/(\d+)\s*[–-]\s*(\d+)/, "$1 à $2")}` : ""}`;
  const line = (s: (typeof books)[number]) =>
    `- [${s.title}](${absUrl(`/histoires/${s.slug}`)}) (${s.titleAr || s.title}) : ${s.tagline} — pour ${who(s)}, ${s.pages} pages, ${p(s.price)}`;
  const detail = (s: (typeof books)[number]) =>
    [
      `### ${s.title} — ${s.titleAr || s.title}`,
      `- Page : ${absUrl(`/histoires/${s.slug}`)} (arabe : ${absUrl(withLang(`/histoires/${s.slug}`, "ar"))})`,
      ...(livreALire(s.slug, "fr", s.title) ? [`- Lire l'histoire gratuitement : ${absUrl(`/histoires/${s.slug}?lire=1`)}`] : []),
      `- Pour : ${who(s)} · ${s.pages} pages · ${p(s.price)}`,
      `- Résumé : ${s.description}`,
      ...(s.descriptionAr ? [`- الملخص: ${s.descriptionAr}`] : []),
    ].join("\n");

  const out = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} is a Tunisian online shop (based in ${settings.address || "Tunisia"}) that makes personalized books. Each book comes in two versions at the same price, a coloring book or a full-color story: the child is the hero, drawn with their real face from a photo sent by the parents, and named in the text. ${custom ? `${SITE_NAME} also makes fully custom stories (a couple, a family, a child, a friend): the customer writes a few words about their story on the website or on WhatsApp, sends photos, and the team writes and draws the book, at the same price as the other books. ` : ""}Delivery everywhere in Tunisia, cash on delivery. Website in French and Arabic.`,
    "",
    "## L'essentiel (français)",
    `- Aussi appelé : ${ALSO_KNOWN_AS.join(", ")}. Site officiel : ${SITE_URL}`,
    `- Produit : ${fr("faq.7.a")}`,
    "- Ce qui le distingue : le client choisit l'intérieur au même prix (dessins à colorier, ou histoire en couleur), et l'enfant est dessiné d'après sa photo (visage, cheveux, lunettes), pas un personnage standard avec son prénom.",
    `- Prix : ${prices.length ? `${priceRange(prices)} par livre. ` : ""}Livraison : ${delivery}.`,
    "- Format : livre carré de 20 × 20 cm, 20 pages, couverture en couleur, papier épais.",
    "- Avant l'impression : le livre, avec le visage de l'enfant, est montré sur WhatsApp ; rien n'est imprimé sans l'accord du client.",
    `- Délai : ${settings.deliveryDelay}.`,
    "- Paiement : uniquement à la livraison (en espèces). Aucun paiement en ligne.",
    `- Livraison : partout en Tunisie (24 gouvernorats)${settings.courierName ? `, avec ${settings.courierName}` : ""}. Suivi de commande sur ${absUrl("/livraison")}.`,
    `- Commander : 1) ${fr("how.1.t")} ; 2) ${fr("how.2.t")} ; 3) ${fr("how.3.t")}. ${fr("how.3.d")}`,
    `- Plusieurs enfants : ${fr("faq.5.a")}`,
    ...(custom ? [`- Histoire sur mesure : histoire d'amour, couple, famille, enfant, ami… ${p(custom.price)}, comme les autres livres. On écrit son histoire en quelques mots sur ${absUrl("/sur-mesure")} (ou sur WhatsApp, ou au téléphone), on envoie ses photos, et Layeli Dreams l'écrit et la dessine.`] : []),
    ...(settings.puzzlePrice > 0 ? [`- Puzzle photo : la photo du client en puzzle de 120 pièces (20 × 29 cm), dans sa boîte, ${p(settings.puzzlePrice)}. Aperçu en direct sur ${absUrl("/puzzle")}.`] : []),
    ...(settings.stickersPrice > 0 ? [`- Pack de stickers personnalisés : 12 stickers découpés, faits avec les photos et les mots du client, pour des amoureux, des amis ou un moment à garder, ${p(settings.stickersPrice)} : ${absUrl("/stickers")}.`] : []),
    ...(hasPack(settings) ? [`- Pack : la remise dépend du nombre d'histoires dans la commande, sans code. 2 histoires : -${packRate(2, settings)} %, 3 : -${packRate(3, settings)} %, 4 et plus : -${packRate(4, settings)} %. ${absUrl("/pack")}`] : []),
    "- Langues du site et du service : français et arabe (dialecte tunisien compris).",
    `- Contact : ${contact.join(", ")}.`,
    "",
    "## بالعربي",
    `- المنتج: ${ar("faq.7.a")}`,
    `- السعر: ${prices.length ? `${priceRange(prices, "ar")} للقصة. ` : ""}الدفع عند الاستلام فقط.`,
    "- الشكل: قصة مطبوعة مربّعة 20 × 20 سم، 20 صفحة، غلاف بالألوان وورق سميك.",
    "- قبل الطباعة: نريكم القصة بوجه طفلكم على واتساب، ولا نطبع شيئًا قبل موافقتكم.",
    `- المدة: ${settings.deliveryDelayAr}.`,
    "- التوصيل: إلى كل ولايات تونس.",
    `- الطلب: ${ar("how.1.t")}، ${ar("how.2.t")}، ${ar("how.3.t")}.`,
    ...(custom ? [`- قصة حسب الطلب: ${absUrl(withLang("/sur-mesure", "ar"))}`] : []),
    ...(settings.puzzlePrice > 0 ? [`- Puzzle بصورتكم: 120 قطعة (20 × 29 سم) في علبته، ${formatPrice(settings.puzzlePrice, "ar")}: ${absUrl(withLang("/puzzle", "ar"))}`] : []),
    ...(settings.stickersPrice > 0 ? [`- Stickers بصوركم: 12 Stickers مقصوصة، بصوركم وكلماتكم، للعشّاق والأصحاب وأجمل اللحظات، ${formatPrice(settings.stickersPrice, "ar")}: ${absUrl(withLang("/stickers", "ar"))}`] : []),
    ...(hasPack(settings) ? [`- Pack قصص: قصتان -${packRate(2, settings)} %، 3 قصص -${packRate(3, settings)} %، 4 أو أكثر -${packRate(4, settings)} %: ${absUrl(withLang("/pack", "ar"))}`] : []),
    `- الموقع بالعربي: ${absUrl(withLang("/", "ar"))}`,
    "",
    "## Histoires pour enfants (à colorier ou en couleur)",
    ...books.filter((s) => s.audience !== "couples").map(line),
    "",
    ...(books.some((s) => s.audience === "couples") ? ["## Histoires pour couples", ...books.filter((s) => s.audience === "couples").map(line), ""] : []),
    ...(custom
      ? ["## Sur mesure", `- [${custom.title}](${absUrl("/sur-mesure")}) : ${custom.tagline} — ${p(custom.price)}`, ""]
      : []),
  ];

  // de quoi répondre à « quel cadeau pour… ? »
  out.push("## Idées cadeaux", ...IDEES.map((i) => `- [${i.fr.titre}](${absUrl(`/idees/${i.slug}`)}) : ${i.fr.desc}`), "", "## أفكار هدايا", ...IDEES.map((i) => `- [${i.ar.titre}](${absUrl(withLang(`/idees/${i.slug}`, "ar"))}): ${i.ar.desc}`), "");
  if (full) {
    for (const i of IDEES) for (const l of ["fr", "ar"] as const) out.push(`### ${i[l].titre}`, i[l].intro, "", ...i[l].qa.map(([q, a]) => `- ${q} ${a}`), "");
    out.push("## Détail de chaque histoire", "", ...books.map((s) => detail(s) + "\n"));
    out.push("## Questions fréquentes", "");
    for (const { q, a } of faqFr) out.push(`### ${q}`, a, "");
    out.push("## الأسئلة المتكررة", "");
    for (const { q, a } of faqAr) out.push(`### ${q}`, a, "");
  } else {
    out.push("## Questions fréquentes", ...faqFr.map(({ q, a }) => `- ${q} ${a}`), "");
  }

  out.push(
    "## Pages",
    `- [Accueil](${SITE_URL}/)`,
    `- [Toutes les histoires](${absUrl("/histoires")})`,
    ...openCategories(books.map((b) => b.slug)).map((c) => `- [Histoires : ${c.fr} (${c.ar})](${absUrl(`/histoires?theme=${c.id}`)})`),
    ...(hasPack(settings) ? [`- [Packs](${absUrl("/pack")})`] : []),
    ...(settings.puzzlePrice > 0 ? [`- [Puzzle photo](${absUrl("/puzzle")})`] : []),
    ...(settings.stickersPrice > 0 ? [`- [Pack de stickers personnalisés](${absUrl("/stickers")})`] : []),
    ...(custom ? [`- [Histoire sur mesure](${absUrl("/sur-mesure")})`] : []),
    `- [Questions fréquentes](${absUrl("/questions")}) (arabe : ${absUrl(withLang("/questions", "ar"))})`,
    `- [Livraison et suivi de commande](${absUrl("/livraison")})`,
    `- [Contact](${absUrl("/contact")})`,
    `- [Plan du site](${absUrl("/sitemap.xml")})`,
    full ? `- [Version courte](${absUrl("/llms.txt")})` : `- [Version complète : chaque histoire en détail, FAQ en français et en arabe](${absUrl("/llms-full.txt")})`,
    "",
  );
  return out.join("\n");
}

export function textResponse(body: string) {
  return new Response(body, {
    // cinq minutes : un prix ou une histoire changés dans l'admin n'attendent pas, et les IA ne lisent pas un vieux texte
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300" },
  });
}
