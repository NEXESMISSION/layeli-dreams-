import type { ColoringBook } from "./types";

/** « Le petit explorateur de la jungle » en livre de coloriage (modèle : un garçon, refait avec le visage de chaque enfant) */
export const EXPLORATEUR_DE_LA_JUNGLE: ColoringBook = {
  slug: "explorateur-de-la-jungle",
  title: { fr: "Le petit explorateur de la jungle", ar: "المستكشف الصغير في الغابة" },
  dedication: {
    fr: "Pour {name}, [notre petit explorateur|notre petite exploratrice]. Garde toujours ton courage et ton grand cœur.",
    ar: "إلى {name}، [مستكشفنا الصغير|مستكشفتنا الصغيرة]. [احتفظْ|احتفظي] دائمًا بشجاعتك وقلبك الكبير.",
  },
  portrait: { fr: "Dessine-toi en [explorateur|exploratrice] !", ar: "[ارسمْ|ارسمي] نفسك [مستكشفًا|مستكشفةً]!" },
  certificate: {
    banner: { fr: "Diplôme d'[explorateur|exploratrice]", ar: "شهادة [مستكشف|مستكشفة]" },
    bravo: { fr: "Bravo {name} !", ar: "برافو يا {name}!" },
    text: {
      fr: "Tu as traversé la jungle, aidé Simsim à devenir courageux et trouvé le vrai trésor.",
      ar: "[عبرتَ|عبرتِ] الأدغال، [وساعدتَ|وساعدتِ] سمسم ليصبح شجاعًا، [ووجدتَ|ووجدتِ] الكنز الحقيقي.",
    },
    signed: { fr: "Signé : Simsim et ses amis de la jungle", ar: "الإمضاء: سمسم وأصدقاء الأدغال" },
  },
  certLayout: { banner: 13, text: 31, left: 31, right: 12, bannerInset: 27 },
  pages: [
    {
      fr: "Un matin, {name} trouva une vieille carte dans son coffre à jouets.",
      ar: "في صباح ما، [وجد|وجدت] {name} خريطة قديمة في صندوق [ألعابه|ألعابها].",
      scene: "In a bedroom, the child kneels next to an open toy chest and unfolds an old treasure map. Toys around: a ball, a teddy bear, a toy car.",
    },
    {
      fr: "Au milieu de la jungle, une croix rouge brillait.",
      ar: "وفي وسط الأدغال، كانت علامة حمراء تلمع.",
      scene: "Close-up of the treasure map held by the child's hands: jungle trees, a river, a mountain, a dotted path and a big cross mark with sparkle lines.",
    },
    {
      fr: "Chapeau sur la tête et sac sur le dos, {name} partit à l'aventure !",
      ar: "[انطلق|انطلقت] {name} في مغامرة، القبعة على الرأس والحقيبة على الظهر!",
      scene: "The child in explorer clothes (safari hat, backpack, shorts, boots) walks into the jungle between big leaves, holding the map.",
    },
    {
      fr: "Les feuilles étaient plus grandes que des parapluies !",
      ar: "كانت الأوراق أكبر من المظلات!",
      scene: "The child stands under giant jungle leaves and holds one like an umbrella, smiling. Small butterflies fly around.",
    },
    {
      fr: "« Qui va là ? » demanda une petite voix derrière une fleur.",
      ar: "سأل صوت صغير من وراء زهرة: «من هناك؟»",
      scene: "A giant flower. A shy lion cub peeks out from behind it. The child looks at it curiously.",
    },
    {
      fr: "C'était Simsim, un lionceau tout timide.",
      ar: "كان سمسم، شبلًا خجولًا جدًا.",
      scene: "Simsim, a round fluffy lion cub with a small mane tuft, sits shyly with his paws together and blushing cheeks.",
    },
    {
      fr: "« J'ai peur de tout… » « Viens avec moi, à deux on est plus courageux ! »",
      ar: "«أخاف من كلّ شيء…» «تعال معي، معًا نصبح أشجع!»",
      scene: "The child holds out a hand to Simsim. Simsim puts his paw in it. Both smile.",
    },
    {
      fr: "Un perroquet bavard leur montra le chemin : « Par ici ! Par ici ! »",
      ar: "دلّهما ببغاء ثرثار على الطريق: «من هنا! من هنا!»",
      scene: "A chatty parrot on a branch points the way with its wing. The child and Simsim follow it on the jungle path.",
    },
    {
      fr: "Une rivière leur barra la route…",
      ar: "اعترض نهرٌ طريقهما…",
      scene: "A river with rocks and jumping fish. The child and Simsim stand on the bank and look worried.",
    },
    {
      fr: "Les petits singes lancèrent une liane. Hop, quel saut !",
      ar: "رمت القرود الصغيرة حبلًا من الأغصان. هوب، يا لها من قفزة!",
      scene: "The child swings over the river on a vine, holding Simsim in one arm. Little monkeys cheer from the trees.",
    },
    {
      fr: "De l'autre côté, Simsim rugit pour la première fois : « Roaar ! »",
      ar: "وعلى الضفة الأخرى، زأر سمسم لأول مرة: «رووار!»",
      scene: "On the other bank, Simsim stands proudly on a rock and roars (open mouth, motion lines). The child claps happily.",
    },
    {
      fr: "Sous un arbre géant, la carte s'arrêtait.",
      ar: "تحت شجرة عملاقة، انتهت الخريطة.",
      scene: "A giant tree with big roots. The child compares the map with the place, Simsim sniffs the ground, the parrot watches from a branch.",
    },
    {
      fr: "Ils creusèrent, creusèrent… et trouvèrent un coffre !",
      ar: "حفرا وحفرا… ووجدا صندوقًا!",
      scene: "The child digs with a small shovel and Simsim digs with his paws. A treasure chest appears in the hole.",
    },
    {
      fr: "Dedans : des graines de toutes les couleurs.",
      ar: "في داخله: بذور بكلّ الألوان.",
      scene: "The open treasure chest is full of seeds of different shapes, with sparkles. The child and Simsim look amazed, monkeys peek over their shoulders.",
    },
    {
      fr: "Ils les plantèrent ensemble. « Le vrai trésor, c'est l'amitié », dit Simsim.",
      ar: "زرعاها معًا. قال سمسم: «الكنز الحقيقي هو الصداقة.»",
      scene: "The child and Simsim plant the seeds together. Small sprouts and big flowers grow. The parrot and the monkeys help.",
    },
    {
      fr: "Ce soir-là, {name} s'endormit le cœur plein de courage.",
      ar: "في تلك الليلة، [نام|نامت] {name} [وقلبه|وقلبها] مليء بالشجاعة.",
      scene: "A bedroom at night. The child sleeps hugging a plush lion cub. The explorer hat hangs on the bedpost and the map is pinned on the wall.",
    },
  ],
};
