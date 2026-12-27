"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { useChildName } from "@/lib/child-name";
import { keepDraft, readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { packDiscount } from "@/lib/pack";
import { countStories, MAX_STORIES, togglePick, type Kid, type Who } from "@/lib/pack-kids";
import type { PackStory } from "@/lib/pack-stories";
import type { Lang } from "@/i18n/dict";
import { BookCover } from "./BookCover";
import { PackFinish } from "./PackFinish";
import { PickCard, Tiers } from "./PackParts";
import { useShop } from "./ShopProvider";
import css from "./pack.module.css";

type Draft = { family: Kid[]; bookLang: Lang };
/** Combien de couvertures avant « voir toutes » */
const FIRST = 12;

/**
 * Le pack : on touche les histoires, le prix descend, puis « C'est pour qui ? » (PackFinish).
 * Pour un enfant ou pour plusieurs : deux frères, trois cousins… chacun a sa case (src/lib/pack-kids.ts).
 */
export function PackBuilder({ stories }: { stories: PackStory[] }) {
  const { t, lang, price, settings } = useShop();
  const [who, setWho] = useState<Who>("boy");
  const [kids, setKids] = useState<Kid[]>([]);
  const [bookLang, setBookLang] = useState<Lang>(lang);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const [keep, setKeep] = useState(false);
  const known = useChildName().trim();

  // elle revient (autre page, langue changée, page rechargée) : son pack est encore là
  useEffect(() => {
    const d = readDraft<Draft>("pack");
    if (Array.isArray(d.family)) setKids(d.family.map((k) => ({ ...k, stories: k.stories.filter((id) => stories.some((s) => s.id === id)) })));
    if (d.bookLang) setBookLang(d.bookLang);
    if (new URLSearchParams(window.location.search).get("pour") === "filles") setWho("girl");
    setKeep(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (keep) keepDraft("pack", kids.length ? { family: kids, bookLang } : null);
  }, [keep, kids, bookLang]);

  const both = useMemo(() => (["boy", "girl"] as const).filter((g) => stories.some((s) => s.gender === g)), [stories]);
  const mine = stories.filter((s) => s.gender === (both.includes(who) ? who : both[0]));
  const shown = all ? mine : mine.slice(0, FIRST);
  // une ligne par livre : la même histoire pour deux enfants compte deux fois
  const chosen = kids.flatMap((k) => k.stories.flatMap((id) => { const s = stories.find((x) => x.id === id); return s ? [{ ...s, for: k.name.trim() }] : []; }));
  const times = (id: string) => kids.filter((k) => k.stories.includes(id)).length;
  const atMax = countStories(kids) >= MAX_STORIES;
  const lines = (list: PackStory[]) => list.map((s) => ({ audience: "kids", unitPrice: s.price, quantity: 1 }));
  const full = chosen.reduce((n, s) => n + s.price, 0), { discount } = packDiscount(lines(chosen), settings);
  const low = Math.min(...stories.map((s) => s.price));
  const next = packDiscount([...lines(chosen), { audience: "kids", unitPrice: low, quantity: 1 }], settings).discount;
  const nameOf = (g: Who) => kids.find((k) => k.gender === g)?.name.trim() || (g === who ? known : "");
  const pick = (s: PackStory) => setKids((all) => togglePick(all, s, all.length ? "" : known));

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
          <PickCard key={s.id} story={s} name={nameOf(s.gender)} on={times(s.id) > 0} mark={times(s.id) > 1 ? `${times(s.id)}×` : undefined} onPick={() => pick(s)} />
        ))}
      </div>
      {!all && mine.length > FIRST && <button type="button" onClick={() => setAll(true)} className="btn-ghost mx-auto mt-4 flex min-h-14 w-full max-w-md text-[17px]">{t("cat.see_all", { n: mine.length })}</button>}

      {/* Son pack se remplit : les couvertures, ce qu'elle gagne, le prix */}
      {chosen.length > 0 && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 mr-[var(--barre,0px)] animate-slide-up px-3">
          <div className="mx-auto mb-3 max-w-2xl rounded-[26px] bg-white p-2.5 shadow-lift ring-1 ring-ink/5">
            <p role="status" className="mb-2 rounded-2xl bg-gold/30 px-3 py-1.5 text-center text-[14.5px] leading-snug font-extrabold text-ink">
              {atMax ? t("pk.max", { n: MAX_STORIES }) : next > discount && chosen.length < 4 ? t("pk.one_more", { price: price(next) }) : discount > 0 ? t("pk.saved", { price: price(discount) }) : t("pk.lead")}
            </p>
            <div className="flex items-center gap-3">
              <div className="flex shrink-0 max-sm:hidden" aria-hidden>
                {chosen.slice(-3).map((s, i) => (
                  <span key={`${s.id}-${i}`} className={cn("size-12 animate-pop overflow-hidden rounded-xl ring-2 ring-white", i > 0 && "-ms-6")}>
                    <BookCover slug={s.slug} lang={lang} title={s.titles[lang]} name={s.for || " "} forLabel="" gender={s.gender} coverUrl={s.coverUrl} sizes="133px" bare />
                  </span>
                ))}
              </div>
              <p className="min-w-0 flex-1 ps-2 leading-tight font-extrabold">
                {discount > 0 && <s className="block text-[14px] font-bold text-muted">{price(full)}</s>}
                <span className="block text-[19px] whitespace-nowrap text-coral-600">{price(full - discount)}</span>
              </p>
              <button type="button" onClick={() => { setKids((all) => all.filter((k) => k.stories.length)); setOpen(true); }} className="btn-primary min-h-13 shrink-0 px-5 text-[16px]">{t("pk.next")} <ArrowRight className="size-5 rtl:rotate-180" /></button>
            </div>
          </div>
        </div>
      )}

      {open && <PackFinish stories={stories} genders={both} kids={kids} setKids={setKids} bookLang={bookLang} setBookLang={setBookLang} full={full} discount={discount} onClose={() => setOpen(false)} onDone={() => setKeep(false)} />}
      {/* la même couleur que l'accueil et les histoires */}
      <style>{":root{--page:#f3eefb;--wide:89.75rem;--side:2rem}"}</style>
    </div>
  );
}
