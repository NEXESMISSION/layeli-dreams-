import type { Hit, Visit } from "@prisma/client";
import { fieldName, pageName } from "@/lib/stats";
import { cn, formatPrice } from "@/lib/format";
import { NOT_OURS } from "@/lib/sources";

export const spell = (s: number) => (s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 >= 1 ? ` ${Math.round(s % 60)} s` : ""}` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
const hour = (d: Date) => new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis" }).format(d);

/** Le chemin d'une visite, pas à pas, en mots */
export function Journey({ visit, titles }: { visit: Visit & { hits: Hit[] }; titles: Map<string, string> }) {
  const lines = visit.hits.flatMap((h): { at: Date; text: string; strong?: boolean; bad?: boolean }[] => {
    const page = pageName(h.path, titles), what = (h.name ?? "").split(",").map((x) => titles.get(x) ?? x).join(", ");
    switch (h.type) {
      case "page": {
        // le temps passé sur cette page arrive dans un autre envoi, juste après
        const spent = visit.hits.filter((x) => x.type === "leave" && x.path === h.path && x.at >= h.at).reduce((n, x) => n + (x.value ?? 0), 0);
        return [{ at: h.at, text: spent ? `${page} (${spell(spent)})` : page }];
      }
      case "cart": return [{ at: h.at, text: `Au panier : ${what} · ${formatPrice(h.value ?? 0)}`, strong: true }];
      case "checkout": return [{ at: h.at, text: `Commence la commande · ${formatPrice(h.value ?? 0)}`, strong: true }];
      case "order": return [{ at: h.at, text: `Commande ${h.name} · ${formatPrice(h.value ?? 0)}`, strong: true }];
      case "lead": return [{ at: h.at, text: `Demande sur mesure ${h.name}`, strong: true }];
      case "contact": return [{ at: h.at, text: h.name === "whatsapp" ? "Touche WhatsApp" : h.name === "phone" ? "Touche Appeler" : "Écrit un message", strong: true }];
      case "refused": return [{ at: h.at, text: `Refusé : ${fieldName(h.name ?? "")}`, bad: true }];
      case "error": return NOT_OURS.test(h.name ?? "") ? [] : [{ at: h.at, text: `Erreur technique : ${h.name}`, bad: true }];
      case "rage": return [{ at: h.at, text: `Appuie sans résultat (${page})`, bad: true }];
      case "out": return [{ at: h.at, text: `Sort vers ${h.name}` }];
      default: return [];
    }
  });
  return (
    <ol className="space-y-1 border-s-2 border-night-100 ps-3 text-[13.5px]">
      {lines.map((l, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="shrink-0 text-muted tabular-nums">{hour(l.at)}</span>
          <span className={cn("min-w-0 break-words", l.strong && "font-extrabold", l.bad && "font-bold text-coral-700")}>{l.text}</span>
        </li>
      ))}
      {visit.field && visit.step < 4 && !visit.contacted && <li className="text-coral-700">Partie après le champ « {fieldName(visit.field)} »</li>}
    </ol>
  );
}
