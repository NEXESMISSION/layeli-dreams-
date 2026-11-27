"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Minus, Pencil, Plus, ShoppingBag, Sparkles, X, CheckCircle2, XCircle } from "lucide-react";
import { useShop, itemHeroes, type CartPhoto } from "./ShopProvider";
import { PhotoSlot, ErrorText } from "./PhotoSlot";
import { WhatsAppIcon } from "@/components/icons";
import { cn, whatsappLink } from "@/lib/format";

export type WizardStory = {
  id: string;
  slug: string;
  titles: { fr: string; ar: string };
  coverUrl: string;
  audience: "kids" | "couples";
  price: number;
  photosRequired: number;
};

type Draft = {
  heroName: string;
  partnerName: string;
  age: string;
  gender: "" | "boy" | "girl";
  specialDate: string;
  dedication: string;
  photos: (CartPhoto | null)[];
  quantity: number;
};

const emptyDraft = (): Draft => ({
  heroName: "",
  partnerName: "",
  age: "",
  gender: "",
  specialDate: "",
  dedication: "",
  photos: [],
  quantity: 1,
});

type StepKey = "hero" | "photos" | "message" | "review";

/** Fait « trembler » et briller un élément pour montrer où est le problème */
function flash(el: HTMLElement | null) {
  if (!el) return;
  el.classList.remove("attention");
  void el.offsetWidth;
  el.classList.add("attention");
}

export function StoryWizard({ story, editLineId, autoOpen }: { story: WizardStory; editLineId?: string; autoOpen?: boolean }) {
  const { t, lang, price, items, ready, addItem, replaceItem, openDrawer, settings } = useShop();
  const title = lang === "ar" ? story.titles.ar || story.titles.fr : story.titles.fr;
  const flow: StepKey[] = ["hero", "photos", "message", "review"];

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<Record<number, boolean>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [savedMode, setSavedMode] = useState<"added" | "saved">("added");
  const [lastHero, setLastHero] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const editHandled = useRef(false);

  const couples = story.audience === "couples";
  const slots = couples ? Math.max(2, story.photosRequired) : Math.max(1, story.photosRequired);
  const photos = Array.from({ length: slots }, (_, i) => draft.photos[i] ?? null);
  const name = draft.heroName.trim();
  const partner = draft.partnerName.trim();
  const done = step >= flow.length;
  const current: StepKey | "done" = done ? "done" : flow[step];
  const stepOf = (k: StepKey) => flow.indexOf(k);

  /* ----- ouverture / fermeture ----- */
  const openWizard = useCallback((atStep = 0) => {
    setStep(atStep);
    setErrors({});
    setOpen(true);
    history.pushState({ wizard: true }, "");
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    if (history.state?.wizard) history.back();
  }, []);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    const onPop = () => setOpen(false); // bouton « retour » du téléphone
    window.addEventListener("popstate", onPop);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("popstate", onPop);
    };
  }, [open]);

  // Mode « Modifier » depuis le panier : on recharge le livre et on ouvre la vérification
  useEffect(() => {
    if (!ready || !editLineId || editHandled.current) return;
    editHandled.current = true;
    const item = items.find((i) => i.lineId === editLineId && i.storyId === story.id);
    if (!item) return;
    const p = item.personalization;
    setDraft({
      heroName: p.heroName,
      partnerName: p.partnerName ?? "",
      age: p.age ?? "",
      gender: p.gender ?? "",
      specialDate: p.specialDate ?? "",
      dedication: p.dedication ?? "",
      photos: [...item.photos],
      quantity: item.quantity,
    });
    setEditing(editLineId);
    openWizard(flow.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, editLineId, items, story.id, openWizard]);

  // Arrivée depuis la lecture (« Créer ce livre pour Adam ») : on ouvre avec le prénom déjà rempli
  useEffect(() => {
    if (!autoOpen || editLineId || editHandled.current) return;
    editHandled.current = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem("ld_prefill") ?? "null");
      if (saved?.slug === story.slug) {
        setDraft((d) => ({
          ...d,
          heroName: String(saved.heroName ?? "").slice(0, 40),
          partnerName: String(saved.partnerName ?? "").slice(0, 40),
          gender: saved.gender === "girl" || saved.gender === "boy" ? saved.gender : "",
        }));
      }
      sessionStorage.removeItem("ld_prefill");
    } catch {
      /* rien */
    }
    window.history.replaceState(null, "", `/histoires/${story.slug}`);
    openWizard(0);
  }, [autoOpen, editLineId, story.slug, openWizard]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  /* ----- saisie ----- */
  function clearError(key?: string) {
    if (key && errors[key]) setErrors(({ [key]: _, ...rest }) => rest);
  }

  function update<K extends keyof Draft>(key: K, value: Draft[K], errorKey?: string) {
    setDraft((d) => ({ ...d, [key]: value }));
    clearError(errorKey);
  }

  function setPhoto(i: number, p: CartPhoto | null) {
    setDraft((d) => {
      const next = [...d.photos];
      next[i] = p;
      return { ...d, photos: next };
    });
    clearError(`photo-${i}`);
  }

  function slotLabel(i: number) {
    if (couples) return t("wz.photo_of", { name: (i === 0 ? name : i === 1 ? partner : "") || t("wz.photo_n", { n: i + 1 }) });
    return i === 0 && name ? t("wz.photo_of", { name }) : t("wz.photo_n", { n: i + 1 });
  }

  /* ----- vérification d'une étape : montre précisément ce qui manque ----- */
  function validate(k: StepKey): Record<string, string> {
    const e: Record<string, string> = {};
    if (k === "hero") {
      if (couples) {
        if (!name) e.heroName = t("err.name1");
        if (!partner) e.partnerName = t("err.name2");
      } else {
        if (!name) e.heroName = t("err.name_kid");
        if (!draft.gender) e.gender = t("err.gender");
      }
    }
    if (k === "photos") {
      for (let i = 0; i < slots; i++) {
        if (uploading[i]) e[`photo-${i}`] = t("err.wait_upload");
        else if (!photos[i]) {
          const who = couples ? (i === 0 ? name : partner) : name;
          e[`photo-${i}`] = who ? t("err.photo_of", { name: who }) : t("err.photo");
        }
      }
    }
    return e;
  }

  function showErrors(e: Record<string, string>) {
    setErrors(e);
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => {
      const el = document.getElementById(`wz-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      flash(el);
      const input = el?.querySelector<HTMLElement>("input:not([type=file]), textarea");
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 250);
    });
  }

  function next() {
    if (done) return;
    const e = validate(flow[step]);
    if (Object.keys(e).length) return showErrors(e);
    setErrors({});
    setStep((s) => s + 1);
  }

  function back() {
    if (step === 0 || done) return close();
    setErrors({});
    setStep((s) => s - 1);
  }

  function submit() {
    // re-vérifie tout et renvoie à la 1re étape incomplète
    for (const k of flow) {
      const e = validate(k);
      if (Object.keys(e).length) {
        setStep(stepOf(k));
        setTimeout(() => showErrors(e), 50);
        return;
      }
    }
    const payload = {
      storyId: story.id,
      slug: story.slug,
      titles: story.titles,
      coverUrl: story.coverUrl,
      audience: (couples ? "couples" : "kids") as "kids" | "couples",
      unitPrice: story.price,
      quantity: draft.quantity,
      personalization: {
        heroName: name,
        ...(couples ? { partnerName: partner, specialDate: draft.specialDate.trim() || undefined } : {}),
        ...(!couples ? { age: draft.age || undefined, gender: draft.gender || undefined } : {}),
        dedication: draft.dedication.trim() || undefined,
      },
      photos: photos.filter(Boolean) as CartPhoto[],
    };
    if (editing) {
      replaceItem(editing, payload);
      setSavedMode("saved");
    } else {
      addItem(payload);
      setSavedMode("added");
    }
    setLastHero(itemHeroes(payload));
    setStep(flow.length);
  }

  function startAnother() {
    setDraft(emptyDraft());
    setEditing(null);
    setErrors({});
    setStep(0);
  }

  const busy = Object.values(uploading).some(Boolean);
  const firstError = Object.values(errors)[0];
  const nextLabel = current === "hero" ? t(slots > 1 ? "wz.next_photos" : "wz.next_photo") : current === "photos" ? t("wz.next_message") : t("wz.next_review");
  const ctaLabel = t(couples ? "story.cta_couple" : "story.cta_kid");

  /* ----- rendu ----- */
  return (
    <>
      {/* Bouton d'appel (dans la page) */}
      <div className="space-y-2">
        <button type="button" onClick={() => openWizard(0)} className="btn-primary w-full text-[17px]">
          <Sparkles className="size-5" /> {ctaLabel}
        </button>
        <p className="text-center text-sm font-semibold text-muted">{t("story.cta_hint", { n: flow.length })}</p>
      </div>

      {/* Barre collante (mobile) */}
      {!open && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/5 bg-white/95 px-4 pt-3 backdrop-blur md:hidden">
          <div className="mb-3 flex items-center gap-3">
            <div className="shrink-0">
              <p className="text-xs text-muted">{title.length > 22 ? `${title.slice(0, 22)}…` : title}</p>
              <p className="text-lg leading-tight font-extrabold">{price(story.price)}</p>
            </div>
            <button type="button" onClick={() => openWizard(0)} className="btn-primary flex-1 px-4">
              <Sparkles className="size-5" /> {t("story.cta_short")}
            </button>
          </div>
        </div>
      )}

      {/* L'assistant plein écran */}
      {open && (
        <div className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-cream" role="dialog" aria-modal="true" aria-label={title}>
          {/* En-tête : retour, titre, étape, fermer */}
          <div className="border-b border-ink/5 bg-white">
            <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2.5">
              <button type="button" onClick={back} className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-sand" aria-label={t("common.back")}>
                <ArrowLeft className="size-5 rtl:rotate-180" />
              </button>
              <div className="min-w-0 flex-1 text-center">
                <p className="truncate text-[15px] font-extrabold">{title}</p>
                {!done && <p className="text-xs font-bold text-muted">{t("wz.step_of", { n: step + 1, total: flow.length })}</p>}
              </div>
              <button type="button" onClick={close} className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-sand" aria-label={t("common.close")}>
                <X className="size-5" />
              </button>
            </div>
            {!done && (
              <div className="mx-auto flex max-w-xl gap-1.5 px-4 pb-3" aria-hidden>
                {flow.map((_, i) => (
                  <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-coral-500" : "bg-ink/10")} />
                ))}
              </div>
            )}
          </div>

          {/* Contenu de l'étape */}
          <div ref={bodyRef} className="flex-1 overflow-y-auto overscroll-contain">
            <div key={step} className="mx-auto max-w-xl animate-step px-5 pt-6 pb-10">
              {items.length > 0 && step === 0 && !editing && (
                <p className="mb-5 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
                  <BookOpen className="size-4 shrink-0" />
                  {t("wz.another_banner", { n: items.length })}
                </p>
              )}

              {/* ÉTAPE « LE HÉROS » */}
              {current === "hero" && !couples && (
                <div className="space-y-7">
                  <StepTitle title={t("wz.s1_title_kid")} sub={t("wz.s1_sub_kid")} />
                  <div id="wz-heroName">
                    <label htmlFor="heroName" className="label text-[15px]">{t("wz.name_label_kid")}</label>
                    <input
                      id="heroName"
                      value={draft.heroName}
                      onChange={(e) => update("heroName", e.target.value, "heroName")}
                      placeholder={t("wz.name_ph_kid")}
                      maxLength={40}
                      autoComplete="off"
                      enterKeyHint="next"
                      className={cn("field py-4 text-lg font-bold", errors.heroName && "field-error")}
                    />
                    {errors.heroName && <ErrorText>{errors.heroName}</ErrorText>}
                  </div>
                  <div id="wz-gender" className="rounded-3xl">
                    <p className="label text-[15px]">{t("wz.gender_label")}</p>
                    <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t("wz.gender_label")}>
                      {(
                        [
                          ["boy", "👦", t("wz.boy")],
                          ["girl", "👧", t("wz.girl")],
                        ] as const
                      ).map(([v, emoji, label]) => (
                        <button
                          key={v}
                          type="button"
                          role="radio"
                          aria-checked={draft.gender === v}
                          onClick={() => update("gender", v, "gender")}
                          className={cn(
                            "flex flex-col items-center gap-1 rounded-3xl py-4 text-[16px] font-extrabold ring-2 transition",
                            draft.gender === v ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink ring-ink/10",
                            errors.gender && "ring-coral-400",
                          )}
                        >
                          <span className="text-3xl" aria-hidden>{emoji}</span>
                          {label}
                        </button>
                      ))}
                    </div>
                    {errors.gender && <ErrorText>{errors.gender}</ErrorText>}
                  </div>
                  <div>
                    <p className="label text-[15px]">
                      {t("wz.age_label")} <span className="font-semibold text-muted">({t("common.optional")})</span>
                    </p>
                    <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={t("wz.age_label")}>
                      {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((a) => (
                        <button
                          key={a}
                          type="button"
                          role="radio"
                          aria-checked={draft.age === a}
                          aria-label={t("wz.age_years", { n: Number(a) })}
                          onClick={() => update("age", draft.age === a ? "" : a)}
                          className={cn(
                            "rounded-2xl py-3 text-lg font-extrabold ring-1 transition",
                            draft.age === a ? "bg-coral-500 text-white ring-coral-500" : "bg-white text-ink ring-ink/10",
                          )}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                    {draft.age && <p className="mt-2 text-sm font-bold text-coral-600">{t("wz.age_years", { n: Number(draft.age) })}</p>}
                  </div>
                </div>
              )}

              {current === "hero" && couples && (
                <div className="space-y-6">
                  <StepTitle title={t("wz.s1_title_couple")} sub={t("wz.s1_sub_couple")} />
                  <div id="wz-heroName">
                    <label htmlFor="heroName" className="label text-[15px]">{t("wz.name1_label")}</label>
                    <input id="heroName" value={draft.heroName} onChange={(e) => update("heroName", e.target.value, "heroName")} placeholder={t("wz.name1_ph")} maxLength={40} autoComplete="off" className={cn("field py-4 text-lg font-bold", errors.heroName && "field-error")} />
                    {errors.heroName && <ErrorText>{errors.heroName}</ErrorText>}
                  </div>
                  <div id="wz-partnerName">
                    <label htmlFor="partnerName" className="label text-[15px]">{t("wz.name2_label")}</label>
                    <input id="partnerName" value={draft.partnerName} onChange={(e) => update("partnerName", e.target.value, "partnerName")} placeholder={t("wz.name2_ph")} maxLength={40} autoComplete="off" className={cn("field py-4 text-lg font-bold", errors.partnerName && "field-error")} />
                    {errors.partnerName && <ErrorText>{errors.partnerName}</ErrorText>}
                  </div>
                  <div>
                    <label htmlFor="specialDate" className="label text-[15px]">
                      {t("wz.date_label")} <span className="font-semibold text-muted">({t("common.optional")})</span>
                    </label>
                    <input id="specialDate" value={draft.specialDate} onChange={(e) => update("specialDate", e.target.value)} placeholder={t("wz.date_ph")} maxLength={40} className="field" />
                  </div>
                </div>
              )}

              {/* ÉTAPE « LES PHOTOS » */}
              {current === "photos" && (
                <div className="space-y-6">
                  <StepTitle title={couples ? t("wz.s2_title_couple") : t("wz.s2_title_kid", { name })} sub={t(couples ? "wz.s2_sub_couple" : "wz.s2_sub")} />
                  {photos.map((p, i) => (
                    <PhotoSlot
                      key={i}
                      id={`wz-photo-${i}`}
                      label={slotLabel(i)}
                      photo={p}
                      onChange={(np) => setPhoto(i, np)}
                      onUploading={(b) => setUploading((u) => ({ ...u, [i]: b }))}
                      error={errors[`photo-${i}`]}
                    />
                  ))}
                  <PhotoTips />
                </div>
              )}

              {/* ÉTAPE « LE PETIT MOT » */}
              {current === "message" && (
                <div className="space-y-5">
                  <StepTitle title={couples ? t("wz.s3_title_couple") : t("wz.s3_title", { name })} sub={t("wz.s3_sub")} />
                  <div>
                    <textarea
                      value={draft.dedication}
                      onChange={(e) => update("dedication", e.target.value)}
                      rows={5}
                      maxLength={400}
                      placeholder={t("wz.s3_ph")}
                      className="field resize-none text-[17px]"
                      aria-label={t("wz.message")}
                    />
                    <p className="mt-1 text-end text-xs text-muted">{draft.dedication.length}/400</p>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-bold text-muted">{t("wz.s3_ideas")}</p>
                    <div className="flex flex-col gap-2">
                      {(couples ? ["wz.idea_couple_1", "wz.idea_couple_2"] : ["wz.idea_kid_1", "wz.idea_kid_2"]).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => update("dedication", t(k))}
                          className="rounded-2xl bg-white px-4 py-3 text-start text-[15px] ring-1 ring-ink/10 transition hover:bg-night-50"
                        >
                          “{t(k)}”
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE « VÉRIFICATION » */}
              {current === "review" && (
                <div className="space-y-4">
                  <StepTitle title={editing ? t("wz.edit_title", { name: couples ? `${name} & ${partner}` : name }) : t("wz.s4_title")} sub={t("wz.s4_sub")} />
                  <div className="card flex items-center gap-4 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={story.coverUrl} alt="" className="h-24 w-[72px] rounded-xl object-cover" />
                    <div>
                      <p className="font-display text-lg font-semibold">{title}</p>
                      <p className="text-[15px] font-extrabold text-coral-600">{price(story.price)}</p>
                    </div>
                  </div>

                  <ReviewRow label={couples ? t("wz.heroes") : t("wz.hero")} onEdit={() => setStep(stepOf("hero"))} editLabel={t("common.edit")}>
                    <p className="text-lg font-extrabold">{couples ? `${name} & ${partner}` : name}</p>
                    {!couples && (
                      <p className="text-[15px] text-muted">
                        {draft.gender === "boy" ? `👦 ${t("wz.boy")}` : draft.gender === "girl" ? `👧 ${t("wz.girl")}` : ""}
                        {draft.age ? ` · ${t("wz.age_years", { n: Number(draft.age) })}` : ""}
                      </p>
                    )}
                    {couples && draft.specialDate && <p className="text-[15px] text-muted">{draft.specialDate}</p>}
                  </ReviewRow>

                  <ReviewRow label={t("wz.photos")} onEdit={() => setStep(stepOf("photos"))} editLabel={t("common.edit")}>
                    <div className="flex gap-2">
                      {photos.map((p, i) =>
                        p ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={p.id} src={p.thumb} alt={slotLabel(i)} className="size-16 rounded-xl object-cover" />
                        ) : null,
                      )}
                    </div>
                  </ReviewRow>

                  <ReviewRow label={t("wz.message")} onEdit={() => setStep(stepOf("message"))} editLabel={t("common.edit")}>
                    <p className={cn("text-[15px]", !draft.dedication && "text-muted")}>
                      {draft.dedication ? `“${draft.dedication}”` : t("wz.no_message")}
                    </p>
                  </ReviewRow>

                  <div className="card p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-extrabold">{t("wz.qty")}</p>
                      <div className="flex items-center rounded-full bg-sand p-1">
                        <button type="button" onClick={() => update("quantity", Math.max(1, draft.quantity - 1))} disabled={draft.quantity <= 1} className="flex size-10 items-center justify-center rounded-full bg-white shadow-sm disabled:opacity-40" aria-label={t("cart.less")}>
                          <Minus className="size-4" />
                        </button>
                        <span className="w-9 text-center text-lg font-extrabold">{draft.quantity}</span>
                        <button type="button" onClick={() => update("quantity", Math.min(20, draft.quantity + 1))} className="flex size-10 items-center justify-center rounded-full bg-white shadow-sm" aria-label={t("cart.more")}>
                          <Plus className="size-4" />
                        </button>
                      </div>
                    </div>
                    {!couples && <p className="mt-2 text-[13px] text-muted">{t("wz.qty_hint")}</p>}
                  </div>
                </div>
              )}

              {/* TERMINÉ */}
              {done && (
                <div className="pt-4 text-center">
                  <div className="relative mx-auto w-fit">
                    {photos[0]?.thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photos[0].thumb} alt="" className="size-28 animate-pop rounded-full object-cover ring-4 ring-white shadow-lift" />
                    ) : (
                      <div className="flex size-28 items-center justify-center rounded-full bg-emerald-100"><BookOpen className="size-10 text-emerald-600" /></div>
                    )}
                    <span className="absolute -end-1 -bottom-1 flex size-10 animate-pop items-center justify-center rounded-full bg-emerald-500 text-white ring-4 ring-cream">
                      <Check className="size-5" strokeWidth={3} />
                    </span>
                  </div>
                  <h2 className="mt-5 text-3xl font-semibold">{savedMode === "saved" ? t("wz.done_saved") : t("wz.done_title")}</h2>
                  <p className="mt-2 text-[17px] text-muted">{t("wz.done_text", { name: lastHero })}</p>

                  <p className="mt-8 mb-3 text-sm font-extrabold tracking-wide text-muted uppercase">{t("wz.done_q")}</p>
                  <div className="grid gap-3 text-start">
                    <Link href="/commande" className="btn-primary w-full text-[17px]">
                      {t("wz.done_finish")} <ArrowRight className="size-5 rtl:rotate-180" />
                    </Link>
                    {!couples && (
                      <button type="button" onClick={startAnother} className="flex items-center gap-3 rounded-3xl bg-white p-4 text-start text-[16px] font-extrabold ring-2 ring-night-100 transition hover:bg-night-50">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-night-50 text-xl" aria-hidden>👧</span>
                        <span className="flex-1">{t("wz.done_same")}</span>
                        <Plus className="size-5 text-night-500" />
                      </button>
                    )}
                    <Link href={`/histoires?pour=${couples ? "couples" : "enfants"}`} className="flex items-center gap-3 rounded-3xl bg-white p-4 text-start text-[16px] font-extrabold ring-2 ring-night-100 transition hover:bg-night-50">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-night-50 text-xl" aria-hidden>📚</span>
                      <span className="flex-1">{t("wz.done_other")}</span>
                      <ArrowRight className="size-5 text-night-500 rtl:rotate-180" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        setTimeout(openDrawer, 50);
                      }}
                      className="mt-1 flex items-center justify-center gap-2 py-2 text-[15px] font-bold text-night-700"
                    >
                      <ShoppingBag className="size-4" /> {t("wz.done_cart")} ({t("cart.books", { n: items.reduce((n, i) => n + i.quantity, 0) })})
                    </button>
                  </div>
                </div>
              )}

              {!done && settings.whatsapp && (
                <a href={whatsappLink(settings.whatsapp, t("contact.wa_text"))} target="_blank" rel="noopener noreferrer" className="mt-10 flex items-center justify-center gap-2 text-sm font-bold text-muted">
                  <WhatsAppIcon className="size-4 text-[#25D366]" /> {t("wz.help")}
                </a>
              )}
            </div>
          </div>

          {/* Pied : message d'erreur qui montre le problème + bouton principal */}
          {!done && (
            <div className="pb-safe border-t border-ink/5 bg-white">
              <div className="mx-auto max-w-xl px-4 pt-3 pb-3">
                {firstError && (
                  <button type="button" onClick={() => showErrors(errors)} className="mb-2 flex w-full animate-fade-in items-center justify-center gap-1.5 text-sm font-extrabold text-coral-600">
                    <span aria-hidden>👆</span> {firstError}
                  </button>
                )}
                {current !== "review" ? (
                  <div className="flex gap-2">
                    {current === "message" && !draft.dedication && (
                      <button type="button" onClick={next} className="btn-ghost shrink-0 px-4 text-sm">{t("wz.skip")}</button>
                    )}
                    <button type="button" onClick={next} disabled={current === "photos" && busy} className="btn-primary flex-1 text-[16px]">
                      {current === "photos" && busy ? t("wz.photo_uploading") : nextLabel} <ArrowRight className="size-5 rtl:rotate-180" />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={submit} className="btn-primary w-full text-[16px]">
                    {editing ? <><Pencil className="size-5" /> {t("wz.save")}</> : <><ShoppingBag className="size-5" /> {t("wz.add", { price: price(story.price * draft.quantity) })}</>}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h2 className="text-[1.7rem] leading-tight font-semibold">{title}</h2>
      {sub && <p className="mt-1.5 text-[15px] text-muted">{sub}</p>}
    </div>
  );
}

function ReviewRow({ label, onEdit, editLabel, children }: { label: string; onEdit: () => void; editLabel: string; children: React.ReactNode }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-extrabold tracking-wide text-muted uppercase">{label}</p>
        {children}
      </div>
      <button type="button" onClick={onEdit} className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-night-50 px-3 text-sm font-extrabold text-night-700">
        <Pencil className="size-3.5" /> {editLabel}
      </button>
    </div>
  );
}

function PhotoTips() {
  const { t } = useShop();
  return (
    <div className="grid grid-cols-2 gap-2 text-[13px]">
      <div className="rounded-2xl bg-emerald-50 p-3">
        <p className="mb-1.5 font-extrabold text-emerald-800">{t("wz.tip_good")}</p>
        <p className="flex items-center gap-1.5 text-emerald-900"><CheckCircle2 className="size-4 shrink-0 text-emerald-600" /> {t("wz.tip_face")}</p>
        <p className="mt-1 flex items-center gap-1.5 text-emerald-900"><CheckCircle2 className="size-4 shrink-0 text-emerald-600" /> {t("wz.tip_light")}</p>
      </div>
      <div className="rounded-2xl bg-coral-50 p-3">
        <p className="mb-1.5 font-extrabold text-coral-700">{t("wz.tip_bad")}</p>
        <p className="flex items-center gap-1.5 text-coral-800"><XCircle className="size-4 shrink-0 text-coral-500" /> {t("wz.tip_blur")}</p>
        <p className="mt-1 flex items-center gap-1.5 text-coral-800"><XCircle className="size-4 shrink-0 text-coral-500" /> {t("wz.tip_glasses")}</p>
      </div>
    </div>
  );
}
