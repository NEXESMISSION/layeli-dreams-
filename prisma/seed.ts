/**
 * Remplit la base : histoires de départ + premier compte admin.
 * Lancer avec : npm run setup   (ou npm run db:seed)
 * Sans danger si relancé : les histoires existantes ne sont pas écrasées.
 */
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

try {
  process.loadEnvFile(".env");
} catch {
  /* variables déjà définies dans l'environnement */
}

const db = new PrismaClient();

const STORIES = [
  {
    slug: "voyage-vers-la-lune",
    title: "Le voyage vers la Lune",
    tagline: "Une aventure dans les étoiles où votre enfant pilote sa propre fusée.",
    description:
      "Ce soir, votre enfant enfile son casque d'astronaute et décolle vers la Lune ! En chemin, il rencontre des étoiles bavardes, une comète farceuse et un petit extraterrestre qui deviendra son meilleur ami. Une histoire douce pour rêver grand avant de dormir.\n\nUne histoire à lire et à colorier : votre enfant apparaît sur chaque page avec son vrai visage, dessiné d'après sa photo, et son prénom tout au long du récit.",
    audience: "kids",
    ageRange: "3–8 ans",
    pages: 28,
    price: 59900,
    coverUrl: "/covers/lune.jpg",
    photosRequired: 1,
    featured: true,
    sortOrder: 1,
  },
  {
    slug: "explorateur-de-la-jungle",
    title: "Le petit explorateur de la jungle",
    tagline: "Une expédition pleine d'amis animaux et de courage.",
    description:
      "Sac à dos sur l'épaule, votre enfant part explorer une jungle mystérieuse. Un lion timide, un perroquet qui parle trop et une famille de singes l'aident à retrouver le trésor caché. Une histoire sur l'amitié et la confiance en soi.\n\nUne histoire à lire et à colorier : votre enfant en est le héros, avec son vrai visage et son prénom.",
    audience: "kids",
    ageRange: "3–7 ans",
    pages: 24,
    price: 54900,
    coverUrl: "/covers/jungle.jpg",
    photosRequired: 1,
    featured: true,
    sortOrder: 2,
  },
  {
    slug: "tresor-de-l-ocean",
    title: "Le trésor de l'océan",
    tagline: "Une plongée magique à la rencontre des poissons arc-en-ciel.",
    description:
      "Sous la mer, un petit poisson a perdu sa couleur. Votre enfant plonge avec lui à travers les coraux, les grottes et les forêts d'algues pour la retrouver. Une histoire tendre sur la générosité.\n\nIdéal pour les plus petits : phrases courtes et grands dessins faciles à colorier, avec le visage de votre enfant.",
    audience: "kids",
    ageRange: "2–6 ans",
    pages: 24,
    price: 54900,
    coverUrl: "/covers/ocean.jpg",
    photosRequired: 1,
    featured: false,
    sortOrder: 3,
  },
  {
    slug: "royaume-des-reves",
    title: "Le royaume des rêves",
    tagline: "Votre enfant devient le prince ou la princesse d'un royaume enchanté.",
    description:
      "Chaque nuit, quand votre enfant ferme les yeux, il entre dans un royaume où les nuages sont en barbe à papa et où les dragons ont peur du noir. Il devra aider tout le royaume à retrouver le sommeil.\n\nChoisissez garçon ou fille : les dessins à colorier s'adaptent à votre enfant, avec son vrai visage.",
    audience: "kids",
    ageRange: "3–8 ans",
    pages: 28,
    price: 59900,
    coverUrl: "/covers/royaume.jpg",
    photosRequired: 1,
    featured: true,
    sortOrder: 4,
  },
  {
    slug: "mon-premier-jour-d-ecole",
    title: "Mon premier jour d'école",
    tagline: "Pour rassurer et faire grandir avant la rentrée.",
    description:
      "Le grand jour arrive ! Votre enfant découvre sa classe, sa maîtresse et ses nouveaux copains. Une histoire rassurante qui transforme le stress de la rentrée en joie.\n\nUn cadeau parfait pour la rentrée : une histoire à lire et à colorier, avec le visage de votre enfant.",
    audience: "kids",
    ageRange: "3–6 ans",
    pages: 20,
    price: 49900,
    coverUrl: "/covers/ecole.jpg",
    photosRequired: 1,
    featured: false,
    sortOrder: 5,
  },
  {
    slug: "notre-histoire-d-amour",
    title: "Notre histoire d'amour",
    tagline: "Votre rencontre, vos souvenirs, votre avenir — en un seul livre.",
    description:
      "Le premier regard, le premier rendez-vous, les fous rires et les promesses… Nous transformons votre histoire en un livre à lire et à colorier ensemble, où vous êtes les héros avec vos vrais visages.\n\nUn cadeau unique pour un anniversaire, des fiançailles, un mariage ou la Saint-Valentin.",
    audience: "couples",
    ageRange: null,
    pages: 32,
    price: 79900,
    coverUrl: "/covers/amour.svg",
    photosRequired: 2,
    featured: true,
    sortOrder: 6,
  },
  {
    slug: "le-tour-du-monde-a-deux",
    title: "Le tour du monde à deux",
    tagline: "Un voyage illustré vers toutes les destinations dont vous rêvez.",
    description:
      "Paris, Istanbul, Tokyo, Djerba… Montez dans une montgolfière et faites le tour du monde à deux. Chaque page est une nouvelle destination à lire et à colorier ensemble.\n\nParfait pour un voyage de noces ou un couple qui adore voyager.",
    audience: "couples",
    ageRange: null,
    pages: 32,
    price: 79900,
    coverUrl: "/covers/voyage.svg",
    photosRequired: 2,
    featured: false,
    sortOrder: 7,
  },
  {
    slug: "nos-mille-et-une-nuits",
    title: "Nos mille et une nuits",
    tagline: "Un conte oriental où vous êtes les héros de chaque nuit.",
    description:
      "Lanternes dorées, palais de Médina et tapis volant : vivez votre propre conte des mille et une nuits. Une histoire romantique et magique, inspirée des contes de chez nous.\n\nNotre histoire signature, à lire et à colorier à deux — un cadeau qui laisse sans voix.",
    audience: "couples",
    ageRange: null,
    pages: 36,
    price: 89900,
    coverUrl: "/covers/nuits.svg",
    photosRequired: 2,
    featured: true,
    sortOrder: 8,
  },
  {
    slug: "histoire-sur-mesure",
    title: "Votre histoire sur mesure",
    tagline: "Votre histoire d'amour, votre chéri(e), votre famille… On la construit ensemble sur WhatsApp ou au téléphone.",
    description:
      "Dites-nous pour qui est l'histoire, laissez votre numéro : on continue ensemble sur WhatsApp ou au téléphone. Vous nous racontez vos souvenirs et nous envoyez vos photos, nous écrivons et dessinons un livre unique, avec vos visages.",
    audience: "kids",
    ageRange: null,
    pages: 28,
    price: 79900,
    coverUrl: "/covers/sur-mesure.svg",
    photosRequired: 1,
    featured: false,
    custom: true,
    sortOrder: 0,
  },
  ...NEW_STORIES(),
];

/** 12 histoires ajoutées (métiers, aventures, famille, couples) */
function NEW_STORIES() {
  const kid = (slug: string, title: string, tagline: string, description: string, ageRange: string, price: number, cover: string, sortOrder: number, featured = false) => ({
    slug, title, tagline, description, audience: "kids", ageRange, pages: 24, price, coverUrl: `/covers/${cover}.svg`, photosRequired: 1, featured, sortOrder,
  });
  const couple = (slug: string, title: string, tagline: string, description: string, price: number, cover: string, sortOrder: number, featured = false) => ({
    slug, title, tagline, description, audience: "couples", ageRange: null, pages: 32, price, coverUrl: `/covers/${cover}.svg`, photosRequired: 2, featured, sortOrder,
  });
  const P = "\n\nUne histoire à lire et à colorier : votre enfant est dessiné sur chaque page avec son vrai visage, d'après sa photo, et son prénom tout au long de l'histoire.";
  return [
    kid("le-petit-pompier", "Le petit pompier", "Pin-pon ! Votre enfant sauve le chat de Madame Fatma et éteint le feu du parc.", "Casque rouge, grande échelle et camion qui fait vroum : votre enfant devient le héros de la caserne. Une histoire pleine d'action sur le courage et l'entraide." + P, "3–7 ans", 54900, "pompier", 9, true),
    kid("le-petit-policier", "Le petit policier du quartier", "Une enquête pleine d'indices pour retrouver le vélo de Yasmine.", "Casquette bleue, loupe et sifflet : votre enfant mène l'enquête dans le quartier. Une histoire drôle et tendre sur l'entraide et la justice." + P, "3–7 ans", 54900, "police", 10, true),
    kid("le-petit-docteur", "Le petit docteur des doudous", "Stéthoscope en main, votre enfant soigne tous les doudous de la maison.", "Nounours a mal au ventre, Lapinou a une oreille décousue… Le docteur de la maison est là ! Une histoire douce sur l'écoute et le soin des autres." + P, "2–6 ans", 49900, "docteur", 11),
    kid("le-pilote-des-nuages", "Le pilote des nuages", "Un vol magique au-dessus de la Tunisie : Tunis, Sfax, Djerba et le désert.", "Aux commandes d'un petit avion orange, votre enfant découvre les plus beaux paysages de notre pays, de Sidi Bou Saïd au désert de Tozeur." + P, "3–8 ans", 59900, "pilote", 12),
    kid("mon-ami-le-dinosaure", "Mon ami le dinosaure", "Un œuf mystérieux, un bébé dino tout gentil et une amitié géante.", "Dans le jardin, un gros œuf tacheté éclot… Votre enfant adopte Dino, le dinosaure le plus gentil du monde. Une histoire drôle sur l'amitié et l'entraide." + P, "2–6 ans", 54900, "dinosaure", 13),
    kid("le-tresor-des-pirates", "Le trésor des pirates de Djerba", "Une bouteille à la mer, une île secrète et une énigme à résoudre.", "Chapeau de pirate sur la tête, votre enfant part à la recherche du trésor du capitaine Barbe-Dorée. Une aventure en mer sur le partage." + P, "4–8 ans", 59900, "pirates", 14),
    kid("le-super-heros-du-quartier", "Le super-héros du quartier", "Sa cape, son sourire et son grand cœur : les vrais super-pouvoirs !", "Quand votre enfant met sa cape, il devient le héros du quartier… grâce à sa gentillesse. Une histoire qui donne confiance et envie d'aider." + P, "4–8 ans", 59900, "super-heros", 15, true),
    kid("le-champion-de-foot", "Le champion de foot", "La grande finale de la Coupe des Étoiles se joue avec votre enfant !", "Entraînement, grand match, but de la dernière minute… Votre enfant vit le plus beau jour de sa vie de footballeur. Une histoire sur l'esprit d'équipe." + P, "4–9 ans", 54900, "foot", 16),
    kid("bienvenue-petit-bebe", "Bienvenue, petit bébé !", "Pour préparer votre enfant à devenir grand frère ou grande sœur.", "Un bébé arrive dans la famille ! Une histoire tendre qui rassure votre enfant et lui donne envie d'être le meilleur grand frère ou la meilleure grande sœur." + P, "2–6 ans", 54900, "bebe", 17),
    kid("mamie-papi-et-moi", "Mamie, Papi et moi", "Des vacances pleines de tendresse chez les grands-parents.", "Beignets du matin, cueillette des olives, histoires d'autrefois sous les étoiles… Le cadeau idéal pour les grands-parents et toute la famille." + P, "2–8 ans", 59900, "famille", 18, true),
    couple("notre-mariage", "Le plus beau jour : notre mariage", "Votre mariage raconté comme un conte, à garder pour toujours.", "Les youyous, le jasmin, les promesses et la fête jusqu'au bout de la nuit : nous racontons votre mariage comme un conte à lire et à colorier, avec vos prénoms et vos vrais visages.\n\nUn cadeau unique pour les mariés ou pour un anniversaire de mariage.", 89900, "mariage", 19, true),
    couple("bientot-trois", "Bientôt trois", "L'attente de bébé racontée avec tendresse. Parfait pour annoncer la nouvelle.", "La première échographie, la petite chambre, les premiers mots au bébé… Une histoire tendre à lire et à colorier pour les futurs parents, avec vos visages.\n\nIdéal pour annoncer la grossesse à la famille ou pour garder ce souvenir précieux.", 79900, "bientot-trois", 20),
  ];
}

/** Crée les espaces de stockage Supabase : photos clients PRIVÉES, couvertures publiques. */
async function ensureBuckets() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.log("• Supabase Storage non configuré : fichiers stockés dans ./storage");
    return;
  }
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const buckets = [
    { id: "customer-photos", public: false, fileSizeLimit: 10 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic"] },
    { id: "covers", public: true, fileSizeLimit: 6 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] },
  ];
  for (const b of buckets) {
    const opts = { public: b.public, fileSizeLimit: b.fileSizeLimit, allowedMimeTypes: b.allowedMimeTypes };
    const { data } = await sb.storage.getBucket(b.id);
    const { error } = data ? await sb.storage.updateBucket(b.id, opts) : await sb.storage.createBucket(b.id, opts);
    if (error) throw new Error(`Bucket ${b.id} : ${error.message}`);
    console.log(`✓ Stockage « ${b.id} » prêt (${b.public ? "public" : "privé"})`);
  }
}

/** Textes arabes des histoires de départ (ajoutés seulement s'ils sont vides) */
const STORIES_AR: Record<string, { titleAr: string; taglineAr: string; descriptionAr: string }> = {
  "voyage-vers-la-lune": {
    titleAr: "رحلة إلى القمر",
    taglineAr: "مغامرة بين النجوم يقود فيها طفلكم صاروخه الخاص.",
    descriptionAr:
      "الليلة يلبس طفلكم خوذة رائد الفضاء وينطلق نحو القمر! في الطريق يلتقي بنجوم ثرثارة ومذنّب مشاغب وكائن فضائي صغير سيصبح أعزّ أصدقائه. قصة هادئة ليحلم بأحلام كبيرة قبل النوم.\n\nقصة للقراءة والتلوين: يظهر طفلكم في كل صفحة بوجهه الحقيقي، مرسومًا انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "explorateur-de-la-jungle": {
    titleAr: "المستكشف الصغير في الغابة",
    taglineAr: "رحلة استكشاف مليئة بالأصدقاء من الحيوانات وبالشجاعة.",
    descriptionAr:
      "بحقيبته على ظهره، ينطلق طفلكم لاستكشاف غابة غامضة. أسد خجول وببغاء كثير الكلام وعائلة من القرود يساعدونه في العثور على الكنز المخفي. قصة عن الصداقة والثقة بالنفس.\n\nقصة للقراءة والتلوين: طفلكم هو بطلها، بوجهه الحقيقي واسمه.",
  },
  "tresor-de-l-ocean": {
    titleAr: "كنز المحيط",
    taglineAr: "غوص سحري للقاء أسماك قوس قزح.",
    descriptionAr:
      "تحت البحر، فقدت سمكة صغيرة ألوانها. يغوص معها طفلكم بين المرجان والكهوف وغابات الطحالب ليعيدها إليها. قصة رقيقة عن الكرم.\n\nمثالية للصغار: جمل قصيرة ورسوم كبيرة سهلة التلوين، بوجه طفلكم.",
  },
  "royaume-des-reves": {
    titleAr: "مملكة الأحلام",
    taglineAr: "يصبح طفلكم أمير أو أميرة مملكة ساحرة.",
    descriptionAr:
      "كل ليلة، عندما يغمض طفلكم عينيه، يدخل مملكة غيومها من حلوى القطن وتنانينها تخاف من الظلام. عليه أن يساعد المملكة كلها لتجد النوم من جديد.\n\nاختاروا ولد أو بنت: رسوم التلوين تتكيّف مع طفلكم، بوجهه الحقيقي.",
  },
  "mon-premier-jour-d-ecole": {
    titleAr: "يومي الأول في المدرسة",
    taglineAr: "لطمأنة طفلكم ومساعدته على الكبر قبل العودة المدرسية.",
    descriptionAr:
      "اليوم الكبير جاء! يكتشف طفلكم قسمه ومعلّمته وأصدقاءه الجدد. قصة مطمئنة تحوّل خوف العودة المدرسية إلى فرحة.\n\nهدية مثالية للعودة المدرسية: قصة للقراءة والتلوين، بوجه طفلكم.",
  },
  "notre-histoire-d-amour": {
    titleAr: "قصة حبّنا",
    taglineAr: "لقاؤكما وذكرياتكما ومستقبلكما في كتاب واحد.",
    descriptionAr:
      "النظرة الأولى، الموعد الأول، الضحكات والوعود… نحوّل قصتكما إلى كتاب للقراءة والتلوين معًا، تكونان فيه البطلين بوجهيكما الحقيقيين.\n\nهدية فريدة لعيد ميلاد أو خطوبة أو زواج أو عيد الحب.",
  },
  "le-tour-du-monde-a-deux": {
    titleAr: "جولة حول العالم معًا",
    taglineAr: "رحلة مصوّرة إلى كل الوجهات التي تحلمان بها.",
    descriptionAr:
      "باريس، إسطنبول، طوكيو، جربة… اركبا منطادًا وقوما بجولة حول العالم معًا. كل صفحة وجهة جديدة للقراءة والتلوين معًا.\n\nمثالية لشهر العسل أو لزوجين يعشقان السفر.",
  },
  "le-petit-pompier": {
    titleAr: "الإطفائي الصغير",
    taglineAr: "بي-بو! طفلكم ينقذ قطّ السيدة فاطمة ويطفئ النار في الحديقة.",
    descriptionAr: "خوذة حمراء، سلّم طويل وشاحنة سريعة: يصبح طفلكم بطل مركز الإطفاء. قصة مليئة بالحركة عن الشجاعة والتعاون.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-petit-policier": {
    titleAr: "الشرطي الصغير في الحي",
    taglineAr: "تحقيق مليء بالأدلّة لاسترجاع دراجة ياسمين.",
    descriptionAr: "قبّعة زرقاء، عدسة مكبّرة وصفّارة: يحقّق طفلكم في الحي. قصة مضحكة ولطيفة عن التعاون والعدل.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-petit-docteur": {
    titleAr: "طبيب الدمى الصغير",
    taglineAr: "بالسمّاعة في يده، يعالج طفلكم كل دمى البيت.",
    descriptionAr: "الدبدوب يتألّم من بطنه، والأرنوب أذنه مفتوقة… طبيب البيت هنا! قصة هادئة عن الإنصات والعناية بالآخرين.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-pilote-des-nuages": {
    titleAr: "طيّار الغيوم",
    taglineAr: "رحلة سحرية فوق تونس: تونس، صفاقس، جربة والصحراء.",
    descriptionAr: "على متن طائرة صغيرة برتقالية، يكتشف طفلكم أجمل مناظر بلادنا، من سيدي بوسعيد إلى صحراء توزر.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "mon-ami-le-dinosaure": {
    titleAr: "صديقي الديناصور",
    taglineAr: "بيضة غامضة، ديناصور صغير لطيف، وصداقة عملاقة.",
    descriptionAr: "في الحديقة، تفقس بيضة كبيرة منقّطة… ويتبنّى طفلكم دينو، ألطف ديناصور في العالم. قصة مضحكة عن الصداقة والتعاون.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-tresor-des-pirates": {
    titleAr: "كنز قراصنة جربة",
    taglineAr: "قارورة في البحر، جزيرة سرّية ولغز يجب حلّه.",
    descriptionAr: "بقبّعة القراصنة على رأسه، ينطلق طفلكم بحثًا عن كنز القبطان ذي اللحية الذهبية. مغامرة في البحر عن التقاسم.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-super-heros-du-quartier": {
    titleAr: "البطل الخارق في الحي",
    taglineAr: "عباءته، ابتسامته وقلبه الكبير: تلك هي القوى الخارقة الحقيقية!",
    descriptionAr: "عندما يلبس طفلكم عباءته، يصبح بطل الحي… بفضل لطفه. قصة تمنح الثقة والرغبة في المساعدة.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "le-champion-de-foot": {
    titleAr: "بطل كرة القدم",
    taglineAr: "النهائي الكبير لكأس النجوم يُلعب مع طفلكم!",
    descriptionAr: "تدريب، مباراة كبيرة، وهدف في الدقيقة الأخيرة… يعيش طفلكم أجمل يوم في حياته كلاعب. قصة عن روح الفريق.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "bienvenue-petit-bebe": {
    titleAr: "مرحبًا أيها الطفل الصغير!",
    taglineAr: "لتحضير طفلكم ليصبح أخًا كبيرًا أو أختًا كبيرة.",
    descriptionAr: "طفل جديد قادم إلى العائلة! قصة لطيفة تطمئن طفلكم وتجعله يحب أن يكون أفضل أخ كبير أو أفضل أخت كبيرة.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "mamie-papi-et-moi": {
    titleAr: "الجدّة والجدّ وأنا",
    taglineAr: "عطلة مليئة بالحنان عند الجدّين.",
    descriptionAr: "فطائر الصباح، جني الزيتون، وحكايات الزمن الماضي تحت النجوم… الهدية المثالية للجدّين وللعائلة كلها.\n\nقصة للقراءة والتلوين: طفلكم مرسوم في كل صفحة بوجهه الحقيقي انطلاقًا من صورته، واسمه حاضر طوال القصة.",
  },
  "notre-mariage": {
    titleAr: "أجمل يوم: يوم زفافنا",
    taglineAr: "زفافكما في شكل حكاية، تبقى معكما إلى الأبد.",
    descriptionAr: "الزغاريد، الياسمين، الوعود والحفل حتى آخر الليل: نحكي زفافكما كحكاية للقراءة والتلوين، بأسمائكما ووجهيكما الحقيقيين.\n\nهدية فريدة للعروسين أو لذكرى الزواج.",
  },
  "bientot-trois": {
    titleAr: "قريبًا سنصبح ثلاثة",
    taglineAr: "انتظار الطفل بحنان. مثالي لإعلان الخبر السعيد.",
    descriptionAr: "أول صورة بالصدى، الغرفة الصغيرة، أولى الكلمات للطفل… قصة لطيفة للقراءة والتلوين للأبوين المنتظرَين، بوجهيكما.\n\nمثالية لإعلان الحمل للعائلة أو للاحتفاظ بهذه الذكرى الثمينة.",
  },
  "histoire-sur-mesure": {
    titleAr: "قصتكم حسب الطلب",
    taglineAr: "قصة حبّكما، حبيبكم، عائلتكم… نبنيها معًا على واتساب أو بالهاتف.",
    descriptionAr:
      "قولوا لنا لمن هذه القصة واتركوا رقمكم: نواصل معًا على واتساب أو بالهاتف. تحكون لنا ذكرياتكم وترسلون صوركم، ونحن نكتب ونرسم كتابًا فريدًا بوجوهكم.",
  },
  "nos-mille-et-une-nuits": {
    titleAr: "ليالينا الألف وليلة",
    taglineAr: "حكاية شرقية تكونان فيها بطلي كل ليلة.",
    descriptionAr:
      "فوانيس ذهبية وقصور المدينة العتيقة وبساط طائر: عيشا حكايتكما الخاصة من ألف ليلة وليلة. قصة رومانسية وساحرة مستوحاة من حكاياتنا.\n\nقصتنا المميّزة، للقراءة والتلوين معًا — هدية تترك أثرًا لا يُنسى.",
  },
};

async function main() {
  await ensureBuckets();
  for (const s of STORIES) {
    await db.story.upsert({ where: { slug: s.slug }, create: { ...s, ...STORIES_AR[s.slug] }, update: {} });
    const ar = STORIES_AR[s.slug];
    if (ar) await db.story.updateMany({ where: { slug: s.slug, titleAr: null }, data: ar });
  }
  console.log(`✓ ${STORIES.length} histoires prêtes (français + arabe)`);

  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || password.length < 10) {
    console.log("! ADMIN_EMAIL / ADMIN_PASSWORD (10+ caractères) manquants dans .env — aucun admin créé");
    return;
  }
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`✓ Compte admin déjà présent : ${email}`);
  } else {
    await db.user.create({
      data: {
        email,
        name: process.env.ADMIN_NAME || "Admin",
        role: "admin",
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    console.log(`✓ Compte admin créé : ${email} (mot de passe : voir ADMIN_PASSWORD dans .env)`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
