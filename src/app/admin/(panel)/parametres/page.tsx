import { Store, Truck, Phone, PlugZap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCourierToken, getSettings } from "@/lib/settings";
import { millimesToDt } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { FieldError, StatefulForm, SubmitButton } from "@/components/admin/forms";
import { saveShopSettings } from "@/app/admin/actions";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireUser({ admin: true });
  const [s, token] = await Promise.all([getSettings(), getCourierToken()]);

  return (
    <>
      <PageHeader title="Paramètres" subtitle="Ces informations s'affichent sur le site (boutons de contact, livraison…)." />
      <StatefulForm action={saveShopSettings} className="space-y-4">
        <section className="a-card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-2"><Store className="size-4 text-night-400" /> Boutique</h2>
          <Field label="Nom de la boutique" name="shopName" defaultValue={s.shopName} />
          <Field label="Adresse / ville" name="address" defaultValue={s.address} placeholder="Sfax, Tunisie" />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-2"><Phone className="size-4 text-night-400" /> Contact (boutons du site)</h2>
          <Field label="Numéro WhatsApp" name="whatsapp" defaultValue={s.whatsapp} placeholder="22 123 456" inputMode="tel" hint="8 chiffres (Tunisie) ou format international sans +" />
          <Field label="Téléphone (bouton Appeler)" name="phone" defaultValue={s.phone} placeholder="22 123 456" inputMode="tel" />
          <Field label="Email" name="email" defaultValue={s.email} placeholder="contact@…" type="email" />
          <Field label="Lien Instagram" name="instagram" defaultValue={s.instagram} placeholder="https://instagram.com/…" />
          <Field label="Lien Facebook" name="facebook" defaultValue={s.facebook} placeholder="https://facebook.com/…" />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2" id="livraison">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-2"><Truck className="size-4 text-night-400" /> Livraison</h2>
          <Field label="Frais de livraison (DT)" name="deliveryFee" defaultValue={millimesToDt(s.deliveryFee)} inputMode="decimal" />
          <Field label="Livraison gratuite dès (DT)" name="freeDeliveryFrom" defaultValue={millimesToDt(s.freeDeliveryFrom)} inputMode="decimal" hint="0 = jamais gratuite" />
          <Field label="Délai affiché aux clients (français)" name="deliveryDelay" defaultValue={s.deliveryDelay} />
          <Field label="Délai affiché aux clients (arabe)" name="deliveryDelayAr" defaultValue={s.deliveryDelayAr} dir="rtl" />
          <Field label="Société de livraison" name="courierName" defaultValue={s.courierName} placeholder="Best Delivery" />
          <Field label="Lien de suivi public" name="courierTrackingUrl" defaultValue={s.courierTrackingUrl} placeholder="https://…/suivi?code={tracking}" hint="{tracking} est remplacé par le n° de suivi" />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><PlugZap className="size-4 text-night-400" /> Connexion API du livreur</h2>
            <p className="mt-1 text-sm text-muted">
              Demandez à votre livreur l&apos;accès à son API (URL + clé). En mode manuel, vous créez le colis sur son site et collez le n° de suivi dans la commande.
            </p>
          </div>
          <div>
            <label htmlFor="courierMode" className="a-label">Mode</label>
            <select id="courierMode" name="courierMode" defaultValue={s.courierMode} className="a-field">
              <option value="manual">Manuel (n° de suivi saisi à la main)</option>
              <option value="api">API (bouton « Envoyer au livreur »)</option>
            </select>
          </div>
          <Field label="Clé / jeton API" name="courierApiToken" type="password" autoComplete="off" placeholder={token ? "•••••••• (enregistré — laissez vide pour garder)" : "Collez la clé fournie par le livreur"} hint={token ? "Tapez « - » pour l'effacer" : undefined} />
          <div className="sm:col-span-2">
            <Field label="URL de création de colis (POST)" name="courierCreateUrl" defaultValue={s.courierCreateUrl} placeholder="https://api.livreur.tn/v1/colis" />
          </div>
          <div className="sm:col-span-2">
            <Field label="URL de statut (GET)" name="courierStatusUrl" defaultValue={s.courierStatusUrl} placeholder="https://api.livreur.tn/v1/colis/{tracking}" hint="{tracking} est remplacé par le n° de suivi" />
          </div>
        </section>

        <div className="sticky bottom-20 z-10 lg:bottom-4">
          <SubmitButton className="a-btn-primary min-h-12 w-full shadow-lift">Enregistrer les paramètres</SubmitButton>
        </div>
      </StatefulForm>
    </>
  );
}

function Field({ label, name, hint, ...rest }: { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="a-label">{label}</label>
      <input id={name} name={name} className="a-field" {...rest} />
      <FieldError name={name} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
