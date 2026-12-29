import Link from "next/link";
import { ArrowRight, Bot, CircleAlert, CircleCheck, CircleHelp, KeyRound, ShieldAlert, ShieldCheck, TriangleAlert, UserCog } from "lucide-react";
import { Refresh } from "@/components/admin/Refresh";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { cn, timeAgo } from "@/lib/format";
import { tunisDay } from "@/lib/guard";
import { getGuard, verdict, type Tone } from "@/lib/guard-state";

export const metadata = { title: "Sécurité" };

const LOOK: Record<Tone, { icon: typeof CircleCheck; ink: string; bg: string; word: string }> = {
  ok: { icon: CircleCheck, ink: "text-emerald-700", bg: "bg-emerald-50", word: "Bon" },
  watch: { icon: TriangleAlert, ink: "text-amber-700", bg: "bg-amber-50", word: "À regarder" },
  bad: { icon: CircleAlert, ink: "text-coral-700", bg: "bg-coral-50", word: "À régler" },
  unknown: { icon: CircleHelp, ink: "text-ink/60", bg: "bg-ink/[0.05]", word: "Pas pu vérifier" },
};
const WHAT: Record<string, [string, typeof Bot]> = {
  login_fail: ["Mauvais mot de passe", KeyRound],
  login_block: ["Connexion bloquée : trop d'essais", KeyRound],
  login_ok: ["Connexion", KeyRound],
  admin: ["Changement", UserCog],
  probe: ["Un robot cherche une faille", Bot],
  robot: ["Un robot remplit un formulaire", Bot],
  track: ["Code de commande faux", TriangleAlert],
  upload: ["Trop de photos envoyées", TriangleAlert],
  flood: ["Trop de formulaires envoyés", TriangleAlert],
};
/** Ce qui compte comme un essai arrêté, dans le petit graphique */
const STOPPED = ["login_fail", "login_block", "probe", "robot", "track", "upload", "flood"];

export default async function SecurityPage() {
  await requireUser({ admin: true });
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86_400_000));
  const [g, recent, perDay, first] = await Promise.all([
    getGuard(),
    db.guard.findMany({ where: { kind: { in: Object.keys(WHAT) } }, orderBy: { lastAt: "desc" }, take: 40 }),
    db.guard.groupBy({ by: ["day"], where: { kind: { in: STOPPED }, day: { gte: tunisDay(days[0]) } }, _sum: { count: true } }),
    db.guard.findFirst({ orderBy: { id: "asc" }, select: { firstAt: true } }),
  ]);
  const look = LOOK[g.tone], Shield = g.tone === "ok" ? ShieldCheck : ShieldAlert;
  const bars = days.map((d) => ({
    n: perDay.find((r) => r.day === tunisDay(d))?._sum.count ?? 0,
    label: new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Africa/Tunis" }).format(d),
    full: new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Tunis" }).format(d),
  }));
  const top = Math.max(1, ...bars.map((b) => b.n)), stopped = bars.reduce((x, b) => x + b.n, 0);
  const since = first && +first.firstAt > Date.now() - 7 * 86_400_000 ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Tunis" }).format(first.firstAt) : null;

  return (
    <>
      <Refresh every={60} />
      <PageHeader title="Sécurité" subtitle="Vérifiée à l'instant, et chaque matin toute seule." />

      <section className={cn("flex items-center gap-4 rounded-2xl p-5 sm:p-6", look.bg)}>
        <Shield className={cn("size-12 shrink-0 sm:size-14", look.ink)} strokeWidth={1.8} />
        <div>
          <p className={cn("text-2xl leading-tight font-extrabold sm:text-3xl", look.ink)}>{verdict(g)}</p>
          <p className="mt-1 text-[15px] text-ink/75">
            {g.tone === "ok" ? "Rien à faire. Telegram vous prévient si quelque chose change." : g.tone === "unknown" ? "Une vérification n'a pas répondu. Rouvrez la page dans un moment." : "Commencez par le premier de la liste."}
          </p>
        </div>
      </section>

      <ul className="mt-3 grid gap-3 lg:grid-cols-2">
        {g.checks.map((c) => {
          const l = LOOK[c.tone], open = c.tone === "bad" || c.tone === "watch";
          return (
            <li key={c.id} className={cn("a-card flex gap-3.5 p-4", open && "lg:col-span-2")}>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", l.bg)}><l.icon className={cn("size-5", l.ink)} /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-extrabold">{c.name}<span className={cn("text-xs font-bold", l.ink)}>{l.word}</span></p>
                <p className="mt-0.5 text-sm break-words text-ink/75">{c.text}</p>
                {c.todo && <p className="mt-1.5 text-sm font-bold">{c.todo}</p>}
                {open && c.href && <Link href={c.href} className="a-btn-ghost mt-3 min-h-10">{c.go} <ArrowRight className="size-4" /></Link>}
              </div>
            </li>
          );
        })}
      </ul>

      <section className="a-card mt-3 p-4 sm:p-5">
        <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Essais arrêtés, par jour</h2>
        <p className="mt-0.5 text-[13px] text-muted">{stopped ? `${stopped} en 14 jours : robots, mauvais mots de passe, formulaires en trop.` : "Rien en 14 jours."}</p>
        <ol className="mt-4 flex h-28 items-end gap-0.5 sm:gap-1.5">
          {bars.map((b) => (
            <li key={b.full} title={`${b.full} : ${b.n}`} aria-label={`${b.full} : ${b.n}`} className="flex h-full flex-1 flex-col items-center justify-end">
              {b.n > 0 && <span className="text-[11px] leading-4 font-bold tabular-nums">{b.n}</span>}
              <span className="w-full max-w-8 rounded-t-[4px] bg-[#6556c4]" style={{ height: b.n ? `${Math.max(3, (b.n / top) * 68)}%` : 2, opacity: b.n ? 1 : 0.2 }} />
              <span className="mt-1 text-[11px] leading-4 text-muted tabular-nums">{b.label}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="a-card mt-3 p-4 sm:p-5">
        <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Ce qui s'est passé</h2>
        <p className="mt-0.5 text-[13px] text-muted">{since ? `La mémoire a commencé le ${since}. ` : ""}Les adresses internet ne sont pas gardées.</p>
        {recent.length ? (
          <ul className="mt-2 divide-y divide-ink/[0.06]">
            {recent.map((r) => {
              const [label, Icon] = WHAT[r.kind];
              return (
                <li key={String(r.id)} className="flex items-start gap-3 py-3">
                  <Icon className="mt-0.5 size-[18px] shrink-0 text-night-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold break-words">{r.kind === "admin" ? r.detail : label}{r.count > 1 && <span className="ml-1.5 text-muted tabular-nums">× {r.count}</span>}</p>
                    <p className="text-xs break-words text-muted">{[r.kind !== "admin" && r.detail, r.place, r.device].filter(Boolean).join(" · ")}</p>
                  </div>
                  <time dateTime={r.lastAt.toISOString()} className="shrink-0 text-xs text-muted">{timeAgo(r.lastAt)}</time>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted">Rien pour le moment.</p>
        )}
      </section>
    </>
  );
}
