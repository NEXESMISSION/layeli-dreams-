"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Loader2, BookPlus } from "lucide-react";
import { useShop, itemHeroes, itemTitle } from "./ShopProvider";
import { CartLine, CartTotals } from "./CartDrawer";
import { ErrorText } from "./PhotoSlot";
import { placeOrder, type OrderState } from "@/app/(shop)/actions";
import { GOVERNORATES } from "@/lib/constants";
import { customerSchema, firstErrors, CUSTOMER_FIELDS } from "@/lib/validation";
import { cn } from "@/lib/format";
import { track } from "@/lib/track";
import { BrandIcon, Lili } from "@/components/icons";

function flash(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("attention");
  void el.offsetWidth;
  el.classList.add("attention");
}

export function CheckoutForm() {
  const { items, ready, total, clear, t, lang, price } = useShop();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<OrderState, FormData>(placeOrder, {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const sentPhone = useRef("");
  const checkoutTracked = useRef(false);
  const trackItems = () => items.map((i) => ({ id: i.slug, name: i.titles.fr, price: i.unitPrice, quantity: i.quantity }));

  /* Suivi pub : la cliente arrive sur la commande avec son panier */
  useEffect(() => {
    if (!ready || items.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    track({ type: "begin_checkout", items: trackItems(), value: total });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, items.length]);

  /* Commande envoyée → page merci */
  useEffect(() => {
    if (state.ok && state.code) {
      track({ type: "purchase", id: state.code, items: trackItems(), value: state.total ?? total });
      try {
        sessionStorage.setItem("ld_last_order", JSON.stringify({ code: state.code, heroes: items.map(itemHeroes), phone: sentPhone.current }));
      } catch {
        /* rien */
      }
      clear();
      router.replace(`/commande/merci?code=${state.code}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  /* Erreurs renvoyées par le serveur */
  useEffect(() => {
    if (state.errors) showErrors(state.errors);
    else if (state.item !== undefined) {
      requestAnimationFrame(() => {
        const el = document.getElementById(`cart-item-${state.item}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        flash(el);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function validate(): Record<string, string> {
    const fd = new FormData(formRef.current!);
    const r = customerSchema.safeParse({
      customerName: fd.get("customerName") ?? "",
      phone: fd.get("phone") ?? "",
      phone2: fd.get("phone2") || undefined,
      email: fd.get("email") || undefined,
      governorate: fd.get("governorate") ?? "",
      city: fd.get("city") ?? "",
      address: fd.get("address") ?? "",
      notes: fd.get("notes") || undefined,
    });
    if (r.success) return {};
    const raw = firstErrors(r.error);
    const out: Record<string, string> = {};
    for (const f of CUSTOMER_FIELDS) if (raw[f]) out[f] = raw[f];
    return out;
  }

  function showErrors(e: Record<string, string>) {
    setErrors(e);
    if (e.phone2 || e.email) setMoreOpen(true);
    const first = CUSTOMER_FIELDS.find((f) => e[f]);
    if (!first) return;
    requestAnimationFrame(() => {
      const box = document.getElementById(`f-${first}`);
      box?.scrollIntoView({ behavior: "smooth", block: "center" });
      flash(box?.querySelector<HTMLElement>("input,select") ?? box);
      setTimeout(() => box?.querySelector<HTMLElement>("input,select")?.focus({ preventScroll: true }), 300);
    });
  }

  function onChange() {
    if (tried) setErrors(validate());
  }

  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setTried(true);
    const e = validate();
    if (Object.keys(e).length) return showErrors(e);
    setErrors({});
    const fd = new FormData(ev.currentTarget);
    sentPhone.current = String(fd.get("phone") ?? "");
    fd.set(
      "items",
      JSON.stringify(items.map((i) => ({ storyId: i.storyId, quantity: i.quantity, personalization: i.personalization, photoIds: i.photos.map((p) => p.id) }))),
    );
    startTransition(() => action(fd));
  }

  const errorCount = Object.keys(errors).length;
  const serverMsg =
    !state.ok && state.message
      ? t(state.message, { ...(state.item !== undefined && items[state.item] ? { title: itemTitle(items[state.item], lang) } : {}), ...(state.vars ?? {}) })
      : null;

  if (!ready) return <div className="flex h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-night-500" /></div>;

  if (state.ok) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="size-6 animate-spin text-night-500" /> {t("co.sending")}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="card mx-auto mt-6 max-w-md p-8 text-center">
        <Lili pose="sleep" className="mx-auto size-32" />
        <p className="mt-3 font-display text-xl font-semibold">{t("cart.empty_title")}</p>
        <p className="mt-1 text-muted">{t("cart.empty_text")}</p>
        <Link href="/histoires" className="btn-dark mt-6">{t("cart.see_stories")}</Link>
      </div>
    );
  }

  const fieldErr = (k: string) => (errors[k] ? t(errors[k]) : undefined);

  return (
    <>
      {/* Où en suis-je ? */}
      <ol className="mt-5 flex items-center gap-2 text-[13px] font-extrabold" aria-label="Étapes">
        <Stepper n={1} label={t("co.step1")} state="done" />
        <span className="h-0.5 w-4 shrink-0 bg-emerald-300" />
        <Stepper n={2} label={t("co.step2")} state="current" />
        <span className="h-0.5 w-4 shrink-0 bg-ink/10" />
        <Stepper n={3} label={t("co.step3")} state="todo" />
      </ol>

      <form ref={formRef} onSubmit={onSubmit} onChange={onChange} noValidate className="mt-5 grid gap-5 lg:grid-cols-[1fr_400px] lg:items-start">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        {/* Livres + total (à droite sur ordinateur) */}
        <aside className="space-y-3 lg:sticky lg:top-24 lg:order-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t("co.books")} · {t("cart.books", { n: items.reduce((n, i) => n + i.quantity, 0) })}</h2>
          </div>
          <ul className="space-y-2.5">
            {items.map((item, i) => (
              <CartLine key={item.lineId} item={item} index={i} highlight={state.item === i && !pending} />
            ))}
          </ul>
          <Link href="/histoires" className="flex items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-night-200 py-3.5 text-[15px] font-extrabold text-night-700">
            <BookPlus className="size-5" /> {t("cart.add_another")}
          </Link>
          <CartTotals className="card p-5" />
        </aside>

        <div className="space-y-5 lg:order-1">
          <section className="card space-y-5 p-5 sm:p-6">
            <SectionTitle n={1} title={t("co.section_contact")} />
            <Field id="customerName" label={t("co.name")} error={fieldErr("customerName")}>
              <input id="customerName-input" name="customerName" autoComplete="name" placeholder={t("co.name_ph")} className={cn("field", errors.customerName && "field-error")} />
            </Field>
            <Field id="phone" label={t("co.phone")} help={t("co.phone_help")} error={fieldErr("phone")}>
              <PhoneInput name="phone" invalid={!!errors.phone} autoComplete="tel" />
            </Field>

            <div>
              <button type="button" onClick={() => setMoreOpen((o) => !o)} className="flex items-center gap-1.5 text-sm font-extrabold text-night-600" aria-expanded={moreOpen}>
                <ChevronDown className={cn("size-4 transition", moreOpen && "rotate-180")} />
                {t("co.phone2")} / {t("co.email")} ({t("common.optional")})
              </button>
              <div className={cn("mt-4 space-y-5", !moreOpen && "hidden")}>
                <Field id="phone2" label={`${t("co.phone2")} (${t("common.optional")})`} error={fieldErr("phone2")}>
                  <PhoneInput name="phone2" invalid={!!errors.phone2} />
                </Field>
                <Field id="email" label={`${t("co.email")} (${t("common.optional")})`} error={fieldErr("email")}>
                  <input id="email-input" name="email" type="email" inputMode="email" autoComplete="email" dir="ltr" className={cn("field text-start", errors.email && "field-error")} />
                </Field>
              </div>
            </div>
          </section>

          <section className="card space-y-5 p-5 sm:p-6">
            <SectionTitle n={2} title={t("co.section_address")} />
            <Field id="governorate" label={t("co.gov")} error={fieldErr("governorate")}>
              <div className="relative">
                <select id="governorate-input" name="governorate" defaultValue="" className={cn("field appearance-none pe-11", errors.governorate && "field-error")}>
                  <option value="" disabled>{t("co.gov_choose")}</option>
                  {GOVERNORATES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute end-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
              </div>
            </Field>
            <Field id="city" label={t("co.city")} error={fieldErr("city")}>
              <input id="city-input" name="city" autoComplete="address-level2" placeholder={t("co.city_ph")} className={cn("field", errors.city && "field-error")} />
            </Field>
            <Field id="address" label={t("co.address")} error={fieldErr("address")}>
              <input id="address-input" name="address" autoComplete="street-address" placeholder={t("co.address_ph")} className={cn("field", errors.address && "field-error")} />
            </Field>
            <Field id="notes" label={`${t("co.notes")} (${t("common.optional")})`}>
              <textarea id="notes-input" name="notes" rows={2} maxLength={500} className="field resize-none" placeholder={t("co.notes_ph")} />
            </Field>
          </section>

          <section className="rounded-3xl bg-night-50 p-5">
            <p className="font-extrabold text-night-800">{t("co.next_title")}</p>
            <ul className="mt-3 space-y-2.5 text-[15px] text-ink/80">
              <li className="flex items-center gap-3"><BrandIcon name="phone" className="size-9" /> {t("co.next_1")}</li>
              <li className="flex items-center gap-3"><BrandIcon name="crayons" className="size-9" /> {t("co.next_2")}</li>
              <li className="flex items-center gap-3"><BrandIcon name="cash" className="size-9" /> {t("co.next_3")}</li>
            </ul>
          </section>

          {/* Bouton final, toujours visible en bas sur téléphone */}
          <div className="pb-safe sticky bottom-0 z-20 -mx-5 border-t border-ink/5 bg-cream/95 px-5 pt-3 pb-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            {errorCount > 0 && (
              <button type="button" onClick={() => showErrors(errors)} className="mb-2 flex w-full items-center justify-center gap-1.5 text-sm font-extrabold text-coral-600">
                <BrandIcon name="point" className="size-6" /> {t("co.missing", { n: errorCount })}
              </button>
            )}
            {serverMsg && errorCount === 0 && (
              <p role="alert" className="mb-2 rounded-2xl bg-coral-50 px-4 py-3 text-center text-[14px] font-bold text-coral-700">{serverMsg}</p>
            )}
            <button type="submit" disabled={pending} className="btn-primary w-full text-[16px]">
              {pending ? <><Loader2 className="size-5 animate-spin" /> {t("co.sending")}</> : t("co.submit", { price: price(total) })}
            </button>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted">
              <BrandIcon name="shield" className="size-5" /> {t("co.privacy")}
            </p>
          </div>
        </div>
      </form>
    </>
  );
}

function Stepper({ n, label, state }: { n: number; label: string; state: "done" | "current" | "todo" }) {
  return (
    <li className={cn("flex items-center gap-1.5", state === "todo" && "text-muted")}>
      <span
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-full text-xs",
          state === "done" ? "bg-emerald-500 text-white" : state === "current" ? "bg-night-800 text-white" : "bg-ink/10 text-muted",
        )}
      >
        {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : n}
      </span>
      <span className={cn(state === "current" ? "text-ink" : "", "whitespace-nowrap")}>{label}</span>
    </li>
  );
}

function SectionTitle({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-xl font-semibold">
      <span className="flex size-7 items-center justify-center rounded-full bg-coral-500 font-sans text-sm font-extrabold text-white">{n}</span>
      {title}
    </h2>
  );
}

function Field({ id, label, help, error, children }: { id: string; label: string; help?: string; error?: string; children: React.ReactNode }) {
  return (
    <div id={`f-${id}`} className="rounded-2xl">
      <label htmlFor={`${id}-input`} className="label text-[15px]">{label}</label>
      {children}
      {help && !error && <p className="mt-1.5 text-[13px] text-muted">{help}</p>}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

/** Téléphone tunisien : chiffres de gauche à droite, même en arabe */
function PhoneInput({ name, invalid, autoComplete }: { name: string; invalid: boolean; autoComplete?: string }) {
  return (
    <div className="relative" dir="ltr">
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-bold text-muted">+216</span>
      <input
        id={`${name}-input`}
        name={name}
        type="tel"
        inputMode="tel"
        autoComplete={autoComplete}
        placeholder="22 123 456"
        className={cn("field pl-[4.25rem] text-start text-lg tracking-wide", invalid && "field-error")}
      />
    </div>
  );
}
