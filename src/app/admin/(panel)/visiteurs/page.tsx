import Link from "next/link";
import { ArrowDown, ArrowUp, Bot, CircleAlert, Lightbulb, ThumbsUp, X } from "lucide-react";
import { Journey, spell } from "@/components/admin/Journey";
import { Refresh } from "@/components/admin/Refresh";
import { PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { cn, formatPrice, timeAgo } from "@/lib/format";
import { CHANNELS } from "@/lib/sources";
import { PERIODS, fieldName, getStats, pageName, type Period, type Row } from "@/lib/stats";

export const metadata = { title: "Visiteurs" };

const n = (x: number) => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
const rate = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(a && a / b < 0.1 ? 1 : 0).replace(".", ",")} %` : "–");
const flag = (code: string) => new Intl.DisplayNames("fr", { type: "region" }).of(code) ?? code;

export default async function VisitorsPage({ searchParams }: { searchParams: Promise<{ p?: string; source?: string }> }) {
  await requireUser();
  const q = await searchParams, period = (q.p && q.p in PERIODS ? q.p : "7") as Period, source = q.source?.slice(0, 60) || undefined;
  const s = await getStats(period, source);
  const { total, last } = s;
  const to = (o: { p?: string; source?: string | null }) => {
    const u = new URLSearchParams({ p: o.p ?? period }), src = o.source === undefined ? source : o.source;
    if (src) u.set("source", src);
    return `/admin/visiteurs?${u}`;
  };

  const tiles = [
    { label: "Visiteurs", value: n(total.visitors), now: total.visitors, was: last.visitors, sub: `${n(total.visits)} visites` },
    { label: "Commandes", value: n(total.orders), now: total.orders, was: last.orders, sub: `${rate(total.orders, total.visitors)} des visiteurs` },
    { label: "Ventes", value: formatPrice(total.money), now: total.money, was: last.money, sub: total.orders ? `panier moyen ${formatPrice(Math.round(total.basket / 100) * 100)}` : "hors annulées" },
    { label: "Temps sur le site", value: spell(total.seconds), now: total.seconds, was: last.seconds, sub: `${Math.round(total.bounced)} % repartent tout de suite` },
  ];

  return (
    <>
      <Refresh />
      <PageHeader
        title="Visiteurs"
        subtitle={
          <span className="inline-flex items-center gap-2">
            <span className={cn("size-2.5 rounded-full", s.live.length ? "bg-emerald-500" : "bg-ink/20")} />
            {s.live.length ? `${s.live.length} sur le site en ce moment` : "Personne sur le site en ce moment"}
          </span>
        }
        actions={
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-ink/10">
            {Object.entries(PERIODS).map(([k, label]) => (
              <Link key={k} href={to({ p: k })} scroll={false} className={cn("rounded-lg px-2.5 py-1.5 text-[13px] font-bold whitespace-nowrap sm:px-3", k === period ? "bg-night-800 text-white" : "text-ink/65 hover:text-ink")}>{label}</Link>
            ))}
          </div>
        }
      />

      {source && (
        <Link href={to({ source: null })} className="mb-3 inline-flex items-center gap-2 rounded-full bg-night-800 py-1.5 ps-4 pe-2.5 text-sm font-bold text-white">
          Seulement {source} <X className="size-4" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="a-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-bold text-muted">{t.label}</span>
              <Change now={t.now} was={t.was} />
            </div>
            <p className="mt-1.5 text-[1.6rem] leading-tight font-extrabold tabular-nums sm:text-3xl">{t.value}</p>
            <p className="mt-0.5 text-xs text-muted">{t.sub}</p>
          </div>
        ))}
      </div>

      {s.checks > 0 && (
        <p className="mt-3 text-[13px] text-muted">
          {n(s.checks)} visite{s.checks > 1 ? "s" : ""} automatique{s.checks > 1 ? "s" : ""} de Facebook, qui vérifie vos pubs : laissée{s.checks > 1 ? "s" : ""} de côté. Elles ne comptent pas dans cette page.
        </p>
      )}

      {s.advice.length > 0 && (
        <Box title="Ce que les chiffres disent">
          <ul className="grid gap-2 lg:grid-cols-2">
            {s.advice.map((a) => {
              const Icon = a.tone === "good" ? ThumbsUp : a.tone === "bad" ? CircleAlert : Lightbulb;
              return (
                <li key={a.title} className={cn("flex gap-3 rounded-xl p-3.5", a.tone === "good" ? "bg-emerald-50" : a.tone === "bad" ? "bg-coral-50" : "bg-night-50")}>
                  <Icon className={cn("mt-0.5 size-[18px] shrink-0", a.tone === "good" ? "text-emerald-700" : a.tone === "bad" ? "text-coral-700" : "text-night-600")} />
                  <div>
                    <p className="text-[15px] leading-snug font-extrabold">{a.title}</p>
                    <p className="mt-0.5 text-sm text-ink/75">{a.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Box>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title={period === "1" ? "Visiteurs, heure par heure" : "Visiteurs par jour"}><Bars data={s.series.map((d) => ({ ...d, n: d.visitors }))} unit="visiteur" /></Box>
        <Box title={period === "1" ? "Commandes, heure par heure" : "Commandes par jour"}><Bars data={s.series.map((d) => ({ ...d, n: d.orders }))} unit="commande" /></Box>
      </div>

      <Box title="Jusqu'où vont-elles ?" text="Sur toutes les personnes venues, combien arrivent à chaque étape.">
        <ol className="space-y-2.5">
          {s.funnel.map((f, i) => (
            <li key={f.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 sm:grid-cols-[13rem_1fr_7.5rem] sm:items-center">
              <span className="text-sm font-bold">{f.label}</span>
              <span className="order-3 col-span-2 mt-1 block h-3 rounded-[4px] bg-ink/[0.05] sm:order-none sm:col-span-1 sm:mt-0 sm:h-6">
                <span className="block h-full rounded-[4px] bg-[#6556c4]" style={{ width: `${s.funnel[0].n ? Math.max(f.n ? 0.8 : 0, (f.n / s.funnel[0].n) * 100) : 0}%` }} />
              </span>
              <span className="text-end text-sm tabular-nums"><b>{n(f.n)}</b>{i > 0 && <span className="text-muted"> · {rate(f.n, s.funnel[0].n)}</span>}</span>
            </li>
          ))}
        </ol>
      </Box>

      <Box title="D'où viennent-elles, et qui achète ?" text="Touchez une source pour ne voir qu'elle dans toute la page. Une personne revenue seule reste comptée pour la pub qui l'avait amenée (30 jours).">
        <Sources rows={s.sources} href={(name) => to({ source: name })} />
      </Box>

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="Campagnes et liens" text="Chaque pub et chaque lien court (page Liens)."><Sources rows={s.campaigns} empty="Utilisez les liens de la page « Liens » : chacun aura sa ligne ici." /></Box>
        <Box title="Vos publicités, une par une" text="Le nom de la pub dans Facebook ou TikTok."><Sources rows={s.ads} empty="Rien pour l'instant. Collez les paramètres de la page « Liens » dans vos pubs." /></Box>
      </div>

      <Box title="Vos produits">
        <Table head={["Produit", "Vues", "Au panier", "Vendus"]} rows={s.products.slice(0, 15).map((p) => [p.title, n(p.views), p.carts ? `${n(p.carts)} · ${rate(p.carts, p.views)}` : "0", n(p.sold)])} />
      </Box>

      <Box title="Vos pages">
        <Table
          head={["Page", "Vues", "Temps", "Descendue à", "Quittée ici", "S'affiche en"]}
          rows={s.pages.slice(0, 15).map((p) => [pageName(p.path, s.titles), n(p.views), p.leaves ? spell(p.seconds / p.views) : "–", p.leaves ? `${Math.round(p.scroll / p.leaves)} %` : "–", n(p.exits), p.ms ? `${(p.ms / 1000).toFixed(1).replace(".", ",")} s` : "–"])}
        />
      </Box>

      <div className="grid gap-3 lg:grid-cols-2">
        <Box title="Là où ça bloque" text="Champs refusés, appuis sans réponse, erreurs techniques.">
          <Table head={["Quoi", "Page", "Fois"]} rows={s.troubles.slice(0, 10).map((t) => [t.type === "refused" ? `Refusé : ${fieldName(t.name)}` : t.type === "rage" ? "Appuie sans résultat" : t.name, pageName(t.path, s.titles), n(t.n)])} empty="Rien ne bloque. 👌" />
        </Box>
        <Box title="Le dernier champ touché avant de partir" text="Personnes qui ont commencé à remplir, sans finir.">
          <Lines rows={s.fields.slice(0, 8).map((f) => ({ name: fieldName(f.name), n: f.n }))} empty="Personne n'a laissé un formulaire en route." />
        </Box>
      </div>

      <Box title="Quand sont-elles là ?" text="Plus c'est foncé, plus il y a de monde. C'est le bon moment pour publier et répondre."><Heat data={s.heat} /></Box>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Box title="Villes" text="D'après la connexion : souvent Tunis à la place de la vraie ville."><Lines rows={s.cities.slice(0, 8)} /></Box>
        <Box title="Appareils"><Lines rows={s.devices} /><div className="mt-4"><Lines rows={s.systems.slice(0, 5)} /></div></Box>
        <Box title="Navigateur" text="« Dans Instagram » : ouvert depuis l'application."><Lines rows={s.browsers.slice(0, 7)} /></Box>
        <Box title="Langue"><Lines rows={s.langs} /></Box>
        <Box title="Première fois ou retour"><Lines rows={s.loyal} /></Box>
        <Box title="Hors de Tunisie" text="La famille à l'étranger, peut-être."><Lines rows={s.countries.slice(0, 6).map((c) => ({ name: flag(c.name), n: c.n }))} empty="Tout le monde est en Tunisie." /></Box>
      </div>

      {!source && (
        <Box title="Google, Bing et les IA lisent votre site" text="Leurs robots, comptés à part : jamais mélangés à vos visiteurs. Plus ils passent, plus vos pages sont à jour chez eux." icon={<Bot className="size-4 text-night-400" />}>
          <Table head={["Qui", "Pages lues", "Dernier passage", "Dernière page"]} rows={s.robots.map((r) => [r.bot, n(r.hits), timeAgo(r.lastAt), pageName(r.lastPath, s.titles)])} empty="Aucun robot sur cette période." />
        </Box>
      )}

      <Box title="Les dernières visites, pas à pas" text="Sans nom ni numéro : seulement ce qui s'est passé.">
        {s.recent.length === 0 ? <Empty>Aucune visite sur cette période.</Empty> : (
          <ul className="divide-y divide-ink/[0.06]">
            {s.recent.map((v) => (
              <li key={v.id}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-0.5 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
                    <b className="min-w-0">{v.source}{v.campaign && <span className="font-bold text-muted"> · {v.campaign}</span>}</b>
                    <Step v={v} />
                    <span className="ms-auto text-xs text-muted">{[v.city, v.device === "mobile" ? v.os : "Ordinateur", spell(v.seconds), timeAgo(v.lastAt)].filter(Boolean).join(" · ")}</span>
                  </summary>
                  <div className="pt-1 pb-4"><Journey visit={v} titles={s.titles} /></div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Box>
      <p className="mt-4 text-center text-xs text-muted">Vos propres visites ne comptent pas tant que vous êtes connecté à l&apos;admin sur cet appareil.</p>
    </>
  );
}

function Box({ title, text, icon, children }: { title: string; text?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="a-card mt-3 min-w-0 p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold tracking-normal">{icon}{title}</h2>
      {text && <p className="mt-0.5 text-[13px] text-muted">{text}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="py-3 text-sm text-muted">{children}</p>;

/** Par rapport à la période d'avant. Rien à comparer = rien d'écrit. */
function Change({ now, was }: { now: number; was: number }) {
  if (!was || now === was) return null;
  const d = Math.round(((now - was) / was) * 100), up = now > was;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-extrabold tabular-nums", up ? "text-emerald-700" : "text-coral-700")} title="par rapport à la période d'avant">
      {up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}{Math.abs(d) > 999 ? "×" + Math.round(now / was) : `${Math.abs(d)} %`}
    </span>
  );
}

function Step({ v }: { v: { step: number; contacted: boolean } }) {
  const [text, cls] = v.step === 4 ? ["A commandé", "bg-emerald-100 text-emerald-800"] : v.contacted ? ["Nous a contactés", "bg-emerald-50 text-emerald-800"] : v.step === 3 ? ["Commande commencée", "bg-coral-100 text-coral-700"] : v.step === 2 ? ["Panier", "bg-gold/25 text-ink"] : v.step === 1 ? ["A vu un produit", "bg-night-50 text-night-700"] : ["", ""];
  return text ? <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-extrabold", cls)}>{text}</span> : null;
}

/** Une seule série, une seule couleur ; l'info-bulle au survol, au doigt ou au clavier, et le tableau pour les lecteurs d'écran */
function Bars({ data, unit }: { data: { label: string; full: string; n: number; future: boolean }[]; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.n)), top = max <= 4 ? max : Math.ceil(max / 2) * 2, ticks = max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, top / 2, top];
  const every = Math.ceil(data.length / 8);
  return (
    <figure>
      <div className="relative h-36 ps-7" aria-hidden>
        {ticks.map((t) => (
          <div key={t} className="absolute end-0 start-7 border-t border-ink/[0.06]" style={{ bottom: `${(t / top) * 100}%` }}>
            <span className="absolute -top-2 -start-7 w-6 text-end text-[10.5px] text-muted tabular-nums">{n(t)}</span>
          </div>
        ))}
        <div className="relative flex h-full items-end gap-[2px]">
          {data.map((d, i) => (
            <div key={i} tabIndex={0} className="group relative flex h-full flex-1 items-end outline-none">
              <div className="w-full rounded-t-[4px] bg-[#6556c4] group-hover:bg-night-700 group-focus:bg-night-700" style={{ height: `${(d.n / top) * 100}%`, minHeight: d.n ? 3 : 0 }} />
              {!d.future && (
                <div className={cn("pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lift group-hover:block group-focus:block", i < data.length / 3 ? "start-0" : i > (data.length * 2) / 3 ? "end-0" : "left-1/2 -translate-x-1/2")}>
                  <b className="tabular-nums">{n(d.n)}</b> {unit}{d.n > 1 ? "s" : ""}<span className="block text-white/65">{d.full}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-[2px] ps-7 text-[10.5px] text-muted" aria-hidden>
        {data.map((d, i) => <span key={i} className="flex-1 text-center whitespace-nowrap">{i % every === 0 ? <span className="inline-block -mx-4">{d.label}</span> : ""}</span>)}
      </div>
      <table className="sr-only"><tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.full}</th><td>{d.n}</td></tr>)}</tbody></table>
    </figure>
  );
}

function Table({ head, rows, empty = "Rien pour l'instant." }: { head: string[]; rows: (string | number)[][]; empty?: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full text-sm">
        <thead><tr className="text-start text-xs text-muted">{head.map((h, i) => <th key={h} scope="col" className={cn("pb-2 font-bold whitespace-nowrap", i ? "ps-4 text-end" : "text-start")}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink/[0.06]">
          {rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={cn("py-2", j ? "ps-4 text-end whitespace-nowrap tabular-nums" : "min-w-36 font-bold break-words")}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

function Sources({ rows, href, empty }: { rows: Row[]; href?: (name: string) => string; empty?: string }) {
  if (!rows.length) return <Empty>{empty ?? "Aucune visite sur cette période."}</Empty>;
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full text-sm">
        <thead><tr className="text-xs text-muted">{["Source", "Visiteurs", "Panier", "Commandes", "Ventes"].map((h, i) => <th key={h} scope="col" className={cn("pb-2 font-bold whitespace-nowrap", i ? "ps-4 text-end" : "text-start")}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink/[0.06]">
          {rows.slice(0, 12).map((r) => (
            <tr key={r.name}>
              <td className="min-w-32 py-2 font-bold break-words">
                {href ? <Link href={href(r.name)} className="underline decoration-ink/20 underline-offset-4 hover:decoration-ink">{r.name}</Link> : r.name}
                {href && r.channel && <span className="ms-2 text-xs font-bold whitespace-nowrap text-muted">{CHANNELS[r.channel]}</span>}
              </td>
              <td className="ps-4 text-end tabular-nums">{n(r.visitors)}</td>
              <td className="ps-4 text-end tabular-nums">{n(r.carts)}</td>
              <td className="ps-4 text-end whitespace-nowrap tabular-nums"><b>{n(r.orders)}</b>{r.orders > 0 && <span className="text-muted"> · {rate(r.orders, r.visitors)}</span>}</td>
              <td className="ps-4 text-end whitespace-nowrap tabular-nums">{r.money ? formatPrice(r.money) : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Lines({ rows, empty = "Rien pour l'instant." }: { rows: { name: string; n: number }[]; empty?: string }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const all = rows.reduce((a, r) => a + r.n, 0), max = Math.max(...rows.map((r) => r.n));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.name} className="text-sm">
          <div className="flex justify-between gap-3"><span className="min-w-0 truncate font-bold">{r.name}</span><span className="tabular-nums">{n(r.n)} <span className="text-muted">· {rate(r.n, all)}</span></span></div>
          <div className="mt-1 h-1.5 rounded-full bg-ink/[0.05]"><div className="h-full rounded-full bg-[#6556c4]" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
function Heat({ data }: { data: number[][] }) {
  const max = Math.max(1, ...data.flat());
  return (
    <div className="grid grid-cols-[2.6rem_repeat(12,1fr)] gap-[2px] text-[10.5px] text-muted sm:grid-cols-[5rem_repeat(12,1fr)]">
      {data.map((row, d) => [
        <span key={d} className="self-center text-xs font-bold text-ink/70">{DAYS[d].slice(0, 3)}<span className="hidden sm:inline">{DAYS[d].slice(3)}</span></span>,
        ...row.map((v, h) => (
          <span key={`${d}-${h}`} tabIndex={v ? 0 : undefined} className="group relative h-7 rounded-[4px] bg-ink/[0.04] outline-none">
            <span className="block h-full rounded-[4px] bg-[#4b3fa3]" style={{ opacity: v ? 0.15 + (v / max) * 0.85 : 0 }} />
            <span className={cn("pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lift group-hover:block group-focus:block", h > 7 ? "end-0" : "start-0")}>{DAYS[d]}, {h * 2}h – {h * 2 + 2}h : <b>{v}</b> visite{v > 1 ? "s" : ""}</span>
          </span>
        )),
      ])}
      <span />
      {data[0].map((_, h) => <span key={h} className="text-center tabular-nums">{h * 2}h</span>)}
    </div>
  );
}
