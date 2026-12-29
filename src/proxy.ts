import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";
import { OLD_HOST, SITE_URL } from "@/lib/site";
import { PROBE } from "@/lib/guard-paths";
import { botName } from "@/lib/sources";

/** Même nom que LANG_COOKIE (src/i18n/server.ts), recopié ici pour ne pas charger le serveur */
const LANG_COOKIE = "ld_lang";

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  // un robot cherche une faille : compté dans Admin → Sécurité, et il ne trouve rien
  if (PROBE.test(pathname)) {
    const headers = new Headers(request.headers);
    headers.set("x-garde", encodeURI(pathname).slice(0, 160));
    return NextResponse.rewrite(new URL("/api/garde", request.nextUrl), { request: { headers } });
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) return adminGuard(request);
  if (/^\/(api|media)\//.test(pathname)) return NextResponse.next();
  // une seule adresse pour Google et pour les liens partagés (l'admin et les envois restent où ils sont)
  if (request.headers.get("host") === OLD_HOST && !SITE_URL.endsWith(OLD_HOST)) return NextResponse.redirect(`${SITE_URL}${pathname}${request.nextUrl.search}`, 308);
  if (/^\/(og|go)\//.test(pathname)) return NextResponse.next();
  // Google, Bing, ChatGPT… lisent une page : on le compte (Admin → Visiteurs), sans les faire attendre
  const ua = request.headers.get("user-agent") ?? "";
  if (botName(ua) && request.method === "GET") {
    event.waitUntil(fetch(new URL(`/api/passage?p=${encodeURIComponent(pathname)}`, request.nextUrl.origin), { method: "POST", headers: { "user-agent": ua }, signal: AbortSignal.timeout(4000) }).catch(() => {}));
  }
  if (/\.(txt|xml)$/.test(pathname)) return NextResponse.next();
  return readyPage(request);
}

/**
 * L'aiguillage. Chaque page du site est prête d'avance, une fois en français (/fr/…) et une fois en arabe (/ar/…).
 * L'adresse visible ne change pas (/histoires) : on sert seulement la bonne version, tout de suite.
 * La langue : ?lang= dans l'adresse (Google, liens partagés), sinon le choix enregistré, sinon celle du téléphone, sinon le français.
 */
function readyPage(request: NextRequest) {
  const url = request.nextUrl.clone();
  // l'adresse interne n'est pas publique : /ar/histoires → /histoires?lang=ar
  const inner = /^\/(fr|ar)(\/.*)?$/.exec(url.pathname);
  if (inner) {
    url.pathname = inner[2] ?? "/";
    if (inner[1] === "ar") url.searchParams.set("lang", "ar");
  }
  const list = /^\/histoires-pour\/(\w+)$/.exec(url.pathname);
  if (list) {
    url.pathname = "/histoires";
    url.searchParams.set("pour", list[1]);
  }
  if (inner || list) return NextResponse.redirect(url, 308);

  const asked = url.searchParams.get("lang");
  const kept = request.cookies.get(LANG_COOKIE)?.value;
  const is = (l?: string | null) => (l === "ar" || l === "fr" ? l : null);
  const lang = is(asked) ?? is(kept) ?? (/^\s*ar\b/i.test(request.headers.get("accept-language") ?? "") ? "ar" : "fr");
  // la liste filtrée a son propre titre, prête d'avance elle aussi
  const pour = url.pathname === "/histoires" ? url.searchParams.get("pour") : null;
  url.pathname = `/${lang}${pour && /^(garcons|filles|couples)$/.test(pour) ? `/histoires-pour/${pour}` : url.pathname === "/" ? "" : url.pathname}`;

  const res = NextResponse.rewrite(url);
  if (is(asked) && asked !== kept) res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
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
  matcher: ["/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)", "/llms.txt", "/llms-full.txt", "/sitemap.xml", "/catalogue.xml", "/(.*\\.(?:php|php5|php7|asp|aspx|jsp|cgi|sql|bak|env|ini|yml|pem))", "/(\\.(?:env|git|aws|ssh|svn|vscode|docker).*)"],
};
