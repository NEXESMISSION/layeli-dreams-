"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BellOff, BellRing, CheckCircle2, Loader2, Share, SquarePlus } from "lucide-react";
import { cn } from "@/lib/format";

/** Activées sur cet appareil / « Pas sur cet appareil » : gardé sur l'appareil lui-même */
const ON = "ld_alertes";
const NO = "ld_alertes_non";
const kept = (k: string) => {
  try {
    return localStorage.getItem(k) === "1";
  } catch {
    return false;
  }
};
const keep = (k: string, yes: boolean) => {
  try {
    if (yes) localStorage.setItem(k, "1");
    else localStorage.removeItem(k);
  } catch {
    /* stockage bloqué : les alertes marchent quand même */
  }
};

const able = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isPhone = () => isApple() || /android/i.test(navigator.userAgent);
const isApp = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

const worker = () => navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin", updateViaCache: "none" });
const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function signedBy(sub: PushSubscription, siteKey: string) {
  const own = sub.options.applicationServerKey;
  return !own || new Uint8Array(own).join() === bytes(siteKey).join();
}

/** L'adresse où ce téléphone reçoit les alertes (créée si besoin, ou refaite si la signature du site a changé) */
async function address(siteKey: string) {
  const reg = await worker();
  await navigator.serviceWorker.ready;
  const old = await reg.pushManager.getSubscription();
  if (old && signedBy(old, siteKey)) return old;
  await old?.unsubscribe();
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(siteKey) });
}

/** Google ou Apple peuvent ne jamais répondre : le bouton ne tourne pas pour toujours */
const PATIENCE = 45_000;

/** Le serveur a dit oui ? (déconnectée, hors ligne, refusée : non) */
async function tell(what: "on" | "keep" | "test" | "off", sub: PushSubscription): Promise<boolean> {
  const { endpoint, keys } = sub.toJSON();
  try {
    const res = await fetch("/api/admin/alertes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ do: what, device: { endpoint, ...keys } }),
    });
    return (await res.json()).ok === true;
  } catch {
    return false;
  }
}

/**
 * Windows peut couper les alertes d'un navigateur sans le lui dire : tout a l'air de marcher, et rien ne s'affiche.
 * On regarde donc si l'essai est vraiment à l'écran.
 */
async function hiddenByWindows() {
  if (!/windows/i.test(navigator.userAgent)) return false;
  const reg = await navigator.serviceWorker.ready;
  for (let i = 0; i < 25; i++) {
    if ((await reg.getNotifications({ tag: "essai" })).length) return false;
    await new Promise((r) => setTimeout(r, 400));
  }
  return true;
}

/** Dans toute l'admin : les alertes de cet appareil restent en vie, et la page se met à jour quand une commande arrive */
export function AlertsKeeper({ siteKey, waiting }: { siteKey: string; waiting: number }) {
  const router = useRouter();

  useEffect(() => {
    let seen = Date.now();
    const refresh = () => {
      seen = Date.now();
      router.refresh();
    };
    const heard = (e: MessageEvent) => e.data === "alerte" && refresh();
    // une appli posée sur l'écran d'accueil n'a pas de bouton « recharger » : elle se met à jour quand on y revient
    const back = () => document.visibilityState === "visible" && Date.now() - seen > 30_000 && refresh();
    document.addEventListener("visibilitychange", back);
    navigator.serviceWorker?.addEventListener("message", heard);
    if (able() && kept(ON) && Notification.permission === "granted") address(siteKey).then((sub) => tell("keep", sub), () => {});
    return () => {
      document.removeEventListener("visibilitychange", back);
      navigator.serviceWorker?.removeEventListener("message", heard);
    };
  }, [router, siteKey]);

  // le nombre à traiter, sur l'icône de l'appli
  useEffect(() => {
    navigator.setAppBadge?.(waiting).catch(() => {});
  }, [waiting]);

  return null;
}

type State = "on" | "off" | "asking" | "starting" | "blocked" | "install" | "update" | "unable";

async function look(siteKey: string): Promise<State> {
  if (!able()) return isApple() ? (isApp() ? "update" : "install") : "unable";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted" || !kept(ON)) return "off";
  const sub = await (await navigator.serviceWorker.getRegistration("/admin"))?.pushManager.getSubscription();
  return sub && signedBy(sub, siteKey) ? "on" : "off";
}

/**
 * Le bouton « Activer les alertes ».
 * home : sur le tableau de bord, seulement tant qu'il y a quelque chose à faire. Sinon (Mon compte), toujours là.
 */
export function AlertsCard({ siteKey, devices, home = false }: { siteKey: string; devices: number; home?: boolean }) {
  const [state, setState] = useState<State | null>(null);
  const [phone, setPhone] = useState(true);
  const [fresh, setFresh] = useState(false);
  const [no, setNo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  /** le dernier essai : une réponse en retard ne parle plus à la place d'un geste plus récent */
  const last = useRef(0);

  useEffect(() => {
    setPhone(isPhone());
    setNo(kept(NO));
    look(siteKey).then(setState, () => setState("off"));
    // prête d'avance : la question du téléphone s'affiche dès qu'on touche le bouton
    if (able()) worker().catch(() => {});
  }, [siteKey]);

  if (!state) return null;
  // sur un ordinateur, rien à demander si son téléphone la prévient déjà
  if (home && !fresh && (state === "on" || no || (!phone && devices > 0))) return null;

  const turning = state === "asking" || state === "starting";
  const here = phone ? "ce téléphone" : "cet ordinateur";

  /** Une vraie alerte vers cet appareil, et ce qu'on en dit */
  const send = async (what: "on" | "test") => {
    const mine = ++last.current;
    let late = false;
    const ok = await Promise.race([
      address(siteKey)
        .then(async (sub) => {
          if (late) return false;
          for (const old of await (await navigator.serviceWorker.ready).getNotifications({ tag: "essai" })) old.close();
          return tell(what, sub);
        })
        .catch(() => false),
      new Promise<boolean>((done) => setTimeout(() => done(!(late = true)), PATIENCE)),
    ]);
    setNote(
      !ok
        ? { ok, text: "Ça n'a pas marché. Vérifiez votre connexion, puis réessayez." }
        : what === "on"
          ? { ok, text: "Une première alerte arrive maintenant. Vous la voyez ? Tout est prêt." }
          : { ok, text: "Envoyée. Rien ne s'affiche ? Regardez le mode silencieux ou « Ne pas déranger »." },
    );
    if (ok)
      hiddenByWindows().then(
        (hidden) => hidden && mine === last.current && setNote({ ok: false, text: "Windows cache les alertes de ce navigateur. Ouvrez Paramètres → Système → Notifications, activez votre navigateur, puis envoyez un essai." }),
        () => {},
      );
    return ok;
  };

  const turnOn = async () => {
    setNote(null);
    setState("asking");
    // en premier, juste après le toucher : sinon l'iPhone refuse de poser la question
    const answer = await Notification.requestPermission();
    if (answer !== "granted") return setState(answer === "denied" ? "blocked" : "off");
    setState("starting");
    const ok = await send("on");
    keep(ON, ok);
    if (ok) keep(NO, false);
    setFresh(ok);
    setState(ok ? "on" : "off");
  };

  const test = async () => {
    setBusy(true);
    await send("test");
    setBusy(false);
  };

  const turnOff = async () => {
    last.current++;
    setBusy(true);
    const sub = await (await navigator.serviceWorker.getRegistration("/admin"))?.pushManager.getSubscription();
    if (sub) {
      await tell("off", sub);
      await sub.unsubscribe().catch(() => {});
    }
    keep(ON, false);
    setFresh(false);
    setNote(null);
    setState("off");
    setBusy(false);
  };

  const [Icon, title, text] = {
    on: [BellRing, `Alertes activées sur ${here}`, "Chaque commande, demande sur mesure ou message vous prévient ici."],
    off: [
      BellRing,
      "Une alerte à chaque commande",
      phone ? "Ce téléphone vous prévient, même écran éteint." : `Ouvrez ${window.location.host.replace(/^www\./, "")}/admin sur votre téléphone, ou activez-les ici.`,
    ],
    asking: [BellRing, "Une alerte à chaque commande", "Répondez « Autoriser » à la question qui s'affiche."],
    starting: [BellRing, "Une alerte à chaque commande", "Un instant, une première alerte part vers vous…"],
    install: [BellRing, "Une alerte à chaque commande", "Sur iPhone, deux gestes suffisent :"],
    update: [BellOff, "Mettez votre iPhone à jour", "Les alertes demandent iOS 16.4 ou plus : Réglages → Général → Mise à jour logicielle."],
    blocked: [
      BellOff,
      `Les alertes sont bloquées sur ${here}`,
      phone && isApple()
        ? "Réglages → Notifications → Layeli Admin → Autoriser les notifications."
        : `${phone ? "Touchez" : "Cliquez sur"} l'icône à gauche de l'adresse du site → Notifications → Autoriser, puis rechargez la page.`,
    ],
    unable: [BellOff, "Ce navigateur ne reçoit pas d'alertes", "Ouvrez l'admin dans Chrome, Edge ou Safari."],
  }[state] as [typeof BellRing, string, string];

  const later = home && state !== "on" && !turning && (
    <button
      type="button"
      onClick={() => {
        keep(NO, true);
        setNo(true);
      }}
      className="a-btn w-full text-muted hover:text-ink sm:w-auto"
    >
      Pas sur {here}
    </button>
  );

  return (
    <section className={cn("a-card animate-fade-in p-5", home && "mb-3")} id="alertes" aria-live="polite">
      <div className="flex items-start gap-3 sm:items-center">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", state === "on" ? "bg-emerald-50 text-emerald-600" : "bg-night-50 text-night-600")}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-sans font-extrabold">{title}</h2>
          <p className="text-sm text-muted">{text}</p>
        </div>
        <div className="hidden shrink-0 items-center gap-1 sm:flex">
          {later}
          {(state === "off" || turning) && <TurnOn turning={turning} onClick={turnOn} />}
        </div>
      </div>

      {state === "install" && (
        <ol className="mt-4 space-y-2.5 text-sm font-semibold">
          <li className="flex items-center gap-3">
            <Step n={1} />
            <span>
              Touchez Partager&nbsp;<Share className="inline size-4 align-[-2px] text-night-600" aria-hidden />, puis « Sur l&apos;écran d&apos;accueil&nbsp;»&nbsp;
              <SquarePlus className="inline size-4 align-[-2px] text-night-600" aria-hidden />.
            </span>
          </li>
          <li className="flex items-center gap-3">
            <Step n={2} />
            <span>Ouvrez la nouvelle icône Layeli Admin et touchez Activer.</span>
          </li>
        </ol>
      )}

      {(state === "off" || turning) && <TurnOn turning={turning} onClick={turnOn} className="mt-4 min-h-12 w-full sm:hidden" />}
      {later && <div className="mt-1 -mb-2 sm:hidden">{later}</div>}

      {state === "on" && (
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={test} disabled={busy} className="a-btn-ghost flex-1 sm:flex-none">
            {busy && <Loader2 className="size-4 animate-spin" />} Envoyer un essai
          </button>
          <button type="button" onClick={turnOff} disabled={busy} className="a-btn flex-1 text-muted hover:text-ink sm:flex-none">
            Désactiver
          </button>
        </div>
      )}

      {note && (
        <p className={cn("mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold", note.ok ? "bg-emerald-50 text-emerald-800" : "bg-coral-50 text-coral-700")}>
          <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", !note.ok && "hidden")} />
          {note.text}
        </p>
      )}
    </section>
  );
}

function TurnOn({ turning, onClick, className }: { turning: boolean; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={turning} className={cn("a-btn-primary", className)}>
      {turning ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />}
      Activer les alertes
    </button>
  );
}

function Step({ n }: { n: number }) {
  return <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-night-700 text-xs font-extrabold text-white">{n}</span>;
}
