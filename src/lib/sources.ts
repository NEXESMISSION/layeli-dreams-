/** D'où vient une visite, en un mot lisible. Partagé entre le site, l'admin et Telegram. */
export type Channel = "pub" | "social" | "recherche" | "ia" | "lien" | "direct";
export const CHANNELS: Record<Channel, string> = { pub: "Publicité", social: "Réseaux", recherche: "Recherche", ia: "IA", lien: "Autres sites", direct: "Direct" };

/** [ce qu'on cherche dans utm_source ou dans l'adresse d'avant, le nom, la famille]. Le premier qui correspond gagne. */
const KNOWN: [RegExp, string, Channel][] = [
  [/chatgpt|openai/, "ChatGPT", "ia"],
  [/perplexity/, "Perplexity", "ia"],
  [/gemini\.google|^gemini|bard\.google/, "Gemini", "ia"],
  [/copilot/, "Copilot", "ia"],
  [/claude\.ai|^claude/, "Claude", "ia"],
  [/deepseek|mistral|grok|you\.com|meta\.ai/, "Autre IA", "ia"],
  [/instagram|^ig$|^insta/, "Instagram", "social"],
  [/facebook|^fb$|fb\.me|fb\.com/, "Facebook", "social"],
  [/messenger|^msg$/, "Messenger", "social"],
  [/audience_network|^an$/, "Facebook", "social"],
  [/tiktok/, "TikTok", "social"],
  [/whatsapp|wa\.me|^wa$/, "WhatsApp", "social"],
  [/youtube|youtu\.be/, "YouTube", "social"],
  [/pinterest|pin\.it/, "Pinterest", "social"],
  [/telegram|t\.me/, "Telegram", "social"],
  [/twitter|^t\.co$|x\.com$/, "X", "social"],
  [/linkedin|lnkd/, "LinkedIn", "social"],
  [/snapchat/, "Snapchat", "social"],
  [/google/, "Google", "recherche"],
  [/bing\.|^bing/, "Bing", "recherche"],
  [/duckduckgo/, "DuckDuckGo", "recherche"],
  [/yahoo/, "Yahoo", "recherche"],
  [/yandex/, "Yandex", "recherche"],
  [/ecosia|qwant|brave/, "Autre moteur", "recherche"],
];

export type Arrival = { source?: string; medium?: string; campaign?: string; content?: string; /** gclid, fbclid, ttclid */ click?: string; referrer?: string };

const PAID = /^(paid|cpc|ppc|ads?|pub|paid[_-]?social|sponsored)$/i;
const clean = (s?: string) => s?.replace(/[^\p{L}\p{N} ._/|-]/gu, "").trim().slice(0, 60) || undefined;

export function readArrival(a: Arrival): { source: string; channel: Channel; campaign?: string; content?: string } {
  const asked = clean(a.source)?.toLowerCase(), host = a.referrer?.toLowerCase().replace(/^www\./, "");
  const paid = PAID.test(a.medium ?? "") || a.click === "gclid";
  const found = [asked, host].flatMap((x) => (x ? (KNOWN.find(([re]) => re.test(x)) ?? []) : [])) as unknown as [RegExp, string, Channel];
  let source = found[1], channel = found[2];
  if (!source && asked) [source, channel] = [clean(a.source)!, "lien"];
  if (!source && a.click) [source, channel] = a.click === "gclid" ? ["Google", "recherche"] : a.click === "ttclid" ? ["TikTok", "social"] : ["Facebook", "social"];
  if (!source && host) [source, channel] = [host.slice(0, 60), "lien"];
  if (!source) [source, channel] = ["Lien direct", "direct"];
  return { source, channel: paid ? "pub" : channel, campaign: clean(a.campaign), content: clean(a.content) };
}

/** Les robots qu'on aime voir passer : ce que chacun apporte */
export const BOTS: [RegExp, string, string][] = [
  [/OAI-SearchBot/i, "ChatGPT (recherche)", "ia"],
  [/ChatGPT-User/i, "ChatGPT (répond à quelqu'un)", "ia"],
  [/GPTBot/i, "ChatGPT (apprend)", "ia"],
  [/Claude-User|Claude-SearchBot/i, "Claude (répond à quelqu'un)", "ia"],
  [/ClaudeBot|anthropic/i, "Claude (apprend)", "ia"],
  [/Perplexity/i, "Perplexity", "ia"],
  [/Google-CloudVertexBot|Google-NotebookLM|Gemini/i, "Gemini", "ia"],
  [/MistralAI/i, "Mistral", "ia"],
  [/meta-external/i, "Meta AI", "ia"],
  [/Amazonbot/i, "Amazon (Alexa)", "ia"],
  [/Bytespider|TikTokSpider/i, "TikTok", "social"],
  [/CCBot/i, "Common Crawl (nourrit les IA)", "ia"],
  [/DuckAssistBot|DuckDuckBot/i, "DuckDuckGo", "recherche"],
  [/Googlebot|Storebot-Google|AdsBot-Google|GoogleOther|Google-InspectionTool/i, "Google", "recherche"],
  [/bingbot|BingPreview|adidxbot/i, "Bing", "recherche"],
  [/Applebot/i, "Apple (Siri)", "recherche"],
  [/YandexBot/i, "Yandex", "recherche"],
  [/facebookexternalhit|Facebot/i, "Facebook (aperçu de lien)", "social"],
  [/WhatsApp\//i, "WhatsApp (aperçu de lien)", "social"],
  [/Pinterestbot/i, "Pinterest", "social"],
  [/Twitterbot/i, "X", "social"],
];
export const botName = (ua: string) => BOTS.find(([re]) => re.test(ua))?.[1] ?? null;
/** Tout ce qui n'est pas une personne : ne compte jamais comme une visite. (« WhatsApp/ » seul : l'aperçu ; dans un navigateur, l'agent commence par Mozilla) */
export const isRobot = (ua: string) => !ua || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|python|curl|wget|axios|node-fetch|monitor|vercel-screenshot/i.test(ua) || (!/^(Mozilla|Opera)/.test(ua));

/**
 * Avant et pendant une pub, Facebook ouvre la page tout seul, par groupes, avec un faux téléphone : impossible à voir dans l'agent.
 * Mais ces visites partent des villes de ses centres de données (et de Boardman, chez Amazon), où il n'y a presque personne d'autre.
 */
export const CHECK_TOWNS = ["Prineville", "Forest City", "Fort Worth", "Springfield", "Gallatin", "Boardman", "Luleå", "Clonee", "Altoona", "Papillion", "Los Lunas", "New Albany", "Eagle Mountain", "DeKalb", "Odense"];
/** Une vraie personne, pour la base. Qui met au panier ou écrit compte toujours, où qu'elle soit. */
export const REAL_VISIT = { OR: [{ city: null }, { city: { notIn: CHECK_TOWNS } }, { country: "TN" }, { step: { gte: 2 } }, { contacted: true }] };

/** Erreurs de l'application autour de la page (Facebook, Instagram, clavier…), pas du site */
export const NOT_OURS = /^Script error|ResizeObserver|extension:|Java object is gone|invoking postMessage|webkit\.messageHandlers|_AutofillCallbackHandler/i;
