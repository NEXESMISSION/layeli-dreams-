"use client";

import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import { Loader2, PhoneCall } from "lucide-react";
import { requestCustomStory, type CustomRequestState } from "@/app/(shop)/actions";
import { useShop } from "./ShopProvider";
import { ErrorText } from "./PhotoSlot";
import { BrandIcon, type BrandIconName, Lili, WhatsAppIcon } from "@/components/icons";
import { CUSTOM_FOR_WHOM } from "@/lib/validation";
import { cn, prettyPhone, whatsappLink } from "@/lib/format";
import { track } from "@/lib/track";

const ICON: Record<string, BrandIconName> = { love: "couple", partner: "heart", family: "family", child: "kid", friend: "gift", other: "wand" };

function flash(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("attention");
  void el.offsetWidth;
  el.classList.add("attention");
}

/** Demande d'histoire sur mesure : pour qui + prénom + téléphone → WhatsApp ou rappel */
export function CustomRequestForm() {
  const { t, settings } = useShop();
  const [state, action, pending] = useActionState<CustomRequestState, FormData>(requestCustomStory, {});
  const [forWhom, setForWhom] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const sent = useRef<{ name: string; note: string; who: string }>({ name: "", note: "", who: "" });
  const hasWhatsApp = Boolean(settings.whatsapp);

  const waLink = (code: string) =>
    whatsappLink(
      settings.whatsapp,
      t("sm.wa_message", {
        who: sent.current.who,
        name: sent.current.name,
        note: sent.current.note ? `${sent.current.note}\n` : "",
        code,
      }),
    );

  /* Réponse du serveur */
  useEffect(() => {
    if (state.ok && state.code) track({ type: "lead", id: state.code });
    if (state.ok && state.code && state.channel === "whatsapp" && hasWhatsApp) {
      // petit délai : laisse partir le suivi pub avant d'ouvrir WhatsApp
      const href = waLink(state.code);
      setTimeout(() => (window.location.href = href), 350);
    }
    if (state.errors) show(state.errors);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function show(e: Record<string, string>) {
    setErrors(e);
    const first = ["forWhom", "name", "phone"].find((k) => e[k]);
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(`sm-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      flash(el);
      el?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    });
  }

  function send(channel: "whatsapp" | "call") {
    const fd = new FormData(formRef.current!);
    fd.set("channel", channel);
    fd.set("forWhom", forWhom);
    // vérification immédiate : on montre tout de suite ce qui manque
    const e: Record<string, string> = {};
    if (!forWhom) e.forWhom = "err.sm_who";
    if (String(fd.get("name") ?? "").trim().length < 2) e.name = "err.name";
    if (String(fd.get("phone") ?? "").replace(/\D/g, "").replace(/^216/, "").length !== 8) e.phone = "err.phone";
    if (Object.keys(e).length) return show(e);
    setErrors({});
    sent.current = { name: String(fd.get("name")).trim(), note: String(fd.get("note") ?? "").trim(), who: t(`sm.w.${forWhom}`) };
    startTransition(() => action(fd));
  }

  /* Demande envoyée */
  if (state.ok && state.code) {
    return (
      <div className="card animate-fade-in p-6 text-center sm:p-8">
        <Lili pose="joy" className="mx-auto size-28" />
        <p className="mt-3 font-display text-2xl font-semibold">{t("sm.done_title")}</p>
        <p className="mt-1 text-sm font-bold text-muted" dir="auto">{t("sm.done_code", { code: state.code })}</p>
        {state.channel === "whatsapp" && hasWhatsApp ? (
          <>
            <p className="mt-4 text-[16px] text-ink/80">{t("sm.done_wa")}</p>
            <a href={waLink(state.code)} className="btn mt-5 w-full bg-[#25D366] text-white">
              <WhatsAppIcon className="size-5" /> {t("sm.done_wa_btn")}
            </a>
          </>
        ) : (
          <p className="mt-4 text-[16px] text-ink/80">
            {(() => {
              const [before, after = ""] = t("sm.done_call", { phone: "\u0000" }).split("\u0000");
              return (
                <>
                  {before}
                  <span dir="ltr" className="font-extrabold text-ink">{prettyPhone(state.phone ?? "")}</span>
                  {after}
                </>
              );
            })()}
          </p>
        )}
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? t(errors[k]) : undefined);

  return (
    <form ref={formRef} onSubmit={(e) => e.preventDefault()} noValidate className="card space-y-6 p-5 sm:p-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <h2 className="text-2xl font-semibold">{t("sm.form_title")}</h2>

      <div id="sm-forWhom" className="rounded-3xl">
        <p className="label text-[15px]">{t("sm.for_whom")}</p>
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={t("sm.for_whom")}>
          {CUSTOM_FOR_WHOM.map((w) => (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={forWhom === w}
              onClick={() => {
                setForWhom(w);
                if (errors.forWhom) setErrors(({ forWhom: _, ...rest }) => rest);
              }}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl px-3.5 py-3.5 text-start text-[15px] leading-tight font-extrabold ring-2 transition",
                forWhom === w ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink ring-ink/10",
                errors.forWhom && forWhom !== w && "ring-coral-300",
              )}
            >
              <BrandIcon name={ICON[w] ?? "wand"} className="size-9" />
              {t(`sm.w.${w}`)}
            </button>
          ))}
        </div>
        {err("forWhom") && <ErrorText>{err("forWhom")}</ErrorText>}
      </div>

      <div id="sm-name">
        <label htmlFor="sm-name-input" className="label text-[15px]">{t("sm.name")}</label>
        <input id="sm-name-input" name="name" autoComplete="given-name" placeholder={t("sm.name_ph")} onChange={() => errors.name && setErrors(({ name: _, ...r }) => r)} className={cn("field", errors.name && "field-error")} />
        {err("name") && <ErrorText>{err("name")}</ErrorText>}
      </div>

      <div id="sm-phone">
        <label htmlFor="sm-phone-input" className="label text-[15px]">{t("sm.phone")}</label>
        <div className="relative" dir="ltr">
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-bold text-muted">+216</span>
          <input
            id="sm-phone-input"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="22 123 456"
            onChange={() => errors.phone && setErrors(({ phone: _, ...r }) => r)}
            className={cn("field pl-[4.25rem] text-start text-lg tracking-wide", errors.phone && "field-error")}
          />
        </div>
        {err("phone") && <ErrorText>{err("phone")}</ErrorText>}
      </div>

      <div>
        <label htmlFor="sm-note" className="label text-[15px]">
          {t("sm.note")} <span className="font-semibold text-muted">({t("common.optional")})</span>
        </label>
        <input id="sm-note" name="note" maxLength={300} placeholder={t("sm.note_ph")} className="field" />
        <p className="mt-1.5 text-[13px] text-muted">{t("sm.note_hint")}</p>
      </div>

      <div className="space-y-2.5">
        <p className="text-center text-sm font-extrabold text-muted">{t("sm.continue")}</p>
        {Object.keys(errors).length > 0 && (
          <button type="button" onClick={() => show(errors)} className="flex w-full items-center justify-center gap-1.5 text-sm font-extrabold text-coral-600">
            <BrandIcon name="point" className="size-6" /> {t(Object.values(errors)[0])}
          </button>
        )}
        {state.message && !state.ok && <p role="alert" className="rounded-2xl bg-coral-50 px-4 py-3 text-center text-sm font-bold text-coral-700">{t(state.message)}</p>}
        {hasWhatsApp && (
          <button type="button" disabled={pending} onClick={() => send("whatsapp")} className="btn w-full bg-[#25D366] text-[16px] text-white hover:brightness-95">
            {pending ? <Loader2 className="size-5 animate-spin" /> : <WhatsAppIcon className="size-5" />} {t("sm.btn_wa")}
          </button>
        )}
        <button type="button" disabled={pending} onClick={() => send("call")} className={cn("w-full text-[16px]", hasWhatsApp ? "btn-ghost" : "btn-dark")}>
          {pending && !hasWhatsApp ? <Loader2 className="size-5 animate-spin" /> : <PhoneCall className="size-5" />} {t("sm.btn_call")}
        </button>
      </div>
    </form>
  );
}
