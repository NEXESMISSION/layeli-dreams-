"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Check, Loader2, PenLine, Plus, X } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { personalize } from "@/content/stories/types";
import { childName, setChildName } from "@/lib/child-name";
import { INSIDES, MAX_WORDS } from "@/lib/constants";
import { keepDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { note } from "@/lib/measure";
import { addKid, countStories, dropKid, giveStory, MAX_KIDS, MAX_STORIES, toggleFor, type Kid, type Who } from "@/lib/pack-kids";
import type { PackStory } from "@/lib/pack-stories";
import { useOverlay } from "@/lib/use-overlay";
import type { Lang } from "@/i18n/dict";
import { BookCover } from "./BookCover";
import { ErrorText } from "./ErrorText";
import { PickCard } from "./PackParts";
import { Photos } from "./Photos";
import { Segment } from "./Segment";
import { useShop, type CartItem } from "./ShopProvider";
import css from "./pack.module.css";

type Props = {
  stories: PackStory[];
  genders: readonly Who[];
  kids: Kid[];
  setKids: React.Dispatch<React.SetStateAction<Kid[]>>;
  bookLang: Lang;
  setBookLang: (v: Lang) => void;
  full: number;
  discount: number;
  onClose: () => void;
  onDone: () => void;
};

/** « C'est pour qui ? » : une case par enfant. Le prénom, l'âge, les photos, et ses histoires à lui. */
export function PackFinish({ stories, genders, kids, setKids, bookLang, setBookLang, full, discount, onClose, onDone }: Props) {
  const { t, lang, price, settings, addItem } = useShop();
  const router = useRouter();
  /** l'enfant dont on choisit les histoires, dans la même fenêtre */
  const [picking, setPicking] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [leaving, setLeaving] = useState(false);
  const fresh = useRef<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useOverlay(true, () => {
    if (!picking) return onClose();
    // la touche Retour a pris la place de la fenêtre dans l'historique : on la remet, la fenêtre reste ouverte
    setPicking(null);
    if (!window.history.state?.ldSheet) window.history.pushState({ ...window.history.state, ldSheet: true }, "");
  });

  const total = full - discount, count = countStories(kids), uploading = Object.values(busy).some(Boolean);
  const free = settings.deliveryFee === 0 || (settings.freeDeliveryFrom > 0 && total >= settings.freeDeliveryFrom);
  const book = (id: string) => stories.find((s) => s.id === id);
  const set = (id: string, c: (k: Kid) => Partial<Kid>) => {
    setKids((all) => all.map((k) => (k.id === id ? { ...k, ...c(k) } : k)));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !key.startsWith(`${id}-`))));
  };
  const sample = (g: Who) => t(g === "girl" ? "reader.default_girl" : "reader.default_boy");

  useEffect(() => router.prefetch("/commande"), [router]);

  // l'enfant qu'on vient d'ajouter : sa case arrive sous les yeux
  useEffect(() => {
    if (picking || !fresh.current) return;
    document.getElementById(`pk-${fresh.current}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    fresh.current = null;
  }, [picking, kids.length]);
  useEffect(() => {
    if (picking) scroller.current?.scrollTo(0, 0);
  }, [picking]);

  function another(g: Who) {
    const next = addKid(kids, g), kid = next.at(-1)!;
    fresh.current = kid.id;
    setKids(next);
    // aucune histoire à partager : elle choisit la sienne tout de suite
    if (!kid.stories.length) setPicking(kid.id);
  }

  function order(ev: React.FormEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    if (picking) return setPicking(null);
    const e: Record<string, string> = {};
    for (const k of kids) {
      const name = k.name.trim();
      if (!k.stories.length) e[`${k.id}-stories`] = name ? t("err.stories_of", { name }) : t("err.stories");
      if (!name) e[`${k.id}-name`] = t("err.name_kid");
      if (!k.photos.length) e[`${k.id}-photo`] = name ? t("err.photo_of", { name }) : t("err.photo");
    }
    setErrors(e);
    for (const f of new Set(Object.keys(e).map((key) => key.split("-")[1]))) note("refused", { name: f });
    const first = Object.keys(e)[0];
    if (first) {
      const el = document.getElementById(`pk-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return el?.focus({ preventScroll: true });
    }
    setLeaving(true);
    onDone();
    for (const k of kids)
      for (const s of k.stories.flatMap((id) => book(id) ?? [])) {
        const item: Omit<CartItem, "lineId"> = {
          storyId: s.id, slug: s.slug, titles: s.titles, coverUrl: s.coverUrl, audience: "kids", unitPrice: s.price, quantity: 1,
          personalization: { heroName: k.name.trim(), age: k.age.trim() || undefined, gender: k.gender, inside: k.inside, lang: bookLang, dedication: k.words?.trim() || undefined },
          photos: k.photos,
        };
        addItem(item);
      }
    if (!childName()) setChildName(kids[0].name.trim());
    keepDraft("pack", null);
    router[window.history.state?.ldSheet ? "replace" : "push"]("/commande");
  }

  const chooser = picking ? kids.find((k) => k.id === picking) : undefined;
  const title = chooser ? (chooser.name.trim() ? t("of.wall", { name: chooser.name.trim() }) : t("pk.pick_for")) : t("pk.who");

  const more = (
    <section aria-label={t("pk.other")} className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[22px] bg-[#e6defa] p-2.5">
      <h3 className="font-sans text-[15.5px] font-extrabold">{t(kids.length > 1 ? "pk.other" : "pk.several")}</h3>
      <div className="flex gap-2">
        {genders.map((g) => (
          <button key={g} type="button" onClick={() => another(g)} disabled={uploading} className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white ps-2 pe-3.5 text-[15px] font-extrabold whitespace-nowrap text-night-800 shadow-soft transition active:scale-[0.98] disabled:opacity-60">
            <BrandIcon name={g} className="size-7" /> + {t(g === "boy" ? "pk.add_boy" : "pk.add_girl")}
          </button>
        ))}
      </div>
    </section>
  );

  return createPortal(
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[60] flex items-end justify-center outline-none sm:items-center">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 animate-fade-in bg-ink/50" onClick={onClose} />
      <form onSubmit={order} noValidate className="relative flex max-h-[94dvh] w-full max-w-xl animate-slide-up flex-col rounded-t-[30px] bg-cream shadow-lift sm:rounded-[30px]">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6">
          <h2 className="min-w-0 text-[1.5rem] leading-tight font-semibold [overflow-wrap:anywhere]">{title}</h2>
          <button type="button" onClick={() => (chooser ? setPicking(null) : onClose())} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft"><X className="size-5" /></button>
        </div>

        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4 sm:px-6">
          {chooser ? (
            <div className={cn(css.wall, css.sheet)}>
              {stories.filter((s) => s.gender === chooser.gender).map((s) => (
                <PickCard key={s.id} story={s} name={chooser.name.trim()} on={chooser.stories.includes(s.id)} onPick={() => setKids((all) => toggleFor(all, chooser.id, s.id))} small />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {/* un seul enfant pour l'instant : la question est en haut, avant qu'elle écrive le premier prénom */}
              {kids.length < 2 && more}
              {kids.map((k, i) => (
                <KidCard key={k.id} kid={k} n={i + 1} many={kids.length > 1} sample={sample(k.gender)} all={kids} stories={stories} errors={errors} lang={lang} set={(c) => set(k.id, c)} onBusy={(b) => setBusy((all) => ({ ...all, [k.id]: b }))}
                  onGive={(s) => { setErrors({}); setKids((all) => giveStory(all, k.id, s)); }}
                  onPick={() => { setErrors({}); setPicking(k.id); }}
                  onDrop={() => { setErrors({}); setBusy(({ [k.id]: _, ...rest }) => rest); setKids((all) => dropKid(all, k.id)); }} />
              ))}

              {kids.length > 1 && kids.length < MAX_KIDS && more}

              <Segment name="pk-lang" label={t("lg.title")} options={(["fr", "ar"] as const).map((v) => ({ value: v, label: t(`lg.${v}`) }))} value={bookLang} onChange={setBookLang} />
            </div>
          )}
        </div>

        <div className="border-t border-ink/5 px-4 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
          <p role="status" className="mb-2 flex flex-wrap items-center justify-center gap-x-2 text-center text-[14.5px] leading-snug font-extrabold">
            <span>{count >= MAX_STORIES ? t("pk.max", { n: MAX_STORIES }) : t("pk.sum", { n: count })}</span>
            {discount > 0 && <span className="text-emerald-700">· {t("pk.saved", { price: price(discount) })}</span>}
            <span className={free ? "text-emerald-700" : "text-muted"}>· {free ? t("pk.free") : t("pk.fee", { price: price(settings.deliveryFee) })}</span>
          </p>
          {chooser ? (
            <button type="submit" className="btn-primary min-h-14 w-full text-[17px]">{t("of.done")} · {price(total)}</button>
          ) : (
            <button type="submit" disabled={leaving || uploading} className="btn-primary min-h-14 w-full text-[17px]">
              {uploading ? <><Loader2 className="size-5 animate-spin" /> {t("wz.photo_uploading")}</> : leaving ? <Loader2 className="size-5 animate-spin" /> : <>{t("go.order")} · {price(total)}</>}
            </button>
          )}
        </div>
      </form>
    </div>,
    document.body,
  );
}

type CardProps = {
  kid: Kid;
  n: number;
  many: boolean;
  sample: string;
  all: Kid[];
  stories: PackStory[];
  errors: Record<string, string>;
  lang: Lang;
  set: (c: (k: Kid) => Partial<Kid>) => void;
  onBusy: (b: boolean) => void;
  onGive: (story: string) => void;
  onPick: () => void;
  onDrop: () => void;
};

function KidCard({ kid, n, many, sample, all, stories, errors, lang, set, onBusy, onGive, onPick, onDrop }: CardProps) {
  const { t } = useShop();
  const id = `pk-${kid.id}`, name = kid.name.trim(), err = (f: string) => errors[`${kid.id}-${f}`];
  const family = all.filter((k) => k.gender === kid.gender), shared = family.length > 1;
  const row = stories.filter((s) => family.some((k) => k.stories.includes(s.id)));
  const P = (text: string) => personalize(text, { name: name || sample, gender: kid.gender });
  const cover = (s: PackStory, who: string) => <BookCover slug={s.slug} lang={lang} title={s.titles[lang]} name={who || sample} forLabel="" gender={s.gender} coverUrl={s.coverUrl} sizes="133px" bare />;

  return (
    <section id={id} aria-label={name || t("pk.child", { n })} className={cn("scroll-mt-1 space-y-3.5", many && "rounded-[24px] bg-white/60 p-3 ring-1 ring-ink/8")}>
      {many && (
        <div className="-mb-1 flex items-center gap-2">
          <BrandIcon name={kid.gender} className="size-8" />
          <h3 className="min-w-0 flex-1 truncate font-sans text-[17px] font-extrabold">{name || t("pk.child", { n })}</h3>
          <button type="button" onClick={onDrop} aria-label={`${t("pk.drop")} : ${name || n}`} className="-me-1 flex min-h-11 items-center gap-1 rounded-full px-2 text-[14px] font-bold text-muted hover:text-coral-600"><X className="size-4" /> {t("cart.remove")}</button>
        </div>
      )}

      {/* ses histoires ; avec un frère, celles de l'autre sont là aussi, plus pâles : on les touche, elles passent à lui */}
      <div id={`${id}-stories`} tabIndex={-1} className="outline-none">
        {shared && row.length > 0 && <p className="mb-1.5 text-[14.5px] font-bold">{name ? t("pk.his", { name }) : t("pk.his_none")}</p>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
          {row.map((s) => {
            const on = kid.stories.includes(s.id);
            if (!shared) return <span key={s.id} aria-hidden className="overflow-hidden rounded-xl">{cover(s, name)}</span>;
            return (
              <button key={s.id} type="button" aria-pressed={on} aria-label={s.titles[lang]} onClick={() => onGive(s.id)} className={cn("relative overflow-hidden rounded-xl transition active:scale-95 focus-visible:ring-4 focus-visible:ring-night-300", on ? "ring-[3px] ring-gold" : "opacity-45")}>
                {cover(s, on ? name : family.find((k) => k.stories.includes(s.id))?.name.trim() ?? "")}
                {on && <span aria-hidden className="absolute end-1 bottom-1 flex size-6 items-center justify-center rounded-full bg-gold text-ink"><Check className="size-4" strokeWidth={3.5} /></span>}
              </button>
            );
          })}
          <button type="button" onClick={onPick} className={cn("flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed bg-white px-1 text-center text-[12.5px] leading-tight font-extrabold text-night-700", err("stories") ? "border-coral-400" : "border-night-200")}>
            <Plus className="size-5" strokeWidth={3} /> {t(kid.stories.length ? "pk.change" : "pk.pick_for")}
          </button>
        </div>
        {err("stories") && <ErrorText>{err("stories")}</ErrorText>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2.5">
        <div>
          <label htmlFor={`${id}-name`} className="label text-[15px]">{t(kid.gender === "boy" ? "pk.name_boy" : "pk.name_girl")}</label>
          <input id={`${id}-name`} value={kid.name} onChange={(e) => set(() => ({ name: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} placeholder={t("fm.name_ph", { name: sample })} maxLength={40} autoComplete="off" enterKeyHint="done" aria-invalid={Boolean(err("name"))} className={cn("field py-3.5 text-lg font-bold", err("name") && "field-error")} />
        </div>
        <AgeField id={`${id}-age`} value={kid.age} onChange={(age) => set(() => ({ age }))} />
        {err("name") && <div className="col-span-2 -mt-2"><ErrorText>{err("name")}</ErrorText></div>}
      </div>

      <Photos id={`${id}-photo`} label={name ? t("wz.photo_of", { name }) : t("pk.photos")} photos={kid.photos} examples={n === 1} onAdd={(p) => set((k) => ({ photos: [...k.photos, p] }))} onRemove={(x) => set((k) => ({ photos: k.photos.filter((p) => p.id !== x) }))} onBusy={onBusy} error={err("photo")} />

      <Segment name={`${id}-inside`} label={t("in.title")} note={t("in.same")} options={INSIDES.map((v) => ({ value: v, label: t(v === "coloring" ? "in.coloring" : "pk.color") }))} value={kid.inside} onChange={(inside) => set(() => ({ inside }))} />

      {kid.words === null ? (
        <button type="button" onClick={() => set(() => ({ words: "" }))} className="-my-1.5 flex min-h-11 w-full items-center gap-1.5 text-start text-[14.5px] leading-snug font-bold text-night-700">
          <PenLine className="size-[18px] shrink-0" /> <span>{P(t("wz.words"))} <span className="font-semibold text-muted">({t("common.optional")})</span></span>
        </button>
      ) : (
        <div className="animate-step">
          <label htmlFor={`${id}-words`} className="label text-[15px]">{P(t("wz.words"))}</label>
          <textarea id={`${id}-words`} rows={3} maxLength={MAX_WORDS} autoFocus={kid.words === ""} value={kid.words} onChange={(e) => set(() => ({ words: e.target.value }))} placeholder={P(t("wz.words_ph"))} dir={kid.words ? "auto" : undefined} className="field resize-none leading-relaxed" />
          <p className="mt-1.5 text-[13.5px] leading-snug text-muted">{t("wz.words_note")}</p>
        </div>
      )}
    </section>
  );
}

/** L'âge, en chiffres (facultatif) : pour dessiner l'enfant à sa vraie taille */
export function AgeField({ id, value, onChange, className }: { id: string; value: string; onChange: (v: string) => void; className?: string }) {
  const { t } = useShop();
  return (
    <div>
      <label htmlFor={id} className="label text-[15px]">{t("pk.age")}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, "").slice(0, 2))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} inputMode="numeric" autoComplete="off" enterKeyHint="done" placeholder={t("pk.age_ph")} className={cn("field px-3 py-3.5 text-lg font-bold", className)} />
    </div>
  );
}
