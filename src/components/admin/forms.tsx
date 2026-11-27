"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";
import { cn } from "@/lib/format";
import { makeT, messagesFor } from "@/i18n/dict";

// certaines erreurs partagées avec le site sont des clés de traduction : on les affiche en français
const tFr = makeT(messagesFor("fr"));
const fr = (msg: string) => (msg.startsWith("err.") ? tFr(msg) : msg);

const StateCtx = createContext<ActionState>({});
const PendingCtx = createContext(false);

/**
 * Formulaire relié à une action serveur qui renvoie { ok, message, errors }.
 * Ne vide pas les champs en cas d'erreur.
 */
export function StatefulForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  showMessage = true,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  showMessage?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <StateCtx.Provider value={state}>
      <PendingCtx.Provider value={pending}>
        <form
          ref={ref}
          className={className}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
            const fd = new FormData(e.currentTarget, submitter);
            startTransition(() => formAction(fd));
          }}
        >
          {children}
          {showMessage && <FormMessage />}
        </form>
      </PendingCtx.Provider>
    </StateCtx.Provider>
  );
}

export function FormMessage() {
  const s = useContext(StateCtx);
  if (!s.message) return null;
  return (
    <p
      role={s.ok ? "status" : "alert"}
      className={cn(
        "mt-3 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold",
        s.ok ? "bg-emerald-50 text-emerald-800" : "bg-coral-50 text-coral-700",
      )}
    >
      {s.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertCircle className="mt-0.5 size-4 shrink-0" />}
      {fr(s.message)}
    </p>
  );
}

export function FieldError({ name }: { name: string }) {
  const s = useContext(StateCtx);
  const msg = s.errors?.[name];
  return msg ? <p className="mt-1 text-xs font-semibold text-coral-600">{fr(msg)}</p> : null;
}

export function useFieldInvalid(name: string) {
  return !!useContext(StateCtx).errors?.[name];
}

/** Bouton d'envoi : fonctionne dans <StatefulForm> et dans un <form action={…}> simple */
export function SubmitButton({
  children,
  className = "a-btn-primary",
  confirm,
  name,
  value,
}: {
  children: React.ReactNode;
  className?: string;
  confirm?: string;
  name?: string;
  value?: string;
}) {
  const ctxPending = useContext(PendingCtx);
  const { pending: formPending } = useFormStatus();
  const pending = ctxPending || formPending;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
