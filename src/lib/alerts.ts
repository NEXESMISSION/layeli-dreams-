import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { db } from "./db";
import { prettyPhone, whatsappLink } from "./format";
import { SITE_URL } from "./site";
import { esc, tell } from "./telegram";
import { push, pushKey, type Device } from "./web-push";

/**
 * L'alerte de l'équipe dès qu'une commande arrive : sur les téléphones qui l'ont activée, et sur Telegram (src/lib/telegram.ts).
 * Un téléphone qui les a activées (Admin → Activer) = une ligne « alerte.… » dans la table des réglages.
 */
type Row = Device & { userId: string; /** sa session du moment (User.tokenVersion) */ v: number; /** la signature du site ce jour-là */ key: string };

export type Alert = {
  /** « Nouvelle commande » */
  what: string;
  /** « 67,900 DT » */
  detail?: string;
  body: string;
  /** La page de l'admin qui s'ouvre quand on touche l'alerte */
  url: string;
  /** Deux alertes du même nom n'en font qu'une */
  tag: string;
  /** Telegram seulement : le dessin devant le titre, le numéro de la cliente (et son bouton WhatsApp), d'où elle vient */
  icon: string;
  phone?: string;
  from?: string;
};

const PREFIX = "alerte.";
export const DEVICE_COOKIE = "ld_alerte";
export const rowKey = (endpoint: string) => PREFIX + createHash("sha256").update(endpoint).digest("hex").slice(0, 40);

async function devices(): Promise<Row[]> {
  const rows = await db.setting.findMany({ where: { key: { startsWith: PREFIX } } });
  return rows.flatMap((r) => {
    try {
      const d = JSON.parse(r.value) as Row;
      return d.key === pushKey() ? [d] : [];
    } catch {
      return []; // une ligne abîmée ne prive pas les autres téléphones
    }
  });
}

/** Combien d'appareils préviennent cette personne */
export const countDevices = async (userId: string) => (await devices()).filter((d) => d.userId === userId).length;

/** Ce téléphone recevra les alertes. Refait à chaque ouverture de l'admin : elles ne s'arrêtent jamais toutes seules. */
export async function addDevice(userId: string, { endpoint, p256dh, auth }: Device) {
  const { tokenVersion } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { tokenVersion: true } });
  const key = rowKey(endpoint);
  const value = JSON.stringify({ endpoint, p256dh, auth, userId, v: tokenVersion, key: pushKey() } satisfies Row);
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

/** Jamais une autre ligne des réglages, même si le cookie est trafiqué */
export async function removeDevice(key: string) {
  if (key.startsWith(PREFIX)) await db.setting.deleteMany({ where: { key } });
}

export async function alertDevice(d: Device, a: Omit<Alert, "icon">, waiting = 0) {
  const text = { title: a.detail ? `${a.what} · ${a.detail}` : a.what, body: a.body.slice(0, 400), url: a.url, tag: a.tag, waiting };
  const result = await push(d, JSON.stringify(text));
  if (result === "gone") await removeDevice(rowKey(d.endpoint));
  return result;
}

function alertTelegram(a: Alert) {
  const title = `${a.icon} <b>${esc(a.detail ? `${a.what} · ${a.detail}` : a.what)}</b>`;
  const buttons = [{ text: "Voir dans l'admin", url: `${SITE_URL}${a.url}` }];
  if (a.phone) buttons.push({ text: "WhatsApp", url: whatsappLink(a.phone) });
  return tell([title, ...a.body.split("\n").map(esc), a.phone && `☎️ ${esc(prettyPhone(a.phone))}`, a.from && `📣 ${esc(a.from)}`], buttons);
}

/**
 * Une alerte ratée ne gêne jamais une commande. Telegram part tout de suite et la cliente l'attend 1,2 seconde au plus :
 * laissé entièrement pour après la réponse, il arrive que l'hébergeur s'endorme avant de l'envoyer. Les téléphones, eux, partent après.
 */
export async function alertTeam(a: Alert) {
  const telegram = alertTelegram(a);
  after(() => telegram);
  after(async () => {
    try {
      const list = await devices();
      if (!list.length) return;
      const [team, orders, messages, requests] = await Promise.all([
        db.user.findMany({ where: { id: { in: list.map((d) => d.userId) }, active: true }, select: { id: true, tokenVersion: true } }),
        db.order.count({ where: { status: "new" } }),
        db.message.count({ where: { read: false } }),
        db.customRequest.count({ where: { status: "new" } }),
      ]);
      const session = new Map(team.map((u) => [u.id, u.tokenVersion]));
      // mot de passe changé depuis : cet appareil sait qu'une commande est arrivée, sans le nom de la cliente, jusqu'à sa prochaine connexion
      const discreet: Alert = { ...a, detail: undefined, body: "Ouvrez l'admin pour la voir." };
      await Promise.all(
        list
          .filter((d) => session.has(d.userId)) // un compte désactivé ne reçoit plus rien
          .map((d) => alertDevice(d, session.get(d.userId) === d.v ? a : discreet, orders + messages + requests)),
      );
    } catch (e) {
      console.error("[alertes]", e);
    }
  });
  await Promise.race([telegram, new Promise((r) => setTimeout(r, 1200))]);
}
