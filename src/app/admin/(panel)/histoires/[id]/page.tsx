import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { StoryForm } from "@/components/admin/StoryForm";
import { SubmitButton } from "@/components/admin/forms";
import { deleteStory } from "@/app/admin/actions";

export const metadata = { title: "Modifier l'histoire" };

export default async function EditStory({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const story = await db.story.findUnique({ where: { id } });
  if (!story) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/histoires", label: "Histoires" }}
        title={story.title}
        actions={
          <Link href={`/histoires/${story.slug}`} target="_blank" className="a-btn-ghost">
            <ExternalLink className="size-4" /> Voir sur le site
          </Link>
        }
      />
      {story.custom && (
        <p className="mb-4 rounded-xl bg-night-50 px-4 py-3 text-sm font-semibold text-night-800">
          ✨ C&apos;est l&apos;histoire <strong>sur mesure</strong> : elle fait fonctionner le bouton « Sur mesure » du site. Le client dit pour qui est
          l&apos;histoire, puis vous continuez sur WhatsApp ou au téléphone (voir « Sur mesure » dans le menu). Le prix sert de « À partir de ». Décochez « En
          ligne » pour retirer le bouton.
        </p>
      )}
      <StoryForm story={story} />
      {user.role === "admin" && !story.custom && (
        <form action={deleteStory} className="mt-8 border-t border-ink/10 pt-6">
          <input type="hidden" name="id" value={story.id} />
          <SubmitButton className="a-btn-danger" confirm={`Supprimer « ${story.title} » ? Les anciennes commandes restent intactes. Astuce : vous pouvez aussi simplement la masquer.`}>
            Supprimer cette histoire
          </SubmitButton>
        </form>
      )}
    </>
  );
}
