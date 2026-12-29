import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { saveFile, sniffImage } from "@/lib/storage";
import { note } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";

/** Envoi d'une photo client (avant la commande). Le fichier reste privé. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  // les erreurs sont des clés de traduction (src/i18n/dict.ts)
  if (origin && host && new URL(origin).host !== host) {
    return NextResponse.json({ error: "err.generic" }, { status: 403 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  // une maman avec quatre enfants en envoie facilement cinquante ; en 4G, plusieurs clientes partagent la même adresse
  const rl = rateLimit(`upload:${ip}`, 200, 10 * 60_000);
  if (!rl.ok) {
    await note("upload");
    return NextResponse.json({ error: "err.too_many" }, { status: 429 });
  }

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_UPLOAD_BYTES + 100_000) return NextResponse.json({ error: "err.too_big" }, { status: 413 });

  let file: FormDataEntryValue | null = null;
  try {
    file = (await req.formData()).get("file");
  } catch {
    return NextResponse.json({ error: "err.upload_failed" }, { status: 400 });
  }
  if (!(file instanceof File)) return NextResponse.json({ error: "err.upload_failed" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "err.too_big" }, { status: 413 });

  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(buf);
  if (!type) return NextResponse.json({ error: "err.bad_format" }, { status: 415 });

  try {
    const { id, fileName } = await saveFile("uploads", buf, type.ext);
    await db.upload.create({ data: { id, fileName, mimeType: type.mime, size: buf.length } });
    return NextResponse.json({ id });
  } catch (e) {
    console.error("[upload]", e);
    return NextResponse.json({ error: "err.upload_failed" }, { status: 500 });
  }
}
