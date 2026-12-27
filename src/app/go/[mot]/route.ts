import { NextResponse, type NextRequest } from "next/server";
import { LINKS } from "@/lib/links";
import { SITE_URL } from "@/lib/site";

/** /go/insta → l'accueil, marqué « instagram ». /go/insta?p=/puzzle → le puzzle. Un mot inconnu devient la source. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ mot: string }> }) {
  const word = (await params).mot.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  const known = LINKS.find((l) => l.mot === word);
  const asked = req.nextUrl.searchParams.get("p") ?? "/";
  // seulement une page de chez nous, jamais un autre site
  const page = /^\/(?![/\\])[\w/?=&-]*$/.test(asked) && !asked.startsWith("/go") ? asked : "/";
  const base = process.env.LD_LOCAL ? req.nextUrl.origin : SITE_URL;
  const to = new URL(page, base);
  if (known) {
    to.searchParams.set("utm_source", known.source);
    to.searchParams.set("utm_medium", known.medium);
    to.searchParams.set("utm_campaign", known.campaign);
  } else if (word) {
    to.searchParams.set("utm_source", word);
    to.searchParams.set("utm_medium", "lien");
  }
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang === "ar" || lang === "fr") to.searchParams.set("lang", lang);
  return NextResponse.redirect(to, { status: 307, headers: { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" } });
}
