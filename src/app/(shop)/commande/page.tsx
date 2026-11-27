import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("co.title"), robots: { index: false } };
}

export default async function CheckoutPage() {
  const { t } = await getI18n();
  return (
    <div className="container-x pt-6">
      <h1 className="text-3xl font-semibold">{t("co.title")}</h1>
      <p className="mt-1 text-muted">{t("co.subtitle")}</p>
      <CheckoutForm />
    </div>
  );
}
