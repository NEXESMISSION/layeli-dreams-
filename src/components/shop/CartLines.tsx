"use client";

import Link from "next/link";
import { Pencil, X } from "lucide-react";
import { useShop, itemTitle, itemHeroes, itemEditHref, type CartItem } from "./ShopProvider";
import { BookCover } from "./BookCover";
import { isBook } from "@/lib/constants";
import { cn } from "@/lib/format";
import { Pic } from "@/components/Pic";

/** Un article de la commande : sa couverture (elle porte déjà le prénom), pour qui, le prix. On touche la ligne pour la modifier, la croix la retire. */
export function CartLine({ item, index, highlight = false, onRemove }: { item: CartItem; index: number; highlight?: boolean; onRemove: () => void }) {
  const { t, lang, price } = useShop();
  const heroes = itemHeroes(item);
  const book = isBook(item.audience), stickers = item.audience === "stickers";
  const title = itemTitle(item, lang);
  // une histoire : « Pour Adam · à colorier » ; un puzzle : le prénom sur la boîte ; des stickers : le pack choisi
  const detail = book ? `${t("cart.for", { name: heroes })} · ${t(`in.${item.personalization.inside ?? "coloring"}_line`)}${item.personalization.lang ? ` · ${t(`lg.${item.personalization.lang}_line`)}` : ""}` : [t(stickers ? "st.pieces" : "pz.pieces"), stickers ? item.personalization.pack && t(`st.${item.personalization.pack}`) : heroes].filter(Boolean).join(" · ");
  return (
    <li id={`cart-item-${index}`} className={cn("flex items-center gap-2 py-2.5 first:pt-0 last:pb-0", highlight && "attention rounded-2xl ring-2 ring-coral-400")}>
      <Link href={itemEditHref(item)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl">
        <span className="size-[68px] shrink-0 overflow-hidden rounded-2xl bg-night-50">
          {book ? (
            <BookCover slug={item.slug} lang={lang} title={title} name={heroes} forLabel="" gender={item.personalization.gender} coverUrl={item.coverUrl} sizes="133px" bare />
          ) : (
            <Pic url={item.photos[0]?.thumb || item.coverUrl} sizes="133px" alt="" className="size-full object-cover" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] leading-snug font-extrabold text-balance">{title}</span>
          <span className="block text-[13.5px] leading-snug text-muted [overflow-wrap:anywhere]">{detail}</span>
          <span className="mt-0.5 flex items-center gap-3 text-[15px] font-extrabold whitespace-nowrap">
            <span>
              {item.quantity > 1 && <span dir="ltr" className="me-1 text-muted">{item.quantity} ×</span>}
              {price(item.unitPrice * item.quantity)}
            </span>
            <span className="flex items-center gap-1 text-[13px] font-bold text-night-700"><Pencil className="size-3" /> {t("common.edit")}</span>
          </span>
        </span>
      </Link>
      <button type="button" onClick={onRemove} aria-label={`${t("cart.remove")} : ${title}`} className="-me-2 flex size-11 shrink-0 items-center justify-center rounded-full text-ink/45 transition hover:bg-coral-50 hover:text-coral-600">
        <X className="size-5" />
      </button>
    </li>
  );
}

/** Ce qu'elle gagne, la livraison et le total, juste au-dessus du bouton */
export function CartTotals({ className = "" }: { className?: string }) {
  const { discount, stories, deliveryFee, total, t, price } = useShop();
  const [amount, unit] = price(discount).split(/\u00a0(?=\D)/);
  return (
    <dl className={cn("space-y-1.5", className)}>
      {discount > 0 && (
        <div className="flex justify-between text-[15px] font-extrabold text-emerald-700">
          <dt>{stories > 1 ? t("cart.pack_n", { n: stories }) : t("cart.pack")}</dt>
          {/* « -12 » reste collé dans le bon sens, même en arabe */}
          <dd><bdi dir="ltr">-{amount}</bdi>&nbsp;{unit}</dd>
        </div>
      )}
      <div className="flex justify-between text-[15px] text-muted">
        <dt>{t("cart.delivery")}</dt>
        <dd className={cn("font-semibold", deliveryFee ? "text-ink" : "font-extrabold text-emerald-700")}>{deliveryFee === 0 ? t("cart.free") : price(deliveryFee)}</dd>
      </div>
      <div className="flex items-baseline justify-between text-[20px] font-extrabold">
        <dt>{t("cart.total")}</dt>
        <dd>{price(total)}</dd>
      </div>
    </dl>
  );
}
