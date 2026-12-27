import Link from "next/link";
import { Phone, Search, ShoppingBag } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from "@/lib/constants";
import { cn, formatPrice, prettyPhone, telLink, timeAgo } from "@/lib/format";
import { EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Commandes" };

const PER_PAGE = 30;
const GROUPS: Record<string, { label: string; statuses?: OrderStatus[] }> = {
  toutes: { label: "Toutes" },
  new: { label: "Nouvelles", statuses: ["new"] },
  "en-cours": { label: "En cours", statuses: ["confirmed", "preview", "in_production", "ready"] },
  shipped: { label: "Expédiées", statuses: ["shipped"] },
  delivered: { label: "Livrées", statuses: ["delivered"] },
  cancelled: { label: "Annulées", statuses: ["cancelled"] },
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; q?: string; page?: string; moi?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const groupKey = sp.statut && (GROUPS[sp.statut] || ORDER_STATUSES.includes(sp.statut as OrderStatus)) ? sp.statut : "toutes";
  const statuses = GROUPS[groupKey]?.statuses ?? (ORDER_STATUSES.includes(groupKey as OrderStatus) ? [groupKey as OrderStatus] : undefined);
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const onlyMine = sp.moi === "1";

  const where: Prisma.OrderWhereInput = {
    ...(statuses ? { status: { in: statuses } } : {}),
    ...(onlyMine ? { assignedToId: user.id } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q.replace(/\s/g, "") } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [orders, total, grouped] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { items: { select: { quantity: true } }, assignedTo: { select: { name: true } } },
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countBy = Object.fromEntries(grouped.map((g) => [g.status, g._count])) as Record<string, number>;
  const groupCount = (k: string) =>
    GROUPS[k].statuses ? GROUPS[k].statuses!.reduce((n, s) => n + (countBy[s] ?? 0), 0) : Object.values(countBy).reduce((a, b) => a + b, 0);

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { statut: groupKey === "toutes" ? undefined : groupKey, q: q || undefined, moi: onlyMine ? "1" : undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/admin/commandes${s ? `?${s}` : ""}`;
  };
  const pages = Math.ceil(total / PER_PAGE);

  return (
    <>
      <PageHeader title="Commandes" subtitle={`${total} commande${total > 1 ? "s" : ""}${statuses && !GROUPS[groupKey] ? ` · ${STATUS_LABELS[groupKey as OrderStatus]}` : ""}`} />

      <form action="/admin/commandes" className="relative mb-3">
        {groupKey !== "toutes" && <input type="hidden" name="statut" value={groupKey} />}
        {onlyMine && <input type="hidden" name="moi" value="1" />}
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <input name="q" defaultValue={q} placeholder="Rechercher : code, nom, téléphone, ville…" className="a-field py-3 pl-10" />
      </form>

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {Object.entries(GROUPS).map(([k, g]) => (
          <Link
            key={k}
            href={qs({ statut: k === "toutes" ? undefined : k, page: undefined })}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ring-1 transition",
              groupKey === k ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink/70 ring-ink/10 hover:ring-ink/20",
            )}
          >
            {g.label}
            <span className={cn("rounded-full px-1.5 text-xs tabular-nums", groupKey === k ? "bg-white/20" : "bg-ink/[0.06]")}>{groupCount(k)}</span>
          </Link>
        ))}
        <Link
          href={qs({ moi: onlyMine ? undefined : "1", page: undefined })}
          className={cn("shrink-0 rounded-full px-3.5 py-2 text-sm font-bold ring-1", onlyMine ? "bg-coral-500 text-white ring-coral-500" : "bg-white text-ink/70 ring-ink/10")}
        >
          Mes commandes
        </Link>
      </div>

      {orders.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="size-6" />} title="Aucune commande" text={q ? "Aucun résultat pour cette recherche." : "Les nouvelles commandes du site apparaîtront ici."} />
      ) : (
        <>
          {/* Mobile : cartes */}
          <ul className="space-y-2 md:hidden">
            {orders.map((o) => (
              <li key={o.id} className="a-card flex items-stretch overflow-hidden">
                <Link href={`/admin/commandes/${o.id}`} className="min-w-0 flex-1 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-extrabold">
                      {o.customerName}
                      {o.lang === "ar" && <span className="ms-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">AR</span>}
                    </p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {o.code} · {[...new Set([o.governorate, o.city])].join(", ")}
                  </p>
                  <p className="mt-1 flex justify-between text-sm">
                    <span className="text-muted">
                      {o.items.reduce((n, i) => n + i.quantity, 0)} article(s) · {timeAgo(o.createdAt)}
                    </span>
                    <span className="font-extrabold tabular-nums">{formatPrice(o.total)}</span>
                  </p>
                </Link>
                <a href={telLink(o.phone)} className="flex w-14 shrink-0 items-center justify-center border-l border-ink/[0.06] text-night-600 active:bg-night-50" aria-label={`Appeler ${o.customerName}`}>
                  <Phone className="size-5" />
                </a>
              </li>
            ))}
          </ul>

          {/* Bureau : tableau */}
          <div className="a-card hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf9fd] text-xs font-extrabold tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Commande</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Ville</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Assignée</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/[0.06]">
                {orders.map((o) => (
                  <tr key={o.id} className="group relative hover:bg-[#faf9fd]">
                    <td className="px-4 py-3">
                      <Link href={`/admin/commandes/${o.id}`} className="font-extrabold after:absolute after:inset-0">{o.code}</Link>
                      <p className="text-xs text-muted">{timeAgo(o.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold">
                        {o.customerName}
                        {o.lang === "ar" && <span className="ms-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">AR</span>}
                      </p>
                      <p className="text-xs text-muted">{prettyPhone(o.phone)}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">{[...new Set([o.city, o.governorate])].join(", ")}</td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums">{formatPrice(o.total)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-muted">{o.assignedTo?.name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              {page > 1 ? <Link href={qs({ page: String(page - 1) })} className="a-btn-ghost">← Précédent</Link> : <span />}
              <span className="text-muted">Page {page} / {pages}</span>
              {page < pages ? <Link href={qs({ page: String(page + 1) })} className="a-btn-ghost">Suivant →</Link> : <span />}
            </div>
          )}
        </>
      )}
    </>
  );
}
