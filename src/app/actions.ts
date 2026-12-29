"use server";

import { db } from "@/lib/db";
import { randomInt } from "node:crypto";
import { checkoutSchema, contactSchema, customRequestSchema, firstErrors, trackSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { deliveryFeeFor, getSettings } from "@/lib/settings";
import { childLabel, generateOrderCode, INSIDE_LABELS, LANG_LABELS } from "@/lib/orders";
import { publicTrackingUrl } from "@/lib/courier";
import { isBook, ORDER_STATUSES, PUZZLE_ID, STICKERS_COUNT, STICKERS_ID, type Inside, type OrderStatus } from "@/lib/constants";
import { getLang } from "@/i18n/server";
import { sendMetaEvent } from "@/lib/meta-capi";
import { alertTeam } from "@/lib/alerts";
import { formatPrice } from "@/lib/format";
import { packDiscount, type PackRates } from "@/lib/pack";
import { note } from "@/lib/guard";
import { watchOrder } from "@/lib/guard-orders";
import { linkOrder } from "@/lib/visits";

/**
 * Les messages renvoyés sont des clés de traduction (src/i18n/dict.ts).
 * `vars` remplit les {…} du message, `item` désigne le livre du panier concerné (0, 1, 2…).
 */
export type FormState = {
  ok?: boolean;
  message?: string;
  vars?: Record<string, string>;
  errors?: Record<string, string>;
  item?: number;
};

/* ---------------------------------- Commande ---------------------------------- */

/**
 * total : montant réel (millimes) recalculé par le serveur, pour le suivi publicitaire.
 * today : les prix du jour, quand ils ont changé pendant qu'elle remplissait.
 */
export type OrderState = FormState & {
  code?: string;
  total?: number;
  today?: { prices: Record<string, number>; fees: PackRates & { deliveryFee: number; freeDeliveryFrom: number } };
};

export async function placeOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // piège à robots : champ invisible pour les humains
  if (formData.get("website")) {
    await note("robot", { detail: "formulaire de commande" });
    return { ok: false, message: "err.generic" };
  }

  const ip = await clientIp();
  if (!rateLimit(`order:${ip}`, 8, 15 * 60_000).ok) {
    await note("flood", { detail: "commandes" });
    return { ok: false, message: "err.rate" };
  }

  let items: unknown = [];
  try {
    items = JSON.parse(String(formData.get("items") || "[]"));
  } catch {
    return { ok: false, message: "err.cart_reload" };
  }

  const parsed = checkoutSchema.safeParse({
    customerName: formData.get("customerName") ?? "",
    phone: formData.get("phone") ?? "",
    phone2: formData.get("phone2") || undefined,
    email: formData.get("email") || undefined,
    governorate: formData.get("governorate") ?? "",
    // le formulaire ne la demande plus à part : elle est dans l'adresse
    city: formData.get("city") || formData.get("governorate") || "",
    address: formData.get("address") ?? "",
    notes: formData.get("notes") || undefined,
    items,
  });
  if (!parsed.success) {
    const errors = firstErrors(parsed.error);
    const itemKey = Object.keys(errors).find((k) => k.startsWith("items."));
    if (itemKey) return { ok: false, message: "err.item_invalid", item: Number(itemKey.split(".")[1]) || 0 };
    if (errors.items) return { ok: false, message: errors.items };
    return { ok: false, errors };
  }
  const data = parsed.data;
  const lang = await getLang();
  const from = String(formData.get("from") ?? "").replace(/[^\p{L}\p{N} ._/-]/gu, "").trim().slice(0, 60);

  // Prix et disponibilité toujours recalculés côté serveur
  const storyIds = [...new Set(data.items.map((i) => i.storyId))].filter(isBook);
  // les mêmes photos servent à plusieurs histoires du même enfant
  const allPhotoIds = [...new Set(data.items.flatMap((i) => i.photoIds))];

  const [stories, uploads, settings] = await Promise.all([
    // une histoire vient de la base ; le puzzle photo et les stickers, eux, n'ont qu'un prix (Paramètres)
    db.story.findMany({ where: { id: { in: storyIds }, active: true } }),
    db.upload.findMany({ where: { id: { in: allPhotoIds }, orderItemId: null }, select: { id: true } }),
    getSettings(),
  ]);
  type Product = { id: string | null; slug: string; title: string; audience: string; price: number; photosRequired: number };
  // l'histoire sur mesure ne passe pas par le panier (demande + WhatsApp / appel)
  const byId = new Map<string, Product>(stories.filter((s) => !s.custom).map((s) => [s.id, s]));
  if (settings.puzzlePrice > 0) {
    byId.set(PUZZLE_ID, { id: null, slug: "puzzle-photo", title: "Puzzle photo 120 pièces", audience: "puzzle", price: settings.puzzlePrice, photosRequired: 1 });
  }
  if (settings.stickersPrice > 0) {
    byId.set(STICKERS_ID, { id: null, slug: "pack-stickers", title: `Pack de ${STICKERS_COUNT} stickers`, audience: "stickers", price: settings.stickersPrice, photosRequired: 1 });
  }
  const found = new Set(uploads.map((u) => u.id));

  // sa commande est déjà passée, seule notre réponse s'était perdue (connexion coupée) : ses photos y sont.
  // On la retrouve et on y met ce qu'elle envoie maintenant (elle a pu corriger), jamais une deuxième commande.
  const missing = allPhotoIds.filter((id) => !found.has(id));
  const before = missing.length
    ? await db.order.findFirst({
        where: { items: { some: { photos: { some: { id: { in: missing } } } } } },
        select: { id: true, code: true, total: true, status: true, items: { select: { photos: { select: { id: true } } } } },
      })
    : null;
  if (before) {
    // déjà confirmée avec elle au téléphone : on n'y touche plus
    if (before.status !== "new") return { ok: true, code: before.code, total: before.total };
    for (const p of before.items.flatMap((i) => i.photos)) found.add(p.id);
  }

  // le navigateur complète {title} avec le titre du livre concerné (item)
  for (const [index, item] of data.items.entries()) {
    const story = byId.get(item.storyId);
    if (!story) return { ok: false, message: "err.story_unavailable", item: index };
    if (item.photoIds.length < Math.max(1, story.photosRequired)) {
      return { ok: false, message: "err.photo_missing_item", item: index };
    }
    if (item.photoIds.some((id) => !found.has(id))) return { ok: false, message: "err.photo_lost", item: index };
    if (story.audience === "couples" && !item.personalization.partnerName) {
      return { ok: false, message: "err.partner_missing_item", item: index };
    }
  }

  const { stories: storyCount, discount } = packDiscount(data.items.map((i) => ({ audience: byId.get(i.storyId)!.audience, unitPrice: byId.get(i.storyId)!.price, quantity: i.quantity })), settings);
  // le sous-total de la commande : remise du pack déjà enlevée
  const subtotal = data.items.reduce((n, i) => n + byId.get(i.storyId)!.price * i.quantity, 0) - discount;
  const deliveryFee = deliveryFeeFor(subtotal, settings);

  // elle confirme le total qu'elle a vu : s'il a changé entre-temps, on le lui montre d'abord
  const seen = Number(formData.get("seen"));
  if (seen && seen !== subtotal + deliveryFee) {
    const prices = Object.fromEntries(data.items.map((i) => [i.storyId, byId.get(i.storyId)!.price]));
    return { ok: false, message: "err.price_changed", today: { prices, fees: { deliveryFee: settings.deliveryFee, freeDeliveryFrom: settings.freeDeliveryFrom, pack2: settings.pack2, pack3: settings.pack3, pack4: settings.pack4, packPuzzle: settings.packPuzzle, packStickers: settings.packStickers } } };
  }

  const code = before?.code ?? (await generateOrderCode());
  // une photo n'est rangée que dans un article (le premier) ; les autres retiennent son numéro
  const placed = new Set<string>();
  const order = {
    lang,
    customerName: data.customerName,
    phone: data.phone,
    phone2: data.phone2 ?? null,
    email: data.email ?? null,
    governorate: data.governorate,
    city: data.city,
    address: data.address,
    notes: data.notes ?? null,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    items: {
      create: data.items.map((item) => {
        const story = byId.get(item.storyId)!;
        const own = [...new Set(item.photoIds)].filter((id) => !placed.has(id));
        const shared = [...new Set(item.photoIds)].filter((id) => placed.has(id));
        own.forEach((id) => placed.add(id));
        const details = isBook(item.storyId) ? { ...item.personalization, inside: item.personalization.inside ?? "coloring" } : item.personalization;
        return {
          storyId: story.id,
          storyTitle: story.title,
          audience: story.audience,
          unitPrice: story.price,
          quantity: item.quantity,
          personalization: JSON.stringify(shared.length ? { ...details, sharedPhotos: shared.join(",") } : details),
          // seulement une photo encore libre : deux envois au même moment ne font jamais deux commandes
          photos: { connect: own.map((id) => ({ id, orderItemId: null })) },
        };
      }),
    },
  };
  // une seule écriture (transactionnelle) : commande + livres + photos + historique
  if (before) {
    await db.$transaction([
      db.orderItem.deleteMany({ where: { orderId: before.id, order: { status: "new" } } }), // ses photos redeviennent libres
      db.order.update({
        where: { id: before.id, status: "new" },
        data: { ...order, events: { create: { type: "created", message: "Renvoyée par la cliente (connexion coupée) : voici sa dernière version" } } },
        select: { id: true },
      }),
    ]);
    return { ok: true, code, total: order.total };
  }
  const { id } = await db.order.create({
    data: {
      ...order,
      code,
      courierName: settings.courierName || null,
      events: { create: { type: "created", message: `Commande passée sur le site (${lang === "ar" ? "arabe" : "français"}${from ? `, venue de ${from}` : ""})` } },
    },
    select: { id: true },
  });

  await linkOrder(code);
  await watchOrder(code, data.phone);

  // « Sarra · Sakiet Ezzit, Sfax / 2 × Mon petit dragon (à colorier), Puzzle photo 120 pièces »
  // une ligne par enfant : « 👦 Youssef, 5 ans : Mon petit dragon (à colorier, en français) »
  const books = new Map<string, string[]>();
  for (const i of order.items.create) {
    const p = JSON.parse(i.personalization) as { heroName: string; partnerName?: string; age?: string; gender?: string; inside: Inside; lang?: string };
    const book = isBook(i.audience);
    const who = !book ? "" : `${p.partnerName ? "💞" : p.gender === "girl" ? "👧" : "👦"} ${p.partnerName ? `${p.heroName} & ${p.partnerName}` : childLabel(p)}`;
    const title = book ? `${i.storyTitle} (${[INSIDE_LABELS[p.inside], p.lang && LANG_LABELS[p.lang]].filter(Boolean).join(", ")})` : i.storyTitle;
    books.set(who, [...(books.get(who) ?? []), i.quantity > 1 ? `${i.quantity} × ${title}` : title]);
  }
  await alertTeam({
    icon: "🎉",
    phone: data.phone,
    from,
    what: "Nouvelle commande",
    detail: formatPrice(order.total),
    body: `${data.customerName} · ${[...new Set([data.city, data.governorate])].join(", ")}\n${[...books].map(([who, titles]) => `${who && `${who} : `}${titles.join(", ")}`).join("\n")}${discount ? `\nRemise pack${storyCount > 1 ? ` (${storyCount} histoires)` : ""} : -${formatPrice(discount)}` : ""}`,
    url: `/admin/commandes/${id}`,
    tag: code,
  });

  // Facebook / Instagram : commande envoyée aussi côté serveur (même event_id que le pixel)
  sendMetaEvent({
    name: "Purchase",
    eventId: code,
    value: subtotal + deliveryFee,
    contentIds: [...new Set(data.items.map((i) => byId.get(i.storyId)!.slug))],
    numItems: data.items.reduce((n, i) => n + i.quantity, 0),
    user: { phone: data.phone, name: data.customerName, city: data.city === data.governorate ? undefined : data.city, governorate: data.governorate },
  });

  return { ok: true, code, total: subtotal + deliveryFee };
}

/* ---------------------------------- Contact ---------------------------------- */

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("website")) {
    await note("robot", { detail: "formulaire de contact" });
    return { ok: true };
  }
  const ip = await clientIp();
  if (!rateLimit(`contact:${ip}`, 5, 15 * 60_000).ok) {
    await note("flood", { detail: "messages" });
    return { ok: false, message: "err.rate" };
  }
  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") || undefined,
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };
  const { id } = await db.message.create({ data: parsed.data, select: { id: true } });
  await alertTeam({ icon: "✉️", phone: parsed.data.phone || undefined, what: "Nouveau message", body: `${parsed.data.name} : ${parsed.data.body.slice(0, 160)}`, url: "/admin/messages", tag: id });
  return { ok: true };
}

/* ---------------------------------- Histoire sur mesure ---------------------------------- */

export type CustomRequestState = FormState & { code?: string; channel?: "whatsapp" | "call"; phone?: string };

export async function requestCustomStory(_prev: CustomRequestState, formData: FormData): Promise<CustomRequestState> {
  if (formData.get("website")) {
    await note("robot", { detail: "histoire sur mesure" });
    return { ok: false, message: "err.generic" };
  }
  const ip = await clientIp();
  if (!rateLimit(`custom:${ip}`, 6, 15 * 60_000).ok) {
    await note("flood", { detail: "demandes sur mesure" });
    return { ok: false, message: "err.rate" };
  }

  const parsed = customRequestSchema.safeParse({
    forWhom: formData.get("forWhom") ?? "",
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    note: formData.get("note") || undefined,
    channel: formData.get("channel"),
  });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  // la même demande déjà reçue il y a moins d'une heure (notre réponse s'était perdue) : on redonne la première, jamais une deuxième
  const done = await db.customRequest.findFirst({
    where: { ...parsed.data, note: parsed.data.note ?? null, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
    select: { code: true },
  });
  if (done) return { ok: true, code: done.code, channel: parsed.data.channel, phone: parsed.data.phone };

  const lang = await getLang();
  let code = "";
  for (let i = 0; i < 8 && !code; i++) {
    const c = "SM-" + Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
    if (!(await db.customRequest.findUnique({ where: { code: c }, select: { id: true } }))) code = c;
  }
  if (!code) return { ok: false, message: "err.generic" };

  await db.customRequest.create({ data: { ...parsed.data, code, lang } });
  await alertTeam({
    icon: "✨",
    phone: parsed.data.phone,
    what: "Demande sur mesure",
    body: `${parsed.data.name} · ${parsed.data.channel === "whatsapp" ? "à suivre sur WhatsApp" : "à appeler"}${parsed.data.note ? `\n« ${parsed.data.note.slice(0, 500)}${parsed.data.note.length > 500 ? "…" : ""} »` : ""}`,
    url: "/admin/sur-mesure",
    tag: code,
  });
  sendMetaEvent({ name: "Lead", eventId: code, user: { phone: parsed.data.phone, name: parsed.data.name } });
  return { ok: true, code, channel: parsed.data.channel, phone: parsed.data.phone };
}

/* ---------------------------------- Suivi ---------------------------------- */

export type TrackState = FormState & {
  order?: {
    code: string;
    status: OrderStatus;
    createdAt: string;
    itemsCount: number;
    total: number;
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    courierStatus: string | null;
    timeline: { status: OrderStatus; at: string }[];
  };
};

export async function trackOrder(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const ip = await clientIp();
  if (!rateLimit(`track:${ip}`, 20, 10 * 60_000).ok) {
    await note("track");
    return { ok: false, message: "err.rate" };
  }
  const parsed = trackSchema.safeParse({ code: formData.get("code") ?? "", phone: formData.get("phone") ?? "" });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  const order = await db.order.findUnique({
    where: { code: parsed.data.code },
    include: {
      items: { select: { quantity: true } },
      events: { where: { type: "status" }, orderBy: { createdAt: "asc" }, select: { status: true, createdAt: true } },
    },
  });
  // même message si le code n'existe pas ou si le téléphone ne correspond pas
  if (!order || (order.phone !== parsed.data.phone && order.phone2 !== parsed.data.phone)) {
    await note("track");
    return { ok: false, message: "err.track_notfound" };
  }

  const settings = await getSettings();
  const timeline: { status: OrderStatus; at: string }[] = [{ status: "new", at: order.createdAt.toISOString() }];
  for (const e of order.events) {
    const s = e.status as OrderStatus | null;
    if (s && ORDER_STATUSES.includes(s)) timeline.push({ status: s, at: e.createdAt.toISOString() });
  }

  return {
    ok: true,
    order: {
      code: order.code,
      status: order.status as OrderStatus,
      createdAt: order.createdAt.toISOString(),
      itemsCount: order.items.reduce((n, i) => n + i.quantity, 0),
      total: order.total,
      courierName: order.courierName,
      trackingNumber: order.trackingNumber,
      trackingUrl: publicTrackingUrl(settings.courierTrackingUrl, order.trackingNumber),
      courierStatus: order.courierStatus,
      timeline,
    },
  };
}
