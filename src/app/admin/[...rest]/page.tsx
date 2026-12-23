import { redirect } from "next/navigation";

/** Une adresse d'admin qui n'existe pas : retour au tableau de bord */
export default function Unknown() {
  redirect("/admin");
}
