import "server-only";
import { db } from "./db";
import { formatPrice, priceRange } from "./format";
import { packRate } from "./pack";
import { getSettings } from "./settings";
import { makeT, messagesFor, type Lang } from "@/i18n/dict";

/** L'ordre des questions, de la plus posée à la moins posée */
const ORDER = [7, 9, 1, 8, 10, 2, 3, 4, 11, 5, 12, 6];

/** Les questions et leurs réponses, avec les vrais prix (base et Paramètres) */
export async function getFaq(lang: Lang) {
  const [settings, stories] = await Promise.all([getSettings(), db.story.findMany({ where: { active: true }, select: { price: true, custom: true } })]);
  const t = makeT(messagesFor(lang));
  const prices = stories.filter((s) => !s.custom).map((s) => s.price);
  const custom = stories.find((s) => s.custom)?.price;
  const p = (m: number) => formatPrice(m, lang);
  const packs = [2, 3, 4].map((n) => [n, packRate(n, settings)]).filter(([, rate]) => rate > 0);
  const cost = () =>
    [
      t("faq.9.a", { price: priceRange(prices, lang), fee: p(settings.deliveryFee) }),
      settings.freeDeliveryFrom > 0 && t("faq.9.free", { free: p(settings.freeDeliveryFrom) }),
      packs.length > 0 && t("faq.9.pack", { list: packs.map(([n, rate]) => `${t(n === 4 ? "pk.four" : "pk.stories", { n })} -${rate} %`).join(lang === "ar" ? "، " : ", ") }),
      custom && t("faq.9.custom", { custom: p(custom) }),
    ]
      .filter(Boolean)
      .join(" ");
  return ORDER.filter((n) => (n !== 9 || prices.length > 0) && (n !== 12 || custom)).map((n) => ({ n, q: t(`faq.${n}.q`), a: n === 9 ? cost() : t(`faq.${n}.a`) }));
}
