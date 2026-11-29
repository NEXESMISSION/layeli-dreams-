import type { Story } from "@prisma/client";
import { saveStory } from "@/app/admin/actions";
import { FieldError, StatefulForm, SubmitButton } from "./forms";
import { CoverInput } from "./CoverInput";
import { millimesToDt } from "@/lib/format";

export function StoryForm({ story }: { story?: Story }) {
  return (
    <StatefulForm action={saveStory} className="grid gap-4 lg:grid-cols-[240px_1fr] lg:items-start">
      {story && <input type="hidden" name="id" value={story.id} />}
      <div className="a-card p-4">
        <p className="a-label mb-2">Couverture</p>
        <CoverInput current={story?.coverUrl} />
        <FieldError name="cover" />
        <p className="mt-2 text-xs text-muted">Format portrait 2:3 conseillé (ex : 1024×1536) · JPG, PNG ou WEBP</p>
      </div>

      <div className="space-y-4">
        <div className="a-card space-y-4 p-5">
          <Field label="Titre" name="title" defaultValue={story?.title} placeholder="Le voyage vers la Lune" />
          <Field label="Phrase d'accroche" name="tagline" defaultValue={story?.tagline} placeholder="Une phrase qui donne envie" />
          <div>
            <label htmlFor="description" className="a-label">Description</label>
            <textarea id="description" name="description" rows={6} defaultValue={story?.description} className="a-field" placeholder="L'histoire en quelques lignes. Laissez une ligne vide pour un nouveau paragraphe." />
            <FieldError name="description" />
          </div>
        </div>

        <div className="a-card space-y-4 p-5" dir="rtl" lang="ar">
          <div dir="ltr" className="flex items-center justify-between">
            <p className="font-extrabold">Version arabe 🇹🇳</p>
            <p className="text-xs text-muted">Affichée quand le client choisit l&apos;arabe. Vide = texte français.</p>
          </div>
          <Field label="العنوان (titre)" name="titleAr" defaultValue={story?.titleAr ?? ""} placeholder="رحلة إلى القمر" />
          <Field label="جملة تعريفية (accroche)" name="taglineAr" defaultValue={story?.taglineAr ?? ""} />
          <div>
            <label htmlFor="descriptionAr" className="a-label">الوصف (description)</label>
            <textarea id="descriptionAr" name="descriptionAr" rows={5} defaultValue={story?.descriptionAr ?? ""} className="a-field" />
          </div>
        </div>

        <div className="a-card grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label htmlFor="audience" className="a-label">Pour qui ?</label>
            <select id="audience" name="audience" defaultValue={story?.audience ?? "kids"} className="a-field">
              <option value="kids">Enfants</option>
              <option value="couples">Couples</option>
            </select>
          </div>
          <Field label="Prix (DT)" name="price" defaultValue={story ? millimesToDt(story.price) : ""} placeholder="59.900" inputMode="decimal" />
          <Field label="Âge (enfants)" name="ageRange" defaultValue={story?.ageRange ?? ""} placeholder="3–8 ans" />
          <Field label="Nombre de pages" name="pages" type="number" min={1} defaultValue={String(story?.pages ?? 20)} />
          <div>
            <label htmlFor="photosRequired" className="a-label">Photos demandées au client</label>
            <select id="photosRequired" name="photosRequired" defaultValue={String(story?.photosRequired ?? 1)} className="a-field">
              <option value="1">1 photo</option>
              <option value="2">2 photos</option>
              <option value="3">3 photos</option>
            </select>
          </div>
          <Field label="Ordre d'affichage" name="sortOrder" type="number" min={0} defaultValue={String(story?.sortOrder ?? 0)} />
          <Field label="Adresse de la page (optionnel)" name="slug" defaultValue={story?.slug ?? ""} placeholder="généré depuis le titre" />
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2.5 text-sm font-bold">
              <input type="checkbox" name="active" defaultChecked={story?.active ?? true} className="size-5 accent-night-700" /> En ligne sur le site
            </label>
            <label className="flex items-center gap-2.5 text-sm font-bold">
              <input type="checkbox" name="featured" defaultChecked={story?.featured ?? false} className="size-5 accent-night-700" /> En vedette sur l&apos;accueil
            </label>
          </div>
        </div>

        <div className="sticky bottom-20 z-10 lg:bottom-4">
          <SubmitButton className="a-btn-primary min-h-12 w-full shadow-lift">{story ? "Enregistrer les modifications" : "Créer l'histoire"}</SubmitButton>
        </div>
      </div>
    </StatefulForm>
  );
}

function Field({ label, name, ...rest }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="a-label">{label}</label>
      <input id={name} name={name} className="a-field" {...rest} />
      <FieldError name={name} />
    </div>
  );
}
