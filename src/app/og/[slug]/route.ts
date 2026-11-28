import sharp from "sharp";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Image de partage (Facebook, WhatsApp, Instagram, Google…) en 1200×630.
 * /og/layeli → trois couvertures ; /og/<histoire> → sa couverture « à moitié coloriée » (histoire + coloriage).
 * Aucune police utilisée : l'image est la même en français et en arabe.
 */
const W = 1200;
const H = 630;
const CREAM = "#FFF8EE";
const LAVENDER = "#E9E3F5";
const GOLD = "#F5C451";
const CORAL = "#F26F4F";
const INDIGO = "#2A2463";
const FRAME = 12;

type Card = { buf: Buffer; cx: number; cy: number; w: number; h: number; angle: number; half: boolean };

async function load(url: string, origin: string) {
  const res = await fetch(new URL(url, origin), { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`image ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const star = (x: number, y: number, r: number) =>
  `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" fill="${GOLD}"/>`;

/** Couverture en carte : bordure blanche, coins arrondis, éventuellement moitié noir et blanc + crayon */
async function card(c: Card) {
  const color = await sharp(c.buf, { density: 144 }).resize(c.w, c.h, { fit: "cover" }).removeAlpha().png().toBuffer();
  let face = color;
  if (c.half) {
    const top = c.w * 0.62;
    const bottom = c.w * 0.38;
    const mask = Buffer.from(`<svg width="${c.w}" height="${c.h}"><polygon points="0,0 ${top},0 ${bottom},${c.h} 0,${c.h}" fill="#fff"/></svg>`);
    // même rendu que l'aperçu du site : niveaux de gris, contraste, éclairci
    const gray = await sharp(color).grayscale().linear(1.47, 15).toColourspace("srgb").ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
    const angle = (Math.atan2(c.h, bottom - top) * 180) / Math.PI - 90;
    const line = Buffer.from(
      `<svg width="${c.w}" height="${c.h}">
        <line x1="${top}" y1="0" x2="${bottom}" y2="${c.h}" stroke="#fff" stroke-width="7"/>
        <line x1="${top}" y1="0" x2="${bottom}" y2="${c.h}" stroke="${CORAL}" stroke-width="4" stroke-dasharray="10 8"/>
        <g transform="translate(${bottom + (top - bottom) * 0.2} ${c.h * 0.8}) rotate(${angle})">
          <rect x="-11" y="-70" width="22" height="92" rx="4" fill="${CORAL}"/>
          <rect x="-11" y="-58" width="22" height="9" fill="#fff" opacity=".55"/>
          <polygon points="-11,22 11,22 0,46" fill="#f9c6a8"/>
          <polygon points="-4,36 4,36 0,46" fill="${CORAL}"/>
        </g>
      </svg>`,
    );
    face = await sharp(color).composite([{ input: gray }, { input: line }]).png().toBuffer();
  }
  const fw = c.w + FRAME * 2;
  const fh = c.h + FRAME * 2;
  const round = Buffer.from(`<svg width="${fw}" height="${fh}"><rect width="${fw}" height="${fh}" rx="22" fill="#fff"/></svg>`);
  const framed = await sharp(face)
    .extend({ top: FRAME, bottom: FRAME, left: FRAME, right: FRAME, background: "#ffffff" })
    .ensureAlpha()
    .composite([{ input: round, blend: "dest-in" }])
    .png()
    .toBuffer();
  const rotated = await sharp(framed).rotate(c.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const meta = await sharp(rotated).metadata();
  return { input: rotated, left: Math.round(c.cx - (meta.width ?? 0) / 2), top: Math.round(c.cy - (meta.height ?? 0) / 2) };
}

function background(cards: Card[]) {
  const shadows = cards
    .map((c) => {
      const fw = c.w + FRAME * 2;
      const fh = c.h + FRAME * 2;
      return `<rect x="${c.cx - fw / 2 + 8}" y="${c.cy - fh / 2 + 16}" width="${fw}" height="${fh}" rx="24" fill="${INDIGO}" opacity=".24" filter="url(#blur)" transform="rotate(${c.angle} ${c.cx + 8} ${c.cy + 16})"/>`;
    })
    .join("");
  return Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter></defs>
      <rect width="${W}" height="${H}" fill="${CREAM}"/>
      <circle cx="1080" cy="40" r="230" fill="${LAVENDER}"/>
      <circle cx="90" cy="640" r="200" fill="${LAVENDER}" opacity=".8"/>
      <circle cx="660" cy="590" r="70" fill="${LAVENDER}" opacity=".6"/>
      ${star(705, 90, 16)}${star(1120, 560, 20)}${star(60, 70, 12)}${star(735, 520, 10)}${star(1010, 470, 9)}
      ${shadows}
    </svg>`,
  );
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const origin = new URL(req.url).origin;

  let cards: Card[];
  if (slug === "layeli") {
    const covers = await db.story.findMany({ where: { active: true, custom: false }, orderBy: { sortOrder: "asc" }, take: 3, select: { coverUrl: true } });
    if (covers.length < 3) return new Response("Not found", { status: 404 });
    const [a, b, c] = await Promise.all(covers.map((s) => load(s.coverUrl, origin)));
    cards = [
      { buf: b, cx: 215, cy: 335, w: 250, h: 375, angle: -10, half: false },
      { buf: c, cx: 505, cy: 335, w: 250, h: 375, angle: 10, half: false },
      { buf: a, cx: 360, cy: 305, w: 290, h: 435, angle: 0, half: true },
    ];
  } else {
    const story = await db.story.findUnique({ where: { slug }, select: { coverUrl: true, active: true } });
    if (!story?.active) return new Response("Not found", { status: 404 });
    cards = [{ buf: await load(story.coverUrl, origin), cx: 370, cy: 315, w: 330, h: 495, angle: -4, half: true }];
  }

  const logo = await sharp(await load("/brand/logo.png", origin)).resize({ width: 380 }).png().toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const layers = await Promise.all(cards.map(card));

  const jpeg = await sharp(background(cards))
    .composite([...layers, { input: logo, left: Math.round(890 - (logoMeta.width ?? 380) / 2), top: Math.round(315 - (logoMeta.height ?? 400) / 2) }])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
