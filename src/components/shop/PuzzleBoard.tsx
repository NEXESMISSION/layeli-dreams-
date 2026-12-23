"use client";

import { useId, useMemo } from "react";
import { makeJigsaw, PUZZLE } from "@/lib/jigsaw";
import { cn } from "@/lib/format";

/** Où se place la photo dans le cadre, en % (comme object-position) */
export type Crop = { x: number; y: number };
export type PhotoSize = { w: number; h: number };

/** Photo carrée (souvent un visage en gros plan) : puzzle debout, le visage reste entier ; couché, il perdrait le menton ou le front */
export const isPortrait = (size: PhotoSize) => size.h * 1.02 >= size.w;

/** Ce qui dépasse du cadre : on ne propose de cadrer que dans ce sens, et seulement si ça change quelque chose */
export function cropAxis(size: PhotoSize): "x" | "y" | null {
  const frame = isPortrait(size) ? 1 / PUZZLE.ratio : PUZZLE.ratio;
  const photo = size.w / size.h;
  if (Math.abs(photo / frame - 1) < 0.03) return null;
  return photo > frame ? "x" : "y";
}

/**
 * La photo découpée en vrai puzzle de 120 pièces, avec une pièce qui attend d'être posée.
 * `cut` : rejoue la découpe (la photo vient d'être choisie).
 */
export function PuzzleBoard({ src, alt, size, crop, cut = false, className }: { src: string; alt: string; size: PhotoSize; crop: Crop; cut?: boolean; className?: string }) {
  const id = useId();
  const portrait = isPortrait(size);
  const [w, h] = portrait ? [800, 1160] : [1160, 800];
  const jig = useMemo(() => makeJigsaw({ cols: portrait ? PUZZLE.short : PUZZLE.long, rows: portrait ? PUZZLE.long : PUZZLE.short, w, h, seed: 7 }), [portrait, w, h]);
  const piece = jig.pieces[(jig.rows - 2) * jig.cols + jig.cols - 2];
  const [cx, cy] = [piece.x + piece.w / 2, piece.y + piece.h / 2];

  // même calcul que « object-fit: cover » + « object-position » pour la pièce détachée
  const k = Math.max(w / size.w, h / size.h);
  const photo = { width: size.w * k, height: size.h * k, x: ((w - size.w * k) * crop.x) / 100, y: ((h - size.h * k) * crop.y) / 100 };

  return (
    <div className={cn("relative select-none", className)} style={{ aspectRatio: `${w} / ${h}` }}>
      {/* le carton */}
      <div aria-hidden className="absolute inset-0 translate-y-[3px] rounded-[6px] bg-[#cfc2ae] shadow-lift" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full rounded-[6px] object-cover" style={{ objectPosition: `${crop.x}% ${crop.y}%` }} />
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className={cn("absolute inset-0 size-full rounded-[6px]", cut && "animate-cut")} fill="none">
        <path d={jig.cuts} stroke="#fff" strokeOpacity=".5" strokeWidth="1.8" transform="translate(1.5 1.7)" />
        <path d={jig.cuts} stroke="#1a1038" strokeOpacity=".5" strokeWidth="1.9" />
        {/* la place vide */}
        <path d={piece.path} fill="#efe6d6" />
        <clipPath id={`${id}h`}><path d={piece.path} /></clipPath>
        <path d={piece.path} clipPath={`url(#${id}h)`} stroke="#3a2a55" strokeOpacity=".3" strokeWidth="13" transform="translate(-2 -3)" />
      </svg>
      {cut && <span aria-hidden className="absolute -inset-y-[2%] w-[3px] -translate-x-1/2 animate-blade rounded-full bg-gold shadow-[0_0_16px_5px_rgb(245_196_81/0.75)]" />}
      {/* la dernière pièce, à poser */}
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className={cn("absolute inset-0 size-full overflow-visible drop-shadow-[0_5px_7px_rgb(30_20_60/0.42)]", cut && "animate-loose")}>
        <g transform={`translate(${piece.w * 0.98} ${piece.h * 0.92}) rotate(15 ${cx} ${cy}) translate(${cx} ${cy}) scale(1.16) translate(${-cx} ${-cy})`}>
          <path d={piece.path} fill="#cfc2ae" transform="translate(1 4)" />
          <clipPath id={`${id}p`}><path d={piece.path} /></clipPath>
          <image href={src} {...photo} preserveAspectRatio="none" clipPath={`url(#${id}p)`} />
          <path d={piece.path} fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.8" />
        </g>
      </svg>
    </div>
  );
}
