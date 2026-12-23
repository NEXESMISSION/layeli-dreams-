import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { readStoredFile } from "@/lib/storage";

/** Photo client : réservée à l'équipe connectée. ?download=1 pour télécharger. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new NextResponse("Non autorisé", { status: 401 });

  const { id } = await params;
  const upload = await db.upload.findUnique({
    where: { id },
    include: { orderItem: { select: { order: { select: { code: true } } } } },
  });
  if (!upload) return new NextResponse("Introuvable", { status: 404 });

  const data = await readStoredFile("uploads", upload.fileName);
  if (!data) return new NextResponse("Fichier manquant", { status: 404 });

  const code = upload.orderItem?.order.code ?? "photo";
  const ext = upload.fileName.split(".").pop();
  const download = req.nextUrl.searchParams.get("download") === "1";

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": upload.mimeType,
      "Cache-Control": "private, no-store",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${code}-${id.slice(0, 8)}.${ext}"`,
    },
  });
}
