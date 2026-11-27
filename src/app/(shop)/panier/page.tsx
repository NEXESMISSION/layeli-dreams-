import { redirect } from "next/navigation";

// Le panier s'ouvre en tiroir partout ; cette adresse mène directement à la commande.
export default function CartPage() {
  redirect("/commande");
}
