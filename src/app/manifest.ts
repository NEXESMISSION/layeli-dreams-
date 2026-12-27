import type { MetadataRoute } from "next";

/** Permet d'ajouter le site sur l'écran d'accueil du téléphone, comme une appli */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Layeli Dreams",
    short_name: "Layeli",
    description: "Livres personnalisés à colorier ou en couleur, avec le vrai visage de votre enfant. قصص مخصصة للتلوين أو بالألوان بوجه طفلكم.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8ee",
    theme_color: "#fff8ee",
    lang: "fr",
    categories: ["shopping", "kids", "books"],
    icons: [
      { src: "/brand/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
