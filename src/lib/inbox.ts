import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { esc, tell } from "./telegram";

/**
 * Les messages Messenger et Instagram de la boutique, reçus de Meta à la seconde.
 * Le site les garde et prévient sur Telegram. Il ne répond jamais : la réponse part de l'ordinateur de la boutique.
 */
const PAGE_ID = process.env.META_PAGE_ID || "946272605240745";
/** Une cliente qui écrit cinq lignes de suite ne fait sonner le téléphone qu'une fois */
const QUIET = 5 * 60_000;

type Attachment = { type?: string; payload?: { url?: string } };
type Event = {
  sender?: { id?: string };
  recipient?: { id?: string };
  timestamp?: number;
  message?: { mid?: string; text?: string; is_echo?: boolean; app_id?: number | string; is_deleted?: boolean; attachments?: Attachment[] };
  postback?: { mid?: string; title?: string };
};
export type Hook = { object?: string; entry?: { id?: string; messaging?: Event[] }[] };

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Le message vient bien de Meta : signé avec la clé secrète de notre application */
export function signed(body: string, signature: string | null) {
  const secret = process.env.META_APP_SECRET;
  return !!secret && !!signature && same(signature, `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`);
}

export const rightWord = (word: string | null) => !!process.env.META_VERIFY_TOKEN && !!word && same(word, process.env.META_VERIFY_TOKEN);

type Ring = { id: string; platform: string; text: string };

async function keep(e: Event, platform: string): Promise<Ring | null> {
  const m = e.message;
  const mid = m?.mid ?? e.postback?.mid;
  const fromClient = !m?.is_echo;
  const id = fromClient ? e.sender?.id : e.recipient?.id;
  if (!mid || !id || !/^\d{5,30}$/.test(id)) return null; // lu, en train d'écrire, réaction… : rien à garder
  if (m?.is_deleted) {
    // la cliente l'a retiré : on ne le garde pas non plus
    await db.inboxMessage.updateMany({ where: { mid }, data: { text: "", media: [] } });
    return null;
  }
  const at = new Date(e.timestamp && Math.abs(Date.now() - e.timestamp) < 7 * 86_400_000 ? e.timestamp : Date.now());
  const text = (m?.text ?? e.postback?.title ?? "").slice(0, 4000);
  const media = (m?.attachments ?? []).slice(0, 20).map((a) => ({ type: String(a.type ?? "file").slice(0, 20), url: String(a.payload?.url ?? "").slice(0, 2000) }));

  await db.inboxChat.createMany({ data: [{ id, platform }], skipDuplicates: true });
  // Meta envoie parfois deux fois le même message
  const { count } = await db.inboxMessage.createMany({ data: [{ mid, chatId: id, fromClient, text, media, at }], skipDuplicates: true });
  if (!count) return null;
  // une ligne envoyée par notre propre programme : il note lui-même où il en est
  if (!fromClient && m?.app_id && String(m.app_id) === process.env.META_APP_ID) return null;
  const last = fromClient ? "lastClientAt" : "lastShopAt";
  await db.inboxChat.updateMany({ where: { id, OR: [{ [last]: null }, { [last]: { lt: at } }] }, data: { [last]: at, ...(fromClient ? { tries: 0 } : {}) } });
  if (!fromClient) return null;
  const now = new Date();
  const ring = await db.inboxChat.updateMany({ where: { id, OR: [{ alertAt: null }, { alertAt: { lt: new Date(now.getTime() - QUIET) } }] }, data: { alertAt: now } });
  if (!ring.count) return null;
  const photos = media.filter((x) => x.type === "image").length, voices = media.filter((x) => x.type === "audio").length;
  return { id, platform, text: [text, photos && `📷 ${photos} photo${photos > 1 ? "s" : ""}`, voices && "🎤 message vocal"].filter(Boolean).join(" · ") || "(sans texte)" };
}

/** Garde tout, puis rend les personnes à annoncer. Une erreur remonte : Meta renverra les messages. */
export async function receive(hook: Hook): Promise<Ring[]> {
  const platform = hook.object === "page" ? "messenger" : hook.object === "instagram" ? "instagram" : null;
  if (!platform) return [];
  const ours = platform === "messenger" ? PAGE_ID : process.env.META_IG_ID;
  const rings: Ring[] = [];
  for (const entry of hook.entry ?? []) {
    if (!ours || entry.id !== ours) continue; // jamais les messages d'une autre page
    for (const e of entry.messaging ?? []) {
      const r = await keep(e, platform);
      if (r) rings.push(r);
    }
  }
  return rings;
}

export async function announce(rings: Ring[]) {
  for (const r of rings) {
    const chat = await db.inboxChat.findUnique({ where: { id: r.id }, select: { name: true, ownerOnly: true } });
    await tell(
      [`💬 <b>${esc(chat?.name ?? "Nouveau message")} · ${r.platform === "instagram" ? "Instagram" : "Messenger"}</b>`, esc(r.text.slice(0, 300)), chat?.ownerOnly && "👉 C'est vous qui répondez à cette personne."],
      [{ text: "Ouvrir les messages", url: `https://business.facebook.com/latest/inbox/all?asset_id=${PAGE_ID}` }],
    );
  }
}
