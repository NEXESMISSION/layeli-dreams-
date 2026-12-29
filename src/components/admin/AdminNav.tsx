"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ChartNoAxesColumn,
  Link2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  UserCircle,
  Users,
  ExternalLink,
  WandSparkles,
} from "lucide-react";
import { LogoMark } from "@/components/icons";
import { cn } from "@/lib/format";
import { logout } from "@/app/admin/actions";

type Props = { name: string; role: "admin" | "staff"; newOrders: number; unread: number; newCustom: number };

export function AdminNav({ name, role, newOrders, unread, newCustom }: Props) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  type Item = { href: string; label: string; short?: string; icon: typeof LayoutDashboard; badge?: number };
  // les 4 premiers sont dans la barre du bas sur téléphone
  const main: Item[] = [
    { href: "/admin", label: "Tableau de bord", short: "Accueil", icon: LayoutDashboard },
    { href: "/admin/commandes", label: "Commandes", short: "Commandes", icon: ShoppingBag, badge: newOrders },
    { href: "/admin/sur-mesure", label: "Sur mesure", short: "Sur mesure", icon: WandSparkles, badge: newCustom },
    { href: "/admin/messages", label: "Messages", short: "Messages", icon: MessageSquare, badge: unread },
  ];
  const more: Item[] = [
    { href: "/admin/visiteurs", label: "Visiteurs", icon: ChartNoAxesColumn },
    { href: "/admin/liens", label: "Liens", icon: Link2 },
    { href: "/admin/histoires", label: "Histoires", icon: BookOpen },
    ...(role === "admin"
      ? [
          { href: "/admin/securite", label: "Sécurité", icon: ShieldCheck },
          { href: "/admin/equipe", label: "Équipe", icon: Users },
          { href: "/admin/parametres", label: "Paramètres", icon: Settings },
        ]
      : []),
    { href: "/admin/compte", label: "Mon compte", icon: UserCircle },
  ];

  return (
    <>
      {/* Barre latérale (bureau) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink/[0.06] bg-white px-3 py-5 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5 px-3">
          <LogoMark className="h-9 w-auto" />
          <span className="font-display text-lg font-semibold">Layeli Admin</span>
        </Link>
        <nav className="mt-8 flex flex-1 flex-col gap-0.5" aria-label="Admin">
          {[...main, ...more].map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition",
                isActive(n.href) ? "bg-night-50 text-night-800" : "text-ink/65 hover:bg-ink/[0.03] hover:text-ink",
              )}
            >
              <n.icon className="size-[18px]" />
              <span className="flex-1">{n.label}</span>
              {n.badge ? (
                <span className="rounded-full bg-coral-500 px-2 py-0.5 text-xs font-extrabold text-white">{n.badge}</span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="border-t border-ink/[0.06] pt-4">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold text-ink/60 hover:text-ink">
            <ExternalLink className="size-4" /> Voir le site
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2 px-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">{name}</p>
              <p className="text-xs text-muted">{role === "admin" ? "Administrateur" : "Équipe"}</p>
            </div>
            <form action={logout}>
              <button type="submit" className="flex size-9 items-center justify-center rounded-lg text-ink/60 hover:bg-coral-50 hover:text-coral-600" aria-label="Se déconnecter" title="Se déconnecter">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Barre du haut (mobile) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/[0.06] bg-white/90 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <LogoMark className="h-8 w-auto" />
          <span className="font-display font-semibold">Layeli Admin</span>
        </Link>
        <span className="text-sm font-bold text-muted">{name.split(" ")[0]}</span>
      </header>

      {/* Navigation du bas (mobile) */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/[0.06] bg-white lg:hidden" aria-label="Admin">
        <div className="grid grid-cols-5">
          {main.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold", isActive(n.href) ? "text-night-700" : "text-ink/50")}
            >
              <n.icon className="size-5" />
              {n.short}
              {n.badge ? (
                <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-coral-500 px-1.5 text-[10px] leading-4 font-extrabold text-white">{n.badge}</span>
              ) : null}
            </Link>
          ))}
          <Link
            href="/admin/menu"
            className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold", isActive("/admin/menu") || more.some((m) => isActive(m.href)) ? "text-night-700" : "text-ink/50")}
          >
            <Menu className="size-5" />
            Plus
          </Link>
        </div>
      </nav>
    </>
  );
}
