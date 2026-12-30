import { redirect } from "next/navigation";
import { withLang } from "@/lib/site";
import { i18nFor, type LangProps } from "@/i18n/server";

/** Le site est un catalogue : on commande sur WhatsApp. Un ancien lien mène aux histoires. */
export default async function OldCheckout({ params }: LangProps) {
  const { lang } = await i18nFor(params);
  redirect(withLang("/histoires", lang));
}
