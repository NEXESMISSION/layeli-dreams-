/** Envoi d'une photo depuis le navigateur (livres et puzzle) */
import { MAX_UPLOAD_BYTES } from "./constants";

const MAX_SIDE = 2400;

export type Prepared = {
  upload: Blob;
  /** petite image gardée dans le panier ; null si le navigateur ne sait pas lire le format */
  thumb: string | null;
  /** taille d'origine de la photo */
  width: number;
  height: number;
  /** ce qui gênerait le dessin (on le dit, on n'empêche rien) */
  note: PhotoNote | null;
};

export type PhotoNote = "small" | "dark" | "blurry";

/** En dessous, il n'y a pas assez de détails pour dessiner un visage */
const SMALL_SIDE = 480;

/**
 * Sombre ou floue ? `rgba` : la photo réduite à 360 px de côté.
 * Sombre : presque toute l'image est noire. Floue : même son endroit le plus net n'a aucun contour franc.
 */
export function grayNote(rgba: Uint8ClampedArray, w: number, h: number): PhotoNote | null {
  const g = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < g.length; i++) {
    g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    sum += g[i];
  }
  const mean = sum / g.length;
  const bright = Array.from(g).sort((x, y) => x - y)[Math.floor(g.length * 0.95)];
  if (mean < 48 && bright < 120) return "dark";

  // la force des contours (laplacien) dans chaque case d'une grille de 8 × 8 : on garde les cases les plus nettes
  const [cw, ch] = [Math.floor(w / 8), Math.floor(h / 8)];
  const cells: number[] = [];
  for (let cy = 0; cy < 8; cy++) {
    for (let cx = 0; cx < 8; cx++) {
      let n = 0, m = 0, q = 0;
      for (let y = Math.max(1, cy * ch); y < Math.min(h - 1, (cy + 1) * ch); y++) {
        for (let x = Math.max(1, cx * cw); x < Math.min(w - 1, (cx + 1) * cw); x++) {
          const i = y * w + x;
          const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w];
          n++;
          m += l;
          q += l * l;
        }
      }
      cells.push(n ? q / n - (m / n) ** 2 : 0);
    }
  }
  cells.sort((x, y) => y - x);
  return cells[4] < BLUR ? "blurry" : null;
}
/** mesuré : une photo nette donne 900 et plus, un flou qui efface les traits du visage moins de 12 */
const BLUR = 25;

export const isPhoto = (file: File) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name);

function noteOf(pic: CanvasImageSource, width: number, height: number): PhotoNote | null {
  const k = 360 / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
  return grayNote(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
}

/** Ouvre la photo de deux façons : certains navigateurs ne savent lire un format (HEIC) que dans une balise image */
async function openPhoto(file: File): Promise<{ pic: ImageBitmap | HTMLImageElement; width: number; height: number; free: () => void }> {
  try {
    const pic = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { pic, width: pic.width, height: pic.height, free: () => pic.close() };
  } catch {
    const pic = new Image();
    pic.src = URL.createObjectURL(file);
    const free = () => URL.revokeObjectURL(pic.src);
    try {
      await pic.decode();
    } catch (e) {
      free();
      throw e;
    }
    return { pic, width: pic.naturalWidth, height: pic.naturalHeight, free };
  }
}

/** Réduit la photo (plus rapide à envoyer) et crée une petite vignette pour le panier. Photo abîmée : Error("err.photo_bad") */
export async function preparePhoto(file: File, thumbSide = 240): Promise<Prepared> {
  try {
    const { pic: bmp, width, height, free } = await openPhoto(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const upload = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob"))), "image/jpeg", 0.9));
    const t = document.createElement("canvas");
    const ts = Math.min(1, thumbSide / Math.min(width, height));
    t.width = Math.round(width * ts);
    t.height = Math.round(height * ts);
    t.getContext("2d")!.drawImage(bmp, 0, 0, t.width, t.height);
    const thumb = t.toDataURL("image/jpeg", 0.75);
    const note = Math.max(width, height) < SMALL_SIDE ? "small" : noteOf(bmp, width, height);
    free();
    return { upload, thumb, width, height, note };
  } catch {
    // une photo d'iPhone (HEIC) que ce navigateur ne sait pas lire : on envoie l'original. Tout le reste est un fichier abîmé.
    const head = new Uint8Array(await file.slice(4, 8).arrayBuffer().catch(() => new ArrayBuffer(0)));
    if (String.fromCharCode(...head) !== "ftyp") throw new Error("err.photo_bad");
    return { upload: file, thumb: null, width: 0, height: 0, note: null };
  }
}

/** Envoie la photo et rend son identifiant. En cas d'échec : Error(message = clé de traduction « err.… »). */
export async function sendPhoto(upload: Blob): Promise<string> {
  if (upload.size > MAX_UPLOAD_BYTES) throw new Error("err.too_big");
  const fd = new FormData();
  fd.append("file", upload, "photo.jpg");
  // au bout d'une minute et demie sans réponse, on le dit au lieu de tourner pour toujours
  const res = await fetch("/api/upload", { method: "POST", body: fd, signal: AbortSignal.timeout?.(90_000) }).catch(() => null);
  if (res?.status === 413) throw new Error("err.too_big");
  const data = await res?.json().catch(() => ({}));
  if (!res?.ok || !data?.id) throw new Error(typeof data?.error === "string" && data.error.startsWith("err.") ? data.error : "err.upload_failed");
  return data.id;
}
