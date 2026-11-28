import { redirect } from "next/navigation";

export const metadata = { robots: { index: false, follow: false } };

// Le panier s'ouvre en tiroir partout ; cette adresse mène directement à la commande.
export default function CartPage() {
  redirect("/commande");
}
