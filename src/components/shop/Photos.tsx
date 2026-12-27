"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { Pic } from "@/components/Pic";
import { MAX_PHOTOS_PER_ITEM } from "@/lib/constants";
import { cn } from "@/lib/format";
import { isPhoto, preparePhoto, sendPhoto, type PhotoNote } from "@/lib/photo-upload";
import { ErrorText } from "./ErrorText";
import { useShop, type CartPhoto } from "./ShopProvider";

/** Ce qu'il nous faut, et ce qui ne va pas : 7 petites photos (design/photo-guide/decouper.py) */
const GOOD = ["face", "side", "body"] as const;
const BAD = ["blurry", "glasses", "dark", "far"] as const;

/** Téléphone : « Oui » et « Non » à côté de leurs photos, l'un sous l'autre. Colonne large (ordinateur) : les deux côte à côte, d'un bord à l'autre. */
function GuideRow({ good = false }: { good?: boolean }) {
  const { t } = useShop();
  return (
    <div className="flex items-center gap-2.5 @min-[460px]:flex-col @min-[460px]:items-stretch @min-[460px]:gap-2">
      <p className={cn("flex w-10 shrink-0 flex-col items-center gap-1 text-[14px] leading-none font-extrabold @min-[460px]:w-auto @min-[460px]:flex-row @min-[460px]:gap-2", good ? "text-emerald-700" : "text-coral-700")}>
        <span className={cn("flex size-8 items-center justify-center rounded-full text-white @min-[460px]:size-6", good ? "bg-emerald-500" : "bg-coral-500")}>
          {good ? <Check className="size-[62%]" strokeWidth={3.5} /> : <X className="size-[62%]" strokeWidth={3.5} />}
        </span>
        {t(good ? "pg.yes" : "pg.no")}
      </p>
      <ul className={cn("grid min-w-0 flex-1 gap-2", good ? "grid-cols-3" : "grid-cols-4")}>
        {(good ? GOOD : BAD).map((k) => (
          <li key={k} className="min-w-0 text-center">
            <Pic url={`/photo-guide/${k}.webp`} sizes="100px" alt="" width={208} height={208} loading="lazy" className={cn("aspect-square w-full rounded-[14px] object-cover", good ? "outline-2 -outline-offset-2 outline-emerald-300" : "opacity-90")} />
            <span className="mt-1 block text-[12.5px] leading-tight font-bold text-ink/75 @min-[460px]:whitespace-nowrap">{t(`pg.${k}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Pending = { key: number; thumb: string | null };

/**
 * Les photos de l'enfant : une suffit, douze au plus (MAX_PHOTOS_PER_ITEM). Avant : les exemples (oui / non) et un gros bouton.
 * Après : les photos en petites cases, chacune se retire, et une case pour en ajouter.
 */
export function Photos({
  id,
  label,
  photos,
  onAdd,
  onRemove,
  onBusy,
  error,
  guide = true,
  examples = guide,
}: {
  id: string;
  label: string;
  photos: CartPhoto[];
  onAdd: (p: CartPhoto) => void;
  onRemove: (id: string) => void;
  onBusy: (busy: boolean) => void;
  error?: string;
  /** « quelle photo envoyer ? » : pour dessiner un visage ; inutile pour des stickers, faits avec la photo elle-même */
  guide?: boolean;
  /** les 7 exemples (oui / non) : une fois suffit quand il y a plusieurs enfants */
  examples?: boolean;
}) {
  const { t } = useShop();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [notes, setNotes] = useState<Record<string, PhotoNote>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const turn = useRef(0);
  /** envois en cours, et photos déjà comptées (les réponses arrivent après) */
  const open = useRef(0);

  async function add(list: FileList | null | undefined) {
    const files = Array.from(list ?? []);
    if (input.current) input.current.value = "";
    if (files.length === 0) return;
    const images = files.filter(isPhoto);
    const room = MAX_PHOTOS_PER_ITEM - photos.length - open.current;
    const chosen = images.slice(0, Math.max(0, room));
    setProblem(images.length < files.length ? "err.not_image" : images.length > room ? "err.photo_max" : null);
    if (chosen.length === 0) return;

    const jobs = chosen.map((file) => ({ file, key: ++turn.current }));
    open.current += jobs.length;
    onBusy(true);
    setPending((all) => [...all, ...jobs.map((j) => ({ key: j.key, thumb: null }))]);
    // l'une après l'autre : le téléphone ne garde qu'une grande photo en mémoire à la fois
    for (const { file, key } of jobs) {
      try {
        const { upload, thumb, note } = await preparePhoto(file);
        setPending((all) => all.map((p) => (p.key === key ? { key, thumb } : p)));
        const sent = await sendPhoto(upload);
        if (note) setNotes((all) => ({ ...all, [sent]: note }));
        onAdd({ id: sent, thumb: thumb ?? "" });
      } catch (e) {
        setProblem((e as Error).message);
      }
      setPending((all) => all.filter((p) => p.key !== key));
      open.current--;
    }
    if (open.current === 0) onBusy(false);
  }

  const count = photos.length + pending.length;
  // le bouton touché vient de disparaître (première photo, photo retirée) : le clavier reprend ici, pas en haut de la page
  const before = useRef(count);
  useEffect(() => {
    if (before.current !== count && document.activeElement === document.body) document.getElementById(id)?.focus({ preventScroll: true });
    before.current = count;
  }, [count, id]);
  const flagged = [...new Set(photos.map((p) => notes[p.id]).filter(Boolean))];
  const message = problem ? t(problem, { n: MAX_PHOTOS_PER_ITEM }) : pending.length === 0 ? error : undefined;
  const tile = "relative aspect-square overflow-hidden rounded-[16px]";

  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void add(e.dataTransfer.files);
      }}
    >
      <p id={`${id}-label`} className="label text-[15px]">{label}</p>
      {/* pour les lecteurs d'écran : l'envoi, puis le nombre de photos */}
      <p role="status" className="sr-only">{pending.length > 0 ? t("wz.photo_uploading") : photos.length > 0 && t("wz.photo_count", { n: photos.length })}</p>

      {count === 0 ? (
        <>
          {examples && <div className="@container mb-3 bas:mb-2">
            <div className="grid max-w-[400px] gap-2.5 @min-[460px]:max-w-none @min-[460px]:grid-cols-[3fr_4fr] @min-[460px]:gap-4">
              <GuideRow good />
              <GuideRow />
            </div>
          </div>}
          <button
            id={id}
            type="button"
            aria-describedby={`${id}-label`}
            onClick={() => input.current?.click()}
            className={cn(
              "flex w-full items-center gap-3.5 rounded-[20px] border-2 border-dashed p-2.5 text-start transition bas:p-1.5",
              over ? "border-coral-500 bg-coral-50" : message ? "border-coral-400 bg-white" : "border-night-200 bg-white hover:bg-night-50",
            )}
          >
            <span className="flex size-[60px] shrink-0 items-center justify-center rounded-[14px] bg-night-50 bas:size-12">
              <BrandIcon name="camera" className="size-11 bas:size-9" />
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] leading-snug font-extrabold text-night-700">{t(guide ? "wz.photo_add" : "st.photo_add")}</span>
              <span className="mt-0.5 block text-sm text-muted">{t("go.photo_hint", { n: MAX_PHOTOS_PER_ITEM })}</span>
            </span>
          </button>
        </>
      ) : (
        <>
          <ul className={cn("grid gap-2.5", count < 4 ? "grid-cols-4" : "grid-cols-5")}>
            {photos.map((p) => (
              <li key={p.id} className="relative">
                {/* onClick vide : un doigt au milieu de la photo la touche, elle. Sans lui, le téléphone choisit la croix d'à côté, et la photo part. */}
                <span onClick={() => {}} className={cn(tile, "flex items-center justify-center bg-night-50", notes[p.id] && "ring-[3px] ring-gold")}>
                  {p.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.thumb} alt="" className="size-full object-cover" />
                  ) : (
                    <BrandIcon name="success" className="size-11" />
                  )}
                </span>
                <button
                  type="button"
                  aria-label={t("wz.photo_remove")}
                  onClick={() => {
                    setProblem(null);
                    onRemove(p.id);
                  }}
                  className="absolute -end-1.5 -top-1.5 flex size-7 items-center justify-center rounded-full bg-ink text-white shadow-soft ring-2 ring-cream after:absolute after:-start-1 after:-end-1.5 after:-top-1.5 after:-bottom-1 after:content-['']"
                >
                  <X className="size-4" strokeWidth={3} />
                </button>
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.key} className={cn(tile, "flex items-center justify-center bg-night-50")}>
                {p.thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.thumb} alt="" className="absolute inset-0 size-full object-cover opacity-50" />
                )}
                <Loader2 className="relative size-7 animate-spin text-night-700" aria-label={t("wz.photo_uploading")} />
              </li>
            ))}
            {count < MAX_PHOTOS_PER_ITEM && (
              <li>
                <button
                  id={id}
                  type="button"
                  onClick={() => input.current?.click()}
                  className={cn(tile, "flex w-full flex-col items-center justify-center gap-0.5 border-2 border-dashed text-[13px] leading-tight font-extrabold text-night-700 transition", over ? "border-coral-500 bg-coral-50" : "border-night-200 bg-white hover:bg-night-50")}
                >
                  <Plus className="size-6" strokeWidth={2.75} />
                  {t("wz.photo_more")}
                </button>
              </li>
            )}
          </ul>
          {flagged.length > 0 ? (
            <p role="status" className="mt-2.5 rounded-xl bg-gold/25 px-3 py-2 text-[14px] leading-snug font-bold text-ink">{t(`pn.${flagged[0]}`)}</p>
          ) : (
            guide && count < 3 && <p className="mt-2.5 text-[14px] leading-snug text-muted">{t("wz.photo_angles")}</p>
          )}
        </>
      )}

      {message && <ErrorText>{message}</ErrorText>}
      <input ref={input} type="file" accept="image/*,.heic,.heif" multiple className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => void add(e.target.files)} />
    </div>
  );
}
