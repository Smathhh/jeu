// Base de données de mots trilingues (Français, Arabe, Anglais) par catégories
const WORD_DATABASE = [
  // Animaux (Animals)
  { category: "Animaux 🐾", fr: "Lion", ar: "أسد", en: "Lion", forbidden: ["Roi", "Jungle", "Rugir", "ملك", "غابة"] },
  { category: "Animaux 🐾", fr: "Éléphant", ar: "فيل", en: "Elephant", forbidden: ["Trompe", "Grand", "Oreilles", "خرطوم", "كبير"] },
  { category: "Animaux 🐾", fr: "Papillon", ar: "فراشة", en: "Butterfly", forbidden: ["Chenille", "Ailes", "Fleur", "يرقة", "أجنحة"] },
  { category: "Animaux 🐾", fr: "Chameau", ar: "جمل", en: "Camel", forbidden: ["Désert", "Bosse", "Sable", "صحراء", "سنام"] },
  { category: "Animaux 🐾", fr: "Dauphin", ar: "دلفين", en: "Shark / Dolphin (Dolphin)", en_clean: "Dolphin", forbidden: ["Mer", "Océan", "Intelligent", "بحر", "ذكي"] },
  { category: "Animaux 🐾", fr: "Abeille", ar: "نحلة", en: "Bee", forbidden: ["Miel", "Piquer", "Fleur", "عسل", "لسعة"] },
  { category: "Animaux 🐾", fr: "Tortue", ar: "سلحفاة", en: "Turtle", forbidden: ["Lent", "Carapace", "Mer", "بطيء", "قوقعة"] },
  { category: "Animaux 🐾", fr: "Aigle", ar: "نسر", en: "Eagle", forbidden: ["Oiseau", "Ciel", "Voler", "طائر", "سماء"] },
  { category: "Animaux 🐾", fr: "Cheval", ar: "حصان", en: "Horse", forbidden: ["Course", "Monter", "Selle", "سباق", "فرس"] },
  { category: "Animaux 🐾", fr: "Pingouin", ar: "بطريق", en: "Penguin", forbidden: ["Glace", "Froid", "Neige", "ثلج", "جليد"] },

  // Objets du quotidien (Objects)
  { category: "Objets 📦", fr: "Téléphone", ar: "هاتف", en: "Phone", forbidden: ["Appeler", "Écran", "Mobile", "اتصال", "شاشة"] },
  { category: "Objets 📦", fr: "Miroir", ar: "مرآة", en: "Mirror", forbidden: ["Reflet", "Regarder", "Visage", "انعكاس", "وجه"] },
  { category: "Objets 📦", fr: "Parapluie", ar: "مظلة", en: "Umbrella", forbidden: ["Pluie", "Eau", "Mouillé", "مطر", "ماء"] },
  { category: "Objets 📦", fr: "Clé", ar: "مفتاح", en: "Key", forbidden: ["Porte", "Ouvrir", "Serrure", "باب", "قفل"] },
  { category: "Objets 📦", fr: "Montre", ar: "ساعة يد", en: "Watch", forbidden: ["Heure", "Temps", "Poignet", "وقت", "معصم"] },
  { category: "Objets 📦", fr: "Lunettes", ar: "نظارات", en: "Glasses", forbidden: ["Yeux", "Voir", "Soleil", "عيون", "رؤية"] },
  { category: "Objets 📦", fr: "Valise", ar: "حقيبة سفر", en: "Suitcase", forbidden: ["Voyage", "Vêtements", "Aéroport", "سفر", "ملابس"] },
  { category: "Objets 📦", fr: "Bougie", ar: "شمعة", en: "Candle", forbidden: ["Feu", "Lumière", "Anniversaire", "نار", "ضوء"] },
  { category: "Objets 📦", fr: "Oreiller", ar: "وسادة", en: "Pillow", forbidden: ["Dormir", "Lit", "Tête", "نوم", "سرير"] },
  { category: "Objets 📦", fr: "Ciseaux", ar: "مقص", en: "Scissors", forbidden: ["Couper", "Papier", "Coiffeur", "قص", "ورق"] },

  // Nourriture & Boissons (Food & Drinks)
  { category: "Nourriture 🍕", fr: "Pastèque", ar: "بطيخ (دلاح)", en: "Watermelon", forbidden: ["Rouge", "Été", "Graines", "أحمر", "صيف"] },
  { category: "Nourriture 🍕", fr: "Café", ar: "قهوة", en: "Coffee", forbidden: ["Matin", "Noir", "Tasse", "صباح", "فنجان"] },
  { category: "Nourriture 🍕", fr: "Chocolat", ar: "شوكولاتة", en: "Chocolate", forbidden: ["Sucré", "Cacao", "Noir", "حلو", "كاكاو"] },
  { category: "Nourriture 🍕", fr: "Pain", ar: "خبز", en: "Bread", forbidden: ["Boulangerie", "Farine", "Four", "مخبزة", "دقيق"] },
  { category: "Nourriture 🍕", fr: "Fromage", ar: "جبن", en: "Cheese", forbidden: ["Lait", "Souris", "Pizza", "حليب", "فأر"] },
  { category: "Nourriture 🍕", fr: "Citron", ar: "ليمون (حامض)", en: "Lemon", forbidden: ["Acide", "Jaune", "Jus", "حامض", "أصفر"] },
  { category: "Nourriture 🍕", fr: "Glace", ar: "مثلجات (آيس كريم)", en: "Ice Cream", forbidden: ["Froid", "Été", "Cornet", "بارد", "صيف"] },
  { category: "Nourriture 🍕", fr: "Miel", ar: "عسل", en: "Honey", forbidden: ["Abeille", "Sucré", "Ruche", "نحل", "حلو"] },
  { category: "Nourriture 🍕", fr: "Olives", ar: "زيتون", en: "Olives", forbidden: ["Huile", "Vert", "Arbre", "زيت", "أخضر"] },
  { category: "Nourriture 🍕", fr: "Couscous", ar: "كسكس", en: "Couscous", forbidden: ["Vendredi", "Semoule", "Légumes", "جمعة", "سميد"] },

  // Métiers & Personnages (Jobs & Roles)
  { category: "Métiers 👨‍⚕️", fr: "Médecin", ar: "طبيب", en: "Doctor", forbidden: ["Hôpital", "Malade", "Médicament", "مستشفى", "مريض"] },
  { category: "Métiers 👨‍⚕️", fr: "Pompier", ar: "رجل إطفاء", en: "Firefighter", forbidden: ["Feu", "Camion", "Eau", "نار", "ماء"] },
  { category: "Métiers 👨‍⚕️", fr: "Astronaute", ar: "رائد فضاء", en: "Astronaut", forbidden: ["Espace", "Lune", "Fusée", "فضاء", "قمر"] },
  { category: "Métiers 👨‍⚕️", fr: "Cuisinier", ar: "طباخ", en: "Chef / Cook", forbidden: ["Restaurant", "Manger", "Cuisine", "مطعم", "مطبخ"] },
  { category: "Métiers 👨‍⚕️", fr: "Pilote", ar: "طيار", en: "Pilot", forbidden: ["Avion", "Ciel", "Aéroport", "طائرة", "سماء"] },
  { category: "Métiers 👨‍⚕️", fr: "Professeur", ar: "أستاذ / معلم", en: "Teacher", forbidden: ["École", "Élèves", "Tableau", "مدرسة", "تلاميذ"] },
  { category: "Métiers 👨‍⚕️", fr: "Peintre", ar: "رسام", en: "Painter", forbidden: ["Couleur", "Tableau", "Pinceau", "ألوان", "لوحة"] },
  { category: "Métiers 👨‍⚕️", fr: "Arbitre", ar: "حكم", en: "Referee", forbidden: ["Football", "Sifflet", "Carton", "صفارة", "مباراة"] },

  // Lieux & Nature (Places & Nature)
  { category: "Lieux & Nature 🌍", fr: "Bibliothèque", ar: "مكتبة", en: "Library", forbidden: ["Livres", "Lire", "Silence", "كتب", "قراءة"] },
  { category: "Lieux & Nature 🌍", fr: "Aéroport", ar: "مطار", en: "Airport", forbidden: ["Avion", "Voyage", "Passeport", "طائرة", "سفر"] },
  { category: "Lieux & Nature 🌍", fr: "Plage", ar: "شاطئ", en: "Beach", forbidden: ["Mer", "Sable", "Soleil", "بحر", "رمل"] },
  { category: "Lieux & Nature 🌍", fr: "Volcan", ar: "بركان", en: "Volcano", forbidden: ["Lave", "Feu", "Montagne", "حمم", "جبل"] },
  { category: "Lieux & Nature 🌍", fr: "Arc-en-ciel", ar: "قوس قزح", en: "Rainbow", forbidden: ["Pluie", "Soleil", "Couleurs", "مطر", "ألوان"] },
  { category: "Lieux & Nature 🌍", fr: "Hôpital", ar: "مستشفى", en: "Hospital", forbidden: ["Médecin", "Malade", "Ambulance", "طبيب", "مريض"] },
  { category: "Lieux & Nature 🌍", fr: "Pyramide", ar: "هرم", en: "Pyramid", forbidden: ["Égypte", "Pharaon", "Désert", "مصر", "فرعون"] },
  { category: "Lieux & Nature 🌍", fr: "Stade", ar: "ملعب", en: "Stadium", forbidden: ["Match", "Football", "Public", "مباراة", "كرة"] },

  // Actions & Loisirs (Sports & Hobbies)
  { category: "Sports & Loisirs ⚽", fr: "Natation", ar: "سباحة", en: "Swimming", forbidden: ["Piscine", "Eau", "Mer", "مسبح", "ماء"] },
  { category: "Sports & Loisirs ⚽", fr: "Guitare", ar: "غيتار (قيثارة)", en: "Guitar", forbidden: ["Musique", "Cordes", "Chanter", "موسيقى", "أوتار"] },
  { category: "Sports & Loisirs ⚽", fr: "Cinéma", ar: "سينما", en: "Cinema", forbidden: ["Film", "Popcorn", "Écran", "فيلم", "شاشة"] },
  { category: "Sports & Loisirs ⚽", fr: "Échecs", ar: "شطرنج", en: "Chess", forbidden: ["Roi", "Reine", "Noir et Blanc", "ملك", "رقعة"] }
].map((w, idx) => ({ ...w, id: idx + 1, en: w.en_clean || w.en }));
