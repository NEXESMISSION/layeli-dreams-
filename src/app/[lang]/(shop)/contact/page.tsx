import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ContactCard } from "@/components/shop/ContactCard";
import { i18nFor, type LangProps } from "@/i18n/server";

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const { t, lang } = await i18nFor(params);
  return pageMeta({ title: t("nav.contact"), description: t("seo.contact_desc"), path: "/contact", lang });
}

/** La page contact est une carte postale : le message d'un côté, le timbre et l'expéditeur de l'autre */
export default function ContactPage() {
  return (
    <div className="container-x pt-5 lg:pt-9">
      <ContactCard />
    </div>
  );
}
