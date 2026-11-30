/**
 * Fabrique le livre à imprimer (PDF A4 à l'italienne, 20 pages) d'un livre de coloriage.
 *
 *   node design/books/build-book.mjs voyage-vers-la-lune fr Adam boy
 *   node design/books/build-book.mjs voyage-vers-la-lune ar Yasmine girl "Un petit mot"
 *
 * 1. Nettoie chaque dessin ChatGPT (gpt/*.png) : noir et blanc pur, agrandi pour l'impression (≈ 300 dpi).
 * 2. Prépare aussi des versions légères pour le site (public/books/<slug>/*.webp).
 * 3. Met en page les 20 pages (titre, dédicace, 16 pages d'histoire, portrait, diplôme) et exporte le PDF avec Chrome.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const [slug = "voyage-vers-la-lune", lang = "fr", name = "Adam", gender = "boy", dedicationArg] = process.argv.slice(2);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BOOK_DIR = path.join(ROOT, "design/books", slug);
const GPT = path.join(BOOK_DIR, "gpt");
const PRINT = path.join(BOOK_DIR, "print");
const OUT = path.join(BOOK_DIR, "out");
const WEB = path.join(ROOT, "public/books", slug);
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
for (const d of [PRINT, OUT, WEB]) fs.mkdirSync(d, { recursive: true });

// le script du livre : src/content/books/<slug>.ts (un seul export)
const mod = await import(pathToFileURL(path.join(ROOT, "src/content/books", slug + ".ts")).href);
const book = Object.values(mod)[0];
if (!book) throw new Error("Livre inconnu : " + slug);

/* Même règle que le site : {name} et [garçon|fille] */
const P = (t) => t.replace(/\[([^|\]]*)\|([^\]]*)\]/g, (_, b, g) => (gender === "girl" ? g : b)).replaceAll("{name}", name);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// le prénom ressort en gras dans les phrases
const withName = (t) => esc(P(t)).replaceAll(esc(name), `<b>${esc(name)}</b>`);

/* ---------- 1 et 2 : images pour l'impression et pour le site ---------- */
const files = [...book.pages.map((_, i) => `p${String(i + 1).padStart(2, "0")}`), "titre", "portrait", "certificat"];
for (const f of files) {
  const src = path.join(GPT, f + ".png");
  if (!fs.existsSync(src)) throw new Error("Image manquante : " + src);
  const print = path.join(PRINT, f + ".png");
  if (!fs.existsSync(print)) {
    // agrandi x2 (≈ 300 dpi sur 25 cm) puis noir et blanc pur : traits nets, fond bien blanc, économe en encre
    await sharp(src).flatten({ background: "#ffffff" }).grayscale().resize({ width: 3072, kernel: "lanczos3" }).threshold(170).png({ palette: true, colours: 2, compressionLevel: 9 }).toFile(print);
  }
  const web = path.join(WEB, f + ".webp");
  if (!fs.existsSync(web)) {
    await sharp(src).flatten({ background: "#ffffff" }).grayscale().resize({ width: 1200 }).webp({ quality: 82 }).toFile(web);
  }
}

/* ---------- 3 : mise en page ---------- */
const T = {
  fr: {
    subtitle: "Une histoire à colorier pour {name}",
    owner: "Ce livre appartient à",
    dedication: "Pour {name}, [notre petit astronaute|notre petite astronaute]. Rêve grand, vole loin, et reviens toujours nous raconter.",
    portrait: "Dessine ton visage d'astronaute !",
    banner: "Diplôme d'astronaute",
    bravo: "Bravo {name} !",
    certText: "Tu es [allé|allée] jusqu'à la Lune, tu t'es fait un ami et tu as colorié tout ton livre.",
    signed: "Signé : la Lune et Zouzou",
    date: "Date : ____________",
  },
  ar: {
    subtitle: "قصة للتلوين من أجل {name}",
    owner: "هذا الكتاب ملك",
    dedication: "إلى {name}، [بطلنا الصغير|بطلتنا الصغيرة]. [احلمْ|احلمي] كثيرًا، [وطِرْ|وطيري] بعيدًا، [وعُدْ|وعودي] دائمًا لتحكي لنا.",
    portrait: "[ارسمْ|ارسمي] وجهك داخل الخوذة!",
    banner: "شهادة [رائد|رائدة] فضاء",
    bravo: "برافو يا {name}!",
    certText: "[وصلتَ|وصلتِ] إلى القمر، [وصادقتَ|وصادقتِ] صديقًا جديدًا، [ولوّنتَ|ولوّنتِ] كتابك كلّه.",
    signed: "الإمضاء: القمر وزوزو",
    date: "التاريخ: ____________",
  },
}[lang];
// textes propres au livre (mêmes que sur le site)
Object.assign(T, {
  dedication: book.dedication[lang],
  portrait: book.portrait[lang],
  banner: book.certificate.banner[lang],
  bravo: book.certificate.bravo[lang],
  certText: book.certificate.text[lang],
  signed: book.certificate.signed[lang],
});
// où écrire sur le dessin du diplôme (chaque cadre est différent)
const CL = book.certLayout ?? { banner: 6.8, text: 31, left: 18, right: 18, bannerInset: 30 };
const ar = lang === "ar";
const dedication = dedicationArg ? esc(dedicationArg) : esc(P(T.dedication));
const img = (f) => pathToFileURL(path.join(PRINT, f + ".png")).href;
let n = 0;
const foot = () => `<div class="foot"><span>Layeli Dreams</span><span>${++n}</span></div>`;

// petites étoiles à colorier autour de la page de dédicace
const star = (x, y, r) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return `<polygon points="${pts}" fill="none" stroke="#111" stroke-width="1.1" stroke-linejoin="round"/>`;
};
const stars = [[22, 24, 9], [58, 14, 5], [270, 22, 8], [240, 12, 4], [18, 182, 7], [44, 196, 4], [278, 188, 9], [250, 198, 5], [150, 10, 4], [150, 200, 5]].map((s) => star(...s)).join("");

const pages = [];
pages.push(`<section class="page title">
  <h1>${esc(book.title[lang])}</h1>
  <p class="sub">${withName(T.subtitle)}</p>
  <img class="vignette" src="${img("titre")}" alt="">
  ${foot()}</section>`);
pages.push(`<section class="page owner">
  <svg class="stars" viewBox="0 0 297 210" preserveAspectRatio="none">${stars}</svg>
  <p class="label">${esc(T.owner)}</p>
  <p class="name">${esc(name)}</p>
  <p class="dedi">${dedication}</p>
  ${foot()}</section>`);
book.pages.forEach((pg, i) => {
  pages.push(`<section class="page story">
  <img class="art" src="${img(`p${String(i + 1).padStart(2, "0")}`)}" alt="">
  <p class="line">${withName(ar ? pg.ar : pg.fr)}</p>
  ${foot()}</section>`);
});
pages.push(`<section class="page portrait">
  <p class="head">${withName(T.portrait)}</p>
  <img class="art short" src="${img("portrait")}" alt="">
  ${foot()}</section>`);
pages.push(`<section class="page cert">
  <div class="cert-box">
    <img src="${img("certificat")}" alt="">
    <p class="banner" style="top:${CL.banner}%;left:${CL.bannerInset ?? 30}%;right:${CL.bannerInset ?? 30}%">${esc(P(T.banner))}</p>
    <div class="cert-text" style="top:${CL.text}%;left:${CL.left}%;right:${CL.right}%">
      <p class="bravo">${withName(T.bravo)}</p>
      <p>${esc(P(T.certText))}</p>
      <p class="signed">${esc(T.signed)}</p>
      <p class="date">${esc(T.date)}</p>
    </div>
  </div>
  ${foot()}</section>`);

const html = `<!doctype html><html lang="${lang}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=Fraunces:opsz,wght@9..144,600&family=Nunito:wght@700;800;900&display=block">
<style>
@page { size: 297mm 210mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #fff; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: ${ar ? "Cairo" : "Nunito"}, sans-serif; }
.page { width: 297mm; height: 210mm; position: relative; overflow: hidden; break-after: page; display: flex; flex-direction: column; align-items: center; background: #fff; }
p, h1 { text-wrap: balance; }
.page:last-child { break-after: auto; }
.foot { position: absolute; left: 12mm; right: 12mm; bottom: 6.5mm; display: flex; justify-content: space-between; font: 700 7.5pt/1 ${ar ? "Cairo" : "Nunito"}, sans-serif; color: #8c8aa3; letter-spacing: .06em; }
.foot span:first-child { font-family: Fraunces, serif; letter-spacing: .02em; }
/* pages d'histoire : grand dessin + une phrase */
.art { display: block; margin-top: 9mm; width: 250mm; height: 166.7mm; object-fit: contain; }
.line { margin-top: 4mm; max-width: 240mm; text-align: center; font-size: ${ar ? "18pt" : "17pt"}; font-weight: 800; line-height: 1.3; }
.line b, .sub b, .bravo b, .head b { font-weight: 900; }
/* titre */
.title { justify-content: center; }
.title h1 { font: 600 40pt/1.05 ${ar ? "Cairo" : "Fraunces"}, serif; ${ar ? "font-weight: 800;" : ""} text-align: center; letter-spacing: -.01em; }
.title .sub { margin-top: 5mm; font-size: 17pt; font-weight: 700; color: #333; }
.title .vignette { margin-top: 6mm; width: 190mm; height: 95mm; object-fit: cover; object-position: center; }
/* dédicace */
.owner { justify-content: center; }
.owner .stars { position: absolute; inset: 0; width: 100%; height: 100%; }
.owner .label { font-size: 15pt; font-weight: 700; color: #555; letter-spacing: .04em; }
.owner .name { margin-top: 2mm; font: 600 50pt/1.1 ${ar ? "Cairo" : "Fraunces"}, serif; ${ar ? "font-weight: 800;" : ""} border-bottom: 1.2pt dashed #111; padding: 0 12mm 3mm; }
.owner .dedi { margin-top: 10mm; max-width: 170mm; text-align: center; font-size: 15pt; font-weight: 700; line-height: 1.45; ${ar ? "" : "font-style: italic;"} }
/* portrait */
.portrait .head { margin-top: 10mm; font: 600 22pt/1.2 ${ar ? "Cairo" : "Fraunces"}, serif; ${ar ? "font-weight: 800;" : ""} }
.portrait .art.short { margin-top: 3mm; height: 160mm; width: 240mm; }
/* diplôme */
.cert-box { position: relative; margin-top: 9mm; width: 262mm; height: 174.7mm; }
.cert-box img { width: 100%; height: 100%; display: block; }
.cert-box .banner { position: absolute; left: 30%; right: 30%; top: 6.8%; text-align: center; font: 800 15pt/1 ${ar ? "Cairo" : "Nunito"}, sans-serif; letter-spacing: ${ar ? "0" : ".08em"}; text-transform: ${ar ? "none" : "uppercase"}; }
.cert-box .cert-text { position: absolute; left: 18%; right: 18%; top: 31%; text-align: center; display: flex; flex-direction: column; gap: 3.2mm; font-size: 14.5pt; font-weight: 700; line-height: 1.4; }
.cert-box .bravo { font: 600 30pt/1.1 ${ar ? "Cairo" : "Fraunces"}, serif; ${ar ? "font-weight: 800;" : ""} }
.cert-box .signed { font-size: 11.5pt; color: #444; margin-top: 2mm; }
.cert-box .date { font-size: 11.5pt; color: #444; }
</style></head><body>
${pages.join("\n")}
</body></html>`;

const base = `${book.title.fr.replace(/[^\p{L}\p{N}]+/gu, "-")}_${name.replace(/[^\p{L}\p{N}]+/gu, "-")}_${lang.toUpperCase()}`;
const htmlFile = path.join(OUT, base + ".html");
const pdfFile = path.join(OUT, base + ".pdf");
fs.writeFileSync(htmlFile, html);
execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=20000", `--print-to-pdf=${pdfFile}`, pathToFileURL(htmlFile).href], { stdio: "ignore" });
console.log(`${pages.length} pages → ${path.relative(ROOT, pdfFile)} (${Math.round(fs.statSync(pdfFile).size / 1024)} Ko)`);
