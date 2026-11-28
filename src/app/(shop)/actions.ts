"use server";

import { db } from "@/lib/db";
import { randomInt } from "node:crypto";
import { checkoutSchema, contactSchema, customRequestSchema, firstErrors, trackSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { deliveryFeeFor, getSettings } from "@/lib/settings";
import { generateOrderCode } from "@/lib/orders";
import { publicTrackingUrl } from "@/lib/courier";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/constants";
import { getLang } from "@/i18n/server";
import { sendMetaEvent } from "@/lib/meta-capi";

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

/** total : montant réel (millimes) recalculé par le serveur, pour le suivi publicitaire */
export type OrderState = FormState & { code?: string; total?: number };

export async function placeOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // piège à robots : champ invisible pour les humains
  if (formData.get("website")) return { ok: false, message: "err.generic" };

  const ip = await clientIp();
  if (!rateLimit(`order:${ip}`, 8, 15 * 60_000).ok) return { ok: false, message: "err.rate" };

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
    city: formData.get("city") ?? "",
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

  // Prix et disponibilité toujours recalculés côté serveur
  const storyIds = [...new Set(data.items.map((i) => i.storyId))];
  const allPhotoIds = data.items.flatMap((i) => i.photoIds);
  if (new Set(allPhotoIds).size !== allPhotoIds.length) return { ok: false, message: "err.photo_dup" };

  const [stories, uploads] = await Promise.all([
    db.story.findMany({ where: { id: { in: storyIds }, active: true } }),
    db.upload.findMany({ where: { id: { in: allPhotoIds }, orderItemId: null }, select: { id: true } }),
  ]);
  const byId = new Map(stories.map((s) => [s.id, s]));
  const found = new Set(uploads.map((u) => u.id));

  // le navigateur complète {title} avec le titre du livre concerné (item)
  for (const [index, item] of data.items.entries()) {
    const story = byId.get(item.storyId);
    // l'histoire sur mesure ne passe pas par le panier (demande + WhatsApp / appel)
    if (!story || story.custom) return { ok: false, message: "err.story_unavailable", item: index };
    if (item.photoIds.length < Math.max(1, story.photosRequired)) {
      return { ok: false, message: "err.photo_missing_item", item: index };
    }
    if (item.photoIds.some((id) => !found.has(id))) return { ok: false, message: "err.photo_lost", item: index };
    if (story.audience === "couples" && !item.personalization.partnerName) {
      return { ok: false, message: "err.partner_missing_item", item: index };
    }
  }

  const [settings, code] = await Promise.all([getSettings(), generateOrderCode()]);
  const subtotal = data.items.reduce((n, i) => n + byId.get(i.storyId)!.price * i.quantity, 0);
  const deliveryFee = deliveryFeeFor(subtotal, settings);

  // une seule écriture (transactionnelle) : commande + livres + photos + historique
  await db.order.create({
    data: {
      code,
      lang,
      customerName: data.customerName,
      phone: data.phone,
      phone2: data.phone2,
      email: data.email,
      governorate: data.governorate,
      city: data.city,
      address: data.address,
      notes: data.notes,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      courierName: settings.courierName || null,
      events: { create: { type: "created", message: `Commande passée sur le site (${lang === "ar" ? "arabe" : "français"})` } },
      items: {
        create: data.items.map((item) => {
          const story = byId.get(item.storyId)!;
          return {
            storyId: story.id,
            storyTitle: story.title,
            audience: story.audience,
            unitPrice: story.price,
            quantity: item.quantity,
            personalization: JSON.stringify(item.personalization),
            photos: { connect: item.photoIds.map((id) => ({ id })) },
          };
        }),
      },
    },
    select: { id: true },
  });

  // Facebook / Instagram : commande envoyée aussi côté serveur (même event_id que le pixel)
  sendMetaEvent({
    name: "Purchase",
    eventId: code,
    value: subtotal + deliveryFee,
    contentIds: [...new Set(data.items.map((i) => byId.get(i.storyId)!.slug))],
    numItems: data.items.reduce((n, i) => n + i.quantity, 0),
    user: { phone: data.phone, name: data.customerName, city: data.city, governorate: data.governorate },
  });

  return { ok: true, code, total: subtotal + deliveryFee };
}

/* ---------------------------------- Contact ---------------------------------- */

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("website")) return { ok: true };
  const ip = await clientIp();
  if (!rateLimit(`contact:${ip}`, 5, 15 * 60_000).ok) return { ok: false, message: "err.rate" };
  const parsed = contactSchema.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") || undefined,
    body: formData.get("body") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };
  await db.message.create({ data: parsed.data });
  return { ok: true };
}

/* ---------------------------------- Histoire sur mesure ---------------------------------- */

export type CustomRequestState = FormState & { code?: string; channel?: "whatsapp" | "call"; phone?: string };

export async function requestCustomStory(_prev: CustomRequestState, formData: FormData): Promise<CustomRequestState> {
  if (formData.get("website")) return { ok: false, message: "err.generic" };
  const ip = await clientIp();
  if (!rateLimit(`custom:${ip}`, 6, 15 * 60_000).ok) return { ok: false, message: "err.rate" };

  const parsed = customRequestSchema.safeParse({
    forWhom: formData.get("forWhom") ?? "",
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    note: formData.get("note") || undefined,
    channel: formData.get("channel"),
  });
  if (!parsed.success) return { ok: false, errors: firstErrors(parsed.error) };

  const lang = await getLang();
  let code = "";
  for (let i = 0; i < 8 && !code; i++) {
    const c = "SM-" + Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[randomInt(32)]).join("");
    if (!(await db.customRequest.findUnique({ where: { code: c }, select: { id: true } }))) code = c;
  }
  if (!code) return { ok: false, message: "err.generic" };

  await db.customRequest.create({ data: { ...parsed.data, code, lang } });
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
  if (!rateLimit(`track:${ip}`, 20, 10 * 60_000).ok) return { ok: false, message: "err.rate" };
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
