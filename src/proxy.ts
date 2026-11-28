import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

/** Même nom que LANG_COOKIE (src/i18n/server.ts), recopié ici pour ne pas charger le serveur */
const LANG_COOKIE = "ld_lang";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) return adminGuard(request);
  return langFromUrl(request);
}

/**
 * Langue dans l'adresse : /histoires?lang=ar affiche la page en arabe.
 * Google et Bing peuvent ainsi trouver et classer chaque page dans les deux langues.
 * Le choix est aussi retenu (cookie) pour la suite de la visite.
 */
function langFromUrl(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  if (lang !== "ar" && lang !== "fr") return NextResponse.next();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-ld-lang", lang);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

/**
 * 1re barrière : toute page /admin (sauf /admin/login) exige une session signée valide.
 * 2e barrière : chaque page et action admin appelle requireUser() qui vérifie le compte en base.
 */
async function adminGuard(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    if (pathname !== "/admin") url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  return NextResponse.next();
}

export const config = {
  // toutes les pages, sauf les fichiers (images, robots.txt, sitemap.xml…) et les ressources Next
  matcher: ["/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)"],
};
