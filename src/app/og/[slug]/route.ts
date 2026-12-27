import sharp from "sharp";
import { db } from "@/lib/db";
import { CUSTOM_PICTURE, PUZZLE_PICTURE, STICKERS_PICTURE } from "@/lib/images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Image de partage (1200 × 630) d'une histoire qui n'a pas encore la sienne : sa couverture carrée et le logo.
 * Les autres sont plus belles, dessinées d'avance avec le titre : voir src/lib/share.ts.
 */
const W = 1200;
const H = 630;
const SIDE = 440;
const FRAME = 12;

async function load(url: string, origin: string) {
  const res = await fetch(new URL(url, origin), { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`image ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const star = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" fill="#F5C451"/>`;

const background = Buffer.from(
  `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter></defs>
    <rect width="${W}" height="${H}" fill="#FFF8EE"/>
    <circle cx="1090" cy="30" r="240" fill="#E9E3F5"/><circle cx="70" cy="650" r="210" fill="#E9E3F5" opacity=".8"/>
    ${star(690, 86, 15)}${star(1150, 575, 19)}${star(56, 66, 12)}
    <rect x="150" y="110" width="${SIDE + 24}" height="${SIDE + 24}" rx="22" fill="#2A2463" opacity=".24" filter="url(#blur)" transform="rotate(-3 380 330)"/>
  </svg>`,
);

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const origin = new URL(req.url).origin;
  // l'ancienne image de l'accueil, encore dans des liens partagés
  if (slug === "layeli") return Response.redirect(new URL("/partage/accueil-fr.jpg", origin), 308);

  // ?carre=1 : l'image d'un produit dans le catalogue Facebook et Instagram, carrée, en JPEG (ils ne lisent pas le WebP partout)
  if (new URL(req.url).searchParams.has("carre")) {
    const own = { "puzzle-photo": PUZZLE_PICTURE("fr"), "pack-stickers": STICKERS_PICTURE(), "histoire-sur-mesure": CUSTOM_PICTURE }[slug];
    const url = own ?? (await db.story.findUnique({ where: { slug }, select: { coverUrl: true } }))?.coverUrl;
    const picture = url && (await load(url, origin).catch(() => null));
    if (!picture) return new Response("Not found", { status: 404 });
    const square = await sharp(picture).resize(1080, 1080, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
    return new Response(new Uint8Array(square), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  }

  const story = await db.story.findUnique({ where: { slug }, select: { coverUrl: true, active: true } });
  if (!story?.active) return new Response("Not found", { status: 404 });
  const cover = await load(story.coverUrl, origin).catch(() => null);
  // la couverture n'est pas encore là : l'image du site, plutôt qu'un lien partagé sans image
  if (!cover) return Response.redirect(new URL("/partage/accueil-fr.jpg", origin), 302);
  const logo = await load("/brand/logo.png", origin);

  const size = SIDE + FRAME * 2;
  const round = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="20" fill="#fff"/></svg>`);
  const framed = await sharp(cover, { density: 144 })
    .resize(SIDE, SIDE, { fit: "cover" })
    .flatten({ background: "#ffffff" })
    .extend({ top: FRAME, bottom: FRAME, left: FRAME, right: FRAME, background: "#ffffff" })
    .ensureAlpha()
    .composite([{ input: round, blend: "dest-in" }])
    .png()
    .toBuffer();
  const card = await sharp(framed).rotate(-3, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const mark = await sharp(logo).resize({ width: 380 }).png().toBuffer();
  const [c, l] = await Promise.all([sharp(card).metadata(), sharp(mark).metadata()]);

  const jpeg = await sharp(background)
    .composite([
      { input: card, left: Math.round(372 - (c.width ?? size) / 2), top: Math.round(315 - (c.height ?? size) / 2) },
      { input: mark, left: Math.round(910 - (l.width ?? 380) / 2), top: Math.round(315 - (l.height ?? 400) / 2) },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    // cinq minutes : une couverture changée dans l'admin se voit tout de suite
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=300, s-maxage=300" },
  });
}
