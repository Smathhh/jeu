// ==================== FROST DASH — CENTRAL CONFIG & I18N ====================
(function () {
  "use strict";

  const CFG = {
    STORAGE_KEY: "frost_dash_save_v1",

    // Fixed simulation step (60 Hz accumulator)
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,

    // Lanes: camera at z = -7.5 looking at +Z => screen-left is +X, screen-right is -X
    LANE_X: [2.2, 0, -2.2],
    LANE_SWITCH_DURATION: 0.12,
    INPUT_BUFFER_MS: 120,

    // Jump & Roll physics
    JUMP_HEIGHT: 2.4,
    JUMP_DURATION: 0.65,
    ROLL_DURATION: 0.5,
    FAST_FALL_SPEED: 22,

    // Speed progression & multiplier
    SPEED_START: 14,
    SPEED_STEP: 0.35,
    SPEED_STEP_INTERVAL: 10,
    SPEED_MAX: 32,
    MULTIPLIER_DISTANCE: 500,
    MAX_MULTIPLIER: 3,

    // Chunks & World
    CHUNK_LENGTH: 30,
    CHUNKS_AHEAD: 4,
    FOG_NEAR: 40,
    FOG_FAR: 120,
    PALETTE_CYCLE_METERS: 400,
    SLEEPER_SPACING: 2,
    RACE_GOAL: 1800,

    // Collisions & Warden-9 pursuit
    HITBOX_SHRINK: 0.85,          // 15% forgiving player hitbox
    PLAYER_HALF_W: 0.42,
    PLAYER_HALF_D: 0.35,
    PLAYER_HEIGHT: 1.95,
    STUMBLE_SPEED_LOSS: 0.30,
    STUMBLE_WINDOW: 8.0,
    STUMBLE_INVULN: 1.5,
    STUMBLE_STARS: 1.0,
    WARDEN_RECEDE_TIME: 6.0,

    // Power-ups
    POWERUPS: {
      magnet:    { key: "magnet",    emoji: "🧲", duration: 8,  color: "#e63946", radius: 6, startCount: 1 },
      jetpack:   { key: "jetpack",   emoji: "🚀", duration: 5,  color: "#ff7a2f", height: 6, startCount: 1 },
      double:    { key: "double",    emoji: "2×", duration: 10, color: "#ffd23f", startCount: 1 },
      boots:     { key: "boots",     emoji: "👢", duration: 10, color: "#7ed321", jumpMult: 1.6, startCount: 1 },
      lightning: { key: "lightning", emoji: "⚡", duration: 3,  color: "#2ec4b6", speedBonus: 10, startCount: 1 }
    },
    POWERUP_ORDER: ["magnet", "jetpack", "double", "boots", "lightning"],

    // Rival AI "Rivo" presets
    AI_DIFFICULTIES: {
      easy:      { reactionMs: 450, mistakeRate: 0.12,  coinRate: 0.40, baseSpeedMult: 0.90, trophyWin: 10 },
      medium:    { reactionMs: 300, mistakeRate: 0.06,  coinRate: 0.65, baseSpeedMult: 0.97, trophyWin: 20 },
      hard:      { reactionMs: 180, mistakeRate: 0.02,  coinRate: 0.85, baseSpeedMult: 1.03, trophyWin: 35 },
      nightmare: { reactionMs: 90,  mistakeRate: 0.005, coinRate: 1.00, baseSpeedMult: 1.08, trophyWin: 60 }
    },
    DIFFICULTY_ORDER: ["easy", "medium", "hard", "nightmare"],

    // Pursuit Camera (FOV 62°, player ~18% viewport height)
    CAMERA: {
      fov: 62,
      near: 0.2,
      far: 150,
      xFollow: 0.6,
      offsetY: 4.6,
      offsetZ: -7.5,
      lookY: 1.2,
      lookZ: 9.0
    },

    // Art Direction Palette (exact spec hexes)
    COLORS: {
      skyTop: "#9cc7f0",
      skyBot: "#eaf3fb",
      snow: "#f4f8fc",
      shadow: "#2b3a55",
      fog: "#cfe0f2",
      ballast: "#8d97a6",
      rail: "#c9d1dc",
      sleeper: "#b98a63",
      outline: "#1b2433",
      orange: "#ff7a2f",
      green: "#7ed321",
      yellow: "#ffd23f",
      teal: "#2ec4b6",
      violet: "#7b5cf0",
      red: "#e63946",
      rivoBlue: "#4cc9f0",
      wardenMustard: "#e0a526"
    },

    // 3 building palettes cycled every 400m
    BUILDING_PALETTES: [
      { name: "brick",  walls: ["#c86b56", "#d68c6e", "#b55d4c", "#e0b08a"], roofs: ["#5c6678", "#4d5666"] },
      { name: "pastel", walls: ["#d9a7c7", "#a8d8ea", "#f7d6a3", "#b8e0d2"], roofs: ["#7f8fa6", "#6c7a89"] },
      { name: "slate",  walls: ["#62738c", "#7488a3", "#506075", "#8a9cb5"], roofs: ["#3a4659", "#46556b"] }
    ],

    CHARACTERS: [
      { id: "miro", name: "MIRO", color: "#ff7a2f" },
      { id: "zuri", name: "ZURI", color: "#2ec4b6" },
      { id: "bolt", name: "BOLT", color: "#7b5cf0" },
      { id: "nubi", name: "NUBI", color: "#8fe3c7" }
    ],

    I18N: {
      fr: {
        dir: "ltr",
        tagline: "Ville enneigée · Course contre Rivo IA",
        play: "JOUER",
        runners: "COUREURS",
        back: "Retour",
        selectTitle: "Choisir le coureur",
        equip: "CHOISIR",
        equipped: "CHOISI",
        tapSpin: "Touche le personnage pour le faire tourner",
        aiLabel: "RIVO IA",
        ahead: "m devant",
        behind: "m derrière",
        even: "Égalité",
        nearMiss: "Frôlé ! ×50",
        stumble: "Trébuchement !",
        paused: "PAUSE",
        resume: "REPRENDRE",
        restart: "REJOUER",
        menu: "MENU",
        victory: "VICTOIRE !",
        defeat: "FIN DE PARTIE",
        score: "Score",
        best: "Meilleur",
        distance: "Distance",
        coins: "Pièces",
        trophies: "Trophées",
        diff: { easy: "Facile", medium: "Moyen", hard: "Difficile", nightmare: "Cauchemar" },
        charDesc: {
          miro: "Capuche panda roux · Lunettes de ski",
          zuri: "Tresse turquoise · Veste de pluie jaune",
          bolt: "Casque audio rouge · Écharpe verte",
          nubi: "Bonnet nuage · Parka menthe"
        },
        pwrs: {
          magnet: "Aimant",
          jetpack: "Fusée",
          double: "Double ×2",
          boots: "Super-bottes",
          lightning: "Éclair"
        }
      },
      en: {
        dir: "ltr",
        tagline: "Snowy City · Race vs Rivo AI",
        play: "PLAY",
        runners: "RUNNERS",
        back: "Back",
        selectTitle: "Choose runner",
        equip: "SELECT",
        equipped: "SELECTED",
        tapSpin: "Tap the runner to spin 360°",
        aiLabel: "RIVO AI",
        ahead: "m ahead",
        behind: "m behind",
        even: "Tied",
        nearMiss: "Close! ×50",
        stumble: "Stumble!",
        paused: "PAUSED",
        resume: "RESUME",
        restart: "REPLAY",
        menu: "MENU",
        victory: "VICTORY!",
        defeat: "GAME OVER",
        score: "Score",
        best: "Best",
        distance: "Distance",
        coins: "Coins",
        trophies: "Trophies",
        diff: { easy: "Easy", medium: "Medium", hard: "Hard", nightmare: "Nightmare" },
        charDesc: {
          miro: "Red-panda hood · Ski goggles",
          zuri: "Turquoise braid · Yellow rain jacket",
          bolt: "Red headphones · Green scarf",
          nubi: "Cloud beanie · Mint parka"
        },
        pwrs: {
          magnet: "Magnet",
          jetpack: "Jetpack",
          double: "Double ×2",
          boots: "Super Boots",
          lightning: "Lightning"
        }
      },
      ar: {
        dir: "rtl",
        tagline: "مدينة ثلجية · سباق ضد ريفو",
        play: "العب",
        runners: "العدّائون",
        back: "رجوع",
        selectTitle: "اختر العدّاء",
        equip: "اختيار",
        equipped: "مُختار",
        tapSpin: "المس الشخصية لتدور 360°",
        aiLabel: "ريفو IA",
        ahead: "م متقدم",
        behind: "م متأخر",
        even: "متعادل",
        nearMiss: "مرور خطير! ×50",
        stumble: "تعثّر!",
        paused: "إيقاف مؤقت",
        resume: "متابعة",
        restart: "إعادة اللعب",
        menu: "القائمة",
        victory: "فوز!",
        defeat: "انتهت اللعبة",
        score: "النقاط",
        best: "الأفضل",
        distance: "المسافة",
        coins: "العملات",
        trophies: "الكؤوس",
        diff: { easy: "سهل", medium: "متوسط", hard: "صعب", nightmare: "كابوس" },
        charDesc: {
          miro: "قبعة باندا أحمر · نظارات تزلج",
          zuri: "ضفيرة فيروزية · سترة مطر صفراء",
          bolt: "سماعات حمراء · وشاح أخضر",
          nubi: "قبعة سحابة · معطف نعناعي"
        },
        pwrs: {
          magnet: "مغناطيس",
          jetpack: "نفاثة",
          double: "مضاعفة ×2",
          boots: "أحذية خارقة",
          lightning: "برق"
        }
      }
    }
  };

  window.FrostDashConfig = CFG;
})();
