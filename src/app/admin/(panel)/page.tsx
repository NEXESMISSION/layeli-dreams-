import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, CheckCircle2, MessageSquare, Package, Paintbrush, Truck, Wallet, WandSparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { countDevices } from "@/lib/alerts";
import { pushKey } from "@/lib/web-push";
import { formatPrice, timeAgo } from "@/lib/format";
import { StatusBadge, PageHeader } from "@/components/admin/ui";
import { OrdersChart } from "@/components/admin/OrdersChart";
import { AlertsCard } from "@/components/admin/Alerts";
import { GuardCard } from "@/components/admin/GuardCard";

export const metadata = { title: "Tableau de bord" };

function tunisDayKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(d);
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ refuse?: string }> }) {
  const user = await requireUser();
  const { refuse } = await searchParams;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const since = new Date(now.getTime() - 14 * 86_400_000);

  const [newCount, inProgress, shipped, deliveredMonth, revenue, unread, recent, lastDays, settings, mine, newCustom, devices] = await Promise.all([
    db.order.count({ where: { status: "new" } }),
    db.order.count({ where: { status: { in: ["confirmed", "preview", "in_production", "ready"] } } }),
    db.order.count({ where: { status: "shipped" } }),
    db.order.count({ where: { status: "delivered", updatedAt: { gte: monthStart } } }),
    db.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: monthStart }, status: { not: "cancelled" } } }),
    db.message.count({ where: { read: false } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { items: { select: { quantity: true } } } }),
    db.order.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    getSettings(),
    db.order.count({ where: { assignedToId: user.id, status: { notIn: ["delivered", "cancelled"] } } }),
    db.customRequest.count({ where: { status: "new" } }),
    countDevices(user.id),
  ]);

  // série des 14 derniers jours (heure de Tunis)
  const counts = new Map<string, number>();
  for (const o of lastDays) counts.set(tunisDayKey(o.createdAt), (counts.get(tunisDayKey(o.createdAt)) ?? 0) + 1);
  const chart = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now.getTime() - (13 - i) * 86_400_000);
    return {
      label: new Intl.DateTimeFormat("fr-FR", { day: "numeric", timeZone: "Africa/Tunis" }).format(d),
      full: new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Tunis" }).format(d),
      count: counts.get(tunisDayKey(d)) ?? 0,
    };
  });

  const todo = [
    !settings.whatsapp && { label: "Ajouter votre numéro WhatsApp (bouton de contact du site)", href: "/admin/parametres" },
    !settings.phone && { label: "Ajouter votre numéro de téléphone", href: "/admin/parametres" },
    !settings.instagram && !settings.facebook && { label: "Ajouter vos liens Instagram / Facebook", href: "/admin/parametres" },
    settings.courierMode === "manual" && { label: `Connecter l'API de votre livreur (${settings.courierName || "Best Delivery"})`, href: "/admin/parametres#livraison" },
  ].filter(Boolean) as { label: string; href: string }[];

  const tiles = [
    { label: "Nouvelles", sub: "à confirmer par téléphone", value: newCount, icon: BellRing, href: "/admin/commandes?statut=new", accent: newCount > 0 },
    { label: "En création", sub: "confirmées → prêtes", value: inProgress, icon: Paintbrush, href: "/admin/commandes?statut=en-cours" },
    { label: "Chez le livreur", sub: "expédiées", value: shipped, icon: Truck, href: "/admin/commandes?statut=shipped" },
    { label: "Livrées ce mois", sub: "", value: deliveredMonth, icon: CheckCircle2, href: "/admin/commandes?statut=delivered" },
  ];

  return (
    <>
      <PageHeader title={`Bonjour ${user.name.split(" ")[0]} 👋`} subtitle={mine > 0 ? `${mine} commande${mine > 1 ? "s" : ""} vous ${mine > 1 ? "sont" : "est"} assignée${mine > 1 ? "s" : ""}.` : "Voici ce qui se passe dans la boutique."} />

      {refuse && (
        <p className="mb-4 rounded-xl bg-coral-50 px-4 py-3 text-sm font-semibold text-coral-700">Cette page est réservée aux administrateurs.</p>
      )}

      <AlertsCard siteKey={pushKey()} devices={devices} home />

      {user.role === "admin" && (
        <Suspense fallback={<div className="a-card mb-3 p-4 text-[15px] font-extrabold text-muted">Sécurité : vérification…</div>}>
          <GuardCard />
        </Suspense>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={`a-card group p-4 transition hover:ring-night-200 ${t.accent ? "ring-2 ring-coral-300" : ""}`}>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-muted">{t.label}</span>
              <t.icon className={`size-4 ${t.accent ? "text-coral-500" : "text-night-400"}`} />
            </div>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">{t.value}</p>
            {t.sub && <p className="mt-0.5 text-xs text-muted">{t.sub}</p>}
          </Link>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[2fr_1fr]">
        <div className="a-card p-5">
          <OrdersChart data={chart} />
        </div>
        <div className="grid gap-3">
          <div className="a-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-muted">Chiffre du mois</span>
              <Wallet className="size-4 text-night-400" />
            </div>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">{formatPrice(revenue._sum.total ?? 0)}</p>
            <p className="mt-0.5 text-xs text-muted">commandes du mois, hors annulées</p>
          </div>
          <Link href="/admin/sur-mesure" className={`a-card flex items-center gap-3 p-5 transition hover:ring-night-200 ${newCustom > 0 ? "ring-2 ring-coral-300" : ""}`}>
            <span className="flex size-10 items-center justify-center rounded-xl bg-night-50 text-night-600"><WandSparkles className="size-5" /></span>
            <div className="flex-1">
              <p className="font-extrabold">{newCustom} demande{newCustom > 1 ? "s" : ""} sur mesure</p>
              <p className="text-xs text-muted">à rappeler ou à suivre sur WhatsApp</p>
            </div>
            <ArrowRight className="size-4 text-muted" />
          </Link>
          <Link href="/admin/messages" className="a-card flex items-center gap-3 p-5 transition hover:ring-night-200">
            <span className="flex size-10 items-center justify-center rounded-xl bg-night-50 text-night-600"><MessageSquare className="size-5" /></span>
            <div className="flex-1">
              <p className="font-extrabold">{unread} message{unread > 1 ? "s" : ""} non lu{unread > 1 ? "s" : ""}</p>
              <p className="text-xs text-muted">Formulaire de contact</p>
            </div>
            <ArrowRight className="size-4 text-muted" />
          </Link>
        </div>
      </div>

      {todo.length > 0 && user.role === "admin" && (
        <div className="a-card mt-3 p-5">
          <p className="font-extrabold">À compléter pour lancer la boutique</p>
          <ul className="mt-3 space-y-2">
            {todo.map((t) => (
              <li key={t.label}>
                <Link href={t.href} className="flex items-center gap-3 rounded-xl bg-[#f6f5fa] px-3 py-2.5 text-sm font-semibold hover:bg-night-50">
                  <span className="size-2 rounded-full bg-coral-400" />
                  <span className="flex-1">{t.label}</span>
                  <ArrowRight className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="a-card mt-3">
        <div className="flex items-center justify-between px-5 pt-5 pb-2">
          <p className="font-extrabold">Dernières commandes</p>
          <Link href="/admin/commandes" className="text-sm font-bold text-night-600">Tout voir →</Link>
        </div>
        {recent.length === 0 ? (
          <div className="flex flex-col items-center px-5 pt-6 pb-10 text-center text-sm text-muted">
            <Package className="size-8 text-night-300" />
            <p className="mt-2">Aucune commande pour l&apos;instant. Elles apparaîtront ici.</p>
          </div>
        ) : (
          <ul className="divide-y divide-ink/[0.06]">
            {recent.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/commandes/${o.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#faf9fd]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{o.customerName}</p>
                    <p className="text-xs text-muted">
                      {o.code} · {o.governorate} · {timeAgo(o.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold tabular-nums">{formatPrice(o.total)}</p>
                    <StatusBadge status={o.status} className="mt-0.5" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
