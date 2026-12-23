import { notFound } from "next/navigation";
import { NOT_FOUND } from "@/lib/seo";

/** Une adresse inconnue : la page « introuvable » de la marque. Rien à garder d'avance, il y en a une infinité. */
export const dynamic = "force-dynamic";
export const metadata = NOT_FOUND;

export default function Unknown() {
  notFound();
}
