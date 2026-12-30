import { after, NextResponse, type NextRequest } from "next/server";
import { announce, receive, rightWord, signed, type Hook } from "@/lib/inbox";

/** Meta vérifie une fois que cette adresse est à nous */
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (q.get("hub.mode") !== "subscribe" || !rightWord(q.get("hub.verify_token"))) return new NextResponse(null, { status: 403 });
  return new NextResponse((q.get("hub.challenge") ?? "").slice(0, 200), { headers: { "content-type": "text/plain" } });
}

/** Un message arrive (src/lib/inbox.ts). Réponse en moins de 5 secondes, sinon Meta le renvoie. */
export async function POST(req: NextRequest) {
  const body = await req.text();
  if (!signed(body, req.headers.get("x-hub-signature-256"))) return new NextResponse(null, { status: 403 });
  let hook: Hook;
  try {
    hook = JSON.parse(body);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  try {
    const rings = await receive(hook);
    if (rings.length) after(() => announce(rings).catch((e) => console.error("[messages]", (e as Error).name)));
    return new NextResponse("EVENT_RECEIVED");
  } catch (e) {
    console.error("[messages]", (e as Error).name); // jamais le texte d'une cliente dans un journal
    return new NextResponse(null, { status: 500 });
  }
}
