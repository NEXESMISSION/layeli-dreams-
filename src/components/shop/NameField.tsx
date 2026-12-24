"use client";

import { PencilLine, X } from "lucide-react";
import { setChildName, useChildName } from "@/lib/child-name";
import { cn } from "@/lib/format";
import { useShop } from "./ShopProvider";
import css from "./stories.module.css";

/** Le prénom de l'enfant : il s'écrit aussitôt sur toutes les couvertures (accueil et page des histoires) */
export function NameField({ className }: { className?: string }) {
  const { t } = useShop();
  const child = useChildName();
  return (
    <div className={cn(css.name, className)}>
      <PencilLine aria-hidden className="size-5" />
      <input value={child} onChange={(e) => setChildName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} aria-label={t("cat.name")} placeholder={t("cat.name")} maxLength={20} autoComplete="off" spellCheck={false} enterKeyHint="done" />
      {child && (
        <button type="button" onClick={() => setChildName("")} aria-label={t("cat.name_clear")}>
          <X className="size-5" />
        </button>
      )}
    </div>
  );
}
