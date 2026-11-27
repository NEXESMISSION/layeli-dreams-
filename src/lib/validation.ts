import { z } from "zod";
import { GOVERNORATES, MAX_PHOTOS_PER_ITEM } from "./constants";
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
  heroName: z.string().trim().min(1, "err.name_kid").max(40),
  partnerName: opt(40),
  age: opt(10),
  gender: z.enum(["boy", "girl"]).optional(),
  specialDate: opt(40),
  dedication: opt(400),
});

export type Personalization = z.infer<typeof personalizationSchema>;

export const cartItemSchema = z.object({
  storyId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(20),
  personalization: personalizationSchema,
  photoIds: z.array(z.uuid()).max(MAX_PHOTOS_PER_ITEM),
});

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
  name: z.string({ error: "err.name" }).trim().min(2, "err.name").max(60),
  phone: tnPhone,
  note: opt(300),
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
