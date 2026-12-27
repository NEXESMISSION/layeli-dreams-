import Link from "next/link";
import { Logo, WhatsAppIcon, InstagramIcon, FacebookIcon, TikTokIcon } from "@/components/icons";
import type { PublicSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/format";
import { hasPack } from "@/lib/pack";
import { getI18n } from "@/i18n/server";

/** Le bas de page, court : le logo, les pages, les réseaux, une phrase */
export async function Footer({ settings, custom }: { settings: PublicSettings; /** le sur mesure est en ligne */ custom: boolean }) {
  const { t } = await getI18n();
  const links = [
    ["/histoires", t("nav.stories")],
    ...(hasPack(settings) ? [["/pack", t("nav.pack")]] : []),
    ...(settings.puzzlePrice > 0 ? [["/puzzle", t("nav.puzzle")]] : []),
    ...(settings.stickersPrice > 0 ? [["/stickers", t("nav.stickers")]] : []),
    ...(custom ? [["/sur-mesure", t("custom.nav")]] : []),
    ["/idees", t("id.title")],
    ["/livraison", t("nav.ship")],
    ["/contact", t("nav.contact")],
  ];
  const social = [
    { href: settings.whatsapp && whatsappLink(settings.whatsapp), label: "WhatsApp", icon: <WhatsAppIcon />, cls: "bg-[#25D366] text-white" },
    { href: settings.instagram, label: "Instagram", icon: <InstagramIcon />, cls: "bg-sand text-ink" },
    { href: settings.facebook, label: "Facebook", icon: <FacebookIcon />, cls: "bg-sand text-ink" },
    { href: settings.tiktok, label: "TikTok", icon: <TikTokIcon />, cls: "bg-sand text-ink" },
  ].filter((s) => s.href);

  return (
    <footer className="mt-14 border-t border-ink/5 bg-white md:mt-20">
      <div className="px-4 min-[900px]:px-(--side)">
        <div className="mx-auto flex max-w-(--wide) flex-col items-center gap-5 pt-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-6">
          <Logo className="lg:justify-self-start" />
          <nav className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13.5px] font-bold text-ink/70 sm:gap-x-7 sm:text-[15px]" aria-label={t("menu.title")}>
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="py-1.5 whitespace-nowrap transition-colors hover:text-ink">{label}</Link>
            ))}
          </nav>
          {social.length > 0 && (
            <div className="flex gap-2 lg:justify-self-end">
              {social.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className={`flex size-11 items-center justify-center rounded-full ${s.cls}`}>
                  {s.icon}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="container-x pt-5 pb-7 text-center text-[12.5px] text-balance text-muted lg:pb-12">
        © {new Date().getFullYear()} {settings.shopName}. {t("ft.privacy")}{" "}
        <Link href="/questions" className="font-bold whitespace-nowrap underline decoration-ink/20 underline-offset-4 hover:text-ink max-lg:mx-auto max-lg:mt-1 max-lg:block max-lg:w-fit max-lg:py-2 max-lg:text-[14px]">{t("faq.title")}</Link>
      </p>
    </footer>
  );
}
