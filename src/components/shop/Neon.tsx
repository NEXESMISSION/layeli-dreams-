import { BookOpen, Cake, Compass, Crown, HeartHandshake, Rocket, Stethoscope, type LucideIcon } from "lucide-react";

/* Les enseignes que la bibliothèque n'a pas, au même trait : 24 × 24, bouts ronds */
const Ball = () => (
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="m12 7.6 4.2 3-1.6 4.9H9.4l-1.6-4.9zM12 7.6V2.4M16.2 10.6l5-1.7M14.6 15.5l3.1 4.3M9.4 15.5l-3.1 4.3M7.8 10.6l-5-1.7" />
  </>
);
const Shield = () => (
  <>
    <path d="M12 2.2c2.4 1.9 5.2 2.8 8.4 2.9v6.6c0 5-3.2 8.4-8.4 10.2-5.2-1.8-8.4-5.2-8.4-10.2V5.1c3.2-.1 6-1 8.4-2.9z" />
    <path d="m13.2 6.6-4.4 6h3.2l-1 4.8 4.4-6.2h-3.2z" />
  </>
);
/** La porte bleue de Sidi Bou Saïd, avec ses clous */
const Door = () => (
  <>
    <path d="M3.5 22V11.5a8.5 8.5 0 0 1 17 0V22M2 22h20M6.5 22V11.8a5.5 5.5 0 0 1 11 0V22M12 6.3V22" />
    <path d="M9.3 12v.01M9.3 15v.01M9.3 18v.01M14.7 12v.01M14.7 15v.01M14.7 18v.01" strokeWidth="1.9" />
  </>
);
const Mosque = () => (
  <>
    <path d="M2 22h20M4 22v-7.5M15.5 22v-7.5M3 14.5h13.5M4.3 14.5c-.9-3.6 2-5.2 5.45-7.5 3.45 2.3 6.35 3.9 5.45 7.5M7.8 22v-2.5a1.95 1.95 0 0 1 3.9 0V22" />
    <path d="M18.7 22V9.5h2.6V22M18.2 9.5h3.6M18.7 9.5 20 6l1.3 3.5" />
    <path d="M10.7 4.7a1.7 1.7 0 1 1-.9-2.8 1.4 1.4 0 1 0 .9 2.8z" />
  </>
);
const Paw = () => (
  <>
    <path d="M12 11.5c3 0 6.2 4 6.2 7 0 2-1.5 3.1-3.2 3.1-1.2 0-1.9-.6-3-.6s-1.800.6-3 .6c-1.7 0-3.2-1.1-3.2-3.1 0-3 3.2-7 6.2-7z" />
    <ellipse cx="8.7" cy="5.2" rx="1.9" ry="2.8" transform="rotate(-8 8.7 5.2)" />
    <ellipse cx="15.3" cy="5.2" rx="1.9" ry="2.8" transform="rotate(8 15.3 5.2)" />
    <ellipse cx="3.7" cy="10.8" rx="1.7" ry="2.5" transform="rotate(-24 3.7 10.8)" />
    <ellipse cx="20.3" cy="10.8" rx="1.7" ry="2.5" transform="rotate(24 20.3 10.8)" />
  </>
);
const DRAWN: Record<string, () => React.ReactNode> = { sport: Ball, heros: Shield, tunisie: Door, religion: Mosque, animaux: Paw };
const ICONS: Record<string, LucideIcon> = { aventure: Compass, espace: Rocket, metiers: Stethoscope, magie: Crown, valeurs: HeartHandshake, moments: Cake };

/** La couleur du tube de chaque enseigne */
const GLOW: Record<string, string> = { aventure: "#ffab3d", espace: "#58b8ff", heros: "#ff5c6c", sport: "#5df08a", metiers: "#3fe6df", animaux: "#b9ee45", magie: "#ff74ea", tunisie: "#4d8dff", valeurs: "#ff86ae", moments: "#ffd23f", religion: "#3ff0b0" };
export const glow = (id: string | null) => (id && GLOW[id]) || "#a48bff";

/** Le dessin d'une enseigne au néon ; sans catégorie : un livre ouvert, toutes les histoires */
export function Neon({ id }: { id: string | null }) {
  const Drawn = id ? DRAWN[id] : undefined;
  if (Drawn) return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><Drawn /></svg>;
  const Icon = (id && ICONS[id]) || BookOpen;
  return <Icon strokeWidth={1.5} />;
}
