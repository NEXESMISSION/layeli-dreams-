export const GOVERNORATES = [
  "Ariana",
  "Béja",
  "Ben Arous",
  "Bizerte",
  "Gabès",
  "Gafsa",
  "Jendouba",
  "Kairouan",
  "Kasserine",
  "Kébili",
  "Le Kef",
  "Mahdia",
  "La Manouba",
  "Médenine",
  "Monastir",
  "Nabeul",
  "Sfax",
  "Sidi Bouzid",
  "Siliana",
  "Sousse",
  "Tataouine",
  "Tozeur",
  "Tunis",
  "Zaghouan",
] as const;

/** Leurs noms en arabe, pour l'affichage : la commande garde le nom français */
export const GOVERNORATES_AR: Record<(typeof GOVERNORATES)[number], string> = {
  Ariana: "أريانة",
  "Béja": "باجة",
  "Ben Arous": "بن عروس",
  Bizerte: "بنزرت",
  "Gabès": "قابس",
  Gafsa: "قفصة",
  Jendouba: "جندوبة",
  Kairouan: "القيروان",
  Kasserine: "القصرين",
  "Kébili": "قبلي",
  "Le Kef": "الكاف",
  Mahdia: "المهدية",
  "La Manouba": "منوبة",
  "Médenine": "مدنين",
  Monastir: "المنستير",
  Nabeul: "نابل",
  Sfax: "صفاقس",
  "Sidi Bouzid": "سيدي بوزيد",
  Siliana: "سليانة",
  Sousse: "سوسة",
  Tataouine: "تطاوين",
  Tozeur: "توزر",
  Tunis: "تونس",
  Zaghouan: "زغوان",
};

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "preview",
  "in_production",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nouvelle",
  confirmed: "Confirmée",
  preview: "Aperçu envoyé",
  in_production: "En impression",
  ready: "Prête à expédier",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export const STATUS_STYLES: Record<OrderStatus, string> = {
  new: "bg-coral-100 text-coral-700 ring-coral-200",
  confirmed: "bg-sky-100 text-sky-800 ring-sky-200",
  preview: "bg-fuchsia-100 text-fuchsia-800 ring-fuchsia-200",
  in_production: "bg-violet-100 text-violet-800 ring-violet-200",
  ready: "bg-amber-100 text-amber-800 ring-amber-200",
  shipped: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  delivered: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  cancelled: "bg-zinc-100 text-zinc-600 ring-zinc-200",
};

export const AUDIENCES = {
  kids: { label: "Enfants", long: "Histoires pour enfants" },
  couples: { label: "Couples", long: "Histoires pour couples" },
} as const;

export type Audience = keyof typeof AUDIENCES;

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  staff: "Équipe",
};

/** Le puzzle photo n'est pas une histoire de la base : dans le panier, son « storyId » est ce mot */
export const PUZZLE_ID = "puzzle";
/** Son nom dans le panier : « Puzzle » toujours en lettres latines, même en arabe */
export const PUZZLE_TITLES = { fr: "Puzzle photo", ar: "Puzzle بصورتكم" };

/** Le pack de stickers : comme le puzzle, seulement un prix dans les Paramètres, pas une histoire de la base */
/** L'intérieur d'un livre, au même prix : des dessins à colorier, ou juste l'histoire, déjà en couleur */
export const INSIDES = ["coloring", "story"] as const;
export type Inside = (typeof INSIDES)[number];

export const STICKERS_ID = "stickers";
export const STICKERS_TITLES = { fr: "Pack de stickers", ar: "Stickers بصوركم" };
/** Combien de stickers dans un pack (les textes du site le disent aussi : « st. » dans src/i18n/dict.ts) */
export const STICKERS_COUNT = 12;
/** Pour qui : l'image, l'exemple et la commande suivent ce choix */
export const STICKER_PACKS = ["love", "friends", "moments"] as const;
export type StickerPack = (typeof STICKER_PACKS)[number];
/** Les mots à écrire sur les stickers : des prénoms, une date, une phrase à eux */
export const MAX_STICKER_WORDS = 120;

/** Ce qui est vendu sans être un livre : ni prénom obligatoire, ni langue à demander */
export const isBook = (audience: string) => audience !== PUZZLE_ID && audience !== STICKERS_ID;

/** Une photo suffit ; avec une de côté et une en entier, le dessin ressemble encore plus */
export const MAX_PHOTOS_PER_ITEM = 5;
/** Le mot des parents sur la dernière page : au-delà, il ne tient plus dans la page */
export const MAX_WORDS = 220;
/** L'hébergeur refuse tout envoi de plus de 4,5 Mo : on reste juste en dessous */
export const MAX_UPLOAD_BYTES = Math.floor(4.2 * 1024 * 1024);
