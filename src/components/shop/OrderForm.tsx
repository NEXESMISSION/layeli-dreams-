"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, PenLine } from "lucide-react";
import { sameKid, useShop, type CartItem, type CartPhoto } from "./ShopProvider";
import { ErrorText } from "./ErrorText";
import { AgeField } from "./PackFinish";
import { Photos } from "./Photos";
import { Segment } from "./Segment";
import { personalize } from "@/content/stories/types";
import { Pic } from "@/components/Pic";
import { INSIDES, MAX_WORDS, type Inside } from "@/lib/constants";
import { INSIDE_PICTURE } from "@/lib/images";
import { childName, setChildName } from "@/lib/child-name";
import { keepDraft, readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import type { Lang } from "@/i18n/dict";
import { note } from "@/lib/measure";
import { useQuery } from "@/lib/use-path";

export type OrderStory = {
  id: string;
  slug: string;
  titles: { fr: string; ar: string };
  coverUrl: string;
  audience: "kids" | "couples";
  price: number;
  photosRequired: number;
  /** l'histoire est écrite pour un garçon OU une fille : on ne le demande pas */
  gender?: "boy" | "girl" | null;
};

/** Gardé dans l'onglet tant qu'elle n'a pas commandé, une place par histoire */
type Draft = { name: string; partner: string; words: string; photos: CartPhoto[]; inside: Inside; age: string; bookLang: Lang };

/** Tout ce qu'il faut pour commander un livre : le prénom, les photos, les erreurs, et l'envoi vers /commande */
/** `editable` : la page où mène « Modifier » (?modifier=…) */
export function useOrder(story: OrderStory, editable = false) {
  const asked = useQuery("modifier");
  const editLineId = editable ? asked : null;
  const { t, lang, items, ready, addItem, replaceItem } = useShop();
  const router = useRouter();
  const couples = story.audience === "couples";
  /** le nombre de photos qu'il faut au moins */
  const min = Math.max(couples ? 2 : 1, story.photosRequired);

  const [name, setName] = useState("");
  const [partner, setPartner] = useState("");
  const [photos, setPhotos] = useState<CartPhoto[]>([]);
  /** le mot des parents pour la dernière page ; null : la case est fermée */
  const [words, setWords] = useState<string | null>(null);
  /** à colorier, ou juste l'histoire en couleur : le même prix */
  const [inside, setInside] = useState<Inside>("coloring");
  const [age, setAge] = useState("");
  /** la langue du livre : celle du site, si elle ne dit rien */
  const [bookLang, setBookLang] = useState<Lang>(lang);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [edited, setEdited] = useState<CartItem | null>(null);
  const [leaving, setLeaving] = useState(false);
  const loaded = useRef(false);
  /** vrai : ce qu'elle met est gardé dans l'onglet (pas pendant « Modifier » : ce livre est déjà dans la commande) */
  const [keep, setKeep] = useState(false);
  const slot = useRef(story.slug);

  const gender = story.gender ?? edited?.personalization.gender ?? "boy";
  const P = (text: string) => personalize(text, { name: name.trim(), gender });

  // la page suivante se charge pendant qu'elle écrit
  useEffect(() => router.prefetch("/commande"), [router]);

  function fill(d: Partial<Draft>) {
    setName(d.name ?? "");
    setPartner(d.partner ?? "");
    setWords(d.words || null);
    setPhotos(d.photos ?? []);
    setInside(d.inside ?? "coloring");
    setAge(d.age ?? "");
    setBookLang(d.bookLang ?? lang);
  }

  /** Ce qu'elle a tapé avant que la page réponde, sinon ce qu'elle avait déjà mis ici */
  function start() {
    const typed = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value;
    const kept = readDraft<Draft>(story.slug);
    // le prénom déjà écrit sur la page des histoires est déjà là
    fill({ ...kept, name: typed("o-name") || (!couples && childName()) || kept.name, partner: typed("o-partner") || kept.partner });
    setKeep(true);
  }

  // elle arrive, ou elle revient (autre page, langue changée, page rechargée)
  useEffect(() => {
    if (!editable || !new URLSearchParams(window.location.search).has("modifier")) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // « Modifier » depuis la commande : on remet le prénom, les photos et le mot des parents
  useEffect(() => {
    if (!ready || !editLineId || loaded.current) return;
    loaded.current = true;
    const item = items.find((i) => i.lineId === editLineId && i.storyId === story.id);
    if (!item) return start();
    setEdited(item);
    const p = item.personalization;
    fill({ name: p.heroName, partner: p.partnerName, words: p.dedication, photos: item.photos, inside: p.inside, age: p.age, bookLang: p.lang });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, editLineId, items, story.id]);

  // la couverture, à côté, porte le prénom au fur et à mesure
  useEffect(() => {
    if (keep && !couples) setChildName(name);
  }, [keep, couples, name]);

  useEffect(() => {
    if (!keep) return;
    const empty = !name && !partner && !words && !age && photos.length === 0 && inside === "coloring";
    const before = slot.current;
    if (before !== story.slug) {
      // fenêtre de l'accueil : elle choisit une autre histoire, ce qu'elle a mis la suit
      slot.current = story.slug;
      if (empty) return fill(readDraft<Draft>(story.slug));
      keepDraft(before, null);
    }
    keepDraft(story.slug, empty ? null : { name, partner, words: words ?? "", photos, inside, age, bookLang });
  }, [keep, story.slug, name, partner, words, photos, inside, age, bookLang]);

  // « Commander » dans la fenêtre « Voir l'histoire » : on revient ici, prêt à écrire
  useEffect(() => {
    const onOrder = () => {
      const el = document.getElementById("o-name");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    };
    window.addEventListener("ld:order", onOrder);
    return () => window.removeEventListener("ld:order", onOrder);
  }, []);

  const clear = (k: string) => errors[k] && setErrors(({ [k]: _, ...rest }) => rest);

  function addPhoto(p: CartPhoto) {
    setPhotos((all) => [...all, p]);
    clear("photo");
  }
  const removePhoto = (id: string) => setPhotos((all) => all.filter((p) => p.id !== id));

  const photoLabel = couples ? t("fm.photo_two") : name.trim() ? t("wz.photo_of", { name: name.trim() }) : P(t("fm.photo_label"));

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const [n, m] = [name.trim(), partner.trim()];
    const e: Record<string, string> = {};
    if (!n) e.name = t(couples ? "err.name1" : "err.name_kid");
    if (couples && !m) e.partner = t("err.name2");
    if (photos.length < min) e.photo = couples ? t("err.photo_two") : min > 1 ? t("err.photo_min", { n: min }) : n ? t("err.photo_of", { name: n }) : t("err.photo");
    setErrors(e);
    const first = Object.keys(e)[0];
    for (const f of Object.keys(e)) note("refused", { name: f });
    if (first) {
      const el = document.getElementById(`o-${first}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return el?.focus({ preventScroll: true });
    }
    const old = edited?.personalization;
    const item: Omit<CartItem, "lineId"> = {
      storyId: story.id,
      slug: story.slug,
      titles: story.titles,
      coverUrl: story.coverUrl,
      audience: couples ? "couples" : "kids",
      unitPrice: story.price,
      quantity: edited?.quantity ?? 1,
      personalization: { ...old, heroName: n, inside, lang: bookLang, ...(couples ? { partnerName: m } : { age: age.trim() || undefined, gender: story.gender ?? old?.gender, dedication: words?.trim() || undefined }) },
      photos,
    };
    if (edited) {
      replaceItem(edited.lineId, item);
      // un prénom corrigé, une photo ajoutée : les autres histoires du même enfant suivent. Toutes les photos changées ? C'est un autre enfant.
      const samePhotos = photos.some((p) => edited.photos.some((q) => q.id === p.id));
      if (!couples && samePhotos)
        for (const i of items)
          if (i.lineId !== edited.lineId && i.audience === "kids" && sameKid(i, edited)) replaceItem(i.lineId, { ...i, personalization: { ...i.personalization, heroName: n, age: item.personalization.age }, photos });
    } else {
      const line = addItem(item);
      keepDraft(story.slug, null);
      // la touche Retour ramène à ce livre, prêt à corriger : une page vide lui en ferait commander un deuxième
      if (editable) window.history.replaceState(window.history.state, "", `?modifier=${line}`);
    }
    setLeaving(true);
    // la fenêtre de l'accueil a sa propre place dans l'historique : la commande la prend, sinon un « Retour » ne ferait rien
    router[window.history.state?.ldSheet ? "replace" : "push"]("/commande");
  }

  return { t, P, couples, gender, age, setAge, bookLang, setBookLang, name, setName, partner, setPartner, words, setWords, inside, setInside, photos, addPhoto, removePhoto, setBusy, photoLabel, errors, clear, busy, leaving, edited, submit };
}

/** La commande directement dans la page : un prénom, ses photos, un bouton, et on arrive à la dernière page (/commande). */
/** `readable` : on peut feuilleter ce livre (« Voir l'histoire »), dans sa version à colorier */
export function OrderForm({ story, editable, readable }: { story: OrderStory; editable?: boolean; readable?: boolean }) {
  const { t, P, couples, gender, age, setAge, bookLang, setBookLang, name, setName, partner, setPartner, words, setWords, inside, setInside, photos, addPhoto, removePhoto, setBusy, photoLabel, errors, clear, busy, leaving, edited, submit } = useOrder(story, editable);
  const sample = t(gender === "girl" ? "reader.default_girl" : "reader.default_boy");
  const wordsLabel = (
    <>
      {P(t("wz.words"))} <span className="font-semibold text-muted">({t("common.optional")})</span>
    </>
  );

  const text = (id: "name" | "partner", value: string, set: (v: string) => void, label: string, placeholder: string) => (
    <div>
      <label htmlFor={`o-${id}`} className="label text-[15px]">{label}</label>
      <input
        id={`o-${id}`}
        value={value}
        onChange={(e) => {
          set(e.target.value);
          clear(id);
        }}
        // « Terminé » sur le clavier du téléphone, Entrée sur ordinateur : on passe à la suite, la commande ne part pas toute seule
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          const next = document.getElementById(couples && id === "name" ? "o-partner" : "o-photo");
          if (next) next.focus();
          else e.currentTarget.blur();
        }}
        placeholder={placeholder}
        maxLength={40}
        autoComplete="off"
        enterKeyHint="done"
        aria-invalid={Boolean(errors[id])}
        className={cn("field py-4 text-lg font-bold bas:py-2.5", errors[id] && "field-error")}
      />
      {errors[id] && <ErrorText>{errors[id]}</ErrorText>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-4 bas:space-y-2">
      <fieldset>
        <legend className="label text-[15px]">
          {t("in.title")} <span className="font-semibold text-muted">({t("in.same")})</span>
        </legend>
        <div className="grid grid-cols-2 gap-2.5">
          {INSIDES.map((v) => (
            <label
              key={v}
              className={cn(
                "relative cursor-pointer overflow-hidden rounded-2xl border-2 bg-white text-center transition bas:flex bas:items-center bas:text-start has-focus-visible:ring-4 has-focus-visible:ring-night-200",
                v === inside ? "border-night-700" : "border-night-200 hover:border-night-300",
              )}
            >
              <input type="radio" name="inside" value={v} checked={v === inside} onChange={() => setInside(v)} className="sr-only" />
              <Pic url={INSIDE_PICTURE(couples ? "couple" : gender, v)} sizes="(max-width: 640px) 133px, 200px" alt="" width={600} height={400} className="aspect-[3/2] w-full object-cover bas:w-[98px] bas:shrink-0" />
              {v === inside && (
                <span className="absolute end-1.5 top-1.5 flex bas:size-5 size-6 items-center justify-center rounded-full bg-night-700 text-white">
                  <Check className="size-4" strokeWidth={3} />
                </span>
              )}
              <span className="block px-1.5 pt-1.5 pb-2 leading-tight bas:px-2.5 rtl:leading-normal">
                <span className="block text-[15.5px] font-extrabold text-night-800">{t(`in.${v}`)}</span>
                <span className="block text-[13px] font-semibold text-muted">{t(`in.${v}_say`)}</span>
              </span>
            </label>
          ))}
        </div>
        {readable && inside === "story" && <p className="mt-1.5 text-[13.5px] leading-snug text-muted">{t("in.preview")}</p>}
      </fieldset>

      {couples ? (
        <>
          {text("name", name, setName, t("wz.name1_label"), t("wz.name1_ph"))}
          {text("partner", partner, setPartner, t("wz.name2_label"), t("wz.name2_ph"))}
        </>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2.5">
          {text("name", name, setName, P(t("wz.name_label_kid")), t("fm.name_ph", { name: sample }))}
          <AgeField id="o-age" value={age} onChange={setAge} className="py-4 bas:py-2.5" />
        </div>
      )}

      <Photos id="o-photo" label={photoLabel} photos={photos} onAdd={addPhoto} onRemove={removePhoto} onBusy={setBusy} error={errors.photo} />

      <Segment name="o-lang" label={t("lg.title")} options={(["fr", "ar"] as const).map((v) => ({ value: v, label: t(`lg.${v}`) }))} value={bookLang} onChange={setBookLang} />

      {/* Le mot des parents : une ligne discrète, la case ne s'ouvre que si elle le veut */}
      {couples ? null : words === null ? (
        <button type="button" onClick={() => setWords("")} className="-mt-2 mb-2 flex min-h-11 w-full items-center gap-1.5 text-start text-[14.5px] leading-snug font-bold text-night-700 bas:mt-0 bas:mb-1 bas:min-h-9">
          <PenLine className="size-[18px] shrink-0" />
          <span>{wordsLabel}</span>
        </button>
      ) : (
        <div className="animate-step">
          <label htmlFor="o-words" className="label text-[15px]">{wordsLabel}</label>
          <textarea
            id="o-words"
            rows={3}
            maxLength={MAX_WORDS}
            // ouverte d'un appui : on écrit tout de suite ; déjà remplie : le clavier ne surgit pas
            autoFocus={words === ""}
            value={words}
            onChange={(e) => setWords(e.target.value)}
            placeholder={personalize(t("wz.words_ph"), { name: name.trim() || sample, gender })}
            dir={words ? "auto" : undefined}
            className="field resize-none leading-relaxed"
          />
          <p className="mt-1.5 flex justify-between gap-3 text-[13.5px] leading-snug text-muted">
            {t("wz.words_note")}
            {words.length > MAX_WORDS - 40 && <span dir="ltr" className="shrink-0 font-bold tabular-nums">{words.length} / {MAX_WORDS}</span>}
          </p>
        </div>
      )}

      <button type="submit" disabled={busy || leaving} className="btn-primary min-h-14 w-full text-[17px]">
        {busy ? (
          <><Loader2 className="size-5 animate-spin" /> {t("wz.photo_uploading")}</>
        ) : leaving ? (
          <Loader2 className="size-5 animate-spin" />
        ) : edited ? (
          <><Check className="size-5" /> {t("wz.save")}</>
        ) : (
          <>{t("go.order")} <ArrowRight className="size-5 rtl:rotate-180" /></>
        )}
      </button>
    </form>
  );
}
