/** Texte en français et en arabe ({name} = prénom, [garçon|fille] = accord) */
export type Bi = { fr: string; ar: string };

/** Un vrai livre de coloriage : une phrase courte + un dessin à colorier par page */
export type ColoringPage = Bi & {
  /** consigne du dessin donnée à ChatGPT */
  scene: string;
};

export type ColoringBook = {
  slug: string;
  title: Bi;
  pages: ColoringPage[];
  /** petit mot par défaut (si la cliente n'en écrit pas) */
  dedication: Bi;
  /** titre de la page « dessine-toi » */
  portrait: Bi;
  /** dernière page : diplôme à colorier */
  certificate: { banner: Bi; bravo: Bi; text: Bi; signed: Bi };
  /** où écrire sur le dessin du diplôme, en % du dessin (chaque cadre est différent) */
  certLayout?: CertLayout;
  /** enfant dessiné dans le modèle (prénom et accord par défaut du lecteur) */
  model?: "boy" | "girl";
};

export type CertLayout = { banner: number; text: number; left: number; right: number; bannerInset?: number };
/** Réglage du diplôme de la Lune, utilisé par défaut */
export const DEFAULT_CERT_LAYOUT: CertLayout = { banner: 6.8, text: 31, left: 18, right: 18, bannerInset: 30 };

/** Fichiers images d'un livre (public/books/<slug>/<fichier>.webp) */
export const pageFile = (i: number) => `p${String(i + 1).padStart(2, "0")}`;
export const bookImage = (slug: string, file: string) => `/books/${slug}/${file}.webp`;
