import { PrismaClient } from "@prisma/client";
import { PREVIEWED, answer as asPreview, withChange, type Row } from "./db-apercu";

/** Pas joignable, trop lent, coupé en route, plus de place : ça passe presque toujours au deuxième essai */
const CUT = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);
/** Pour une écriture, on ne réessaie que si elle n'est jamais partie : jamais deux fois la même commande */
const NOT_SENT = new Set(["P1001", "P2024"]);
const READS = /^(find|count|aggregate|groupBy)/;
/** La base est pleine (15 connexions en tout) : la demande n'est jamais partie, on attend son tour, même pour une commande */
const FULL = /EMAXCONN|max clients|too many (clients|connections)/i;

/** Pendant la mise en ligne, le site déjà ouvert a besoin de ses connexions : la préparation des pages n'en prend qu'une */
const BUILD = process.env.NEXT_PHASE === "phase-production-build";
/**
 * Sur l'ordinateur et pendant la préparation des pages, jamais quand quelqu'un visite : les histoires et les réglages sont gardés
 * une minute, et servent encore si la connexion est coupée (le site reste rapide et visible avec un mauvais internet).
 */
const LOCAL = BUILD || process.env.NODE_ENV !== "production" || process.env.LD_LOCAL === "1";
/** Sur l'ordinateur, jamais en ligne : les histoires se lisent comme après la prochaine mise en ligne (db-apercu.ts) */
const APERCU = !process.env.VERCEL && (process.env.LD_LOCAL === "1" || process.env.NODE_ENV === "development");
const last = new Map<string, { at: number; answer: unknown }>();

function datasourceUrl() {
  if (!BUILD || !process.env.DATABASE_URL) return undefined;
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set("connection_limit", "1");
  return url.toString();
}

const connect = () => {
  const base = new PrismaClient({ datasourceUrl: datasourceUrl() });
  return base.$extends({
    query: {
      async $allOperations({ model, operation, args, query }) {
        const reads = READS.test(operation);
        const preview = APERCU && model === "Story" && PREVIEWED.has(operation);
        const key = preview ? "Story" : LOCAL && reads && (model === "Story" || model === "Setting") ? `${model}.${operation} ${JSON.stringify(args)}` : null;
        const give = (found: unknown) => (preview ? asPreview(found as Row[], operation, args) : found);
        if (LOCAL && !reads) last.clear();
        const old = key ? last.get(key) : undefined;
        if (old && Date.now() - old.at < 60_000) return give(old.answer);
        for (let tries = 1; ; tries++) {
          try {
            const answer = preview ? withChange(await base.story.findMany({ include: { _count: { select: { items: true } } } })) : await query(args);
            if (key) last.set(key, { at: Date.now(), answer });
            return give(answer);
          } catch (e) {
            const { code, errorCode, message } = e as { code?: string; errorCode?: string; message?: string };
            const full = FULL.test(message ?? "");
            const cut = full || (reads ? CUT : NOT_SENT).has(code ?? errorCode ?? "");
            if (cut && old) return give(old.answer);
            if (!cut || tries >= (full ? 6 : 3)) throw e;
            await new Promise((r) => setTimeout(r, (300 + Math.random() * 200) * tries));
          }
        }
      },
    },
  });
};

const kept = globalThis as unknown as { ldBase?: ReturnType<typeof connect> };

/** Un seul client pour tout le site : le serveur charge ce fichier plusieurs fois, et chaque client ouvrirait ses propres connexions */
export const db = (kept.ldBase ??= connect());
