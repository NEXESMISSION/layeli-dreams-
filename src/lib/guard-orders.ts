import "server-only";
import { after } from "next/server";
import { db } from "./db";
import { warn } from "./guard";
import { currentVisit } from "./visits";

export type Strange = { visitor: string; orders: { id: string; code: string; customerName: string; phone: string; total: number; createdAt: Date }[] };

/**
 * Plusieurs commandes du même téléphone, avec des numéros différents : souvent un essai, une blague, ou quelqu'un qui commande pour deux familles.
 * Seulement celles qui attendent encore : confirmée ou annulée, la question est réglée.
 */
export async function strangeOrders(days = 30, visitor?: string): Promise<Strange[]> {
  const hits = await db.hit.findMany({
    where: { type: "order", at: { gt: new Date(Date.now() - days * 86_400_000) }, ...(visitor ? { visit: { visitor } } : {}) },
    select: { name: true, visit: { select: { visitor: true } } },
  });
  const who = new Map(hits.flatMap((h) => (h.name ? [[h.name, h.visit.visitor] as const] : [])));
  const orders = await db.order.findMany({
    where: { code: { in: [...who.keys()] }, status: { not: "cancelled" } },
    select: { id: true, code: true, customerName: true, phone: true, total: true, createdAt: true, status: true },
    orderBy: { createdAt: "asc" },
  });
  const by = Map.groupBy(orders, (o) => who.get(o.code)!);
  return [...by].flatMap(([v, list]) => (new Set(list.map((o) => o.phone)).size > 1 && list.some((o) => o.status === "new") ? [{ visitor: v, orders: list }] : []));
}

/** Juste après une commande : ce téléphone en a-t-il déjà passé une autre, avec un autre numéro ? */
export async function watchOrder(code: string, phone: string) {
  try {
    const v = await currentVisit();
    if (!v) return;
    after(async () => {
      try {
        // la mesure de cette commande n'est pas encore arrivée : on cherche les précédentes
        const before = await db.hit.findMany({ where: { type: "order", name: { not: code }, visit: { visitor: v.visitor }, at: { gt: new Date(Date.now() - 30 * 86_400_000) } }, select: { name: true } });
        const other = await db.order.findFirst({ where: { code: { in: before.flatMap((h) => h.name ?? []) }, phone: { not: phone }, status: { not: "cancelled" } }, select: { code: true, customerName: true } });
        if (other) await warn(`commande:${code}`, "Deux commandes du même téléphone", [`${code} et ${other.code} (${other.customerName}) ont été passées depuis le même téléphone, avec deux numéros différents.`, "Appelez avant de préparer."]);
      } catch (e) {
        console.error("[garde]", (e as Error).name);
      }
    });
  } catch {
    /* jamais au prix d'une commande */
  }
}
