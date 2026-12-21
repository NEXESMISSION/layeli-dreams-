import Link from "next/link";
import { LogoFull, WhatsAppIcon, InstagramIcon, FacebookIcon } from "@/components/icons";
import type { PublicSettings } from "@/lib/settings";
import { prettyPhone, telLink, whatsappLink } from "@/lib/format";
import { getI18n } from "@/i18n/server";

export async function Footer({ settings, couples = true }: { settings: PublicSettings; couples?: boolean }) {
  const { t } = await getI18n();
  return (
    <footer className="mt-20 border-t border-ink/5 bg-white pb-28 md:pb-10">
      <div className="container-x grid gap-10 pt-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <LogoFull className="w-32" />
          <p className="mt-4 max-w-sm text-[15px] text-muted">{t("ft.about")}</p>
          <div className="mt-5 flex gap-2">
            {settings.whatsapp && (
              <a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex size-11 items-center justify-center rounded-full bg-[#25D366] text-white">
                <WhatsAppIcon />
              </a>
            )}
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="flex size-11 items-center justify-center rounded-full bg-sand text-ink">
                <InstagramIcon />
              </a>
            )}
            {settings.facebook && (
              <a href={settings.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex size-11 items-center justify-center rounded-full bg-sand text-ink">
                <FacebookIcon />
              </a>
            )}
          </div>
        </div>
        <div>
          <p className="text-sm font-extrabold tracking-wide text-ink/50 uppercase">{t("ft.shop")}</p>
          <ul className="mt-3 space-y-2 text-[15px] font-semibold">
            <li><Link href="/histoires?pour=garcons">{t("ft.boys")}</Link></li>
            <li><Link href="/histoires?pour=filles">{t("ft.girls")}</Link></li>
            {couples && <li><Link href="/histoires?pour=couples">{t("home.couples_title")}</Link></li>}
            <li><Link href="/livraison">{t("nav.delivery")}</Link></li>
            <li><Link href="/contact">{t("nav.contact")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-extrabold tracking-wide text-ink/50 uppercase">{t("ft.reach")}</p>
          <ul className="mt-3 space-y-2 text-[15px] font-semibold">
            {settings.phone && <li><a href={telLink(settings.phone)} dir="ltr">{prettyPhone(settings.phone)}</a></li>}
            {settings.email && <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
            {settings.address && <li className="text-muted">{settings.address}</li>}
            <li className="text-muted">{t("ft.cod")}</li>
          </ul>
        </div>
      </div>
      <p className="container-x mt-10 text-xs text-muted">
        © {new Date().getFullYear()} {settings.shopName}. {t("ft.privacy")}
      </p>
    </footer>
  );
}
