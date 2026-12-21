import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ContactButtons } from "@/components/shop/ContactButtons";
import { ContactForm } from "@/components/shop/ContactForm";
import { getSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { BrandIcon, Lili } from "@/components/icons";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getI18n();
  return pageMeta({ title: t("nav.contact"), description: t("seo.contact_desc"), path: "/contact", lang });
}

export default async function ContactPage() {
  const [s, { t }] = await Promise.all([getSettings(), getI18n()]);
  return (
    <div className="container-x pt-6">
      <div className="flex items-center gap-4">
        <Lili pose="hello" className="size-24 sm:size-28" />
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">{t("ct.title")}</h1>
          <p className="mt-2 max-w-xl text-muted">{t("ct.text")}</p>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <ContactButtons exclude={["form"]} />
          {s.address && <p className="flex items-center gap-2 text-sm text-muted"><BrandIcon name="pin" className="size-7" /> {s.address}</p>}
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
