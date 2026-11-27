import { NextResponse } from "next/server";
import { mimeFromName, readStoredFile } from "@/lib/storage";

/** Couvertures d'histoires envoyées depuis l'admin (publiques). */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const data = await readStoredFile("media", file);
  if (!data) return new NextResponse("Introuvable", { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeFromName(file),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
