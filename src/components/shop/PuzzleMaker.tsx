"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, Check, ImagePlus, Loader2, RefreshCw } from "lucide-react";
import { BrandIcon } from "@/components/icons";
import { PUZZLE_ID, PUZZLE_TITLES } from "@/lib/constants";
import { keepDraft, readDraft } from "@/lib/draft";
import { cn } from "@/lib/format";
import { useQuery } from "@/lib/use-path";
import { PUZZLE_PICTURE, imgSet } from "@/lib/images";
import { isPhoto, preparePhoto, sendPhoto } from "@/lib/photo-upload";
import { ErrorText } from "./ErrorText";
import { cropAxis, isPortrait, PuzzleBoard, type Crop, type PhotoSize } from "./PuzzleBoard";
import { useShop } from "./ShopProvider";

const CENTER: Crop = { x: 50, y: 50 };
/** Photo presque carrée ou très haute : un peu au-dessus du milieu, là où sont les visages (au milieu, la tête était coupée ; tout en haut, le menton) */
const TOP: Crop = { x: 50, y: 25 };
/** En dessous, la photo serait floue sur 29 cm */
const MIN_SIDE = 1100;

type Photo = { src: string; size: PhotoSize; thumb: string; small: boolean };
/** Gardé dans l'onglet tant qu'elle n'a pas commandé */
type Draft = { id: string; thumb: string; small: boolean; name: string; crop: string };

/** Le client choisit une photo : elle est découpée en puzzle sous ses yeux, puis « Commander » mène à la dernière page. */
export function PuzzleMaker() {
  const editLineId = useQuery("modifier");
  const { t, lang, price, settings, items, ready, addItem, replaceItem } = useShop();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [noPreview, setNoPreview] = useState(false);
  const [crop, setCrop] = useState<Crop>(CENTER);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [cut, setCut] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const waiting = useRef<Blob | null>(null);
  const latest = useRef(0);
  const editHandled = useRef(false);
  const drag = useRef<{ start: number; from: number; room: number } | null>(null);
  /** vrai : la photo et le prénom sont gardés dans l'onglet (pas pendant « Modifier » : ce puzzle est déjà dans la commande) */
  const [keep, setKeep] = useState(false);

  const chosen = photo !== null || noPreview;
  // le gros bouton a changé de place : le clavier reprend au titre, pas en bas de la page
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (chosen && document.activeElement === document.body) title.current?.focus({ preventScroll: true });
  }, [chosen]);

  const send = useCallback(async (upload: Blob) => {
    const turn = ++latest.current;
    waiting.current = upload;
    setBusy(true);
    setError(null);
    try {
      const id = await sendPhoto(upload);
      if (turn === latest.current) setPhotoId(id);
    } catch (e) {
      if (turn === latest.current) setError((e as Error).message);
    } finally {
      if (turn === latest.current) setBusy(false);
    }
  }, []);

  const choose = useCallback(async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (!isPhoto(file)) return setError("err.not_image");
    setBusy(true);
    setError(null);
    const p = await preparePhoto(file, 520).catch((e: Error) => e);
    if (p instanceof Error) {
      setBusy(false);
      return setError(p.message);
    }
    const size = { w: p.width, h: p.height };
    setPhotoId(null);
    setCrop(p.thumb && cropAxis(size) === "y" ? TOP : CENTER);
    if (p.thumb) {
      setPhoto({ src: URL.createObjectURL(p.upload), size, thumb: p.thumb, small: Math.max(p.width, p.height) < MIN_SIDE });
      setNoPreview(false);
      setCut(true);
    } else {
      setPhoto(null);
      setNoPreview(true);
    }
    void send(p.upload);
  }, [send]);

  // la photo précédente est libérée quand on en choisit une autre
  useEffect(() => {
    const src = photo?.src;
    return () => void (src?.startsWith("blob:") && URL.revokeObjectURL(src));
  }, [photo?.src]);

  // On peut lâcher une photo n'importe où sur la page (ordinateur)
  useEffect(() => {
    const has = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const onOver = (e: DragEvent) => { if (has(e)) { e.preventDefault(); setOver(true); } };
    const onLeave = (e: DragEvent) => { if (!e.relatedTarget) setOver(false); };
    const onDrop = (e: DragEvent) => {
      if (!has(e)) return;
      e.preventDefault();
      setOver(false);
      void choose(e.dataTransfer?.files[0]);
    };
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [choose]);

  /** Remet une photo déjà envoyée, avec son cadrage */
  function show({ id, thumb, small = false, name = "", crop = "50,50" }: Partial<Draft>) {
    if (!id) return;
    const [x, y] = crop.split(",").map(Number);
    setName(name);
    setCrop({ x, y });
    setPhotoId(id);
    if (!thumb) return setNoPreview(true);
    const im = new Image();
    im.onload = () => setPhoto({ src: thumb, size: { w: im.naturalWidth, h: im.naturalHeight }, thumb, small });
    im.src = thumb;
  }
  function start() {
    show(readDraft<Draft>(PUZZLE_ID));
    setKeep(true);
  }

  // elle revient avant d'avoir commandé (autre page, langue changée, page rechargée) : sa photo est encore là
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("modifier")) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!keep || !photoId || !chosen || drag.current) return;
    keepDraft(PUZZLE_ID, { id: photoId, thumb: photo?.thumb ?? "", small: photo?.small ?? false, name, crop: `${crop.x},${crop.y}` } satisfies Draft);
  }, [keep, photoId, chosen, photo, name, crop]);

  // « Modifier » depuis le panier
  useEffect(() => {
    if (!ready || !editLineId || editHandled.current) return;
    editHandled.current = true;
    const item = items.find((i) => i.lineId === editLineId && i.audience === "puzzle");
    if (!item) return start();
    setEditing(editLineId);
    show({ ...item.photos[0], name: item.personalization.heroName, crop: item.personalization.crop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, editLineId, items]);

  function save() {
    if (!photoId) return;
    const payload = {
      storyId: PUZZLE_ID,
      slug: "puzzle-photo",
      titles: PUZZLE_TITLES,
      coverUrl: "/puzzle/boite-fr.webp",
      audience: "puzzle" as const,
      unitPrice: settings.puzzlePrice,
      quantity: items.find((i) => i.lineId === editing)?.quantity ?? 1,
      personalization: {
        heroName: name.trim(),
        ...(photo ? { format: isPortrait(photo.size) ? ("portrait" as const) : ("landscape" as const), crop: `${Math.round(crop.x)},${Math.round(crop.y)}` } : {}),
      },
      photos: [{ id: photoId, thumb: photo?.thumb ?? "" }],
    };
    if (editing) replaceItem(editing, payload);
    else {
      const line = addItem(payload);
      keepDraft(PUZZLE_ID, null);
      // la touche Retour ramène à ce puzzle, prêt à corriger : une page vide lui en ferait commander un deuxième
      window.history.replaceState(window.history.state, "", `?modifier=${line}`);
    }
    setLeaving(true);
    router.push("/commande");
  }

  /* ----- cadrer : flèches (partout) ou glisser la photo ----- */
  const axis = photo ? cropAxis(photo.size) : null;
  const nudge = (d: number) => axis && setCrop((c) => ({ ...c, [axis]: Math.max(0, Math.min(100, c[axis] + d)) }));
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!photo || !axis) return;
    // au doigt, un glissement vertical doit continuer à faire défiler la page : les flèches suffisent
    if (e.pointerType !== "mouse" && axis === "y") return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = Math.max(box.width / photo.size.w, box.height / photo.size.h);
    const room = axis === "x" ? photo.size.w * k - box.width : photo.size.h * k - box.height;
    drag.current = { start: axis === "x" ? e.clientX : e.clientY, from: crop[axis], room };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || !axis) return;
    const moved = (axis === "x" ? e.clientX : e.clientY) - d.start;
    setCrop((c) => ({ ...c, [axis]: Math.max(0, Math.min(100, d.from - (moved / d.room) * 100)) }));
  }
  function endDrag() {
    if (!drag.current) return;
    drag.current = null;
    setCrop((c) => ({ ...c })); // le cadrage est gardé une fois la photo lâchée, pas à chaque pixel
  }

  const [Less, More] = axis === "x" ? [ArrowLeft, ArrowRight] : [ArrowUp, ArrowDown];
  const openPicker = () => input.current?.click();

  return (
    // clip : la pièce qui tombe en tournant n'élargit pas la page (téléphone, en arabe)
    <div className="container-wide pt-4 max-md:overflow-x-clip md:pt-8">
      <input ref={input} type="file" accept="image/*,.heic,.heif" className="sr-only" tabIndex={-1} aria-label={t("pz.choose")} onChange={(e) => choose(e.target.files?.[0])} />

      <div className="grid gap-x-14 gap-y-4 [grid-template-areas:'head'_'board'_'form'] md:grid-cols-2 md:gap-y-6 md:[grid-template-areas:'board_head'_'board_form']">
        <div className="text-center [grid-area:head] md:self-end md:text-start">
          <h1 ref={title} tabIndex={-1} className="text-[1.85rem] leading-[1.15] font-semibold outline-none sm:text-4xl md:text-[2.6rem]">{t(editing ? "pz.edit_title" : chosen ? "pz.yours" : "pz.title")}</h1>
          {/* au téléphone, l'image juste dessous le dit déjà */}
          {!chosen && <p className="mt-2 text-[17px] leading-snug text-muted max-md:hidden">{t("pz.say")}</p>}
          <p className="mt-1 text-[1.2rem] font-extrabold text-coral-600 md:mt-4 md:text-[1.7rem] md:leading-none">{price(settings.puzzlePrice)}</p>
        </div>

        {/* L'image : la vraie boîte, puis sa photo découpée */}
        <div className="[grid-area:board] md:self-center">
          <div className={cn("relative mx-auto", !chosen ? "max-w-md md:max-w-none" : photo && isPortrait(photo.size) ? "max-w-[250px] pe-[2.5%] pb-[2%] md:max-w-[380px]" : "max-w-[560px] pe-[2.5%] pb-[2%]")} dir="ltr">
            {!chosen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...imgSet(PUZZLE_PICTURE.src(lang), PUZZLE_PICTURE.sizes)} alt={t("pz.shot_1")} width={1400} height={1400} fetchPriority="high" onClick={openPicker} className="aspect-square w-full cursor-pointer rounded-[22px] object-cover shadow-lift" />
            ) : !photo ? (
              <div className="flex aspect-[29/20] flex-col items-center justify-center gap-3 rounded-3xl bg-white p-6 text-center shadow-soft">
                {busy ? <Loader2 className="size-10 animate-spin text-night-700" /> : <BrandIcon name={photoId ? "success" : "camera"} className="size-16" />}
                {(busy || photoId) && <p dir="auto" className="max-w-xs text-[16px] font-bold">{t(busy ? "wz.photo_uploading" : "pz.no_preview")}</p>}
              </div>
            ) : (
              <div onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} className={cn(axis && "cursor-grab active:cursor-grabbing", axis === "x" && "touch-pan-y")}>
                <PuzzleBoard key={photo.src} src={photo.src} size={photo.size} crop={crop} alt={t("pz.yours_alt")} cut={cut} />
              </div>
            )}
            {over && (
              <div className="absolute inset-0 flex items-center justify-center rounded-[22px] bg-night-800/75 text-white ring-4 ring-gold">
                <p className="flex items-center gap-2 text-xl font-extrabold"><ImagePlus className="size-7" /> {t("pz.choose")}</p>
              </div>
            )}
          </div>

          {/* cadrer / changer */}
          {chosen && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
              {axis && (
                <div dir="ltr" className="flex items-center rounded-full bg-white p-1 shadow-soft">
                  <button type="button" onClick={() => nudge(-20)} aria-disabled={crop[axis] <= 0} aria-label={t("pz.frame_less")} className="flex size-9 items-center justify-center rounded-full bg-sand aria-disabled:opacity-35"><Less className="size-4" /></button>
                  <span className="px-3 text-[14px] font-extrabold">{t("pz.frame")}</span>
                  <button type="button" onClick={() => nudge(20)} aria-disabled={crop[axis] >= 100} aria-label={t("pz.frame_more")} className="flex size-9 items-center justify-center rounded-full bg-sand aria-disabled:opacity-35"><More className="size-4" /></button>
                </div>
              )}
              <button type="button" onClick={openPicker} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-extrabold text-night-700 shadow-soft">
                <RefreshCw className="size-4" /> {t("pz.change")}
              </button>
            </div>
          )}
        </div>

        {/* Le bouton, devant l'ombre de la photo */}
        <div className="relative z-[1] mx-auto w-full max-w-md [grid-area:form] md:mx-0 md:max-w-none md:self-start">
          {photo?.small && <p className="mb-4 rounded-2xl bg-gold/20 px-4 py-3 text-[14px] font-bold text-ink/80">{t("pz.small")}</p>}
          {chosen && (
            <div className="mb-4 animate-step">
              <label htmlFor="pz-name" className="label text-[15px]">{t("pz.name")} <span className="font-semibold text-muted">({t("common.optional")})</span></label>
              <input id="pz-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("fm.name_ph", { name: t("reader.default_girl") })} maxLength={40} autoComplete="off" enterKeyHint="done" className="field py-4 text-lg font-bold" />
            </div>
          )}
          {error && <div className="mb-3"><ErrorText>{t(error)}</ErrorText></div>}
          {!chosen ? (
            <button type="button" onClick={openPicker} disabled={busy} className="btn-primary min-h-14 w-full text-[17px]">
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />} {t("pz.choose")}
            </button>
          ) : error && !photoId ? (
            <button type="button" onClick={() => waiting.current && send(waiting.current)} className="btn-primary min-h-14 w-full text-[17px]"><RefreshCw className="size-5" /> {t("pz.retry")}</button>
          ) : (
            <button type="button" onClick={save} disabled={busy || !photoId || leaving} className="btn-primary min-h-14 w-full text-[17px]">
              {busy ? <><Loader2 className="size-5 animate-spin" /> {t("pz.uploading")}</> : leaving ? <Loader2 className="size-5 animate-spin" /> : editing ? <><Check className="size-5" /> {t("wz.save")}</> : <>{t("go.order")} <ArrowRight className="size-5 rtl:rotate-180" /></>}
            </button>
          )}
          <p className="mt-3 text-center text-[13px] leading-relaxed font-bold whitespace-pre-line text-ink/65">{t("pz.specs")}</p>
        </div>
      </div>
    </div>
  );
}
