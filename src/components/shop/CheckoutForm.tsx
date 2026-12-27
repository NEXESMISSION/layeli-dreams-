"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Plus, Undo2 } from "lucide-react";
import { useShop, itemHeroes, itemTitle, type CartItem } from "./ShopProvider";
import { CartLine, CartTotals } from "./CartLines";
import { ErrorText } from "./ErrorText";
import { PackOffer } from "./PackOffer";
import { Thanks } from "./Thanks";
import { placeOrder, type OrderState } from "@/app/actions";
import { GOVERNORATES, GOVERNORATES_AR, isBook } from "@/lib/constants";
import { safe, useTyped } from "@/lib/safe-action";
import { customerSchema, firstErrors, CUSTOMER_FIELDS } from "@/lib/validation";
import { cn } from "@/lib/format";
import type { PackStory } from "@/lib/pack-stories";
import { note } from "@/lib/measure";
import { track } from "@/lib/track";
import { usePath } from "@/lib/use-path";
import { BrandIcon, Lili } from "@/components/icons";

function flash(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("attention");
  void el.offsetWidth;
  el.classList.add("attention");
}

const send = safe(placeOrder);

export function CheckoutForm({ prices, stories }: { prices: Record<string, number>; /** celles qu'on peut ajouter d'un appui */ stories: PackStory[] }) {
  const { items, ready, total, deliveryFee, clear, removeItem, restoreItem, syncPrices, t, lang, price } = useShop();
  const router = useRouter();
  const path = usePath();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<OrderState, FormData>(send, {});
  const message = useTyped(formRef, state);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  /** les livres tels qu'ils ont été envoyés : le serveur répond par leur place dans cette liste */
  const [sent, setSent] = useState<string[]>([]);
  const sentPhone = useRef("");
  const checkoutTracked = useRef(false);

  /* Réseau très lent : au bout de 20 secondes, on lui dit qu'elle ne risque rien */
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => setSlow(true), 20_000);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [pending]);

  /* Les prix du jour : ceux de la page, puis ceux du serveur s'il vient de dire qu'ils ont changé */
  const today = useRef(state.today);
  useEffect(() => {
    today.current = state.today ?? today.current;
    if (ready) syncPrices({ ...prices, ...today.current?.prices }, today.current?.fees);
  }, [ready, prices, state.today, syncPrices]);
  useEffect(() => {
    if (state.today) router.refresh();
  }, [state.today, router]);

  const trackItems = () => items.map((i) => ({ id: i.slug, name: i.titles.fr, price: i.unitPrice, quantity: i.quantity }));

  /* Suivi pub : la cliente arrive sur la commande avec son panier */
  useEffect(() => {
    if (!ready || items.length === 0 || checkoutTracked.current) return;
    checkoutTracked.current = true;
    track({ type: "begin_checkout", items: trackItems(), value: total });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, items.length]);

  /* Commande reçue → merci, ici même : la suite ne dépend plus du réseau. L'adresse change aussi, pour une page rechargée. */
  useEffect(() => {
    if (state.ok && state.code) {
      track({ type: "purchase", id: state.code, items: trackItems(), value: state.total ?? total });
      try {
        sessionStorage.setItem("ld_last_order", JSON.stringify({ code: state.code, heroes: items.map(itemHeroes).filter(Boolean), phone: sentPhone.current }));
        sessionStorage.removeItem("ld_form");
        localStorage.setItem("ld_last_code", state.code); // pour suivre sa commande demain
      } catch {
        /* rien */
      }
      clear();
      window.history.replaceState(null, "", `/commande/merci?code=${state.code}`);
      document.title = document.title.replace(t("co.title"), t("th.title"));
      window.scrollTo(0, 0);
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
      governorate: fd.get("governorate") ?? "",
      city: fd.get("governorate") || "--",
      address: fd.get("address") ?? "",
    });
    if (r.success) return {};
    const raw = firstErrors(r.error);
    const out: Record<string, string> = {};
    for (const f of CUSTOMER_FIELDS) if (raw[f]) out[f] = raw[f];
    return out;
  }

  function showErrors(e: Record<string, string>) {
    setErrors(e);
    for (const f of CUSTOMER_FIELDS) if (e[f]) note("refused", { name: f });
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
    try {
      const fd = new FormData(formRef.current!);
      sessionStorage.setItem("ld_form", JSON.stringify(Object.fromEntries(CUSTOMER_FIELDS.map((k) => [k, fd.get(k) ?? ""]))));
    } catch {
      /* rien */
    }
    if (tried) setErrors(validate());
  }

  /* Elle revient (Modifier, un autre livre, Retour, page rechargée) : ce qu'elle avait écrit est encore là */
  useEffect(() => {
    if (!ready) return;
    try {
      const kept = JSON.parse(sessionStorage.getItem("ld_form") ?? "{}") as Record<string, string>;
      for (const k of CUSTOMER_FIELDS) {
        const el = document.getElementById(`${k}-input`) as HTMLInputElement | HTMLSelectElement | null;
        if (el && !el.value && kept[k]) el.value = kept[k];
      }
    } catch {
      /* rien */
    }
  }, [ready]);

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
    try {
      fd.set("from", sessionStorage.getItem("ld_from") ?? "");
    } catch {
      /* rien */
    }
    // le total qu'elle a sous les yeux : le serveur ne passe jamais la commande à un autre prix
    fd.set("seen", String(total));
    setSent(items.map((i) => i.lineId));
    startTransition(() => action(fd));
  }

  /* Retirer un article, sans question : « Annuler » le remet à sa place */
  const [gone, setGone] = useState<{ item: CartItem; index: number } | null>(null);
  const remove = (item: CartItem, index: number) => {
    removeItem(item.lineId);
    setGone({ item, index });
  };
  const undo = gone && !items.some((i) => i.lineId === gone.item.lineId) && (
    <div role="status" className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl bg-night-50 py-1 ps-4 pe-1 text-[14px] font-bold">
      <span className="min-w-0 truncate text-muted">{t("cart.removed", { title: itemTitle(gone.item, lang) })}</span>
      <button type="button" onClick={() => { restoreItem(gone.item, gone.index); setGone(null); }} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-extrabold text-night-700"><Undo2 className="size-4" /> {t("cart.undo")}</button>
    </div>
  );

  const errorCount = Object.keys(errors).length;
  // le livre refusé, retrouvé par son nom de ligne : une fois retiré, le message part avec lui
  const bad = state.item === undefined ? undefined : items.find((i) => i.lineId === sent[state.item!]);
  const serverMsg =
    message && (state.item === undefined || bad)
      ? t(message, { ...(bad ? { title: itemTitle(bad, lang) } : {}), ...(state.vars ?? {}) })
      : null;

  if (path === "/commande/merci") return <Thanks />;

  const page = (body: React.ReactNode, center = false) => (
    <div className={cn("container-wide pt-4 pb-6 md:pt-6", center && "text-center")}>
      <h1 className="text-2xl font-semibold sm:text-3xl">{t("co.title")}</h1>
      {body}
    </div>
  );

  if (!ready) return page(<div className="flex min-h-[calc(100svh-5.5rem)] justify-center pt-24"><Loader2 className="size-6 animate-spin text-night-500" /></div>);

  if (state.ok) {
    return page(
      <div className="flex min-h-[calc(100svh-5.5rem)] flex-col items-center gap-3 pt-24 text-muted">
        <Loader2 className="size-6 animate-spin text-night-500" /> {t("co.sending")}
      </div>,
    );
  }

  if (items.length === 0) {
    return page(
      <div className="card mx-auto mt-6 max-w-md p-8 text-center">
        <Lili pose="sleep" className="mx-auto size-32" />
        <p className="mt-3 font-display text-xl font-semibold">{t("cart.empty_title")}</p>
        <p className="mt-1 text-balance text-muted">{t("cart.empty_text")}</p>
        <Link href="/histoires" className="btn-primary mt-6">{t("cart.see_stories")}</Link>
        {undo}
      </div>,
      true,
    );
  }

  const fieldErr = (k: string) => (errors[k] ? t(errors[k]) : undefined);

  return page(
    <form ref={formRef} onSubmit={onSubmit} onChange={onChange} noValidate className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_430px] lg:items-start lg:gap-x-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {/* À gauche sur ordinateur : ce qu'elle commande, et une histoire de plus d'un seul appui */}
      <div className="grid gap-3 lg:row-span-2">
        <section className="card p-4">
          <ul className="divide-y divide-ink/5">
            {items.map((item, i) => (
              <CartLine key={item.lineId} item={item} index={i} highlight={bad?.lineId === item.lineId && !pending} onRemove={() => remove(item, i)} />
            ))}
          </ul>
          {undo}
        </section>
        <PackOffer stories={stories} />
        <Link href="/histoires" className="mx-auto flex min-h-11 items-center gap-1.5 text-center text-[15px] font-extrabold text-night-700">
          <Plus className="size-[18px] shrink-0" strokeWidth={3} /> {t(items.some((i) => isBook(i.audience)) ? "cart.add_another" : items.some((i) => i.audience === "stickers") ? "cart.see_stories" : "cart.add_first")}
        </Link>
      </div>

      {/* Les coordonnées, le total et le bouton : une seule carte, visible sans descendre sur ordinateur */}
      <div className="lg:sticky lg:top-24">
        <section className="card space-y-3.5 p-4 sm:p-5 bas:space-y-2 bas:py-4 bas:[&_.field]:py-2.5">
          <h2 className="text-[1.25rem] leading-snug font-semibold">{t("co.where")}</h2>
          <Field id="customerName" label={t("co.name")} error={fieldErr("customerName")}>
            <input id="customerName-input" name="customerName" maxLength={80} autoComplete="name" placeholder={t("co.name_ph")} aria-invalid={!!errors.customerName} className={cn("field", errors.customerName && "field-error")} />
          </Field>
          <Field id="phone" label={t("co.phone")} error={fieldErr("phone")}>
            <PhoneInput name="phone" invalid={!!errors.phone} autoComplete="tel" />
          </Field>
          <Field id="governorate" label={t("co.gov")} error={fieldErr("governorate")}>
            <div className="relative">
              <select id="governorate-input" name="governorate" defaultValue="" aria-invalid={!!errors.governorate} className={cn("field appearance-none pe-9", errors.governorate && "field-error")}>
                <option value="" disabled>{t("co.gov_choose_short")}</option>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>{lang === "ar" ? GOVERNORATES_AR[g] : g}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            </div>
          </Field>
          <Field id="address" label={t("co.address")} error={fieldErr("address")}>
            <input id="address-input" name="address" maxLength={250} autoComplete="street-address" placeholder={t("co.address_ph")} aria-invalid={!!errors.address} className={cn("field", errors.address && "field-error")} />
          </Field>
        </section>

        {/* Le total, juste au-dessus du bouton */}
        <CartTotals className="card mt-3 p-4 sm:px-5 bas:py-3" />

        {/* Bouton final, toujours visible en bas sur téléphone, d'un bord à l'autre (-mx-3 : la marge de .container-wide) */}
        <div className="sticky bottom-0 z-20 -mx-3 mt-4 [@media(max-height:560px)]:static border-t border-ink/5 bg-cream/95 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 lg:mt-3">
          {errorCount > 0 && (
            <button type="button" onClick={() => showErrors(errors)} className="mb-2 flex w-full items-center justify-center gap-1.5 text-sm font-extrabold text-coral-600">
              <BrandIcon name="point" className="size-6" /> {t("co.missing", { n: errorCount })}
            </button>
          )}
          {serverMsg && errorCount === 0 && (
            <p role="alert" className="mb-2 rounded-2xl bg-coral-50 px-4 py-3 text-center text-[14px] font-bold text-coral-700">{serverMsg}</p>
          )}
          <button type="submit" disabled={pending} className="btn-primary min-h-14 w-full text-[17px]">
            {pending ? (
              <><Loader2 className="size-5 animate-spin" /> {t("co.sending")}</>
            ) : (
              <span className="leading-tight">
                {t("co.submit", { price: price(total) })}
                {/* le prix du livre + la livraison : le total ne surprend pas, même si le détail est plus bas */}
                <span className="block text-[14px] font-bold text-white">{deliveryFee ? t("co.with_fee", { price: price(deliveryFee) }) : t("co.with_free")}</span>
              </span>
            )}
          </button>
          {slow && <p role="status" className="mt-2 rounded-2xl bg-gold/25 px-4 py-3 text-center text-[14px] font-bold text-ink">{t("co.slow")}</p>}
          {/* Et ensuite ? en une ligne */}
          <p className="mt-2 text-center text-[min(12.5px,3.25vw)] font-bold whitespace-nowrap text-muted">{t("co.mini_1")} · {t("co.mini_2")} · {t("co.mini_3")}</p>
        </div>
      </div>
    </form>,
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div id={`f-${id}`} className="rounded-2xl">
      <label htmlFor={`${id}-input`} className="label">{label}</label>
      {children}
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
        aria-invalid={invalid}
        className={cn("field pl-[4.25rem] text-start text-lg tracking-wide", invalid && "field-error")}
      />
    </div>
  );
}
