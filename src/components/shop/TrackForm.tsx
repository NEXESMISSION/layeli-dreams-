"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { trackOrder, type TrackState } from "@/app/actions";
import { useShop } from "./ShopProvider";
import { ErrorText } from "./ErrorText";
import type { OrderStatus } from "@/lib/constants";
import { cn, formatDate } from "@/lib/format";
import { safe, useErrors, useTyped } from "@/lib/safe-action";
import { BrandIcon } from "@/components/icons";

const FLOW: OrderStatus[] = ["new", "confirmed", "preview", "in_production", "ready", "shipped", "delivered"];

const send = safe(trackOrder);
const FIELDS = { code: "code", phone: "track-phone" };

export function TrackForm() {
  const { t, lang, price } = useShop();
  const [state, action, pending] = useActionState<TrackState, FormData>(send, {});
  const [e, clear] = useErrors(state, FIELDS);
  const o = state.order;
  const answer = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const message = useTyped(form, state);

  // la réponse est sous le formulaire, donc sous l'écran d'un téléphone : la page y descend toute seule
  useEffect(() => {
    if (state.order) answer.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (state.message) form.current?.querySelector("[role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);

  // elle vient de commander : son code et son numéro sont déjà écrits
  useEffect(() => {
    try {
      const last = JSON.parse(sessionStorage.getItem("ld_last_order") ?? "{}") as { code?: string; phone?: string };
      // un autre jour, il ne reste que le numéro de la commande
      for (const [id, v] of [["code", last.code ?? localStorage.getItem("ld_last_code")], ["track-phone", last.phone]] as const) {
        const el = document.getElementById(id) as HTMLInputElement | null;
        if (el && v && !el.value) el.value = v;
      }
    } catch {
      /* rien */
    }
  }, []);

  // envoyé à la main : sinon React vide le formulaire, même quand il y a une erreur à corriger
  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <div>
      <form ref={form} action={action} onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6" noValidate>
        <h2 className="flex items-center gap-2.5 text-xl font-semibold"><BrandIcon name="parcel" className="size-10" /> {t("tr.title")}</h2>
        <div>
          <label htmlFor="code" className="label">{t("tr.code")}</label>
          <input id="code" name="code" dir="ltr" placeholder="LD-XXXXXX" autoCapitalize="characters" autoComplete="off" aria-invalid={!!e.code} onChange={() => clear("code")} className={cn("field text-start uppercase rtl:text-right", e.code && "field-error")} />
          {e.code && <ErrorText>{t(e.code)}</ErrorText>}
        </div>
        <div>
          <label htmlFor="track-phone" className="label">{t("tr.phone")}</label>
          <input id="track-phone" name="phone" type="tel" inputMode="tel" dir="ltr" placeholder="22 123 456" aria-invalid={!!e.phone} onChange={() => clear("phone")} className={cn("field text-start rtl:text-right", e.phone && "field-error")} />
          {e.phone && <ErrorText>{t(e.phone)}</ErrorText>}
        </div>
        <button type="submit" disabled={pending} className="btn-primary min-h-14 w-full text-[17px]">
          {pending && <Loader2 className="size-4 animate-spin" />} {t("tr.submit")}
        </button>
        {message && <p role="alert" className="rounded-2xl bg-coral-50 px-4 py-3 text-sm font-bold text-coral-700">{t(message)}</p>}
      </form>

      {o && (
        <div ref={answer} className="card mt-4 scroll-mt-24 animate-fade-in p-5 sm:p-6" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm text-muted">{t("tr.order")}</p>
              <p className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold" dir="ltr">{o.code}</p>
            </div>
            <div className="text-sm text-muted sm:text-end">
              <p>{formatDate(o.createdAt, false, lang)}</p>
              <p className="font-bold text-ink">{t("cart.count", { n: o.itemsCount })} · {price(o.total)}</p>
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
              <p className="text-muted">{t("tr.courier")}{o.courierName ? `${lang === "ar" ? "" : "\u00A0"}: ${o.courierName}` : ""}</p>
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
