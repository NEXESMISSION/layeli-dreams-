import { VISIT_COOKIE, readVisitCookie } from "./visit-id";
import type { Arrival } from "./sources";

/**
 * La mesure des visites, faite par nous (Admin → Visiteurs). Elle ne dit jamais qui est la personne : ni nom, ni téléphone,
 * ni ce qu'elle écrit, seulement quelles pages et quels boutons. Les envois partent par paquets et ne ralentissent rien.
 */
type Note = { t: string; p: string; n?: string; v?: number; s?: number; /** quand */ at: number; /** le même événement chez Facebook */ id?: string };

const PAUSE = 30 * 60_000; // une demi-heure sans rien : une nouvelle visite commence
const STORE = "ld_visite";
let queue: Note[] = [], timer: ReturnType<typeof setTimeout> | undefined;

const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
type Kept = { v: string; s: string; at: number; back: boolean; from: Arrival; landing: string };

/** L'adresse, avec seulement le filtre choisi */
export function here(): string {
  const q = new URLSearchParams(window.location.search), kept = ["pour", "theme", "lire"].filter((k) => q.get(k)).map((k) => `${k}=${q.get(k)!.slice(0, 40)}`);
  return (window.location.pathname + (kept.length ? `?${kept.join("&")}` : "")).slice(0, 160);
}

function arrival(): Arrival {
  const q = new URLSearchParams(window.location.search), get = (k: string) => q.get(k)?.slice(0, 80) || undefined;
  let referrer: string | undefined;
  try {
    const u = new URL(document.referrer);
    referrer = u.host === window.location.host ? undefined : u.protocol === "android-app:" ? u.pathname.replace(/\//g, "") || u.host : u.host;
  } catch {
    /* arrivée directe */
  }
  return { source: get("utm_source"), medium: get("utm_medium"), campaign: get("utm_campaign"), content: get("utm_content"), click: ["gclid", "fbclid", "ttclid"].find((k) => q.has(k)), referrer };
}
const known = (a: Arrival) => Boolean(a.source || a.click || a.referrer);

/** La visite en cours. Une arrivée depuis une autre pub ou un autre site en commence une nouvelle. */
function visit(): Kept {
  const now = Date.now();
  let old: Kept | null = null;
  try {
    old = JSON.parse(localStorage.getItem(STORE) ?? "null") as Kept | null;
  } catch {
    /* stockage bloqué : chaque page compte alors comme une visite, tant pis */
  }
  const from = first ? arrival() : {};
  const fresh = !old || now - old.at > PAUSE || (first && known(from) && JSON.stringify(from) !== JSON.stringify(old.from));
  const kept: Kept = fresh ? { v: old?.v ?? random(), s: random(), at: now, back: Boolean(old), from, landing: here() } : { ...old!, at: now };
  first = false;
  try {
    localStorage.setItem(STORE, JSON.stringify(kept));
    // le serveur le lit au moment de la commande : on sait alors de quelle pub elle vient
    if (readVisitCookie(document.cookie.match(new RegExp(`${VISIT_COOKIE}=([^;]+)`))?.[1])?.visit !== kept.s || fresh)
      document.cookie = `${VISIT_COOKIE}=${kept.v}.${kept.s}; path=/; max-age=31536000; samesite=lax${window.location.protocol === "https:" ? "; secure" : ""}`;
  } catch {
    /* rien */
  }
  return kept;
}
let first = true;

/** Le numéro au hasard du navigateur : Facebook s'en sert pour ne pas compter deux fois la même personne */
export const visitorId = () => visit().v;

export function note(t: string, more: { name?: string; value?: number; scroll?: number; path?: string; id?: string } = {}) {
  if (typeof window === "undefined") return;
  try {
    queue.push({ t, p: more.path ?? here(), n: more.name?.slice(0, 160), v: more.value === undefined ? undefined : Math.round(more.value), s: more.scroll, at: Date.now(), id: more.id });
    if (t === "order" || t === "lead" || t === "contact" || queue.length >= 25) return flush();
    // la première page part vite (« en ce moment »), le reste attend un peu
    if (t === "page") {
      clearTimeout(timer);
      timer = setTimeout(flush, 1200);
    } else timer ??= setTimeout(flush, 6000);
  } catch {
    /* la mesure ne casse jamais le site */
  }
}

export function flush() {
  send(false);
}
/** Elle part : le navigateur garde cet envoi même quand la page n'existe déjà plus */
export function flushLeaving() {
  send(true);
}

function send(leaving: boolean) {
  clearTimeout(timer);
  timer = undefined;
  if (!queue.length) return;
  const events = queue.splice(0, 40), k = visit(), now = Date.now();
  const body = JSON.stringify({ v: k.v, s: k.s, back: k.back, lang: document.documentElement.lang, from: k.from, landing: k.landing, events: events.map(({ at, ...e }) => ({ ...e, ago: now - at })) });
  if (leaving && navigator.sendBeacon?.("/api/mesure", new Blob([body], { type: "application/json" }))) return;
  void fetch("/api/mesure", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
}
