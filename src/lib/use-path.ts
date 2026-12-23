"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * L'adresse que la personne voit. Les pages sont prêtes d'avance sous /fr/… et /ar/… (src/proxy.ts choisit la bonne) :
 * pendant la préparation, Next donne cette adresse interne ; dans le navigateur, la vraie. Ici, toujours la vraie.
 */
export const usePath = () => usePathname().replace(/^\/(fr|ar)(?=\/|$)/, "").replace(/^\/histoires-pour\/\w+$/, "/histoires") || "/";

/** Un mot de l'adresse (?modifier=…), lu dans le navigateur : la page, elle, est la même pour tout le monde */
export function useQuery(key: string): string | null {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => setValue(new URLSearchParams(window.location.search).get(key)), [key]);
  return value;
}
