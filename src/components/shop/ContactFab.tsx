"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone, Mail, X, ShoppingBag, ArrowRight } from "lucide-react";
import { WhatsAppIcon, InstagramIcon, FacebookIcon } from "@/components/icons";
import { useShop } from "./ShopProvider";
import { telLink, whatsappLink, cn } from "@/lib/format";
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
  links.push({ key: "form", label: t("contact.write"), href: "/contact", icon: <Mail className="size-5" />, className: "bg-white text-ink ring-1 ring-ink/10" });
  return links;
}

const HIDE_BAR = ["/commande", "/panier", "/histoires/"];

export function ContactFab() {
  const [open, setOpen] = useState(false);
  const links = useContactLinks();
  const pathname = usePathname();
  const { count, total, ready, openDrawer, t, price } = useShop();

  const showBar = ready && count > 0 && !HIDE_BAR.some((p) => pathname.startsWith(p));
  const raised = showBar || pathname.startsWith("/histoires/") || pathname === "/commande";

  return (
    <>
      {/* Barre panier mobile */}
      {showBar && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 animate-slide-up px-3 pt-2 md:hidden">
          <button
            type="button"
            onClick={openDrawer}
            className="mb-3 flex w-full items-center justify-between rounded-full bg-night-800 py-2 ps-5 pe-2 text-white shadow-lift"
          >
            <span className="flex items-center gap-2.5 text-[15px] font-bold">
              <ShoppingBag className="size-5" />
              {t("cart.books", { n: count })} · {price(total)}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-coral-500 px-4 py-2.5 text-sm font-extrabold">
              {t("cart.bar_btn")} <ArrowRight className="size-4 rtl:rotate-180" />
            </span>
          </button>
        </div>
      )}

      <div className={cn("fixed end-4 z-40 flex flex-col items-end gap-2.5 transition-[bottom] md:end-6 md:bottom-6", raised ? "bottom-[92px]" : "bottom-5")}>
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
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? t("common.close") : t("fab.open")}
          className={cn("flex size-14 items-center justify-center rounded-full text-white shadow-lift transition active:scale-95", open ? "bg-ink" : "bg-[#25D366]")}
        >
          {open ? <X className="size-6" /> : links[0]?.key === "wa" ? <WhatsAppIcon className="size-7" /> : <MessageCircle className="size-6" />}
        </button>
      </div>
      {open && <button type="button" aria-label={t("common.close")} className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />}
    </>
  );
}
