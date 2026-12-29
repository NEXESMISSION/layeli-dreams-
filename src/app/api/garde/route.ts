import type { NextRequest } from "next/server";
import { note } from "@/lib/guard";

/** Un robot cherche une faille (src/proxy.ts l'envoie ici) : on le compte, et il ne trouve rien */
async function nothing(req: NextRequest) {
  await note("probe", { detail: req.headers.get("x-garde") ?? req.nextUrl.pathname });
  return new Response("Not found", { status: 404, headers: { "content-type": "text/plain", "cache-control": "no-store" } });
}
export { nothing as GET, nothing as POST, nothing as PUT, nothing as PATCH, nothing as DELETE, nothing as HEAD, nothing as OPTIONS };
