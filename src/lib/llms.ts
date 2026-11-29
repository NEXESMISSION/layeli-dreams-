import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { formatPrice, prettyPhone } from "./format";
import { makeT, messagesFor } from "@/i18n/dict";
import { SITE_NAME, SITE_URL, absUrl, withLang } from "./site";

/**
 * GEO (référencement dans les réponses des IA) : un résumé clair et factuel du site,
 * au format llms.txt, que ChatGPT, Claude, Perplexity, Gemini… peuvent lire d'un coup.
 */
const FAQ = [7, 1, 2, 3, 4, 5, 6];

export async function buildLlmsTxt(full: boolean) {
  const [settings, stories] = await Promise.all([
    getSettings(),
    db.story.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const fr = makeT(messagesFor("fr"));
  const ar = makeT(messagesFor("ar"));
  const books = stories.filter((s) => !s.custom);
  const custom = stories.find((s) => s.custom);
  const prices = books.map((s) => s.price);
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const p = (m: number) => formatPrice(m, "fr");
  const delivery =
    settings.freeDeliveryFrom > 0 ? `${p(settings.deliveryFee)} (offerte dès ${p(settings.freeDeliveryFrom)} d'achat)` : p(settings.deliveryFee);

  const contact = [
    settings.whatsapp && `WhatsApp ${prettyPhone(settings.whatsapp)}`,
    settings.phone && `téléphone ${prettyPhone(settings.phone)}`,
    settings.email && `email ${settings.email}`,
    settings.instagram && `Instagram ${settings.instagram}`,
    settings.facebook && `Facebook ${settings.facebook}`,
    `formulaire ${absUrl("/contact")}`,
  ].filter(Boolean);

  const line = (s: (typeof books)[number]) => {
    const who = s.audience === "couples" ? "couples" : `enfants${s.ageRange ? ` de ${s.ageRange}` : ""}`;
    return `- [${s.title}](${absUrl(`/histoires/${s.slug}`)}) (${s.titleAr || s.title}) : ${s.tagline} — pour ${who}, ${s.pages} pages, ${p(s.price)}`;
  };
  const detail = (s: (typeof books)[number]) =>
    [
      `### ${s.title} — ${s.titleAr || s.title}`,
      `- Page : ${absUrl(`/histoires/${s.slug}`)} (arabe : ${absUrl(withLang(`/histoires/${s.slug}`, "ar"))})`,
      `- Lire l'histoire gratuitement : ${absUrl(`/histoires/${s.slug}/lire`)}`,
      `- Pour : ${s.audience === "couples" ? "couples" : `enfants${s.ageRange ? ` de ${s.ageRange}` : ""}`} · ${s.pages} pages · ${p(s.price)}`,
      `- Résumé : ${s.description}`,
      ...(s.descriptionAr ? [`- الملخص: ${s.descriptionAr}`] : []),
    ].join("\n");

  const out = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} is a Tunisian online shop (based in ${settings.address || "Tunisia"}) that makes personalized books. Each children's book is both a story and a coloring book: the child is the hero, drawn with their real face from a photo sent by the parents, and named in the text. ${SITE_NAME} also makes personalized books for couples and fully custom stories, written together with the customer on WhatsApp or by phone. Delivery everywhere in Tunisia, cash on delivery. Website in French and Arabic.`,
    "",
    "## L'essentiel (français)",
    `- Produit : ${fr("faq.7.a")}`,
    `- Prix : de ${p(min)} à ${p(max)} par livre. Livraison : ${delivery}.`,
    "- Format : livre A4 à l'italienne d'environ 20 pages, couverture en couleur, papier épais qui supporte les feutres, livré avec 6 crayons de couleur offerts.",
    "- Aperçu avant impression : la couverture avec le visage de l'enfant est envoyée sur WhatsApp ; rien n'est imprimé sans l'accord de la cliente.",
    `- Délai : ${settings.deliveryDelay}.`,
    "- Paiement : uniquement à la livraison (en espèces). Aucun paiement en ligne.",
    `- Livraison : partout en Tunisie (24 gouvernorats)${settings.courierName ? `, avec ${settings.courierName}` : ""}. Suivi de commande sur ${absUrl("/livraison")}.`,
    `- Commander : 1) ${fr("how.1.t")} ; 2) ${fr("how.2.t")} ; 3) ${fr("how.3.t")}. ${fr("how.3.d")}`,
    `- Plusieurs enfants : ${fr("faq.5.a")}`,
    `- Histoire sur mesure : histoire d'amour, couple, famille, enfant, ami… On indique pour qui sur ${absUrl("/sur-mesure")}, puis on continue sur WhatsApp ou au téléphone.`,
    "- Langues du site et du service : français et arabe (dialecte tunisien compris).",
    `- Contact : ${contact.join(", ")}.`,
    "",
    "## بالعربي",
    `- المنتج: ${ar("faq.7.a")}`,
    `- السعر: من ${formatPrice(min, "ar")} إلى ${formatPrice(max, "ar")} للكتاب. الدفع عند الاستلام فقط.`,
    "- الشكل: كتاب A4 بالعرض من حوالي 20 صفحة، غلاف بالألوان وورق سميك، مع 6 أقلام تلوين هدية.",
    "- لمحة قبل الطباعة: نرسل الغلاف بوجه الطفل على واتساب ولا نطبع قبل موافقة الحريفة.",
    `- المدة: ${settings.deliveryDelayAr}.`,
    "- التوصيل: إلى كل ولايات تونس.",
    `- الطلب: ${ar("how.1.t")}، ${ar("how.2.t")}، ${ar("how.3.t")}.`,
    `- قصة حسب الطلب: ${absUrl(withLang("/sur-mesure", "ar"))}`,
    `- الموقع بالعربي: ${absUrl(withLang("/", "ar"))}`,
    "",
    "## Histoires pour enfants (histoire + coloriage)",
    ...books.filter((s) => s.audience !== "couples").map(line),
    "",
    "## Histoires pour couples",
    ...books.filter((s) => s.audience === "couples").map(line),
    "",
    ...(custom
      ? ["## Sur mesure", `- [${custom.title}](${absUrl("/sur-mesure")}) : ${custom.tagline} — à partir de ${p(custom.price)}`, ""]
      : []),
  ];

  if (full) {
    out.push("## Détail de chaque histoire", "", ...books.map((s) => detail(s) + "\n"));
    out.push("## Questions fréquentes", "");
    for (const n of FAQ) out.push(`### ${fr(`faq.${n}.q`)}`, fr(`faq.${n}.a`), "");
    out.push("## الأسئلة المتكررة", "");
    for (const n of FAQ) out.push(`### ${ar(`faq.${n}.q`)}`, ar(`faq.${n}.a`), "");
  } else {
    out.push("## Questions fréquentes", ...FAQ.map((n) => `- ${fr(`faq.${n}.q`)} ${fr(`faq.${n}.a`)}`), "");
  }

  out.push(
    "## Pages",
    `- [Accueil](${SITE_URL}/)`,
    `- [Toutes les histoires](${absUrl("/histoires")})`,
    `- [Histoire sur mesure](${absUrl("/sur-mesure")})`,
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
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
