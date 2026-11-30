import type { ColoringBook } from "./types";

/** « Le royaume des rêves » en livre de coloriage (modèle : une fille, refaite avec le visage de chaque enfant) */
export const ROYAUME_DES_REVES: ColoringBook = {
  slug: "royaume-des-reves",
  title: { fr: "Le royaume des rêves", ar: "مملكة الأحلام" },
  dedication: {
    fr: "Pour {name}, [notre petit prince|notre petite princesse] des rêves. Que tes nuits soient douces et tes rêves immenses.",
    ar: "إلى {name}، [أميرنا الصغير|أميرتنا الصغيرة]. لتكن لياليك هادئة وأحلامك كبيرة.",
  },
  portrait: { fr: "Dessine-toi avec ta couronne !", ar: "[ارسمْ|ارسمي] نفسك بتاجك!" },
  certificate: {
    banner: { fr: "[Gardien|Gardienne] des rêves", ar: "[حارس|حارسة] الأحلام" },
    bravo: { fr: "Bravo {name} !", ar: "برافو يا {name}!" },
    text: {
      fr: "Tu as aidé un petit dragon à ne plus avoir peur et tu as ramené le sommeil dans tout le royaume.",
      ar: "[ساعدتَ|ساعدتِ] تنينًا صغيرًا على تجاوز خوفه، [وأعدتَ|وأعدتِ] النوم إلى المملكة كلّها.",
    },
    signed: { fr: "Signé : la fée Lumière et le Roi", ar: "الإمضاء: الجنية نور والملك" },
  },
  certLayout: { banner: 17.5, text: 35, left: 16, right: 16, bannerInset: 31 },
  model: "girl",
  pages: [
    {
      fr: "Chaque nuit, quand {name} ferme les yeux, une porte dorée apparaît.",
      ar: "كلّ ليلة، عندما [يغمض|تغمض] {name} [عينيه|عينيها]، يظهر باب ذهبي.",
      scene: "A cozy bedroom at night. The child in pajamas is in bed, eyes half closed. At the foot of the bed, a small magical arched door decorated with stars appears, with sparkle lines around it.",
    },
    {
      fr: "{name} ouvre la porte… et entre dans le Royaume des Rêves !",
      ar: "[يفتح|تفتح] {name} الباب… [ويدخل|وتدخل] مملكة الأحلام!",
      scene: "The child, in pajamas, opens the arched door. Behind it: a fairy-tale castle standing on fluffy clouds, a rainbow and stars.",
    },
    {
      fr: "Ici, les nuages sont en barbe à papa et les rivières en lait chaud.",
      ar: "هنا، الغيوم من حلوى القطن، والأنهار من الحليب الدافئ.",
      scene: "A dreamy landscape of fluffy cloud hills, lollipop trees and a gentle river with a little boat. The child walks along the river, amazed.",
    },
    {
      fr: "Mais ce soir, personne n'arrive à dormir. Même le roi bâille !",
      ar: "لكن هذه الليلة، لا أحد يستطيع النوم. حتى الملك يتثاءب!",
      scene: "A jolly round king with a big crown sits on his throne and yawns hugely with wide-open tired eyes. Two castle guards yawn too.",
    },
    {
      fr: "« Seul[|e] {name} peut nous aider », dit la fée Lumière.",
      ar: "قالت الجنية نور: «[وحده|وحدها] {name} [يستطيع|تستطيع] مساعدتنا.»",
      scene: "Lumière, a tiny smiling fairy with butterfly wings and a star wand, flies in front of the child and points at them kindly.",
    },
    {
      fr: "Elle pose une petite couronne d'étoiles sur sa tête.",
      ar: "ووضعت تاجًا صغيرًا من النجوم على [رأسه|رأسها].",
      scene: "The fairy places a small crown made of stars on the child's head. The child now wears a short cape over the pajamas. Sparkles around.",
    },
    {
      fr: "[Le prince|La princesse] {name} part à la recherche du problème.",
      ar: "[انطلق الأمير|انطلقت الأميرة] {name} [ليبحث|لتبحث] عن المشكلة.",
      scene: "The child, with the star crown and cape, walks on a path of clouds holding a lantern. The fairy flies alongside. The castle is in the background.",
    },
    {
      fr: "Au fond d'une grotte, quelqu'un pleure doucement…",
      ar: "في عمق كهف، كان أحدهم يبكي بهدوء…",
      scene: "The entrance of a cozy cave with big crystals. The child peeks inside with the lantern. Small sad sound lines and tear drops come from inside.",
    },
    {
      fr: "C'est un bébé dragon ! « J'ai peur du noir… »",
      ar: "إنه تنين صغير! «أخاف من الظلام…»",
      scene: "A small round baby dragon with tiny wings and big teary eyes sits hugging its tail. A few small sparks come out of its nose. The child looks at it kindly.",
    },
    {
      fr: "Alors il souffle des étincelles toute la nuit, et personne ne dort.",
      ar: "لذلك ينفث الشرر طوال الليل، فلا ينام أحد.",
      scene: "The baby dragon sneezes big star-shaped sparks that fly out of the cave over the sleepy kingdom. The child covers their ears, surprised.",
    },
    {
      fr: "{name} lui prend la patte : « Viens, je vais te montrer quelque chose. »",
      ar: "[أمسك|أمسكت] {name} بيد التنين: «تعال، سأريك شيئًا.»",
      scene: "The child holds the baby dragon's paw and leads it out of the cave, smiling. The dragon follows shyly.",
    },
    {
      fr: "« Regarde : le noir est plein d'étoiles qui veillent sur toi. »",
      ar: "«انظر: الظلام مليء بالنجوم التي تسهر عليك.»",
      scene: "The child and the baby dragon sit side by side on a hill and look at a sky full of stars and a crescent moon. The child points up.",
    },
    {
      fr: "Le petit dragon sourit, bâille… et s'endort.",
      ar: "ابتسم التنين الصغير، وتثاءب… ونام.",
      scene: "The baby dragon sleeps curled up on a soft cloud pillow, smiling. The child gently tucks a small blanket over it. Little sleep bubbles.",
    },
    {
      fr: "Aussitôt, tout le royaume plonge dans un doux sommeil.",
      ar: "وفي الحال، غرقت المملكة كلّها في نوم هادئ.",
      scene: "The castle on the clouds at night. Cloud faces sleep peacefully, and through a window the king sleeps on his throne. Calm stars.",
    },
    {
      fr: "« Merci, [prince|princesse] {name} ! » chuchotent les nuages.",
      ar: "همست الغيوم: «شكرًا يا [أمير|أميرة] {name}!»",
      scene: "Smiling clouds with faces gather around the child, who waves goodbye. The fairy gives the child a small golden star.",
    },
    {
      fr: "Au matin, {name} trouve une étoile dorée sur son oreiller.",
      ar: "في الصباح، [وجد|وجدت] {name} نجمة ذهبية على [وسادته|وسادتها].",
      scene: "The same bedroom in the morning, sun rays through the window. The child sits in bed holding a small star found on the pillow, with a surprised smile.",
    },
  ],
};
