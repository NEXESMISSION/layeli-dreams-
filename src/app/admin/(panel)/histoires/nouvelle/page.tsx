import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { StoryForm } from "@/components/admin/StoryForm";

export const metadata = { title: "Nouvelle histoire" };

export default async function NewStory() {
  await requireUser();
  return (
    <>
      <PageHeader back={{ href: "/admin/histoires", label: "Histoires" }} title="Nouvelle histoire" />
      <StoryForm />
    </>
  );
}
