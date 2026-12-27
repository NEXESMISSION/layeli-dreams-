"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** La page se remet à jour toute seule, seulement quand on la regarde */
export function Refresh({ every = 30 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => !document.hidden && router.refresh(), every * 1000);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}
