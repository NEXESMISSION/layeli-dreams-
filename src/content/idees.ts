/**
 * Les idées cadeaux : une page par vraie question que les gens posent à Google ou à une IA.
 * Chacune a son propre texte et ses propres histoires. On n'écrit que ce qui est vrai ; les prix viennent de la base.
 * `histoires` : dans l'ordre ; une histoire retirée du site disparaît d'ici toute seule.
 */
type Text = { titre: string; seo: string; desc: string; intro: string; qa: [string, string][] };
export type Idee = { slug: string; histoires: string[]; /** autres produits à montrer */ aussi: ("sur-mesure" | "puzzle" | "stickers" | "pack")[]; fr: Text; ar: Text };

export const IDEES: Idee[] = [
  {
    slug: "cadeau-anniversaire-enfant",
    histoires: ["l-aventure-d-anniversaire", "une-surprise-pour-toi", "mon-petit-dragon", "la-couronne-perdue", "le-petit-super-heros", "voyage-vers-la-lune", "la-petite-astronaute", "la-vallee-des-dinosaures"],
    aussi: ["pack", "puzzle"],
    fr: {
      titre: "Un cadeau d'anniversaire qu'il n'aura pas en double",
      seo: "Cadeau d'anniversaire enfant en Tunisie : un livre à son nom",
      desc: "Idée cadeau d'anniversaire pour un enfant de 3 à 8 ans : un livre imprimé où il est le héros, avec son vrai visage et son prénom. Livré partout en Tunisie.",
      intro: "Les jouets, il en reçoit cinq le même jour. Un livre où c'est lui le héros, avec son visage et son prénom, personne d'autre ne peut le lui offrir.",
      qa: [
        ["Quel cadeau offrir à un enfant qui a déjà tout ?", "Quelque chose qui parle de lui. Dans nos livres, l'enfant est dessiné d'après sa photo et l'histoire l'appelle par son prénom. Il se cherche à chaque page, et il le redemande le soir."],
        ["Combien de temps avant l'anniversaire faut-il commander ?", "Prenez une bonne semaine d'avance : on vous appelle, on dessine, vous validez les pages sur WhatsApp, puis on imprime et on livre. Si la date est proche, dites-le nous au téléphone avant de commander."],
        ["Je ne suis pas le parent, je peux l'offrir ?", "Oui. Il suffit d'une photo nette de son visage et de son prénom. Demandez la photo aux parents, c'est souvent comme ça que la surprise commence. Le livre peut être livré chez vous ou chez eux."],
      ],
    },
    ar: {
      titre: "هدية عيد ميلاد لن تتكرّر عنده",
      seo: "هدية عيد ميلاد للأطفال في تونس: قصة باسم الطفل وصورته",
      desc: "فكرة هدية عيد ميلاد لطفل بين 3 و8 سنوات: قصة مطبوعة هو بطلها، بوجهه الحقيقي واسمه. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "الألعاب تصله منها خمس في اليوم نفسه. أما قصة هو بطلها، بوجهه واسمه، فلن يهديها له أحد غيركم.",
      qa: [
        ["ماذا نهدي طفلًا عنده كل شيء؟", "شيئًا يحكي عنه هو. في قصصنا نرسم الطفل انطلاقًا من صورته، والقصة تناديه باسمه. يبحث عن نفسه في كل صفحة، ويطلبها كل ليلة."],
        ["قبل كم يوم من عيد الميلاد نطلب؟", "الأفضل قبل أسبوع: نتصل بكم، نرسم، توافقون على الصفحات في واتساب، ثم نطبع ونوصل. إذا كان الموعد قريبًا، أخبرونا بالهاتف قبل الطلب."],
        ["لست من والديه، هل يمكنني أن أهديها له؟", "نعم. تكفي صورة واضحة لوجهه واسمه. اطلبوا الصورة من والديه، والتوصيل يكون إلى بيتكم أو إلى بيتهم."],
      ],
    },
  },
  {
    slug: "cadeau-fille",
    histoires: ["la-couronne-perdue", "la-petite-astronaute", "la-petite-docteure", "la-gardienne-de-la-ville", "la-jeune-artiste", "la-carte-au-tresor", "le-monde-sous-marin", "la-mission-de-la-fee"],
    aussi: ["pack", "stickers"],
    fr: {
      titre: "Idées cadeaux pour une petite fille",
      seo: "Cadeau pour fille de 3 à 8 ans : une histoire dont elle est l'héroïne",
      desc: "Princesse, astronaute, docteure ou exploratrice : offrez à une petite fille un livre avec son vrai visage et son prénom. À colorier ou en couleur, livré en Tunisie.",
      intro: "Princesse si elle veut, astronaute si elle préfère. Dans tous les cas, c'est son visage, ses cheveux et son prénom sur la couverture.",
      qa: [
        ["Quelle histoire choisir pour une fille de 3 ou 4 ans ?", "Une histoire douce avec un seul objectif : retrouver la couronne, aider une fée, soigner un animal. Elle suit les images pendant que vous lisez."],
        ["Et pour une fille de 6 à 8 ans ?", "Une aventure où elle décide : la carte au trésor, l'espace, la ville à protéger. À cet âge, la version à colorier lui plaît beaucoup : elle colorie son propre personnage."],
        ["Est-ce que le dessin aura ses cheveux et ses lunettes ?", "Oui. On la dessine d'après la photo : les cheveux, le teint, les lunettes si elle en porte. Vous voyez les pages sur WhatsApp avant l'impression."],
      ],
    },
    ar: {
      titre: "أفكار هدايا لبنت صغيرة",
      seo: "هدية لبنت من 3 إلى 8 سنوات: قصة هي بطلتها",
      desc: "أميرة أو رائدة فضاء أو طبيبة: أهدوا بنتًا صغيرة قصة بوجهها الحقيقي واسمها، للتلوين أو بالألوان. توصيل إلى كل تونس.",
      intro: "أميرة إن أرادت، ورائدة فضاء إن أحبّت. وفي كل الحالات، وجهها وشعرها واسمها على الغلاف.",
      qa: [
        ["أيّ قصة نختار لبنت عمرها 3 أو 4 سنوات؟", "قصة هادئة بهدف واحد: البحث عن التاج، مساعدة جنيّة، علاج حيوان. تتابع الصور وأنتم تقرؤون."],
        ["ولبنت بين 6 و8 سنوات؟", "مغامرة تقرّر فيها بنفسها: خريطة الكنز، الفضاء، حماية المدينة. وفي هذا العمر تحبّ نسخة التلوين كثيرًا، لأنها تلوّن شخصيتها هي."],
        ["هل يظهر شعرها ونظارتها في الرسم؟", "نعم. نرسمها انطلاقًا من الصورة: الشعر، لون البشرة، والنظارة إن كانت تضعها. وترون الصفحات على واتساب قبل الطباعة."],
      ],
    },
  },
  {
    slug: "cadeau-garcon",
    histoires: ["mon-petit-dragon", "voyage-vers-la-lune", "le-petit-super-heros", "le-champion-de-football", "la-vallee-des-dinosaures", "petit-pompier", "la-grande-course", "le-robot-geant"],
    aussi: ["pack", "puzzle"],
    fr: {
      titre: "Idées cadeaux pour un petit garçon",
      seo: "Cadeau pour garçon de 3 à 8 ans : une histoire dont il est le héros",
      desc: "Dragon, Lune, football ou super-héros : offrez à un petit garçon un livre avec son vrai visage et son prénom. À colorier ou en couleur, livré partout en Tunisie.",
      intro: "Il court partout et ne tient pas en place ? Donnez-lui une histoire où c'est lui qui vole avec le dragon. Là, il s'assoit.",
      qa: [
        ["Il n'aime pas lire, est-ce une bonne idée ?", "C'est souvent pour eux que ça marche le mieux. Un enfant qui se reconnaît sur la couverture veut savoir ce qui lui arrive. Et s'il préfère les feutres, prenez la version à colorier."],
        ["Quelle histoire pour un garçon qui aime le foot ?", "« Le champion de football » : il joue le grand match, avec son visage et son prénom."],
        ["À partir de quel âge ?", "Dès 3 ans si vous lisez avec lui, et jusqu'à 8 ans environ s'il lit seul."],
      ],
    },
    ar: {
      titre: "أفكار هدايا لولد صغير",
      seo: "هدية لولد من 3 إلى 8 سنوات: قصة هو بطلها",
      desc: "تنين أو قمر أو كرة قدم أو بطل خارق: أهدوا ولدًا صغيرًا قصة بوجهه الحقيقي واسمه، للتلوين أو بالألوان. توصيل إلى كل تونس.",
      intro: "يجري في كل مكان ولا يهدأ؟ أعطوه قصة هو من يطير فيها مع التنين، وسترونه يجلس.",
      qa: [
        ["لا يحبّ القراءة، هل هي فكرة جيدة؟", "غالبًا تنجح معه أكثر من غيره. الطفل الذي يرى نفسه على الغلاف يريد أن يعرف ماذا يحدث له. وإن كان يفضّل الأقلام، اختاروا نسخة التلوين."],
        ["أيّ قصة لولد يحبّ كرة القدم؟", "قصة بطل كرة القدم: يلعب المباراة الكبيرة بوجهه واسمه."],
        ["من أيّ عمر؟", "من 3 سنوات إذا قرأتم معه، وحتى 8 سنوات تقريبًا إذا كان يقرأ وحده."],
      ],
    },
  },
  {
    slug: "cadeau-aid-ramadan",
    histoires: ["la-magie-de-l-aid", "mon-aid-a-moi", "mon-premier-ramadan", "la-fete-du-mouled", "ma-premiere-priere", "la-joie-de-donner", "le-coran-dans-mon-coeur", "a-la-grande-mosquee"],
    aussi: ["pack"],
    fr: {
      titre: "Un cadeau pour l'Aïd, le Ramadan ou le Mouled",
      seo: "Cadeau Aïd et Ramadan pour enfant : une histoire à son nom",
      desc: "Son premier jeûne, le matin de l'Aïd, le Mouled : des histoires pour enfants où il est le héros, avec son vrai visage et son prénom. Livrées partout en Tunisie.",
      intro: "Les habits neufs seront trop petits l'année prochaine. L'histoire de son Aïd, avec son visage et son prénom, il la gardera.",
      qa: [
        ["De quoi parlent ces histoires ?", "Du matin de l'Aïd en famille, du premier jour de jeûne, de la prière apprise avec papa ou maman, de la joie de donner. Des moments simples, à hauteur d'enfant."],
        ["Peut-on en prendre une pour chaque enfant de la famille ?", "Oui, et c'est moins cher : la remise se fait toute seule dès la deuxième histoire. Chaque enfant a son visage et son prénom dans la sienne."],
        ["Quand commander pour l'avoir avant l'Aïd ?", "Le plus tôt possible : les derniers jours, les livreurs sont débordés. Deux semaines avant, vous êtes tranquille."],
      ],
    },
    ar: {
      titre: "هدية للعيد أو رمضان أو المولد",
      seo: "هدية العيد ورمضان للأطفال: قصة باسم طفلكم",
      desc: "أول يوم صيام، صباح العيد، المولد: قصص للأطفال هم أبطالها، بوجوههم الحقيقية وأسمائهم. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "ملابس العيد ستصغر عليه العام القادم. أما قصة عيده، بوجهه واسمه، فستبقى معه.",
      qa: [
        ["عمّ تحكي هذه القصص؟", "عن صباح العيد مع العائلة، وأول يوم صيام، والصلاة التي يتعلّمها مع أبيه أو أمه، وفرحة العطاء. لحظات بسيطة يفهمها الطفل."],
        ["هل نأخذ قصة لكل طفل في العائلة؟", "نعم، والسعر أقل: التخفيض يُحسب وحده من القصة الثانية. ولكل طفل وجهه واسمه في قصته."],
        ["متى نطلب لتصلنا قبل العيد؟", "في أقرب وقت: في الأيام الأخيرة يكون التوصيل مزدحمًا. أسبوعان قبل العيد وتكونون مرتاحين."],
      ],
    },
  },
  {
    slug: "premier-jour-ecole",
    histoires: ["premier-jour-d-ecole", "oser-essayer", "le-pouvoir-du-courage", "apprendre-a-partager", "le-pouvoir-de-la-gentillesse", "le-puzzle-de-l-amitie", "le-labo-incroyable", "mon-premier-robot"],
    aussi: ["puzzle"],
    fr: {
      titre: "Préparer son premier jour d'école",
      seo: "Rentrée et premier jour d'école : une histoire pour le rassurer",
      desc: "Peur de la rentrée ? Une histoire où l'enfant se voit entrer en classe et se faire un ami, avec son vrai visage et son prénom. Imprimée et livrée en Tunisie.",
      intro: "Ce qui fait peur, c'est ce qu'il ne connaît pas. Dans cette histoire, il se voit entrer dans la classe, et il voit que ça se passe bien.",
      qa: [
        ["Comment aider un enfant qui a peur de l'école ?", "Racontez-lui la journée à l'avance, dans l'ordre : le cartable, la porte, la maîtresse, et vous qui revenez le chercher. Une histoire dont il est le héros fait exactement ça, et on peut la relire chaque soir."],
        ["Quand la lire ?", "Une ou deux semaines avant la rentrée, puis la veille. Laissez-le tourner les pages et poser ses questions."],
        ["Y a-t-il d'autres histoires pour l'aider à grandir ?", "Oui : partager, oser essayer, être gentil, se faire un ami. Chaque histoire parle d'une seule chose, simplement."],
      ],
    },
    ar: {
      titre: "نحضّره لأول يوم في المدرسة",
      seo: "أول يوم في المدرسة: قصة تطمئن طفلكم",
      desc: "يخاف من الدخول المدرسي؟ قصة يرى فيها نفسه يدخل القسم ويتعرّف على صديق، بوجهه الحقيقي واسمه. مطبوعة مع التوصيل إلى كل تونس.",
      intro: "ما يخيفه هو ما لا يعرفه. في هذه القصة يرى نفسه يدخل القسم، ويرى أن كل شيء يمرّ بخير.",
      qa: [
        ["كيف نساعد طفلًا يخاف من المدرسة؟", "احكوا له اليوم مسبقًا وبالترتيب: المحفظة، الباب، المعلّمة، ثم عودتكم لأخذه. والقصة التي هو بطلها تفعل ذلك بالضبط، ويمكن قراءتها كل ليلة."],
        ["متى نقرؤها؟", "قبل الدخول المدرسي بأسبوع أو أسبوعين، ثم ليلة الدخول. اتركوه يقلّب الصفحات ويطرح أسئلته."],
        ["هل توجد قصص أخرى تساعده على أن يكبر؟", "نعم: المشاركة، تجربة الجديد، اللطف، الصداقة. كل قصة تتحدّث عن شيء واحد وببساطة."],
      ],
    },
  },
  {
    slug: "cadeau-couple",
    histoires: [],
    aussi: ["sur-mesure", "stickers", "puzzle"],
    fr: {
      titre: "Un cadeau pour elle, pour lui, pour vous deux",
      seo: "Cadeau couple original en Tunisie : votre histoire d'amour en livre",
      desc: "Saint-Valentin, anniversaire de mariage, fiançailles : votre histoire d'amour écrite et dessinée avec vos vrais visages. Livrée partout en Tunisie.",
      intro: "Les fleurs fanent, le parfum se termine. Votre rencontre, dessinée avec vos deux visages, elle la relira dans dix ans.",
      qa: [
        ["Comment ça se passe ?", "Vous nous racontez votre histoire en quelques mots, sur le site ou sur WhatsApp, et vous envoyez vos photos. On l'écrit, on vous dessine, vous validez, puis on imprime."],
        ["Je n'ai pas d'idée, juste des souvenirs…", "C'est exactement ce qu'il nous faut : où vous vous êtes rencontrés, un voyage, une phrase que vous vous dites. Trois souvenirs suffisent."],
        ["Un cadeau plus petit ?", "Un pack de stickers avec vos photos et vos mots, ou un puzzle de votre plus belle photo, dans sa boîte."],
      ],
    },
    ar: {
      titre: "هدية لها، له، لكما معًا",
      seo: "هدية للزوجين في تونس: قصة حبّكما مرسومة ومطبوعة",
      desc: "عيد الحب، عيد الزواج، الخطوبة: قصة حبّكما مكتوبة ومرسومة بوجهيكما الحقيقيين. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "الورد يذبل والعطر ينتهي. أما لقاؤكما، مرسومًا بوجهيكما، فستعود إليه بعد عشر سنوات.",
      qa: [
        ["كيف يتمّ ذلك؟", "تحكون لنا قصتكما ببضع كلمات، في الموقع أو على واتساب، وترسلون صوركما. نكتبها ونرسمكما، توافقون، ثم نطبع."],
        ["ليست عندي فكرة، عندي ذكريات فقط…", "هذا بالضبط ما نحتاجه: أين تعارفتما، سفرة، جملة تقولانها دائمًا. ثلاث ذكريات تكفي."],
        ["وهدية أصغر؟", "Stickers بصوركما وكلماتكما، أو Puzzle من أجمل صورة لكما في علبته."],
      ],
    },
  },
  {
    slug: "cadeau-grands-parents",
    histoires: ["chez-papi-et-mamie", "une-surprise-pour-toi", "la-joie-de-donner"],
    aussi: ["puzzle", "sur-mesure"],
    fr: {
      titre: "Un cadeau pour papi et mamie",
      seo: "Cadeau pour grands-parents : une histoire avec leurs petits-enfants",
      desc: "Offrez aux grands-parents une histoire avec le vrai visage de leur petit-enfant, ou une photo de famille en puzzle. Livraison partout en Tunisie.",
      intro: "Ils ont déjà tout, et ils disent toujours « il ne fallait pas ». Sauf quand c'est leur petit-enfant sur la couverture.",
      qa: [
        ["Quelle histoire offrir à des grands-parents ?", "« Chez papi et mamie » : leur petit-enfant passe la journée chez eux. Ils la lisent ensemble quand il vient."],
        ["Et si on veut toute la famille dedans ?", "C'est l'histoire sur mesure : racontez-nous un souvenir de famille, envoyez les photos, on dessine tout le monde."],
        ["Peut-on livrer directement chez eux ?", "Oui, partout en Tunisie. Le paiement se fait à la livraison : prévenez-les, ou faites livrer chez vous."],
      ],
    },
    ar: {
      titre: "هدية للجدّ والجدّة",
      seo: "هدية للجدّ والجدّة: قصة مع حفيدهما",
      desc: "أهدوا الجدّ والجدّة قصة بوجه حفيدهما الحقيقي، أو صورة العائلة في Puzzle. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "عندهما كل شيء، ويقولان دائمًا «لا داعي». إلا حين يكون حفيدهما على الغلاف.",
      qa: [
        ["أيّ قصة نهدي الجدّ والجدّة؟", "قصة «عند جدّي وجدّتي»: حفيدهما يقضي اليوم معهما، ويقرؤونها معًا كلما زارهما."],
        ["وإذا أردنا كل العائلة في القصة؟", "هذه هي القصة حسب الطلب: احكوا لنا ذكرى عائلية، أرسلوا الصور، ونرسم الجميع."],
        ["هل يمكن التوصيل إليهما مباشرة؟", "نعم، إلى كل تونس. الدفع عند الاستلام: أعلموهما، أو اطلبوا التوصيل إلى بيتكم."],
      ],
    },
  },
  {
    slug: "livre-coloriage-personnalise",
    histoires: ["mon-petit-dragon", "voyage-vers-la-lune", "le-jardin-magique", "safari-avec-mes-amis", "une-journee-a-la-ferme", "la-foret-enchantee", "le-monde-sous-marin", "la-jeune-artiste"],
    aussi: ["pack"],
    fr: {
      titre: "Un coloriage où c'est lui qu'il colorie",
      seo: "Livre de coloriage personnalisé avec la photo de votre enfant",
      desc: "Un livre de coloriage personnalisé : 20 pages dessinées avec le vrai visage de votre enfant, une histoire à lire et un papier épais. Livré partout en Tunisie.",
      intro: "Un vrai livre, avec une histoire à lire, et des dessins en noir et blanc où il se reconnaît. Il choisit la couleur du dragon, et celle de ses propres chaussures.",
      qa: [
        ["Quelle différence avec un cahier de coloriage du commerce ?", "Le personnage, c'est votre enfant, dessiné d'après sa photo. Et les pages se suivent : il colorie une histoire, pas des images au hasard."],
        ["Le papier supporte-t-il les feutres ?", "Le papier est épais. Les crayons de couleur et les feutres à eau vont très bien ; évitez les marqueurs à alcool, qui traversent presque tous les papiers."],
        ["Et si je préfère une histoire déjà en couleur ?", "C'est le même prix : vous choisissez « à colorier » ou « juste l'histoire » au moment de commander."],
      ],
    },
    ar: {
      titre: "تلوين هو بطله",
      seo: "قصة تلوين مخصصة بصورة طفلكم",
      desc: "قصة للتلوين: 20 صفحة مرسومة بوجه طفلكم الحقيقي، وحكاية يقرؤها، وورق سميك. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "قصة حقيقية تُقرأ، برسوم بالأبيض والأسود يعرف نفسه فيها. يختار لون التنين، ولون حذائه هو أيضًا.",
      qa: [
        ["ما الفرق بينها وبين كرّاس تلوين عادي؟", "الشخصية هي طفلكم، مرسومًا من صورته. والصفحات متتابعة: يلوّن حكاية، لا صورًا متفرّقة."],
        ["هل يتحمّل الورق الأقلام؟", "الورق سميك. أقلام التلوين والأقلام المائية مناسبة جدًا، وتجنّبوا الأقلام الكحولية لأنها تخترق أغلب أنواع الورق."],
        ["وإذا فضّلت قصة بالألوان؟", "السعر نفسه: تختارون «للتلوين» أو «القصة فقط» عند الطلب."],
      ],
    },
  },
  {
    slug: "histoire-du-soir",
    histoires: ["le-mystere-des-etoiles", "mon-petit-dragon", "voyage-vers-la-lune", "la-foret-enchantee", "le-pouvoir-de-la-gentillesse", "la-joie-de-donner", "le-jardin-magique", "la-porte-du-royaume"],
    aussi: ["pack"],
    fr: {
      titre: "L'histoire du soir, celle qu'il redemande",
      seo: "Histoire du soir pour enfant : comment lui donner envie de lire",
      desc: "Comment installer le rituel de l'histoire du soir avec un enfant de 3 à 8 ans, et quelles histoires choisir. Avec son vrai visage et son prénom, il la redemande.",
      intro: "Dix minutes, une lampe, pas de téléphone. Et une histoire où il entend son propre prénom : c'est souvent là que tout commence.",
      qa: [
        ["Comment installer le rituel de l'histoire du soir ?", "Toujours à la même heure, au même endroit, juste après les dents. Une seule histoire, courte, et c'est lui qui la choisit. Au bout d'une semaine, c'est lui qui vous la réclame."],
        ["Il veut toujours la même histoire, est-ce normal ?", "Oui, et c'est bon signe. En la réentendant, il retient les mots et anticipe la suite. Changez quand il en a assez, pas avant."],
        ["Et s'il s'agite pendant la lecture ?", "Donnez-lui un rôle : tourner les pages, trouver son personnage, dire son prénom quand il arrive. Dans un livre où il est dessiné, le jeu est tout trouvé."],
      ],
    },
    ar: {
      titre: "قصة قبل النوم، التي يطلبها كل ليلة",
      seo: "قصة قبل النوم للأطفال: كيف نحبّبه في القراءة",
      desc: "كيف نجعل قصة قبل النوم عادة جميلة مع طفل بين 3 و8 سنوات، وأيّ القصص نختار. وحين تحمل وجهه واسمه، يطلبها بنفسه.",
      intro: "عشر دقائق، ضوء خافت، وبلا هاتف. وقصة يسمع فيها اسمه: هنا تبدأ الحكاية غالبًا.",
      qa: [
        ["كيف نبدأ عادة قصة قبل النوم؟", "في الوقت نفسه والمكان نفسه، بعد غسل الأسنان. قصة واحدة قصيرة، وهو من يختارها. بعد أسبوع سيطلبها هو منكم."],
        ["يريد القصة نفسها دائمًا، هل هذا عادي؟", "نعم، وهي علامة جيدة. حين يسمعها من جديد يحفظ الكلمات ويتوقّع ما سيحدث. غيّروها حين يملّ، لا قبل ذلك."],
        ["وإذا كان يتحرّك كثيرًا أثناء القراءة؟", "أعطوه دورًا: يقلّب الصفحات، يبحث عن شخصيته، يقول اسمه حين يصل. وفي قصة هو مرسوم فيها، اللعبة جاهزة."],
      ],
    },
  },
  {
    slug: "cadeau-frere-et-soeur",
    histoires: ["l-ile-perdue", "la-carte-au-tresor", "mission-planete-zora", "la-petite-astronaute", "le-petit-super-heros", "la-gardienne-de-la-ville", "capitaine-du-ciel", "la-petite-docteure"],
    aussi: ["pack", "puzzle"],
    fr: {
      titre: "Un cadeau pour le frère et la sœur, sans jaloux",
      seo: "Cadeau frère et sœur : une histoire chacun, moins cher à deux",
      desc: "Deux enfants, deux héros : une histoire pour chacun avec son vrai visage et son prénom, et une remise dès la deuxième. Livraison partout en Tunisie.",
      intro: "Un seul cadeau pour deux, ça finit en dispute. Ici, chacun a son histoire, son visage et son prénom, et la deuxième fait baisser le prix.",
      qa: [
        ["Peut-on mettre les deux enfants dans la même histoire ?", "Pas dans les histoires de la liste : chacune a un seul héros. Pour les réunir dans une même aventure, demandez une histoire sur mesure."],
        ["La remise marche-t-elle avec deux enfants différents ?", "Oui. Elle dépend seulement du nombre d'histoires dans la commande, pas de l'enfant. Elle se calcule toute seule."],
        ["Et pour des jumeaux ?", "Prenez deux histoires différentes : ils échangent, et vous en avez deux à lire le soir."],
      ],
    },
    ar: {
      titre: "هدية للأخ والأخت، دون غيرة",
      seo: "هدية للأخ والأخت: قصة لكل واحد وبسعر أقل",
      desc: "طفلان، بطلان: قصة لكل واحد بوجهه الحقيقي واسمه، مع تخفيض من القصة الثانية. توصيل إلى كل تونس والدفع عند الاستلام.",
      intro: "هدية واحدة لاثنين تنتهي بخصام. هنا لكل واحد قصته ووجهه واسمه، والقصة الثانية تخفّض السعر.",
      qa: [
        ["هل يمكن وضع الطفلين في القصة نفسها؟", "ليس في قصص القائمة: لكل قصة بطل واحد. ولتجمعوهما في مغامرة واحدة، اطلبوا قصة حسب الطلب."],
        ["هل يُحسب التخفيض مع طفلين مختلفين؟", "نعم. يتعلّق فقط بعدد القصص في الطلب، لا بالطفل، ويُحسب وحده."],
        ["وللتوأم؟", "خذوا قصتين مختلفتين: يتبادلانهما، ويصبح عندكم قصتان لليل."],
      ],
    },
  },
];
export const idee = (slug: string) => IDEES.find((i) => i.slug === slug);
