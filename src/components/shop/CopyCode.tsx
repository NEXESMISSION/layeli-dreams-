"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useShop } from "./ShopProvider";

export function CopyCode({ code }: { code: string }) {
  const { t } = useShop();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      dir="ltr"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* presse-papiers indisponible */
        }
      }}
      className="mx-auto mt-1 flex items-center gap-2 rounded-xl px-3 py-1 font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-wider text-night-800 transition hover:bg-night-50"
      aria-label={t("copy.aria", { code })}
    >
      {code}
      {copied ? <Check className="size-5 text-emerald-600" /> : <Copy className="size-5 text-muted" />}
    </button>
  );
}
