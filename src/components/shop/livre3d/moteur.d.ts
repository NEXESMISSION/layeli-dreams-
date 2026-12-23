/** Une page : en couleur ou non, et son image (le navigateur ne la demande que quand on approche d'elle) */
export type Page3D = { c: 0 | 1; lire: () => Promise<Blob> };
export type Etat3D = {
  /** les pages qu'on voit : une au téléphone, deux sur grand écran */
  pages: number[];
  debut: boolean;
  fin: boolean;
  /** où on en est, de 0 à 1 */
  part: number;
  tournees: number;
  combien: number;
  zoom: number;
};

export class Livre3D {
  constructor(toile: HTMLCanvasElement, options?: { changement?: (e: Etat3D) => void; son?: boolean; retour?: boolean; avance?: number; exigeant?: boolean });
  /** la place laissée libre par les boutons, en points */
  marges?: { haut: number; bas: number; cote: number };
  readonly tournees: number;
  readonly combien: number;
  /** téléphone debout : une seule page à l'écran */
  readonly un: boolean;
  /** la promesse : ce qu'on va voir est prêt */
  montrer(livre: { lang: string; pages: Page3D[] }): Promise<void>;
  suivante(): boolean;
  precedente(): boolean;
  aller(n: number): boolean;
  inviter(): void;
  recentrer(): void;
  /** la couverture est déjà à l'écran, à plat, dans ce cadre : le livre prend exactement sa place, puis se penche */
  poserSur(cadre: DOMRect, attendre?: number): void;
  reveiller(): void;
  detruire(): void;
}
