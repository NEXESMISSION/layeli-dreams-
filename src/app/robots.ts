import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Pages privées. /commande n'y est pas : elle dit elle-même « noindex », et Google doit pouvoir la lire pour le savoir. */
const PRIVATE = ["/admin", "/api/"];

/**
 * Robots d'IA explicitement les bienvenus : c'est ce qui permet à ChatGPT, Claude, Perplexity,
 * Gemini, Copilot… de lire le site et de recommander Layeli Dreams dans leurs réponses.
 */
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "meta-externalagent",
  "DuckAssistBot",
  "MistralAI-User",
  "Google-CloudVertexBot",
  "GoogleOther",
  "Applebot",
  "Amazonbot",
  "meta-webindexer",
  "meta-externalfetcher",
  "facebookexternalhit",
  "YouBot",
  "PetalBot",
  "Bytespider",
  "cohere-ai",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
