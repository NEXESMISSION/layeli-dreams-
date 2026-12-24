import { useSyncExternalStore } from "react";

/**
 * Le prénom de l'enfant, dès qu'elle l'a écrit une fois : toutes les couvertures le portent, et le formulaire de commande le connaît déjà.
 * Gardé dans cet onglet seulement, jamais envoyé.
 */
const KEY = "ld_name", EVENT = "ld:name";
/** si le stockage est bloqué, le prénom vit au moins le temps de la visite */
let last = "";

export function childName() {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return last;
  }
}

export function setChildName(name: string) {
  if (name === childName()) return;
  last = name;
  try {
    if (name) sessionStorage.setItem(KEY, name);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* bloqué : `last` suffit */
  }
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (f: () => void) => {
  window.addEventListener(EVENT, f);
  return () => window.removeEventListener(EVENT, f);
};
export const useChildName = () => useSyncExternalStore(subscribe, childName, () => "");
