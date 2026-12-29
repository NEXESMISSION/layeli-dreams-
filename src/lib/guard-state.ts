import "server-only";
import { cache } from "react";
import { db } from "./db";
import { LIMITS, LOGIN_DAY, tunisDay } from "./guard";
import { strangeOrders } from "./guard-orders";
import { SITE_URL } from "./site";
import { NOT_OURS, REAL_VISIT } from "./sources";
import { isPrivate } from "./storage";
import { telegramChat } from "./telegram";

/** ok : rien à faire · watch : à regarder · bad : à régler maintenant · unknown : pas pu vérifier (jamais montré comme « bon ») */
export type Tone = "ok" | "watch" | "bad" | "unknown";
export type Check = { id: string; name: string; tone: Tone; text: string; /** quoi faire */ todo?: string; href?: string; go?: string };

const DAY = 86_400_000;
const s = (n: number) => (n > 1 ? "s" : "");
const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} et ${a.at(-1)}` : (a[0] ?? ""));

async function admin(): Promise<Omit<Check, "id" | "name">> {
  const day = tunisDay(), week = tunisDay(new Date(Date.now() - 6 * DAY));
  const rows = await db.guard.findMany({ where: { kind: "login_fail", day: { gte: week } }, select: { day: true, count: true } });
  const today = rows.filter((r) => r.day === day), n = today.reduce((x, r) => x + r.count, 0), all = rows.reduce((x, r) => x + r.count, 0);
  const todo = "Si ce n'est pas vous ni l'équipe, changez votre mot de passe.", link = { href: "/admin/compte", go: "Changer mon mot de passe" };
  if (n >= LOGIN_DAY || today.some((r) => r.count >= LIMITS.login_fail!)) return { tone: "bad", text: `${n} mauvais mot${s(n)} de passe aujourd'hui.`, todo, ...link };
  if (rows.some((r) => r.count >= LIMITS.login_fail!)) return { tone: "watch", text: `${all} mauvais mots de passe cette semaine, plus rien aujourd'hui.`, todo, ...link };
  return { tone: "ok", text: all ? `${all} mauvais mot${s(all)} de passe en 7 jours : une simple erreur.` : "Personne n'a essayé d'entrer en 7 jours." };
}

async function team(): Promise<Omit<Check, "id" | "name">> {
  const users = await db.user.findMany({ where: { active: true }, select: { name: true, role: true, lastLoginAt: true, createdAt: true } });
  const admins = users.filter((u) => u.role === "admin").length;
  const sleeping = users.filter((u) => +(u.lastLoginAt ?? u.createdAt) < Date.now() - 60 * DAY).map((u) => u.name);
  const text = `${users.length} compte${s(users.length)} ouvert${s(users.length)}, dont ${admins} administrateur${s(admins)}.`;
  if (sleeping.length) return { tone: "watch", text: `${list(sleeping)} : pas venu${s(sleeping.length)} depuis plus de deux mois.`, todo: "Un compte qui ne sert plus est une porte ouverte : désactivez-le.", href: "/admin/equipe", go: "Voir l'équipe" };
  return { tone: "ok", text };
}

async function orders(): Promise<Omit<Check, "id" | "name">> {
  const strange = await strangeOrders();
  if (!strange.length) return { tone: "ok", text: "Aucune commande bizarre à vérifier." };
  const first = strange[0].orders;
  return {
    tone: "watch",
    text: strange.length > 1 ? `${strange.length} téléphones ont commandé plusieurs fois, avec des numéros différents.` : `${list(first.map((o) => `${o.code} (${o.customerName})`))} : passées depuis le même téléphone, avec des numéros différents.`,
    todo: "Appelez avant de préparer. Une fois confirmée ou annulée, elle disparaît d'ici.",
    href: "/admin/commandes?statut=new",
    go: "Voir les commandes",
  };
}

async function photos(): Promise<Omit<Check, "id" | "name">> {
  const closed = await isPrivate("uploads");
  if (closed === null) return { tone: "unknown", text: "Le stockage n'a pas répondu." };
  return closed ? { tone: "ok", text: "Seule l'équipe peut les ouvrir, après connexion." } : { tone: "bad", text: "Le dossier des photos est ouvert à tous.", todo: "Dans Supabase → Storage → customer-photos, remettez-le en privé tout de suite." };
}

async function data(): Promise<Omit<Check, "id" | "name">> {
  const open = await db.$queryRaw<{ name: string }[]>`
    select c.relname::text as name from pg_class c
    where c.relnamespace = current_schema()::regnamespace and c.relkind = 'r'
      and (not c.relrowsecurity or exists (select 1 from pg_roles r where r.rolname in ('anon', 'authenticated') and has_table_privilege(r.oid, c.oid, 'select')))`;
  return open.length
    ? { tone: "bad", text: `${open.length} table${s(open.length)} mal fermée${s(open.length)} : ${list(open.slice(0, 4).map((o) => o.name))}.`, todo: "Il faut relancer la fermeture de la base (npm run db:secure)." }
    : { tone: "ok", text: "Commandes, téléphones et comptes : fermés au public." };
}

async function errors(): Promise<Omit<Check, "id" | "name">> {
  const rows = await db.hit.findMany({ where: { type: "error", at: { gt: new Date(Date.now() - DAY) }, visit: REAL_VISIT }, select: { name: true, path: true, visitId: true }, take: 2000 });
  const ours = rows.filter((r) => !NOT_OURS.test(r.name ?? "")), people = new Set(ours.map((r) => r.visitId)).size;
  if (!people) return { tone: "ok", text: "Aucune erreur vue par une visiteuse en 24 heures." };
  const where = [...Map.groupBy(ours, (r) => r.path)].sort((a, b) => b[1].length - a[1].length)[0][0];
  return { tone: people >= 5 ? "bad" : "watch", text: `${people} visiteuse${s(people)} ${people > 1 ? "ont" : "a"} eu une erreur en 24 heures, surtout sur ${where}.`, todo: "Ouvrez cette page sur votre téléphone. Si elle ne marche pas, demandez à Claude de la réparer.", href: "/admin/visiteurs?p=1", go: "Voir le détail" };
}

async function floods(): Promise<Omit<Check, "id" | "name">> {
  const day = tunisDay(), week = tunisDay(new Date(Date.now() - 6 * DAY));
  const rows = await db.guard.findMany({ where: { kind: { in: ["track", "upload", "flood"] }, day: { gte: week } }, select: { kind: true, day: true, count: true } });
  const over = rows.filter((r) => r.count >= (LIMITS[r.kind as "track"] ?? 1));
  if (!over.length) return { tone: "ok", text: "Personne n'a abusé des formulaires en 7 jours." };
  const what = { track: "codes de commande devinés", upload: "trop de photos envoyées", flood: "trop de formulaires envoyés" };
  return { tone: over.some((r) => r.day === day) ? "bad" : "watch", text: `En 7 jours : ${list([...new Set(over.map((r) => what[r.kind as "track"]))])}. Le site a arrêté l'appareil.`, todo: "Regardez s'il y a de fausses commandes ou de faux messages.", href: "/admin/commandes?statut=new", go: "Voir les commandes" };
}

async function probes(): Promise<Omit<Check, "id" | "name">> {
  const r = await db.guard.aggregate({ where: { kind: { in: ["probe", "robot"] }, day: { gte: tunisDay(new Date(Date.now() - 6 * DAY)) } }, _sum: { count: true }, _count: { _all: true } });
  const n = r._sum.count ?? 0;
  return { tone: "ok", text: n ? `${n} essai${s(n)} de ${r._count._all} robot${s(r._count._all)} en 7 jours. C'est normal, tous les sites en reçoivent : ils n'ont rien trouvé.` : "Aucun robot n'a cherché de faille en 7 jours." };
}

async function alerts(): Promise<Omit<Check, "id" | "name">> {
  const chat = await telegramChat();
  return chat ? { tone: "ok", text: `${chat.name} est prévenu sur Telegram.` } : { tone: "bad", text: "Telegram n'est pas branché : vous ne serez pas prévenu.", href: "/admin/parametres", go: "Brancher Telegram" };
}

/** Le nom de domaine : perdu, tout s'arrête. La date vient du registre des .com, demandée une fois par jour. */
async function domain(): Promise<Omit<Check, "id" | "name">> {
  const name = new URL(SITE_URL).hostname.replace(/^www\./, "");
  const unknown = { tone: "unknown", text: "Le registre des noms de domaine n'a pas répondu." } as const;
  if (!name.endsWith(".com")) return unknown;
  const res = await fetch(`https://rdap.verisign.com/com/v1/domain/${name}`, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(5000) });
  const end = res.ok ? ((await res.json()) as { events?: { eventAction: string; eventDate: string }[] }).events?.find((e) => e.eventAction === "expiration")?.eventDate : undefined;
  if (!end) return unknown;
  const left = Math.ceil((+new Date(end) - Date.now()) / DAY), date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Tunis" }).format(new Date(end));
  return left > 45
    ? { tone: "ok", text: `${name} est à vous jusqu'au ${date}.` }
    : { tone: left > 14 ? "watch" : "bad", text: `${name} se termine le ${date} : ${left > 0 ? `encore ${left} jour${s(left)}` : "c'est passé"}.`, todo: "Renouvelez-le là où vous l'avez acheté. Sans lui, le site disparaît." };
}

const CHECKS: [string, string, () => Promise<Omit<Check, "id" | "name">>][] = [
  ["admin", "L'entrée de l'admin", admin],
  ["commandes", "Les commandes", orders],
  ["photos", "Les photos des enfants", photos],
  ["donnees", "Les données des clientes", data],
  ["equipe", "Les comptes de l'équipe", team],
  ["erreurs", "Les pannes du site", errors],
  ["abus", "Les abus", floods],
  ["domaine", "Le nom de domaine", domain],
  ["alertes", "Vos alertes", alerts],
  ["robots", "Les robots", probes],
];
const ORDER: Tone[] = ["bad", "watch", "unknown", "ok"];

/** Tout vérifier, maintenant. Une vérification qui rate se dit « pas pu vérifier ». */
export const getGuard = cache(async () => {
  const checks = await Promise.all(
    CHECKS.map(async ([id, name, run]): Promise<Check> => {
      try {
        return { id, name, ...(await run()) };
      } catch (e) {
        console.error("[garde]", id, (e as Error).name);
        return { id, name, tone: "unknown", text: "Cette vérification n'a pas marché." };
      }
    }),
  );
  checks.sort((a, b) => ORDER.indexOf(a.tone) - ORDER.indexOf(b.tone));
  const n = (t: Tone) => checks.filter((c) => c.tone === t).length;
  return { checks, tone: ORDER.find((t) => n(t))!, bad: n("bad"), watch: n("watch"), unknown: n("unknown") };
});

export const verdict = (g: { tone: Tone; bad: number; watch: number; unknown: number }) =>
  g.tone === "bad" ? `${g.bad} problème${s(g.bad)} à régler` : g.tone === "watch" ? `${g.watch} chose${s(g.watch)} à regarder` : g.tone === "unknown" ? "Pas pu tout vérifier" : "Tout va bien";
