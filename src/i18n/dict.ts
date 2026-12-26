import { arTypo, frTypo } from "@/lib/format";

/**
 * Tous les textes du site, en français et en arabe : [français, arabe].
 * Pour changer un texte, modifiez-le ici. {name}, {n}, {price}… sont remplacés automatiquement.
 * Clés "_one" / "_two" : formes au singulier / duel (utilisées quand n = 1 / n = 2).
 */
export const DICT = {
  /* ---------- Général ---------- */
  "lang.other": ["عربي", "Français"],
  "lang.other_short": ["عربي", "FR"],
  "lang.other_aria": ["Passer le site en arabe", "Passer le site en français"],
  "nav.home_aria": ["Layeli Dreams — accueil", "Layeli Dreams — الصفحة الرئيسية"],
  "nav.stories": ["Histoires", "القصص"],
  "ft.boys": ["Histoires pour garçons", "قصص للأولاد"],
  "ft.girls": ["Histoires pour filles", "قصص للبنات"],
  "nav.couples": ["Couples", "للأزواج"],
  "nav.delivery": ["Livraison et suivi", "التوصيل والتتبّع"],
  "menu.open": ["Ouvrir le menu", "فتح القائمة"],
  "menu.title": ["Menu", "القائمة"],
  "menu.hi": ["Où allons-nous ?", "إلى أين نذهب؟"],
  "nav.puzzle": ["Puzzle", "Puzzle"],
  "nav.stickers": ["Stickers", "Stickers"],
  "nav.ship": ["Livraison", "التوصيل"],
  "nav.contact": ["Contact", "اتصلوا بنا"],
  "common.back": ["Retour", "رجوع"],
  "common.close": ["Fermer", "إغلاق"],
  "common.optional": ["facultatif", "اختياري"],
  "common.edit": ["Modifier", "تعديل"],

  /* ---------- Accueil ---------- */
  "hero.photo": ["Sa photo", "صورته"],
  "hero.trust_cod": ["Paiement à la livraison", "الدفع عند الاستلام"],
  "home.stories_title": ["Choisissez son histoire", "اختاروا القصة"],
  "how.1.t": ["Choisissez son histoire", "اختاروا القصة"],
  "how.2.t": ["Envoyez ses photos", "أرسلوا الصور"],
  "how.3.t": ["Recevez son livre", "استلموا القصة"],
  "how.3.d": ["On vous montre le livre sur WhatsApp, on livre, vous payez à la réception.", "نريكم القصة على واتساب، نوصلها، وتدفعون عند الاستلام."],
  "home.kids_title": ["Histoires pour enfants", "قصص للأطفال"],
  "home.couples_title": ["Histoires pour couples", "قصص للأزواج"],
  "faq.1.q": ["Comment se passe le paiement ?", "كيف يتمّ الدفع؟"],
  "faq.1.a": ["Aucun paiement en ligne. On vous appelle pour confirmer, on vous montre le livre sur WhatsApp, et vous payez en espèces au livreur, à la réception.", "لا يوجد دفع عبر الإنترنت. نتصل بكم للتأكيد، نريكم القصة على واتساب، وتدفعون نقدًا لعون التوصيل عند الاستلام."],
  "faq.2.q": ["Quelles photos envoyer ?", "ما هي الصور التي أرسلها؟"],
  "faq.2.a": [
    "De 1 à 5 photos. La première de face, nette et bien éclairée ; si possible une de côté et une en entier. Sans lunettes de soleil, sans casquette, sans filtre. Des photos prises au téléphone sont parfaites.",
    "من صورة إلى 5 صور. الأولى من الأمام، واضحة ومضيئة، وإن أمكن واحدة من الجانب وواحدة لكامل الجسم. بدون نظارات شمسية، بدون قبعة، وبدون فلتر. صور بالهاتف تكفي تمامًا.",
  ],
  "faq.3.q": ["Combien de temps faut-il ?", "كم من الوقت يلزم؟"],
  "faq.3.a": ["Après notre appel, on dessine le livre, on vous le montre, puis on l'imprime et on vous l'envoie. Il est chez vous en 2 à 3 jours.", "بعد اتصالنا بكم، نرسم القصة ونريكم إياها، ثم نطبعها ونرسلها إليكم. تصلكم خلال 2 إلى 3 أيام."],
  "faq.4.q": ["Livrez-vous partout en Tunisie ?", "هل توصلون إلى كل أنحاء تونس؟"],
  "faq.4.a": [
    "Oui, dans les 24 gouvernorats, avec notre partenaire de livraison. Vous pouvez suivre votre commande sur la page Livraison.",
    "نعم، إلى الولايات الـ24 مع شريكنا في التوصيل. يمكنكم تتبّع طلبكم من صفحة التوصيل.",
  ],
  "faq.5.q": ["J'ai deux enfants, comment faire ?", "عندي طفلان، كيف أطلب لهما؟"],
  "faq.5.a": [
    "Commandez le premier livre, puis, avant de confirmer, appuyez sur « Ajouter un livre pour un autre enfant ». Chaque livre a ses photos et son prénom, et tout arrive dans la même commande.",
    "اطلبوا القصة الأولى، ثم اضغطوا قبل تأكيد الطلب على «إضافة قصة لطفل آخر». لكل قصة صورها واسمها، وكل شيء يصل في نفس الطلب.",
  ],
  "faq.6.q": ["Mes photos sont-elles protégées ?", "هل صوري محميّة؟"],
  "faq.6.a": [
    "Oui. Vos photos restent privées et servent uniquement à préparer votre commande.",
    "نعم. صوركم تبقى خاصّة، ولا تُستعمل إلا لإنجاز طلبكم.",
  ],
  "faq.7.q": ["Qu'est-ce que je reçois exactement ?", "ماذا أستلم بالضبط؟"],
  "faq.7.a": ["Un livre carré de 20 × 20 cm, sur papier épais : 20 pages à lire et à colorier, avec le vrai visage de votre enfant, et une couverture en couleur.", "قصة مربّعة 20 × 20 سم على ورق سميك: 20 صفحة للقراءة والتلوين بوجه طفلكم الحقيقي، وغلاف بالألوان."],
  "faq.9.q": ["Combien ça coûte ?", "كم السعر؟"],
  "faq.9.a": [
    "Nos livres coûtent {price}. La livraison coûte {fee} partout en Tunisie.",
    "سعر القصة {price}. التوصيل {fee} لكل أنحاء تونس.",
  ],
  "faq.9.free": ["Elle est offerte dès {free} d'achat.", "وهو مجاني ابتداءً من {free}."],
  "faq.9.custom": ["Une histoire sur mesure (couple, famille) commence à {custom}.", "والقصة حسب الطلب (للزوجين أو للعائلة) تبدأ من {custom}."],
  "faq.10.q": ["Est-ce que le dessin ressemble vraiment à mon enfant ?", "هل يشبه الرسم طفلي فعلًا؟"],
  "faq.10.a": [
    "Oui. On le dessine d'après sa photo : son visage, ses cheveux, ses lunettes, son sourire. C'est un dessin fin et détaillé, pas un personnage de dessin animé avec son prénom.",
    "نعم. نرسمه من صورته: وجهه، شعره، نظاراته، ابتسامته. رسم دقيق، غنيّ بالتفاصيل، وليس شخصية كرتونية باسمه.",
  ],
  "faq.11.q": ["C'est pour quel âge ?", "لأيّ عمر؟"],
  "faq.11.a": [
    "De 3 à 8 ans. Les petits écoutent l'histoire et colorient ; ceux qui savent lire la lisent seuls. Le texte est en français ou en arabe : vous choisissez quand on vous appelle.",
    "من 3 إلى 8 سنوات. الصغار يسمعون القصة ويلوّنون، ومن يعرف القراءة يقرؤها وحده. النص بالعربية أو بالفرنسية: تختارون عند اتصالنا بكم.",
  ],
  "faq.12.q": ["Faites-vous des histoires pour un couple ou une famille ?", "هل تصنعون قصصًا للزوجين أو للعائلة؟"],
  "faq.12.a": [
    "Oui, sur mesure. Vous laissez votre numéro sur la page « Sur mesure », on vous appelle, on écrit votre histoire et on vous dessine avec vos vrais visages.",
    "نعم، حسب الطلب. اتركوا رقمكم في صفحة «حسب الطلب»، نتصل بكم، نكتب قصتكم ونرسمكم بوجوهكم الحقيقية.",
  ],
  "faq.title": ["Questions fréquentes", "أسئلة شائعة"],
  "seo.faq_title": ["Prix, délais, photo : vos questions", "السعر والمدّة والصورة: أسئلتكم"],
  "seo.faq_desc": [
    "Prix, délai, paiement à la livraison, quelle photo envoyer, voir le livre avant l'impression : toutes les réponses sur les livres personnalisés Layeli Dreams.",
    "السعر، المدّة، الدفع عند الاستلام، الصورة المناسبة ورؤية القصة قبل الطباعة: كل الأجوبة حول قصص Layeli Dreams.",
  ],
  "faq.8.q": ["Est-ce que je vois le livre avant l'impression ?", "هل أرى القصة قبل الطباعة؟"],
  "faq.8.a": ["Oui. Avant d'imprimer, on vous le montre sur WhatsApp, avec le visage de votre enfant. Rien n'est imprimé sans votre « OK ».", "نعم. قبل الطباعة نريكم القصة على واتساب، بوجه طفلكم. لا نطبع شيئًا قبل موافقتكم."],

  /* ---------- Catalogue ---------- */
  "card.cover_alt": ["Couverture : {title}", "غلاف: {title}"],
  "card.choose": ["Choisir", "اختاروا"],
  "cat.all_title": ["Toutes nos histoires", "كل قصصنا"],
  "cat.filter": ["Filtrer les histoires", "تصفية القصص"],
  "flt.clear": ["Effacer", "مسح"],
  "cat.themes": ["Choisir un thème", "اختاروا الموضوع"],
  "cat.lead": ["Son vrai visage et son prénom dans chaque histoire.", "وجهه الحقيقي واسمه في كل قصة."],
  "cat.lead_girls": ["Son vrai visage et son prénom dans chaque histoire.", "وجهها الحقيقي واسمها في كل قصة."],
  "cat.name": ["Écrivez son prénom", "اكتبوا اسم طفلكم"],
  "cat.name_clear": ["Effacer le prénom", "مسح الاسم"],
  "cat.see_all": ["Voir les {n} histoires", "عرض كل القصص ({n})"],
  "cat.other": ["Une autre idée ? On l'écrit pour vous.", "فكرة أخرى؟ نكتبها لكم."],
  "cat.none": ["Pas encore d'histoire ici.", "لا توجد قصة هنا بعد."],
  "cat.tab_all": ["Toutes", "الكل"],
  "cat.tab_boys": ["Garçons", "أولاد"],
  "cat.tab_girls": ["Filles", "بنات"],

  /* ---------- Page histoire ---------- */
  "story.for_couples": ["Pour couples", "للأزواج"],
  "story.for_boy": ["Pour un garçon", "لولد"],
  "story.for_girl": ["Pour une fille", "لبنت"],
  "pv.open": ["Voir l'histoire", "شوفوا الحكاية"],
  "pv.order": ["Commander", "اطلبوا"],
  "pv.from_photo": ["Dessiné d'après sa photo", "مرسوم من صورته"],
  "pv.wait": ["La page arrive…", "الصفحة قادمة…"],
  "pv.pull": ["Tirez la page pour la tourner", "اسحبوا الصفحة لتقليبها"],
  "story.pages": ["{n} pages à colorier · carré\u00A020 × 20 cm", "{n} صفحة للتلوين · مربّعة\u00A020 × 20 سم"],
  "book.cover_for": ["pour", "[البطل|البطلة]"],

  /* ---- Pages simples : une page = un but (22/12/2026) ---- */
  "story.when_new": ["Dessinée pour votre enfant : on vous appelle pour fixer la date · paiement à la livraison", "نرسمها خصيصًا لطفلكم: نتصل بكم لتحديد موعد التوصيل · الدفع عند الاستلام"],
  "story.when": ["Chez vous en 2 à 3 jours · paiement à la livraison", "تصلكم خلال 2 إلى 3 أيام · الدفع عند الاستلام"],
  "go.order": ["Commander", "اطلبوا الآن"],
  "go.photo_hint": ["De 1 à {n} photos", "من صورة إلى {n} صور"],
  "cu.for": ["pour", "إلى"],
  "cu.from": ["dès {price}", "من {price}"],
  "cu.card": ["Histoire sur mesure", "قصة حسب الطلب"],
  "cu.alt": ["La photo d'un couple, et le livre dessiné d'après elle", "صورة زوجين، والقصة المرسومة منها"],
  "cu.say": ["Amour, famille, papi et mamie… On l'écrit et on dessine vos vrais visages.", "قصة حبّ، قصة عائلة، قصة الجدّ والجدّة… احكوها لنا، ونحن نكتبها ونرسمكم بوجوهكم الحقيقية."],
  "cu.cta": ["Raconter mon histoire", "احكوا لنا قصتكم"],
  "cu.title": ["Racontez-nous votre histoire", "احكوا لنا قصتكم"],
  "cu.text": ["On vous appelle, puis on l'écrit et on la dessine pour vous.", "نتصل بكم، ثم نكتبها ونرسمها لكم."],
  "cu.wa": ["ou écrivez-nous sur WhatsApp", "أو راسلونا على واتساب"],
  "dl.fee_line": ["{price} partout en Tunisie", "{price} لكل أنحاء تونس"],
  "dl.free_line": ["offerte dès {price}", "مجاني ابتداءً من {price}"],
  "th.call": ["On vous appelle au {phone} pour confirmer.", "نتصل بكم على {phone} للتأكيد."],
  "th.call_no": ["On vous appelle très vite pour confirmer.", "نتصل بكم قريبًا للتأكيد."],
  /* ---- Puzzle photo ---- */
  "pz.nav": ["Puzzle photo", "Puzzle بصورتكم"],
  "pz.title": ["Votre photo en puzzle", "صورتكم تصبح Puzzle"],
  "pz.pieces": ["120 pièces", "120 قطعة"],
  "pz.specs": ["120 pièces · 20 × 29 cm, dans sa boîte\nChez vous en 2 à 3 jours · paiement à la livraison", "120 قطعة · 20 × 29 سم، في علبته\nيصلكم خلال 2 إلى 3 أيام · الدفع عند الاستلام"],
  "pz.choose": ["Choisir ma photo", "اختاروا صورتكم"],
  "pz.card_say": ["Votre plus belle photo devient un vrai puzzle de 120 pièces, 20 × 29 cm, dans\u00A0sa\u00A0boîte.", "أجمل صورة عندكم تصبح Puzzle حقيقيًا من 120 قطعة، 20 × 29 سم، في\u00A0علبته."],
  "pz.say": ["Votre plus belle photo devient un vrai puzzle, à faire en famille.", "أجمل صورة عندكم تصبح Puzzle حقيقيًا، تركّبونه مع العائلة."],
  "pz.yours_alt": ["Votre photo, découpée en puzzle", "صورتكم مقطّعة إلى Puzzle"],
  "pz.yours": ["Et voilà votre puzzle !", "صورتكم أصبحت Puzzle!"],
  "pz.frame": ["Cadrer", "ضبط الصورة"],
  "pz.frame_less": ["Montrer plus le haut ou la gauche de la photo", "إظهار أعلى الصورة أو يسارها أكثر"],
  "pz.frame_more": ["Montrer plus le bas ou la droite de la photo", "إظهار أسفل الصورة أو يمينها أكثر"],
  "pz.name": ["Un prénom sur la boîte ?", "اسم على العلبة؟"],
  "pz.small": ["Cette photo est petite : elle risque d'être floue une fois imprimée. Si vous avez l'originale, prenez-la.", "هذه الصورة صغيرة: قد تبدو غير واضحة بعد الطباعة. إن كانت عندكم الصورة الأصلية فاختاروها."],
  "pz.no_preview": ["Photo bien reçue ! On vous montre le puzzle sur WhatsApp avant d'imprimer.", "وصلتنا الصورة! نريكم الـ Puzzle على واتساب قبل الطباعة."],
  "pz.uploading": ["Envoi de la photo…", "جارٍ إرسال الصورة…"],
  "pz.change": ["Changer la photo", "تغيير الصورة"],
  "pz.retry": ["Renvoyer la photo", "إعادة إرسال الصورة"],
  "pz.edit_title": ["Modifier votre puzzle", "تعديل الـ Puzzle"],
  "pz.shot_1": ["Un puzzle presque fini, fait d'une photo de famille à la plage, avec sa boîte", "Puzzle شبه مكتمل من صورة عائلة على البحر، ومعه علبته"],
  /* ---- Pack de stickers ---- */
  "st.nav": ["Pack de stickers", "Stickers بصوركم"],
  "st.title": ["Vos photos en stickers", "صوركم تصبح Stickers"],
  "st.pieces": ["12 stickers", "12 Stickers"],
  "st.say": ["Vos photos et vos mots, à coller partout.", "صوركم وكلماتكم، ألصقوها أينما تحبّون."],
  "st.card_say": ["Amoureux, amis, beaux moments : vos photos et vos mots deviennent 12 stickers, à\u00A0coller partout.", "للعشّاق، للأصحاب، ولأجمل اللحظات: صوركم وكلماتكم تصبح 12 Stickers تلصقونها أينما\u00A0تحبّون."],
  "st.cta": ["Créer mon pack", "اصنعوا الـ Stickers"],
  "st.specs": ["12 stickers découpés · aperçu sur WhatsApp avant d'imprimer\nChez vous en 2 à 3 jours · paiement à la livraison", "12 Stickers مقصوصة · معاينة على واتساب قبل الطباعة\nتصلكم خلال 2 إلى 3 أيام · الدفع عند الاستلام"],
  "st.who": ["C'est pour qui ?", "لمن هذه الـ Stickers؟"],
  "st.love": ["Amoureux", "للعشّاق"],
  "st.friends": ["Amis", "للأصحاب"],
  "st.moments": ["Moments", "للّحظات"],
  "st.photos": ["Vos photos", "صوركم"],
  "st.photo_add": ["Ajouter vos photos", "أضيفوا صوركم"],
  "st.words": ["Des mots à écrire dessus ?", "كلمات نكتبها عليها؟"],
  "st.words_love": ["Yasmine & Karim, 14.02.2024", "ياسمين وكريم، 14.02.2024"],
  "st.words_friends": ["Les inséparables, Sfax 2026", "أصحاب العمر، صفاقس 2026"],
  "st.words_moments": ["Été 2026, notre bac, 30 ans", "صيف 2026، الباكالوريا، 30 سنة"],
  "st.shot_love": ["Des stickers découpés, faits avec les photos d'un couple", "Stickers مقصوصة من صور زوجين"],
  "st.shot_friends": ["Des stickers découpés, faits avec les photos d'un groupe d'amis", "Stickers مقصوصة من صور أصحاب"],
  "st.shot_moments": ["Des stickers découpés, faits avec les photos d'un voyage et d'un anniversaire", "Stickers مقصوصة من صور سفر وعيد ميلاد"],
  "err.st_photo": ["Ajoutez au moins une photo.", "أضيفوا صورة واحدة على الأقل."],
  "custom.nav": ["Sur mesure", "حسب الطلب"],
  "custom.title": ["Votre histoire sur mesure", "قصتكم حسب الطلب"],
  "custom.from": ["Dès {price}", "من {price}"],

  "sm.name": ["Votre prénom", "اسمكم"],
  "sm.name_ph": ["Ex. : Sarra", "مثال: سارة"],
  "sm.phone": ["Votre numéro de téléphone", "رقم هاتفكم"],
  "sm.btn_call": ["Appelez-moi", "اتصلوا بي"],
  "sm.done_title": ["C'est noté !", "وصلنا طلبكم!"],
  "sm.done_call": ["On vous appelle très vite au {phone} pour parler de votre histoire.", "سنتصل بكم قريبًا جدًا على الرقم {phone} للحديث عن قصتكم."],
  "err.sm_who": ["Choisissez pour qui est l'histoire", "اختاروا لمن هذه القصة"],

  /* ---------- Lecture de l'histoire ---------- */
  "reader.prev": ["Page précédente", "الصفحة السابقة"],
  "reader.next": ["Page suivante", "الصفحة التالية"],
  "reader.default_boy": ["Adam", "آدم"],
  "reader.default_girl": ["Lina", "لينا"],
  "reader.default_p1": ["Yasmine", "ياسمين"],
  "reader.default_p2": ["Karim", "كريم"],

  /* ---------- Assistant de création ---------- */
  "wz.name_label_kid": ["Prénom de votre enfant", "اسم [طفلكم|طفلتكم]"],
  "wz.name1_label": ["Votre prénom", "اسمكم"],
  "wz.name1_ph": ["Ex : Yasmine", "مثال: ياسمين"],
  "wz.name2_label": ["Le prénom de votre moitié", "اسم شريك الحياة"],
  "wz.name2_ph": ["Ex : Karim", "مثال: كريم"],
  "wz.photo_of": ["Photos de {name}", "صور {name}"],
  "wz.photo_add": ["Ajouter ses photos", "أضيفوا الصور"],
  "wz.photo_more": ["Une autre", "صورة أخرى"],
  "wz.photo_remove": ["Retirer cette photo", "حذف هذه الصورة"],
  "wz.photo_angles": ["Ajoutez-en une de côté et une en entier : le dessin sera encore plus ressemblant.", "أضيفوا صورة من الجانب وصورة لكامل الجسم، ليكون الشبه أكبر."],
  "wz.photo_uploading": ["Envoi des photos…", "جارٍ إرسال الصور…"],
  "wz.photo_count": ["{n} photos ajoutées", "أُضيفت {n} صور"],
  "wz.photo_count_one": ["1 photo ajoutée", "أُضيفت صورة واحدة"],
  "wz.photo_count_two": ["2 photos ajoutées", "أُضيفت صورتان"],
  /* le mot des parents, sur la dernière page du livre */
  "wz.words": ["Votre mot pour [lui|elle] à la fin du livre", "كلمتكم [له|لها] في آخر صفحة"],
  "wz.words_ph": ["Ex. : {name}, tu es notre plus belle histoire. On t'aime très fort.", "مثال: {name}، [أنت|أنتِ] أجمل قصة في حياتنا. [نحبّك|نحبّكِ] كثيرًا."],
  "wz.words_note": ["Si vous n'écrivez rien, on écrit un joli mot pour vous.", "إن لم تكتبوا شيئًا، نكتب لكم نحن كلمة جميلة."],
  "fm.name_ph": ["Ex. : {name}", "مثال: {name}"],
  "fm.photo_label": ["Ses photos", "صور [طفلكم|طفلتكم]"],
  "fm.photo_two": ["Vos photos, à tous les deux", "صوركما"],

  /* les exemples de photos : oui / non */
  "pg.yes": ["Oui", "نعم"],
  "pg.no": ["Non", "لا"],
  "pg.face": ["De face", "من الأمام"],
  "pg.side": ["De côté", "من الجانب"],
  "pg.body": ["En entier", "كامل الجسم"],
  "pg.blurry": ["Flou", "غير واضحة"],
  "pg.glasses": ["Caché", "وجه مخفي"],
  "pg.dark": ["Sombre", "مظلمة"],
  "pg.far": ["De loin", "بعيدة"],
  /* une photo ajoutée qui gênerait le dessin (on prévient, on n'empêche rien) */
  "pn.blurry": ["Une photo semble floue. Si vous en avez une plus nette, ajoutez-la.", "إحدى الصور تبدو غير واضحة. إن كانت عندكم صورة أوضح، أضيفوها."],
  "pn.dark": ["Une photo semble sombre. Si vous en avez une plus claire, ajoutez-la.", "إحدى الصور تبدو مظلمة. إن كانت عندكم صورة أكثر إضاءة، أضيفوها."],
  "pn.small": ["Une photo est très petite. Si vous avez l'originale, ajoutez-la.", "إحدى الصور صغيرة جدًا. إن كانت عندكم الصورة الأصلية، أضيفوها."],

  "wz.save": ["Enregistrer les modifications", "حفظ التعديلات"],

  /* ---------- Erreurs (toujours dire où et quoi) ---------- */
  "err.name_kid": ["Écrivez le prénom de votre enfant ici", "اكتبوا الاسم هنا"],
  "err.name1": ["Écrivez votre prénom ici", "اكتبوا اسمكم هنا"],
  "err.name2": ["Écrivez le prénom de votre moitié ici", "اكتبوا اسم الشريك هنا"],
  "err.photo_of": ["Ajoutez au moins une photo de {name}", "أضيفوا صورة واحدة على الأقل لـ{name}"],
  "err.photo": ["Ajoutez au moins une photo", "أضيفوا صورة واحدة على الأقل"],
  "err.photo_two": ["Ajoutez une photo de chacun de vous deux", "أضيفوا صورة لكل واحد منكما"],
  "err.photo_min": ["Il faut {n} photos pour cette histoire", "هذه القصة تحتاج {n} صور"],
  "err.photo_max": ["{n} photos au maximum", "{n} صور على الأكثر"],
  "err.not_image": ["Ce fichier n'est pas une photo. Choisissez une image.", "هذا الملف ليس صورة. اختاروا صورة."],
  "err.photo_bad": ["Cette photo ne s'ouvre pas. Choisissez-en une autre.", "هذه الصورة لا تُفتح. اختاروا صورة أخرى."],
  "err.upload_failed": ["L'envoi a échoué. Vérifiez votre connexion et réessayez.", "فشل الإرسال. تحقّقوا من الاتصال وأعيدوا المحاولة."],
  "err.too_big": ["Cette photo est trop lourde. Faites-en une capture d'écran et choisissez la capture.", "هذه الصورة كبيرة جدًا. خذوا لها لقطة شاشة واختاروا اللقطة."],
  "err.bad_format": ["Format non accepté. Choisissez une photo JPG, PNG ou HEIC.", "صيغة غير مقبولة. اختاروا صورة JPG أو PNG أو HEIC."],
  "err.too_many": ["Trop d'envois. Réessayez dans quelques minutes.", "محاولات كثيرة. أعيدوا المحاولة بعد بضع دقائق."],
  "err.customerName": ["Écrivez votre prénom et votre nom ici", "اكتبوا الاسم واللقب هنا"],
  "err.phone": ["Le numéro doit avoir 8 chiffres, par exemple 22 123 456", "يجب أن يتكوّن الرقم من 8 أرقام، مثال: ⁦22 123 456⁩"],
  "err.phone2": ["Ce 2e numéro n'est pas valide (8 chiffres)", "الرقم الثاني غير صالح (8 أرقام)"],
  "err.email": ["Cet email n'est pas valide", "البريد الإلكتروني غير صالح"],
  "err.governorate": ["Choisissez votre gouvernorat ici", "اختاروا ولايتكم هنا"],
  "err.city": ["Écrivez votre ville ici", "اكتبوا مدينتكم هنا"],
  "err.address": ["Écrivez votre adresse ici (rue, quartier…)", "اكتبوا عنوانكم هنا (النهج، الحي…)"],
  "err.body": ["Écrivez votre message ici", "اكتبوا رسالتكم هنا"],
  "err.name": ["Écrivez votre nom ici", "اكتبوا اسمكم هنا"],
  "err.cart_empty": ["Votre panier est vide.", "سلّتكم فارغة."],
  "err.cart_reload": ["Votre panier n'a pas pu être lu. Rechargez la page.", "تعذّرت قراءة السلة. أعيدوا تحميل الصفحة."],
  "err.item_invalid": ["Un article du panier est incomplet. Appuyez sur « Modifier ».", "أحد المنتجات في السلة غير مكتمل. اضغطوا على «تعديل»."],
  "err.story_unavailable": ["« {title} » n'est plus disponible. Retirez-le du panier.", "لم نعد نوفّر «{title}». احذفوا هذا المنتج من السلة."],
  "err.photo_missing_item": ["Il manque une photo pour « {title} ». Appuyez sur « Modifier ».", "تنقص صورة في «{title}». اضغطوا على «تعديل»."],
  "err.partner_missing_item": ["Il manque le 2e prénom pour « {title} ». Appuyez sur « Modifier ».", "ينقص الاسم الثاني في «{title}». اضغطوا على «تعديل»."],
  "err.photo_dup": ["Une photo est utilisée deux fois. Retirez l'article en double.", "صورة مستعملة مرّتين. احذفوا المنتج المكرّر."],
  "err.photo_lost": ["Une photo n'a pas été retrouvée. Appuyez sur « Modifier » et remettez la photo.", "لم نجد إحدى الصور. اضغطوا على «تعديل» وأعيدوا إضافة الصورة."],
  "err.rate": ["Trop de tentatives. Réessayez dans quelques minutes, ou écrivez-nous sur Instagram.", "محاولات كثيرة. أعيدوا المحاولة بعد بضع دقائق، أو راسلونا على إنستغرام."],
  "err.price_changed": ["Le prix vient de changer. Voici le nouveau total : confirmez à nouveau.", "تغيّر السعر منذ قليل. هذا هو المجموع الجديد، أكّدوا من جديد."],
  "err.again": ["La page vient d'être mise à jour. Appuyez encore une fois.", "تمّ تحديث الصفحة للتوّ. اضغطوا مرة أخرى."],
  "err.network": ["Pas de réponse. Appuyez encore une fois. Si ça recommence, rechargez la page.", "لا يوجد ردّ. اضغطوا مرة أخرى. وإن تكرّر ذلك، أعيدوا تحميل الصفحة."],
  "err.generic": ["Un problème est survenu. Réessayez.", "حدث خطأ. أعيدوا المحاولة."],
  "err.track_code": ["Écrivez le numéro reçu, par exemple LD-7K3QX9", "اكتبوا رقم الطلب كما وصلكم، مثال: ⁦LD-7K3QX9⁩"],
  "err.track_notfound": ["Aucune commande avec ce numéro et ce téléphone. Vérifiez les deux.", "لم نجد طلبًا بهذه المعلومات. تحقّقوا من رقم الطلب ورقم الهاتف."],

  /* ---------- Panier ---------- */
  "cart.open_aria": ["Ouvrir le panier ({n})", "فتح السلة ({n})"],
  "cart.for": ["Pour {name}", "لـ{name}"],
  "cart.empty_title": ["Votre panier est vide", "سلّتكم فارغة"],
  "cart.empty_text": ["Choisissez une histoire, puis ajoutez ses photos et son prénom.", "اختاروا قصة ثم أضيفوا الصور والاسم."],
  "cart.see_stories": ["Voir les histoires", "شاهدوا القصص"],
  "cart.remove": ["Retirer", "حذف"],
  "cart.remove_confirm": ["Retirer le livre de {name} du panier ?", "حذف قصة {name} من السلة؟"],
  "cart.remove_puzzle": ["Retirer ce puzzle du panier ?", "حذف هذا الـ Puzzle من السلة؟"],
  "cart.remove_stickers": ["Retirer ce pack du panier ?", "حذف هذه الـ Stickers من السلة؟"],
  "cart.add_another": ["Ajouter un livre pour un autre enfant", "إضافة قصة لطفل آخر"],
  "cart.add_first": ["Ajouter un livre pour votre enfant", "إضافة قصة لطفلكم"],
  "cart.delivery": ["Livraison", "التوصيل"],
  "cart.free": ["Gratuite", "مجاني"],
  "cart.total": ["Total", "المجموع"],
  "cart.free_left": ["Plus que {price} pour la livraison gratuite", "بقي {price} للحصول على توصيل مجاني"],
  "cart.checkout": ["Commander", "إتمام الطلب"],
  "cart.count": ["{n} articles", "{n} منتجات"],
  "cart.count_one": ["1 article", "منتج واحد"],
  "cart.count_two": ["2 articles", "منتجان"],

  /* ---------- Commande ---------- */
  "co.title": ["Votre commande", "طلبكم"],
  "co.name": ["Prénom et nom", "الاسم واللقب"],
  "co.name_ph": ["Ex. : Sarra Ben Ali", "مثال: سارة بن علي"],
  "co.phone": ["Votre numéro de téléphone", "رقم هاتفكم"],
  "co.gov": ["Gouvernorat", "الولاية"],
  "co.address": ["Adresse complète", "العنوان الكامل"],
  "co.address_ph": ["Rue, numéro, un repère", "النهج، الرقم، علامة قريبة"],
  "co.gov_choose_short": ["Choisir", "اختاروا"],
  "co.city_short": ["Ville", "المدينة"],
  "co.city_ph_short": ["Ex. : Sfax", "مثال: صفاقس"],
  "co.slow": ["Le réseau est lent. Si rien ne bouge, rechargez la page : tout est gardé, et rien ne part deux fois.", "الشبكة بطيئة. إن لم يتغيّر شيء، أعيدوا تحميل الصفحة: كل شيء محفوظ، ولن يُرسل الطلب مرّتين."],
  "co.mini_1": ["On vous appelle", "نتصل بكم"],
  "co.mini_2": ["Aperçu WhatsApp", "معاينة على واتساب"],
  "co.mini_3": ["Paiement à la livraison", "الدفع عند الاستلام"],
  "co.submit": ["Confirmer · {price}", "تأكيد الطلب · {price}"],
  "co.with_fee": ["avec la livraison ({price})", "مع التوصيل ({price})"],
  "co.with_free": ["livraison offerte", "التوصيل مجاني"],
  "co.sending": ["Envoi de votre commande…", "جارٍ إرسال طلبكم…"],
  "co.missing": ["Il manque {n} informations : appuyez ici", "تنقص {n} معلومات: اضغطوا هنا"],
  "co.missing_one": ["Il manque 1 information : appuyez ici", "تنقص معلومة واحدة: اضغطوا هنا"],
  "co.missing_two": ["Il manque 2 informations : appuyez ici", "تنقص معلومتان: اضغطوا هنا"],

  /* ---------- Merci ---------- */
  "th.title": ["Merci, c'est commandé !", "شكرًا، تمّ الطلب!"],
  "th.code": ["Votre numéro de commande", "رقم طلبكم"],
  "th.track": ["Suivre ma commande", "تتبّعوا طلبكم"],
  "copy.aria": ["Copier le numéro {code}", "نسخ رقم الطلب {code}"],

  /* ---------- Livraison / suivi ---------- */
  "dl.title": ["Livraison et suivi", "التوصيل والتتبّع"],
  "dl.free": ["Livraison gratuite", "توصيل مجاني"],
  "tr.title": ["Suivre ma commande", "تتبّعوا طلبكم"],
  "tr.code": ["Numéro de commande", "رقم الطلب"],
  "tr.phone": ["Votre numéro de téléphone", "رقم هاتفكم"],
  "tr.submit": ["Voir où en est ma commande", "تتبّع الطلب"],
  "tr.order": ["Commande", "الطلب"],
  "tr.courier": ["Livreur", "شركة التوصيل"],
  "tr.tracking": ["N° de suivi : {n}", "رقم التتبّع: {n}"],
  "tr.courier_status": ["Statut livreur : {s}", "حالة التوصيل: {s}"],
  "tr.open_courier": ["Suivre chez le livreur", "التتبّع لدى شركة التوصيل"],
  "status.new": ["Commande reçue", "تمّ استلام الطلب"],
  "status.confirmed": ["Confirmée", "مؤكَّد"],
  "status.preview": ["Aperçu sur WhatsApp", "معاينة على واتساب"],
  "status.in_production": ["En impression", "قيد الطباعة"],
  "status.ready": ["Prête à expédier", "جاهز للشحن"],
  "status.shipped": ["Chez le livreur", "عند عون التوصيل"],
  "status.delivered": ["Livrée", "تمّ التسليم"],
  "status.cancelled": ["Annulée", "ملغى"],
  "stext.new": ["Commande reçue. On vous appelle pour confirmer.", "تمّ استلام الطلب. سنتصل بكم للتأكيد."],
  "stext.confirmed": ["Commande confirmée. On prépare votre aperçu.", "تمّ تأكيد الطلب. نحضّر المعاينة."],
  "stext.preview": ["L'aperçu vous a été envoyé sur WhatsApp. Dès que vous répondez « OK », on imprime.", "أرسلنا لكم المعاينة على واتساب. بمجرّد موافقتكم نبدأ الطباعة."],
  "stext.in_production": ["On imprime votre commande.", "نطبع طلبكم الآن."],
  "stext.ready": ["Votre commande est prête et attend le livreur.", "طلبكم جاهز وينتظر عون التوصيل."],
  "stext.shipped": ["Votre colis est chez le livreur, en route vers vous.", "طردكم عند عون التوصيل وهو في الطريق إليكم."],
  "stext.delivered": ["Votre commande est livrée. Merci et à bientôt !", "تمّ التسليم. شكرًا وإلى اللقاء!"],
  "stext.cancelled": ["Cette commande a été annulée.", "تمّ إلغاء هذا الطلب."],

  /* ---------- Contact ---------- */
  "ct.title": ["On est là pour vous", "نحن هنا من أجلكم"],
  "ct.text": ["Une question, une idée de cadeau ? Écrivez‑nous, on vous rappelle.", "سؤال أو فكرة هدية؟ اكتبوا لنا وسنتصل بكم."],
  "ct.fast": ["Plus rapide :", "الأسرع:"],
  "ct.to": ["Pour", "إلى"],
  "ct.city": ["Sfax, Tunisie", "صفاقس، تونس"],
  "ct.message_ph": ["Bonjour ! J'ai une question…", "مرحبًا! عندي سؤال…"],
  "ct.again": ["Voir les histoires", "شاهدوا القصص"],
  "ct.name": ["Votre nom", "اسمكم"],
  "ct.phone": ["Votre numéro de téléphone", "رقم هاتفكم"],
  "ct.message": ["Votre message", "رسالتكم"],
  "ct.send": ["Envoyer", "إرسال"],
  "ct.sent_title": ["Message envoyé", "تمّ إرسال الرسالة"],
  "ct.sent_text": ["Merci ! On vous rappelle très vite.", "شكرًا! سنتصل بكم قريبًا."],
  "contact.wa": ["WhatsApp", "واتساب"],
  "contact.call": ["Appeler", "اتصال"],
  "contact.ig": ["Instagram", "إنستغرام"],
  "contact.fb": ["Facebook", "فيسبوك"],
  "contact.write": ["Nous écrire", "راسلونا"],
  "contact.wa_text": ["Bonjour Layeli Dreams 👋 J'ai une question :", "مرحبًا Layeli Dreams 👋 عندي سؤال:"],
  "fab.open": ["Nous contacter", "تواصلوا معنا"],

  /* ---------- Pied de page ---------- */
  "ft.privacy": ["Vos photos restent privées et ne servent qu'à votre commande.", "صوركم تبقى خاصّة ولا تُستعمل إلا لإنجاز طلبكم."],

  /* ---------- 404 ---------- */
  "nf.title": ["Cette page s'est endormie…", "هذه الصفحة نامت…"],
  "nf.text": ["Elle n'existe pas ou a été déplacée.", "إنها غير موجودة أو تمّ نقلها."],
  "nf.home": ["Retour à l'accueil", "العودة إلى الرئيسية"],

  /* ---------- Référencement (Google, Bing, IA) ---------- */
  "seo.home_title": ["Livre enfant personnalisé avec sa photo, Tunisie | Layeli Dreams", "قصة باسم طفلكم وصورته · تونس | Layeli Dreams"],
  "seo.home_desc": [
    "Un livre à lire et à colorier où votre enfant est le héros, avec son vrai visage et son prénom. Livré partout en Tunisie, paiement à la livraison.",
    "قصة للقراءة والتلوين بطلها طفلكم، بوجهه الحقيقي واسمه. أرسلوا صورة ونحن نصنع القصة. توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.keywords": [
    "livre personnalisé Tunisie, livre personnalisé enfant, livre de coloriage personnalisé, coloriage avec photo, cadeau personnalisé Tunisie, cadeau enfant Tunisie, cadeau anniversaire enfant, histoire personnalisée, livre avec prénom, cadeau couple personnalisé, cadeau naissance, Sfax, Tunis",
    "قصة مخصصة للأطفال, قصة تلوين مخصصة, قصة باسم طفلك, هدية مخصصة تونس, هدية عيد ميلاد طفل, هدية للزوجين, هدية ولادة, قصة بصورة طفلك, صفاقس, تونس",
  ],
  "seo.boys_title": ["Livre personnalisé pour garçon", "قصة مخصصة لولد"],
  "seo.girls_title": ["Livre personnalisé pour fille", "قصة مخصصة لبنت"],
  "seo.boys_desc": [
    "Un voyage vers la Lune, un petit dragon qui apprend à voler… Votre garçon est le héros, avec son vrai visage, puis il colorie son livre. Livré partout en Tunisie.",
    "رحلة إلى القمر، تنّين صغير يتعلّم الطيران… ولدكم هو البطل بوجهه الحقيقي، ثم يلوّن قصته بنفسه. توصيل إلى كل أنحاء تونس.",
  ],
  "seo.girls_desc": [
    "Votre fille est l'héroïne de l'histoire, avec son vrai visage et son prénom, puis elle colorie son livre. Livré partout en Tunisie, paiement à la livraison.",
    "بنتكم هي بطلة القصة، بوجهها الحقيقي واسمها، ثم تلوّن قصتها بنفسها. توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.custom_desc": [
    "Couple, famille, enfant, ami : racontez-nous, on écrit votre histoire et on vous dessine avec vos vrais visages. Livré partout en Tunisie.",
    "للزوجين، للعائلة، لطفل أو لصديق: احكوا لنا قصتكم، نكتبها ونرسمكم بوجوهكم الحقيقية. توصيل إلى كل أنحاء تونس.",
  ],
  "seo.delivery_desc": [
    "Chez vous en 2 à 3 jours, dans les 24 gouvernorats. Paiement en espèces à la réception. Suivez votre commande avec son numéro et votre téléphone.",
    "تصلكم خلال 2 إلى 3 أيام، في كل ولايات تونس. الدفع نقدًا عند الاستلام. تابعوا طلبكم برقم الطلب ورقم هاتفكم.",
  ],
  "seo.couples_title": ["Cadeau couple personnalisé : votre histoire d'amour en livre", "هدية مخصصة للزوجين: قصة حبكم مرسومة ومطبوعة"],
  "seo.couples_desc": [
    "Votre rencontre, votre mariage, un bébé qui arrive… racontés dans un livre illustré avec vos vrais visages. Un cadeau unique, livré partout en Tunisie, paiement à la livraison.",
    "تعارفكما، زواجكما، مولود في الطريق… في قصة مرسومة بوجهيكما الحقيقيين. هدية لا مثيل لها، توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.all_desc": [
    "Un voyage vers la Lune ou un petit dragon qui apprend à voler : un livre à lire et à colorier, avec le vrai visage de votre enfant. Paiement à la livraison.",
    "رحلة إلى القمر أو تنّين صغير يتعلّم الطيران: قصة للقراءة والتلوين بوجه طفلكم الحقيقي. توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.story_title_kids": ["{title} · livre personnalisé", "{title} · قصة مخصصة"],
  "seo.story_title_couples": ["{title} · livre personnalisé pour couple", "{title} · قصة مخصصة للزوجين"],
  "seo.story_desc_kids": [
    "{tagline} À lire et à colorier, avec son vrai visage. {price}, paiement à la livraison partout en Tunisie.",
    "{tagline} قصة للقراءة والتلوين، [بوجهه|بوجهها] الحقيقي. {price}، توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.story_desc_couples": [
    "{tagline} Votre histoire en livre illustré, avec vos vrais visages. {price}, livraison partout en Tunisie, paiement à la livraison.",
    "{tagline} قصتكما مرسومة بوجهيكما الحقيقيين. {price}، توصيل إلى كل أنحاء تونس والدفع عند الاستلام.",
  ],
  "seo.puzzle_title": ["Puzzle photo personnalisé en Tunisie · 120 pièces", "Puzzle بصورتكم · 120 قطعة · تونس"],
  "seo.puzzle_desc": ["Votre photo en puzzle de 120 pièces (20 × 29 cm), dans sa boîte. Aperçu en direct, livraison partout en Tunisie, paiement à la livraison.", "صورتكم تصبح Puzzle من 120 قطعة (20 × 29 سم) في علبته. معاينة مباشرة، توصيل إلى كل تونس، والدفع عند الاستلام."],
  "seo.stickers_title": ["Stickers personnalisés avec vos photos, Tunisie", "Stickers بصوركم · تونس"],
  "seo.stickers_desc": ["Un pack de 12 stickers découpés, faits avec vos photos et vos mots : amoureux, amis, beaux moments. Livraison partout en Tunisie, paiement à la livraison.", "12 Stickers مقصوصة بصوركم وكلماتكم: للعشّاق، للأصحاب، ولأجمل اللحظات. توصيل إلى كل تونس والدفع عند الاستلام."],
  "seo.custom_title": ["Histoire sur mesure : votre livre à vous", "قصة حسب الطلب: مكتوبة ومرسومة لكم"],
  "seo.contact_desc": [
    "Une question ? Écrivez-nous sur Instagram, Facebook ou laissez un message. On vous rappelle.",
    "عندكم سؤال؟ راسلونا على إنستغرام أو فيسبوك، أو اتركوا رسالة وسنتصل بكم.",
  ],
  "seo.home": ["Accueil", "الرئيسية"],
  /* ---------- Accueil : les tuiles ---------- */
  "ln.make": ["Créer son livre", "اطلبوا قصة طفلكم"],
  "l1.w1": ["Votre enfant, héros de son livre", "طفلكم بطل قصته"],
  "l1.alt_page": ["La page du livre : Adam en astronaute, dessiné d'après sa photo", "صفحة القصة: آدم رائد فضاء، مرسوم من صورته"],
  "l1.alt_photo": ["La photo d'Adam", "صورة آدم"],
  "l5.title": ["Un livre avec le vrai visage de votre enfant", "قصة بوجه طفلكم الحقيقي"],
  "l5.drag": ["Glissez pour voir", "اسحبوا لتروا الفرق"],
  "l5.photo": ["Sa photo", "صورته"],
  "l5.draw": ["Son livre", "قصته"],
  "hm.sub": ["À lire et à colorier. Vous payez à la livraison.", "للقراءة والتلوين، والدفع عند الاستلام."],
  "hm.inside": ["Il est dans chaque page", "طفلكم في كل صفحة"],
  "hm.inside_text": ["On le dessine d'après ses photos. Il lit son histoire, puis il la colorie.", "نرسمه من صوره. يقرأ قصته، ثم يلوّنها."],
  "hm.how": ["Trois étapes, c'est tout", "ثلاث خطوات فقط"],
  "hm.step1": ["Choisissez l'histoire", "اختاروا القصة"],
  "hm.step2": ["Envoyez ses photos", "أرسلوا صور طفلكم"],
  "hm.step3": ["Aperçu sur WhatsApp, puis chez vous en 2 à 3 jours", "معاينة على واتساب، ثم تصلكم خلال 2 إلى 3 أيام"],
  "hm.more": ["Voir toutes ces histoires", "كل قصص هذا الموضوع"],
  "hm.worlds": ["Qu'est-ce qu'il aime ?", "ماذا يحبّ طفلكم؟"],
  "l5.fee": ["Livraison {fee}", "التوصيل {fee}"],
} satisfies Record<string, readonly [string, string]>;

export type DictKey = keyof typeof DICT;
export type Lang = "fr" | "ar";
export type Messages = Record<string, string>;

export function messagesFor(lang: Lang): Messages {
  const i = lang === "ar" ? 1 : 0;
  const out: Messages = {};
  // « : ! ? » et les unités restent collés au mot d'avant
  for (const [k, v] of Object.entries(DICT)) out[k] = i === 0 ? frTypo(v[0]) : arTypo(v[1]);
  return out;
}

/** « de Adam » → « d'Adam » (mais « de Youssef », « de Hana ») : à appeler avant de mettre le prénom à sa place */
export const elide = (text: string, name: string) =>
  /^([aeiouàâäéèêëîïôöùûü]|y(?![aeiouàâäéèêëîïôöùûü]))/i.test(name) ? text.replace(/\b([dD]|[qQ]u)e \{name\}/g, "$1'{name}") : text;

export type TFunction = (key: string, vars?: Record<string, string | number>) => string;

/** t("cart.count", { n: 2 }) → choisit "cart.count_two" s'il existe, sinon "cart.count" */
export function makeT(messages: Messages): TFunction {
  return (key, vars) => {
    let msg: string | undefined;
    if (vars && typeof vars.n === "number") {
      if (vars.n === 1) msg = messages[`${key}_one`];
      else if (vars.n === 2) msg = messages[`${key}_two`];
    }
    msg ??= messages[key] ?? key;
    if (vars?.name) msg = elide(msg, String(vars.name));
    if (vars) for (const [k, v] of Object.entries(vars)) msg = msg.replaceAll(`{${k}}`, String(v));
    return msg;
  };
}
