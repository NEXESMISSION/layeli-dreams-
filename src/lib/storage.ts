import "server-only";
import { mkdir, readFile, writeFile, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Stockage des fichiers.
 * - Supabase Storage si SUPABASE_URL + SUPABASE_SECRET_KEY sont définis (production / dev)
 * - sinon dossier local STORAGE_DIR (secours hors ligne)
 *
 * "uploads" = photos des clients → bucket PRIVÉ (lu uniquement par le serveur pour l'équipe)
 * "media"   = couvertures d'histoires → bucket PUBLIC
 */
export type Bucket = "uploads" | "media";

export const SUPABASE_BUCKETS: Record<Bucket, string> = {
  uploads: "customer-photos",
  media: "covers",
};

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

let client: SupabaseClient | null = null;
function supabase(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

const ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.STORAGE_DIR || "./storage");

const TYPES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: "image/png",
    ext: "png",
    test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mime: "image/webp",
    ext: "webp",
    test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP",
  },
  {
    mime: "image/heic",
    ext: "heic",
    test: (b) => /^ftyp(heic|heix|hevc|mif1|msf1)/.test(b.subarray(4, 12).toString("ascii")),
  },
];

/** Détecte le vrai type du fichier par ses premiers octets (on ne fait pas confiance au nom/extension). */
export function sniffImage(buf: Buffer, allowHeic = true): { mime: string; ext: string } | null {
  for (const t of TYPES) {
    if (!allowHeic && t.ext === "heic") continue;
    if (buf.length > 12 && t.test(buf)) return { mime: t.mime, ext: t.ext };
  }
  return null;
}

export function mimeFromName(fileName: string) {
  const ext = fileName.split(".").pop();
  return TYPES.find((t) => t.ext === ext)?.mime ?? "application/octet-stream";
}

const SAFE_NAME = /^[a-zA-Z0-9-]+\.(jpg|png|webp|heic)$/;

export async function saveFile(bucket: Bucket, buf: Buffer, ext: string, id = randomUUID()) {
  const fileName = `${id}.${ext}`;
  const sb = supabase();
  if (sb) {
    const { error } = await sb.storage.from(SUPABASE_BUCKETS[bucket]).upload(fileName, buf, {
      contentType: mimeFromName(fileName),
      cacheControl: bucket === "media" ? "31536000" : "0",
      upsert: false,
    });
    if (error) throw new Error(`Stockage Supabase : ${error.message}`);
  } else {
    const dir = path.join(/*turbopackIgnore: true*/ ROOT, bucket);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(/*turbopackIgnore: true*/ dir, fileName), buf);
  }
  return { id, fileName };
}

export async function readStoredFile(bucket: Bucket, fileName: string): Promise<Buffer | null> {
  if (!SAFE_NAME.test(fileName)) return null;
  const sb = supabase();
  if (sb) {
    const { data, error } = await sb.storage.from(SUPABASE_BUCKETS[bucket]).download(fileName);
    if (error || !data) return null;
    return Buffer.from(await data.arrayBuffer());
  }
  const file = path.join(/*turbopackIgnore: true*/ ROOT, bucket, fileName);
  try {
    const info = await stat(file);
    if (!info.isFile()) return null;
    return await readFile(file);
  } catch {
    return null;
  }
}

/** Efface pour de bon (les photos d'une commande supprimée) */
export async function removeFiles(bucket: Bucket, fileNames: string[]) {
  const names = fileNames.filter((n) => SAFE_NAME.test(n));
  if (names.length === 0) return;
  const sb = supabase();
  if (sb) await sb.storage.from(SUPABASE_BUCKETS[bucket]).remove(names);
  else await Promise.all(names.map((n) => unlink(path.join(/*turbopackIgnore: true*/ ROOT, bucket, n)).catch(() => null)));
}

/** URL publique d'une couverture */
export function publicMediaUrl(fileName: string) {
  if (supabase()) return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKETS.media}/${fileName}`;
  return `/media/${fileName}`;
}

/** Le dossier est-il fermé au public ? null : pas de réponse (Admin → Sécurité) */
export async function isPrivate(bucket: Bucket): Promise<boolean | null> {
  const sb = supabase();
  if (!sb) return true; // dossier de l'ordinateur
  const { data, error } = await sb.storage.getBucket(SUPABASE_BUCKETS[bucket]);
  return error || !data ? null : !data.public;
}
