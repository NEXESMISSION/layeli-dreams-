"use client";

import { WhatsAppIcon } from "@/components/icons";
import { useChildName } from "@/lib/child-name";
import { cn, whatsappLink } from "@/lib/format";
import { absUrl, withLang } from "@/lib/site";
import { trackContactClick } from "./ContactFab";
import { useShop } from "./ShopProvider";

/** Ce qu'elle demande : le nom de l'histoire (ou du produit) et sa page, que WhatsApp montre avec la couverture */
type What = { title: string; path: string; /** une histoire pour enfant : le prénom écrit sur les couvertures part aussi */ kid?: boolean };

/** Le lien WhatsApp, message déjà écrit */
export function useAsk({ title, path, kid }: What) {
  const { t, lang, settings } = useShop();
  const name = useChildName().trim();
  const text = [t("ask.msg", { title }), kid && name && t("ask.msg_name", { name }), absUrl(withLang(path, lang))].filter(Boolean).join("\n");
  return { href: whatsappLink(settings.whatsapp || settings.phone, text), target: "_blank", rel: "noopener noreferrer", onClick: () => trackContactClick("wa") } as const;
}

/** Le site est un catalogue : on choisit ici, on commande dans la conversation. Un seul bouton, WhatsApp ; dessous, la capture d'écran pour Instagram et Facebook. */
export function Ask({ className, ...what }: What & { className?: string }) {
  const { t, settings } = useShop();
  const ask = useAsk(what);
  const social = [
    [settings.instagram, t("contact.ig")],
    [settings.facebook, t("contact.fb")],
  ].filter(([href]) => href);
  return (
    <div className={className}>
      <a {...ask} className="btn min-h-[60px] w-full bg-[#0f7a3d] text-[18px] text-white shadow-[0_8px_20px_-8px_rgb(15_122_61/0.6)]">
        <WhatsAppIcon className="size-6" /> {t("ask.wa")}
      </a>
      {social.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-[14.5px] font-bold text-ink/70">
          {t("ask.shot")}
          {social.map(([href, label]) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={cn("inline-flex min-h-11 items-center px-1 text-night-700 underline decoration-night-200 decoration-2 underline-offset-4")}>{label}</a>
          ))}
        </p>
      )}
    </div>
  );
}
