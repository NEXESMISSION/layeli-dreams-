import Link from "next/link";
import { Phone, Trash2, WandSparkles } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cn, formatDate, prettyPhone, telLink, timeAgo, whatsappLink } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { WhatsAppIcon } from "@/components/icons";
import { deleteCustomRequest, updateCustomRequest } from "@/app/admin/actions";

export const metadata = { title: "Sur mesure" };

const FOR_WHOM: Record<string, string> = {
  love: "💑 Leur histoire d'amour",
  partner: "❤️ Pour son chéri / sa chérie",
  family: "👨‍👩‍👧 Sa famille",
  child: "🧒 Son enfant",
  friend: "🎁 Un(e) ami(e)",
  other: "",
};

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "Nouvelle", cls: "bg-coral-100 text-coral-700 ring-coral-200" },
  contacted: { label: "Contacté(e)", cls: "bg-sky-100 text-sky-800 ring-sky-200" },
  ordered: { label: "Commande créée", cls: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
  closed: { label: "Sans suite", cls: "bg-zinc-100 text-zinc-600 ring-zinc-200" },
};

export default async function CustomRequestsPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireUser();
  const { statut } = await searchParams;
  const filter = statut && STATUS[statut] ? statut : undefined;
  const [requests, grouped, settings] = await Promise.all([
    db.customRequest.findMany({ where: filter ? { status: filter } : {}, orderBy: { createdAt: "desc" }, take: 200 }),
    db.customRequest.groupBy({ by: ["status"], _count: true }),
    getSettings(),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count])) as Record<string, number>;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Demandes sur mesure"
        subtitle="Leur histoire en quelques mots, puis la suite sur WhatsApp ou au téléphone : les détails et les photos."
      />

      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {[["", "Toutes", total], ...Object.entries(STATUS).map(([k, v]) => [k, v.label, counts[k] ?? 0])].map(([k, label, n]) => (
          <Link
            key={String(k)}
            href={k ? `/admin/sur-mesure?statut=${k}` : "/admin/sur-mesure"}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ring-1",
              (filter ?? "") === k ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink/70 ring-ink/10",
            )}
          >
            {label}
            <span className={cn("rounded-full px-1.5 text-xs tabular-nums", (filter ?? "") === k ? "bg-white/20" : "bg-ink/[0.06]")}>{n}</span>
          </Link>
        ))}
      </div>

      {requests.length === 0 ? (
        <EmptyState icon={<WandSparkles className="size-6" />} title="Aucune demande" text="Les demandes du bouton « Sur mesure » du site arrivent ici." />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {requests.map((r) => {
            const arabic = r.lang === "ar";
            const first = r.name.split(" ")[0];
            // elle a déjà raconté son histoire ? On ne la lui redemande pas
            const wa = arabic
              ? `مرحبًا ${first} 👋 معكم ${settings.shopName} بخصوص قصتكم حسب الطلب (${r.code}). ${r.note ? "قرأنا ما كتبتم وأعجبنا كثيرًا. أرسلوا لنا هنا صوركم 📸 وأجمل ذكرى تريدونها في القصة." : "احكوا لنا: لمن هذه القصة؟ وما هي أجمل ذكرياتكم؟ ويمكنكم إرسال صوركم هنا 📸"}`
              : `Bonjour ${first} 👋 C'est ${settings.shopName}, pour votre histoire sur mesure (${r.code}). ${r.note ? "On a bien lu votre histoire. Envoyez-nous vos photos ici 📸 et le souvenir à ne surtout pas oublier." : "Racontez-nous : pour qui est l'histoire, et quels sont vos plus beaux souvenirs ? Vous pouvez aussi envoyer vos photos ici 📸"}`;
            const st = STATUS[r.status] ?? STATUS.new;
            return (
              <li key={r.id} className={cn("a-card p-4", r.status === "new" && "ring-2 ring-coral-200")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-extrabold">
                      {r.name}
                      {arabic && <span className="ms-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">AR</span>}
                    </p>
                    <p className="text-xs text-muted">
                      {r.code} · {timeAgo(r.createdAt)} · <span dir="ltr">{prettyPhone(r.phone)}</span>
                    </p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ring-inset", st.cls)}>{st.label}</span>
                </div>

                {(FOR_WHOM[r.forWhom] ?? r.forWhom) && <p className="mt-3 text-[15px] font-extrabold">{FOR_WHOM[r.forWhom] ?? r.forWhom}</p>}
                {r.note ? (
                  <p className="mt-3 rounded-xl bg-gold/15 px-3 py-2 text-[15px] leading-relaxed whitespace-pre-line" dir="auto">
                    « {r.note} »
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-muted">Rien d'écrit : demandez-lui de vous la raconter.</p>
                )}
                <p className="mt-2 text-xs font-bold text-muted">
                  Préfère : {r.channel === "whatsapp" ? "WhatsApp" : "être rappelé(e)"} · {formatDate(r.createdAt)}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={telLink(r.phone)} className="a-btn-primary min-h-10">
                    <Phone className="size-4" /> Appeler
                  </a>
                  <a href={whatsappLink(r.phone, wa)} target="_blank" rel="noopener noreferrer" className="a-btn min-h-10 bg-[#25D366] text-white">
                    <WhatsAppIcon className="size-4" /> WhatsApp
                  </a>
                </div>

                <form action={updateCustomRequest} className="mt-3 space-y-2 border-t border-ink/[0.06] pt-3">
                  <input type="hidden" name="id" value={r.id} />
                  <label htmlFor={`note-${r.id}`} className="sr-only">Note interne</label>
                  <input
                    id={`note-${r.id}`}
                    name="adminNote"
                    defaultValue={r.adminNote ?? ""}
                    placeholder="Note interne (ex : veut 2 exemplaires, photos reçues…)"
                    className="a-field"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(STATUS).map(([k, v]) => (
                      <SubmitButton
                        key={k}
                        name="status"
                        value={k}
                        className={cn("a-btn min-h-9 px-3 text-xs ring-1", r.status === k ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink/70 ring-ink/15")}
                      >
                        {v.label}
                      </SubmitButton>
                    ))}
                  </div>
                </form>
                <form action={deleteCustomRequest} className="mt-2 text-end">
                  <input type="hidden" name="id" value={r.id} />
                  <SubmitButton className="a-btn min-h-8 px-2 text-xs text-muted hover:text-coral-600" confirm="Supprimer cette demande ?">
                    <Trash2 className="size-3.5" /> Supprimer
                  </SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
