"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Loader2, PhoneCall } from "lucide-react";
import { requestCustomStory, type CustomRequestState } from "@/app/actions";
import { useShop } from "./ShopProvider";
import { trackContactClick } from "./ContactFab";
import { ErrorText } from "./ErrorText";
import { Lili, WhatsAppIcon } from "@/components/icons";
import { cn, normalizeTnPhone, prettyPhone, whatsappLink } from "@/lib/format";
import { safe, useTyped } from "@/lib/safe-action";
import { track } from "@/lib/track";

const send = safe(requestCustomStory);

/** Demande d'histoire sur mesure : un prénom, un numéro, « Appelez-moi ». L'histoire se raconte au téléphone. */
export function CustomRequestForm() {
  const { t, settings } = useShop();
  const [state, action, pending] = useActionState<CustomRequestState, FormData>(send, {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const message = useTyped(form, state, "sur-mesure");

  useEffect(() => {
    if (state.ok && state.code) track({ type: "lead", id: state.code });
    if (state.errors) show(state.errors);
  }, [state]);

  function show(e: Record<string, string>) {
    setErrors(e);
    const first = ["name", "phone"].find((k) => e[k]);
    if (first) document.getElementById(`sm-${first}`)?.focus();
  }

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    // ce qui manque se voit tout de suite, sans attendre le serveur
    const e: Record<string, string> = {};
    if (String(data.get("name") ?? "").trim().length < 2) e.name = "err.name1";
    if (!normalizeTnPhone(String(data.get("phone") ?? ""))) e.phone = "err.phone";
    if (Object.keys(e).length) return show(e);
    setErrors({});
    startTransition(() => action(data));
  }

  if (state.ok && state.code) {
    const [before, after = ""] = t("sm.done_call", { phone: "\u0000" }).split("\u0000");
    return (
      <div className="flex animate-step items-center gap-4 rounded-3xl bg-white p-5 shadow-soft" role="status">
        <Lili pose="joy" className="size-24" />
        <div>
          <p className="font-display text-2xl font-semibold">{t("sm.done_title")}</p>
          <p className="mt-1 text-[15.5px] text-ink/80">
            {before}
            <span dir="ltr" className="font-extrabold whitespace-nowrap text-ink">{prettyPhone(state.phone ?? "")}</span>
            {after}
          </p>
        </div>
      </div>
    );
  }

  const clear = (k: string) => errors[k] && setErrors(({ [k]: _, ...rest }) => rest);

  return (
    // `action` : un appui avant que la page réponde n'est pas perdu, React l'envoie dès qu'il est prêt
    <form ref={form} action={action} onSubmit={onSubmit} noValidate className="space-y-4">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {/* le reste (pour qui, les souvenirs, les photos) se dit au téléphone */}
      <input type="hidden" name="forWhom" value="other" />
      <input type="hidden" name="channel" value="call" />

      <div>
        <label htmlFor="sm-name" className="label text-[15px]">{t("sm.name")}</label>
        <input id="sm-name" name="name" maxLength={60} autoComplete="given-name" placeholder={t("sm.name_ph")} onChange={() => clear("name")} aria-invalid={Boolean(errors.name)} className={cn("field py-4 text-lg", errors.name && "field-error")} />
        {errors.name && <ErrorText>{t(errors.name)}</ErrorText>}
      </div>

      <div>
        <label htmlFor="sm-phone" className="label text-[15px]">{t("sm.phone")}</label>
        <div className="relative" dir="ltr">
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-bold text-muted">+216</span>
          <input
            id="sm-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="22 123 456"
            onChange={() => clear("phone")}
            aria-invalid={Boolean(errors.phone)}
            className={cn("field py-4 pl-[4.25rem] text-start text-lg tracking-wide", errors.phone && "field-error")}
          />
        </div>
        {errors.phone && <ErrorText>{t(errors.phone)}</ErrorText>}
      </div>

      {message && <p role="alert" className="rounded-2xl bg-coral-50 px-4 py-3 text-center text-sm font-bold text-coral-700">{t(message)}</p>}

      <button type="submit" disabled={pending} className="btn-primary min-h-14 w-full text-[17px]">
        {pending ? <Loader2 className="size-5 animate-spin" /> : <PhoneCall className="size-5" />} {t("sm.btn_call")}
      </button>
      {settings.whatsapp && (
        <a
          href={whatsappLink(settings.whatsapp, t("contact.wa_text"))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContactClick("wa")}
          className="flex items-center justify-center gap-2 text-[15px] font-bold text-ink/70"
        >
          <WhatsAppIcon className="size-5 text-[#25D366]" /> {t("cu.wa")}
        </a>
      )}
    </form>
  );
}
