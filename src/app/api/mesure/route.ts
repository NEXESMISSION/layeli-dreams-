import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendMetaEvent, type MetaServerEvent } from "@/lib/meta-capi";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";
import { SITE_URL } from "@/lib/site";
import { isRobot, readArrival } from "@/lib/sources";
import { TELEGRAM_TEST } from "@/lib/telegram";
import { readAgent, readCity } from "@/lib/visits";

/** Reçoit la mesure du site (src/lib/measure.ts). Rien sur la personne n'arrive ici, et son adresse internet n'est pas gardée. */
const id = z.string().regex(/^[a-z0-9]{12,24}$/), short = z.string().max(80).optional();
const TYPES = ["page", "leave", "product", "cart", "checkout", "order", "lead", "contact", "field", "refused", "error", "rage", "out", "speed"] as const;
const schema = z.object({
  v: id,
  s: id,
  back: z.boolean(),
  lang: z.string().max(5).default("fr"),
  from: z.object({ source: short, medium: short, campaign: short, content: short, click: short, referrer: z.string().max(120).optional() }),
  landing: z.string().max(160),
  events: z
    .array(z.object({ t: z.enum(TYPES), p: z.string().max(160).startsWith("/"), n: z.string().max(160).optional(), v: z.number().int().min(0).max(100_000_000).optional(), s: z.number().int().min(0).max(100).optional(), id: z.string().max(60).optional(), ago: z.number().min(0) }))
    .min(1)
    .max(40),
});
const STEP: Partial<Record<(typeof TYPES)[number], number>> = { product: 1, cart: 2, checkout: 3, order: 4 };
const META: Partial<Record<(typeof TYPES)[number], MetaServerEvent["name"]>> = { product: "ViewContent", cart: "AddToCart", checkout: "InitiateCheckout", contact: "Contact" };

const done = () => new NextResponse(null, { status: 204 });

export async function POST(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host"), origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return new NextResponse(null, { status: 403 });
  if (!TELEGRAM_TEST && host !== new URL(SITE_URL).host) return done();
  const ua = req.headers.get("user-agent") ?? "";
  // ni les robots, ni l'équipe connectée à l'admin
  if (isRobot(ua) || (await verifySession(req.cookies.get(SESSION_COOKIE)?.value))) return done();
  // large : chez les opérateurs tunisiens, des centaines de téléphones partagent la même adresse
  if (!rateLimit(`mesure:${await clientIp()}`, 1200, 10 * 60_000).ok) return done();

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { v, s, back, lang, from, landing, events } = parsed.data;
  const now = Date.now();
  const count = (t: string) => events.filter((e) => e.t === t);
  const pages = count("page").length, seconds = count("leave").reduce((n, e) => n + (e.v ?? 0), 0);
  // une commande n'est vraie que si le serveur l'a écrite (linkOrder) : ici on s'arrête à « commencée »
  const step = Math.min(3, Math.max(0, ...events.map((e) => STEP[e.t] ?? 0)));
  const more = {
    lastAt: new Date(),
    exit: events.at(-1)!.p,
    ...(events.some((e) => e.t === "lead" || e.t === "contact") ? { contacted: true } : {}),
    ...(count("field").length ? { field: count("field").at(-1)!.n } : {}),
  };
  const { device, os, browser } = readAgent(ua);
  const add = () => db.visit.updateMany({ where: { id: s, visitor: v }, data: { ...more, pages: { increment: pages }, seconds: { increment: seconds } } });

  try {
    if (!(await add()).count) {
      const first = { id: s, visitor: v, returning: back, startedAt: new Date(now - Math.min(events[0].ago, 60_000)), lang: lang === "ar" ? "ar" : "fr", device, os, browser, country: req.headers.get("x-vercel-ip-country")?.slice(0, 2) || null, city: readCity(req.headers), ...readArrival(from), landing, pages, seconds, ...more };
      try {
        await db.visit.create({ data: first });
      } catch (e) {
        // deux envois en même temps : l'autre vient de la créer
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
        if (!(await add()).count) return done();
      }
    }
    if (step) await db.visit.updateMany({ where: { id: s, step: { lt: step } }, data: { step } });
    await db.hit.createMany({ data: events.map((e) => ({ visitId: s, at: new Date(now - Math.min(e.ago, 3_600_000)), type: e.t, path: e.p, name: e.n ?? null, value: e.v ?? null, scroll: e.s ?? null })) });
    // un an et un mois d'histoire, pas plus : un ménage de temps en temps
    if (Math.random() < 0.002) await db.visit.deleteMany({ where: { startedAt: { lt: new Date(now - 395 * 86_400_000) } } });
  } catch {
    /* la base est occupée : on perd une mesure, jamais une cliente */
  }

  for (const e of events) {
    const name = META[e.t];
    if (name && e.id) sendMetaEvent({ name, eventId: e.id, at: now - e.ago, value: e.t === "contact" ? undefined : e.v, contentIds: e.t === "contact" ? undefined : e.n?.split(","), user: {}, visitor: v, url: SITE_URL + e.p });
  }
  return done();
}
