import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { once, tunisDay } from "@/lib/guard";
import { getGuard, verdict } from "@/lib/guard-state";
import { SITE_URL } from "@/lib/site";
import { esc, tell } from "@/lib/telegram";

/**
 * Chaque matin (vercel.json), tout est vérifié même si personne n'ouvre l'admin.
 * Un problème → un message. Rien de nouveau → silence. Le lundi, un petit « tout va bien » sans bruit : la preuve que la garde tourne.
 * Ouvrir cette adresse soi-même ne sert à rien : elle ne travaille qu'une fois par jour, et ne répond rien.
 */
export async function GET(req: NextRequest) {
  const done = () => new Response(null, { status: 204 });
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return done();
  if (!(await once("jour"))) return done();

  const g = await getGuard();
  const wrong = g.checks.filter((c) => c.tone === "bad" || c.tone === "watch");
  // déjà dit cette semaine : on ne le répète pas chaque matin (un vrai problème, si)
  const said = new Set((await db.guard.findMany({ where: { kind: "alert", who: { startsWith: "etat:" }, day: { gt: tunisDay(new Date(Date.now() - 7 * 86_400_000)) } }, select: { who: true } })).map((r) => r.who));
  const fresh = wrong.filter((c) => c.tone === "bad" || !said.has(`etat:${c.id}`));
  const buttons = [{ text: "Voir la sécurité", url: `${SITE_URL}/admin/securite` }];
  if (fresh.length) {
    const sent = await tell([`🛡️ <b>Sécurité : ${esc(verdict(g))}</b>`, ...fresh.flatMap((c) => ["", `${c.tone === "bad" ? "🔴" : "🟠"} <b>${esc(c.name)}</b>`, esc(c.text), c.todo && `→ ${esc(c.todo)}`])], buttons);
    if (sent) for (const c of fresh) await once(`etat:${c.id}`);
  } else if (new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "Africa/Tunis" }).format(new Date()) === "Mon") {
    await tell([`🛡️ <b>Sécurité de la semaine : ${esc(verdict(g).toLowerCase())}</b>`, `${g.checks.filter((c) => c.tone === "ok").length} vérifications sur ${g.checks.length} sont bonnes.`], buttons, { silent: true });
  }
  // un an de mémoire suffit
  await db.guard.deleteMany({ where: { lastAt: { lt: new Date(Date.now() - 365 * 86_400_000) } } });
  return done();
}
