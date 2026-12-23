import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // sur l'ordinateur : la version à regarder a son propre dossier, on peut reconstruire à côté sans la couper
  distDir: process.env.LD_DIST || ".next",
  // servi depuis l'ordinateur : sans cette limite, « Retour » après un changement de langue redemandait la page sans fin (jamais sur Vercel, son cache en a besoin)
  ...((process.env.LD_DIST || process.env.LD_LOCAL) && !process.env.VERCEL ? { expireTime: 3600 } : {}),
  // pas de pastille « N » de développement par-dessus les pages, sur l'ordinateur
  devIndicators: false,
  // le dossier du projet est la racine (ignore un package.json qui traîne dans le dossier utilisateur)
  turbopack: { root: path.resolve(__dirname) },
  experimental: {
    // la mise en ligne prépare toutes les pages : deux à la fois suffisent, et la base (15 connexions en tout) garde de la place pour le site ouvert
    cpus: 2,
    staticGenerationMaxConcurrency: 4,
    staticGenerationRetryCount: 3,
    // une page déjà vue ou déjà chargée d'avance reste prête une demi-heure
    staleTimes: { static: 1800 },
    serverActions: {
      // couvertures d'histoires envoyées depuis l'admin
      bodySizeLimit: "8mb",
    },
  },
  // la page 5 des essais est devenue l'accueil
  async redirects() {
    return [
      { source: "/l/:n", destination: "/", permanent: false },
      { source: "/essais", destination: "/", permanent: false },
      // anciennes adresses : le panier est la page de commande, on lit une histoire sur sa propre page
      { source: "/panier", destination: "/commande", permanent: true },
      { source: "/histoires/:slug/lire", destination: "/histoires/:slug?lire=1", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // nos images : le téléphone les garde un jour, puis les rafraîchit sans faire attendre (jamais les photos des clients)
      ...(process.env.NODE_ENV === "production"
        ? [
            {
              source: "/:dir(accueil|books-v2|books|icons|brand|lili|demo|covers|puzzle|photo-guide)/:file(.*\\.(?:avif|webp|jpg|png|svg))",
              headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
            },
            // … et un an quand l'adresse porte leur empreinte (?v=, src/lib/images.ts) : une image qui change change d'adresse
            {
              source: "/:dir(accueil|books-v2|icons|brand|lili|demo|covers|puzzle|photo-guide)/:file(.*\\.(?:avif|webp|jpg))",
              has: [{ type: "query" as const, key: "v" }],
              headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
            },
            // l'icône de l'onglet et de l'écran d'accueil : sans cette règle, le téléphone la recharge à chaque page
            { source: "/:file(icon|apple-icon).png", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
          ]
        : []),
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
