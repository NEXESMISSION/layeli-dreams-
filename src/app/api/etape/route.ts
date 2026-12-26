import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { PUZZLE_ID, STICKERS_COUNT } from "@/lib/constants";
import { formatPrice } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import { esc, tell, TELEGRAM_TEST } from "@/lib/telegram";

/**
 * Ce qui se passe avant une commande (src/lib/track.ts l'envoie) → un message Telegram à la boutique.
 * Jamais le nom ni le téléphone de la visiteuse : elle n'a encore rien envoyé.
 * Les titres et les prix viennent de la base, pas du navigateur.
 */
const schema = z.object({
  step: z.enum(["cart", "checkout", "whatsapp", "phone"]),
  items: z.array(z.object({ slug: z.string().max(80), quantity: z.number().int().min(1).max(20) })).max(10).default([]),
  from: z.string().max(200).default(""),
  page: z.string().max(200).default(""),
});

const done = () => new NextResponse(null, { status: 204 });

export async function POST(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const origin = req.headers.get("origin");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return new NextResponse(null, { status: 403 });
  // le site ouvert sur l'ordinateur de travail ne sonne pas, ni l'équipe connectée à l'admin
  if (!TELEGRAM_TEST && host !== new URL(SITE_URL).host) return done();
  if (await verifySession(req.cookies.get(SESSION_COOKIE)?.value)) return done();
  if (!rateLimit(`etape:${await clientIp()}`, 12, 15 * 60_000).ok) return done();

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const { step, items, page } = parsed.data;
  const from = parsed.data.from.replace(/[^\p{L}\p{N} ._/-]/gu, "").trim().slice(0, 60);

  const lines: string[] = [];
  let total = 0;
  if (step === "cart" || step === "checkout") {
    const [stories, settings] = await Promise.all([
      db.story.findMany({ where: { slug: { in: items.map((i) => i.slug) }, active: true }, select: { slug: true, title: true, price: true } }),
      getSettings(),
    ]);
    const known = new Map(stories.map((s) => [s.slug, s]));
    if (settings.puzzlePrice > 0) known.set("puzzle-photo", { slug: PUZZLE_ID, title: "Puzzle photo 120 pièces", price: settings.puzzlePrice });
    if (settings.stickersPrice > 0) known.set("pack-stickers", { slug: "pack-stickers", title: `Pack de ${STICKERS_COUNT} stickers`, price: settings.stickersPrice });
    for (const i of items) {
      const p = known.get(i.slug);
      if (!p) continue;
      total += p.price * i.quantity;
      lines.push(`${i.quantity > 1 ? `${i.quantity} × ` : ""}${esc(p.title)}`);
    }
    if (!lines.length) return done();
  }

  const title = {
    cart: `🛒 <b>Ajouté au panier · ${formatPrice(total)}</b>`,
    checkout: `✍️ <b>Commande commencée · ${formatPrice(total)}</b>`,
    whatsapp: "💬 <b>Clic sur WhatsApp</b>",
    phone: "📞 <b>Clic sur Appeler</b>",
  }[step];
  const where = step === "whatsapp" || step === "phone" ? /^\/[\w/-]*$/.exec(page)?.[0] : null;
  // un article au panier arrive sans sonner : seule la suite fait du bruit
  await tell([title, ...lines, where && `Depuis la page ${where === "/" ? "d'accueil" : esc(where)}`, from && `📣 ${esc(from)}`], [], { silent: step === "cart" });
  return done();
}
