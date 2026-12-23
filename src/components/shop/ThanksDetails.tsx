"use client";

import { useEffect, useState } from "react";
import { CopyCode } from "./CopyCode";
import { useShop } from "./ShopProvider";
import { normalizeTnPhone, prettyPhone } from "@/lib/format";
import { useQuery } from "@/lib/use-path";

/** « On vous appelle au 22 000 111 pour confirmer » (le numéro n'est gardé que dans ce navigateur), et le numéro de commande (?code=…) */
export function ThanksDetails() {
  const { t } = useShop();
  const raw = useQuery("code");
  const code = raw && /^LD-[A-Z0-9]{6}$/.test(raw) ? raw : null;
  const [info, setInfo] = useState<{ phone: string } | null>(null);

  useEffect(() => {
    try {
      const data = JSON.parse(sessionStorage.getItem("ld_last_order") ?? "null");
      if (data && data.code === code) setInfo({ phone: data.phone ?? "" });
    } catch {
      /* rien */
    }
  }, [code]);

  const digits = normalizeTnPhone(info?.phone ?? "") ?? "";
  // le numéro reste écrit de gauche à droite, même dans la phrase arabe
  const [before, after = ""] = t("th.call", { phone: "\u0000" }).split("\u0000");

  return (
    <>
    <p className="mt-2 text-[17px] text-balance text-ink/80">
      {digits.length === 8 ? (
        <>
          {before}
          <span dir="ltr" className="font-extrabold whitespace-nowrap text-ink">{prettyPhone(digits)}</span>
          {after}
        </>
      ) : (
        t("th.call_no")
      )}
    </p>
    {code && (
      <div className="card mt-6 px-5 py-4">
        <p className="text-sm font-bold text-muted">{t("th.code")}</p>
        <CopyCode code={code} />
      </div>
    )}
    </>
  );
}
