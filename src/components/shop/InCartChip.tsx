"use client";

import { useShop } from "./ShopProvider";
import { BrandIcon } from "@/components/icons";

/** Rappel « Déjà 2 livres dans votre panier » (ouvre le panier) */
export function InCartChip() {
  const { ready, count, t, openDrawer } = useShop();
  if (!ready || count === 0) return null;
  return (
    <button type="button" onClick={openDrawer} className="chip bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">
      <BrandIcon name="bag" className="size-5" /> {t("story.in_cart", { n: count })}
    </button>
  );
}
