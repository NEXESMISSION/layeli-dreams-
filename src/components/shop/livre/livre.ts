/**
 * Le livre qu'on feuillette (bouton « Voir l'histoire »). Des pages posées sur une toile 2D toute simple : rien à préparer dans la carte
 * graphique, il s'ouvre tout de suite, même sur un vieux téléphone. La feuille qui tourne est coupée en fines bandes verticales,
 * chacune suit la courbe du papier et la perspective.
 *
 * Téléphone debout (`une`) : une page à la fois. Ailleurs : le livre ouvert, chaque feuille a un devant et un dos.
 * L'écran n'est redessiné que pendant qu'une page bouge. Les pages arrivent dans l'ordre où on va les voir ;
 * une page en retard ne bloque rien : la feuille tourne quand même, et `attend` montre l'animation de chargement.
 */
export type Etat = {
  /** les pages à l'écran (1 : la couverture) */
  pages: number[];
  debut: boolean;
  fin: boolean;
  /** où on en est dans le livre, de 0 à 1 */
  part: number;
  /** une page à l'écran n'est pas encore arrivée */
  attend: boolean;
};
/** Le livre fermé, tel qu'on l'ouvre */
export const FERME: Etat = { pages: [1], debut: true, fin: false, part: 0, attend: false };
export type Adresse = { avif: string; /** la même, pour les téléphones d'avant 2022 */ webp: string };
type Options = {
  adresses: Adresse[];
  rtl: boolean;
  /** la place de la couverture fermée, au milieu de l'écran ; la couverture de la page y est déjà posée */
  place: HTMLElement;
  /** l'appareil refuse les animations : les pages changent sans tourner */
  calme: boolean;
  changement: (e: Etat) => void;
};
type Page = ImageBitmap | HTMLImageElement;
/** Une feuille en l'air : `p` va de 0 (pas tournée) à 1 (tournée) */
type Feuille = { k: number; p: number; de: number; a: number; q: number; duree: number; /** elle se repose ensuite */ retombe?: boolean };
type Doigt = { id: number; x: number; y: number; t: number; vite: number; px: number; pt: number; f?: Feuille; /** où en était son bord */ bord: number; s: 1 | -1 };

const BANDES = 130, FOND = "#efebfb", PAPIER = "#fffdf9";
const nuit = (a: number) => `rgba(22,16,64,${a.toFixed(3)})`;
const borne = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const doux = (t: number) => t * t * (3 - 2 * t);
const points = (im: Page) => ("naturalWidth" in im ? [im.naturalWidth, im.naturalHeight] : [im.width, im.height]);
/** le creux du pli : plus sombre tout près, plus rien à un dixième de la page (`s` : du pli, 0, au bord, 1) */
const CREUX = 0.1;
const creuse = (s: number) => (s < 0.03 ? 1 - (s / 0.03) * 0.68 : s < CREUX ? 0.32 * (1 - (s - 0.03) / 0.07) : 0);
const elan = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

let vieux = false;
async function ouvrir(a: Adresse): Promise<Page> {
  const r = await fetch(vieux ? a.webp : a.avif);
  if (!r.ok) throw new Error(`${r.status}`);
  const b = await r.blob();
  try {
    if ("createImageBitmap" in window) return await createImageBitmap(b);
    const im = new Image(), u = URL.createObjectURL(b);
    im.src = u;
    await im.decode().finally(() => URL.revokeObjectURL(u));
    return im;
  } catch (e) {
    if (vieux) throw e;
    vieux = true;
    return ouvrir(a);
  }
}

export class Livre {
  private c: CanvasRenderingContext2D;
  private images: (Page | undefined)[] = [];
  private enRoute = new Set<number>();
  private rates = 0;
  private air: Feuille[] = [];
  /** combien de feuilles sont tournées (une fois celles en l'air posées) */
  private ou = 0;
  private doigt?: Doigt;
  private tour = 0;
  private avant = 0;
  private posee = false;
  private vu = false;
  private fini = false;
  private pret = false;
  private lue = 0;
  private dit = JSON.stringify(FERME);
  private taille: ResizeObserver;
  /** l'écran : sa taille, celle d'une page, le haut du livre, son milieu, le sens de lecture (-1 : l'arabe) */
  private m = { r: 1, l: 0, h: 0, W: 0, y: 0, cx: 0, dir: 1, une: true };
  private ombre = document.createElement("canvas");
  private X = new Float32Array(BANDES + 1);
  private K = new Float32Array(BANDES + 1);

  constructor(private toile: HTMLCanvasElement, private o: Options) {
    this.c = toile.getContext("2d", { alpha: false })!;
    this.mesurer();
    this.taille = new ResizeObserver(() => this.mesurer());
    this.taille.observe(toile);
    this.taille.observe(o.place);
    toile.addEventListener("pointerdown", this.appuie);
    toile.addEventListener("pointermove", this.glisse);
    toile.addEventListener("pointerup", this.lache);
    toile.addEventListener("pointercancel", this.lache);
    this.pret = true;
    this.charger();
  }

  detruire() {
    this.fini = true;
    cancelAnimationFrame(this.tour);
    this.taille.disconnect();
    for (const im of this.images) if (im && "close" in im) im.close();
    this.images = [];
    this.toile.width = this.ombre.width = 0; // la mémoire est rendue tout de suite
  }

  /* ---------- ce qu'on lui demande ---------- */
  private get total() { return this.o.adresses.length; }
  private get feuilles() { return this.m.une ? this.total : this.total / 2; }
  private get max() { return this.m.une ? this.total - 1 : this.feuilles; }

  /** une page plus loin (1) ou en arrière (-1) */
  pas(s: 1 | -1) {
    const k = s > 0 ? this.ou : this.ou - 1;
    if (k < 0 || k >= this.max || this.doigt?.f) return;
    this.paraitre();
    const f = this.prendre(k, s > 0 ? 0 : 1);
    this.ou += s;
    this.lancer(f, s > 0 ? 1 : 0, this.m.une ? 480 : 640);
  }
  /** au début ou à la fin, d'un coup */
  aller(fin: boolean) {
    this.paraitre();
    this.air = [];
    this.ou = fin ? this.max : 0;
    this.suite();
  }
  /** la couverture se soulève un peu et retombe : « ouvrez-moi » */
  inviter() {
    if (this.ou || this.air.length || this.doigt || this.o.calme || !this.vu) return;
    const f = this.prendre(0, 0);
    this.lancer(f, 0.085, 420);
    f.retombe = true;
  }
  /** La couverture de la page est arrivée à sa place : le livre la remplace dès qu'il a la sienne. */
  arrivee() {
    this.posee = true;
    if (this.images[0]) this.paraitre();
  }
  private paraitre() {
    if (this.vu) return;
    this.vu = true;
    this.dessiner();
    this.o.place.style.visibility = "hidden";
  }

  private prendre(k: number, p: number) {
    let f = this.air.find((x) => x.k === k);
    if (!f) {
      this.air.push((f = { k, p, de: p, a: p, q: 1, duree: 1 }));
      this.air.sort((a, b) => a.k - b.k);
      if (this.air.length > 4) this.air.splice(this.air[0] === f ? 4 : 0, 1); // on tourne très vite : la plus ancienne se pose
    }
    f.retombe = false;
    return f;
  }
  private lancer(f: Feuille, a: number, duree: number) {
    Object.assign(f, { de: f.p, a, q: 0, duree: this.o.calme ? 1 : duree });
    this.suite();
  }
  private suite() {
    this.charger();
    this.prevenir();
    this.reveiller();
  }

  /** les pages à l'écran une fois tout posé (0 : la couverture) */
  private vues() {
    const { ou, total } = this;
    return this.m.une ? [ou] : ou === 0 ? [0] : ou === total / 2 ? [total - 1] : [2 * ou - 1, 2 * ou];
  }
  private prevenir() {
    const v = this.vues(), dernier = v[v.length - 1];
    const e: Etat = { pages: v.map((i) => i + 1), debut: this.ou === 0, fin: this.ou === this.max, part: dernier / (this.total - 1), attend: v.some((i) => i > 0 && !this.image(i)) };
    const dit = JSON.stringify(e);
    if (dit !== this.dit) this.o.changement(e);
    this.dit = dit;
  }

  /* ---------- les pages arrivent ---------- */
  private image(i: number): Page | undefined {
    if (this.images[i]) return this.images[i];
    // la couverture : celle de la page, déjà là, en attendant la sienne
    const im = i === 0 ? this.o.place.querySelector("img") : null;
    return im?.complete && im.naturalWidth ? im : undefined;
  }
  private charger() {
    const v = this.vues(), a = v[0], b = v[v.length - 1];
    const ordre = [...v, b + 1, b + 2, b + 3, b + 4, a - 1, a - 2, b + 5, b + 6].filter((i) => i >= 0 && i < this.total && !this.images[i] && !this.enRoute.has(i));
    while (this.enRoute.size < 3 && ordre.length) void this.lire(ordre.shift()!);
    // les pages loin d'ici rendent leur place ; elles reviennent en un instant du téléphone
    this.images.forEach((im, i) => {
      if (!im || (i > a - 7 && i < b + 10)) return;
      if ("close" in im) im.close();
      this.images[i] = undefined;
    });
  }
  private async lire(i: number) {
    this.enRoute.add(i);
    try {
      const im = await ouvrir(this.o.adresses[i]);
      if (this.fini) return void ("close" in im && im.close());
      this.images[i] = im;
      this.rates = 0;
      if (i === 0 && this.posee) this.paraitre();
    } catch {
      // réseau coupé : on réessaie tout seul, de moins en moins souvent
      await new Promise((r) => setTimeout(r, Math.min(6000, 500 * 2 ** this.rates++)));
      if (this.fini) return;
    }
    this.enRoute.delete(i);
    this.suite();
  }

  /* ---------- la main ---------- */
  private appuie = (e: PointerEvent) => {
    if (this.doigt || !e.isPrimary || e.button) return;
    this.toile.setPointerCapture(e.pointerId);
    this.doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, vite: 0, px: e.clientX, pt: e.timeStamp, bord: 0, s: 1 };
  };
  private glisse = (e: PointerEvent) => {
    const d = this.doigt, { dir, W } = this.m;
    if (!d || e.pointerId !== d.id) return;
    const dt = e.timeStamp - d.pt;
    if (dt > 0) d.vite = d.vite * 0.4 + (((e.clientX - d.px) * dir) / dt) * 0.6;
    Object.assign(d, { px: e.clientX, pt: e.timeStamp });
    let dx = (e.clientX - d.x) * dir; // vers le pli : la page suivante
    if (!d.f) {
      if (Math.abs(dx) < 8) return;
      const s = dx < 0 ? 1 : -1, k = s > 0 ? this.ou : this.ou - 1;
      if (k < 0 || k >= this.max) return;
      this.paraitre();
      d.s = s;
      d.f = this.prendre(k, s > 0 ? 0 : 1);
      d.bord = 1 - Math.cos(Math.PI * (s > 0 ? d.f.p : 1 - d.f.p));
      d.x = e.clientX;
      dx = 0;
    }
    // le bord de la feuille reste sous le doigt
    const p = Math.acos(1 - borne(d.bord - (dx * d.s) / (W * 0.96), 0, 2)) / Math.PI;
    d.f.p = d.s > 0 ? p : 1 - p;
    this.reveiller();
  };
  private lache = (e: PointerEvent) => {
    const d = this.doigt;
    if (!d || e.pointerId !== d.id) return;
    this.doigt = undefined;
    if (d.f) {
      const { p, k } = d.f, v = e.timeStamp - d.pt > 90 ? 0 : d.vite;
      const tournee = v < -0.25 || (v < 0.25 && (d.s > 0 ? p > 0.3 : p > 0.7));
      this.ou = k + (tournee ? 1 : 0);
      this.lancer(d.f, tournee ? 1 : 0, 170 + 400 * Math.abs((tournee ? 1 : 0) - p));
    } else if (e.type === "pointerup" && e.timeStamp - d.t < 700 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) {
      // un simple appui sur le livre : la page de ce côté-là
      const { cx, W, y, dir, une } = this.m, t = this.toile.getBoundingClientRect(), h = e.clientY - t.y - y, x = ((e.clientX - t.x - this.pli()) * dir) / W;
      if (h < 0 || h > W || Math.abs(e.clientX - t.x - cx) > W * (une || this.vues().length < 2 ? 0.5 : 1)) return;
      this.pas(x > (une ? 0.28 : 0) || this.ou === 0 ? 1 : -1);
    }
  };

  /* ---------- le dessin ---------- */
  private mesurer() {
    const t = this.toile.getBoundingClientRect(), b = this.o.place.getBoundingClientRect(), l = this.toile.clientWidth, h = this.toile.clientHeight, W = b.width;
    if (!l || !W || (this.pret && l === this.m.l && h === this.m.h && W === this.m.W && b.y - t.y === this.m.y)) return;
    // au-delà de deux points par pixel, l'œil ne voit rien de plus ; un très grand écran ne dépasse jamais 3 millions de points
    const r = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3e6 / (l * h)))), une = l < 640 && l < h;
    if (une !== this.m.une && this.pret) {
      // le téléphone tourne : on reste sur la même page, et on la retrouve s'il revient debout
      const v = this.vues(), i = une && v.includes(this.lue) ? this.lue : v[0];
      this.lue = i;
      this.air = [];
      this.ou = une ? i : Math.ceil(i / 2);
    }
    this.m = { r, l, h, W, y: b.y - t.y, cx: b.x - t.x + W / 2, dir: this.o.rtl ? -1 : 1, une };
    this.toile.width = Math.round(l * r);
    this.toile.height = Math.round(h * r);
    // l'ombre du livre sur la table, préparée une fois
    const o = this.ombre, c = o.getContext("2d")!, d = 0.4;
    o.width = Math.round(W * 1.4 * d);
    o.height = Math.round(W * 1.4 * d);
    c.scale(d, d);
    c.shadowColor = nuit(0.4);
    c.shadowBlur = W * 0.09 * d;
    c.shadowOffsetX = 9000; // le carré qui fait l'ombre reste hors de l'image
    c.shadowOffsetY = W * 0.045 * d;
    c.fillRect(W * 0.215 - 9000 / d, W * 0.22, W * 0.97, W * 0.955);
    if (this.pret) this.suite();
    this.dessiner();
  }
  private reveiller() {
    if (!this.tour && !this.fini) this.tour = requestAnimationFrame(this.tourne);
  }
  private tourne = (t: number) => {
    // un téléphone lent ralentit un peu, il ne saute pas
    const dt = this.avant ? Math.min(40, t - this.avant) : 16;
    this.tour = 0;
    this.air = this.air.filter((f) => {
      if (this.doigt?.f === f) return true;
      f.q = Math.min(1, f.q + dt / f.duree);
      f.p = f.de + (f.a - f.de) * elan(f.q);
      if (f.q < 1) return true;
      if (!f.retombe) return false;
      Object.assign(f, { retombe: false, de: f.p, a: 0, q: 0, duree: 460 });
      return true;
    });
    this.dessiner();
    const bouge = this.air.some((f) => this.doigt?.f !== f);
    this.avant = bouge ? t : 0;
    if (bouge) this.reveiller();
  };

  /** où est le pli : fermé, le livre est au milieu ; ouvert, c'est le pli qui est au milieu */
  private pli() {
    const { cx, W, dir, une } = this.m, p = (k: number) => doux(borne(this.air.find((f) => f.k === k)?.p ?? (k < this.ou ? 1 : 0)));
    return cx + dir * (W / 2) * (une ? -1 : p(0) + p(this.feuilles - 1) - 1);
  }
  private dessiner() {
    if (this.fini) return;
    const { c, air, feuilles: n } = this, { r, l, h, W, y, dir, une } = this.m, pli = this.pli();
    const haute = air[air.length - 1], D = haute ? haute.k + 1 : this.ou, G = (air[0]?.k ?? this.ou) - 1; // dessous : la première feuille pas tournée, la dernière tournée
    c.setTransform(r, 0, 0, r, 0, 0);
    c.fillStyle = FOND;
    c.fillRect(0, 0, l, h);
    if (!this.vu) return;
    // l'ombre du livre, de chaque côté où il y a du papier
    for (const s of [1, -1]) {
      const posee = s > 0 ? D < n : G >= 0, f = s > 0 ? haute : air[0]; // là où il n'y a encore que la feuille en l'air, l'ombre grandit avec elle
      const e = une && s < 0 ? 0 : posee ? 1 : f ? Math.max(0, s * Math.cos(Math.PI * f.p)) : 0;
      if (e > 0.02) c.drawImage(this.ombre, (s * dir > 0 ? pli : pli - W * e) - W * 0.2 * e, y - W * 0.2, W * 1.4 * e, W * 1.4);
    }
    if (D < n) this.poser(une ? D : 2 * D, pli, 1, n - D);
    if (!une && G >= 0) this.poser(2 * G + 1, pli, -1, G + 1);
    // de la plus basse à la plus haute : avant le milieu, la première est dessus ; après, c'est la dernière
    for (const f of [...air.filter((f) => f.p < 0.5).reverse(), ...air.filter((f) => f.p >= 0.5)]) this.feuille(f, pli, D < n, G >= 0, air.length > 1);
  }
  /** une page à plat, le bord des feuilles qui sont dessous, et le creux du pli */
  private poser(i: number, pli: number, s: 1 | -1, dessous: number) {
    const { c } = this, { W, y, dir } = this.m, sens = s * dir, x = sens > 0 ? pli : pli - W, im = this.image(i), bord = pli + sens * W;
    for (let j = Math.min(4, Math.ceil((dessous / this.feuilles) * 5)); j > 0; j--) {
      c.fillStyle = j % 2 ? "#d5cee9" : "#fff";
      c.fillRect(sens > 0 ? bord + j - 1 : bord - j, y + j * 0.7, 1, W - j * 1.4);
    }
    if (im) c.drawImage(im, x, y, W, W);
    else {
      c.fillStyle = PAPIER;
      c.fillRect(x, y, W, W);
    }
    const large = W * CREUX, creux = this.creux(i), g = c.createLinearGradient(pli, 0, pli + sens * large, 0);
    for (const t of [0, 0.3, 1]) g.addColorStop(t, nuit(creux * creuse(t * CREUX)));
    c.fillStyle = g;
    c.fillRect(sens > 0 ? pli : pli - large, y, large, W);
  }
  private creux(i: number) {
    return i === 0 || i === this.total - 1 ? 0.12 : this.m.une ? 0.15 : 0.26;
  }
  /** la feuille en l'air, bande par bande, du pli jusqu'au bord */
  private feuille(f: Feuille, pli: number, aDroite: boolean, aGauche: boolean, plusieurs: boolean) {
    const { c, X, K } = this, { r, W, y, dir, cx, une } = this.m, loin = W * 4.4, vy = y + W * 0.62;
    const angle = Math.PI * borne(f.p), leve = Math.sin(angle), raide = f.k === 0 || f.k === this.feuilles - 1 ? 0.4 : 1;
    // plus la feuille se lève, plus ses bandes sont fines : son bord reste une ligne nette, sans marches
    const n = Math.round(borne(leve * W * 0.19 * r, 24, BANDES)), pas = W / n;
    // le bord part le premier, puis il traîne un peu derrière : le papier est souple
    const courbe = leve * raide * (1.45 - 2 * doux(borne((f.p - 0.2) / 0.65))), incline = (j: number) => borne(angle + courbe * ((j + 0.5) / n - 0.5), 0, Math.PI);
    let x = 0, z = 0, max = 0, min = 0;
    X[0] = pli;
    K[0] = 1;
    for (let j = 0; j < n; j++) {
      x += Math.cos(incline(j)) * pas;
      z += Math.sin(incline(j)) * pas;
      max = Math.max(max, x);
      min = Math.min(min, x);
      K[j + 1] = loin / (loin - z);
      X[j + 1] = cx + (pli + dir * x - cx) * K[j + 1];
    }
    // son ombre sur les pages posées
    const force = Math.min(1, leve * 1.6) * (plusieurs ? 0.2 : 0.32);
    for (const s of [1, -1]) {
      const l = Math.min(W, (s > 0 ? max : -min) + z * 0.2), sens = s * dir;
      if (!(s > 0 ? aDroite : aGauche && !une) || l < 2) continue;
      const g = c.createLinearGradient(pli, 0, pli + sens * l, 0);
      g.addColorStop(0, nuit(force));
      g.addColorStop(0.65, nuit(force * 0.6));
      g.addColorStop(1, nuit(0));
      c.fillStyle = g;
      c.fillRect(sens > 0 ? pli : pli - l, y, l, W);
    }
    const devant = this.image(une ? f.k : 2 * f.k), dos = une ? undefined : this.image(2 * f.k + 1);
    // la feuille peut se replier sur elle-même : chaque morceau (devant, dos) a son contour, bien lisse
    for (let de = 0, a = 1; de < n; de = a++) {
      const recto = (X[de + 1] - X[de]) * dir > 0, im = recto ? devant : dos;
      while (a < n && (X[a + 1] - X[a]) * dir > 0 === recto) a++;
      c.save();
      c.beginPath();
      for (let j = de; j <= a; j++) c.lineTo(X[j], vy + (y - vy) * K[j]);
      for (let j = a; j >= de; j--) c.lineTo(X[j], vy + (y + W - vy) * K[j]);
      c.clip();
      for (let j = de; j < a; j++) {
        // chaque bande commence sur un point entier, là où finit la précédente (aucune ligne entre elles), et dépasse un peu du contour
        const gauche = Math.floor(Math.min(X[j], X[j + 1]) * r) / r, large = Math.ceil(Math.max(X[j], X[j + 1]) * r) / r - gauche, k = Math.max(K[j], K[j + 1]), haut = vy + (y - vy) * k, h = W * k;
        if (large <= 0) continue;
        if (im) {
          const [w, total] = points(im), b = w / n;
          c.drawImage(im, (recto === dir > 0 ? j : n - 1 - j) * b, 0, b, total, gauche, haut, large, h);
        } else {
          c.fillStyle = PAPIER;
          c.fillRect(gauche, haut, large, h);
        }
      }
      // la lumière vient du côté du pli, d'en haut ; près du pli, le creux
      const creux = this.creux(une ? f.k : 2 * f.k + (recto ? 0 : 1));
      for (let j = de; j < a; j++) {
        const g = Math.round(Math.min(X[j], X[j + 1]) * r) / r, large = Math.round(Math.max(X[j], X[j + 1]) * r) / r - g, i = incline(j), haut = vy + (y - vy) * K[j] - 2, h = W * K[j] + 4;
        if (large <= 0) continue;
        const jour = 0.89 - (recto ? 1 : -1) * (0.45 * Math.sin(i) + 0.89 * Math.cos(i)), pres = creuse((j + 0.5) / n);
        c.fillStyle = jour > 0 ? nuit(Math.min(une && !recto ? 0.16 : 0.34, jour * 0.27)) : `rgba(255,255,255,${(-jour * 0.5).toFixed(3)})`;
        c.fillRect(g, haut, large, h);
        if (!pres) continue;
        c.fillStyle = nuit(creux * pres);
        c.fillRect(g, haut, large, h);
      }
      c.restore();
    }
  }
}
