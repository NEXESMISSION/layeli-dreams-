import Link from "next/link";
import { ChevronRight, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/format";
import { getGuard, verdict } from "@/lib/guard-state";

/** Sur l'accueil de l'admin : la sécurité en une ligne */
export async function GuardCard() {
  const g = await getGuard(), good = g.tone === "ok", first = g.checks[0];
  const Shield = good ? ShieldCheck : ShieldAlert;
  return (
    <Link href="/admin/securite" className={cn("a-card mb-3 flex items-center gap-3 p-4", g.tone === "bad" && "ring-2 ring-coral-300")}>
      <Shield className={cn("size-6 shrink-0", good ? "text-emerald-700" : g.tone === "bad" ? "text-coral-700" : g.tone === "watch" ? "text-amber-700" : "text-ink/50")} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold">Sécurité : {verdict(g).toLowerCase()}</span>
        {!good && <span className="block truncate text-xs text-muted">{first.name} : {first.text}</span>}
      </span>
      <ChevronRight className="size-4 text-muted" />
    </Link>
  );
}
