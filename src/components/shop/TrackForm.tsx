"use client";

import { useActionState } from "react";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { trackOrder, type TrackState } from "@/app/(shop)/actions";
import { useShop } from "./ShopProvider";
import { ErrorText } from "./PhotoSlot";
import type { OrderStatus } from "@/lib/constants";
import { cn, formatDate } from "@/lib/format";
import { BrandIcon } from "@/components/icons";

const FLOW: OrderStatus[] = ["new", "confirmed", "preview", "in_production", "ready", "shipped", "delivered"];

export function TrackForm() {
  const { t, lang, price } = useShop();
  const [state, action, pending] = useActionState<TrackState, FormData>(trackOrder, {});
  const e = state.errors ?? {};
  const o = state.order;

  return (
    <div>
      <form action={action} className="card space-y-4 p-5 sm:p-6" noValidate>
        <div className="flex items-center gap-3">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-night-50"><BrandIcon name="parcel" className="size-10" /></span>
          <div>
            <h2 className="text-lg font-semibold">{t("tr.title")}</h2>
            <p className="text-sm text-muted">{t("tr.sub")}</p>
          </div>
        </div>
        <div>
          <label htmlFor="code" className="label">{t("tr.code")}</label>
          <input id="code" name="code" dir="ltr" placeholder="LD-XXXXXX" autoCapitalize="characters" autoComplete="off" className={cn("field text-start uppercase", e.code && "field-error")} />
          {e.code && <ErrorText>{t(e.code)}</ErrorText>}
        </div>
        <div>
          <label htmlFor="track-phone" className="label">{t("tr.phone")}</label>
          <input id="track-phone" name="phone" type="tel" inputMode="tel" dir="ltr" placeholder="22 123 456" className={cn("field text-start", e.phone && "field-error")} />
          {e.phone && <ErrorText>{t(e.phone)}</ErrorText>}
        </div>
        <button type="submit" disabled={pending} className="btn-dark w-full">
          {pending && <Loader2 className="size-4 animate-spin" />} {t("tr.submit")}
        </button>
        {state.message && !state.ok && <p role="alert" className="rounded-2xl bg-coral-50 px-4 py-3 text-sm font-bold text-coral-700">{t(state.message)}</p>}
      </form>

      {o && (
        <div className="card mt-4 animate-fade-in p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm text-muted">{t("tr.order")}</p>
              <p className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold" dir="ltr">{o.code}</p>
            </div>
            <div className="text-end text-sm text-muted">
              <p>{formatDate(o.createdAt, false, lang)}</p>
              <p className="font-bold text-ink">{t("cart.books", { n: o.itemsCount })} · {price(o.total)}</p>
            </div>
          </div>

          <p className="mt-4 rounded-2xl bg-night-50 px-4 py-3 text-[15px] font-semibold text-night-800">{t(`stext.${o.status}`)}</p>

          {o.status !== "cancelled" && (
            <ol className="mt-5">
              {FLOW.map((s, i) => {
                const reachedIdx = FLOW.indexOf(o.status);
                const done = i <= reachedIdx;
                const at = [...o.timeline].reverse().find((x) => x.status === s)?.at;
                return (
                  <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
                    {i < FLOW.length - 1 && <span className={cn("absolute start-[13px] top-7 h-[calc(100%-20px)] w-0.5", i < reachedIdx ? "bg-emerald-400" : "bg-ink/10")} />}
                    <span className={cn("relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full", done ? "bg-emerald-500 text-white" : "bg-white ring-2 ring-ink/10")}>
                      {done && <Check className="size-4" strokeWidth={3} />}
                    </span>
                    <div className="pt-0.5">
                      <p className={cn("text-[15px] font-bold", !done && "text-muted")}>{t(`status.${s}`)}</p>
                      {at && done && <p className="text-xs text-muted">{formatDate(at, true, lang)}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {o.trackingNumber && (
            <div className="mt-5 rounded-2xl bg-sand p-4 text-sm">
              <p className="text-muted">{t("tr.courier")}{o.courierName ? ` : ${o.courierName}` : ""}</p>
              <p className="mt-0.5 font-extrabold">{t("tr.tracking", { n: o.trackingNumber })}</p>
              {o.courierStatus && <p className="mt-0.5">{t("tr.courier_status", { s: o.courierStatus })}</p>}
              {o.trackingUrl && (
                <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-extrabold text-night-600">
                  {t("tr.open_courier")} <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
