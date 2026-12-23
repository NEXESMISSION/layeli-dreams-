/**
 * Ce qu'elle a mis dans un formulaire avant de l'envoyer (prénom, photos déjà envoyées, message…), gardé dans cet onglet seulement :
 * elle change de langue, recharge la page ou va voir la livraison, tout est encore là. Effacé dès que c'est commandé ou reçu.
 */
const at = (key: string) => `ld_draft_${key}`;

export function readDraft<T>(key: string): Partial<T> {
  try {
    return JSON.parse(sessionStorage.getItem(at(key)) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** null : plus rien à garder */
export function keepDraft(key: string, value: object | null) {
  try {
    if (value) sessionStorage.setItem(at(key), JSON.stringify(value));
    else sessionStorage.removeItem(at(key));
  } catch {
    /* stockage plein ou bloqué : le formulaire marche quand même */
  }
}
