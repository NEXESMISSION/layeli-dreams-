import "server-only";
import { randomInt } from "node:crypto";
import type { Inside, StickerPack } from "./constants";
import { db } from "./db";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function generateOrderCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = "LD-";
    for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)];
    const exists = await db.order.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new Error("Impossible de générer un code de commande");
}

export function parsePersonalization(json: string): Record<string, string> {
  try {
    const v = JSON.parse(json);
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export const GENDER_LABELS: Record<string, string> = { boy: "Garçon", girl: "Fille" };

/** L'intérieur choisi, pour l'équipe */
export const INSIDE_LABELS: Record<Inside, string> = { coloring: "à colorier", story: "histoire en couleur" };

/** Le pack choisi, pour l'équipe */
export const PACK_LABELS: Record<StickerPack, string> = { love: "Amoureux", friends: "Amis", moments: "Moments" };
export const STICKER_WORDS = "Mots à écrire sur les stickers";

/** La langue du livre, pour l'équipe */
export const LANG_LABELS: Record<string, string> = { fr: "en français", ar: "en arabe" };

/** « Youssef, 5 ans » */
export const childLabel = (p: { heroName?: string; age?: string }) => [p.heroName, p.age && `${p.age} an${p.age === "1" ? "" : "s"}`].filter(Boolean).join(", ");

export const PARENTS_WORDS = "Mot des parents (dernière page)";

export function personalizationLines(p: Record<string, string>, audience: string): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  if (audience === "puzzle") {
    lines.push({ label: "Format", value: p.format === "portrait" ? "debout, 20 × 29 cm" : p.format === "landscape" ? "couché, 29 × 20 cm" : "à décider : la cliente n'a pas pu voir sa photo" });
    lines.push({ label: "Prénom sur la boîte", value: p.heroName || "aucun" });
    return lines;
  }
  if (audience === "stickers") {
    lines.push({ label: "Pack", value: PACK_LABELS[p.pack as StickerPack] ?? "à demander" });
    // écrits par le client, ils ont leur propre cadre dans la fiche
    if (!p.dedication) lines.push({ label: STICKER_WORDS, value: "aucun, seulement les photos" });
    return lines;
  }
  // les commandes d'avant ce choix étaient toutes à colorier ; une histoire sur mesure se décide au téléphone
  if (!p.idea) lines.push({ label: "Intérieur", value: INSIDE_LABELS[p.inside as Inside] ?? INSIDE_LABELS.coloring });
  if (!p.idea) lines.push({ label: "Langue du livre", value: LANG_LABELS[p.lang] ?? "à demander" });
  if (audience === "couples") {
    if (p.heroName) lines.push({ label: "Prénom 1", value: p.heroName });
    if (p.partnerName) lines.push({ label: "Prénom 2", value: p.partnerName });
    if (p.specialDate) lines.push({ label: "Date spéciale", value: p.specialDate });
    if (p.dedication) lines.push({ label: "Dédicace", value: `« ${p.dedication} »` });
  } else {
    if (p.heroName) lines.push({ label: "Prénom", value: p.heroName });
    if (p.age) lines.push({ label: "Âge", value: /^\d+$/.test(p.age) ? `${p.age} an${p.age === "1" ? "" : "s"}` : p.age });
    if (p.gender) lines.push({ label: "Personnage", value: GENDER_LABELS[p.gender] ?? p.gender });
    // écrit par les parents, il a son propre cadre dans la fiche
    if (!p.dedication) lines.push({ label: PARENTS_WORDS, value: "aucun, on imprime notre texte" });
  }
  if (p.theme) lines.push({ label: "Thème", value: THEME_LABELS[p.theme] ?? p.theme });
  return lines;
}

/** Thèmes proposés pour l'histoire sur mesure (libellés pour l'équipe) */
export const THEME_LABELS: Record<string, string> = {
  adventure: "Aventure",
  space: "Espace",
  animals: "Animaux",
  sea: "Mer",
  sport: "Foot & sport",
  magic: "Magie & princesses",
  birthday: "Anniversaire",
  family: "Famille",
  love: "Notre rencontre",
  travel: "Voyage",
  wedding: "Mariage",
};
