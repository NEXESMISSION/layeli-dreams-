"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Phone, X } from "lucide-react";
import { WhatsAppIcon, InstagramIcon, FacebookIcon } from "@/components/icons";
import { useShop } from "./ShopProvider";
import { telLink, whatsappLink, cn } from "@/lib/format";
import { usePath } from "@/lib/use-path";
import { track } from "@/lib/track";

/** WhatsApp et appel = événement « Contact » pour la pub */
export function trackContactClick(key: string) {
  if (key === "wa") track({ type: "contact", method: "whatsapp" });
  else if (key === "tel") track({ type: "contact", method: "phone" });
}

/** Liens de contact construits à partir des réglages de la boutique */
export function useContactLinks() {
  const { settings, t } = useShop();
  const links: { key: string; label: string; href: string; icon: React.ReactNode; className: string; external?: boolean }[] = [];
  if (settings.whatsapp)
    links.push({
      key: "wa",
      label: t("contact.wa"),
      href: whatsappLink(settings.whatsapp, t("contact.wa_text")),
      icon: <WhatsAppIcon className="size-5" />,
      className: "bg-[#25D366] text-white",
      external: true,
    });
  if (settings.phone)
    links.push({ key: "tel", label: t("contact.call"), href: telLink(settings.phone), icon: <Phone className="size-5" />, className: "bg-night-700 text-white" });
  if (settings.instagram)
    links.push({
      key: "ig",
      label: t("contact.ig"),
      href: settings.instagram,
      icon: <InstagramIcon className="size-5" />,
      className: "bg-gradient-to-tr from-[#f9a03f] via-[#e1306c] to-[#833ab4] text-white",
      external: true,
    });
  if (settings.facebook)
    links.push({ key: "fb", label: t("contact.fb"), href: settings.facebook, icon: <FacebookIcon className="size-5" />, className: "bg-[#1877F2] text-white", external: true });
  return links;
}

/** Pages qui ont déjà leur grand bouton WhatsApp : sur téléphone, rien ne flotte par-dessus */
const ASK = ["/sur-mesure", "/pack", "/puzzle", "/stickers", "/histoires/", "/livraison"];
/** Là, on nous parle déjà, ou (accueil) le bouton pour commander a cette place */
const TALK = ["/", "/contact", "/sur-mesure"];

export function ContactFab() {
  const [open, setOpen] = useState(false);
  const links = useContactLinks();
  const pathname = usePath();
  const { t } = useShop();

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const hasButton = ASK.some((p) => pathname.startsWith(p));
  // les histoires, les questions : les cartes vont d'un bord à l'autre, la bulle cacherait un titre ou un bouton
  const noRoom = hasButton || pathname === "/histoires" || pathname === "/questions";

  return (
    <>
      <div className={cn("fixed end-4 z-40 mr-[var(--barre,0px)] flex flex-col-reverse items-end gap-2.5 transition-[bottom] md:end-6 md:bottom-6", "bottom-5", noRoom && "max-[1359px]:hidden", TALK.includes(pathname) && "hidden")}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? t("common.close") : t("fab.open")}
          className={cn("flex size-14 items-center justify-center rounded-full text-white shadow-lift transition active:scale-95", open ? "bg-ink" : "bg-[#25D366]")}
        >
          {open ? <X className="size-6" /> : links[0]?.key === "wa" ? <WhatsAppIcon className="size-7" /> : <MessageCircle className="size-6" />}
        </button>
        {open && (
          <ul className="flex flex-col items-end gap-2.5" aria-label={t("fab.open")}>
            {links.map((l, i) => {
              const inner = (
                <>
                  <span className="rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-soft">{l.label}</span>
                  <span className={cn("flex size-12 items-center justify-center rounded-full shadow-soft", l.className)}>{l.icon}</span>
                </>
              );
              return (
                <li key={l.key} className="animate-pop" style={{ animationDelay: `${(links.length - i) * 30}ms` }}>
                  {l.external ? (
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3" onClick={() => { trackContactClick(l.key); setOpen(false); }}>
                      {inner}
                    </a>
                  ) : (
                    <Link href={l.href} className="flex items-center gap-3" onClick={() => { trackContactClick(l.key); setOpen(false); }}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {open && <button type="button" tabIndex={-1} aria-hidden="true" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />}
    </>
  );
}
