"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { useFieldInvalid } from "./forms";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { cn } from "@/lib/format";

export function CoverInput({ current }: { current?: string }) {
  const [preview, setPreview] = useState<string | undefined>(current);
  const invalid = useFieldInvalid("cover");
  return (
    <label className={cn("group relative flex aspect-square w-full max-w-[220px] cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-[#f6f5fa] ring-1", invalid ? "ring-2 ring-coral-400" : "ring-ink/10")}>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="Couverture" className="size-full object-cover" />
      ) : (
        <span className="flex flex-col items-center gap-1 text-sm font-bold text-night-600">
          <ImagePlus className="size-6" /> Ajouter la couverture
        </span>
      )}
      {preview && (
        <span className="absolute inset-x-2 bottom-2 rounded-lg bg-white/95 py-1.5 text-center text-xs font-bold opacity-90 group-hover:opacity-100">
          Changer l&apos;image
        </span>
      )}
      <input
        type="file"
        name="cover"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          // l'hébergeur refuse plus : on le dit ici, pas après avoir tout rempli
          if (f.size > MAX_UPLOAD_BYTES) {
            e.target.value = "";
            return window.alert("Image trop lourde : 4 Mo au maximum. Enregistrez-la en JPG.");
          }
          setPreview(URL.createObjectURL(f));
        }}
      />
    </label>
  );
}
