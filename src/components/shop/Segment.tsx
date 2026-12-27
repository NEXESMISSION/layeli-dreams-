"use client";

import { cn } from "@/lib/format";

/** Deux choix côte à côte, l'un ou l'autre : à colorier ou en couleur, français ou arabe */
export function Segment<T extends string>({ name, label, note, options, value, onChange }: { name: string; label: string; note?: string; options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="label text-[15px]">{label}{note && <span className="font-semibold text-muted"> ({note})</span>}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-full bg-white p-1 ring-1 ring-ink/10">
        {options.map((o) => (
          <label key={o.value} className={cn("flex h-11 cursor-pointer items-center justify-center rounded-full px-1 text-[15.5px] font-extrabold transition bas:h-9 has-focus-visible:ring-4 has-focus-visible:ring-night-200", o.value === value ? "bg-night-800 text-white" : "text-night-800")}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" /> {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
