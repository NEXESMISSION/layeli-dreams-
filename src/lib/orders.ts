import "server-only";
import { randomInt } from "node:crypto";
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

export function personalizationLines(p: Record<string, string>, audience: string): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  if (audience === "couples") {
    if (p.heroName) lines.push({ label: "Prénom 1", value: p.heroName });
    if (p.partnerName) lines.push({ label: "Prénom 2", value: p.partnerName });
    if (p.specialDate) lines.push({ label: "Date spéciale", value: p.specialDate });
  } else {
    if (p.heroName) lines.push({ label: "Prénom", value: p.heroName });
    if (p.age) lines.push({ label: "Âge", value: /^\d+$/.test(p.age) ? `${p.age} an${p.age === "1" ? "" : "s"}` : p.age });
    if (p.gender) lines.push({ label: "Personnage", value: GENDER_LABELS[p.gender] ?? p.gender });
  }
  if (p.dedication) lines.push({ label: "Dédicace", value: p.dedication });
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
