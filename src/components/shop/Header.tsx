"use client";

import Link from "next/link";
import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { BrandIcon, Logo, Sparkle } from "@/components/icons";
import { setLangCookie, useShop } from "./ShopProvider";
import { cn } from "@/lib/format";

export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, t } = useShop();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      onClick={() => {
        setLangCookie(lang === "ar" ? "fr" : "ar");
        // adresse avec ?lang=… (lien partagé, Google) : on l'enlève pour que le nouveau choix s'applique
        const params = new URLSearchParams(window.location.search);
        if (params.has("lang")) {
          params.delete("lang");
          const q = params.toString();
          window.location.replace(window.location.pathname + (q ? `?${q}` : ""));
          return;
        }
        start(() => router.refresh());
      }}
      aria-label={t("lang.other_aria")}
      className={cn(
        "flex h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-[15px] font-extrabold text-night-800 shadow-soft transition active:scale-95",
        pending && "opacity-60",
        className,
      )}
    >
      <Globe className="size-4" />
      <span className={lang === "ar" ? "font-[family-name:var(--font-nunito)]" : "font-[family-name:var(--font-cairo)]"}>
        {t("lang.other")}
      </span>
    </button>
  );
}

/** couples : faux tant qu'aucune histoire pour couples n'est en ligne (le lien est alors caché) */
export function Header({ couples = true }: { couples?: boolean }) {
  const { count, ready, openDrawer, t } = useShop();
  const pathname = usePathname();
  const nav = [
    { href: "/histoires", label: t("nav.stories") },
    ...(couples ? [{ href: "/histoires?pour=couples", label: t("nav.couples") }] : []),
    { href: "/sur-mesure", label: t("custom.nav"), special: true },
    { href: "/livraison", label: t("nav.delivery"), exact: true },
    { href: "/contact", label: t("nav.contact"), exact: true },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-ink/5 bg-cream/85 backdrop-blur-lg">
      <div className="container-x flex h-[72px] items-center justify-between gap-4 lg:h-20 lg:gap-6">
        <Link href="/" aria-label={t("nav.home_aria")} className="min-w-0 py-2">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Navigation">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[15px] font-bold whitespace-nowrap text-ink/75 transition hover:bg-white hover:text-ink",
                n.exact && pathname === n.href && "bg-white text-ink",
                n.special && "text-coral-600",
              )}
            >
              {n.special && <Sparkle className="size-3.5 text-gold" />}
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <LangSwitch />
          <button
            type="button"
            onClick={openDrawer}
            className="relative flex size-11 items-center justify-center rounded-full bg-white shadow-soft transition active:scale-95"
            aria-label={t("cart.open_aria", { n: count })}
          >
            <BrandIcon name="bag" className="size-7" />
            {ready && count > 0 && (
              <span
                key={count}
                className="absolute -end-1 -top-1 flex min-w-5 animate-pop items-center justify-center rounded-full bg-coral-500 px-1.5 text-[11px] leading-5 font-extrabold text-white ring-2 ring-cream"
              >
                {count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile : catégories défilantes */}
      <nav className="no-scrollbar flex gap-2.5 overflow-x-auto px-5 pt-0.5 pb-3.5 sm:px-8 lg:hidden" aria-label="Catégories">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ring-1",
              n.special ? "bg-night-800 text-white ring-night-800" : "bg-white text-ink/80 ring-ink/5",
            )}
          >
            {n.special && <Sparkle className="size-3.5 text-gold" />}
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
