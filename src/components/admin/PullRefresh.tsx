"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, CheckCircle2, Loader2, WifiOff } from "lucide-react";
import { cn } from "@/lib/format";

/** Combien la page descend avant d'actualiser. Le doigt fait environ le double : un petit geste ne suffit pas, exprès. */
const LONG = 110;
/** Où la page attend pendant la mise à jour */
const WAIT = 64;
/** La page suit le doigt, de plus en plus lourde */
const follow = (finger: number) => 190 * (1 - Math.exp(-finger / 260));

type Step = "idle" | "pull" | "ready" | "loading" | "done" | "offline";
const WORDS: Record<Step, string> = {
  idle: "",
  pull: "Tirez encore",
  ready: "Lâchez pour actualiser",
  loading: "Mise à jour…",
  done: "C'est à jour",
  offline: "Pas de connexion",
};

const isApp = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** Ce geste appartient déjà à autre chose : un champ, ou une zone qui défile toute seule et n'est pas tout en haut */
function taken(target: EventTarget | null) {
  for (let el = target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
    if (el.matches?.("input, textarea, select, [contenteditable=true], [role=dialog]") || el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Posée sur l'écran d'accueil, l'admin n'a pas de bouton « recharger » : on tire longuement la page vers le bas, on lâche, elle se met à jour.
 * Dans un navigateur, son propre geste reste en place. Un formulaire en cours de remplissage n'est pas effacé.
 */
export function PullRefresh({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("idle");
  const [pending, start] = useTransition();
  const page = useRef<HTMLDivElement>(null);
  const gap = useRef<HTMLDivElement>(null);
  const now = useRef<Step>("idle");
  const since = useRef(0);

  const go = (s: Step) => {
    if (now.current !== s) setStep((now.current = s));
  };
  /** La page descend, et la place libérée montre où on en est */
  const move = (y: number, smooth: boolean) => {
    if (!page.current || !gap.current) return;
    page.current.style.transition = gap.current.style.transition = smooth ? "transform .28s ease-out, height .28s ease-out" : "none";
    page.current.style.transform = y ? `translateY(${y}px)` : "";
    gap.current.style.height = `${y}px`;
    gap.current.style.setProperty("--pull", String(Math.min(1, y / LONG)));
  };

  useEffect(() => {
    if (!isApp()) return;
    const html = document.documentElement;
    const before = html.style.overscrollBehaviorY;
    html.style.overscrollBehaviorY = "none"; // Android : pas deux gestes en même temps
    let from: { x: number; y: number } | null = null;
    let pulling = false;
    let y = 0;

    const down = (e: TouchEvent) => {
      pulling = false;
      const free = now.current === "idle" && e.touches.length === 1 && window.scrollY <= 0 && !taken(e.target);
      from = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const drag = (e: TouchEvent) => {
      if (!from) return;
      if (e.touches.length > 1) return cancel();
      const dx = e.touches[0].clientX - from.x;
      const dy = e.touches[0].clientY - from.y;
      if (!pulling) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        // vers le haut ou sur le côté : la page défile comme d'habitude
        if (dy <= 0 || Math.abs(dx) > dy || !e.cancelable) return void (from = null);
        pulling = true;
      }
      if (e.cancelable) e.preventDefault();
      y = follow(Math.max(0, dy - 8));
      move(y, false);
      const next = y >= LONG ? "ready" : "pull";
      if (next === "ready" && now.current === "pull") navigator.vibrate?.(12);
      go(next);
    };
    const cancel = () => {
      from = null;
      if (!pulling) return;
      pulling = false;
      move(0, true);
      go("idle");
    };
    const up = () => {
      if (!pulling || y < LONG) return cancel();
      from = null;
      pulling = false;
      move(WAIT, true);
      if (!navigator.onLine) return go("offline");
      since.current = Date.now();
      go("loading");
      start(() => router.refresh());
    };

    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchmove", drag, { passive: false });
    window.addEventListener("touchend", up);
    window.addEventListener("touchcancel", cancel);
    return () => {
      html.style.overscrollBehaviorY = before;
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", drag);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchcancel", cancel);
    };
  }, [router]);

  // les nouvelles données sont là : on le dit, puis la page remonte
  useEffect(() => {
    if (step === "loading") {
      // trop long : on libère la page, elle se mettra à jour quand la réponse arrivera
      const t = setTimeout(() => go(pending ? "offline" : "done"), pending ? 15_000 : Math.max(0, 600 - (Date.now() - since.current)));
      return () => clearTimeout(t);
    }
    if (step === "done" || step === "offline") {
      const t = setTimeout(() => {
        move(0, true);
        go("idle");
      }, step === "done" ? 700 : 1800);
      return () => clearTimeout(t);
    }
  }, [step, pending]);

  const Icon = { idle: ArrowDown, pull: ArrowDown, ready: ArrowDown, loading: Loader2, done: CheckCircle2, offline: WifiOff }[step];
  return (
    <>
      <div ref={gap} role="status" className="pointer-events-none fixed inset-x-0 top-14 z-10 flex h-0 items-center justify-center overflow-hidden lg:top-0 lg:left-64">
        <p className={cn("flex items-center gap-2 text-[15px] font-extrabold text-night-700", step === "offline" && "text-coral-700")} style={step === "pull" ? { opacity: "calc(.35 + .65 * var(--pull, 0))" } : undefined}>
          <Icon className={cn("size-5 transition-transform duration-200", step === "ready" && "rotate-180", step === "loading" && "animate-spin")} aria-hidden />
          {WORDS[step]}
        </p>
      </div>
      <div ref={page} className={className}>
        {children}
      </div>
    </>
  );
}
