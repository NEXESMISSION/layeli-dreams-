"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Globe, X } from "lucide-react";
import { BrandIcon, Lili, Logo, type BrandIconName } from "@/components/icons";
import { trackContactClick, useContactLinks } from "./ContactFab";
import { setLangCookie, useShop } from "./ShopProvider";
import type { ListKey } from "@/lib/catalog";
import { cn } from "@/lib/format";
import { hasPack } from "@/lib/pack";
import { usePath } from "@/lib/use-path";
import { useOverlay } from "@/lib/use-overlay";

/** bar : dans la barre du haut, à plat, avec un libellé court sur téléphone (« عربي » / « FR ») */
export function LangSwitch({ className = "", bar = false }: { className?: string; bar?: boolean }) {
  const { lang, t } = useShop();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setPending(true);
        setLangCookie(lang === "ar" ? "fr" : "ar");
        // on recharge vraiment : les pages déjà chargées d'avance le sont dans l'autre langue.
        // Une adresse avec ?lang=… (lien partagé, Google) perd ce mot, pour que le nouveau choix s'applique.
        const again = () => {
          const params = new URLSearchParams(window.location.search);
          if (!params.has("lang")) return window.location.reload();
          params.delete("lang");
          const q = params.toString();
          window.location.replace(window.location.pathname + (q ? `?${q}` : ""));
        };
        // depuis le menu : on le referme d'abord, sinon la touche Retour retomberait sur la même page
        if (!window.history.state?.ldSheet) return again();
        window.addEventListener("popstate", again, { once: true });
        window.history.back();
      }}
      aria-label={t("lang.other_aria")}
      className={cn(
        "flex h-11 items-center rounded-full font-extrabold text-night-800 transition active:scale-95",
        bar ? "gap-1 px-2 text-[14px] hover:bg-cream sm:gap-1.5 sm:px-3.5 sm:text-[15px]" : "gap-1.5 bg-white px-3.5 text-[15px] shadow-soft",
        pending && "opacity-60",
        className,
      )}
    >
      <Globe className={cn("size-4", bar && "text-night-400")} />
      <span className={lang === "ar" ? undefined : "font-[family-name:var(--font-arabic)]"}>
        {bar ? (
          <>
            <span className="max-[349px]:hidden sm:hidden">{t("lang.other_short")}</span>
            <span className="max-sm:hidden">{t("lang.other")}</span>
          </>
        ) : (
          t("lang.other")
        )}
      </span>
    </button>
  );
}

/** Ce qui n'est pas en ligne dans l'admin n'a pas de lien : une liste vide (`lists` : celles qui ont des histoires), le sur mesure */
type Online = { lists: ListKey[]; custom: boolean };

export function Header({ lists, custom }: Online) {
  const { count, ready, t, settings } = useShop();
  const pathname = usePath();
  const [menu, setMenu] = useState(false);
  const nav = [
    { href: "/histoires", label: t("nav.stories") },
    ...(lists.includes("couples") ? [{ href: "/histoires?pour=couples", label: t("nav.couples") }] : []),
    ...(hasPack(settings) ? [{ href: "/pack", label: t("nav.pack") }] : []),
    ...(settings.puzzlePrice > 0 ? [{ href: "/puzzle", label: t("nav.puzzle") }] : []),
    ...(settings.stickersPrice > 0 ? [{ href: "/stickers", label: t("nav.stickers") }] : []),
    ...(custom ? [{ href: "/sur-mesure", label: t("custom.nav") }] : []),
    { href: "/livraison", label: t("nav.ship") },
    { href: "/contact", label: t("nav.contact") },
  ];

  return (
    <header className="pointer-events-none sticky top-0 z-30 px-3 pt-3 pb-2 min-[640px]:px-4 min-[900px]:px-(--side) lg:pt-4">
      {/* en descendant, la page s'efface doucement derrière la barre */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-full bg-gradient-to-b from-(--page) from-45% to-transparent" />

      {/* une seule barre blanche, tout est à plat dedans ; ses bords tombent sur ceux de la page dessous */}
      <div className="pointer-events-auto relative mx-auto flex h-16 max-w-(--wide) items-center justify-between gap-2 rounded-full bg-white ps-3.5 pe-2.5 shadow-soft ring-1 ring-ink/[0.04] sm:ps-4 lg:h-[68px] lg:gap-6 lg:ps-6 lg:pe-3">
        <Link href="/" aria-label={t("nav.home_aria")} className="flex min-w-0 items-center rounded-full">
          <Logo />
        </Link>

        <nav className="hidden items-center lg:flex" aria-label={t("menu.title")}>
          {nav.map((n) => {
            const on = pathname === n.href || pathname.startsWith(`${n.href}/`);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={cn("group relative px-3 py-3 text-[16px] font-bold whitespace-nowrap transition-colors xl:px-5", on ? "text-ink" : "text-ink/65 hover:text-ink")}
              >
                {n.label}
                {/* le sourire de la lune : la page où l'on est (et au survol) */}
                <svg
                  aria-hidden
                  viewBox="0 0 28 9"
                  fill="none"
                  className={cn("absolute inset-x-0 bottom-0.5 mx-auto w-6 text-gold transition duration-200", on ? "" : "-translate-y-1 scale-x-50 opacity-0 group-hover:translate-y-0 group-hover:scale-x-100 group-hover:opacity-60")}
                >
                  <path d="M2.5 2.5C8 8 20 8 25.5 2.5" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
                </svg>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <LangSwitch bar />
          <Link
            href="/commande"
            className="relative flex size-11 items-center justify-center rounded-full bg-cream transition hover:bg-coral-50 active:scale-95"
            aria-label={t("cart.open_aria", { n: count })}
          >
            <BrandIcon name="bag" className="size-7" />
            {ready && count > 0 && (
              <span
                key={count}
                className="absolute -end-0.5 -top-1 flex min-w-5 animate-pop items-center justify-center rounded-full bg-coral-500 px-1.5 text-[11px] leading-5 font-extrabold text-white ring-2 ring-white"
              >
                {count}
              </span>
            )}
          </Link>
          {/* Menu burger (téléphone et tablette) */}
          <button
            type="button"
            onClick={() => setMenu(true)}
            className="flex size-11 flex-col items-center justify-center gap-[5px] rounded-full bg-cream transition active:scale-95 lg:hidden"
            aria-label={t("menu.open")}
            aria-expanded={menu}
          >
            <span className="h-[2.5px] w-5 rounded-full bg-night-800" />
            <span className="h-[2.5px] w-3.5 self-center rounded-full bg-coral-500 [margin-inline-start:-6px]" />
            <span className="h-[2.5px] w-5 rounded-full bg-night-800" />
          </button>
        </div>
      </div>
      {menu && <MobileMenu lists={lists} custom={custom} onClose={() => setMenu(false)} />}
    </header>
  );
}

/** Le menu du téléphone : un panneau propre, de grandes lignes avec nos icônes */
function MobileMenu({ lists, custom, onClose }: Online & { onClose: () => void }) {
  const { t, settings } = useShop();
  const contacts = useContactLinks().filter((c) => c.key === "wa" || c.key === "tel");
  const pathname = usePath();
  // le menu ne s'ouvre qu'au clic (jamais côté serveur) : on lit le filtre dans l'adresse
  const pour = new URLSearchParams(window.location.search).get("pour");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  const box = useOverlay(mounted, onClose);

  const isOn = (href: string) => {
    const [path, q] = href.split("?pour=");
    if (path !== pathname) return false;
    return path === "/histoires" ? (q ?? null) === (pour === "garcons" || pour === "filles" || pour === "couples" ? pour : null) : true;
  };

  // la page choisie prend la place du menu dans l'historique : Retour ramène à la page d'avant, pas au menu
  const go = (href: string) => ({
    href,
    replace: true,
    onClick: (e: React.MouseEvent) => {
      if (isOn(href)) e.preventDefault(); // elle y est déjà : on referme, c'est tout
      else window.history.replaceState({ ...window.history.state, ldSheet: false }, "");
      onClose();
    },
  });

  const Row = ({ href, icon, label }: { href: string; icon: BrandIconName; label: string }) => {
    const on = isOn(href);
    return (
      <Link
        {...go(href)}
        className={cn(
          "flex items-center gap-3 rounded-2xl bg-white p-2.5 pe-4 text-[17px] font-extrabold shadow-soft transition active:scale-[0.98] max-[349px]:text-[15.5px]",
          on ? "text-coral-600 ring-2 ring-coral-200" : "text-ink",
        )}
      >
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", on ? "bg-coral-50" : "bg-cream")}>
          <BrandIcon name={icon} className="size-9" />
        </span>
        <span className="flex-1">{label}</span>
        <ChevronRight className="size-5 text-ink/30 rtl:rotate-180" />
      </Link>
    );
  };

  if (!mounted) return null;
  return createPortal(
    <div ref={box} tabIndex={-1} className="fixed inset-0 z-[60] outline-none lg:hidden" role="dialog" aria-modal="true" aria-label={t("menu.title")}>
      <button type="button" tabIndex={-1} aria-hidden="true" className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="absolute inset-y-0 end-0 flex w-[88%] max-w-sm animate-slide-in flex-col rounded-s-[28px] bg-cream shadow-lift">
        <div className="flex items-center justify-between px-5 pt-[22px] pb-2">
          <Logo />
          <button type="button" onClick={onClose} className="flex size-11 items-center justify-center rounded-full bg-white shadow-soft" aria-label={t("common.close")}>
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pt-3 pb-6">
          <div className="flex items-center gap-3">
            <Lili pose="hello" className="size-16 shrink-0" />
            <p className="rounded-3xl rounded-es-md bg-white px-4 py-2.5 text-[15px] font-bold shadow-soft">{t("menu.hi")}</p>
          </div>

          <div className="mt-5 space-y-2.5">
            <Row href="/histoires" icon="books" label={t("nav.stories")} />
            {/* garçons ou filles : seulement s'il y a des deux */}
            {lists.includes("garcons") && lists.includes("filles") && (
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    ["/histoires?pour=garcons", "boy", "cat.tab_boys"],
                    ["/histoires?pour=filles", "girl", "cat.tab_girls"],
                  ] as const
                ).map(([href, icon, key]) => (
                  <Link
                    key={href}
                    {...go(href)}
                    className={cn(
                      "flex items-center gap-2 rounded-2xl bg-white p-2.5 text-[16px] font-extrabold shadow-soft transition active:scale-[0.98] max-[359px]:gap-1.5 max-[359px]:p-2 max-[359px]:text-[15px]",
                      isOn(href) ? "text-coral-600 ring-2 ring-coral-200" : "text-ink",
                    )}
                  >
                    <BrandIcon name={icon} className="size-10 max-[359px]:size-8" />
                    {t(key)}
                  </Link>
                ))}
              </div>
            )}
            {lists.includes("couples") && <Row href="/histoires?pour=couples" icon="couple" label={t("nav.couples")} />}
            {hasPack(settings) && <Row href="/pack" icon="gift" label={t("pk.title")} />}
            {settings.puzzlePrice > 0 && <Row href="/puzzle" icon="puzzle" label={t("pz.nav")} />}
            {settings.stickersPrice > 0 && <Row href="/stickers" icon="heart" label={t("st.nav")} />}
            {custom && <Row href="/sur-mesure" icon="wand" label={t("custom.nav")} />}
            <Row href="/livraison" icon="van" label={t("nav.delivery")} />
            <Row href="/contact" icon="chat" label={t("nav.contact")} />
          </div>
        </div>

        <div className="pb-safe space-y-2.5 border-t border-ink/5 px-5 pt-4">
          {contacts.length > 0 && (
            <div className="flex gap-2.5">
              {contacts.map((c) => (
                <a
                  key={c.key}
                  href={c.href}
                  onClick={() => trackContactClick(c.key)}
                  {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={cn("flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-extrabold", c.className)}
                >
                  {c.icon} {c.label}
                </a>
              ))}
            </div>
          )}
          <LangSwitch className="mb-4 w-full justify-center" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
