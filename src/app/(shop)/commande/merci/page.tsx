import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Truck } from "lucide-react";
import { ContactButtons } from "@/components/shop/ContactButtons";
import { CopyCode } from "@/components/shop/CopyCode";
import { ThanksDetails } from "@/components/shop/ThanksDetails";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("th.title"), robots: { index: false } };
}

export default async function ThanksPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code: raw } = await searchParams;
  const code = raw && /^LD-[A-Z0-9]{6}$/.test(raw) ? raw : null;
  const { t } = await getI18n();

  return (
    <div className="container-x max-w-xl pt-10 text-center">
      <div className="mx-auto flex size-20 animate-pop items-center justify-center rounded-full bg-emerald-100">
        <CheckCircle2 className="size-10 text-emerald-600" />
      </div>
      <h1 className="mt-5 text-3xl font-semibold">{t("th.title")}</h1>
      <ThanksDetails code={code} />

      {code && (
        <div className="card mt-6 p-5">
          <p className="text-sm font-bold text-muted">{t("th.code")}</p>
          <CopyCode code={code} />
          <p className="mt-2 text-xs text-muted">{t("th.keep")}</p>
        </div>
      )}

      <div className="card mt-3 flex gap-4 p-4 text-start">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-night-50"><Truck className="size-5 text-night-600" /></span>
        <div>
          <p className="font-extrabold">{t("th.pay_title")}</p>
          <p className="text-sm text-muted">{t("th.pay_text")}</p>
        </div>
      </div>

      <div className="mt-8 text-start">
        <p className="mb-3 text-center text-sm font-bold text-muted">{t("th.question")}</p>
        <ContactButtons exclude={["form", "ig", "fb"]} />
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link href="/livraison" className="btn-dark">{t("th.track")}</Link>
        <Link href="/histoires" className="btn-ghost">{t("cart.continue")}</Link>
      </div>
    </div>
  );
}
