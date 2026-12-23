import Link from "next/link";
import { Lili, LogoFull } from "@/components/icons";
import { getI18n } from "@/i18n/server";
import { NOT_FOUND } from "@/lib/seo";

export const metadata = NOT_FOUND;

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoFull className="w-36" />
      <Lili pose="sleep" className="mt-6 size-40" lazy />
      <h1 className="mt-4 text-3xl font-semibold">{t("nf.title")}</h1>
      <p className="mt-2 text-muted">{t("nf.text")}</p>
      <Link href="/" className="btn-primary mt-6">{t("nf.home")}</Link>
    </div>
  );
}
