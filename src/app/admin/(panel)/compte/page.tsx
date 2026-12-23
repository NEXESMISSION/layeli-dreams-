import { KeyRound, LogOut, UserCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { countDevices } from "@/lib/alerts";
import { pushKey } from "@/lib/web-push";
import { PageHeader } from "@/components/admin/ui";
import { FieldError, StatefulForm, SubmitButton } from "@/components/admin/forms";
import { AlertsCard } from "@/components/admin/Alerts";
import { changeOwnPassword, logout, updateOwnName } from "@/app/admin/actions";
import { ROLE_LABELS } from "@/lib/constants";

export const metadata = { title: "Mon compte" };

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="Mon compte" subtitle={`${me.email} · ${ROLE_LABELS[me.role]}`} />
      <div className="mb-4 max-w-3xl">
        <AlertsCard siteKey={pushKey()} devices={await countDevices(me.id)} />
      </div>
      <div className="grid max-w-3xl gap-4 md:grid-cols-2 md:items-start">
        <section className="a-card p-5">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><UserCircle className="size-4 text-night-400" /> Mon nom</h2>
          <form action={updateOwnName} className="mt-3 flex gap-2">
            <label htmlFor="name" className="sr-only">Nom</label>
            <input id="name" name="name" defaultValue={me.name} className="a-field" />
            <SubmitButton className="a-btn-primary shrink-0">OK</SubmitButton>
          </form>
        </section>

        <section className="a-card p-5">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><KeyRound className="size-4 text-night-400" /> Changer mon mot de passe</h2>
          <StatefulForm action={changeOwnPassword} className="mt-3 space-y-3" resetOnSuccess>
            <input type="text" name="username" value={me.email} autoComplete="username" readOnly hidden />
            <div>
              <label htmlFor="current" className="a-label">Mot de passe actuel</label>
              <input id="current" name="current" type="password" autoComplete="current-password" className="a-field" />
              <FieldError name="current" />
            </div>
            <div>
              <label htmlFor="next" className="a-label">Nouveau mot de passe</label>
              <input id="next" name="next" type="password" autoComplete="new-password" className="a-field" />
              <FieldError name="next" />
            </div>
            <div>
              <label htmlFor="confirm" className="a-label">Confirmer</label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="a-field" />
              <FieldError name="confirm" />
            </div>
            <SubmitButton className="a-btn-primary w-full">Changer le mot de passe</SubmitButton>
          </StatefulForm>
        </section>

        <form action={logout}>
          <SubmitButton className="a-btn-danger w-full"><LogOut className="size-4" /> Se déconnecter</SubmitButton>
        </form>
      </div>
    </>
  );
}
