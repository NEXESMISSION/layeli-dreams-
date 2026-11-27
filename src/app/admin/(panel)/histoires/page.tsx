import Link from "next/link";
import { BookOpen, Eye, EyeOff, Plus, Star } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPrice, cn } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { toggleStory } from "@/app/admin/actions";

export const metadata = { title: "Histoires" };

export default async function StoriesAdmin({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireUser();
  const { ok } = await searchParams;
  const stories = await db.story.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { items: true } } },
  });

  return (
    <>
      <PageHeader
        title="Histoires"
        subtitle={`${stories.filter((s) => s.active).length} en ligne · ${stories.length} au total`}
        actions={
          <Link href="/admin/histoires/nouvelle" className="a-btn-primary">
            <Plus className="size-4" /> Nouvelle histoire
          </Link>
        }
      />
      {ok && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">Histoire enregistrée.</p>}

      {stories.length === 0 ? (
        <EmptyState icon={<BookOpen className="size-6" />} title="Aucune histoire" text="Ajoutez votre première histoire pour l'afficher sur le site." />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {stories.map((s) => (
            <li key={s.id} className={cn("a-card flex gap-4 p-3", !s.active && "opacity-60")}>
              <Link href={`/admin/histoires/${s.id}`} className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.coverUrl} alt="" className="h-28 w-[84px] rounded-xl object-cover" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col py-1">
                <Link href={`/admin/histoires/${s.id}`} className="font-extrabold leading-snug hover:text-night-700">{s.title}</Link>
                <p className="mt-0.5 text-xs text-muted">
                  {s.custom ? (
                    <span className="font-extrabold text-night-700">✨ Sur mesure (enfant ou couple)</span>
                  ) : s.audience === "couples" ? (
                    "Couples"
                  ) : (
                    `Enfants${s.ageRange ? ` · ${s.ageRange}` : ""}`
                  )}{" "}
                  · {s._count.items} vendue{s._count.items > 1 ? "s" : ""}
                </p>
                <p className="mt-1 text-sm font-extrabold">{formatPrice(s.price)}</p>
                <div className="mt-auto flex gap-1.5 pt-2">
                  <form action={toggleStory}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="field" value="active" />
                    <SubmitButton className={cn("a-btn min-h-8 px-2.5 text-xs", s.active ? "bg-emerald-50 text-emerald-800" : "bg-ink/5 text-ink/60")}>
                      {s.active ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                      {s.active ? "En ligne" : "Masquée"}
                    </SubmitButton>
                  </form>
                  <form action={toggleStory}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="field" value="featured" />
                    <SubmitButton className={cn("a-btn min-h-8 px-2.5 text-xs", s.featured ? "bg-gold/25 text-amber-900" : "bg-ink/5 text-ink/60")}>
                      <Star className="size-3.5" /> {s.featured ? "En vedette" : "Vedette"}
                    </SubmitButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
