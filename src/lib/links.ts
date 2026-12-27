/**
 * Les liens courts à partager (Admin → Liens) : www.layalistories.com/go/insta. Chacun dit d'où vient la personne.
 * Un mot inconnu marche aussi (/go/sarra) : pratique pour une influenceuse, une boutique, un flyer.
 */
export type ShareLink = { mot: string; nom: string; ou: string; source: string; medium: string; campaign: string };
export const LINKS: ShareLink[] = [
  { mot: "insta", nom: "Instagram, bio", ou: "Dans votre profil, champ « Site web »", source: "instagram", medium: "social", campaign: "bio" },
  { mot: "story", nom: "Instagram, story", ou: "L'autocollant « Lien » d'une story", source: "instagram", medium: "social", campaign: "story" },
  { mot: "fb", nom: "Page Facebook", ou: "Bouton de la page et section À propos", source: "facebook", medium: "social", campaign: "page" },
  { mot: "post", nom: "Post Facebook", ou: "Dans le texte ou le premier commentaire", source: "facebook", medium: "social", campaign: "post" },
  { mot: "groupe", nom: "Groupe Facebook", ou: "Groupes de mamans, d'écoles, de quartier", source: "facebook", medium: "social", campaign: "groupe" },
  { mot: "tiktok", nom: "TikTok, bio", ou: "Dans votre profil TikTok", source: "tiktok", medium: "social", campaign: "bio" },
  { mot: "wa", nom: "WhatsApp", ou: "Statut, profil WhatsApp Business, réponses", source: "whatsapp", medium: "social", campaign: "message" },
  { mot: "maps", nom: "Fiche Google", ou: "Le bouton « Site Web » de Google Maps", source: "google", medium: "organic", campaign: "fiche" },
  { mot: "yt", nom: "YouTube", ou: "Description des vidéos et Shorts", source: "youtube", medium: "social", campaign: "video" },
  { mot: "pin", nom: "Pinterest", ou: "Sur chaque épingle", source: "pinterest", medium: "social", campaign: "epingle" },
  { mot: "carte", nom: "Carte dans le colis", ou: "Un petit QR glissé dans chaque commande", source: "colis", medium: "print", campaign: "carte" },
];

/** À coller dans « Paramètres d'URL » d'une pub Facebook : Meta remplit lui-même le nom de la campagne et de la pub */
export const META_AD_PARAMS = "utm_source={{site_source_name}}&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}}";
export const TIKTOK_AD_PARAMS = "utm_source=tiktok&utm_medium=paid&utm_campaign=__CAMPAIGN_NAME__&utm_content=__CID_NAME__";
