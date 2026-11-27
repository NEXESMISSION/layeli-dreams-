"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Minus, Pencil, Plus, ShoppingBag, Trash2, X, Truck, ArrowRight, BookPlus } from "lucide-react";
import { useShop, itemTitle, itemHeroes, type CartItem } from "./ShopProvider";
import { cn } from "@/lib/format";

/** Un livre du panier : « Livre 1 · Pour Adam » avec sa photo, Modifier / Retirer */
export function CartLine({
  item,
  index,
  highlight = false,
  showQty = true,
}: {
  item: CartItem;
  index: number;
  highlight?: boolean;
  showQty?: boolean;
}) {
  const { updateQty, removeItem, t, lang, price, closeDrawer } = useShop();
  const heroes = itemHeroes(item);
  const mainPhoto = item.photos[0]?.thumb;

  return (
    <li id={`cart-item-${index}`} className={cn("rounded-3xl bg-white p-3 ring-1 ring-ink/5", highlight && "attention ring-2 ring-coral-400")}>
      <div className="flex gap-3">
        <div className="relative shrink-0">
          {mainPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mainPhoto} alt="" className="size-[72px] rounded-2xl object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.coverUrl} alt="" className="size-[72px] rounded-2xl object-cover" />
          )}
          {mainPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.coverUrl} alt="" className="absolute -end-2 -bottom-2 h-10 w-[30px] rounded-md object-cover shadow-soft ring-2 ring-white" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold tracking-wide text-coral-600 uppercase">{t("cart.book_n", { n: index + 1 })}</p>
          <p className="truncate text-[17px] leading-tight font-extrabold">{t("cart.for", { name: heroes })}</p>
          <p className="mt-0.5 truncate text-sm text-muted">{itemTitle(item, lang)}</p>
        </div>
        <p className="shrink-0 pt-4 text-[15px] font-extrabold">{price(item.unitPrice * item.quantity)}</p>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Link
          href={`/histoires/${item.slug}?modifier=${item.lineId}`}
          onClick={closeDrawer}
          className="flex h-10 items-center gap-1.5 rounded-full bg-night-50 px-4 text-sm font-extrabold text-night-700"
        >
          <Pencil className="size-3.5" /> {t("common.edit")}
        </Link>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t("cart.remove_confirm", { name: heroes }))) removeItem(item.lineId);
          }}
          className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-muted transition hover:bg-coral-50 hover:text-coral-600"
        >
          <Trash2 className="size-3.5" /> {t("cart.remove")}
        </button>
        {showQty && (
          <div className="ms-auto flex items-center rounded-full bg-sand p-1" aria-label={t("cart.copies", { n: item.quantity })}>
            <button
              type="button"
              onClick={() => updateQty(item.lineId, item.quantity - 1)}
              disabled={item.quantity <= 1}
              className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm disabled:opacity-40"
              aria-label={t("cart.less")}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-extrabold" aria-live="polite">{item.quantity}</span>
            <button
              type="button"
              onClick={() => updateQty(item.lineId, item.quantity + 1)}
              className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm"
              aria-label={t("cart.more")}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

export function CartTotals({ className = "" }: { className?: string }) {
  const { subtotal, deliveryFee, total, settings, count, t, price } = useShop();
  const missing = settings.freeDeliveryFrom > 0 ? settings.freeDeliveryFrom - subtotal : 0;
  return (
    <div className={className}>
      {count > 0 && missing > 0 && (
        <p className="mb-3 flex items-center gap-2 rounded-2xl bg-night-50 px-3 py-2.5 text-[13px] font-semibold text-night-700">
          <Truck className="size-4 shrink-0" />
          {t("cart.free_left", { price: price(missing) })}
        </p>
      )}
      <dl className="space-y-1.5 text-[15px]">
        <div className="flex justify-between text-muted">
          <dt>{t("cart.subtotal")}</dt>
          <dd className="font-semibold text-ink">{price(subtotal)}</dd>
        </div>
        <div className="flex justify-between text-muted">
          <dt>{t("cart.delivery")}</dt>
          <dd className="font-semibold text-ink">{deliveryFee === 0 ? t("cart.free") : price(deliveryFee)}</dd>
        </div>
        <div className="flex justify-between border-t border-ink/10 pt-2 text-lg font-extrabold">
          <dt>{t("cart.total")}</dt>
          <dd>{price(total)}</dd>
        </div>
      </dl>
      <p className="mt-1.5 text-xs text-muted">{t("cart.cod_note")}</p>
    </div>
  );
}

export function CartDrawer() {
  const { drawerOpen, closeDrawer, items, count, t } = useShop();
  const pathname = usePathname();

  useEffect(() => {
    closeDrawer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t("cart.title")}>
      <button type="button" className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={closeDrawer} aria-label={t("common.close")} />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[90dvh] animate-slide-up flex-col rounded-t-[28px] bg-cream shadow-lift sm:inset-y-0 sm:start-auto sm:end-0 sm:max-h-none sm:w-[440px] sm:animate-slide-in sm:rounded-none sm:rounded-s-[28px]">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-ink/15 sm:hidden" />
        <div className="flex items-center justify-between px-5 pt-3 pb-3 sm:pt-6">
          <h2 className="text-xl font-semibold">
            {t("cart.title")} {count > 0 && <span className="text-muted">· {t("cart.books", { n: count })}</span>}
          </h2>
          <button type="button" onClick={closeDrawer} className="flex size-10 items-center justify-center rounded-full bg-white shadow-soft" aria-label={t("common.close")}>
            <X className="size-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-night-50">
              <ShoppingBag className="size-7 text-night-500" />
            </div>
            <p className="mt-4 font-display text-lg font-semibold">{t("cart.empty_title")}</p>
            <p className="mt-1 text-sm text-muted">{t("cart.empty_text")}</p>
            <Link href="/histoires" className="btn-dark mt-6">{t("cart.see_stories")}</Link>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 pb-3">
              {items.map((item, i) => (
                <CartLine key={item.lineId} item={item} index={i} />
              ))}
              <li>
                <Link
                  href="/histoires"
                  className="flex items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-night-200 py-4 text-[15px] font-extrabold text-night-700 transition hover:bg-night-50"
                >
                  <BookPlus className="size-5" /> {t("cart.add_another")}
                </Link>
              </li>
            </ul>
            <div className="pb-safe border-t border-ink/5 bg-white px-5 pt-4">
              <CartTotals />
              <div className="mt-4 mb-4">
                <Link href="/commande" className="btn-primary w-full text-base">
                  {t("cart.checkout")} <ArrowRight className="size-5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
