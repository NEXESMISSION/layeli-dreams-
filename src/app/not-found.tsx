import Link from "next/link";
import { LogoFull } from "@/components/icons";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoFull className="w-36" />
      <h1 className="mt-8 text-3xl font-semibold">{t("nf.title")}</h1>
      <p className="mt-2 text-muted">{t("nf.text")}</p>
      <Link href="/" className="btn-dark mt-6">{t("nf.home")}</Link>
    </div>
  );
}
