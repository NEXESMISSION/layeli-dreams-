"use client";

import { useEffect, useState } from "react";
import { useShop } from "./ShopProvider";
import { prettyPhone } from "@/lib/format";
import { BrandIcon } from "@/components/icons";

/** « Commande reçue pour : Adam, Lina » + « Nous vous appelons au 22 000 111 » (gardé dans ce navigateur seulement) */
export function ThanksDetails({ code }: { code: string | null }) {
  const { t } = useShop();
  const [info, setInfo] = useState<{ heroes: string[]; phone: string } | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ld_last_order");
      const data = raw ? JSON.parse(raw) : null;
      if (data && data.code === code) setInfo({ heroes: data.heroes ?? [], phone: data.phone ?? "" });
    } catch {
      /* rien */
    }
  }, [code]);

  const digits = info?.phone.replace(/\D/g, "").replace(/^216/, "") ?? "";
  // le numéro reste écrit de gauche à droite, même dans la phrase arabe
  const [before, after = ""] = t("th.call_text_phone", { phone: "\u0000" }).split("\u0000");

  return (
    <>
      <p className="mt-2 text-[17px] text-muted">
        {info?.heroes.length ? t("th.for", { names: info.heroes.join(", ") }) : t("th.text")}
      </p>
      <div className="card mt-6 flex gap-4 p-4 text-start ring-2 ring-emerald-200">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50"><BrandIcon name="phone" className="size-10" /></span>
        <div>
          <p className="font-extrabold">{t("th.call_title")}</p>
          <p className="text-sm text-muted">
            {digits.length === 8 ? (
              <>
                {before}
                <span dir="ltr" className="font-extrabold text-ink">{prettyPhone(digits)}</span>
                {after}
              </>
            ) : (
              t("th.call_text")
            )}
          </p>
        </div>
      </div>
    </>
  );
}
