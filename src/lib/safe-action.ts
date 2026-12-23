"use client";

import { useCallback, useEffect, useState } from "react";
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { keepDraft, readDraft } from "./draft";

type State = { ok?: boolean; message?: string; errors?: Record<string, string> };
type Typed = Record<string, string>;

const KEY = "ld_again";
/** ce qu'elle vient d'envoyer */
let typed: Typed = {};

const texts = (data: FormData): Typed => Object.fromEntries([...data].filter((e): e is [string, string] => typeof e[1] === "string"));

/** Remet ce qui était écrit dans les cases restées vides */
function fill(form: HTMLFormElement | null, kept: Typed) {
  for (const [name, value] of Object.entries(kept)) {
    const el = form?.elements.namedItem(name) as HTMLInputElement | null | undefined;
    if (el && !el.value) el.value = value;
  }
}

/** Recharge la page en gardant ce qui est écrit. Une fois par minute au plus : jamais en boucle. */
function reload(): boolean {
  try {
    if (Date.now() - (JSON.parse(sessionStorage.getItem(KEY) ?? "{}").at ?? 0) < 60_000) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), path: window.location.pathname, typed }));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Connexion coupée, serveur en panne : un message près du bouton, et tout ce qui est écrit reste. Sans ça, toute la page disparaît.
 * Site mis à jour pendant que la page était ouverte : l'ancienne page ne peut plus rien envoyer, on la recharge (useTyped y remet tout).
 */
export const safe =
  <S extends State>(action: (prev: S, data: FormData) => Promise<S>) =>
  async (prev: S, data: FormData): Promise<S> => {
    typed = texts(data);
    try {
      return await action(prev, data);
    } catch (e) {
      if (unstable_isUnrecognizedActionError(e) && reload()) return new Promise<S>(() => {});
      return { ok: false, message: "err.network" } as S;
    }
  };

/**
 * Ce qu'elle avait écrit revient dans les cases restées vides : après un « non » du serveur (React vide un formulaire envoyé
 * pendant que la page se chargeait) et après le rechargement ci-dessus. Répond le message à montrer près du bouton, s'il y en a un.
 * `keep` : le nom sous lequel tout est gardé pendant qu'elle écrit (langue changée, page rechargée, aller-retour), jusqu'à ce que ce soit reçu.
 */
export function useTyped(form: React.RefObject<HTMLFormElement | null>, state: State, keep?: string): string | undefined {
  const [again, setAgain] = useState(false);

  useEffect(() => {
    if (!keep) return;
    if (state.ok) return keepDraft(keep, null);
    const el = form.current;
    if (!el) return;
    fill(el, readDraft<Typed>(keep) as Typed);
    const save = () => keepDraft(keep, texts(new FormData(el)));
    el.addEventListener("input", save);
    return () => el.removeEventListener("input", save);
  }, [form, keep, state.ok]);

  useEffect(() => {
    if (state.message || state.errors) return fill(form.current, typed);
    try {
      const { at, path, typed: kept } = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
      if (!kept || path !== window.location.pathname) return;
      sessionStorage.setItem(KEY, JSON.stringify({ at }));
      fill(form.current, kept);
      setAgain(true);
    } catch {
      /* rien */
    }
  }, [form, state]);

  if (state.ok) return undefined;
  return state.message ?? (again && !state.errors ? "err.again" : undefined);
}

/**
 * Les erreurs du serveur, sous leurs cases : le curseur va sur la première, et le message part dès qu'elle corrige.
 * `ids` : nom de la case → son id, dans l'ordre de la page.
 */
export function useErrors(state: State, ids: Record<string, string>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    const e = state.errors ?? {};
    setErrors(e);
    const first = Object.keys(ids).find((k) => e[k]);
    const el = first && document.getElementById(ids[first]);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const clear = useCallback((k: string) => setErrors((all) => (all[k] ? { ...all, [k]: "" } : all)), []);
  return [errors, clear] as const;
}
