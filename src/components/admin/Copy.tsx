"use client";

import { useState } from "react";
import { Check, Copy as CopyIcon } from "lucide-react";
import { cn } from "@/lib/format";

/** Un appui copie. `text` peut être long, on ne montre que le bouton. */
export function Copy({ text, label = "Copier", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={cn("a-btn-ghost", className)}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
    >
      {done ? <Check className="size-4 text-emerald-600" /> : <CopyIcon className="size-4" />} {done ? "Copié" : label}
    </button>
  );
}
