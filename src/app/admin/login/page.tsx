import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { login } from "../actions";
import { StatefulForm, SubmitButton } from "@/components/admin/forms";
import { LogoFull } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connexion admin", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSessionUser()) redirect("/admin");
  const { next } = await searchParams;

  return (
    <div dir="ltr" lang="fr" className="flex min-h-dvh flex-col items-center justify-center bg-[#f6f5fa] px-4 py-10 font-sans">
      <LogoFull className="w-36" />
      <div className="a-card mt-8 w-full max-w-sm p-6 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-night-50 text-night-600"><Lock className="size-5" /></span>
          <div>
            <h1 className="font-sans text-lg font-extrabold">Espace équipe</h1>
            <p className="text-sm text-muted">Connectez-vous pour gérer la boutique.</p>
          </div>
        </div>
        <StatefulForm action={login} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <div>
            <label htmlFor="email" className="a-label">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required className="a-field py-3" />
          </div>
          <div>
            <label htmlFor="password" className="a-label">Mot de passe</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="a-field py-3" />
          </div>
          <SubmitButton className="a-btn-primary min-h-12 w-full">Se connecter</SubmitButton>
        </StatefulForm>
      </div>
      <p className="mt-6 max-w-xs text-center text-xs text-muted">Mot de passe oublié ? Demandez à un administrateur de le réinitialiser depuis la page Équipe.</p>
    </div>
  );
}
