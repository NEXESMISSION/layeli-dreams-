"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import { useShop, itemTitle, itemHeroes, itemEditHref, type CartItem } from "./ShopProvider";
import { isBook } from "@/lib/constants";
import { cn } from "@/lib/format";
import { BrandIcon } from "@/components/icons";
import { Pic } from "@/components/Pic";

/** Un article de la commande, sur une ligne : sa photo, pour qui, Modifier / Retirer, le prix */
export function CartLine({ item, index, highlight = false }: { item: CartItem; index: number; highlight?: boolean }) {
  const { removeItem, t, lang, price } = useShop();
  const heroes = itemHeroes(item);
  const book = isBook(item.audience), stickers = item.audience === "stickers";
  // un livre : « Pour Adam » puis l'histoire ; un puzzle : « Puzzle photo » puis le prénom sur la boîte ; des stickers : le pack choisi
  const heading = book ? t("cart.for", { name: heroes }) : itemTitle(item, lang);
  const detail = book ? itemTitle(item, lang) : [t(stickers ? "st.pieces" : "pz.pieces"), stickers ? item.personalization.pack && t(`st.${item.personalization.pack}`) : heroes].filter(Boolean).join(" · ");
  const photo = item.photos[0]?.thumb;
  const remove = () => {
    if (window.confirm(book ? t("cart.remove_confirm", { name: heroes }) : t(stickers ? "cart.remove_stickers" : "cart.remove_puzzle"))) removeItem(item.lineId);
  };

  return (
    <li id={`cart-item-${index}`} className={cn("flex items-center gap-3 py-3 first:pt-0", highlight && "attention rounded-2xl ring-2 ring-coral-400")}>
      <div className="relative shrink-0">
        <Pic url={photo || item.coverUrl} sizes="53px" alt="" className="size-14 rounded-xl object-cover" />
        {photo && (
          <Pic url={item.coverUrl} sizes="24px" alt="" className={cn("absolute -end-1.5 -bottom-1.5 rounded object-cover shadow-soft ring-2 ring-white", "size-6")} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] leading-tight font-extrabold [overflow-wrap:anywhere] rtl:leading-normal">{heading}</p>
        <p className="text-[13.5px] leading-snug text-muted">{detail}</p>
        <div className="mt-1 flex items-center gap-3.5 text-[13px] font-bold">
          <Link href={itemEditHref(item)} className="relative inline-flex items-center gap-1 text-night-700 after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-['']">
            <Pencil className="size-3" /> {t("common.edit")}
          </Link>
          <button type="button" onClick={remove} className="relative inline-flex items-center gap-1 text-muted after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] hover:text-coral-600">
            <Trash2 className="size-3" /> {t("cart.remove")}
          </button>
        </div>
      </div>
      <p className="shrink-0 self-start pt-0.5 text-[15px] font-extrabold">
        {item.quantity > 1 && <span dir="ltr" className="me-1.5 text-muted">{item.quantity} ×</span>}
        {price(item.unitPrice)}
      </p>
    </li>
  );
}

/** La livraison et le total, juste au-dessus du bouton */
export function CartTotals({ className = "" }: { className?: string }) {
  const { subtotal, deliveryFee, total, settings, t, price } = useShop();
  const missing = settings.freeDeliveryFrom > 0 ? settings.freeDeliveryFrom - subtotal : 0;
  // on n'en parle que si un seul livre de plus suffit
  const near = missing > 0 && missing <= 60_000;
  return (
    <div className={className}>
      <dl className="space-y-1.5">
        <div className="flex justify-between text-[15px] text-muted">
          <dt>{t("cart.delivery")}</dt>
          <dd className="font-semibold text-ink">{deliveryFee === 0 ? t("cart.free") : price(deliveryFee)}</dd>
        </div>
        <div className="flex justify-between text-[18px] font-extrabold">
          <dt>{t("cart.total")}</dt>
          <dd>{price(total)}</dd>
        </div>
      </dl>
      {near && (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-night-700">
          <BrandIcon name="van" className="size-6" /> {t("cart.free_left", { price: price(missing) })}
        </p>
      )}
    </div>
  );
}
