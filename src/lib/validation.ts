import { z } from "zod";
import { GOVERNORATES, INSIDES, isBook, MAX_PHOTOS_PER_ITEM, MAX_WORDS, STICKER_PACKS, STICKERS_ID } from "./constants";
import { normalizeTnPhone } from "./format";

/**
 * Les messages d'erreur sont des clés de traduction (voir src/i18n/dict.ts),
 * affichées en français ou en arabe selon la langue du client.
 */

const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Le mot des parents : ses lignes restent, tout le reste est nettoyé. Trop long, il est coupé, jamais refusé : une commande ne se bloque pas pour ça. */
const words = z
  .string()
  .optional()
  .transform((v = "") => {
    const clean = v.replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(/[^\P{Cc}\n]/gu, "").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    return [...clean].slice(0, MAX_WORDS).join("").trim() || undefined;
  });

const phoneWith = (key: string) =>
  z
    .string({ error: key })
    .trim()
    .transform((v, ctx) => {
      const n = normalizeTnPhone(v);
      if (!n) {
        ctx.addIssue({ code: "custom", message: key });
        return z.NEVER;
      }
      return n;
    });

export const tnPhone = phoneWith("err.phone");

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return undefined;
    const n = normalizeTnPhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "err.phone2" });
      return z.NEVER;
    }
    return n;
  });

const optionalEmail = z
  .string()
  .trim()
  .max(120)
  .optional()
  .transform((v) => v || undefined)
  .pipe(z.email("err.email").optional());

export const personalizationSchema = z.object({
  /** obligatoire pour un livre (vérifié dans cartItemSchema), facultatif pour un puzzle et des stickers */
  heroName: z.string().trim().max(40),
  partnerName: opt(40),
  age: opt(10),
  gender: z.enum(["boy", "girl"]).optional(),
  specialDate: opt(40),
  /** le mot des parents, imprimé sur la dernière page */
  dedication: words,
  /** livre : à colorier, ou juste l'histoire en couleur ; absent d'un panier d'avant ce choix */
  inside: z.enum(INSIDES).optional(),
  /** livre : la langue du texte ; absente d'un panier d'avant ce choix (on la demande alors sur WhatsApp) */
  lang: z.enum(["fr", "ar"]).optional(),
  /* puzzle photo : le sens et le cadrage choisis par le client (en %, comme object-position) */
  format: z.enum(["landscape", "portrait"]).optional(),
  /** stickers : pour des amoureux, des amis, ou des moments ; leurs mots sont dans `dedication` */
  pack: z.enum(STICKER_PACKS).optional(),
  crop: z.string().regex(/^\d{1,3},\d{1,3}$/).optional(),
});

export type Personalization = z.infer<typeof personalizationSchema>;

export const cartItemSchema = z
  .object({
    storyId: z.string().min(1).max(40),
    quantity: z.number().int().min(1).max(20),
    personalization: personalizationSchema,
    photoIds: z.array(z.uuid()).max(MAX_PHOTOS_PER_ITEM),
  })
  .refine((i) => !isBook(i.storyId) || i.personalization.heroName.length > 0, { path: ["personalization", "heroName"], error: "err.name_kid" })
  .refine((i) => i.storyId !== STICKERS_ID || i.personalization.pack, { path: ["personalization", "pack"], error: "err.item_invalid" });

/** Champs du formulaire de commande (sans le panier) — utilisé aussi dans le navigateur */
export const customerSchema = z.object({
  customerName: z.string({ error: "err.customerName" }).trim().min(2, "err.customerName").max(80),
  phone: tnPhone,
  phone2: optionalPhone,
  email: optionalEmail,
  governorate: z.enum(GOVERNORATES, { error: "err.governorate" }),
  city: z.string({ error: "err.city" }).trim().min(2, "err.city").max(80),
  address: z.string({ error: "err.address" }).trim().min(5, "err.address").max(250),
  notes: opt(500),
});

export const checkoutSchema = customerSchema.extend({
  items: z.array(cartItemSchema).min(1, "err.cart_empty").max(20),
});

/** Ordre d'affichage des champs (pour aller à la 1re erreur) */
export const CUSTOMER_FIELDS = ["customerName", "phone", "phone2", "email", "governorate", "city", "address", "notes"] as const;

export const contactSchema = z.object({
  name: z.string({ error: "err.name" }).trim().min(2, "err.name").max(80),
  phone: tnPhone,
  email: optionalEmail,
  body: z.string({ error: "err.body" }).trim().min(5, "err.body").max(2000),
});

export const CUSTOM_FOR_WHOM = ["love", "partner", "family", "child", "friend", "other"] as const;

export const customRequestSchema = z.object({
  forWhom: z.enum(CUSTOM_FOR_WHOM, { error: "err.sm_who" }),
  name: z.string({ error: "err.name1" }).trim().min(2, "err.name1").max(60),
  phone: tnPhone,
  // l'histoire racontée, aussi longue qu'elle veut
  note: opt(4000),
  channel: z.enum(["whatsapp", "call"]),
});

export const trackSchema = z.object({
  code: z
    .string({ error: "err.track_code" })
    .trim()
    .toUpperCase()
    .transform((v) => (v.startsWith("LD-") ? v : `LD-${v}`))
    .pipe(z.string().regex(/^LD-[A-Z0-9]{6}$/, "err.track_code")),
  phone: tnPhone,
});

export function firstErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
