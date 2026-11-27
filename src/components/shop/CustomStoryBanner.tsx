import Link from "next/link";
import { ArrowRight, WandSparkles } from "lucide-react";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { getI18n } from "@/i18n/server";
import { Stars } from "@/components/icons";

/** Grand bouton « Histoire sur mesure » (caché si l'histoire sur mesure est désactivée dans l'admin) */
export async function CustomStoryBanner({ className = "" }: { className?: string }) {
  const [story, { t, lang }] = await Promise.all([
    db.story.findFirst({ where: { custom: true, active: true }, select: { coverUrl: true, price: true } }),
    getI18n(),
  ]);
  if (!story) return null;

  return (
    <Link
      href="/sur-mesure"
      className={`group relative flex items-center gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-night-800 via-night-600 to-coral-500 p-5 text-white shadow-lift sm:p-7 ${className}`}
    >
      <Stars className="pointer-events-none absolute end-4 top-3 w-24 text-gold/70" />
      <div className="relative z-10 min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-gold">
          <WandSparkles className="size-4" /> {t("custom.kicker")}
        </p>
        <h2 className="mt-1 text-2xl leading-tight font-semibold sm:text-3xl">{t("custom.title")}</h2>
        <p className="mt-1.5 max-w-md text-[15px] text-white/80">{t("custom.text")}</p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-extrabold text-night-800 transition group-hover:gap-3">
          {t("custom.btn")} · {t("custom.from", { price: formatPrice(story.price, lang) })}
          <ArrowRight className="size-4 rtl:rotate-180" />
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={story.coverUrl} alt="" className="relative hidden w-36 shrink-0 rotate-6 rounded-2xl shadow-lift ring-4 ring-white/30 transition group-hover:rotate-3 sm:block rtl:-rotate-6" />
    </Link>
  );
}
