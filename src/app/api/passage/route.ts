import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { botName } from "@/lib/sources";

/** Un robot connu (Google, ChatGPT…) vient de lire une page : src/proxy.ts le dit ici, sans le faire attendre */
export async function POST(req: NextRequest) {
  const bot = botName(req.headers.get("user-agent") ?? "");
  const path = (req.nextUrl.searchParams.get("p") ?? "/").slice(0, 160);
  if (bot && path.startsWith("/") && rateLimit("passage", 600, 60_000).ok) {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());
    await db.botDay
      .upsert({ where: { day_bot: { day, bot } }, create: { day, bot, hits: 1, lastPath: path }, update: { hits: { increment: 1 }, lastAt: new Date(), lastPath: path } })
      .catch(() => {});
  }
  return new NextResponse(null, { status: 204 });
}
