import "server-only";
import { db } from "./db";

/**
 * Le bot Telegram de la boutique : un message dans la poche pour chaque commande, et pour ce qui se passe avant
 * (article mis au panier, commande commencée, clic WhatsApp).
 * Il se branche dans Admin → Paramètres : on colle la clé donnée par @BotFather, le site trouve tout seul à qui écrire.
 * La clé reste dans la table des réglages : jamais dans le code, dans un journal ni dans le navigateur.
 */
const TOKEN_KEY = "telegramBotToken";
const CHAT_KEY = "telegramChat";
/** Une autre adresse seulement pour essayer le site sans déranger personne */
const API = process.env.TELEGRAM_API_URL || "https://api.telegram.org";
export const TELEGRAM_TEST = !!process.env.TELEGRAM_API_URL;

export type TelegramChat = { id: number; /** prénom de la personne prévenue */ name: string; /** nom du bot, sans @ */ bot: string };
export type TelegramButton = { text: string; url: string };

/** Un mot venu du dehors : sur une ligne, sans marque invisible, et sans balise */
export const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ")
    .replace(/[\u200b\u202a-\u202e\u2060-\u2069\ufeff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

type Reply<T> = { ok: true; result: T } | { ok: false; code: number };

async function call<T>(token: string, method: string, body: object = {}): Promise<Reply<T>> {
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) return { ok: true, result: json.result as T };
    console.error("[telegram]", method, res.status, String(json?.description ?? "").slice(0, 160));
    return { ok: false, code: res.status };
  } catch (e) {
    // jamais le message de l'erreur : il peut contenir l'adresse, donc la clé
    console.error("[telegram]", method, (e as Error).name);
    return { ok: false, code: 0 };
  }
}

const message = (chat: number, text: string, buttons: TelegramButton[], silent: boolean) => ({
  chat_id: chat,
  text: text.slice(0, 3900),
  parse_mode: "HTML",
  disable_notification: silent,
  link_preview_options: { is_disabled: true },
  ...(buttons.length ? { reply_markup: { inline_keyboard: [buttons] } } : {}),
});

async function read(): Promise<{ token: string; chat: TelegramChat } | null> {
  const rows = await db.setting.findMany({ where: { key: { in: [TOKEN_KEY, CHAT_KEY] } } });
  const token = rows.find((r) => r.key === TOKEN_KEY)?.value;
  const chat = rows.find((r) => r.key === CHAT_KEY)?.value;
  if (!token || !chat) return null;
  try {
    return { token, chat: JSON.parse(chat) as TelegramChat };
  } catch {
    return null;
  }
}

/** Pour l'admin : qui est prévenu. Jamais la clé. */
export const telegramChat = async () => (await read())?.chat ?? null;

/** Un message à la boutique (lignes déjà passées par esc). Ne lance jamais d'erreur. */
export async function tell(lines: (string | false | null | undefined)[], buttons: TelegramButton[] = [], { silent = false } = {}): Promise<boolean> {
  try {
    const t = await read();
    if (!t) return false;
    return (await call(t.token, "sendMessage", message(t.chat.id, lines.filter(Boolean).join("\n"), buttons, silent))).ok;
  } catch (e) {
    console.error("[telegram]", (e as Error).name);
    return false;
  }
}

type Update = { message?: { chat: { id: number; type: string; first_name?: string } } };

/**
 * Branche le bot : la clé marche, une seule personne lui a écrit, et un premier message lui arrive.
 * Deux personnes : on refuse, les commandes des clientes ne partent jamais chez un inconnu.
 */
export async function connectTelegram(token: string): Promise<{ ok: boolean; message: string }> {
  const me = await call<{ username: string }>(token, "getMe");
  if (!me.ok) return { ok: false, message: me.code ? "Telegram refuse cette clé. Recopiez-la en entier depuis @BotFather." : "Telegram ne répond pas. Réessayez dans un instant." };
  const bot = me.result.username;
  const updates = await call<Update[]>(token, "getUpdates", { allowed_updates: ["message"] });
  if (!updates.ok) return { ok: false, message: "Ce bot sert déjà à un autre site. Créez-en un nouveau dans @BotFather." };
  const people = new Map<number, string>();
  for (const u of updates.result) if (u.message?.chat.type === "private") people.set(u.message.chat.id, u.message.chat.first_name ?? "");
  if (!people.size) return { ok: false, message: `Ouvrez @${bot} dans Telegram, écrivez-lui « bonjour », puis réessayez ici.` };
  if (people.size > 1) return { ok: false, message: `Plusieurs personnes ont écrit à @${bot}. Créez un nouveau bot et soyez la seule personne à lui écrire.` };
  const [[id, name]] = people;
  const hello = message(id, "✅ <b>C'est branché</b>\nVos commandes arriveront ici, et ce qui se passe avant aussi : panier, commande commencée, clic WhatsApp.", [], false);
  if (!(await call(token, "sendMessage", hello)).ok) return { ok: false, message: "Le premier message n'est pas parti. Réessayez dans un instant." };
  const chat = JSON.stringify({ id, name: name.slice(0, 60), bot } satisfies TelegramChat);
  await db.$transaction([
    db.setting.upsert({ where: { key: TOKEN_KEY }, create: { key: TOKEN_KEY, value: token }, update: { value: token } }),
    db.setting.upsert({ where: { key: CHAT_KEY }, create: { key: CHAT_KEY, value: chat }, update: { value: chat } }),
  ]);
  return { ok: true, message: `C'est branché : ${name || "vous"} vient de recevoir un premier message.` };
}

export const disconnectTelegram = () => db.setting.deleteMany({ where: { key: { in: [TOKEN_KEY, CHAT_KEY] } } });
