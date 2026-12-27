import { Gift, Store, Truck, Phone, PlugZap, Puzzle, Search, Sticker, Megaphone, Send, BellRing } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCourierToken, getMetaCapiToken, getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import { telegramChat } from "@/lib/telegram";
import { millimesToDt } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { FieldError, StatefulForm, SubmitButton } from "@/components/admin/forms";
import { notifySearchEngines, saveShopSettings, saveTelegram, testMeta } from "@/app/admin/actions";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  await requireUser({ admin: true });
  const [s, token, capi, telegram] = await Promise.all([getSettings(), getCourierToken(), getMetaCapiToken(), telegramChat()]);

  return (
    <>
      <PageHeader title="Paramètres" subtitle="Ces informations s'affichent sur le site (boutons de contact, livraison…)." />
      <section id="telegram" className="a-card mb-4 scroll-mt-24 p-5">
        <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><BellRing className="size-4 text-night-400" /> Alertes sur Telegram</h2>
        <StatefulForm key={telegram ? "on" : "off"} action={saveTelegram} className="mt-2">
          {telegram ? (
            <>
              <p className="text-sm text-muted">
                Branché ✓ <b className="text-ink">@{telegram.bot}</b> écrit à <b className="text-ink">{telegram.name || "vous"}</b> pour chaque commande, message et demande,
                et avant : article au panier (sans sonner), commande commencée, clic WhatsApp ou Appeler.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <SubmitButton name="do" value="test" className="a-btn-primary">Envoyer un essai</SubmitButton>
                <SubmitButton name="do" value="off" className="a-btn-ghost">Débrancher</SubmitButton>
              </div>
            </>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted">Un message pour chaque commande, et pour ce qui se passe avant. Collez la clé du bot (Telegram → @BotFather), puis Brancher.</p>
              <Field label="Clé du bot" name="telegramToken" type="password" autoComplete="off" placeholder="1234567890:AA…" />
              <SubmitButton name="do" value="on" className="a-btn-primary mt-3">Brancher Telegram</SubmitButton>
            </>
          )}
        </StatefulForm>
      </section>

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
          <Field label="Lien TikTok" name="tiktok" defaultValue={s.tiktok} placeholder="https://www.tiktok.com/@…" />
          <Field label="Fiche Google Maps" name="googleMaps" defaultValue={s.googleMaps} placeholder="https://maps.app.goo.gl/…" hint="Google et les IA comprennent alors que c'est bien vous." />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2" id="puzzle">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-2"><Puzzle className="size-4 text-night-400" /> Puzzle photo</h2>
          <Field label="Prix du puzzle (DT)" name="puzzlePrice" defaultValue={millimesToDt(s.puzzlePrice)} inputMode="decimal" hint="120 pièces, 20 × 29 cm. Mettez 0 pour cacher le puzzle du site." />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2" id="stickers">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-2"><Sticker className="size-4 text-night-400" /> Pack de stickers</h2>
          <Field label="Prix du pack (DT)" name="stickersPrice" defaultValue={millimesToDt(s.stickersPrice)} inputMode="decimal" hint="12 stickers découpés. Mettez 0 pour cacher les stickers du site." />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-3" id="packs">
          <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold sm:col-span-3"><Gift className="size-4 text-night-400" /> Packs : plus d&apos;histoires, moins cher</h2>
          <Field label="2 histoires : remise (%)" name="pack2" defaultValue={s.pack2} inputMode="numeric" />
          <Field label="3 histoires : remise (%)" name="pack3" defaultValue={s.pack3} inputMode="numeric" />
          <Field label="4 et plus : remise (%)" name="pack4" defaultValue={s.pack4} inputMode="numeric" hint="Les trois à 0 = la page Packs est cachée." />
          <Field label="Puzzle avec une histoire : en moins (DT)" name="packPuzzle" defaultValue={millimesToDt(s.packPuzzle)} inputMode="decimal" />
          <Field label="Stickers avec une histoire : en moins (DT)" name="packStickers" defaultValue={millimesToDt(s.packStickers)} inputMode="decimal" />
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

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2" id="referencement">
          <div className="sm:col-span-2">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><Search className="size-4 text-night-400" /> Google & Bing (référencement)</h2>
            <p className="mt-1 text-sm text-muted">
              Pour prouver que le site est à vous. Choisissez la méthode « Balise HTML » puis collez la balise entière ou seulement le code.
              Plan du site à déclarer : <span className="font-mono text-ink">{SITE_URL}/sitemap.xml</span>
            </p>
          </div>
          <Field label="Google Search Console" name="googleVerification" defaultValue={s.googleVerification} placeholder='<meta name="google-site-verification" content="…" />' autoComplete="off" hint="search.google.com/search-console → Ajouter une propriété → Préfixe d'URL" />
          <Field label="Bing Webmaster Tools" name="bingVerification" defaultValue={s.bingVerification} placeholder='<meta name="msvalidate.01" content="…" />' autoComplete="off" hint="bing.com/webmasters → Ajouter un site → Balise meta" />
          <Field label="Google Analytics 4 (ID de mesure)" name="gaMeasurementId" defaultValue={s.gaMeasurementId} placeholder="G-XXXXXXXXXX" autoComplete="off" hint="analytics.google.com → Admin → Flux de données → Web" />
        </section>

        <section className="a-card grid gap-4 p-5 sm:grid-cols-2" id="pixels">
          <div className="sm:col-span-2">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><Megaphone className="size-4 text-night-400" /> Publicité : pixels Facebook / Instagram et TikTok</h2>
            <p className="mt-1 text-sm text-muted">
              Dès qu&apos;un ID est collé ici, le site envoie : vue d&apos;une histoire, ajout au panier, début de commande, commande validée (avec le montant),
              demande sur mesure et clic WhatsApp / appel. Laissez vide pour désactiver.
            </p>
          </div>
          <Field label="Meta Pixel — ID du pixel" name="metaPixelId" defaultValue={s.metaPixelId} placeholder="123456789012345" inputMode="numeric" autoComplete="off" hint="business.facebook.com → Gestionnaire d'événements → votre pixel (15-16 chiffres)" />
          <Field label="Meta — jeton de l'API Conversions" name="metaCapiToken" type="password" autoComplete="off" placeholder={capi ? "•••••••• (enregistré — laissez vide pour garder)" : "Optionnel, recommandé"} hint={capi ? "Tapez « - » pour l'effacer" : "Pixel → Paramètres → API Conversions → Générer un jeton d'accès. Les commandes arrivent même avec un bloqueur de pub."} />
          <Field label="Meta — code de test (optionnel)" name="metaTestEventCode" defaultValue={s.metaTestEventCode} placeholder="TEST12345" autoComplete="off" hint="Seulement pendant un test dans « Tester les événements », puis videz-le" />
          <Field label="TikTok Pixel — ID" name="tiktokPixelId" defaultValue={s.tiktokPixelId} placeholder="CXXXXXXXXXXXXXXXXXXX" autoComplete="off" hint="ads.tiktok.com → Outils → Événements → Web" />
        </section>

        <div className="sticky bottom-20 z-10 lg:bottom-4">
          <SubmitButton className="a-btn-primary min-h-12 w-full shadow-lift">Enregistrer les paramètres</SubmitButton>
        </div>
      </StatefulForm>

      <StatefulForm action={testMeta} className="a-card mt-4 p-5">
        <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><Megaphone className="size-4 text-night-400" /> Pixel Facebook : où en est-on ?</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {[
            [Boolean(s.metaPixelId), "ID du pixel", "Gestionnaire d'événements → votre pixel → Paramètres. Collez-le plus haut."],
            [Boolean(capi), "Jeton de l'API Conversions", "Même page, plus bas : « Générer un token d'accès ». Le site envoie alors les ventes même si le téléphone bloque le pixel."],
          ].map(([ok, name, how]) => (
            <li key={String(name)} className="flex gap-2.5">
              <span className={ok ? "font-extrabold text-emerald-700" : "font-extrabold text-coral-600"}>{ok ? "✓" : "✕"}</span>
              <span><b>{name}</b>{!ok && <span className="block text-muted">{how}</span>}</span>
            </li>
          ))}
        </ol>
        {s.metaPixelId && capi && <SubmitButton className="a-btn-primary mt-4">Envoyer un essai à Facebook</SubmitButton>}
      </StatefulForm>

      <StatefulForm action={notifySearchEngines} className="a-card mt-4 p-5">
        <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><Send className="size-4 text-night-400" /> Prévenir les moteurs de recherche</h2>
        <p className="mt-1 mb-3 text-sm text-muted">
          Envoie toutes les pages du site à Bing (qui alimente aussi ChatGPT et Copilot), Yandex et Seznam. C&apos;est déjà fait tout seul quand une histoire change ;
          utile après de gros changements. Résumé pour les IA : <span className="font-mono text-ink">{SITE_URL}/llms.txt</span>
        </p>
        <SubmitButton className="a-btn-ghost">Envoyer toutes les pages</SubmitButton>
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
