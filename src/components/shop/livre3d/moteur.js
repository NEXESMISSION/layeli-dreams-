/*
 * Le livre 3D de Layeli Dreams : un vrai livre agrafé, qu'on feuillette à la main. Aucune bibliothèque.
 * Deux maisons, un seul moteur : le site (Livre3D.tsx) et la page à ouvrir sur l'ordinateur (livre-3d/, sa copie est refaite par design/books-v2/pages-3d.py).
 *
 *   const livre = new Livre3D(canvas, { changement(etat) {}, son: true });
 *   livre.montrer({ lang: "ar", pages: [{ c: 1, d: "<webp en base64>" } ou { c: 1, lire: () => Promise<Blob> }, …] });   // 24 pages, la couverture en premier
 *   livre.suivante(); livre.precedente(); livre.aller(6); livre.recentrer(); livre.detruire();
 *
 * Grand écran : le livre ouvert, deux pages. Téléphone debout (`un`) : une page à la fois, en grand ; le doigt glisse vers la page d'à côté ou tourne la feuille, l'œil la suit.
 *
 * Repère du livre, en millimètres : le pli est l'axe y, x part vers le bord des pages, z monte de la table vers l'œil.
 * Tout est calculé pour un livre français (la page suivante est à droite) ; pour un livre en arabe, x est retourné (sx = -1).
 * Une feuille = une courbe (l'angle du papier du pli jusqu'au bord), calculée pour le bas et pour le haut de la page : le papier peut se tordre.
 */
const W = 200, H = 200, N = 56, NY = 8; // la page ; en combien de morceaux elle se courbe
const FOV = (27 * Math.PI) / 180, LUM = norm([-0.42, 0.5, 1]);
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mel = (a, b, t) => a + (b - a) * t, lisse = (t) => ((t = borne(t)), t * t * (3 - 2 * t));
function norm(v) { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fois = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + l] * b[c * 4 + k]; o[c * 4 + l] = s; } return o; };
const regarde = (oeil, vers, haut) => { const f = norm(vers.map((v, i) => v - oeil[i])), r = norm(croix(f, haut)), u = croix(r, f); return { m: new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -pt(r, oeil), -pt(u, oeil), pt(f, oeil), 1]), f, r, u }; };
const perspective = (fov, a, n, z) => { const f = 1 / Math.tan(fov / 2); return new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, (2 * z * n) / (n - z), 0]); };

const COMMUN = `#version 300 es
precision highp float; precision highp int;
vec3 ecran(vec3 c){ c = clamp(c, 0., 1.); return mix(1.055 * pow(c, vec3(1. / 2.4)) - .055, 12.92 * c, lessThanEqual(c, vec3(.0031308))); }
vec3 clair(vec3 c){ return mix(pow((c + .055) / 1.055, vec3(2.4)), c / 12.92, lessThanEqual(c, vec3(.04045))); }
uniform mat4 uVue; uniform vec3 uBas[${N + 1}], uHaut[${N + 1}]; uniform float uEp, uSx, uX;
`;
// la feuille : k = 0 le recto, 1 le verso, 2 la tranche
const VS = `${COMMUN}
layout(location=0) in vec4 a; // colonne, hauteur (0 en bas), sorte, côté de l'épaisseur
layout(location=1) in vec2 b; // normale de la tranche : le long de la page, vers le haut
out vec3 vP, vN; out vec2 vS; out float vE; flat out int vK;
void main(){
int i = int(a.x + .5); vec3 p = uBas[i], q = uHaut[i], m = mix(p, q, a.y);
vec3 ds = vec3(cos(m.z), 0., sin(m.z)), dy = normalize(vec3((q.x - p.x) / ${H}., 1., (q.y - p.y) / ${H}.)), n = normalize(cross(ds, dy));
vec3 P = vec3(m.x, (a.y - .5) * ${H}., m.y) + n * a.w * uEp * .5;
vec3 M = a.z < .5 ? n : a.z < 1.5 ? -n : normalize(ds * b.x + dy * b.y);
P.x = P.x * uSx + uX; M.x *= uSx;
vP = P; vN = M; vS = vec2(float(i) / ${N}., a.y); vE = a.w; vK = int(a.z + .5);
gl_Position = uVue * vec4(P, 1.);
}`;
// l'ombre : les pages en l'air, vues par la lumière (rouge : couvert ou non ; vert : à quelle hauteur), et ses versions de plus en plus douces
const OMBRE = `
uniform sampler2D uVol; uniform vec2 uPente; uniform float uVole;
vec2 doux(vec2 u, float n){ // une lecture sans carrés (B-spline en 4 lectures)
float t = exp2(10. - n); vec2 p = u * t - .5, i = floor(p), f = p - i, g = 1. - f, a = g * g * g / 6., b = 2. / 3. - f * f * (1. - .5 * f), c = 2. / 3. - g * g * (1. - .5 * g), d = f * f * f / 6.;
vec2 s0 = a + b, s1 = c + d, o0 = (i - .5 + b / s0) / t, o1 = (i + 1.5 + d / s1) / t;
return s0.y * (s0.x * textureLod(uVol, o0, n).rg + s1.x * textureLod(uVol, vec2(o1.x, o0.y), n).rg) + s1.y * (s0.x * textureLod(uVol, vec2(o0.x, o1.y), n).rg + s1.x * textureLod(uVol, o1, n).rg);
}
/* nette près du papier, large quand la page est haute */
float ombre(vec3 P){
if (uVole < .5) return 1.; vec2 q = (P.xy - P.z * uPente) / 640. + .5, g = doux(q, 5.); if (g.r < .003) return 1.;
float n = clamp(log2(1.25 * (.9 + .17 * max(100. * g.g / g.r - P.z, 0.))), 0., 6.), e = floor(n);
return 1. - mix(doux(q, e).r, doux(q, e + 1.).r, n - e);
}`;
// les pages en l'air, à plat dans la direction de la lumière
const VO = `${COMMUN}
layout(location=0) in vec4 a; uniform vec2 uPente; out float vZ;
void main(){ int i = int(a.x + .5); vec3 m = mix(uBas[i], uHaut[i], a.y); vZ = m.y; gl_Position = vec4((vec2(m.x * uSx + uX, (a.y - .5) * ${H}.) - m.y * uPente) / 320., 0., 1.); }`;
const FO = `#version 300 es
precision highp float; in float vZ; uniform float uPoids; out vec4 o; void main(){ o = vec4(uPoids, uPoids * vZ / 100., 0., 1.); }`;
const FS = `${COMMUN}
in vec3 vP, vN; in vec2 vS; in float vE; flat in int vK; out vec4 o;
uniform sampler2D uA, uB; uniform vec2 uGris; uniform vec3 uOeil, uL; uniform float uLtr, uPli, uCouv, uLeve; uniform int uBande; ${OMBRE}
vec3 page(sampler2D t, vec2 u, float gris){ vec4 c = texture(t, u, -.65); return gris > .5 ? clair(c.rrr) : c.rgb; }
void main(){
vec3 N = normalize(vN), V = normalize(uOeil - vP), papier = vec3(.955, .95, .935), alb = papier;
float recto = vK == 0 ? 1. : 0., f = vS.x, u = (recto > .5) == (uLtr > .5) ? f : 1. - f, brillant = 0.;
if (uBande == 1) { // le dos arrondi : l'image de la couverture tourne autour
  if (vK == 0 && uCouv > .5) { float e = uLtr > .5 ? .003 : .997; alb = f > .5 ? page(uA, vec2(e, 1. - vS.y), uGris.x) : page(uB, vec2(1. - e, 1. - vS.y), uGris.y); brillant = 1.; }
} else if (vK < 2) {
  vec3 t = vK == 0 ? page(uA, vec2(u, 1. - vS.y), uGris.x) : page(uB, vec2(u, 1. - vS.y), uGris.y);
  brillant = uCouv * (vK == (uCouv > 1.5 ? 1 : 0) ? 1. : 0.); alb = t * mix(papier, vec3(1.), brillant);
} else alb = papier * mix(1.26, .84, smoothstep(.35, 1., abs(vE)));
float nl = dot(N, uL), sh = nl > 0. ? ombre(vP) : 0.;
vec3 ciel = mix(vec3(.74, .71, .82), vec3(1., .995, 1.015), N.z * .5 + .5);
float ao = uBande == 1 || vK == 2 ? 1. : 1. - uPli * (.40 * exp(-f * 26.) + .07 * exp(-f * 7.));
vec3 c = alb * ao * (ciel * .60 + vec3(1.02, .985, .93) * .39 * max(nl, 0.) * sh + .10 * max(dot(N, V), 0.));
// le papier laisse passer un peu de lumière quand la page est en l'air
if (uBande == 0 && vK < 2 && uCouv < .5) c += alb * vec3(1., .96, .89) * .26 * max(-nl, 0.) * uLeve;
if (brillant > 0.) { vec3 h = normalize(uL + V); float fr = pow(1. - max(dot(N, V), 0.), 4.); c += brillant * (.022 * pow(max(dot(N, h), 0.), 190.) * sh * step(0., nl) + .03 * fr); }
o = vec4(ecran(c), 1.);
}`;
// la table : une lumière douce au milieu, l'ombre du livre, et rien d'autre
const VT = `${COMMUN}
layout(location=0) in vec2 a; out vec3 vP; void main(){ vP = vec3(a * 2600., -.05); gl_Position = uVue * vec4(vP, 1.); }`;
const FT = `${COMMUN}
in vec3 vP; out vec4 o; uniform vec3 uL, uFond, uTable; uniform vec2 uPose; ${OMBRE}
float boite(float a, float b, float x, float s){ return .5 * (tanh((x - a) / s) - tanh((x - b) / s)); }
void main(){
float d = length(vP.xy * vec2(.8, 1.)), x = (vP.x - 2.5 - uX) * uSx, y = vP.y + 3.;
vec3 c = mix(uTable, uFond, smoothstep(120., 900., d));
float contact = 0.; for (int i = 0; i < 2; i++) { float s = i == 0 ? 5. : 26., k = i == 0 ? .34 : .20; contact += k * boite(-${H / 2}., ${H / 2}., y, s) * (uPose.x * boite(0., ${W}., x, s) + uPose.y * boite(-${W}., 0., x, s)); }
float s = ombre(vP);
c *= (1. - contact) * mix(vec3(.62, .59, .72), vec3(1.), s);
o = vec4(ecran(c), 1.);
}`;
// l'agrafe : un petit fil de métal
const VA = `${COMMUN}
layout(location=0) in vec3 a; layout(location=1) in vec3 n; uniform vec3 uOu, uDir; out vec3 vN, vP;
void main(){ vec3 z = uDir, x = normalize(cross(vec3(0., 1., 0.), z)); vec3 P = uOu + x * a.x + vec3(0., 1., 0.) * a.y + z * a.z, M = x * n.x + vec3(0., 1., 0.) * n.y + z * n.z; P.x = P.x * uSx + uX; M.x *= uSx; vP = P; vN = M; gl_Position = uVue * vec4(P, 1.); }`;
const FA = `#version 300 es
precision highp float; in vec3 vN, vP; out vec4 o; uniform vec3 uOeil, uL;
void main(){ vec3 N = normalize(vN), V = normalize(uOeil - vP), h = normalize(uL + V); float s = pow(max(dot(N, h), 0.), 22.), b = .30 + .34 * max(dot(N, uL), 0.) + .16 * N.z; o = vec4(pow(vec3(b * .98, b, b * 1.05) + s * .7, vec3(1. / 2.2)), 1.); }`;

// téléphone debout : la feuille avance avec le doigt (d, en mm), pendant que l'œil passe d'une page à l'autre
const suitDoigt = (d) => { let a = 0, b = 1; for (let k = 0; k < 14; k++) { const p = (a + b) / 2; if (80 - (180 * Math.cos(Math.PI * p) - 100 * (1 - 2 * lisse(p))) < d) a = p; else b = p; } return (a + b) / 2; };
/** une image, avec ce que ce navigateur sait faire */
async function image(blob) {
  for (const o of [{ colorSpaceConversion: "none", premultiplyAlpha: "none" }, undefined]) try { return await createImageBitmap(blob, o); } catch {}
  const im = new Image(), u = URL.createObjectURL(blob); try { im.src = u; await im.decode(); return im; } finally { URL.revokeObjectURL(u); }
}
const octets = (s) => { const b = atob(s), o = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) o[k] = b.charCodeAt(k); return new Blob([o], { type: "image/webp" }); };

export class Livre3D {
  /**
   * retour : la vue se remet droite quand la main lâche ; avance : combien de pages charger de chaque côté ;
   * exigeant : refuse un appareil sans carte graphique (l'image serait saccadée)
   */
  constructor(toile, { changement, son = true, retour = false, avance = 99, exigeant = false } = {}) {
    this.toile = toile; this.dire = changement ?? (() => {}); this.son = son; this.retour = retour; this.avance = avance;
    const gl = (this.gl = toile.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: exigeant }));
    if (!gl) throw new Error("webgl2");
    this.fond = [0.655, 0.615, 0.845]; this.table = [0.905, 0.885, 0.985];
    this.cam = { lacet: -0.5, hauteur: 0.55, zoom: 1.25, x: 0, y: 0, cote: 1 }; this.but = { ...this.vueNormale(), cote: 1 };
    this.feuilles = []; this.textures = []; this.x = 0; this.ecart = 0; let un = this.un;
    this.programmes(); this.formes(); this.gestes();
    // le téléphone tourne : une page debout, deux pages couché
    this.taille = new ResizeObserver(() => { if (un !== this.un) { un = this.un; this.recentrer(); this.lie = null; this.cam.cote = this.but.cote; if (this.combien) this.prevenir(); } this.reveiller(); }); this.taille.observe(toile);
    toile.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.perdu = true; });
    toile.addEventListener("webglcontextrestored", () => { this.perdu = false; this.programmes(); this.formes(); if (this.data) this.montrer(this.data, true); });
  }
  /** téléphone debout : une seule page à l'écran */
  get un() { const { clientWidth: w, clientHeight: h } = this.toile; return w < 640 && w < h; }
  vueNormale() { return { lacet: 0, hauteur: this.toile.clientWidth < this.toile.clientHeight ? 1.22 : 1.02, zoom: 1, x: 0, y: 0 }; }

  /* ———————————————————————————————— ce qu'on demande au livre */
  montrer(data, garder) {
    this.data = data; this.ltr = data.lang !== "ar"; this.sx = this.ltr ? 1 : -1; const n = data.pages.length / 2, avant = garder ? this.feuilles.map((f) => f.vers) : [];
    this.feuilles = Array.from({ length: n }, (_, i) => ({ i, p: avant[i] ?? 0, v: 0, vers: avant[i] ?? 0, tw: 0, ep: i === 0 || i === n - 1 ? 0.52 : 0.33, souple: i === 0 || i === n - 1 ? 0.42 : 1 }));
    let bas = 0; for (const f of this.feuilles) { f.hG = bas + f.ep / 2; bas += f.ep; } let haut = 0; for (const f of [...this.feuilles].reverse()) { f.hD = haut + f.ep / 2; haut += f.ep; } this.epaisseur = bas;
    const gl = this.gl; for (const t of this.textures) if (t?.t) gl.deleteTexture(t.t); this.textures = data.pages.map(() => null);
    this.main = null; this.file = []; if (!garder) { this.but = { ...this.vueNormale(), cote: 1 }; this.cam.cote = 1; this.lie = null; } this.charger(); this.prevenir(); this.reveiller();
    // la promesse : les pages qu'on va voir sont prêtes
    if (this.panne) return Promise.reject(this.panne); const voir = this.pagesVues().map((k) => k - 1); if (!this.tournees && this.avance >= data.pages.length) voir.push(data.pages.length - 1); return new Promise((ok, non) => { this.arret = non; this.arrivee = () => { if (voir.every((k) => this.textures[k]?.t)) { this.arrivee = this.arret = null; ok(); } }; });
  }
  get tournees() { return this.feuilles.reduce((s, f) => s + f.vers, 0); }
  get combien() { return this.feuilles.length; }
  suivante() { return this.pas(1); }
  precedente() { return this.pas(-1); }
  /** une page plus loin (1) ou en arrière (-1) : une feuille se tourne ou, téléphone debout, l'œil passe d'abord à la page d'à côté */
  pas(s) {
    const n = this.tournees; if (s > 0 ? n === this.combien : n === 0) return false; if (this.but.zoom !== 1) this.recentrer();
    if (!this.un || this.but.cote === s) return this.aller(n + s);
    this.but.cote = s; this.lie = null; this.prevenir(); this.reveiller(); return true;
  }
  /** l'œil suit cette feuille pendant qu'elle tourne */
  lier(f) { this.lie = f; this.ecart = this.cam.cote - (1 - 2 * lisse(f.p)); }
  /** ouvrir le livre après la feuille n (0 : fermé, devant ; combien : fermé, dos) */
  aller(n) {
    n = borne(Math.round(n), 0, this.combien); const t = this.tournees; if (n === t) return false;
    const ordre = n > t ? this.feuilles.slice(t, n) : this.feuilles.slice(n, t).reverse(); const pas = ordre.length > 1 ? Math.min(0.09, 0.7 / ordre.length) : 0;
    ordre.forEach((f, k) => { f.vers = n > t ? 1 : 0; f.attend = k * pas; f.tw = 0; f.twv = (n > t ? 1 : -1) * 0.075; });
    this.but.cote = n > t || !this.un ? (n ? -1 : 1) : 1; if (this.un && ordre.length === 1) this.lier(ordre[0]); else this.lie = null;
    if (this.main) this.main = null; this.bruit(ordre.length); this.charger(); this.prevenir(); this.reveiller(); return true;
  }
  /** la couverture se soulève un peu : « ouvrez-moi » */
  inviter() { const f = this.feuilles[0]; if (f && !this.tournees && !this.main) { f.v += 0.95; this.reveiller(); } }
  recentrer() { Object.assign(this.but, this.vueNormale()); this.reveiller(); }
  /** La couverture est déjà à l'écran, à plat, dans ce cadre : le livre se met exactement dessous, vu de dessus, attend que l'image s'efface, puis se penche. */
  poserSur(cadre, attendre = 200) {
    const c = this.cam, r = this.toile.getBoundingClientRect(), m = this.marges ?? { haut: 0, bas: 0 }, k = cadre.width / W; Object.assign(c, { lacet: 0, hauteur: Math.PI / 2, zoom: 1, x: 0, y: 0 }); this.repos(); const v = this.camera();
    c.zoom = (k * 2 * v.t * v.D) / r.height; c.x = (r.x + r.width / 2 - cadre.x - cadre.width / 2) / k; c.y = (cadre.y + cadre.height / 2 - r.y - (m.haut + r.height - m.bas) / 2) / k; this.tient = performance.now() + attendre; this.reveiller();
  }
  prevenir() { const t = this.tournees, p = this.pagesVues(); this.dire({ tournees: t, combien: this.combien, pages: p, zoom: this.but.zoom, debut: t === 0, fin: t === this.combien, part: this.un ? (p[0] - 1) / (2 * this.combien - 1) : t / this.combien }); }
  pagesVues() { const t = this.tournees, n = 2 * this.combien; return t === 0 ? [1] : t === this.combien ? [n] : this.un ? [2 * t + (this.but.cote > 0 ? 1 : 0)] : [2 * t, 2 * t + 1]; }
  /** la fenêtre se ferme : rien ne reste dans la carte graphique */
  detruire() { this.fini = this.perdu = true; cancelAnimationFrame(this.tour); this.taille.disconnect(); this.data = null; this.file = []; for (const q of this.pretes ?? []) q.im.close?.(); this.pretes = []; this.audio?.close(); this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }

  /* ———————————————————————————————— la forme du papier */
  repos() {
    // le livre ouvert : près du pli les pages montent, puis se couchent ; fermé, tout est à plat
    const T = this.feuilles.reduce((s, f) => s + borne(f.p), 0), n = this.combien, l1 = 8.5, l2 = 85, k = 1.44;
    const bosse = (ouvert, reste) => 5.6 * lisse(ouvert) * (0.42 + 0.58 * Math.min(1, reste / (n * 0.5)));
    const bD = bosse(T, n - T), bG = bosse(n - T, T), D = (this._D ??= new Float32Array(N + 1)), G = (this._G ??= new Float32Array(N + 1));
    for (let j = 0; j <= N; j++) { const s = (j / N) * W, q = k * (Math.exp(-s / l1) / l1 - Math.exp(-s / l2) / l2); D[j] = Math.atan(bD * q); G[j] = Math.atan(bG * q); }
    this.T = T;
  }
  courbe(f, p, o) {
    const D = this._D, G = this._G, a = Math.sin(Math.PI * borne(p)), L = mel(0.44, -0.12, lisse((p - 0.34) / 0.56)) * f.souple * a, onde = 0.05 * a * f.souple;
    const w = (j) => { const u = j / N; return borne(p + L * (Math.pow(u, 1.3) - 0.42) + (onde * Math.sin(6.283 * (u * 1.05 - p * 1.4))) / Math.PI * u); };
    const ang = (j) => { const q = w(j); return (1 - q) * D[j] + q * (Math.PI - G[j]); };
    let x = 0, r = lisse(w(0)), z = (1 - r) * f.hD + r * f.hG, t = ang(0); const ds = W / N; o[0] = 0; o[1] = z; o[2] = t;
    for (let j = 1; j <= N; j++) { const s = ang(j), m = (t + s) / 2; x += Math.cos(m) * ds; z += Math.sin(m) * ds; o[3 * j] = x; o[3 * j + 1] = z; o[3 * j + 2] = s; t = s; }
    return o;
  }
  poser(f) { const p = borne(f.p, -0.02, 1.02), t = f.tw * Math.sin(Math.PI * borne(p)); f.bas = this.courbe(f, p + t, (f.bas ??= new Float32Array(3 * (N + 1)))); f.haut = this.courbe(f, p - t, (f.haut ??= new Float32Array(3 * (N + 1)))); }
  /** un point de la page (u : du pli au bord, v : du bas au haut) quand elle est tournée de p */
  point(f, p, u, v) { const c = (this._c ??= new Float32Array(3 * (N + 1))); this.courbe(f, p, c); const j = Math.round(u * N); return [c[3 * j] * this.sx + this.x, (v - 0.5) * H, c[3 * j + 1]]; }
  /** le dos de la feuille double (a : sa première moitié, b : la seconde) : un petit arc du bas de l'une au bas de l'autre */
  dos(a, b, o, serre = 1) {
    const tb = (b.bas[2] + b.haut[2]) / 2, ta = (a.bas[2] + a.haut[2]) / 2, r = 0.6, xb = r * Math.cos(tb), xa = r * Math.cos(ta), zb = (b.bas[1] + b.haut[1]) / 2 + r * Math.sin(tb), za = (a.bas[1] + a.haut[1]) / 2 + r * Math.sin(ta), m = (2 * Math.hypot(xa - xb, za - zb) + 2 * r) * serre;
    const d0 = [-Math.cos(tb) * m, -Math.sin(tb) * m], d1 = [Math.cos(ta) * m, Math.sin(ta) * m];
    for (let j = 0; j <= N; j++) {
      const t = j / N, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
      const g0 = 6 * t2 - 6 * t, g1 = 3 * t2 - 4 * t + 1, g3 = 3 * t2 - 2 * t, dx = g0 * xb + g1 * d0[0] - g0 * xa + g3 * d1[0], dz = g0 * zb + g1 * d0[1] - g0 * za + g3 * d1[1];
      o[3 * j] = h0 * xb + h1 * d0[0] + h2 * xa + h3 * d1[0]; o[3 * j + 1] = h0 * zb + h1 * d0[1] + h2 * za + h3 * d1[1]; o[3 * j + 2] = Math.atan2(dz, dx);
    }
    return o;
  }

  /* ———————————————————————————————— le temps qui passe */
  reveiller() { if (this.fini) return; this.actif = performance.now() + 250; if (!this.tour) { this.avant = performance.now(); this.tour = requestAnimationFrame((t) => this.image(t)); } }
  image(t) {
    try { if (!this.perdu && !this.programmesPrets()) { this.tour = requestAnimationFrame((q) => this.image(q)); return; } } catch (e) { this.panne = e; this.fini = true; this.arret?.(e); return; }
    const dt = Math.min(0.034, Math.max(0.001, (t - this.avant) / 1000)); this.avant = t; let bouge = !!this.main;
    for (const f of this.feuilles) {
      if (this.main?.f === f) { const m = this.main; f.v = (m.p - f.p) / Math.max(dt, 0.008) * (1 - Math.exp(-dt * 30)); f.p += (m.p - f.p) * (1 - Math.exp(-dt * 30)); f.tw += (m.tw - f.tw) * (1 - Math.exp(-dt * 12)); continue; }
      if (f.attend > 0) { f.attend -= dt; bouge = true; continue; }
      const e = f.vers - f.p; if (Math.abs(e) < 0.0004 && Math.abs(f.v) < 0.004) { f.p = f.vers; f.v = 0; f.tw = 0; f.twv = 0; continue; }
      // un ressort sans rebond : la page part doucement et se pose sur l'air
      const w = 6.6 / Math.sqrt(1 + (1 - f.souple) * 0.5); for (let k = 0; k < 4; k++) { const h = dt / 4; f.v += (w * w * (f.vers - f.p) - 2 * w * f.v) * h; f.p += f.v * h; }
      if (f.p < 0) { f.p = 0; f.v = Math.max(0, f.v); } if (f.p > 1) { f.p = 1; f.v = Math.min(0, f.v); }
      f.tw += ((f.twv ?? 0) - f.tw) * (1 - Math.exp(-dt * 7)); bouge = true;
    }
    // deux pages en l'air ne se traversent jamais
    for (let i = 1; i < this.combien; i++) { const a = this.feuilles[i - 1], b = this.feuilles[i], g = 0.055 * Math.min(1, 6 * Math.min(b.p, 1 - a.p)); if (b.p > 0 && a.p < 1 && b.p > a.p - g) { if (this.main?.f === a) b.p = Math.max(0, a.p - g); else a.p = Math.min(1, b.p + g); } }
    const c = this.cam, b = this.but; if (t < (this.tient ?? 0)) bouge = true; else for (const k of ["lacet", "hauteur", "zoom", "x", "y"]) { const d = b[k] - c[k]; if (Math.abs(d) > 0.0004) { c[k] += d * (1 - Math.exp(-dt * (k === "zoom" ? 7 : 6))); bouge = true; } else c[k] = b[k]; }
    if (this.lie) { // l'œil passe d'une page à l'autre avec la feuille
      const f = this.lie, posee = f.p === f.vers && this.main?.f !== f && Math.abs(this.ecart) < 0.002; this.ecart *= Math.exp(-dt * 9); c.cote = posee ? b.cote : 1 - 2 * lisse(f.p) + this.ecart; if (posee) this.lie = null; bouge = true;
    } else { const d = b.cote - c.cote; if (Math.abs(d) > 0.0006) { c.cote += d * (1 - Math.exp(-dt * 8.5)); bouge = true; } else c.cote = b.cote; }
    if (this.pretes?.length) { const t0 = 2 * this.tournees, k = this.pretes.findIndex((q) => !bouge || Math.abs(q.i - t0 + 0.5) < 3.6 || (!t0 && q.i > 21)); if (k >= 0) { const [q] = this.pretes.splice(k, 1); if (q.data === this.data && !this.perdu) q.x.t = this.texture(q.im, q.x.gris); q.im.close?.(); this.arrivee?.(); } if (this.pretes.length) this.actif = t + 250; }
    this.bouge = bouge; if (bouge && t - (this.t0 ?? 0) < 200) { this.lent = mel(this.lent ?? 16, t - this.t0, 0.12); if (this.lent > 25) { this.finesse = Math.max(0.5, (this.finesse ?? 1) * 0.82); this.lent = 16; } } this.t0 = t;
    if (!this.perdu && this.combien) this.dessiner();
    if (bouge || t < this.actif) this.tour = requestAnimationFrame((t2) => this.image(t2)); else this.tour = 0;
  }

  /* ———————————————————————————————— l'œil */
  camera() {
    const { clientWidth: w, clientHeight: h } = this.toile, c = this.cam, a = w / Math.max(1, h), t = Math.tan(FOV / 2), n = this.combien, m = this.marges ?? { haut: 0, bas: 0, cote: 0 }, ky = Math.max(0.3, (h - m.haut - m.bas) / h), kx = Math.max(0.3, (w - 2 * m.cote) / w), s = (m.bas - m.haut) / h;
    // fermé, le livre est au milieu ; ouvert, c'est le pli
    const f = 1 - lisse(this.T), g = 1 - lisse(n - this.T); this.x = (-W / 2) * (f - g) * this.sx; const seul = Math.max(f, g);
    const un = this.un, page = un ? c.cote * (W / 2) * this.sx + this.x : 0; // la page qu'on lit
    const p = 0.5 * H * Math.cos(c.hauteur), large = mel(un ? W * 0.5 + 9 : W + 7, W * 0.5 + (un ? 17 : w < h ? 20 : 30), seul), marge = mel(5, h < 520 ? 5 : 15, seul), D = Math.max(large / (t * a * kx) + p, ((H / 2) * Math.sin(c.hauteur) + marge) / (t * ky) + p) / c.zoom;
    const dir = [Math.sin(c.lacet) * Math.cos(c.hauteur), -Math.cos(c.lacet) * Math.cos(c.hauteur), Math.sin(c.hauteur)], vers = [c.x + page, c.y, 4];
    const oeil = vers.map((v, i) => v + dir[i] * D), haut = [-Math.sin(c.lacet) * Math.sin(c.hauteur), Math.cos(c.lacet) * Math.sin(c.hauteur), Math.cos(c.hauteur)], v = regarde(oeil, vers, haut);
    const P = perspective(FOV, a, 60, 6000); P[9] = -s; this.vue = { ...v, oeil, t, a, s, m: fois(P, v.m), D }; return this.vue;
  }
  ecran(P) { const m = this.vue.m, w = m[3] * P[0] + m[7] * P[1] + m[11] * P[2] + m[15]; return [((m[0] * P[0] + m[4] * P[1] + m[8] * P[2] + m[12]) / w + 1) / 2 * this.toile.clientWidth, (1 - (m[1] * P[0] + m[5] * P[1] + m[9] * P[2] + m[13]) / w) / 2 * this.toile.clientHeight]; }
  /** où le doigt touche le livre : x compté du pli (positif : les pages à venir), y, à la hauteur z */
  viser(X, Y, z = 5) { const v = this.vue; if (!v) return null; const a = ((X / this.toile.clientWidth) * 2 - 1) * v.t * v.a, b = (1 - (Y / this.toile.clientHeight) * 2 - v.s) * v.t, d = [0, 1, 2].map((i) => v.f[i] + v.r[i] * a + v.u[i] * b); if (d[2] > -0.02) return null; const k = (z - v.oeil[2]) / d[2]; return { x: (v.oeil[0] + d[0] * k - this.x) * this.sx, y: v.oeil[1] + d[1] * k, wx: v.oeil[0] + d[0] * k }; }

  /* ———————————————————————————————— le dessin */
  dessiner() {
    const gl = this.gl, t = this.toile, dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.bouge ? this.finesse ?? 1 : 1), w = Math.round(t.clientWidth * dpr), h = Math.round(t.clientHeight * dpr); if (!w || !h) return; if (t.width !== w || t.height !== h) { t.width = w; t.height = h; }
    this.repos(); for (const f of this.feuilles) this.poser(f); const v = this.camera(), n = this.combien, moitie = n / 2;
    const dos = []; for (let k = 0; k < moitie; k++) dos.push({ k, a: this.feuilles[k], b: this.feuilles[n - 1 - k], o: this.dos(this.feuilles[k], this.feuilles[n - 1 - k], (this._dos ??= [])[k] ?? ((this._dos[k] = new Float32Array(3 * (N + 1)))), k ? 0.7 : 1) });
    // 1. les pages en l'air, vues par la lumière
    const enLair = this.feuilles.filter((f) => f.p > 0.002 && f.p < 0.998), pente = [LUM[0] / LUM[2], LUM[1] / LUM[2]]; let P;
    if (enLair.length) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, 1024, 1024); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
      P = this.pO; gl.useProgram(P.p); gl.uniform1f(P.u.uSx, this.sx); gl.uniform1f(P.u.uX, this.x); gl.uniform2fv(P.u.uPente, pente); gl.bindVertexArray(this.feuille.vao);
      for (const f of enLair) { gl.uniform1f(P.u.uPoids, lisse(Math.min(f.p, 1 - f.p) / 0.06)); gl.uniform3fv(P.u.uBas, f.bas); gl.uniform3fv(P.u.uHaut, f.haut); gl.drawElements(gl.TRIANGLES, this.feuille.n, gl.UNSIGNED_SHORT, 0); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.vol); gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.enable(gl.DEPTH_TEST);
    // 2. ce que voit l'œil
    gl.viewport(0, 0, w, h); const g = (c) => 1.055 * Math.pow(c, 1 / 2.4) - 0.055; gl.clearColor(...this.fond.map(g), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.vol);
    const commun = (P) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVue, false, v.m); gl.uniform1f(P.u.uSx, this.sx); gl.uniform1f(P.u.uX, this.x); gl.uniform3fv(P.u.uL, LUM); gl.uniform3fv(P.u.uOeil, v.oeil); gl.uniform1i(P.u.uVol, 2); gl.uniform2fv(P.u.uPente, pente); gl.uniform1f(P.u.uVole, enLair.length ? 1 : 0); };
    P = this.pF; commun(P); gl.uniform1f(P.u.uLtr, this.ltr ? 1 : 0); gl.uniform1i(P.u.uA, 0); gl.uniform1i(P.u.uB, 1); gl.bindVertexArray(this.feuille.vao);
    const ouvert = lisse(Math.min(this.T, n - this.T)); const lie = (k, i) => { const x = this.textures[i]; gl.activeTexture(k ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x?.t ?? this.blanc); return x?.t ? (x.gris ? 1 : 0) : 0; };
    gl.uniform1i(P.u.uBande, 0); gl.uniform1f(P.u.uPli, ouvert);
    // la plus haute d'abord : ce qui est caché dessous n'est jamais calculé
    const haut = (f) => f.bas[3 * (N >> 1) + 1] + f.haut[3 * (N >> 1) + 1];
    for (const f of [...this.feuilles].sort((a, b) => haut(b) - haut(a))) {
      gl.uniform1f(P.u.uVole, enLair.length && !enLair.includes(f) ? 1 : 0);
      gl.uniform2f(P.u.uGris, lie(0, 2 * f.i), lie(1, 2 * f.i + 1)); gl.uniform1f(P.u.uCouv, f.i === 0 ? 1 : f.i === n - 1 ? 2 : 0); gl.uniform1f(P.u.uLeve, Math.sin(Math.PI * borne(f.p)));
      gl.uniform3fv(P.u.uBas, f.bas); gl.uniform3fv(P.u.uHaut, f.haut); gl.uniform1f(P.u.uEp, f.ep);
      // posée : seule la face du dessus se voit ; prise dans le paquet : seulement sa tranche ; en l'air : tout
      const F = N * NY * 6, k = f.i, pose = enLair.includes(f) ? 0 : f.p < 0.5 ? 1 : -1, dessus = pose > 0 ? k === 0 || this.feuilles[k - 1].p > 0.002 : k === n - 1 || this.feuilles[k + 1].p < 0.998;
      if (!pose) gl.drawElements(gl.TRIANGLES, this.feuille.n, gl.UNSIGNED_SHORT, 0);
      else { if (dessus) gl.drawElements(gl.TRIANGLES, F, gl.UNSIGNED_SHORT, pose > 0 ? 0 : 2 * F); gl.drawElements(gl.TRIANGLES, this.feuille.n - 2 * F, gl.UNSIGNED_SHORT, 4 * F); }
    }
    gl.uniform1f(P.u.uVole, 0); gl.uniform1i(P.u.uBande, 1); gl.uniform2f(P.u.uGris, lie(0, 0), lie(1, this.textures[2 * n - 1]?.t ? 2 * n - 1 : 0));
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2);
    for (const d of dos) { gl.uniform1f(P.u.uCouv, d.k === 0 ? 1 : 0); gl.uniform3fv(P.u.uBas, d.o); gl.uniform3fv(P.u.uHaut, d.o); gl.uniform1f(P.u.uEp, d.a.ep); gl.drawElements(gl.TRIANGLES, this.feuille.n, gl.UNSIGNED_SHORT, 0); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // les deux agrafes : dedans, au milieu du livre ; dehors, sur le dos
    P = this.pA; commun(P); gl.bindVertexArray(this.agrafe.vao); const c = dos[moitie - 1], e = dos[0].o, m = 3 * (N >> 1), q = e[m + 2];
    for (const y of [-52, 52]) for (const [ou, dir] of [[[0, y, (c.a.bas[1] + c.b.bas[1]) / 2 + 0.55], [0, 0, 1]], [[e[m] - Math.sin(q) * 0.42, y, e[m + 1] + Math.cos(q) * 0.42], [-Math.sin(q), 0, Math.cos(q)]]]) { gl.uniform3fv(P.u.uOu, ou); gl.uniform3fv(P.u.uDir, dir); gl.drawElements(gl.TRIANGLES, this.agrafe.n, gl.UNSIGNED_SHORT, 0); }
    // la table en dernier : sous le livre, rien à calculer
    P = this.pT; commun(P); gl.uniform3fv(P.u.uFond, this.fond); gl.uniform3fv(P.u.uTable, this.table); gl.uniform2f(P.u.uPose, 1 - lisse(this.feuilles[n - 1].p / 0.14), lisse((this.feuilles[0].p - 0.86) / 0.14)); gl.bindVertexArray(this.plan); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  /* ———————————————————————————————— la main */
  gestes() {
    const t = this.toile, doigts = new Map(); let geste = null; const ici = (e) => { const r = t.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const surPage = (X, Y) => { const p = this.viser(X, Y, this.epaisseur ?? 4); if (!p || Math.abs(p.y) > H / 2 + 5 || Math.abs(p.x) > W + 7) return null; const n = this.tournees; if (p.x >= 0 && n < this.combien) return { p, sens: 1, f: this.feuilles[n] }; if (p.x < 0 && n > 0) return { p, sens: -1, f: this.feuilles[n - 1] }; return null; };
    t.style.touchAction = "none";
    t.addEventListener("contextmenu", (e) => e.preventDefault());
    // iPhone : un doigt qui part du bord de l'écran serait compris comme « page précédente » du navigateur
    t.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX; if (e.cancelable && Math.min(x, innerWidth - x) < 36) e.preventDefault(); }, { passive: false });
    t.addEventListener("pointerdown", (e) => {
      if (!this.combien) return; const [X, Y] = ici(e); doigts.set(e.pointerId, [X, Y]); try { t.setPointerCapture(e.pointerId); } catch {}
      if (doigts.size === 2) { if (this.main) this.lacher(true); const [a, b] = [...doigts.values()]; geste = { quoi: "deux", d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
      const s = e.button === 0 && !e.shiftKey ? surPage(X, Y) : null; geste = { quoi: this.but.zoom > 1.25 ? "glisser" : this.un ? "lire" : s ? "page" : "tourner", X, Y, x: X, y: Y, t: e.timeStamp, s, bouge: 0, bouton: e.button };
      t.style.cursor = "grabbing"; this.reveiller();
    });
    t.addEventListener("pointermove", (e) => {
      const [X, Y] = ici(e); if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [X, Y]);
      if (!geste) { if (e.pointerType === "mouse") t.style.cursor = surPage(X, Y) || this.but.zoom > 1.25 ? "grab" : "default"; return; }
      if (geste.quoi === "deux" && doigts.size > 1) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.but.zoom = borne((this.but.zoom * d) / Math.max(20, geste.d), 0.6, 4); this.glisser(m[0] - geste.m[0], m[1] - geste.m[1]); geste.d = d; geste.m = m; this.reveiller(); return; }
      const dx = X - geste.x, dy = Y - geste.y; geste.x = X; geste.y = Y; geste.bouge += Math.hypot(dx, dy);
      if (geste.quoi === "glisser") { this.glisser(dx, dy); this.reveiller(); return; }
      if (geste.quoi === "lire") { if (!geste.sens) { const a = X - geste.X, b = Y - geste.Y; if (Math.hypot(a, b) < 7) return; if (Math.abs(b) > Math.abs(a) * 1.2) geste.quoi = "tourner"; else this.commencer(geste, X, Y); } if (geste.sens) { this.suivre(geste, X, Y); this.reveiller(); return; } }
      if (geste.quoi === "tourner") { if (geste.bouton === 1 || (e.shiftKey && geste.bouton === 0)) this.glisser(dx, dy); else { this.but.lacet = borne(this.but.lacet - dx * 0.0055, -1.5, 1.5); this.but.hauteur = borne(this.but.hauteur + dy * 0.0045, 0.16, 1.55); } this.reveiller(); return; }
      if (geste.quoi === "page") {
        if (!this.main) { if (Math.hypot(X - geste.X, Y - geste.Y) < 5) return; this.prendre(geste.s); }
        this.tirer(X, Y); this.reveiller();
      }
    });
    const fin = (e) => {
      doigts.delete(e.pointerId); const g = geste; if (!g) return; if (g.quoi === "deux") { if (!doigts.size) { geste = null; if (this.retour && this.but.zoom < 1.12) this.recentrer(); this.prevenir(); } return; } geste = null; t.style.cursor = "default";
      if (this.main) return this.lacher(false); if (g.glisse) return this.arriver(g, e.type !== "pointerup");
      if (this.retour && g.quoi === "tourner" && g.bouge >= 7) return this.recentrer();
      if (e.type === "pointerup" && g.bouge < 7 && g.bouton === 0) {
        // un appui : la page suivante ; du côté du début, la précédente ; de près, on reprend d'abord un peu de recul
        if (this.retour && this.but.zoom > 1.12) { this.recentrer(); this.prevenir(); } else if (this.un) this.pas(!this.tournees || (g.X / t.clientWidth - 0.5) * this.sx > -0.17 ? 1 : -1); else if (g.s) this.aller(this.tournees + g.s.sens);
      }
    };
    t.addEventListener("pointerup", fin); t.addEventListener("pointercancel", (e) => { if (this.main) this.lacher(true); fin(e); });
    t.addEventListener("wheel", (e) => { e.preventDefault(); const [X, Y] = ici(e), z = this.but.zoom, n = borne(z * Math.exp(-e.deltaY * (e.deltaMode ? 0.04 : 0.0013)), this.retour ? 1 : 0.6, 4), p = this.viser(X, Y); if (p && n > z) { const k = 1 - z / n; this.but.x = borne(this.but.x + (p.wx - this.but.x) * k, -W, W); this.but.y = borne(this.but.y + (p.y - this.but.y) * k, -H / 2, H / 2); } if (n <= 1.02) { this.but.x = 0; this.but.y = 0; } this.but.zoom = n; this.prevenir(); this.reveiller(); }, { passive: false });
  }
  /** téléphone debout : le doigt part vers la suite (1) ou vers le début (-1) */
  commencer(g, X, Y) {
    const sens = (X - g.X) * this.sx < 0 ? 1 : -1, n = this.tournees; g.sens = sens; g.X = X; g.Y = Y; g.d = []; if (sens > 0 ? n === this.combien : n === 0) return; // plus rien de ce côté
    if (this.but.cote !== sens) { g.glisse = this.but.cote; this.lie = null; return; } // la page d'à côté : l'œil y va
    const f = this.feuilles[sens > 0 ? n : n - 1], v = borne((this.viser(X, Y)?.y ?? 0) / H + 0.5); this.main = { f, sens, v, p: f.p, tw: 0, debut: f.p, depart: f.p, d: [] }; f.attend = 0; this.lier(f); this.charger(f.i); this.bruit(1, 0.6);
  }
  suivre(g, X, Y) {
    const mm = (2 * this.vue.D * this.vue.t) / this.toile.clientHeight, d = Math.max(0, (g.X - X) * this.sx * g.sens * mm), m = this.main, note = (l, v) => { l.push([performance.now(), v]); if (l.length > 12) l.shift(); };
    if (m) { m.p = m.sens > 0 ? Math.max(m.depart, suitDoigt(d)) : Math.min(m.depart, 1 - suitDoigt(d)); m.tw = m.sens * (0.5 - m.v) * 0.16 + borne(((g.Y - Y) * mm) / H, -0.6, 0.6) * 0.09 * m.sens; note(m.d, m.p); }
    else if (g.glisse) { this.but.cote = this.cam.cote = borne(g.glisse + (g.sens * 2 * d) / W, -1, 1); note(g.d, this.but.cote); }
    else this.but.lacet = borne((g.X - X) * 0.0016, -0.16, 0.16); // le livre résiste un peu, puis revient
  }
  /** le doigt lâche entre deux pages : l'œil finit d'aller vers l'une ou l'autre */
  arriver(g, annule) { const t = performance.now(), d = g.d.filter((q) => t - q[0] < 110), v = d.length > 1 ? ((d[d.length - 1][1] - d[0][1]) / Math.max(16, t - d[0][0])) * 1000 : 0, c = this.but.cote; this.but.cote = annule ? g.glisse : Math.abs(v) > 0.9 ? Math.sign(v) : (c - g.glisse) * g.sens > 0.7 ? -g.glisse : g.glisse; this.prevenir(); this.reveiller(); }
  glisser(dx, dy) { const k = (2 * this.vue.D * this.vue.t) / this.toile.clientHeight; this.but.x = borne(this.but.x - dx * k, -W, W); this.but.y = borne(this.but.y + dy * k, -H * 0.6, H * 0.6); }
  prendre({ p, f, sens }) { const u = borne(Math.abs(p.x) / W, 0.4, 1), v = borne(p.y / H + 0.5); const c = this.courbe(f, f.p, (this._c ??= new Float32Array(3 * (N + 1)))); this.main = { f, sens, u, v, y: p.y, ecart: p.x - c[3 * Math.round(u * N)], p: f.p, tw: sens * (0.5 - v) * 0.2, debut: f.p, d: [] }; f.attend = 0; this.charger(f.i); this.bruit(1, 0.6); }
  /** la page suit le doigt dès le premier millimètre : le point tenu reste à la même distance du pli que le doigt */
  tirer(X, Y) {
    const m = this.main, d = this.viser(X, Y, this.epaisseur); if (!d) return; const j = 3 * Math.round(m.u * N), c = (this._c ??= new Float32Array(3 * (N + 1))), x = d.x - m.ecart; let a = 0, b = 1;
    for (let k = 0; k < 12; k++) { const p = (a + b) / 2; if (this.courbe(m.f, p, c)[j] > x) a = p; else b = p; }
    m.p = (a + b) / 2; m.tw = m.sens * (0.5 - m.v) * 0.2 + borne((d.y - m.y) / H, -0.6, 0.6) * 0.09 * m.sens; m.d.push([performance.now(), m.p]); if (m.d.length > 12) m.d.shift();
  }
  lacher(annule) {
    const m = this.main; this.main = null; if (!m) return; const t = performance.now(), d = m.d.filter((q) => t - q[0] < 110), a = d[0], b = d[d.length - 1], v = d.length > 1 && b[0] > a[0] ? ((b[1] - a[1]) / Math.max(b[0] - a[0], t - a[0])) * 1000 : 0, f = m.f; f.v = borne(v, -4, 4);
    const vers = annule ? m.debut : Math.abs(v) > 0.55 ? (v > 0 ? 1 : 0) : m.p > 0.5 - 0.1 * m.sens ? 1 : 0; f.vers = Math.round(vers); f.twv = f.tw * 0.6; if (f.vers !== Math.round(m.debut)) this.bruit(0, 0.5); if (this.un) this.but.cote = f.vers ? -1 : 1; this.charger(); this.prevenir(); this.reveiller();
  }

  /* ———————————————————————————————— les images des pages */
  charger(aussi) {
    const n = this.data.pages.length, t = 2 * this.tournees, veut = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - t + 0.5) - Math.abs(b - t + 0.5)); if (aussi != null) veut.unshift(2 * aussi, 2 * aussi + 1); if (!this.tournees) veut.unshift(0, 1, 2, ...(this.avance < n ? [] : [n - 1]));
    this.file = [...new Set(veut)].filter((i) => !this.textures[i] && (Math.abs(i - t + 0.5) <= this.avance || Math.floor(i / 2) === aussi)); const data = this.data; this.ouvriers ??= 0;
    const travail = async () => {
      this.ouvriers++;
      try {
        for (let i; data === this.data && (i = this.file.shift()) != null; ) {
          if (this.textures[i]) continue; const p = data.pages[i], x = (this.textures[i] = { gris: !p.c }); let im;
          try { im = await image(p.lire ? await p.lire() : octets(p.d)); } catch (e) { if (this.textures[i] === x) this.textures[i] = null; if (!i && data === this.data) this.arret?.(e); continue; } // redemandée à la page suivante
          if (data !== this.data || this.perdu) { im.close?.(); return; } (this.pretes ??= []).push({ i, x, im, data }); this.reveiller();
        }
      } finally { this.ouvriers--; }
    };
    while (this.ouvriers < 3 && this.file.length > this.ouvriers) travail();
  }
  texture(im, gris) {
    const gl = this.gl, t = gl.createTexture(), niveaux = Math.floor(Math.log2(im.width)) + 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texStorage2D(gl.TEXTURE_2D, niveaux, gris ? gl.R8 : gl.SRGB8_ALPHA8, im.width, im.height); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gris ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(12, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }

  /* ———————————————————————————————— le bruit du papier */
  bruit(combien, force = 1) {
    if (!this.son) return; try {
      const A = (this.audio ??= new (window.AudioContext || window.webkitAudioContext)()); if (A.state === "suspended") A.resume(); this.souffle ??= (() => { const b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
      const t = A.currentTime + 0.01, joue = (q, duree, vol, f0, f1, Q) => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.souffle; s.playbackRate.value = 0.85 + Math.random() * 0.3; f.type = "bandpass"; f.Q.value = Q; f.frequency.setValueAtTime(f0, q); f.frequency.exponentialRampToValueAtTime(f1, q + duree); g.gain.setValueAtTime(0.0001, q); g.gain.exponentialRampToValueAtTime(vol * force, q + duree * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, q + duree); s.connect(f).connect(g).connect(A.destination); s.start(q, Math.random() * 0.5, duree + 0.05); };
      for (let k = 0; k < Math.min(5, combien); k++) joue(t + k * 0.08, 0.42, 0.17, 900, 3800, 0.7); joue(t + (combien ? 0.4 : 0.1), 0.16, 0.11, 900, 380, 1.1);
    } catch {}
  }

  /* ———————————————————————————————— la carte graphique */
  programmes() {
    // la carte graphique prépare les quatre à la fois, de son côté : programmesPrets() regarde à chaque image si c'est fini, la page ne se fige jamais
    const gl = this.gl, lance = (vs, fs) => { const p = gl.createProgram(), o = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); return { p, o, u: null }; };
    this.pF = lance(VS, FS); this.pO = lance(VO, FO); this.pT = lance(VT, FT); this.pA = lance(VA, FA); this.enParallele = gl.getExtension("KHR_parallel_shader_compile"); this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    // la photo prise par la lumière
    const fin = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"); this.vol = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.vol); gl.texStorage2D(gl.TEXTURE_2D, 11, fin ? gl.RGBA16F : gl.RGBA8, 1024, 1024);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.vol, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.blanc = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.blanc); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }
  programmesPrets() {
    if (this.pA.u) return true; const gl = this.gl, tous = [this.pF, this.pO, this.pT, this.pA], k = this.enParallele; if (gl.isContextLost() || (k && !tous.every((P) => gl.getProgramParameter(P.p, k.COMPLETION_STATUS_KHR)))) return false;
    for (const P of tous) { if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error([...P.o.map((o) => gl.getShaderInfoLog(o)), gl.getProgramInfoLog(P.p)].filter(Boolean).join(" ")); const u = {}; for (let i = 0; i < gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P.p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(P.p, n); } P.u = u; }
    return true;
  }
  formes() {
    const gl = this.gl, tampon = (donnees, attributs, index) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(donnees), gl.STATIC_DRAW); const pas = attributs.reduce((a, b) => a + b, 0) * 4; let o = 0; attributs.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, pas, o); o += n * 4; }); if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW); } gl.bindVertexArray(null); return { vao, n: index?.length }; };
    const d = [], x = [], quad = (a, b, c, e) => x.push(a, b, c, b, e, c); let k = 0;
    for (const cote of [1, -1]) { const b = k; for (let j = 0; j <= NY; j++) for (let i = 0; i <= N; i++, k++) d.push(i, j / NY, cote > 0 ? 0 : 1, cote, 0, 0); for (let j = 0; j < NY; j++) for (let i = 0; i < N; i++) { const q = b + j * (N + 1) + i; quad(q, q + 1, q + N + 1, q + N + 2); } }
    for (const v of [0, 1]) { const b = k; for (let i = 0; i <= N; i++) for (const c of [1, -1]) { d.push(i, v, 2, c, 0, v ? 1 : -1); k++; } for (let i = 0; i < N; i++) quad(b + 2 * i, b + 2 * i + 1, b + 2 * i + 2, b + 2 * i + 3); }
    { const b = k; for (const v of [0, 1]) for (const c of [1, -1]) { d.push(N, v, 2, c, 1, 0); k++; } quad(b, b + 1, b + 2, b + 3); }
    this.feuille = tampon(d, [4, 2], x); this.plan = tampon([-1, -1, 1, -1, -1, 1, 1, 1], [2]).vao;
    const A = [], a = [], cotes = 8, prof = [[-6.4, 0.02], [-6, 0.34], [6, 0.34], [6.4, 0.02]]; prof.forEach(([y, z]) => { for (let i = 0; i < cotes; i++) { const t = (i / cotes) * 6.2831853; A.push(0.3 * Math.cos(t), y, z - 0.2 + 0.3 * Math.sin(t), Math.cos(t), 0, Math.sin(t)); } }); for (let s = 0; s < prof.length - 1; s++) for (let i = 0; i < cotes; i++) { const p = s * cotes + i, q = s * cotes + ((i + 1) % cotes); a.push(p, q, p + cotes, q, q + cotes, p + cotes); }
    this.agrafe = tampon(A, [3, 3], a);
  }
}
