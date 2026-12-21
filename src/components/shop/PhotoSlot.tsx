"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import type { CartPhoto } from "./ShopProvider";
import { useShop } from "./ShopProvider";
import { cn } from "@/lib/format";
import { BrandIcon } from "@/components/icons";

const MAX_SIDE = 2400;

/** Réduit la photo (plus rapide à envoyer) et crée une petite vignette pour le panier */
async function processImage(file: File): Promise<{ upload: Blob; thumb: string | null }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const upload = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.9));
    const t = document.createElement("canvas");
    const ts = 240 / Math.min(bmp.width, bmp.height);
    t.width = Math.round(bmp.width * ts);
    t.height = Math.round(bmp.height * ts);
    t.getContext("2d")!.drawImage(bmp, 0, 0, t.width, t.height);
    const thumb = t.toDataURL("image/jpeg", 0.75);
    bmp.close();
    return { upload, thumb };
  } catch {
    // format que le navigateur ne sait pas lire (ex. HEIC) : on envoie l'original
    return { upload: file, thumb: null };
  }
}

/**
 * Une case photo : « Photo de Adam ». Gros bouton, aperçu, « Changer la photo ».
 * `error` est une clé de traduction déjà résolue (texte).
 */
export function PhotoSlot({
  id,
  label,
  photo,
  onChange,
  onUploading,
  error,
}: {
  id: string;
  label: string;
  photo: CartPhoto | null;
  onChange: (p: CartPhoto | null) => void;
  onUploading: (busy: boolean) => void;
  error?: string;
}) {
  const { t } = useShop();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handle(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      setUploadError(t("err.not_image"));
      return;
    }
    setBusy(true);
    onUploading(true);
    try {
      const { upload, thumb } = await processImage(file);
      setPreview(thumb);
      const fd = new FormData();
      fd.append("file", upload, "photo.jpg");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) throw new Error(data.error || "err.upload_failed");
      onChange({ id: data.id, thumb: thumb ?? "" });
    } catch (e) {
      const key = (e as Error).message;
      setUploadError(t(key.startsWith("err.") ? key : "err.upload_failed"));
    } finally {
      setBusy(false);
      setPreview(null);
      onUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const shown = busy ? preview : photo?.thumb || null;
  const message = uploadError ?? error;

  return (
    <div id={id} className="rounded-3xl">
      <p className="mb-2 text-[15px] font-extrabold">{label}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          "relative flex w-full items-center gap-4 rounded-3xl border-2 p-3 text-start transition",
          photo && !busy ? "border-emerald-300 bg-emerald-50/60" : "border-dashed bg-white hover:bg-night-50",
          message ? "border-coral-400" : !photo && "border-night-200",
        )}
      >
        <span className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-night-50">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className={cn("size-full object-cover", busy && "opacity-50")} />
          ) : photo ? (
            <BrandIcon name="success" className="size-12" />
          ) : (
            <BrandIcon name="camera" className="size-12" />
          )}
          {busy && <Loader2 className="absolute size-7 animate-spin text-night-700" />}
        </span>
        <span className="min-w-0">
          {busy ? (
            <span className="block text-[15px] font-extrabold text-night-700">{t("wz.photo_uploading")}</span>
          ) : photo ? (
            <>
              <span className="flex items-center gap-1.5 text-[15px] font-extrabold text-emerald-700">
                <CheckCircle2 className="size-4" /> {t("wz.photo_ok")}
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-night-700 ring-1 ring-ink/10">
                <RefreshCw className="size-3.5" /> {t("wz.photo_change")}
              </span>
            </>
          ) : (
            <>
              <span className="block text-[16px] leading-snug font-extrabold text-night-700">{t("wz.photo_add")}</span>
              <span className="mt-1 block text-sm text-muted">{t("wz.photo_from")}</span>
            </>
          )}
        </span>
      </button>
      {message && <ErrorText>{message}</ErrorText>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => handle(e.target.files?.[0])}
      />
    </div>
  );
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-xl bg-coral-50 px-3 py-2 text-[14px] font-bold text-coral-700">
      <BrandIcon name="point" className="size-6" />
      <span>{children}</span>
    </p>
  );
}
