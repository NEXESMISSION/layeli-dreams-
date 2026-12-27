"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useShop } from "./ShopProvider";
import { markTrackingReady, track, type TrackEvent } from "@/lib/track";
import { visitorId } from "@/lib/measure";
import { usePath } from "@/lib/use-path";
import { Measure } from "./Measure";

/* Codes officiels de chaque plateforme (IDs vérifiés à l'enregistrement dans l'admin) */
const metaSnippet = (id: string) =>
  `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(id)},{external_id:${JSON.stringify(visitorId())}});fbq('track','PageView');`;

const tiktokSnippet = (id: string) =>
  `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};ttq.load(${JSON.stringify(id)});ttq.page();}(window,document,'ttq');`;

const gaSnippet = (id: string) =>
  `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`;

function inline(code: string) {
  const s = document.createElement("script");
  s.text = code;
  document.head.appendChild(s);
}

/** Pose le pixel Meta, le pixel TikTok et Google Analytics (seulement ceux réglés dans l'admin) */
export function Tracking() {
  const { settings } = useShop();
  const { metaPixelId, tiktokPixelId, gaMeasurementId } = settings;
  const pathname = usePath();
  const search = useSearchParams().toString();
  const firstView = useRef(true);

  useEffect(() => {
    const w = window as Window & { fbq?: unknown; ttq?: unknown; gtag?: unknown };
    if (metaPixelId && !w.fbq) inline(metaSnippet(metaPixelId));
    if (tiktokPixelId && !w.ttq) inline(tiktokSnippet(tiktokPixelId));
    if (gaMeasurementId && !w.gtag) {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`;
      document.head.appendChild(s);
      inline(gaSnippet(gaMeasurementId));
    }
    markTrackingReady();
  }, [metaPixelId, tiktokPixelId, gaMeasurementId]);

  // d'où elle vient (?utm_source=… du lien, ou la marque que Facebook, TikTok et Google ajoutent) : retenu pour l'écrire dans la commande
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const from =
      [q.get("utm_source"), q.get("utm_campaign")].filter(Boolean).join(" / ") ||
      (q.has("fbclid") ? "Facebook ou Instagram" : q.has("ttclid") ? "TikTok" : q.has("gclid") ? "Google" : "");
    if (!from) return;
    try {
      sessionStorage.setItem("ld_from", from);
    } catch {
      /* rien */
    }
  }, []);

  // navigation sans rechargement : nouvelle page vue (GA4 la compte tout seul)
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const w = window as Window & { fbq?: (...a: unknown[]) => void; ttq?: { page: () => void } };
    w.fbq?.("track", "PageView");
    w.ttq?.page();
  }, [pathname, search]);

  return <Measure />;
}

/** Envoie un événement une seule fois à l'affichage (ex. fiche d'une histoire) */
export function TrackOnView({ event }: { event: TrackEvent }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track(event);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
