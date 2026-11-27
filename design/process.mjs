// Prépare les images créées avec ChatGPT pour le site (logo + couvertures).
// Originaux : design/gpt-originals/   →   Lancer : node design/process.mjs
import sharp from "sharp";
import fs from "node:fs";

const SRC = "design/gpt-originals";
fs.mkdirSync("public/brand", { recursive: true });

/* ---------- Logo : séparer l'icône (lune + livre) et le texte ---------- */
const { data, info } = await sharp(`${SRC}/logo.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, C = 4;
const isYellow = (i) => data[i] > 200 && data[i + 1] > 140 && data[i + 2] < 130;

function cut(x0, y0, x1, y1, keep) {
  const w = x1 - x0, h = y1 - y0;
  const out = Buffer.alloc(w * h * C);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * C, o = ((y - y0) * w + (x - x0)) * C;
      data.copy(out, o, i, i + C);
      if (!keep(i, x, y)) out[o + 3] = 0;
    }
  return sharp(out, { raw: { width: w, height: h, channels: C } }).png();
}

// icône : en bas (y ≥ 660) on ne garde que le jaune de la lune
const mark = await cut(330, 170, 905, 735, (i, x, y) => y < 660 || isYellow(i)).toBuffer();
const markTrim = await sharp(mark).trim().toBuffer();
// texte : en haut (y ≤ 735) on enlève le jaune de la lune
const word = await cut(195, 670, 1050, 1095, (i, x, y) => y > 735 || !isYellow(i)).toBuffer();
const wordTrim = await sharp(word).trim().toBuffer();

await sharp(markTrim).resize({ height: 256 }).png({ compressionLevel: 9 }).toFile("public/brand/logo-mark.png");
await sharp(wordTrim).resize({ height: 160 }).png({ compressionLevel: 9 }).toFile("public/brand/logo-word.png");
await sharp(`${SRC}/logo.png`).trim().resize({ width: 720 }).png({ compressionLevel: 9 }).toFile("public/brand/logo.png");

// favicon (transparent) + icône iPhone (fond crème)
const square = async (size, bg) =>
  sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: await sharp(markTrim).resize({ width: Math.round(size * 0.84), height: Math.round(size * 0.84), fit: "inside" }).toBuffer(), gravity: "center" }])
    .png();
await (await square(512, { r: 0, g: 0, b: 0, alpha: 0 })).toFile("src/app/icon.png");
await (await square(180, { r: 255, g: 248, b: 238, alpha: 1 })).toFile("src/app/apple-icon.png");

/* ---------- Couvertures : 800×1200, JPEG léger ---------- */
for (const f of fs.readdirSync(SRC).filter((f) => f.startsWith("cover-"))) {
  const name = f.replace(/^cover-/, "").replace(/\.png$/, "");
  await sharp(`${SRC}/${f}`).resize(800, 1200, { fit: "cover" }).jpeg({ quality: 80, mozjpeg: true }).toFile(`public/covers/${name}.jpg`);
}

for (const f of ["public/brand/logo.png", "public/brand/logo-mark.png", "public/brand/logo-word.png", "src/app/icon.png", "src/app/apple-icon.png", ...fs.readdirSync("public/covers").filter((f) => f.endsWith(".jpg")).map((f) => `public/covers/${f}`)]) {
  const m = await sharp(f).metadata();
  console.log(f.padEnd(32), `${m.width}x${m.height}`, `${Math.round(fs.statSync(f).size / 1024)} KB`);
}
