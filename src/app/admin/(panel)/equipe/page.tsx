import { UserPlus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABELS } from "@/lib/constants";
import { cn, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { FieldError, StatefulForm, SubmitButton } from "@/components/admin/forms";
import { createUser, resetUserPassword, setUserRole, toggleUserActive } from "@/app/admin/actions";

export const metadata = { title: "Équipe" };

export default async function TeamPage() {
  const me = await requireUser({ admin: true });
  const users = await db.user.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] });

  return (
    <>
      <PageHeader title="Équipe" subtitle="Chaque personne a son propre accès. Les actions sur les commandes sont signées de son nom." />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <ul className="space-y-2">
          {users.map((u) => (
            <li key={u.id} className={cn("a-card p-4", !u.active && "opacity-60")}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-night-100 font-extrabold text-night-700">
                    {u.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-extrabold">{u.name}{u.id === me.id && <span className="font-semibold text-muted"> (vous)</span>}</p>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                    <p className="text-xs text-muted">
                      {ROLE_LABELS[u.role] ?? u.role} · {u.active ? (u.lastLoginAt ? `vu ${timeAgo(u.lastLoginAt)}` : "jamais connecté") : "désactivé"}
                    </p>
                  </div>
                </div>
              </div>
              {u.id !== me.id && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/[0.06] pt-3">
                  <form action={setUserRole}>
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="role" value={u.role === "admin" ? "staff" : "admin"} />
                    <SubmitButton className="a-btn-ghost min-h-9 px-3 text-xs">
                      {u.role === "admin" ? "Passer en Équipe" : "Passer Administrateur"}
                    </SubmitButton>
                  </form>
                  <form action={toggleUserActive}>
                    <input type="hidden" name="id" value={u.id} />
                    <SubmitButton className={u.active ? "a-btn-danger min-h-9 px-3 text-xs" : "a-btn-ghost min-h-9 px-3 text-xs"} confirm={u.active ? `Désactiver l'accès de ${u.name} ? Il/elle sera déconnecté(e) immédiatement.` : undefined}>
                      {u.active ? "Désactiver" : "Réactiver"}
                    </SubmitButton>
                  </form>
                  <details className="w-full">
                    <summary className="cursor-pointer text-xs font-bold text-night-600">Nouveau mot de passe</summary>
                    <StatefulForm action={resetUserPassword} className="mt-2 flex gap-2" resetOnSuccess>
                      <input type="hidden" name="id" value={u.id} />
                      <label htmlFor={`pw-${u.id}`} className="sr-only">Nouveau mot de passe</label>
                      <input id={`pw-${u.id}`} name="password" type="text" autoComplete="off" minLength={10} placeholder="10 caractères minimum" className="a-field" />
                      <SubmitButton className="a-btn-primary shrink-0">OK</SubmitButton>
                    </StatefulForm>
                  </details>
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="a-card p-5">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><UserPlus className="size-4 text-night-400" /> Ajouter une personne</h2>
          <StatefulForm action={createUser} className="mt-4 space-y-3" resetOnSuccess>
            <div>
              <label htmlFor="name" className="a-label">Nom</label>
              <input id="name" name="name" className="a-field" />
              <FieldError name="name" />
            </div>
            <div>
              <label htmlFor="email" className="a-label">Email (identifiant)</label>
              <input id="email" name="email" type="email" autoComplete="off" className="a-field" />
              <FieldError name="email" />
            </div>
            <div>
              <label htmlFor="role" className="a-label">Rôle</label>
              <select id="role" name="role" defaultValue="staff" className="a-field">
                <option value="staff">Équipe — commandes, histoires, messages</option>
                <option value="admin">Administrateur — tout, y compris équipe et paramètres</option>
              </select>
            </div>
            <div>
              <label htmlFor="password" className="a-label">Mot de passe provisoire</label>
              <input id="password" name="password" type="text" autoComplete="off" placeholder="10 caractères minimum" className="a-field" />
              <FieldError name="password" />
              <p className="mt-1 text-xs text-muted">La personne pourra le changer dans « Mon compte ».</p>
            </div>
            <SubmitButton className="a-btn-primary w-full">Créer l&apos;accès</SubmitButton>
          </StatefulForm>
        </div>
      </div>
    </>
  );
}
