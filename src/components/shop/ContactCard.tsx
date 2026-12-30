"use client";

import Link from "next/link";
import { useShop } from "./ShopProvider";
import { trackContactClick, useContactLinks } from "./ContactFab";
import { cn } from "@/lib/format";
import { Lili, type LiliPose } from "@/components/icons";

/** Le timbre : notre lune, avec le bord dentelé d'un vrai timbre */
function Stamp({ pose }: { pose: LiliPose }) {
  return (
    <div className="relative w-[92px] rotate-3 will-change-transform drop-shadow-[0_4px_8px_rgb(30_27_58/0.18)] lg:w-[116px]">
      <div className="bg-white p-[8%] [mask:radial-gradient(circle_3.4px_at_center,#0000_94%,#000)_-5px_-5px/10px_10px,linear-gradient(#000_0_0)_center/calc(100%-10px)_calc(100%-10px)_no-repeat]">
        <div className="flex aspect-[4/5] flex-col items-center justify-between overflow-hidden bg-night-800 px-1 pt-[10%] pb-[7%]">
          <Lili pose={pose} className="w-[92%]" />
          <span dir="ltr" className="font-[family-name:var(--font-fraunces)] text-[11px] leading-none font-semibold tracking-wide text-gold lg:text-[14px]">Layeli</span>
        </div>
      </div>
    </div>
  );
}

/** La page contact : une carte postale, le timbre, et de grands boutons directs. Rien à remplir. */
export function ContactCard() {
  const { t } = useShop();
  return (
    <div className="relative mx-auto max-w-2xl overflow-hidden rounded-[28px] bg-white shadow-lift">
      {/* la bordure « par avion » */}
      <div aria-hidden className="h-2 bg-[repeating-linear-gradient(-55deg,var(--color-coral-500)_0_20px,#fff_20px_32px,var(--color-night-800)_32px_52px,#fff_52px_64px)]" />
      <div className="absolute end-5 top-7 z-10 sm:end-8"><Stamp pose="hello" /></div>
      <div className="px-5 pt-7 pb-7 sm:px-8 sm:pb-9">
        <div className="min-h-[124px] pe-28 lg:min-h-[150px] lg:pe-36">
          <h1 className="text-[1.9rem] leading-[1.15] font-semibold sm:text-4xl">{t("ct.title")}</h1>
          <p className="mt-2 text-[16px] leading-relaxed text-balance text-muted sm:text-[17px]">{t("ct.text")}</p>
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {useContactLinks().map((l) => (
            <li key={l.key} className="first:sm:col-span-2">
              <a
                href={l.href}
                onClick={() => trackContactClick(l.key)}
                {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={cn("flex min-h-14 items-center justify-center gap-2.5 rounded-full px-5 text-[17px] font-extrabold transition active:scale-[0.98]", l.className, l.key === "wa" && "bg-[#0f7a3d]")}
              >
                {l.icon} {l.label}
              </a>
            </li>
          ))}
        </ul>
        <Link href="/histoires" className="btn-ghost mt-3 min-h-14 w-full text-[17px]">{t("ct.again")}</Link>
      </div>
    </div>
  );
}
