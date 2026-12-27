"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, X } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { INSIDES, type Inside } from "@/lib/constants";
import { childName, setChildName, useChildName } from "@/lib/child-name";
import { keepDraft, readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { packDiscount } from "@/lib/pack";
import type { PackStory } from "@/lib/pack-stories";
import { useOverlay } from "@/lib/use-overlay";
import { BookCover } from "./BookCover";
import { ErrorText } from "./ErrorText";
import { PickCard, Tiers } from "./PackParts";
import { Photos } from "./Photos";
import { useShop, type CartItem, type CartPhoto } from "./ShopProvider";
import css from "./pack.module.css";

type Who = "boy" | "girl";
type Child = { name: string; photos: CartPhoto[] };
type Draft = { picks: string[]; kids: Record<Who, Child>; inside: Inside };
const NOBODY: Record<Who, Child> = { boy: { name: "", photos: [] }, girl: { name: "", photos: [] } };
/** Combien de couvertures avant « voir toutes » */
const FIRST = 12;
const MAX = 10;

/**
 * Le pack : on touche les histoires, le prix descend, puis un prénom et ses photos une seule fois pour toutes.
 * Des histoires de garçon et de fille ? Ce sont deux enfants : chacun a sa case.
 */
export function PackBuilder({ stories }: { stories: PackStory[] }) {
  const { t, lang, price, settings } = useShop();
  const [who, setWho] = useState<Who>("boy");
  const [picks, setPicks] = useState<string[]>([]);
  const [kids, setKids] = useState(NOBODY);
  const [inside, setInside] = useState<Inside>("coloring");
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const [keep, setKeep] = useState(false);
  const known = useChildName().trim();

  // elle revient (autre page, langue changée, page rechargée) : son pack est encore là
  useEffect(() => {
    const d = readDraft<Draft>("pack");
    if (d.picks) setPicks(d.picks.filter((id) => stories.some((s) => s.id === id)));
    if (d.kids) setKids(d.kids);
    if (d.inside) setInside(d.inside);
    if (new URLSearchParams(window.location.search).get("pour") === "filles") setWho("girl");
    setKeep(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (keep) keepDraft("pack", picks.length || kids.boy.name || kids.girl.name ? { picks, kids, inside } : null);
  }, [keep, picks, kids, inside]);

  const both = useMemo(() => (["boy", "girl"] as const).filter((g) => stories.some((s) => s.gender === g)), [stories]);
  const mine = stories.filter((s) => s.gender === (both.includes(who) ? who : both[0]));
  const shown = all ? mine : mine.slice(0, FIRST);
  const chosen = picks.flatMap((id) => stories.find((s) => s.id === id) ?? []);
  const lines = (list: PackStory[]) => list.map((s) => ({ audience: "kids", unitPrice: s.price, quantity: 1 }));
  const full = chosen.reduce((n, s) => n + s.price, 0), { discount } = packDiscount(lines(chosen), settings);
  const low = Math.min(...stories.map((s) => s.price));
  const next = packDiscount([...lines(chosen), { audience: "kids", unitPrice: low, quantity: 1 }], settings).discount;
  const nameOf = (g: Who) => kids[g].name.trim() || (g === who ? known : "");
  const pick = (id: string) => setPicks((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < MAX ? [...l, id] : l));

  return (
    <div className={cn("mx-auto max-w-[1500px] px-3 pt-1 min-[640px]:px-4 min-[900px]:px-8", chosen.length > 0 && "pb-28")}>
      <section className={css.stage}>
        <div className={css.title}>
          <h1>{t("pk.title")}</h1>
          <p>{t("pk.lead")}</p>
        </div>
        <Tiers on={chosen.length} low={low} />
      </section>

      {both.length > 1 && (
        <div role="group" aria-label={t("cat.filter")} className="mx-auto mt-3 grid max-w-md grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-soft">
          {both.map((g) => (
            <button key={g} type="button" aria-pressed={g === who} onClick={() => setWho(g)} className={cn("flex h-12 items-center justify-center gap-2 rounded-full text-[16px] font-extrabold transition", g === who ? "bg-night-800 text-white" : "text-night-800")}>
              <span className="rounded-full bg-white p-0.5"><BrandIcon name={g} className="size-6" /></span> {t(g === "boy" ? "pk.boy" : "pk.girl")}
            </button>
          ))}
        </div>
      )}

      <div className={cn(css.wall, "mt-3")}>
        {shown.map((s) => (
          <PickCard key={s.id} story={s} name={nameOf(s.gender)} on={picks.includes(s.id)} mark={picks.indexOf(s.id) + 1} onPick={() => pick(s.id)} />
        ))}
      </div>
      {!all && mine.length > FIRST && <button type="button" onClick={() => setAll(true)} className="btn-ghost mx-auto mt-4 flex min-h-14 w-full max-w-md text-[17px]">{t("cat.see_all", { n: mine.length })}</button>}

      {/* Son pack se remplit : les couvertures, ce qu'elle gagne, le prix */}
      {chosen.length > 0 && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 mr-[var(--barre,0px)] animate-slide-up px-3">
          <div className="mx-auto mb-3 max-w-2xl rounded-[26px] bg-white p-2.5 shadow-lift ring-1 ring-ink/5">
            <p role="status" className="mb-2 rounded-2xl bg-gold/30 px-3 py-1.5 text-center text-[14.5px] leading-snug font-extrabold text-ink">
              {next > discount && chosen.length < 4 ? t("pk.one_more", { price: price(next) }) : discount > 0 ? t("pk.saved", { price: price(discount) }) : t("pk.lead")}
            </p>
            <div className="flex items-center gap-3">
              <div className="flex shrink-0 max-sm:hidden" aria-hidden>
                {chosen.slice(-3).map((s, i) => (
                  <span key={s.id} className={cn("size-12 animate-pop overflow-hidden rounded-xl ring-2 ring-white", i > 0 && "-ms-6")}>
                    <BookCover slug={s.slug} lang={lang} title={s.titles[lang]} name={nameOf(s.gender) || " "} forLabel="" gender={s.gender} coverUrl={s.coverUrl} sizes="133px" bare />
                  </span>
                ))}
              </div>
              <p className="min-w-0 flex-1 ps-2 leading-tight font-extrabold">
                {discount > 0 && <s className="block text-[14px] font-bold text-muted">{price(full)}</s>}
                <span className="block text-[19px] whitespace-nowrap text-coral-600">{price(full - discount)}</span>
              </p>
              <button type="button" onClick={() => setOpen(true)} className="btn-primary min-h-13 shrink-0 px-5 text-[16px]">{t("pk.next")} <ArrowRight className="size-5 rtl:rotate-180" /></button>
            </div>
          </div>
        </div>
      )}

      {open && <Finish chosen={chosen} kids={kids} setKids={setKids} inside={inside} setInside={setInside} known={known} who={who} total={full - discount} onClose={() => setOpen(false)} onDone={() => setKeep(false)} />}
      {/* la même couleur que l'accueil et les histoires */}
      <style>{":root{--page:#f3eefb;--wide:89.75rem;--side:2rem}"}</style>
    </div>
  );
}

/** Une seule fois pour tout le pack : le prénom, ses photos, à colorier ou en couleur */
function Finish({ chosen, kids, setKids, inside, setInside, known, who, total, onClose, onDone }: { chosen: PackStory[]; kids: Record<Who, Child>; setKids: React.Dispatch<React.SetStateAction<Record<Who, Child>>>; inside: Inside; setInside: (v: Inside) => void; known: string; who: Who; total: number; onClose: () => void; onDone: () => void }) {
  const { t, lang, price, addItem } = useShop();
  const router = useRouter();
  const box = useOverlay(true, onClose);
  const groups = (["boy", "girl"] as const).map((g) => ({ g, list: chosen.filter((s) => s.gender === g) })).filter((x) => x.list.length);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [leaving, setLeaving] = useState(false);
  const set = (g: Who, c: (old: Child) => Partial<Child>) => {
    setKids((all) => ({ ...all, [g]: { ...all[g], ...c(all[g]) } }));
    setErrors({});
  };

  // le prénom déjà écrit sur le site est déjà là
  useEffect(() => {
    const g = groups.length === 1 ? groups[0].g : who;
    if (known && !kids[g].name) set(g, () => ({ name: known }));
    router.prefetch("/commande");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function order(ev: React.FormEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    const e: Record<string, string> = {};
    for (const { g } of groups) {
      const name = kids[g].name.trim();
      if (!name) e[`${g}-name`] = t("err.name_kid");
      if (!kids[g].photos.length) e[`${g}-photo`] = name ? t("err.photo_of", { name }) : t("err.photo");
    }
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      const el = document.getElementById(`pk-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return el?.focus({ preventScroll: true });
    }
    setLeaving(true);
    onDone();
    for (const { g, list } of groups)
      for (const s of list) {
        const item: Omit<CartItem, "lineId"> = { storyId: s.id, slug: s.slug, titles: s.titles, coverUrl: s.coverUrl, audience: "kids", unitPrice: s.price, quantity: 1, personalization: { heroName: kids[g].name.trim(), gender: g, inside }, photos: kids[g].photos };
        addItem(item);
      }
    if (!childName()) setChildName(kids[groups[0].g].name.trim());
    keepDraft("pack", null);
    router[window.history.state?.ldSheet ? "replace" : "push"]("/commande");
  }

  return createPortal(
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("pk.who")} className="fixed inset-0 z-[60] flex items-end justify-center outline-none sm:items-center">
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 animate-fade-in bg-ink/50" onClick={onClose} />
      <form onSubmit={order} noValidate className="relative flex max-h-[94dvh] w-full max-w-xl animate-slide-up flex-col rounded-t-[30px] bg-cream shadow-lift sm:rounded-[30px]">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6">
          <h2 className="text-[1.5rem] leading-tight font-semibold">{t("pk.who")}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft"><X className="size-5" /></button>
        </div>

        <div className="space-y-5 overflow-y-auto px-4 pt-1 pb-4 sm:px-6">
          {groups.map(({ g, list }) => (
            <section key={g} className="space-y-3.5">
              <div className="flex gap-2" aria-hidden>
                {list.slice(0, 6).map((s) => (
                  <span key={s.id} className="w-[72px] min-w-0 shrink overflow-hidden rounded-xl">
                    <BookCover slug={s.slug} lang={lang} title={s.titles[lang]} name={kids[g].name.trim() || t(g === "girl" ? "reader.default_girl" : "reader.default_boy")} forLabel="" gender={g} coverUrl={s.coverUrl} sizes="133px" bare />
                  </span>
                ))}
              </div>
              <div>
                <label htmlFor={`pk-${g}-name`} className="label text-[15px]">{t(g === "boy" ? "pk.name_boy" : "pk.name_girl")}</label>
                <input id={`pk-${g}-name`} value={kids[g].name} onChange={(e) => set(g, () => ({ name: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} placeholder={t("fm.name_ph", { name: t(g === "girl" ? "reader.default_girl" : "reader.default_boy") })} maxLength={40} autoComplete="off" enterKeyHint="done" aria-invalid={Boolean(errors[`${g}-name`])} className={cn("field py-3.5 text-lg font-bold", errors[`${g}-name`] && "field-error")} />
                {errors[`${g}-name`] && <ErrorText>{errors[`${g}-name`]}</ErrorText>}
              </div>
              <Photos id={`pk-${g}-photo`} label={kids[g].name.trim() ? t("wz.photo_of", { name: kids[g].name.trim() }) : t("pk.photos")} photos={kids[g].photos} onAdd={(p) => set(g, (c) => ({ photos: [...c.photos, p] }))} onRemove={(id) => set(g, (c) => ({ photos: c.photos.filter((p) => p.id !== id) }))} onBusy={(b) => setBusy((all) => ({ ...all, [g]: b }))} error={errors[`${g}-photo`]} />
            </section>
          ))}

          <fieldset>
            <legend className="label text-[15px]">{t("in.title")} <span className="font-semibold text-muted">({t("in.same")})</span></legend>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 ring-1 ring-ink/10">
              {INSIDES.map((v) => (
                <label key={v} className={cn("flex h-11 cursor-pointer items-center justify-center rounded-full text-[15.5px] font-extrabold transition has-focus-visible:ring-4 has-focus-visible:ring-night-200", v === inside ? "bg-night-800 text-white" : "text-night-800")}>
                  <input type="radio" name="pk-inside" checked={v === inside} onChange={() => setInside(v)} className="sr-only" /> {t(v === "coloring" ? "in.coloring" : "pk.color")}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="border-t border-ink/5 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
          <button type="submit" disabled={leaving || Object.values(busy).some(Boolean)} className="btn-primary min-h-14 w-full text-[17px]">
            {Object.values(busy).some(Boolean) ? <><Loader2 className="size-5 animate-spin" /> {t("wz.photo_uploading")}</> : leaving ? <Loader2 className="size-5 animate-spin" /> : <>{t("go.order")} · {price(total)}</>}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
