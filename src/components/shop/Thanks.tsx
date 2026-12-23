"use client";

import Link from "next/link";
import { Lili } from "@/components/icons";
import { useShop } from "./ShopProvider";
import { ThanksDetails } from "./ThanksDetails";

/** Merci. Une seule chose à savoir : on vous appelle. Montré par le formulaire dès que la commande est reçue, et par /commande/merci */
export function Thanks() {
  const { t } = useShop();
  return (
    <div className="container-x max-w-md pt-6 text-center md:pt-10 lg:px-4">
      <Lili pose="joy" className="mx-auto size-40 animate-pop" />
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{t("th.title")}</h1>
      <ThanksDetails />
      <Link href="/livraison" className="btn-primary mt-5 min-h-14 w-full text-[17px]">{t("th.track")}</Link>
    </div>
  );
}
