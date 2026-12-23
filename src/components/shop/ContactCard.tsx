"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { sendMessage, type FormState } from "@/app/actions";
import { useShop } from "./ShopProvider";
import { trackContactClick, useContactLinks } from "./ContactFab";
import { ErrorText } from "./ErrorText";
import { cn } from "@/lib/format";
import { safe, useErrors, useTyped } from "@/lib/safe-action";
import { track } from "@/lib/track";
import { Lili, type LiliPose } from "@/components/icons";

/** Une ligne à remplir, comme sur une carte postale */
const LINE = "block w-full rounded-none border-0 border-b-2 bg-transparent px-0 pt-0.5 pb-2 text-[17px] font-semibold text-ink transition-colors placeholder:font-normal placeholder:text-muted/80 focus:outline-none";
const lineColor = (err?: string) => (err ? "border-coral-500" : "border-ink/12 focus:border-coral-500");
/** Le papier ligné du message : une ligne tous les 36 px, qui défile avec le texte */
const RULED = "[background-image:linear-gradient(transparent_34px,rgb(30_27_58/0.1)_34px)] [background-size:100%_36px] [background-attachment:local] leading-9";

/** Le timbre : notre lune, avec le bord dentelé d'un vrai timbre */
function Stamp({ pose }: { pose: LiliPose }) {
  return (
    <div className="relative w-[92px] rotate-3 will-change-transform drop-shadow-[0_4px_8px_rgb(30_27_58/0.18)] lg:w-[116px]">
      <div className="bg-white p-[8%] [mask:radial-gradient(circle_3.4px_at_center,#0000_94%,#000)_-5px_-5px/10px_10px,linear-gradient(#000_0_0)_center/calc(100%-10px)_calc(100%-10px)_no-repeat]">
        <div className="flex aspect-[4/5] flex-col items-center justify-between overflow-hidden bg-night-800 px-1 pt-[10%] pb-[7%]">
          <Lili pose={pose} className="w-[92%]" />
          <span dir="ltr" className="font-[family-name:var(--font-fraunces)] text-[11px] leading-none font-semibold tracking-wide text-gold lg:text-[14px]">Layeli</span>
        </div>
      </div>
    </div>
  );
}

/** Le tampon de la poste : il n'arrive qu'une fois la carte envoyée. Les vagues passent sur le timbre, dans les deux langues. */
function Postmark({ rtl }: { rtl: boolean }) {
  const cx = rtl ? 140 : 50;
  return (
    <svg aria-hidden viewBox="0 0 190 100" fill="none" className="absolute -start-[76px] top-6 w-[150px] max-w-none animate-pop text-coral-600/80 lg:-start-[104px] lg:top-9 lg:w-[200px]">
      <g transform={`rotate(-8 ${cx} 50)`} stroke="currentColor" strokeWidth="2.4">
        <circle cx={cx} cy="50" r="41" />
        <circle cx={cx} cy="50" r="25" />
        <path id="tampon" d={`M${cx - 30.5} 50a30.5 30.5 0 1 1 61 0a30.5 30.5 0 1 1 -61 0`} stroke="none" />
        <text fill="currentColor" stroke="none" fontSize="9.6" fontWeight="800" direction="ltr" style={{ fontFamily: "var(--font-nunito)" }}>
          {/* 191 = le tour du cercle : le texte le remplit juste, sans être coupé */}
          <textPath href="#tampon" textLength="188" lengthAdjust="spacing">LAYELI DREAMS · SFAX · TUNISIE ·</textPath>
        </text>
        <path transform={`translate(${cx - 50} 0)`} d="M58 37a14 14 0 1 0 4 20a12 12 0 0 1 -4 -20Z" fill="currentColor" stroke="none" />
        {[34, 45, 56, 67].map((y) => (
          <path key={y} d={`M${rtl ? 6 : 96} ${y}q11 -7 22 0t22 0t22 0t22 0`} strokeLinecap="round" />
        ))}
      </g>
    </svg>
  );
}

const send = safe(sendMessage);
const FIELDS = { body: "c-body", name: "c-name", phone: "c-phone" };

export function ContactCard() {
  const { t, lang, settings } = useShop();
  const [state, action, pending] = useActionState<FormState, FormData>(send, {});
  const [e, clear] = useErrors(state, FIELDS);
  const form = useRef<HTMLFormElement>(null);
  const message = useTyped(form, state, "contact");
  const direct = useContactLinks().filter((l) => l.key !== "form");
  useEffect(() => {
    if (!state.ok) return;
    track({ type: "contact", method: "form" });
    // la carte devient plus courte : sans ça, « Message envoyé » resterait caché sous la barre du haut
    form.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state.ok]);

  const head = (title: string, text: string) => (
    <div className="pe-28 lg:pe-0">
      <h1 className="text-[1.9rem] leading-[1.15] font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-balance text-muted sm:text-[17px]">{text}</p>
    </div>
  );
  /** à qui : comme l'adresse sur une carte */
  const to = (
    <p className="hidden min-h-[150px] flex-col justify-center gap-0.5 pe-36 lg:flex">
      <span className="text-[15px] font-bold text-muted">{t("ct.to")}</span>
      <span dir="ltr" className="font-[family-name:var(--font-fraunces)] text-[22px] leading-tight font-semibold rtl:text-right">Layeli Dreams</span>
      {settings.address && <span className="text-[16px] text-ink/75">{settings.address === "Sfax, Tunisie" ? t("ct.city") : settings.address}</span>}
    </p>
  );

  // envoyé à la main : sinon React vide le formulaire, même quand il y a une erreur à corriger
  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const data = new FormData(ev.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form ref={form} action={action} onSubmit={onSubmit} noValidate className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] bg-white shadow-lift">
      {/* la bordure « par avion » */}
      <div aria-hidden className="h-2 bg-[repeating-linear-gradient(-55deg,var(--color-coral-500)_0_20px,#fff_20px_32px,var(--color-night-800)_32px_52px,#fff_52px_64px)]" />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="absolute end-5 top-7 z-10 sm:end-8 lg:end-10 lg:top-10">
        <Stamp pose={state.ok ? "joy" : "hello"} />
        {state.ok && <Postmark rtl={lang === "ar"} />}
      </div>

      <div className="grid lg:grid-cols-[1.12fr_1fr]">
        {/* 1. le message */}
        <div className="px-5 pt-7 pb-6 sm:px-8 lg:px-10 lg:pt-10 lg:pb-10">
          {state.ok ? (
            <div role="status" className="flex min-h-[230px] animate-fade-in flex-col items-start lg:min-h-[330px] lg:justify-center">
              {head(t("ct.sent_title"), t("ct.sent_text"))}
              <Link href="/histoires" className="btn-primary mt-7">{t("ct.again")}</Link>
            </div>
          ) : (
            <>
              {head(t("ct.title"), t("ct.text"))}
              {direct.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {/* téléphone : la phrase sur sa ligne, puis les boutons à parts égales */}
                  <span className="text-[15px] font-bold text-muted max-sm:w-full">{t("ct.fast")}</span>
                  {direct.map((l) => (
                    <a
                      key={l.key}
                      href={l.href}
                      onClick={() => trackContactClick(l.key)}
                      {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className={cn("inline-flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-extrabold transition active:scale-95 max-sm:flex-1 max-sm:justify-center max-sm:px-3", l.className)}
                    >
                      {l.icon} {l.label}
                    </a>
                  ))}
                </div>
              )}
              <label htmlFor="c-body" className="mt-6 block text-[15px] font-bold">{t("ct.message")}</label>
              <textarea
                id="c-body"
                name="body"
                maxLength={2000}
                placeholder={t("ct.message_ph")}
                aria-invalid={!!e.body}
                onChange={() => clear("body")}
                className={cn("mt-1 block h-36 w-full resize-none rounded-none lg:h-[216px] border-0 bg-transparent px-0 py-0 text-[17px] text-ink placeholder:text-muted/80 focus:outline-none", RULED)}
              />
              {e.body && <ErrorText>{t(e.body)}</ErrorText>}
            </>
          )}
        </div>

        {/* 2. le timbre et l'expéditeur */}
        <div className={cn("relative px-5 pb-7 sm:px-8 lg:px-10 lg:pt-10 lg:pb-10", state.ok && "max-lg:hidden")}>
          <div aria-hidden className="absolute inset-y-10 start-0 hidden border-s-2 border-dashed border-ink/10 lg:block" />
          {to}
          {!state.ok && (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:mt-7 lg:grid-cols-1">
                <div>
                  <label htmlFor="c-name" className="block text-[15px] font-bold">{t("ct.name")}</label>
                  <input id="c-name" name="name" maxLength={80} autoComplete="name" aria-invalid={!!e.name} onChange={() => clear("name")} className={cn(LINE, lineColor(e.name))} />
                  {e.name && <ErrorText>{t(e.name)}</ErrorText>}
                </div>
                <div>
                  <label htmlFor="c-phone" className="block text-[15px] font-bold">{t("ct.phone")}</label>
                  <input id="c-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="22 123 456" aria-invalid={!!e.phone} onChange={() => clear("phone")} className={cn(LINE, "rtl:text-right", lineColor(e.phone))} />
                  {e.phone && <ErrorText>{t(e.phone)}</ErrorText>}
                </div>
              </div>
              {message && <p role="alert" className="mt-4 text-sm font-bold text-coral-600">{t(message)}</p>}
              <button type="submit" disabled={pending} className="btn-primary mt-7 min-h-14 w-full text-[17px]">
                {pending && <Loader2 className="size-4 animate-spin" />} {t("ct.send")}
              </button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
