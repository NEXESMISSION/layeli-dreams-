"use client";

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { sendMessage, type FormState } from "@/app/(shop)/actions";
import { useShop } from "./ShopProvider";
import { ErrorText } from "./PhotoSlot";
import { cn } from "@/lib/format";
import { track } from "@/lib/track";
import { Lili } from "@/components/icons";

export function ContactForm() {
  const { t } = useShop();
  const [state, action, pending] = useActionState<FormState, FormData>(sendMessage, {});
  const e = state.errors ?? {};
  useEffect(() => {
    if (state.ok) track({ type: "contact", method: "form" });
  }, [state.ok]);

  if (state.ok) {
    return (
      <div className="card animate-fade-in p-8 text-center">
        <Lili pose="joy" className="mx-auto size-28" />
        <p className="mt-3 font-display text-xl font-semibold">{t("ct.sent_title")}</p>
        <p className="mt-1 text-muted">{t("ct.sent_text")}</p>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-4 p-5 sm:p-6" noValidate>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <h2 className="text-lg font-semibold">{t("ct.form_title")}</h2>
      <div>
        <label htmlFor="c-name" className="label">{t("ct.name")}</label>
        <input id="c-name" name="name" autoComplete="name" className={cn("field", e.name && "field-error")} />
        {e.name && <ErrorText>{t(e.name)}</ErrorText>}
      </div>
      <div>
        <label htmlFor="c-phone" className="label">{t("ct.phone")}</label>
        <input id="c-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="22 123 456" className={cn("field text-start", e.phone && "field-error")} />
        {e.phone && <ErrorText>{t(e.phone)}</ErrorText>}
      </div>
      <div>
        <label htmlFor="c-email" className="label">{t("ct.email")} <span className="font-semibold text-muted">({t("common.optional")})</span></label>
        <input id="c-email" name="email" type="email" autoComplete="email" dir="ltr" className={cn("field text-start", e.email && "field-error")} />
        {e.email && <ErrorText>{t(e.email)}</ErrorText>}
      </div>
      <div>
        <label htmlFor="c-body" className="label">{t("ct.message")}</label>
        <textarea id="c-body" name="body" rows={4} maxLength={2000} className={cn("field resize-none", e.body && "field-error")} />
        {e.body && <ErrorText>{t(e.body)}</ErrorText>}
      </div>
      {state.message && <p role="alert" className="text-sm font-bold text-coral-600">{t(state.message)}</p>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 className="size-4 animate-spin" />} {t("ct.send")}
      </button>
    </form>
  );
}
