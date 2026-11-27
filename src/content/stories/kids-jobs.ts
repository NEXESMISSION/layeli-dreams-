import type { StoryContent } from "./types";

/** Métiers et aventures : pompier, policier, docteur, pilote, dinosaure, pirates */
export const KIDS_JOBS: StoryContent[] = [
  {
    slug: "le-petit-pompier",
    motif: "sparkles",
    colors: ["#ffe2d6", "#f26f4f"],
    pages: [
      {
        fr: "Dans la caserne, la grande sirène se mit à chanter : Pin-pon ! Pin-pon ! {name} enfila vite son casque rouge.",
        ar: "في مركز الإطفاء، بدأت صفّارة الإنذار تغنّي: بي-بو! بي-بو! [لبس|لبست] {name} [خوذته|خوذتها] الحمراء بسرعة.",
      },
      {
        fr: "« Pompier {name}, on a besoin de toi ! » cria le capitaine. Le grand camion démarra dans un énorme vroum.",
        ar: "صاح القائد: «[أيها الإطفائي|أيتها الإطفائية] {name}، نحتاجك!» وانطلقت الشاحنة الكبيرة بصوت عالٍ.",
      },
      {
        fr: "Première mission : Minou, le chat de Madame Fatma, était coincé tout en haut du grand olivier.",
        ar: "المهمّة الأولى: مينو، قطّ السيدة فاطمة، عالق في أعلى شجرة الزيتون الكبيرة.",
      },
      {
        fr: "{name} déplia la grande échelle, monta tout doucement et dit : « N'aie pas peur, Minou, je suis là. »",
        ar: "[فتح|فتحت] {name} السلّم الطويل، [وصعد|وصعدت] بهدوء [وقال|وقالت]: «لا تخف يا مينو، أنا هنا.»",
      },
      {
        fr: "Deuxième mission : un petit feu de feuilles fumait dans le jardin public. Pschhh ! Avec le tuyau, {name} l'éteignit en un clin d'œil.",
        ar: "المهمّة الثانية: نار صغيرة من الأوراق تدخّن في الحديقة العمومية. بششش! بالخرطوم، [أطفأها|أطفأتها] {name} في لمح البصر.",
      },
      {
        fr: "Les enfants du quartier applaudirent : « Bravo ! Les pompiers sont nos héros ! »",
        ar: "صفّق أطفال الحي: «برافو! رجال الإطفاء أبطالنا!»",
      },
      {
        fr: "De retour à la caserne, le capitaine accrocha une médaille dorée sur la veste de {name}.",
        ar: "عند العودة إلى المركز، علّق القائد ميدالية ذهبية على سترة {name}.",
      },
      {
        fr: "« Être pompier, c'est être courageux et prendre soin des autres. » Ce soir-là, {name} s'endormit [fier|fière] comme jamais.",
        ar: "«أن تكون إطفائيًا يعني أن تكون شجاعًا وأن تعتني بالآخرين.» وفي تلك الليلة، [نام|نامت] {name} [فخورًا|فخورة] كما لم يحدث من قبل.",
      },
    ],
  },
  {
    slug: "le-petit-policier",
    motif: "stars",
    colors: ["#dbe6ff", "#3a3086"],
    pages: [
      {
        fr: "Dans le quartier, tout le monde connaît l'agent {name}, avec sa casquette bleue et son sifflet brillant.",
        ar: "في الحي، يعرف الجميع [الشرطي|الشرطية] {name}، [بقبّعته الزرقاء وصفّارته|بقبّعتها الزرقاء وصفّارتها] اللامعة.",
      },
      {
        fr: "Un matin, la petite Yasmine pleurait : « Mon vélo rose a disparu ! »",
        ar: "في صباح ما، كانت ياسمين الصغيرة تبكي: «دراجتي الوردية اختفت!»",
      },
      {
        fr: "« Ne t'inquiète pas, je mène l'enquête ! » dit {name} en sortant sa grande loupe.",
        ar: "[قال|قالت] {name} [وهو يخرج عدسته|وهي تخرج عدستها] المكبّرة: «لا تقلقي، سأحقّق في الأمر!»",
      },
      {
        fr: "Premier indice : des traces de roues dans la poussière, qui partaient vers le marché.",
        ar: "الدليل الأول: آثار عجلات في الغبار، تتّجه نحو السوق.",
      },
      {
        fr: "Deuxième indice : un ruban rose accroché à la porte du marchand de jus d'orange.",
        ar: "الدليل الثاني: شريط وردي معلّق على باب بائع عصير البرتقال.",
      },
      {
        fr: "Derrière les cageots, {name} trouva le vélo… et un petit chien tout content qui l'avait traîné pour jouer !",
        ar: "وراء الصناديق، [وجد|وجدت] {name} الدراجة… وكلبًا صغيرًا سعيدًا جرّها ليلعب بها!",
      },
      {
        fr: "Yasmine retrouva son vélo, et le petit chien retrouva sa maison grâce à son collier.",
        ar: "استرجعت ياسمين دراجتها، وعاد الكلب الصغير إلى بيته بفضل طوقه.",
      },
      {
        fr: "« Un bon policier aide tout le monde, même les petits chiens farceurs ! » sourit {name}. Affaire résolue !",
        ar: "[ابتسم|ابتسمت] {name}: «[الشرطي الجيّد يساعد|الشرطية الجيّدة تساعد] الجميع، حتى الكلاب المشاغبة!» حُلّت القضية!",
      },
    ],
  },
  {
    slug: "le-petit-docteur",
    motif: "hearts",
    colors: ["#fde8ec", "#f6a9b5"],
    pages: [
      {
        fr: "Chez {name}, il y a un hôpital très spécial : l'hôpital des doudous.",
        ar: "عند {name}، يوجد مستشفى خاص جدًا: مستشفى الدمى.",
      },
      {
        fr: "Ce matin, Nounours avait mal au ventre. « Docteur {name}, aidez-moi ! »",
        ar: "هذا الصباح، كان الدبدوب يتألّم من بطنه: «يا [دكتور|دكتورة] {name}، [ساعدني|ساعديني]!»",
      },
      {
        fr: "{name} mit sa blouse blanche, prit son stéthoscope et écouta : boum-boum, boum-boum.",
        ar: "[لبس|لبست] {name} [مئزره|مئزرها] الأبيض، [وأخذ|وأخذت] السمّاعة [وأنصت|وأنصتت]: دُم-دُم، دُم-دُم.",
      },
      {
        fr: "« Tu as mangé trop de miel, Nounours ! Un peu de repos et une tisane, et tout ira mieux. »",
        ar: "«أكلت الكثير من العسل يا دبدوب! قليل من الراحة وكوب من الأعشاب، وسيكون كل شيء بخير.»",
      },
      {
        fr: "Ensuite arriva Lapinou, avec une oreille décousue. {name} lui fit un joli pansement en forme d'étoile.",
        ar: "ثم جاء الأرنوب، بأذن مفتوقة. [فوضع|فوضعت] {name} ضمادة جميلة على شكل نجمة.",
      },
      {
        fr: "Puis Girafe, qui avait le hoquet ! {name} lui apprit à respirer tout doucement… et hop, fini le hoquet.",
        ar: "ثم الزرافة، وكانت تعاني من الفُواق! [فعلّمها|فعلّمتها] {name} أن تتنفّس ببطء… وانتهى الفُواق.",
      },
      {
        fr: "Le soir, tous les doudous allaient beaucoup mieux. Ils firent un grand câlin à leur docteur préféré.",
        ar: "في المساء، تحسّنت كل الدمى كثيرًا، وعانقت [طبيبها المفضّل|طبيبتها المفضّلة].",
      },
      {
        fr: "« Soigner, c'est écouter et être doux avec les autres », dit {name} en bâillant.",
        ar: "[قال|قالت] {name} [وهو يتثاءب|وهي تتثاءب]: «أن نعالج يعني أن ننصت ونكون لطفاء مع الآخرين.»",
      },
    ],
  },
  {
    slug: "le-pilote-des-nuages",
    motif: "clouds",
    colors: ["#bfe6ff", "#ffd7b5"],
    pages: [
      {
        fr: "Ce matin, un petit avion orange attendait {name} au bout du jardin. « Prêt[|e] pour le décollage, commandant ? »",
        ar: "هذا الصباح، كانت طائرة صغيرة برتقالية تنتظر {name} في آخر الحديقة. «[جاهز للإقلاع يا قائد|جاهزة للإقلاع يا قائدة]؟»",
      },
      {
        fr: "{name} attacha sa ceinture, mit ses lunettes de pilote et tira doucement sur le manche. Vroooum !",
        ar: "[ربط|ربطت] {name} الحزام، [ولبس|ولبست] نظّارة الطيّار، [وسحب|وسحبت] المقود بلطف. فرووم!",
      },
      {
        fr: "Première escale : Tunis, avec sa médina, ses minarets et les portes bleues de Sidi Bou Saïd.",
        ar: "المحطة الأولى: تونس، بمدينتها العتيقة وصوامعها وأبواب سيدي بوسعيد الزرقاء.",
      },
      {
        fr: "Puis l'avion survola Sfax et ses grands oliviers, qui saluaient {name} en agitant leurs branches.",
        ar: "ثم حلّقت الطائرة فوق صفاقس وأشجار زيتونها الكبيرة، التي كانت تحيّي {name} بأغصانها.",
      },
      {
        fr: "Au-dessus de la mer, des dauphins sautaient pour faire la course avec l'avion.",
        ar: "فوق البحر، كانت الدلافين تقفز لتسابق الطائرة.",
      },
      {
        fr: "À Djerba, {name} atterrit sur une plage dorée pour goûter un beignet tout chaud.",
        ar: "في جربة، [هبط|هبطت] {name} على شاطئ ذهبي [ليتذوّق|لتتذوّق] فطيرة ساخنة.",
      },
      {
        fr: "Le soir, le désert de Tozeur devint tout orange, et les étoiles s'allumèrent une à une.",
        ar: "في المساء، صارت صحراء توزر برتقالية، وأضاءت النجوم واحدة تلو الأخرى.",
      },
      {
        fr: "« Notre pays est si beau vu du ciel », murmura {name} en rentrant à la maison.",
        ar: "[همس|همست] {name} عند العودة إلى البيت: «ما أجمل بلادنا من السماء!»",
      },
    ],
  },
  {
    slug: "mon-ami-le-dinosaure",
    motif: "leaves",
    colors: ["#e8f6d4", "#9ad07f"],
    pages: [
      {
        fr: "Un jour, dans le jardin, {name} trouva un gros œuf tout tacheté, caché sous les feuilles.",
        ar: "في يوم من الأيام، [وجد|وجدت] {name} في الحديقة بيضة كبيرة منقّطة، مختبئة تحت الأوراق.",
      },
      {
        fr: "Crac ! Crac ! L'œuf s'ouvrit, et un bébé dinosaure tout vert dit : « Coucou ! »",
        ar: "طق! طق! انفتحت البيضة، وقال ديناصور صغير أخضر: «مرحبًا!»",
      },
      {
        fr: "{name} l'appela Dino. Il était grand comme un chat… mais il grandissait chaque jour !",
        ar: "[سمّاه|سمّته] {name} «دينو». كان في حجم القطّ… لكنه كان يكبر كل يوم!",
      },
      {
        fr: "Dino adorait les câlins, la pastèque et les chansons. Mais il cassait un peu tout avec sa queue.",
        ar: "كان دينو يحب العناق والدلّاع والأغاني. لكنه كان يكسر بعض الأشياء بذيله.",
      },
      {
        fr: "Un jour, le ballon de {name} resta coincé sur le toit. Dino tendit son long cou et le rattrapa !",
        ar: "وفي يوم، علقت كرة {name} فوق السطح. فمدّ دينو رقبته الطويلة وأنزلها!",
      },
      {
        fr: "« Tu vois, être grand, ça sert à aider ! » dit {name}. Dino était si fier qu'il fit une petite danse.",
        ar: "[قال|قالت] {name}: «أرأيت؟ أن تكون كبيرًا يعني أن تساعد!» ففرح دينو ورقص رقصة صغيرة.",
      },
      {
        fr: "Tous les enfants du quartier vinrent jouer avec Dino, le dinosaure le plus gentil du monde.",
        ar: "وجاء كل أطفال الحي ليلعبوا مع دينو، ألطف ديناصور في العالم.",
      },
      {
        fr: "Le soir, Dino se couchait près de la fenêtre de {name} pour lui souhaiter bonne nuit.",
        ar: "وفي المساء، كان دينو ينام قرب نافذة {name} [ليقول له: تصبح على خير|ليقول لها: تصبحين على خير].",
      },
    ],
  },
  {
    slug: "le-tresor-des-pirates",
    motif: "bubbles",
    colors: ["#cfeefe", "#2a6fb0"],
    pages: [
      {
        fr: "Sur la plage de Djerba, {name} trouva une bouteille avec un message : « Le trésor du capitaine Barbe-Dorée t'attend ! »",
        ar: "على شاطئ جربة، [وجد|وجدت] {name} قارورة فيها رسالة: «كنز القبطان ذي اللحية الذهبية ينتظرك!»",
      },
      {
        fr: "{name} fabriqua un chapeau de pirate, hissa la voile de sa petite barque et cria : « À l'aventure ! »",
        ar: "[صنع|صنعت] {name} قبّعة قراصنة، [ورفع شراع قاربه|ورفعت شراع قاربها] الصغير [وصاح|وصاحت]: «إلى المغامرة!»",
      },
      {
        fr: "Un perroquet nommé Kiki se posa sur son épaule : « Cap à l'est, capitaine {name} ! »",
        ar: "حطّ ببغاء اسمه كيكي على [كتفه|كتفها]: «نحو الشرق يا [قبطان|قبطانة] {name}!»",
      },
      {
        fr: "Les vagues dansaient, et un gentil poulpe leur montra le chemin jusqu'à une île en forme de croissant de lune.",
        ar: "كانت الأمواج ترقص، ودلّ أخطبوط لطيف على الطريق نحو جزيرة على شكل هلال.",
      },
      {
        fr: "Sur l'île, il fallait résoudre une énigme : « Plus on le partage, plus il grandit. Qu'est-ce que c'est ? »",
        ar: "على الجزيرة، كان يجب حلّ لغز: «كلما تقاسمناه، كبر أكثر. ما هو؟»",
      },
      {
        fr: "« Le bonheur ! » répondit {name}. Et le sable s'ouvrit sur un coffre scintillant.",
        ar: "[أجاب|أجابت] {name}: «السعادة!» فانفتح الرمل عن صندوق يلمع.",
      },
      {
        fr: "Dedans, pas de pièces d'or… mais des coquillages magiques qui chantaient la chanson de la mer.",
        ar: "في داخله، لا قطع ذهبية… بل أصداف سحرية تغنّي أغنية البحر.",
      },
      {
        fr: "{name} en offrit un à chacun de ses amis. Car un vrai pirate partage toujours son trésor.",
        ar: "[أهدى|أهدت] {name} صدفة لكل صديق. فالقرصان الحقيقي يتقاسم كنزه دائمًا.",
      },
    ],
  },
];
