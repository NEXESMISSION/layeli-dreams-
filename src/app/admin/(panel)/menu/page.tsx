import Link from "next/link";
import { BookOpen, ChartNoAxesColumn, Link2, ChevronRight, ExternalLink, LogOut, Settings, ShieldCheck, UserCircle, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { logout } from "@/app/admin/actions";

export const metadata = { title: "Menu" };

export default async function MenuPage() {
  const me = await requireUser();
  const items = [
    { href: "/admin/visiteurs", label: "Visiteurs", text: "Qui vient, d'où, ce qui vend, où ça bloque", icon: ChartNoAxesColumn },
    { href: "/admin/liens", label: "Liens", text: "Un lien par réseau, pour vos pubs et le catalogue", icon: Link2 },
    { href: "/admin/histoires", label: "Histoires", text: "Catalogue, prix, couvertures, version arabe", icon: BookOpen },
    ...(me.role === "admin"
      ? [
          { href: "/admin/securite", label: "Sécurité", text: "Est-ce que tout va bien, qui a essayé d'entrer", icon: ShieldCheck },
          { href: "/admin/equipe", label: "Équipe", text: "Ajouter des accès, rôles, mots de passe", icon: Users },
          { href: "/admin/parametres", label: "Paramètres", text: "Contact, livraison, connexion livreur", icon: Settings },
        ]
      : []),
    { href: "/admin/compte", label: "Mon compte", text: "Alertes, nom et mot de passe", icon: UserCircle },
  ];
  return (
    <>
      <PageHeader title="Menu" subtitle={me.name} />
      <ul className="a-card divide-y divide-ink/[0.06]">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex items-center gap-3 px-4 py-4">
              <span className="flex size-10 items-center justify-center rounded-xl bg-night-50 text-night-600"><i.icon className="size-5" /></span>
              <span className="flex-1">
                <span className="block font-extrabold">{i.label}</span>
                <span className="block text-xs text-muted">{i.text}</span>
              </span>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          </li>
        ))}
        <li>
          <Link href="/" target="_blank" className="flex items-center gap-3 px-4 py-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-night-50 text-night-600"><ExternalLink className="size-5" /></span>
            <span className="flex-1 font-extrabold">Voir le site</span>
          </Link>
        </li>
      </ul>
      <form action={logout} className="mt-4">
        <button type="submit" className="a-btn-danger min-h-12 w-full"><LogOut className="size-4" /> Se déconnecter</button>
      </form>
    </>
  );
}
