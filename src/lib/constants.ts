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
  in_production: "En création",
  ready: "Prête à expédier",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
};

/** Texte montré au client sur la page de suivi */
export const STATUS_CUSTOMER_TEXT: Record<OrderStatus, string> = {
  new: "Commande reçue — nous allons vous appeler pour confirmer.",
  confirmed: "Commande confirmée — nous préparons l'aperçu de la couverture.",
  preview: "L'aperçu de la couverture vous a été envoyé sur WhatsApp. Dès que vous le validez, on imprime.",
  in_production: "Notre équipe crée et imprime votre histoire.",
  ready: "Votre livre est prêt et attend le livreur.",
  shipped: "Votre colis est chez le livreur, en route vers vous.",
  delivered: "Livré. Bonne lecture !",
  cancelled: "Cette commande a été annulée.",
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

export const MAX_PHOTOS_PER_ITEM = 3;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
