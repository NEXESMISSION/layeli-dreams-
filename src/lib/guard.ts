import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { db } from "./db";
import { clientIp, rateLimit } from "./rate-limit";
import { SITE_URL } from "./site";
import { esc, tell } from "./telegram";
import { readAgent, readCity } from "./visits";

/**
 * La mémoire de la sécurité : connexions ratées, robots qui cherchent une faille, codes de commande devinés, changements dans l'équipe…
 * Une ligne par jour, par chose et par appareil : une attaque de mille essais tient en une ligne.
 * L'adresse internet n'est jamais gardée : seulement une empreinte faite avec la clé secrète du site, impossible à remonter.
 */
export type GuardKind = "login_fail" | "login_block" | "login_ok" | "admin" | "probe" | "track" | "upload" | "flood" | "robot";

export const tunisDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(d);
const PAGE = [{ text: "Voir la sécurité", url: `${SITE_URL}/admin/securite` }];
/** Un seul appareil : à partir de combien de fois on prévient. Une cliente qui se trompe deux fois ne dérange personne. */
export const LIMITS: Partial<Record<GuardKind, number>> = { login_fail: 5, login_block: 1, track: 8, upload: 1, flood: 1 };
/** Beaucoup d'appareils à la fois : autant de mots de passe ratés dans la journée, tous ensemble */
export const LOGIN_DAY = 30;

const ALERTS: Partial<Record<GuardKind, [string, string]>> = {
  login_fail: ["Quelqu'un essaie d'entrer dans l'admin", "Plusieurs mauvais mots de passe depuis le même appareil. Si ce n'est pas vous ni l'équipe, changez votre mot de passe."],
  login_block: ["Connexion à l'admin bloquée", "Trop d'essais depuis le même appareil : le site l'a bloqué un quart d'heure."],
  track: ["Quelqu'un devine des codes de commande", "Beaucoup de codes faux sur la page de suivi, depuis le même appareil. Il n'a rien vu : il faut aussi le bon téléphone."],
  upload: ["Trop de photos envoyées d'un coup", "Un appareil a envoyé plus de 200 photos en 10 minutes : le site l'a arrêté."],
  flood: ["Trop de formulaires envoyés d'un coup", "Un appareil a envoyé trop de commandes ou de messages : le site l'a arrêté. Regardez s'il y a de fausses commandes."],
};

/** Vrai la première fois seulement, ce jour-là */
export async function once(key: string): Promise<boolean> {
  return (await db.guard.createMany({ data: [{ day: tunisDay(), kind: "alert", who: key.slice(0, 80) }], skipDuplicates: true })).count === 1;
}

/** Dix messages de sécurité par jour au plus : une attaque ne doit pas noyer les commandes dans Telegram */
export async function warn(key: string, title: string, lines: (string | false | null | undefined)[]) {
  if ((await db.guard.count({ where: { day: tunisDay(), kind: "alert", who: { startsWith: "msg:" } } })) >= 10) return;
  if (!(await once(`msg:${key}`))) return;
  await tell([`🛡️ <b>${esc(title)}</b>`, ...lines.map((l) => l && esc(l))], PAGE);
}

const where = (place: string | null, device: string | null) => [place && `📍 ${place}`, device && `📱 ${device}`].filter(Boolean).join("   ");

/** Ce navigateur s'est-il déjà connecté à ce compte ? Il garde une marque que seul le site sait fabriquer. */
export async function knownDevice(userId: string): Promise<boolean> {
  const jar = await cookies(), name = "ld_appareil";
  const mark = createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`appareil ${userId}`).digest("hex").slice(0, 32);
  const marks = (jar.get(name)?.value ?? "").split(".").filter((m) => /^[0-9a-f]{32}$/.test(m));
  jar.set(name, [mark, ...marks.filter((m) => m !== mark)].slice(0, 6).join("."), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: 365 * 86_400 });
  return marks.includes(mark);
}

type Note = {
  detail?: string;
  /** chaque fois compte, avec sa propre ligne (un changement fait par l'équipe) */
  each?: boolean;
  /** connexion depuis un appareil jamais vu pour ce compte */
  fresh?: boolean;
  /** prévenir tout de suite sur Telegram : [titre, texte] */
  alert?: [string, string];
};

/** Retient ce qui vient de se passer, après la réponse. Ne gêne jamais la page et ne lance jamais d'erreur. */
export async function note(kind: GuardKind, n: Note = {}) {
  try {
    const h = await headers(), ip = await clientIp();
    const who = createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`garde ${ip}`).digest("hex").slice(0, 12);
    // au-delà, on sait déjà : la base n'est pas dérangée pour chaque essai
    if (!n.each && (!rateLimit(`garde:${kind}:${who}`, 60, 10 * 60_000).ok || !rateLimit(`garde:${kind}`, 300, 60_000).ok)) return;
    const country = h.get("x-vercel-ip-country")?.slice(0, 2) || null, place = [readCity(h), country].filter(Boolean).join(", ") || null;
    const a = readAgent(h.get("user-agent") ?? ""), device = `${a.os} · ${a.browser}`;
    const detail = n.detail?.replace(/[^\p{L}\p{N}\p{P}\p{S} ]/gu, "").slice(0, 160) || null;
    after(async () => {
      try {
        await write(kind, { who, place, device, detail }, n);
      } catch (e) {
        console.error("[garde]", (e as Error).name);
      }
    });
  } catch (e) {
    console.error("[garde]", (e as Error).name);
  }
}

type Seen = { who: string; place: string | null; device: string; detail: string | null };

async function write(kind: GuardKind, s: Seen, n: Note) {
  const day = tunisDay(), who = n.each ? `${s.who}-${randomUUID().slice(0, 8)}` : kind === "login_ok" ? `${s.who}-${s.detail}`.slice(0, 80) : s.who;
  const more = { lastAt: new Date(), place: s.place, device: s.device, detail: s.detail };
  const row = await db.guard.upsert({ where: { day_kind_who: { day, kind, who } }, create: { day, kind, who, ...more }, update: { ...more, count: { increment: 1 } } });

  if (n.alert) await warn(`${kind}:${who}`, n.alert[0], [n.alert[1], where(s.place, s.device)]);
  if (n.fresh) await warn(`${kind}:${who}`, `Nouvelle connexion : ${s.detail}`, [where(s.place, s.device), "C'était vous ou l'équipe ? Alors tout va bien. Sinon, changez le mot de passe tout de suite."]);
  const limit = LIMITS[kind], text = ALERTS[kind];
  if (limit && text && row.count >= limit) await warn(`${kind}:${who}`, text[0], [text[1], where(s.place, s.device)]);
  if (kind === "login_fail") {
    const all = await db.guard.aggregate({ where: { day, kind }, _sum: { count: true } });
    if ((all._sum.count ?? 0) >= LOGIN_DAY) await warn("login_fail:tous", "Beaucoup de mauvais mots de passe aujourd'hui", ["Ils viennent de plusieurs appareils : c'est sûrement un robot. Un mot de passe long suffit à l'arrêter."]);
  }
}

