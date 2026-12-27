import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { VISIT_COOKIE, readVisitCookie } from "./visit-id";

/** « Sfax » : Vercel donne la ville en majuscules ou codée (%C3%A9), d'après l'adresse internet, qu'on ne garde pas */
export const readCity = (h: Headers) => {
  try {
    return decodeURIComponent(h.get("x-vercel-ip-city") ?? "").slice(0, 60) || null;
  } catch {
    return null;
  }
};

export function readAgent(ua: string) {
  const device = /iPad|Tablet|(Android(?!.*Mobile))/i.test(ua) ? "tablet" : /Mobi|iPhone|Android/i.test(ua) ? "mobile" : "desktop";
  const os = /iPhone|iPad|iPod/.test(ua) ? "iPhone / iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux|CrOS/.test(ua) ? "Linux" : "Autre";
  const browser = /Instagram/.test(ua) ? "Dans Instagram" : /FBAN|FBAV|FB_IAB/.test(ua) ? "Dans Facebook" : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? "Dans TikTok" : /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Autre";
  return { device, os, browser };
}

/** Le numéro du navigateur, transformé comme Facebook le demande */
export const externalId = (visitor: string) => createHash("sha256").update(visitor).digest("hex");
export const currentVisit = async () => readVisitCookie((await cookies()).get(VISIT_COOKIE)?.value);

/** La commande est passée : la visite qui l'a faite le retient, et la pub d'où elle vient avec */
export async function linkOrder(code: string) {
  try {
    const v = await currentVisit();
    if (v) await db.visit.updateMany({ where: { id: v.visit, visitor: v.visitor }, data: { orderCode: code, step: 4 } });
  } catch {
    /* jamais au prix d'une commande */
  }
}
