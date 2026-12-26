"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Pic } from "@/components/Pic";
import { MAX_STICKER_WORDS, STICKER_PACKS, STICKERS_ID, STICKERS_TITLES, type StickerPack } from "@/lib/constants";
import { keepDraft, readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { PRODUCT_SIZES, STICKERS_PICTURE } from "@/lib/images";
import { useQuery } from "@/lib/use-path";
import { Photos } from "./Photos";
import { ProductLayout } from "./ProductLayout";
import { useShop, type CartItem, type CartPhoto } from "./ShopProvider";

/** Gardé dans l'onglet tant qu'on n'a pas commandé */
type Draft = { pack: StickerPack; words: string; photos: CartPhoto[] };

/** Un pack de stickers : pour qui (l'image suit), ses photos, les mots à écrire, et « Commander ». */
export function StickerMaker() {
  const editLineId = useQuery("modifier");
  const { t, price, settings, items, ready, addItem, replaceItem } = useShop();
  const router = useRouter();
  const [pack, setPack] = useState<StickerPack>("love");
  const [words, setWords] = useState("");
  const [photos, setPhotos] = useState<CartPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [edited, setEdited] = useState<CartItem | null>(null);
  const [leaving, setLeaving] = useState(false);
  const loaded = useRef(false);
  /** vrai : ce qu'on met est gardé dans l'onglet (pas pendant « Modifier » : ce pack est déjà dans la commande) */
  const [keep, setKeep] = useState(false);

  useEffect(() => router.prefetch("/commande"), [router]);

  function fill(d: Partial<Draft>) {
    setPack(d.pack ?? "love");
    setWords(d.words ?? "");
    setPhotos(d.photos ?? []);
  }
  function start() {
    // /stickers?pour=friends : le lien d'une publicité ouvre directement le bon pack
    const asked = STICKER_PACKS.find((p) => p === new URLSearchParams(window.location.search).get("pour"));
    const kept = readDraft<Draft>(STICKERS_ID);
    fill({ ...kept, pack: asked ?? kept.pack });
    setKeep(true);
  }

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("modifier")) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // « Modifier » depuis la commande
  useEffect(() => {
    if (!ready || !editLineId || loaded.current) return;
    loaded.current = true;
    const item = items.find((i) => i.lineId === editLineId && i.audience === "stickers");
    if (!item) return start();
    setEdited(item);
    fill({ pack: item.personalization.pack, words: item.personalization.dedication, photos: item.photos });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, editLineId, items]);
  useEffect(() => {
    if (keep) keepDraft(STICKERS_ID, !words && photos.length === 0 ? null : ({ pack, words, photos } satisfies Draft));
  }, [keep, pack, words, photos]);

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (photos.length === 0) {
      setError(t("err.st_photo"));
      const el = document.getElementById("st-photo");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return el?.focus({ preventScroll: true });
    }
    const item: Omit<CartItem, "lineId"> = {
      storyId: STICKERS_ID,
      slug: "pack-stickers",
      titles: STICKERS_TITLES,
      coverUrl: STICKERS_PICTURE(pack),
      audience: "stickers",
      unitPrice: settings.stickersPrice,
      quantity: edited?.quantity ?? 1,
      personalization: { heroName: "", pack, dedication: words.trim() || undefined },
      photos,
    };
    if (edited) replaceItem(edited.lineId, item);
    else {
      const line = addItem(item);
      setKeep(false);
      keepDraft(STICKERS_ID, null);
      // la touche Retour ramène à ce pack, prêt à corriger : une page vide en ferait commander un deuxième
      window.history.replaceState(window.history.state, "", `?modifier=${line}`);
    }
    setLeaving(true);
    router.push("/commande");
  }

  return (
    <ProductLayout
      picture={
        // les trois photos sont l'une sur l'autre : changer de pack ne fait jamais clignoter la page
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-sand shadow-lift md:rounded-[22px]">
          {STICKER_PACKS.map((p, i) => (
            <Pic
              key={p}
              url={STICKERS_PICTURE(p)}
              sizes={PRODUCT_SIZES}
              alt={p === pack ? t(`st.shot_${p}`) : ""}
              width={1254}
              height={1254}
              {...(i === 0 ? { priority: true } : { loading: "lazy" as const })}
              className={cn("absolute inset-0 size-full object-cover transition-opacity duration-300", p !== pack && "opacity-0")}
            />
          ))}
        </div>
      }
      title={t("st.title")}
      text={t("st.say")}
      price={price(settings.stickersPrice)}
      note={t("st.specs")}
    >
      <form onSubmit={submit} noValidate className="space-y-4 bas:space-y-3">
        <fieldset>
          <legend className="label text-[15px]">{t("st.who")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {STICKER_PACKS.map((p) => (
              <label
                key={p}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border-2 px-1.5 text-center text-[15.5px] leading-tight font-extrabold transition has-focus-visible:ring-4 has-focus-visible:ring-night-200 bas:min-h-12",
                  p === pack ? "border-night-700 bg-night-700 text-white" : "border-night-200 bg-white text-night-700 hover:bg-night-50",
                )}
              >
                <input type="radio" name="pack" value={p} checked={p === pack} onChange={() => setPack(p)} className="sr-only" />
                {t(`st.${p}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <Photos
          id="st-photo"
          label={t("st.photos")}
          guide={false}
          photos={photos}
          onAdd={(p) => {
            setPhotos((all) => [...all, p]);
            setError(undefined);
          }}
          onRemove={(id) => setPhotos((all) => all.filter((p) => p.id !== id))}
          onBusy={setBusy}
          error={error}
        />

        <div>
          <label htmlFor="st-words" className="label text-[15px]">{t("st.words")} <span className="font-semibold text-muted">({t("common.optional")})</span></label>
          <input id="st-words" value={words} onChange={(e) => setWords(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())} placeholder={t(`st.words_${pack}`)} maxLength={MAX_STICKER_WORDS} dir={words ? "auto" : undefined} autoComplete="off" enterKeyHint="done" className="field py-4 text-[17px] font-bold bas:py-2.5" />
        </div>

        <button type="submit" disabled={busy || leaving} className="btn-primary min-h-14 w-full text-[17px]">
          {busy ? <><Loader2 className="size-5 animate-spin" /> {t("wz.photo_uploading")}</> : leaving ? <Loader2 className="size-5 animate-spin" /> : edited ? <><Check className="size-5" /> {t("wz.save")}</> : <>{t("go.order")} <ArrowRight className="size-5 rtl:rotate-180" /></>}
        </button>
      </form>
    </ProductLayout>
  );
}
