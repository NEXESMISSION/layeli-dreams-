"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { ORDER_STATUSES, STATUS_LABELS, GOVERNORATES, type OrderStatus } from "@/lib/constants";
import { firstErrors, tnPhone } from "@/lib/validation";
import { dtToMillimes, slugify } from "@/lib/format";
import { publicMediaUrl, removeFiles, saveFile, sniffImage } from "@/lib/storage";
import { COURIER_TOKEN_KEY, META_CAPI_TOKEN_KEY, saveSettings } from "@/lib/settings";
import { allPublicUrls, pingIndexNow, storyUrls } from "@/lib/indexnow";
import { createCourierShipment, fetchCourierStatus } from "@/lib/courier";
import { DEVICE_COOKIE, removeDevice } from "@/lib/alerts";
import { knownDevice, note } from "@/lib/guard";
import { tryMeta } from "@/lib/meta-capi";
import { connectTelegram, disconnectTelegram, tell } from "@/lib/telegram";

export type ActionState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/* ================================ Connexion ================================ */

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const ip = await clientIp();
  const key = `login:${ip}:${email}`;

  const rl = rateLimit(key, 5, 15 * 60_000);
  const rlIp = rateLimit(`login-ip:${ip}`, 30, 15 * 60_000);
  if (!rl.ok || !rlIp.ok) {
    await note("login_block");
    return { ok: false, message: `Trop de tentatives. Réessayez dans ${Math.ceil(Math.max(rl.retryAfterSec, rlIp.retryAfterSec) / 60)} min.` };
  }
  if (!email || !password) return { ok: false, message: "Email et mot de passe obligatoires." };

  const user = await db.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid || !user.active) {
    // jamais ce qui a été tapé : c'est parfois un mot de passe dans la mauvaise case
    await note("login_fail", { detail: !user ? "un compte qui n'existe pas" : user.active ? `compte de ${user.name}` : `compte désactivé de ${user.name}` });
    return { ok: false, message: "Email ou mot de passe incorrect." };
  }

  resetRateLimit(key);
  await note("login_ok", { detail: user.name, fresh: !(await knownDevice(user.id)) });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user);

  const next = str(fd, "next");
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logout() {
  // déconnectée : cet appareil ne reçoit plus d'alerte, jusqu'à sa prochaine connexion
  const device = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (device) await removeDevice(device);
  await destroySession();
  redirect("/admin/login");
}

/* ================================ Commandes ================================ */

async function logEvent(orderId: string, userId: string, type: string, message: string, status?: string) {
  await db.orderEvent.create({ data: { orderId, userId, type, message, status } });
}

export async function updateOrderStatus(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const status = str(fd, "status") as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) return;
  const order = await db.order.findUnique({ where: { id } });
  if (!order || order.status === status) return;
  await db.order.update({ where: { id }, data: { status } });
  await logEvent(id, user.id, "status", `${STATUS_LABELS[order.status as OrderStatus] ?? order.status} → ${STATUS_LABELS[status]}`, status);
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin", "layout");
}

export async function addOrderNote(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const note = str(fd, "note").slice(0, 1000);
  if (!note) return;
  await logEvent(id, user.id, "note", note);
  revalidatePath(`/admin/commandes/${id}`);
}

export async function assignOrder(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const assigneeId = str(fd, "assignedToId") || null;
  const assignee = assigneeId ? await db.user.findUnique({ where: { id: assigneeId } }) : null;
  await db.order.update({ where: { id }, data: { assignedToId: assignee?.id ?? null } });
  await logEvent(id, user.id, "assign", assignee ? `Assignée à ${assignee.name}` : "Plus assignée");
  revalidatePath(`/admin/commandes/${id}`);
}

/** Un montant en dinars : un nombre seul. « 8 DT » ou « 39 900 » serait enregistré à 0 sans rien dire. */
const money = z.string().trim().regex(/^\d{1,4}([.,]\d{1,3})?$/, "Un nombre seul, par exemple 39,900");

const percent = z.string().trim().regex(/^([0-5]?\d|60)$/, "Un nombre de 0 à 60");

const orderDetailsSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  phone: tnPhone,
  phone2: z.string().trim().optional().transform((v) => v || undefined),
  email: z.string().trim().max(120).optional().transform((v) => v || undefined),
  governorate: z.enum(GOVERNORATES),
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(3).max(250),
  notes: z.string().trim().max(500).optional().transform((v) => v || undefined),
  deliveryFee: money,
});

export async function updateOrderDetails(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const parsed = orderDetailsSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error), message: "Vérifiez les champs." };
  const order = await db.order.findUnique({ where: { id } });
  if (!order) return { ok: false, message: "Commande introuvable." };
  const { deliveryFee: feeRaw, ...d } = parsed.data;
  const deliveryFee = dtToMillimes(feeRaw);
  await db.order.update({
    where: { id },
    data: {
      ...d,
      phone2: d.phone2 ?? null,
      email: d.email ?? null,
      notes: d.notes ?? null,
      deliveryFee,
      total: order.subtotal + deliveryFee,
    },
  });
  await logEvent(id, user.id, "note", "Coordonnées du client modifiées");
  revalidatePath(`/admin/commandes/${id}`);
  return { ok: true, message: "Enregistré." };
}

export async function saveTracking(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const trackingNumber = str(fd, "trackingNumber").slice(0, 80) || null;
  const courierName = str(fd, "courierName").slice(0, 60) || null;
  const order = await db.order.findUnique({ where: { id } });
  if (!order) return;
  await db.order.update({ where: { id }, data: { trackingNumber, courierName } });
  if (trackingNumber && trackingNumber !== order.trackingNumber) {
    await logEvent(id, user.id, "courier", `N° de suivi ${courierName ? `${courierName} ` : ""}: ${trackingNumber}`);
    if (["new", "confirmed", "preview", "in_production", "ready"].includes(order.status)) {
      await db.order.update({ where: { id }, data: { status: "shipped" } });
      await logEvent(id, user.id, "status", `${STATUS_LABELS[order.status as OrderStatus]} → ${STATUS_LABELS.shipped}`, "shipped");
    }
  }
  revalidatePath(`/admin/commandes/${id}`);
}

export async function sendOrderToCourier(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const order = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return { ok: false, message: "Commande introuvable." };
  if (order.trackingNumber) return { ok: false, message: "Cette commande a déjà un numéro de suivi." };

  const r = await createCourierShipment(order);
  if (!r.ok) {
    await logEvent(id, user.id, "courier", `Échec d'envoi au livreur : ${r.error}`);
    revalidatePath(`/admin/commandes/${id}`);
    return { ok: false, message: r.error };
  }
  await db.order.update({
    where: { id },
    data: { trackingNumber: r.trackingNumber, status: "shipped", courierSyncedAt: new Date() },
  });
  await logEvent(id, user.id, "courier", `Colis créé chez le livreur · suivi ${r.trackingNumber}`);
  if (order.status !== "shipped") {
    await logEvent(id, user.id, "status", `${STATUS_LABELS[order.status as OrderStatus]} → ${STATUS_LABELS.shipped}`, "shipped");
  }
  revalidatePath(`/admin/commandes/${id}`);
  return { ok: true, message: `Envoyé ! N° de suivi : ${r.trackingNumber}` };
}

export async function syncCourierStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd, "orderId");
  const order = await db.order.findUnique({ where: { id } });
  if (!order?.trackingNumber) return { ok: false, message: "Pas de numéro de suivi." };
  const r = await fetchCourierStatus(order.trackingNumber);
  if (!r.ok) return { ok: false, message: r.error };
  await db.order.update({ where: { id }, data: { courierStatus: r.status, courierSyncedAt: new Date() } });
  if (r.status !== order.courierStatus) await logEvent(id, user.id, "courier", `Statut livreur : ${r.status}`);
  if (r.delivered && order.status !== "delivered") {
    await db.order.update({ where: { id }, data: { status: "delivered" } });
    await logEvent(id, user.id, "status", `${STATUS_LABELS[order.status as OrderStatus]} → ${STATUS_LABELS.delivered}`, "delivered");
  }
  revalidatePath(`/admin/commandes/${id}`);
  return { ok: true, message: `Statut livreur : ${r.status}` };
}

export async function deleteOrder(fd: FormData) {
  const me = await requireUser({ admin: true });
  const id = str(fd, "orderId");
  const photos = await db.upload.findMany({ where: { orderItem: { orderId: id } }, select: { id: true, fileName: true } });
  const gone = await db.order.delete({ where: { id }, select: { code: true } }).catch(() => null);
  if (gone) await note("admin", { each: true, detail: `${me.name} a supprimé la commande ${gone.code}` });
  if (gone && photos.length) {
    // la commande part avec les photos de l'enfant
    await removeFiles("uploads", photos.map((p) => p.fileName));
    await db.upload.deleteMany({ where: { id: { in: photos.map((p) => p.id) } } });
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/commandes");
}

/* ================================ Histoires ================================ */

const storySchema = z.object({
  title: z.string().trim().min(2, "Titre obligatoire").max(100),
  slug: z.string().trim().max(80).optional(),
  tagline: z.string().trim().min(2, "Phrase d'accroche obligatoire").max(160),
  description: z.string().trim().min(10, "Description trop courte").max(4000),
  audience: z.enum(["kids", "couples"]),
  ageRange: z.string().trim().max(30).optional(),
  pages: z.coerce.number().int().min(1).max(500),
  price: z.string().trim().min(1, "Prix obligatoire"),
  photosRequired: z.coerce.number().int().min(1).max(3),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export async function saveStory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const id = str(fd, "id");
  const parsed = storySchema.safeParse({
    title: fd.get("title"),
    slug: fd.get("slug") || undefined,
    tagline: fd.get("tagline"),
    description: fd.get("description"),
    audience: fd.get("audience"),
    ageRange: fd.get("ageRange") || undefined,
    pages: fd.get("pages") || 24,
    price: fd.get("price"),
    photosRequired: fd.get("photosRequired") || 1,
    sortOrder: fd.get("sortOrder") || 0,
  });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error), message: "Vérifiez les champs en rouge." };
  const d = parsed.data;
  const price = dtToMillimes(d.price);
  if (price <= 0) return { ok: false, errors: { price: "Prix invalide" } };

  let slug = slugify(d.slug || d.title);
  if (!slug) slug = `histoire-${Date.now()}`;
  const clash = await db.story.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

  let coverUrl: string | undefined;
  const cover = fd.get("cover");
  if (cover instanceof File && cover.size > 0) {
    if (cover.size > 6 * 1024 * 1024) return { ok: false, errors: { cover: "Image trop lourde (6 Mo max)" } };
    const buf = Buffer.from(await cover.arrayBuffer());
    const type = sniffImage(buf, false);
    if (!type) return { ok: false, errors: { cover: "Format accepté : JPG, PNG ou WEBP" } };
    const saved = await saveFile("media", buf, type.ext);
    coverUrl = publicMediaUrl(saved.fileName);
  }
  if (!id && !coverUrl) return { ok: false, errors: { cover: "Ajoutez une couverture" } };

  const ar = (k: string, max: number) => str(fd, k).slice(0, max) || null;
  const data = {
    title: d.title,
    slug,
    tagline: d.tagline,
    description: d.description,
    titleAr: ar("titleAr", 100),
    taglineAr: ar("taglineAr", 160),
    descriptionAr: ar("descriptionAr", 4000),
    audience: d.audience,
    ageRange: d.audience === "kids" ? d.ageRange ?? null : null,
    pages: d.pages,
    price,
    photosRequired: d.photosRequired,
    sortOrder: d.sortOrder,
    featured: fd.get("featured") === "on",
    active: fd.get("active") === "on",
    ...(coverUrl ? { coverUrl } : {}),
  };

  if (id) await db.story.update({ where: { id }, data });
  else await db.story.create({ data: { ...data, coverUrl: coverUrl! } });

  after(() => pingIndexNow(storyUrls(slug)));
  revalidatePath("/", "layout");
  redirect("/admin/histoires?ok=1");
}

export async function toggleStory(fd: FormData) {
  await requireUser();
  const id = str(fd, "id");
  const field = str(fd, "field") === "featured" ? "featured" : "active";
  const story = await db.story.findUnique({ where: { id } });
  if (!story) return;
  await db.story.update({ where: { id }, data: { [field]: !story[field] } });
  after(() => pingIndexNow(storyUrls(story.slug)));
  revalidatePath("/", "layout");
}

export async function deleteStory(fd: FormData) {
  await requireUser({ admin: true });
  const id = str(fd, "id");
  // l'histoire sur mesure fait marcher le bouton « Sur mesure » : on la masque plutôt que de la supprimer
  const removed = await db.story.delete({ where: { id, custom: false } }).catch(() => null);
  if (removed) after(() => pingIndexNow(storyUrls(removed.slug)));
  revalidatePath("/", "layout");
  redirect("/admin/histoires");
}

/* ================================ Messages ================================ */

export async function toggleMessageRead(fd: FormData) {
  await requireUser();
  const id = str(fd, "id");
  const m = await db.message.findUnique({ where: { id } });
  if (!m) return;
  await db.message.update({ where: { id }, data: { read: !m.read } });
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(fd: FormData) {
  await requireUser();
  await db.message.delete({ where: { id: str(fd, "id") } }).catch(() => null);
  revalidatePath("/admin", "layout");
}

/* ================================ Demandes sur mesure ================================ */

export async function updateCustomRequest(fd: FormData) {
  await requireUser();
  const id = str(fd, "id");
  const status = str(fd, "status");
  const data: { status?: string; adminNote?: string | null } = {};
  if (["new", "contacted", "ordered", "closed"].includes(status)) data.status = status;
  if (fd.has("adminNote")) data.adminNote = str(fd, "adminNote").slice(0, 1000) || null;
  await db.customRequest.update({ where: { id }, data }).catch(() => null);
  revalidatePath("/admin", "layout");
}

export async function deleteCustomRequest(fd: FormData) {
  await requireUser();
  await db.customRequest.delete({ where: { id: str(fd, "id") } }).catch(() => null);
  revalidatePath("/admin", "layout");
}

/* ================================ Équipe ================================ */

const passwordSchema = z.string().min(10, "10 caractères minimum").max(200);

export async function createUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser({ admin: true });
  const parsed = z
    .object({
      name: z.string().trim().min(2, "Nom obligatoire").max(60),
      email: z.email("Email invalide").transform((v) => v.toLowerCase()),
      role: z.enum(["admin", "staff"]),
      password: passwordSchema,
    })
    .safeParse({ name: str(fd, "name"), email: str(fd, "email"), role: str(fd, "role"), password: String(fd.get("password") ?? "") });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };
  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { ok: false, errors: { email: "Cet email est déjà utilisé" } };
  await db.user.create({
    data: { name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, passwordHash: await hashPassword(parsed.data.password) },
  });
  const what = `${me.name} a créé le compte de ${parsed.data.name} (${parsed.data.role === "admin" ? "administrateur" : "équipe"})`;
  await note("admin", { each: true, detail: what, alert: ["Nouveau compte dans l'admin", what] });
  revalidatePath("/admin/equipe");
  return { ok: true, message: `Compte créé pour ${parsed.data.name}. Donnez-lui son email et son mot de passe.` };
}

async function assertNotLastAdmin(targetId: string) {
  const target = await db.user.findUnique({ where: { id: targetId } });
  if (target?.role !== "admin" || !target.active) return true;
  const admins = await db.user.count({ where: { role: "admin", active: true } });
  return admins > 1;
}

export async function toggleUserActive(fd: FormData) {
  const me = await requireUser({ admin: true });
  const id = str(fd, "id");
  if (id === me.id) return;
  const u = await db.user.findUnique({ where: { id } });
  if (!u) return;
  if (u.active && !(await assertNotLastAdmin(id))) return;
  await db.user.update({ where: { id }, data: { active: !u.active, tokenVersion: { increment: 1 } } });
  await note("admin", { each: true, detail: `${me.name} a ${u.active ? "désactivé" : "réactivé"} le compte de ${u.name}` });
  revalidatePath("/admin/equipe");
}

export async function setUserRole(fd: FormData) {
  const me = await requireUser({ admin: true });
  const id = str(fd, "id");
  const role = str(fd, "role") === "admin" ? "admin" : "staff";
  if (id === me.id) return;
  if (role === "staff" && !(await assertNotLastAdmin(id))) return;
  const u = await db.user.update({ where: { id }, data: { role, tokenVersion: { increment: 1 } } });
  const what = `${me.name} a mis ${u.name} en ${role === "admin" ? "administrateur" : "équipe"}`;
  await note("admin", { each: true, detail: what, ...(role === "admin" ? { alert: ["Un nouvel administrateur", what] } : {}) });
  revalidatePath("/admin/equipe");
}

export async function resetUserPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser({ admin: true });
  const id = str(fd, "id");
  const pw = passwordSchema.safeParse(String(fd.get("password") ?? ""));
  if (!pw.success) return { ok: false, message: pw.error.issues[0].message };
  const u = await db.user.update({ where: { id }, data: { passwordHash: await hashPassword(pw.data), tokenVersion: { increment: 1 } } });
  const what = `${me.name} a changé le mot de passe de ${u.name}`;
  await note("admin", { each: true, detail: what, alert: ["Mot de passe changé", what] });
  return { ok: true, message: "Nouveau mot de passe enregistré. Ses sessions ouvertes ont été fermées." };
}

export async function changeOwnPassword(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  const user = await db.user.findUnique({ where: { id: me.id } });
  if (!user || !(await verifyPassword(current, user.passwordHash))) return { ok: false, errors: { current: "Mot de passe actuel incorrect" } };
  const pw = passwordSchema.safeParse(next);
  if (!pw.success) return { ok: false, errors: { next: pw.error.issues[0].message } };
  if (next !== confirm) return { ok: false, errors: { confirm: "Les deux mots de passe ne correspondent pas" } };
  const updated = await db.user.update({
    where: { id: me.id },
    data: { passwordHash: await hashPassword(next), tokenVersion: { increment: 1 } },
  });
  await createSession(updated);
  await note("admin", { each: true, detail: `${me.name} a changé son mot de passe`, alert: ["Mot de passe changé", `${me.name} a changé son mot de passe`] });
  return { ok: true, message: "Mot de passe changé. Vos autres sessions ont été déconnectées." };
}

export async function updateOwnName(fd: FormData) {
  const me = await requireUser();
  const name = str(fd, "name").slice(0, 60);
  if (name.length < 2) return;
  await db.user.update({ where: { id: me.id }, data: { name } });
  revalidatePath("/admin", "layout");
}

/* ================================ Paramètres ================================ */

const urlOrEmpty = z.union([z.literal(""), z.url("Lien invalide (commencez par https://)")]);
const verificationCode = z.union([z.literal(""), z.string().regex(/^[A-Za-z0-9_-]{8,120}$/, "Collez la balise meta entière ou seulement le code")]);

/** Accepte la balise entière <meta name="…" content="CODE" /> ou seulement le code */
function metaContent(v: string) {
  const m = v.match(/contents*=s*["']([^"']+)["']/i);
  return (m ? m[1] : v).trim();
}

/** Bouton « Prévenir les moteurs de recherche » : envoie toutes les pages à Bing (IndexNow) */
export async function notifySearchEngines(_prev: ActionState): Promise<ActionState> {
  await requireUser({ admin: true });
  const urls = await allPublicUrls();
  const ok = await pingIndexNow(urls);
  return ok
    ? { ok: true, message: `${urls.length} pages envoyées à Bing, Yandex et Seznam (IndexNow). Google lit le plan du site tout seul.` }
    : { ok: false, message: "Envoi impossible pour le moment (réessayez plus tard)." };
}

/** Le pixel Facebook : un essai de bout en bout */
export async function testMeta(_prev: ActionState): Promise<ActionState> {
  await requireUser({ admin: true });
  return tryMeta();
}

/** Le bot Telegram : le brancher avec sa clé, l'essayer ou le débrancher */
export async function saveTelegram(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser({ admin: true });
  const what = str(fd, "do");
  if (what === "off") {
    await tell(["🛡️ <b>Telegram est débranché</b>", "Vous ne recevrez plus ni commandes ni alertes ici. Si ce n'est pas vous, ouvrez l'admin et changez votre mot de passe."]);
    await note("admin", { each: true, detail: `${me.name} a débranché Telegram` });
    await disconnectTelegram();
    revalidatePath("/admin/parametres");
    return { ok: true, message: "Telegram est débranché." };
  }
  if (what === "test") {
    return (await tell(["👋 <b>Essai réussi</b>", "Vos commandes arriveront ici."]))
      ? { ok: true, message: "Message envoyé : regardez Telegram." }
      : { ok: false, message: "Le message n'est pas parti. Réessayez, ou débranchez puis rebranchez le bot." };
  }
  // tout le message de @BotFather collé d'un coup marche aussi
  const token = /\b\d{6,12}:[A-Za-z0-9_-]{30,50}/.exec(str(fd, "telegramToken"))?.[0];
  if (!token) return { ok: false, errors: { telegramToken: "Collez la clé donnée par @BotFather (des chiffres, « : », puis des lettres)" } };
  const r = await connectTelegram(token);
  if (r.ok) revalidatePath("/admin/parametres");
  return r;
}

export async function saveShopSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser({ admin: true });
  const phoneOrEmpty = z.union([z.literal(""), tnPhone]);
  const parsed = z
    .object({
      shopName: z.string().trim().min(2).max(60),
      phone: phoneOrEmpty,
      whatsapp: z.string().trim().max(20).transform((v) => v.replace(/[^\d]/g, "")),
      email: z.union([z.literal(""), z.email("Email invalide")]),
      instagram: urlOrEmpty,
      facebook: urlOrEmpty,
      tiktok: urlOrEmpty,
      googleMaps: urlOrEmpty,
      address: z.string().trim().max(160),
      deliveryFee: money,
      freeDeliveryFrom: money,
      puzzlePrice: money,
      stickersPrice: money,
      pack2: percent,
      pack3: percent,
      pack4: percent,
      packPuzzle: money,
      packStickers: money,
      deliveryDelay: z.string().trim().max(120),
      deliveryDelayAr: z.string().trim().max(120),
      courierName: z.string().trim().max(60),
      courierMode: z.enum(["manual", "api"]),
      courierCreateUrl: urlOrEmpty,
      courierStatusUrl: z.string().trim().max(400),
      courierTrackingUrl: z.string().trim().max(400),
      googleVerification: verificationCode,
      bingVerification: verificationCode,
      gaMeasurementId: z.union([z.literal(""), z.string().regex(/^G-[A-Z0-9]{4,16}$/, "Format attendu : G-XXXXXXXXXX")]),
      metaPixelId: z.union([z.literal(""), z.string().regex(/^\d{10,20}$/, "Uniquement des chiffres (15 ou 16 en général)")]),
      metaTestEventCode: z.union([z.literal(""), z.string().regex(/^[A-Z0-9]{3,20}$/, "Code invalide (ex. TEST12345)")]),
      tiktokPixelId: z.union([z.literal(""), z.string().regex(/^[A-Z0-9]{10,30}$/, "ID TikTok invalide")]),
    })
    .safeParse({
      shopName: str(fd, "shopName"),
      phone: str(fd, "phone"),
      whatsapp: str(fd, "whatsapp"),
      email: str(fd, "email"),
      instagram: str(fd, "instagram"),
      facebook: str(fd, "facebook"),
      tiktok: str(fd, "tiktok"),
      googleMaps: str(fd, "googleMaps"),
      address: str(fd, "address"),
      deliveryFee: str(fd, "deliveryFee"),
      freeDeliveryFrom: str(fd, "freeDeliveryFrom"),
      puzzlePrice: str(fd, "puzzlePrice"),
      stickersPrice: str(fd, "stickersPrice"),
      pack2: str(fd, "pack2"),
      pack3: str(fd, "pack3"),
      pack4: str(fd, "pack4"),
      packPuzzle: str(fd, "packPuzzle"),
      packStickers: str(fd, "packStickers"),
      deliveryDelay: str(fd, "deliveryDelay"),
      deliveryDelayAr: str(fd, "deliveryDelayAr"),
      courierName: str(fd, "courierName"),
      courierMode: str(fd, "courierMode") || "manual",
      courierCreateUrl: str(fd, "courierCreateUrl"),
      courierStatusUrl: str(fd, "courierStatusUrl"),
      courierTrackingUrl: str(fd, "courierTrackingUrl"),
      googleVerification: metaContent(str(fd, "googleVerification")),
      bingVerification: metaContent(str(fd, "bingVerification")),
      gaMeasurementId: str(fd, "gaMeasurementId").toUpperCase(),
      metaPixelId: str(fd, "metaPixelId").replace(/\s/g, ""),
      metaTestEventCode: str(fd, "metaTestEventCode").toUpperCase(),
      tiktokPixelId: str(fd, "tiktokPixelId").toUpperCase(),
    });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error), message: "Vérifiez les champs en rouge." };
  const d = parsed.data;
  if (d.whatsapp && d.whatsapp.length !== 8 && !(d.whatsapp.length >= 10 && d.whatsapp.length <= 15)) {
    return { ok: false, errors: { whatsapp: "Numéro WhatsApp invalide" } };
  }
  if (d.courierMode === "api" && !d.courierCreateUrl) {
    return { ok: false, errors: { courierCreateUrl: "Obligatoire en mode API" } };
  }
  const token = String(fd.get("courierApiToken") ?? "").trim();
  const capi = String(fd.get("metaCapiToken") ?? "").trim().slice(0, 600);
  await saveSettings({
    ...(capi ? { [META_CAPI_TOKEN_KEY]: capi === "-" ? "" : capi } : {}),
    ...d,
    deliveryFee: dtToMillimes(d.deliveryFee),
    freeDeliveryFrom: dtToMillimes(d.freeDeliveryFrom),
    puzzlePrice: dtToMillimes(d.puzzlePrice),
    stickersPrice: dtToMillimes(d.stickersPrice),
    pack2: Number(d.pack2),
    pack3: Number(d.pack3),
    pack4: Number(d.pack4),
    packPuzzle: dtToMillimes(d.packPuzzle),
    packStickers: dtToMillimes(d.packStickers),
    // champ laissé vide = on garde le jeton actuel ; "-" pour l'effacer
    ...(token ? { [COURIER_TOKEN_KEY]: token === "-" ? "" : token } : {}),
  });
  await note("admin", { each: true, detail: `${me.name} a enregistré les paramètres du site` });
  revalidatePath("/", "layout");
  return { ok: true, message: "Paramètres enregistrés." };
}
