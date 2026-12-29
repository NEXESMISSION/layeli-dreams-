"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Loader2, PhoneCall } from "lucide-react";
import { requestCustomStory, type CustomRequestState } from "@/app/actions";
import { useShop } from "./ShopProvider";
import { ErrorText } from "./ErrorText";
import { Lili, WhatsAppIcon } from "@/components/icons";
import { cn, normalizeTnPhone, prettyPhone, whatsappLink } from "@/lib/format";
import { note } from "@/lib/measure";
import { safe, useTyped } from "@/lib/safe-action";
import { track } from "@/lib/track";

const send = safe(requestCustomStory);

/**
 * Histoire sur mesure : elle l'écrit en quelques mots (si elle veut), son prénom, son numéro, et la suite se passe sur WhatsApp.
 * La demande est gardée dans l'admin d'abord : si WhatsApp ne s'ouvre pas, rien n'est perdu, on lui écrit.
 */
export function CustomRequestForm({ story }: { story: { slug: string; title: string; price: number } }) {
  const { t, settings } = useShop();
  const [state, action, pending] = useActionState<CustomRequestState, FormData>(send, {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const message = useTyped(form, state, "sur-mesure");

  useEffect(() => {
    if (state.ok && state.code) {
      track({ type: "lead", id: state.code });
      // sur téléphone, l'application s'ouvre toute seule ; sinon le bouton est là
      if (state.channel === "whatsapp" && settings.whatsapp && matchMedia("(pointer: coarse)").matches) window.location.href = chat(state.code);
    }
    if (state.errors) show(state.errors);
  }, [state]);

  /* Suivi pub : elle commence à écrire, c'est ici l'équivalent d'une commande commencée (les pubs « couples » visent cet événement) */
  const started = useRef(false);
  function onStart() {
    if (started.current) return;
    started.current = true;
    track({ type: "begin_checkout", items: [{ id: story.slug, name: story.title, price: story.price }], value: story.price });
  }

  /** Son histoire, déjà écrite dans la conversation */
  const told = useRef({ name: "", note: "" });
  const chat = (code: string) => whatsappLink(settings.whatsapp, [t("sm.wa_msg", { name: told.current.name, code }), told.current.note.slice(0, 1500), t("sm.wa_photos")].filter(Boolean).join("\n\n"));

  function show(e: Record<string, string>) {
    setErrors(e);
    for (const f of Object.keys(e)) note("refused", { name: f });
    const first = ["name", "phone"].find((k) => e[k]);
    if (first) document.getElementById(`sm-${first}`)?.focus();
  }

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    // le bouton touché dit comment elle veut continuer
    const data = new FormData(ev.currentTarget, (ev.nativeEvent as SubmitEvent).submitter);
    told.current = { name: String(data.get("name") ?? "").trim(), note: String(data.get("note") ?? "").trim() };
    // ce qui manque se voit tout de suite, sans attendre le serveur
    const e: Record<string, string> = {};
    if (String(data.get("name") ?? "").trim().length < 2) e.name = "err.name1";
    if (!normalizeTnPhone(String(data.get("phone") ?? ""))) e.phone = "err.phone";
    if (Object.keys(e).length) return show(e);
    setErrors({});
    startTransition(() => action(data));
  }

  if (state.ok && state.code) {
    const wa = state.channel === "whatsapp";
    if (wa && settings.whatsapp)
      return (
        <div className="animate-step rounded-3xl bg-white p-5 text-center shadow-soft" role="status">
          <Lili pose="joy" className="mx-auto size-24" />
          <p className="mt-2 font-display text-2xl font-semibold">{t("sm.done_title")}</p>
          <p className="mt-1 text-[15.5px] text-balance text-ink/80">{t("sm.done_open")}</p>
          <a href={chat(state.code)} target="_blank" rel="noopener noreferrer" className="btn mt-4 min-h-14 w-full bg-[#0f7a3d] text-[17px] text-white">
            <WhatsAppIcon className="size-6" /> {t("sm.wa_open")}
          </a>
        </div>
      );
    const [before, after = ""] = t(wa ? "sm.done_wa" : "sm.done_call", { phone: "\u0000" }).split("\u0000");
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
    <form ref={form} action={action} onInput={onStart} onSubmit={onSubmit} noValidate className="space-y-4 bas:space-y-3">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="forWhom" value="other" />

      <div>
        <label htmlFor="sm-note" className="label text-[15px]">{t("sm.story")}</label>
        <textarea id="sm-note" name="note" rows={4} maxLength={4000} placeholder={t("sm.story_ph")} className="field min-h-32 resize-y text-[16.5px] leading-relaxed bas:min-h-24" />
      </div>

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

      <button type="submit" name="channel" value="whatsapp" disabled={pending} className="btn min-h-14 w-full bg-[#0f7a3d] text-[17px] text-white shadow-[0_8px_20px_-8px_rgb(15_122_61/0.6)]">
        {pending ? <Loader2 className="size-5 animate-spin" /> : <WhatsAppIcon className="size-6" />} {t("sm.btn_wa")}
      </button>
      <button type="submit" name="channel" value="call" disabled={pending} className="mx-auto flex min-h-11 items-center justify-center gap-2 px-4 text-[15px] font-bold text-ink/70">
        <PhoneCall className="size-4" /> {t("sm.or_call")}
      </button>
    </form>
  );
}
