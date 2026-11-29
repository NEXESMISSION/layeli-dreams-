import type { ColoringBook } from "./types";

/**
 * « Le voyage vers la Lune » en vrai livre de coloriage :
 * chaque page = un grand dessin à colorier + une phrase courte.
 * {name} = prénom de l'enfant, [garçon|fille] = accord selon le genre.
 * `scene` = la consigne donnée à ChatGPT pour le dessin (style et personnages dans BRAND.md).
 */
export const VOYAGE_VERS_LA_LUNE: ColoringBook = {
  slug: "voyage-vers-la-lune",
  title: { fr: "Le voyage vers la Lune", ar: "رحلة إلى القمر" },
  dedication: {
    fr: "Pour {name}, [notre petit astronaute|notre petite astronaute]. Rêve grand, vole loin, et reviens toujours nous raconter.",
    ar: "إلى {name}، [بطلنا الصغير|بطلتنا الصغيرة]. [احلمْ|احلمي] كثيرًا، [وطِرْ|وطيري] بعيدًا، [وعُدْ|وعودي] دائمًا لتحكي لنا.",
  },
  portrait: { fr: "Dessine ton visage d'astronaute !", ar: "[ارسمْ|ارسمي] وجهك داخل الخوذة!" },
  certificate: {
    banner: { fr: "Diplôme d'astronaute", ar: "شهادة [رائد|رائدة] فضاء" },
    bravo: { fr: "Bravo {name} !", ar: "برافو يا {name}!" },
    text: {
      fr: "Tu es [allé|allée] jusqu'à la Lune, tu t'es fait un ami et tu as colorié tout ton livre.",
      ar: "[وصلتَ|وصلتِ] إلى القمر، [وصادقتَ|وصادقتِ] صديقًا جديدًا، [ولوّنتَ|ولوّنتِ] كتابك كلّه.",
    },
    signed: { fr: "Signé : la Lune et Zouzou", ar: "الإمضاء: القمر وزوزو" },
  },
  pages: [
    {
      fr: "Ce soir-là, {name} n'avait pas sommeil. La Lune souriait à la fenêtre.",
      ar: "في تلك الليلة، لم [يكن|تكن] {name} [يشعر|تشعر] بالنعاس. كان القمر يبتسم من النافذة.",
      scene: "A cozy bedroom at night. The child in pajamas kneels on the bed and looks out of a large round window, where the friendly crescent Moon smiles among a few stars. A teddy bear on the bed and a toy rocket on a shelf.",
    },
    {
      fr: "« Viens me voir ! » chuchota la Lune.",
      ar: "همس القمر: «[تعالَ|تعالي] لزيارتي!»",
      scene: "Close-up of the big friendly crescent Moon whispering with a gentle smile, little stars around it. The child in pajamas waves from the round window at the bottom corner.",
    },
    {
      fr: "{name} enfila son casque d'astronaute.",
      ar: "[لبس|لبست] {name} خوذة رائد الفضاء.",
      scene: "The child stands proudly in the puffy space suit with the star badge, lifting the round helmet with both hands to put it on. A few stars and a small planet float in the background.",
    },
    {
      fr: "Dans le jardin, la petite fusée était prête.",
      ar: "في الحديقة، كان الصاروخ الصغير جاهزًا.",
      scene: "A small rounded rocket with round windows and three fins stands in a garden at night, next to an olive tree and big flowers. The child in the space suit climbs the little ladder.",
    },
    {
      fr: "3… 2… 1… Décollage !",
      ar: "3… 2… 1… انطلاق!",
      scene: "The little rocket lifts off with big puffy smoke clouds below it. Under it, the rooftops of a small Tunisian town with white houses and a dome. A few stars above.",
    },
    {
      fr: "La fusée fila au-dessus des nuages.",
      ar: "طار الصاروخ فوق الغيوم.",
      scene: "The rocket flies between big fluffy clouds. The child smiles through the round window. A small bird waves from a cloud.",
    },
    {
      fr: "Une étoile fit un clin d'œil : « Bienvenue, {name} ! »",
      ar: "غمزت نجمة: «أهلًا يا {name}!»",
      scene: "In space, a big cute five-pointed star with a face winks at the rocket. A ringed planet and small round planets in the background.",
    },
    {
      fr: "Une comète rieuse passa en laissant des paillettes.",
      ar: "مرّ مذنّب ضاحك وترك وراءه بريقًا.",
      scene: "A laughing comet with a face and a long swirly tail full of little sparkles loops around the rocket. The child laughs in the window.",
    },
    {
      fr: "Voici la Lune ! {name} posa le pied sur le sable gris.",
      ar: "ها هو القمر! [وضع|وضعت] {name} [قدمه|قدمها] على الرمل الرمادي.",
      scene: "The rocket has landed on the Moon surface with round craters. The child steps down the ladder onto the ground. The round Earth is in the sky.",
    },
    {
      fr: "Un petit extraterrestre apparut : « Je m'appelle Zouzou ! »",
      ar: "ظهر كائن فضائي صغير: «اسمي زوزو!»",
      scene: "Zouzou pops out of a crater and waves happily at the surprised child. Craters and a few rocks around.",
    },
    {
      fr: "« Tu veux jouer avec moi ? » demanda Zouzou.",
      ar: "سأل زوزو: «هل [تريد|تريدين] أن [تلعب|تلعبي] معي؟»",
      scene: "Zouzou holds out a star-shaped ball to the child. Both smile. Craters and the Earth in the background.",
    },
    {
      fr: "Ils sautèrent de cratère en cratère, légers comme des plumes.",
      ar: "قفزا من حفرة إلى حفرة، خفيفين كالريش.",
      scene: "The child and Zouzou jump very high between craters, arms up, with small motion lines and big smiles.",
    },
    {
      fr: "Ils dessinèrent des étoiles dans la poussière de lune.",
      ar: "رسما نجومًا على غبار القمر.",
      scene: "The child and Zouzou kneel and draw big stars and a heart in the moon dust with small sticks.",
    },
    {
      fr: "Zouzou offrit à {name} une petite pierre de lune qui brillait.",
      ar: "أهدى زوزو {name} حجرًا قمريًا صغيرًا يلمع.",
      scene: "Zouzou gives the child a small round moon stone that shines (drawn with simple sparkle lines). The child holds it with both hands, amazed.",
    },
    {
      fr: "Il était temps de rentrer. « Reviens vite ! » dit Zouzou.",
      ar: "حان وقت العودة. قال زوزو: «[عُد|عودي] قريبًا!»",
      scene: "The child waves from the rocket window while the rocket takes off from the Moon. Zouzou waves goodbye from the ground. The Earth in the distance.",
    },
    {
      fr: "Dans son lit, {name} s'endormit en souriant. La Lune veillait.",
      ar: "في [سريره|سريرها]، [نام|نامت] {name} [مبتسمًا|مبتسمة]. وكان القمر يسهر.",
      scene: "The child sleeps peacefully in bed, hugging the small moon stone and the teddy bear. Through the round window, the crescent Moon watches with a gentle smile.",
    },
  ],
};
