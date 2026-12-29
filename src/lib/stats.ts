import "server-only";
import { db } from "./db";
import { formatPrice } from "./format";
import { NOT_OURS, REAL_VISIT, type Channel } from "./sources";

/** Tout ce que montre Admin → Visiteurs, calculé d'un coup. La Tunisie ne change jamais d'heure : UTC+1. */
const DAY = 86_400_000, TUNIS = 3_600_000;
export const PERIODS = { "1": "Aujourd'hui", "7": "7 jours", "30": "30 jours", "90": "3 mois" } as const;
export type Period = keyof typeof PERIODS;

const midnight = (t: number) => Math.floor((t + TUNIS) / DAY) * DAY - TUNIS;
export const dayKey = (d: Date | number) => new Date(+d + TUNIS).toISOString().slice(0, 10);
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const uniq = <T,>(a: T[]) => new Set(a).size;

export type Row = { name: string; channel?: Channel; visitors: number; carts: number; orders: number; money: number };

async function compute(period: Period, source?: string) {
  const now = Date.now(), days = Number(period), since = midnight(now) - (days - 1) * DAY, before = since - days * DAY;
  // comparer à la même durée : aujourd'hui jusqu'à maintenant contre hier jusqu'à la même heure
  const beforeEnd = before + (now - since);
  // sans les contrôles automatiques de Facebook, comptés à part (checks)
  const only = { ...REAL_VISIT, ...(source ? { source } : {}) };
  const at = { gte: new Date(since) };

  const [all, orders, hits, live, bots, recent, stories, everyone] = await Promise.all([
    db.visit.findMany({ where: { startedAt: { gte: new Date(before) }, ...only }, orderBy: { startedAt: "asc" }, take: 60_000 }),
    db.order.findMany({ where: { createdAt: { gte: new Date(before) } }, select: { code: true, total: true, status: true, createdAt: true, governorate: true, items: { select: { storyTitle: true, quantity: true, audience: true, story: { select: { slug: true } } } } } }),
    db.hit.groupBy({ by: ["type", "path", "name"], where: { at, type: { in: ["page", "leave", "product", "cart", "error", "rage", "out", "refused", "speed", "contact"] }, visit: only }, _count: { _all: true }, _sum: { value: true }, _avg: { value: true, scroll: true } }),
    db.visit.findMany({ where: { lastAt: { gte: new Date(now - 5 * 60_000) }, ...only }, orderBy: { lastAt: "desc" }, take: 30 }),
    db.botDay.findMany({ where: { day: { gte: dayKey(since) } } }),
    db.visit.findMany({ where: { startedAt: at, ...only }, orderBy: { lastAt: "desc" }, take: 30, include: { hits: { orderBy: { at: "asc" }, take: 80 } } }),
    db.story.findMany({ where: {}, select: { slug: true, title: true } }),
    db.visit.count({ where: { startedAt: at, ...(source ? { source } : {}) } }),
  ]);
  const titles = new Map(stories.map((s) => [s.slug, s.title]));
  titles.set("puzzle-photo", "Puzzle photo").set("pack-stickers", "Pack de stickers");

  // une visite « directe » d'une personne venue d'une pub le mois d'avant : la vente est à la pub, pas au hasard
  const lost = all.filter((v) => v.channel === "direct" && v.returning).map((v) => v.visitor);
  const past = lost.length ? await db.visit.findMany({ where: { visitor: { in: [...new Set(lost)].slice(0, 5000) }, channel: { not: "direct" }, startedAt: { gte: new Date(before - 30 * DAY) } }, orderBy: { startedAt: "desc" }, select: { visitor: true, source: true, channel: true, campaign: true, content: true, startedAt: true } }) : [];
  const credit = (v: (typeof all)[number]) => {
    const p = v.channel === "direct" && v.returning ? past.find((x) => x.visitor === v.visitor && x.startedAt <= v.startedAt && +v.startedAt - +x.startedAt < 30 * DAY) : undefined;
    return p ?? v;
  };

  const good = new Map(orders.filter((o) => o.status !== "cancelled").map((o) => [o.code, o]));
  const linked = (v: { orderCode: string | null }) => (v.orderCode ? good.get(v.orderCode) : undefined);
  const visits = all.filter((v) => +v.startedAt >= since), prior = all.filter((v) => +v.startedAt < beforeEnd);

  const sum = (vs: typeof all, from: number, to: number) => {
    // sans filtre : toutes les commandes du site ; avec : celles des visites de cette source
    const os = source ? vs.flatMap((v) => linked(v) ?? []) : [...good.values()].filter((o) => +o.createdAt >= from && +o.createdAt < to);
    const visitors = uniq(vs.map((v) => v.visitor)), money = os.reduce((n, o) => n + o.total, 0);
    return { visitors, visits: vs.length, orders: os.length, money, rate: pct(os.length, visitors), basket: os.length ? money / os.length : 0, seconds: vs.length ? vs.reduce((n, v) => n + v.seconds, 0) / vs.length : 0, bounced: pct(vs.filter((v) => v.pages <= 1 && v.step === 0 && v.seconds < 10 && !v.contacted).length, vs.length) };
  };
  const total = sum(visits, since, now), last = sum(prior, before, beforeEnd);

  /* ---- jour par jour (ou heure par heure aujourd'hui) ---- */
  const slots = days === 1 ? 24 : days, size = days === 1 ? TUNIS : DAY;
  const series = Array.from({ length: slots }, (_, i) => {
    const a = since + i * size, vs = visits.filter((v) => +v.startedAt >= a && +v.startedAt < a + size);
    const os = source ? vs.flatMap((v) => linked(v) ?? []) : [...good.values()].filter((o) => +o.createdAt >= a && +o.createdAt < a + size);
    const d = new Date(a);
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Tunis", ...o }).format(d);
    return { label: days === 1 ? `${i}h` : f({ day: "numeric", ...(days > 31 ? { month: "short" } : {}) }), full: days === 1 ? `${i}h – ${i + 1}h` : f({ weekday: "long", day: "numeric", month: "long" }), visitors: uniq(vs.map((v) => v.visitor)), orders: os.length, future: a > now };
  });

  /* ---- d'où ---- */
  const table = (key: (v: ReturnType<typeof credit>, own: (typeof all)[number]) => string | null | undefined): Row[] => {
    const m = new Map<string, { channel?: Channel; who: Set<string>; carts: Set<string>; orders: Set<string>; money: number }>();
    for (const v of visits) {
      const c = credit(v), k = key(c, v);
      if (!k) continue;
      const r = m.get(k) ?? { channel: c.channel as Channel, who: new Set<string>(), carts: new Set<string>(), orders: new Set<string>(), money: 0 };
      r.who.add(v.visitor);
      if (v.step >= 2) r.carts.add(v.visitor);
      const o = linked(v);
      if (o && !r.orders.has(o.code)) {
        r.orders.add(o.code);
        r.money += o.total;
      }
      m.set(k, r);
    }
    return [...m].map(([name, r]) => ({ name, channel: r.channel, visitors: r.who.size, carts: r.carts.size, orders: r.orders.size, money: r.money })).sort((a, b) => b.orders - a.orders || b.visitors - a.visitors);
  };

  /* ---- jusqu'où elles vont ---- */
  const reached = (n: number) => uniq(visits.filter((v) => v.step >= n).map((v) => v.visitor));
  const funnel = [
    { label: "Sont venus", n: total.visitors },
    { label: "Ont ouvert un produit", n: reached(1) },
    { label: "L'ont mis au panier", n: reached(2) },
    { label: "Ont commencé la commande", n: reached(3) },
    { label: "Ont commandé", n: reached(4) },
  ];

  /* ---- pages et produits ---- */
  const pages = new Map<string, { path: string; views: number; seconds: number; scroll: number; leaves: number; exits: number; ms: number }>();
  const page = (p: string) => pages.get(p) ?? pages.set(p, { path: p, views: 0, seconds: 0, scroll: 0, leaves: 0, exits: 0, ms: 0 }).get(p)!;
  const products = new Map<string, { slug: string; title: string; views: number; carts: number; sold: number }>();
  const product = (s: string) => products.get(s) ?? products.set(s, { slug: s, title: titles.get(s) ?? s, views: 0, carts: 0, sold: 0 }).get(s)!;
  const troubles: { type: string; path: string; name: string; n: number }[] = [], out = new Map<string, number>(), contacts = new Map<string, number>();
  for (const h of hits) {
    const n = h._count._all;
    if (h.type === "page") page(h.path).views += n;
    else if (h.type === "leave") {
      const p = page(h.path);
      p.seconds += h._sum.value ?? 0;
      p.scroll += (h._avg.scroll ?? 0) * n;
      p.leaves += n;
    } else if (h.type === "speed") page(h.path).ms = Math.max(page(h.path).ms, h._avg.value ?? 0);
    else if (h.type === "product" && h.name) product(h.name).views += n;
    else if (h.type === "cart" && h.name) product(h.name).carts += n;
    else if (h.type === "out" && h.name) out.set(h.name, (out.get(h.name) ?? 0) + n);
    else if (h.type === "contact" && h.name) contacts.set(h.name, (contacts.get(h.name) ?? 0) + n);
    else if (h.type === "rage" || h.type === "refused" || (h.type === "error" && !NOT_OURS.test(h.name ?? ""))) troubles.push({ type: h.type, path: h.path, name: h.name ?? "", n });
  }
  for (const v of visits) if (v.step < 4) page(v.exit).exits++;
  if (!source) for (const o of good.values()) if (+o.createdAt >= since) for (const i of o.items) product(i.audience === "puzzle" ? "puzzle-photo" : i.audience === "stickers" ? "pack-stickers" : (i.story?.slug ?? i.storyTitle)).sold += i.quantity;

  /* ---- quand : jour de la semaine × tranche de 2 heures ---- */
  const heat = Array.from({ length: 7 }, () => Array<number>(12).fill(0));
  for (const v of visits) {
    const d = new Date(+v.startedAt + TUNIS);
    heat[(d.getUTCDay() + 6) % 7][Math.floor(d.getUTCHours() / 2)]++;
  }

  const split = (key: (v: (typeof all)[number]) => string | null) => {
    const m = new Map<string, Set<string>>();
    for (const v of visits) {
      const k = key(v);
      if (k) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(v.visitor);
    }
    return [...m].map(([name, s]) => ({ name, n: s.size })).sort((a, b) => b.n - a.n);
  };

  const robots = new Map<string, { bot: string; hits: number; lastAt: Date; lastPath: string }>();
  for (const b of bots) {
    const r = robots.get(b.bot);
    if (!r) robots.set(b.bot, { bot: b.bot, hits: b.hits, lastAt: b.lastAt, lastPath: b.lastPath });
    else {
      r.hits += b.hits;
      if (b.lastAt > r.lastAt) Object.assign(r, { lastAt: b.lastAt, lastPath: b.lastPath });
    }
  }

  return {
    period, source, total, last, checks: Math.max(0, everyone - visits.length), series, funnel, titles, live, recent,
    sources: table((v) => v.source),
    campaigns: table((v) => (v.campaign ? `${v.source} · ${v.campaign}` : null)),
    ads: table((v) => (v.channel === "pub" && v.content ? v.content : null)),
    pages: [...pages.values()].filter((p) => p.views).sort((a, b) => b.views - a.views),
    products: [...products.values()].sort((a, b) => b.sold - a.sold || b.carts - a.carts || b.views - a.views),
    troubles: troubles.sort((a, b) => b.n - a.n),
    fields: split((v) => (v.step < 4 && !v.contacted ? v.field : null)),
    out: [...out].sort((a, b) => b[1] - a[1]), contacts: [...contacts].sort((a, b) => b[1] - a[1]),
    heat,
    devices: split((v) => ({ mobile: "Téléphone", desktop: "Ordinateur", tablet: "Tablette" })[v.device] ?? v.device),
    systems: split((v) => v.os), browsers: split((v) => v.browser), langs: split((v) => (v.lang === "ar" ? "Arabe" : "Français")),
    cities: split((v) => v.city), countries: split((v) => (v.country && v.country !== "TN" ? v.country : null)),
    loyal: split((v) => (v.returning ? "Déjà venus" : "Première fois")),
    robots: [...robots.values()].sort((a, b) => b.hits - a.hits),
  };
}

export async function getStats(period: Period, source?: string) {
  const s = await compute(period, source);
  return { ...s, advice: advise(s) };
}

/* ------------------------------ Lire les chiffres à sa place ------------------------------ */

export type Advice = { tone: "good" | "bad" | "info"; title: string; text: string };
type Stats = Awaited<ReturnType<typeof compute>>;

const FIELDS: Record<string, string> = { stories: "Histoires de l'enfant", customerName: "Prénom et nom", phone: "Téléphone", governorate: "Gouvernorat", address: "Adresse", heroName: "Prénom de l'enfant", name: "Prénom", note: "Votre histoire", photo: "Photo", inside: "À colorier / en couleur", dedication: "Mot des parents" };
export const fieldName = (f: string) => FIELDS[f] ?? FIELDS[f.replace(/^(o|sm|f)-/, "")] ?? f;

/** Des phrases, seulement quand il y a assez de monde pour que ce soit vrai (pas de conclusion sur trois visites) */
function advise(s: Stats): Advice[] {
  const a: Advice[] = [], { total, last, funnel } = s, few = total.visitors < 30;
  if (few) a.push({ tone: "info", title: "Encore peu de monde", text: `${total.visitors} visiteur${total.visitors > 1 ? "s" : ""} sur cette période. Les conseils arrivent à partir de 30 : avant, un hasard ressemble à une règle.` });
  else {
    const steps = funnel.slice(1).map((f, i) => ({ from: funnel[i], to: f, keep: pct(f.n, funnel[i].n) })).filter((x) => x.from.n >= 15);
    // ouvrir un produit : beaucoup regardent seulement, c'est normal ; en dessous d'un quart, non
    const worst = steps.filter((x, i) => i > 0 || x.keep < 25).sort((x, y) => x.keep - y.keep)[0];
    const FIX: Record<string, string> = {
      "Ont ouvert un produit": "Elles voient la page d'arrivée et s'arrêtent là : montrez tout de suite ce que la pub promettait.",
      "L'ont mis au panier": "Regardez les produits les plus vus et peu choisis, plus bas : la couverture, le prix ou la photo demandée les arrête.",
      "Ont commencé la commande": "Elles choisissent puis s'arrêtent : souvent la livraison ou une question. Répondez vite sur WhatsApp.",
      "Ont commandé": "Elles commencent à remplir puis partent. Regardez « Le dernier champ touché », plus bas.",
    };
    if (worst && worst.keep < 60) a.push({ tone: "bad", title: `Le plus gros trou : « ${worst.to.label} »`, text: `Sur ${worst.from.n} personnes à l'étape d'avant, ${worst.to.n} continuent (${Math.round(worst.keep)} %). ${FIX[worst.to.label] ?? ""}` });
    if (total.bounced > 55) a.push({ tone: "bad", title: `${Math.round(total.bounced)} % repartent tout de suite`, text: "Moins de 10 secondes, une seule page. La pub promet peut-être autre chose que ce que la page montre." });
    const src = s.sources.filter((r) => r.visitors >= 15);
    const best = [...src].sort((x, y) => y.orders / y.visitors - x.orders / x.visitors)[0];
    if (best?.orders >= 2 && src.length > 1) a.push({ tone: "good", title: `${best.name} vend le mieux`, text: `${best.orders} commandes pour ${best.visitors} visiteurs (${pct(best.orders, best.visitors).toFixed(1)} %), soit ${formatPrice(best.money)}.` });
    const empty = src.find((r) => r.orders === 0 && r.visitors >= 150);
    if (empty) a.push({ tone: "bad", title: `${empty.name} amène du monde, mais ne vend pas`, text: `${empty.visitors} visiteurs, aucune commande sur cette période.` });
    const gem = s.products.find((p) => p.views >= 5 && p.views < 40 && p.carts / p.views > 0.25);
    if (gem) a.push({ tone: "good", title: `« ${gem.title} » plaît à ceux qui le voient`, text: `${gem.carts} mises au panier pour ${gem.views} vues. Montrez-le dans une pub ou un post.` });
    if (last.visitors >= 20) {
      const d = pct(total.visitors - last.visitors, last.visitors);
      if (Math.abs(d) >= 30) a.push({ tone: d > 0 ? "good" : "bad", title: `${d > 0 ? "+" : ""}${Math.round(d)} % de visiteurs`, text: `${total.visitors}, contre ${last.visitors} sur la période d'avant.` });
    }
  }
  const slow = s.pages.find((p) => p.ms > 4000 && p.views >= 5);
  if (slow) a.push({ tone: "bad", title: "Une page est lente à s'afficher", text: `${pageName(slow.path, s.titles)} : ${(slow.ms / 1000).toFixed(1)} s en moyenne. Au-dessus de 2,5 s, on perd du monde.` });
  const broken = s.troubles.filter((t) => t.type === "error").reduce((n, t) => n + t.n, 0);
  if (broken) a.push({ tone: "bad", title: `${broken} erreur${broken > 1 ? "s" : ""} technique${broken > 1 ? "s" : ""}`, text: "Le détail est dans « Là où ça bloque »." });
  return a.slice(0, 5);
}

/** « /histoires/mon-petit-dragon » → « Nunu apprend à voler » */
const PAGES: Record<string, string> = { "/": "Accueil", "/histoires": "Toutes les histoires", "/pack": "Packs", "/puzzle": "Puzzle", "/stickers": "Stickers", "/sur-mesure": "Histoire sur mesure", "/commande": "La commande", "/llms.txt": "Résumé pour les IA", "/llms-full.txt": "Résumé complet pour les IA", "/sitemap.xml": "Plan du site", "/catalogue.xml": "Catalogue", "/commande/merci": "Merci (commande reçue)", "/livraison": "Livraison et suivi", "/contact": "Contact", "/questions": "Questions", "/idees": "Idées cadeaux" };
export function pageName(path: string, titles: Map<string, string>): string {
  const [p, q] = path.split("?"), slug = /^\/histoires\/([\w-]+)$/.exec(p)?.[1], idea = /^\/idees\/([\w-]+)$/.exec(p)?.[1];
  const base = slug ? (titles.get(slug) ?? slug) : idea ? `Idée : ${idea.replace(/-/g, " ")}` : (PAGES[p] ?? p);
  const f = new URLSearchParams(q);
  return base + [f.get("theme"), f.get("pour"), f.get("lire") && "lecture"].filter(Boolean).map((x) => ` · ${x}`).join("");
}
