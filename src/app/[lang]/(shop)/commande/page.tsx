import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { i18nFor, type LangProps } from "@/i18n/server";
import { PUZZLE_ID, STICKERS_ID } from "@/lib/constants";
import { db } from "@/lib/db";
import { getPackStories } from "@/lib/pack-stories";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t } = await i18nFor(params);
  return { title: t("co.title"), robots: { index: false } };
}

export default async function CheckoutPage() {
  const [stories, settings, more] = await Promise.all([
    db.story.findMany({ where: { active: true }, select: { id: true, price: true } }),
    getSettings(),
    getPackStories(),
  ]);
  // les prix du jour : un panier gardé depuis longtemps ne montre jamais un ancien total
  const prices = { ...Object.fromEntries(stories.map((s) => [s.id, s.price])), [PUZZLE_ID]: settings.puzzlePrice, [STICKERS_ID]: settings.stickersPrice };
  return <CheckoutForm prices={prices} stories={more} />;
}
