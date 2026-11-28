"use client";

import Link from "next/link";
import { useContactLinks } from "./ContactFab";
import { cn } from "@/lib/format";
import { trackContactClick } from "./ContactFab";

/** Grands boutons de contact (WhatsApp, appel, réseaux, formulaire) */
export function ContactButtons({ exclude = [], className = "" }: { exclude?: string[]; className?: string }) {
  const links = useContactLinks().filter((l) => !exclude.includes(l.key));
  if (links.length === 0) return null;
  return (
    <div className={cn("grid gap-2.5 sm:grid-cols-2", className)}>
      {links.map((l) =>
        l.external ? (
          <a key={l.key} href={l.href} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick(l.key)} className={cn("btn justify-start rounded-2xl px-5", l.className)}>
            {l.icon}
            {l.label}
          </a>
        ) : (
          <Link key={l.key} href={l.href} onClick={() => trackContactClick(l.key)} className={cn("btn justify-start rounded-2xl px-5", l.className)}>
            {l.icon}
            {l.label}
          </Link>
        ),
      )}
    </div>
  );
}
