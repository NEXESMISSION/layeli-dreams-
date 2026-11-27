import { Mail, MessageSquare, Phone, Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { cn, formatDate, prettyPhone, telLink, whatsappLink } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/forms";
import { WhatsAppIcon } from "@/components/icons";
import { deleteMessage, toggleMessageRead } from "@/app/admin/actions";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireUser();
  const messages = await db.message.findMany({ orderBy: [{ read: "asc" }, { createdAt: "desc" }], take: 200 });
  const unread = messages.filter((m) => !m.read).length;

  return (
    <>
      <PageHeader title="Messages" subtitle={unread ? `${unread} non lu${unread > 1 ? "s" : ""}` : "Tout est lu 🎉"} />
      {messages.length === 0 ? (
        <EmptyState icon={<MessageSquare className="size-6" />} title="Aucun message" text="Les messages du formulaire de contact arrivent ici." />
      ) : (
        <ul className="space-y-2">
          {messages.map((m) => (
            <li key={m.id} className={cn("a-card p-4", !m.read && "ring-2 ring-night-200")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-extrabold">
                    {!m.read && <span className="size-2 rounded-full bg-coral-500" aria-label="Non lu" />}
                    {m.name}
                  </p>
                  <p className="text-xs text-muted">{formatDate(m.createdAt)} · {prettyPhone(m.phone)}{m.email ? ` · ${m.email}` : ""}</p>
                </div>
                <form action={toggleMessageRead}>
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="a-btn-ghost min-h-8 px-3 text-xs">{m.read ? "Marquer non lu" : "Marquer lu"}</SubmitButton>
                </form>
              </div>
              <p className="mt-3 text-[15px] whitespace-pre-line">{m.body}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={whatsappLink(m.phone, `Bonjour ${m.name.split(" ")[0]} 👋 C'est Layeli Dreams, suite à votre message :`)} target="_blank" rel="noopener noreferrer" className="a-btn min-h-9 bg-[#25D366] px-3 text-white">
                  <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
                <a href={telLink(m.phone)} className="a-btn-ghost min-h-9 px-3"><Phone className="size-4" /> Appeler</a>
                {m.email && <a href={`mailto:${m.email}`} className="a-btn-ghost min-h-9 px-3"><Mail className="size-4" /> Email</a>}
                <form action={deleteMessage} className="ml-auto">
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton className="a-btn-danger min-h-9 px-3" confirm="Supprimer ce message ?">
                    <Trash2 className="size-4" /> <span className="sr-only sm:not-sr-only">Supprimer</span>
                  </SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
