import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { readStoredFile } from "@/lib/storage";

/** La photo en petit ; null si elle ne se laisse pas lire (HEIC d'iPhone…) : on montre alors l'originale */
async function vignette(data: Uint8Array) {
  try {
    const { default: sharp } = await import("sharp");
    return await sharp(data).rotate().resize(336, 336, { fit: "outside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  } catch {
    return null;
  }
}

/**
 * Photo client : réservée à l'équipe connectée. ?download=1 pour télécharger, ?petite=1 pour la vignette de la commande
 * (15 Ko au lieu d'un ou deux Mo : la page s'ouvre tout de suite au téléphone).
 */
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

  if (req.nextUrl.searchParams.get("petite") === "1") {
    const small = await vignette(data);
    if (small) return new NextResponse(new Uint8Array(small), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
  }

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": upload.mimeType,
      "Cache-Control": "private, no-store",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${code}-${id.slice(0, 8)}.${ext}"`,
    },
  });
}
