// ==================== ATLAS RUSH 3D : 10 PERSOS CARTOON, 10 SKATES & GAMEPLAY SUBWAY PRO ====================
(function () {
  "use strict";

  const BOARD_COST = 100;
  const LANE_X = [-2.4, 0, 2.4];
  const TRAIN_HEIGHT = 2.65;
  const TRAIN_LEN = 14;
  const RAMP_LEN = 4.8;
  const SEG_LEN = 26;
  const NUM_SEGS = 7;
  const PARTICLE_POOL_SIZE = 160;
  const RING_CIRC = 150.8;

  // ==================== 10 PERSONNAGES STYLISÉS CARTOON (3D + PORTRAITS SVG) ====================
  const CHARACTERS = [
    {
      id: "kimo", name: "Kimo", cost: 0,
      perkFr: "Équilibré", perkAr: "متوازن", perkEn: "Balanced",
      skin: 0xf1c29b, cssSkin: "#F1C29B", hair: 0xf5c84c, cssHair: "#F5C84C",
      jacket: 0x0f766e, cssJacket: "#0F766E", shirt: 0xfacc15, pants: 0x334155,
      shoes: 0x22c55e, accent: 0xfacc15, iris: 0x0284c7, bg: "#0D9488",
      hairStyle: "goggles_blonde", acc: "headphones", glasses: null, isShorts: true
    },
    {
      id: "nora", name: "Nora", cost: 0,
      perkFr: "Aimant +30%", perkAr: "مغناطيس +30%", perkEn: "Magnet +30%",
      skin: 0xf3c5a1, cssSkin: "#F3C5A1", hair: 0x3b82f6, cssHair: "#3B82F6",
      jacket: 0xeff6ff, cssJacket: "#EFF6FF", shirt: 0x6366f1, pants: 0x2563eb,
      shoes: 0x7c3aed, accent: 0x93c5fd, iris: 0x1d4ed8, bg: "#1D4ED8",
      hairStyle: "frost_tuft", acc: "fur_collar", glasses: null, isShorts: false
    },
    {
      id: "ziko", name: "Ziko", cost: 250,
      perkFr: "+1 Skate gratuit", perkAr: "+1 لوح مجاني", perkEn: "+1 Free Skate",
      skin: 0xefc099, cssSkin: "#EFC099", hair: 0x14b8a6, cssHair: "#14B8A6",
      jacket: 0x14532d, cssJacket: "#14532D", shirt: 0x4c1d95, pants: 0x3f2e21,
      shoes: 0x22c55e, accent: 0xa3e635, iris: 0x0f766e, bg: "#0F766E",
      hairStyle: "spiky_teal", acc: "dragon_wings", glasses: null, isShorts: false
    },
    {
      id: "milo", name: "Milo", cost: 400,
      perkFr: "Saut +10%", perkAr: "قفز +10%", perkEn: "Jump +10%",
      skin: 0xf4c49e, cssSkin: "#F4C49E", hair: 0x92400e, cssHair: "#92400E",
      jacket: 0x475569, cssJacket: "#475569", shirt: 0xe2e8f0, pants: 0x334155,
      shoes: 0x0f172a, accent: 0xef4444, iris: 0x0369a1, bg: "#475569",
      hairStyle: "bunny_beanie", acc: "red_tie", glasses: null, isShorts: true
    },
    {
      id: "lina", name: "Lina", cost: 550,
      perkFr: "Pièces +15%", perkAr: "عملات +15%", perkEn: "Coins +15%",
      skin: 0xf6c9ab, cssSkin: "#F6C9AB", hair: 0xfde047, cssHair: "#FDE047",
      jacket: 0x3b82f6, cssJacket: "#3B82F6", shirt: 0xdc2626, pants: 0xb4956b,
      shoes: 0xb45309, accent: 0x65a30d, iris: 0x16a34a, bg: "#EA580C",
      hairStyle: "star_trucker", acc: "layered_stripe", glasses: null, isShorts: true
    },
    {
      id: "sami", name: "Sami", cost: 700,
      perkFr: "Esquive x1.4", perkAr: "حركة x1.4", perkEn: "Fast Switch",
      skin: 0xdfa77e, cssSkin: "#DFA77E", hair: 0x65a30d, cssHair: "#65A30D",
      jacket: 0x365314, cssJacket: "#365314", shirt: 0x14532d, pants: 0x1a2e05,
      shoes: 0x84cc16, accent: 0xfacc15, iris: 0x4d7c0f, bg: "#15803D",
      hairStyle: "neon_mohawk", acc: "gold_badge", glasses: null, isShorts: false
    },
    {
      id: "rayan", name: "Rayan", cost: 850,
      perkFr: "Frôlement ×2", perkAr: "تفادٍ ×2", perkEn: "Near-Miss ×2",
      skin: 0xbc7c51, cssSkin: "#BC7C51", hair: 0x06b6d4, cssHair: "#06B6D4",
      jacket: 0xea580c, cssJacket: "#EA580C", shirt: 0xf8fafc, pants: 0x475569,
      shoes: 0x0891b2, accent: 0xf97316, iris: 0x7c2d12, bg: "#0891B2",
      hairStyle: "plaid_cyan", acc: "open_flannel", glasses: "rect_orange", isShorts: true
    },
    {
      id: "maya", name: "Maya", cost: 1000,
      perkFr: "Score +25%", perkAr: "نقاط +25%", perkEn: "Score +25%",
      skin: 0xdfa882, cssSkin: "#DFA882", hair: 0x312e81, cssHair: "#312E81",
      jacket: 0xbe185d, cssJacket: "#BE185D", shirt: 0xfef3c7, pants: 0x3730a3,
      shoes: 0xf97316, accent: 0xe879f9, iris: 0x9333ea, bg: "#BE185D",
      hairStyle: "archer_cap", acc: "energy_bow", glasses: null, isShorts: true
    },
    {
      id: "bruno", name: "Bruno", cost: 1200,
      perkFr: "Bonus +25%", perkAr: "قوى +25%", perkEn: "Power +25%",
      skin: 0xd9a17a, cssSkin: "#D9A17A", hair: 0x1f2937, cssHair: "#1F2937",
      jacket: 0x1e3a8a, cssJacket: "#1E3A8A", shirt: 0x0f172a, pants: 0xd6bfa2,
      shoes: 0x22c55e, accent: 0x84cc16, iris: 0x334155, bg: "#1E3A8A",
      hairStyle: "pompadour", acc: "lime_badge", glasses: "round_clear", isShorts: true
    },
    {
      id: "tarik", name: "Tarik", cost: 1500,
      perkFr: "Bouclier + ×2", perkAr: "درع + ×2", perkEn: "Shield + 2×",
      skin: 0xc98d62, cssSkin: "#C98D62", hair: 0x0d9488, cssHair: "#0D9488",
      jacket: 0x15803d, cssJacket: "#15803D", shirt: 0xf8fafc, pants: 0x14532d,
      shoes: 0x10b981, accent: 0xfacc15, iris: 0x0f766e, bg: "#047857",
      hairStyle: "quiff_crown", acc: "bow_tie", glasses: null, isShorts: false
    }
  ];

  // ==================== 10 SKINS DE SKATEBOARD / HOVERBOARD AVEC POUVOIRS ====================
  const BOARDS = [
    {
      id: "classic", name: "Zellige", cost: 0, power: "none",
      labelFr: "Classique", labelAr: "كلاسيكي", labelEn: "Classic",
      spark: "skateSpark", shape: "street", c1: "#06B6D4", c2: "#FACC15", c3: "#F97316", rim: 0xfacc15
    },
    {
      id: "flame", name: "Inferno", cost: 300, power: "speed",
      labelFr: "⚡ Vitesse +22%", labelAr: "⚡ سرعة +22%", labelEn: "⚡ Speed +22%",
      spark: "fireSpark", shape: "hotrod", c1: "#0F172A", c2: "#F97316", c3: "#FEF08A", rim: 0xf97316
    },
    {
      id: "cloud", name: "Cloud 9", cost: 450, power: "super_jump",
      labelFr: "🦘 Super Saut", labelAr: "🦘 قفز خارق", labelEn: "🦘 Super Jump",
      spark: "skateSpark", shape: "winged", c1: "#0EA5E9", c2: "#FFFFFF", c3: "#FACC15", rim: 0xbae6fd
    },
    {
      id: "wave", name: "Tsunami", cost: 600, power: "drift",
      labelFr: "🌊 Vol Plané", labelAr: "🌊 انزلاق هوائي", labelEn: "🌊 Smooth Drift",
      spark: "cyanSpark", shape: "surf", c1: "#0F766E", c2: "#22D3EE", c3: "#ECFEFF", rim: 0x22d3ee
    },
    {
      id: "cyber", name: "CyberPulse", cost: 800, power: "magnet",
      labelFr: "🧲 Aimant", labelAr: "🧲 مغناطيس", labelEn: "🧲 Magnet",
      spark: "prismSpark", shape: "cyber", c1: "#0B1120", c2: "#22D3EE", c3: "#E879F9", rim: 0x22d3ee
    },
    {
      id: "dragon", name: "Dragon Or", cost: 1000, power: "double_score",
      labelFr: "⭐ Score ×2", labelAr: "⭐ نقاط ×2", labelEn: "⭐ 2× Score",
      spark: "goldSpark", shape: "winged", c1: "#B91C1C", c2: "#FACC15", c3: "#DC2626", rim: 0xfacc15
    },
    {
      id: "ninja", name: "Stealth", cost: 1200, power: "zap",
      labelFr: "💨 Téléport", labelAr: "💨 انتقال فوري", labelEn: "💨 Zap Sideways",
      spark: "cyanSpark", shape: "blade", c1: "#111827", c2: "#84CC16", c3: "#ECFCCB", rim: 0x84cc16
    },
    {
      id: "monster", name: "Monster", cost: 1400, power: "double_shield",
      labelFr: "🛡️ 2× Bouclier", labelAr: "🛡️ درع مزدوج", labelEn: "🛡️ 2× Shield",
      spark: "fireSpark", shape: "monster", c1: "#334155", c2: "#FACC15", c3: "#B91C1C", rim: 0xfacc15
    },
    {
      id: "rocket", name: "AstroJet", cost: 1800, power: "rocket",
      labelFr: "🚀 Plané + Saut", labelAr: "🚀 انزلاق وقفز", labelEn: "🚀 Glide + Jump",
      spark: "fireSpark", shape: "rocket", c1: "#F8FAFC", c2: "#DC2626", c3: "#1D4ED8", rim: 0xdc2626
    },
    {
      id: "prism", name: "Prisme", cost: 2500, power: "all_star",
      labelFr: "🌈 Vitesse + Saut", labelAr: "🌈 سرعة وقفز", labelEn: "🌈 Speed + Jump",
      spark: "prismSpark", shape: "winged", c1: "#EC4899", c2: "#22C55E", c3: "#06B6D4", rim: 0xffffff
    }
  ];

  const LEGACY_MAP = { jake: "kimo", tricky: "nora", fresh: "sami", ninja: "rayan", cyber: "maya", king: "tarik" };

  const DIFFICULTIES = {
    hard: {
      key: "hard", labelFr: "Difficile", labelAr: "صعب", labelEn: "Hard",
      baseSpeed: 23, maxSpeed: 48, accel: 0.45, waveGapMin: 24, waveGapMax: 32,
      movingTrains: false, aiEvasion: 0.92, aiPace: 0.99, targetDist: 1200, doubleChance: 0.45
    },
    extreme: {
      key: "extreme", labelFr: "Très Difficile", labelAr: "صعب جداً", labelEn: "Extreme",
      baseSpeed: 28, maxSpeed: 56, accel: 0.62, waveGapMin: 21, waveGapMax: 28,
      movingTrains: true, aiEvasion: 0.96, aiPace: 1.03, targetDist: 1800, doubleChance: 0.62
    },
    nightmare: {
      key: "nightmare", labelFr: "Cauchemar", labelAr: "كابوس", labelEn: "Nightmare",
      baseSpeed: 33, maxSpeed: 66, accel: 0.82, waveGapMin: 18, waveGapMax: 24,
      movingTrains: true, aiEvasion: 0.99, aiPace: 1.06, targetDist: 2500, doubleChance: 0.78
    }
  };

  const POWER_DURATIONS = {
    board: 14,
    jetpack: 5.5,
    sneakers: 9.0,
    magnet: 8.5,
    mult: 9.0
  };

  const POWER_META = {
    sneakers: { emoji: "👟", color: "#4ADE80" },
    magnet: { emoji: "🧲", color: "#F87171" },
    jetpack: { emoji: "🚀", color: "#FB923C" },
    mult: { emoji: "⭐", color: "#C084FC" }
  };

  const UI_TEXT = {
    fr: {
      start: "JOUER", resume: "REPRENDRE", restart: "REJOUER", menu: "← Menu",
      solo: "Solo", vsAi: "Duel VS IA",
      tabChars: "🏃 Persos", tabBoards: "🛹 Skates", tabMissions: "🎯 Missions",
      readyTitle: "Atlas Rush 3D", readySub: "Choisis ton héros et ton skate !",
      pausedTitle: "En pause", pausedSub: "Touchez Reprendre pour continuer.",
      winTitle: "Victoire !", loseTitle: "Défaite !", crashTitle: "Trébuché !",
      scoreLbl: "Score", bestLbl: "Meilleur", newBest: "🏆 NOUVEAU RECORD !",
      equipped: "Équipé", select: "Choisir", buyBoard: "+1 Skate",
      boardOn: "Skateboard !", jetpackOn: "Jetpack Turbo !", sneakersOn: "Super Saut !",
      magnetOn: "Aimant !", multOn: "Score ×2 !", pogoOn: "Pogo Stick !",
      savedBoard: "Skate détruit — Sauvé !", savedBoardShield: "Bouclier Skate (1 restant) !",
      savedShield: "Bouclier sauvé !", stumble: "Trébuchement ! Garde proche !",
      nearMiss: "FRÔLEMENT ! +50", notEnough: "Pas assez de pièces !",
      boostReady: "Super Saut prêt !", boxCoins: "Boîte Mystère : +{n} 🪙",
      boxBoard: "Boîte Mystère : +1 🛹", boxMult: "Boîte Mystère : Score ×2 !",
      missionDone: "Mission validée !", setDone: "Série terminée !",
      multUp: "Multiplicateur", missionsHeader: "Missions", seriesLabel: "Série", aiLabel: "IA"
    },
    ar: {
      start: "ابدأ", resume: "متابعة", restart: "أعد اللعب", menu: "القائمة",
      solo: "فردي", vsAi: "ضد \u2066IA\u2069",
      tabChars: "🏃 شخصيات", tabBoards: "🛹 ألواح", tabMissions: "🎯 مهام",
      readyTitle: "أطلس رش \u20663D\u2069", readySub: "اختر بطلك ولوح التزلج الخاص بك!",
      pausedTitle: "متوقف مؤقتاً", pausedSub: "اضغط متابعة لمواصلة السباق.",
      winTitle: "فزت!", loseTitle: "خسرت!", crashTitle: "تعثر!",
      scoreLbl: "النتيجة", bestLbl: "الأفضل", newBest: "🏆 رقم قياسي جديد!",
      equipped: "مُختار", select: "اختيار", buyBoard: "+1 لوح",
      boardOn: "لوح تزلج!", jetpackOn: "جيت باك!", sneakersOn: "قفزة خارقة!",
      magnetOn: "مغناطيس!", multOn: "مضاعف ×2!", pogoOn: "عصا قفز!",
      savedBoard: "اللوح أنقذك!", savedBoardShield: "درع اللوح (1 متبقٍ)!",
      savedShield: "الدرع أنقذك!", stumble: "تعثر! الحارس قريب!",
      nearMiss: "تفادٍ قريب! +50", notEnough: "عملات غير كافية!",
      boxCoins: "صندوق مفاجأة: +{n} 🪙", boxBoard: "صندوق مفاجأة: +1 🛹",
      boxMult: "صندوق مفاجأة: نقاط ×2!", missionDone: "تمت المهمة!",
      setDone: "اكتملت السلسلة!", multUp: "المضاعف", missionsHeader: "المهام", seriesLabel: "سلسلة", aiLabel: "IA"
    },
    en: {
      start: "PLAY", resume: "RESUME", restart: "PLAY AGAIN", menu: "← Menu",
      solo: "Solo", vsAi: "Duel VS AI",
      tabChars: "🏃 Heroes", tabBoards: "🛹 Boards", tabMissions: "🎯 Missions",
      readyTitle: "Atlas Rush 3D", readySub: "Pick your hero & skateboard skin!",
      pausedTitle: "Paused", pausedSub: "Tap Resume to keep running.",
      winTitle: "Victory!", loseTitle: "Defeated!", crashTitle: "Stumbled!",
      scoreLbl: "Score", bestLbl: "Best", newBest: "🏆 NEW BEST!",
      equipped: "Equipped", select: "Select", buyBoard: "+1 Skate",
      boardOn: "Skateboard!", jetpackOn: "Turbo Jetpack!", sneakersOn: "Super Jump!",
      magnetOn: "Magnet!", multOn: "2× Score!", pogoOn: "Pogo Stick!",
      savedBoard: "Board saved you!", savedBoardShield: "Board shield (1 left)!",
      savedShield: "Shield saved you!", stumble: "Stumble! Guard close!",
      nearMiss: "NEAR MISS! +50", notEnough: "Not enough coins!",
      boxCoins: "Mystery Box: +{n} 🪙", boxBoard: "Mystery Box: +1 🛹",
      boxMult: "Mystery Box: 2× Score!", missionDone: "Mission Complete!",
      setDone: "Set Complete!", multUp: "Multiplier", missionsHeader: "Missions", seriesLabel: "Set", aiLabel: "AI"
    }
  };

  function getLang() {
    const l = document.documentElement.getAttribute("lang");
    return UI_TEXT[l] ? l : "fr";
  }
  function t(k) { return UI_TEXT[getLang()][k] || UI_TEXT.fr[k] || k; }
  function diffLabel(k) {
    const d = DIFFICULTIES[k] || DIFFICULTIES.extreme;
    const l = getLang();
    return l === "ar" ? d.labelAr : l === "en" ? d.labelEn : d.labelFr;
  }
  function perkLabel(c) {
    const l = getLang();
    return l === "ar" ? c.perkAr : l === "en" ? c.perkEn : c.perkFr;
  }
  function boardLabel(b) {
    const l = getLang();
    return l === "ar" ? b.labelAr : l === "en" ? b.labelEn : b.labelFr;
  }
  function normalizeCharId(id) {
    const mapped = LEGACY_MAP[id] || id;
    return CHARACTERS.some((c) => c.id === mapped) ? mapped : "kimo";
  }
  function getChar(id) { return CHARACTERS.find((c) => c.id === normalizeCharId(id)) || CHARACTERS[0]; }
  function getBoard(id) { return BOARDS.find((b) => b.id === String(id || "").toLowerCase()) || BOARDS[0]; }

  function getMeta() {
    if (window.KalimaCloud && window.KalimaCloud.getProgress) {
      const m = window.KalimaCloud.getProgress();
      return {
        ...m,
        selectedChar: normalizeCharId(m.selectedChar),
        unlockedChars: Array.from(new Set(["kimo", "nora", ...(m.unlockedChars || []).map(normalizeCharId)])),
        selectedBoard: getBoard(m.selectedBoard).id,
        unlockedBoards: Array.from(new Set(["classic", ...(m.unlockedBoards || ["classic"])]))
      };
    }
    const localBest = parseInt(localStorage.getItem("kalimaplay_runner_best") || "0", 10) || 0;
    return {
      coins: 0, unlockedChars: ["kimo", "nora"], selectedChar: "kimo",
      unlockedBoards: ["classic"], selectedBoard: "classic",
      hoverboards: 3, runnerBest: localBest, runnerAiWins: 0
    };
  }
  function mutateMeta(fn) {
    if (window.KalimaCloud && window.KalimaCloud.updateProgress) return window.KalimaCloud.updateProgress(fn);
    const m = getMeta();
    fn(m);
    return m;
  }

  // ==================== PORTRAITS SVG CARTOON & APERÇUS SKATES ====================
  function renderCharPortraitSvg(ch) {
    let hatBack = "";
    let hatFront = "";
    if (ch.hairStyle === "bunny_beanie") {
      hatBack = `<ellipse cx="14" cy="24" rx="8" ry="16" transform="rotate(-38 14 24)" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.6"/>
                 <ellipse cx="42" cy="24" rx="8" ry="16" transform="rotate(38 42 24)" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.6"/>`;
      hatFront = `<path d="M14 24 C14 10,42 10,42 24 Z" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.4"/>`;
    } else if (ch.hairStyle === "goggles_blonde") {
      hatFront = `<path d="M12 25 Q18 8 30 12 Q42 8 44 25 Z" fill="${ch.cssHair}"/>
                  <rect x="14" y="16" width="28" height="7" rx="3.5" fill="#0F766E"/>
                  <circle cx="22" cy="19.5" r="4.5" fill="#FACC15" stroke="#0F172A" stroke-width="1.4"/>
                  <circle cx="34" cy="19.5" r="4.5" fill="#FACC15" stroke="#0F172A" stroke-width="1.4"/>`;
    } else if (ch.hairStyle === "spiky_teal") {
      hatFront = `<polygon points="10,25 14,10 22,16 28,6 34,15 44,9 46,25" fill="${ch.cssHair}"/>`;
    } else if (ch.hairStyle === "frost_tuft") {
      hatFront = `<path d="M11 26 Q8 8 28 10 Q48 8 45 26 Q38 17 28 19 Q18 17 11 26 Z" fill="${ch.cssHair}"/>`;
    } else if (ch.hairStyle === "star_trucker") {
      hatFront = `<path d="M12 24 C12 10,44 10,44 24 Z" fill="#4D7C0F"/>
                  <rect x="14" y="15" width="28" height="7" rx="2" fill="#F8FAFC"/>
                  <circle cx="28" cy="18.5" r="3" fill="#FACC15"/>
                  <rect x="10" y="22" width="36" height="4" rx="2" fill="#1F2937"/>`;
    } else if (ch.hairStyle === "neon_mohawk") {
      hatFront = `<path d="M20 22 Q24 5 38 10 Q36 18 32 23 Z" fill="${ch.cssHair}"/>`;
    } else if (ch.hairStyle === "archer_cap") {
      hatFront = `<path d="M13 24 C13 11,43 11,43 24 Z" fill="#6366F1"/>
                  <rect x="11" y="21" width="34" height="4" rx="2" fill="#EF4444"/>`;
    } else if (ch.hairStyle === "quiff_crown") {
      hatFront = `<path d="M14 24 Q20 6 42 12 Q40 20 34 24 Z" fill="${ch.cssHair}"/>
                  <polygon points="22,13 25,6 28,11 31,6 34,13" fill="#FACC15"/>`;
    } else {
      hatFront = `<path d="M13 24 Q18 9 42 13 Q43 20 42 24 Z" fill="${ch.cssHair}"/>`;
    }

    let glassesSvg = "";
    if (ch.glasses === "rect_orange") {
      glassesSvg = `<rect x="17" y="27" width="9" height="6" rx="1.5" fill="none" stroke="#F97316" stroke-width="2"/>
                    <rect x="30" y="27" width="9" height="6" rx="1.5" fill="none" stroke="#F97316" stroke-width="2"/>
                    <line x1="26" y1="30" x2="30" y2="30" stroke="#F97316" stroke-width="2"/>`;
    } else if (ch.glasses === "round_clear") {
      glassesSvg = `<circle cx="22" cy="30" r="5" fill="rgba(255,255,255,0.22)" stroke="#334155" stroke-width="1.6"/>
                    <circle cx="34" cy="30" r="5" fill="rgba(255,255,255,0.22)" stroke="#334155" stroke-width="1.6"/>
                    <line x1="27" y1="30" x2="29" y2="30" stroke="#334155" stroke-width="1.6"/>`;
    }

    return `<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
      <rect width="56" height="56" rx="12" fill="${ch.bg}"/>
      ${hatBack}
      <path d="M10 56 Q12 42 28 42 Q44 42 46 56 Z" fill="${ch.cssJacket}" stroke="#0F172A" stroke-width="1.5"/>
      <circle cx="28" cy="29" r="14" fill="${ch.cssSkin}" stroke="#0F172A" stroke-width="1.2"/>
      ${hatFront}
      <circle cx="22.5" cy="30" r="2.7" fill="#FFFFFF"/>
      <circle cx="33.5" cy="30" r="2.7" fill="#FFFFFF"/>
      <circle cx="22.8" cy="30.2" r="1.5" fill="#0F172A"/>
      <circle cx="33.8" cy="30.2" r="1.5" fill="#0F172A"/>
      ${glassesSvg}
      <path d="M23 36 Q28 40 33 36" fill="none" stroke="#7C2D12" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }

  function renderBoardPreviewSvg(bd) {
    return `<svg viewBox="0 0 80 48" width="78" height="46" aria-hidden="true">
      <g transform="rotate(-14 40 24)">
        <rect x="8" y="13" width="64" height="22" rx="11" fill="${bd.c1}" stroke="#FFFFFF" stroke-width="2.5"/>
        <rect x="18" y="16" width="44" height="16" rx="8" fill="${bd.c2}"/>
        <polygon points="40,16 50,24 40,32 30,24" fill="${bd.c3}"/>
      </g>
    </svg>`;
  }

  // ==================== AUDIO WEB API (COMBO DE PIÈCES + SIFFLET) ====================
  let audioCtx = null;
  let coinCombo = 0;
  let lastCoinAudioTime = 0;

  function playSfx(type) {
    if (window.isKalimaSoundEnabled && !window.isKalimaSoundEnabled()) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      if (type === "coin") {
        if (now - lastCoinAudioTime < 0.55) coinCombo = Math.min(8, coinCombo + 1);
        else coinCombo = 0;
        lastCoinAudioTime = now;
        const pb = 1 + coinCombo * 0.06;
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(920 * pb, now);
        o.frequency.exponentialRampToValueAtTime(1480 * pb, now + 0.06);
        g.gain.setValueAtTime(0.065, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.12);
      } else if (type === "whistle") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(1950, now); o.frequency.setValueAtTime(2220, now + 0.09);
        g.gain.setValueAtTime(0.045, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.25);
      } else if (type === "jump" || type === "pogo") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(type === "pogo" ? 320 : 280, now);
        o.frequency.exponentialRampToValueAtTime(type === "pogo" ? 1020 : 640, now + (type === "pogo" ? 0.22 : 0.11));
        g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.25);
      } else if (type === "roll") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(230, now); o.frequency.exponentialRampToValueAtTime(92, now + 0.12);
        g.gain.setValueAtTime(0.036, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.15);
      } else if (type === "stumble") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sawtooth"; o.frequency.setValueAtTime(180, now); o.frequency.exponentialRampToValueAtTime(75, now + 0.16);
        g.gain.setValueAtTime(0.075, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.2);
      } else if (type === "near") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(760, now); o.frequency.exponentialRampToValueAtTime(1320, now + 0.1);
        g.gain.setValueAtTime(0.065, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.14);
      } else if (type === "power") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(460, now); o.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.27);
      } else if (type === "crash") {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "square"; o.frequency.setValueAtTime(170, now); o.frequency.exponentialRampToValueAtTime(36, now + 0.36);
        g.gain.setValueAtTime(0.095, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now); o.stop(now + 0.42);
      } else if (type === "mission" || type === "win" || type === "box") {
        [523, 659, 784, 1046].forEach((f, i) => {
          const ox = audioCtx.createOscillator(), gx = audioCtx.createGain();
          ox.type = "triangle"; ox.frequency.setValueAtTime(f, now + i * 0.07);
          gx.gain.setValueAtTime(0.07, now + i * 0.07); gx.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.18);
          ox.connect(gx); gx.connect(audioCtx.destination);
          ox.start(now + i * 0.07); ox.stop(now + i * 0.07 + 0.19);
        });
      }
    } catch (_) {}
  }

  // ==================== PARTICULES POOLÉES ====================
  class ParticlePool {
    constructor(scene, tex) {
      this.pool = [];
      this.textures = tex;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tex.dustPuff, transparent: true, opacity: 0, depthWrite: false
        }));
        sprite.visible = false;
        scene.add(sprite);
        this.pool.push({
          sprite, active: false, life: 0, maxLife: 0.4,
          vx: 0, vy: 0, vz: 0, gravity: 0, startScale: 0.4, endScale: 0.9
        });
      }
    }

    spawn(tex, x, y, z, vx, vy, vz, life, startScale, endScale, gravity = 0) {
      for (let i = 0; i < this.pool.length; i++) {
        const p = this.pool[i];
        if (!p.active) {
          p.active = true; p.life = life; p.maxLife = life;
          p.vx = vx; p.vy = vy; p.vz = vz; p.gravity = gravity;
          p.startScale = startScale; p.endScale = endScale;
          p.sprite.material.map = tex; p.sprite.material.opacity = 1;
          p.sprite.position.set(x, y, z); p.sprite.scale.set(startScale, startScale, 1);
          p.sprite.visible = true;
          return;
        }
      }
    }

    emitDust(x, y, z, count = 4) {
      for (let i = 0; i < count; i++) {
        this.spawn(
          this.textures.dustPuff,
          x + (Math.random() - 0.5) * 0.65, y + 0.14 + Math.random() * 0.16, z + (Math.random() - 0.5) * 0.3,
          (Math.random() - 0.5) * 1.4, 0.9 + Math.random() * 1.2, 2.2 + Math.random() * 2.8,
          0.32 + Math.random() * 0.18, 0.38, 0.95, 0
        );
      }
    }

    emitBoardSparks(sparkKey, x, y, z, count = 2) {
      const tex = this.textures[sparkKey] || this.textures.skateSpark;
      for (let i = 0; i < count; i++) {
        const side = Math.random() < 0.5 ? -0.34 : 0.34;
        this.spawn(
          tex,
          x + side + (Math.random() - 0.5) * 0.2, y + 0.1 + Math.random() * 0.1, z + 0.62 + Math.random() * 0.32,
          side * (2.6 + Math.random() * 2.2), 0.7 + Math.random() * 1.8, 5.5 + Math.random() * 4.0,
          0.22 + Math.random() * 0.14, 0.45, 0.08, -4
        );
      }
    }

    emitCoinBurst(x, y, z) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawn(
          i % 2 === 0 ? this.textures.goldSpark : this.textures.coinGlint,
          x, y, z, Math.cos(a) * 3.0, Math.sin(a) * 2.6 + 1.2, (Math.random() - 0.5) * 1.6,
          0.34, 0.5, 0.08, -6
        );
      }
    }

    emitNearMiss(x, y, z) {
      for (let i = 0; i < 8; i++) {
        this.spawn(
          this.textures.cyanSpark,
          x + (Math.random() - 0.5) * 0.6, y + 0.6 + Math.random() * 0.8, z,
          (Math.random() - 0.5) * 4.5, 1.2 + Math.random() * 2.5, (Math.random() - 0.5) * 2.0,
          0.36, 0.55, 0.1, -3
        );
      }
    }

    emitCrash(x, y, z) {
      for (let i = 0; i < 16; i++) {
        const isStar = i % 2 === 0;
        this.spawn(
          isStar ? this.textures.dizzyStar : this.textures.dustPuff,
          x, y + 0.9, z, (Math.random() - 0.5) * 7.0, 2.6 + Math.random() * 4.8, (Math.random() - 0.5) * 4.2,
          0.68, isStar ? 0.58 : 0.72, isStar ? 0.18 : 1.45, -10
        );
      }
    }

    clear() {
      for (let i = 0; i < this.pool.length; i++) {
        this.pool[i].active = false;
        this.pool[i].sprite.visible = false;
      }
    }

    update(dt) {
      for (let i = 0; i < this.pool.length; i++) {
        const p = this.pool[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) { p.active = false; p.sprite.visible = false; continue; }
        const u = 1 - p.life / p.maxLife;
        p.vy += p.gravity * dt;
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        const sc = p.startScale + (p.endScale - p.startScale) * u;
        p.sprite.scale.set(sc, sc, 1);
        p.sprite.material.opacity = 1 - u;
      }
    }
  }

  // ==================== OBJECT POOLING : OBSTACLES & PICKUPS ====================
  function buildSharedAssets(tex) {
    const geos = {
      trainBox: new THREE.BoxGeometry(2.08, TRAIN_HEIGHT, TRAIN_LEN),
      trainRail: new THREE.BoxGeometry(0.18, 0.12, TRAIN_LEN),
      rampBoard: new THREE.BoxGeometry(2.02, 0.18, Math.hypot(RAMP_LEN, TRAIN_HEIGHT)),
      barrierLow: new THREE.BoxGeometry(2.05, 0.76, 0.34),
      barrierLeg: new THREE.BoxGeometry(0.14, 0.95, 0.24),
      gateBar: new THREE.BoxGeometry(2.14, 0.88, 0.28),
      gatePost: new THREE.BoxGeometry(0.16, 2.4, 0.16),
      signBoard: new THREE.BoxGeometry(2.02, 1.48, 0.22),
      signPost: new THREE.BoxGeometry(0.14, 2.7, 0.14),
      coinCyl: (() => { const g = new THREE.CylinderGeometry(0.42, 0.42, 0.11, 16); g.rotateX(Math.PI / 2); return g; })(),
      haloRing: (() => { const g = new THREE.RingGeometry(0.42, 0.56, 20); g.rotateX(-Math.PI / 2); return g; })(),
      shoeBase: new THREE.BoxGeometry(0.42, 0.28, 0.78),
      shoeCuff: new THREE.BoxGeometry(0.38, 0.32, 0.38),
      shoeWing: new THREE.BoxGeometry(0.08, 0.34, 0.42),
      magBar: new THREE.BoxGeometry(0.22, 0.62, 0.22),
      magArc: new THREE.BoxGeometry(0.68, 0.22, 0.22),
      magTip: new THREE.BoxGeometry(0.24, 0.2, 0.24),
      jetTank: new THREE.CylinderGeometry(0.17, 0.17, 0.76, 10),
      jetNozzle: new THREE.ConeGeometry(0.16, 0.22, 8),
      miniDeck: new THREE.BoxGeometry(0.62, 0.11, 1.25),
      pogoStem: new THREE.CylinderGeometry(0.07, 0.07, 1.15, 8),
      pogoBar: new THREE.BoxGeometry(0.62, 0.1, 0.1),
      pogoSpring: new THREE.CylinderGeometry(0.14, 0.14, 0.35, 8),
      multStar: new THREE.OctahedronGeometry(0.46, 0),
      boxCube: new THREE.BoxGeometry(0.86, 0.86, 0.86)
    };

    const mats = {
      tramBlue: [
        new THREE.MeshStandardMaterial({ map: tex.tramSide, roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ map: tex.tramSide, roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0x0f172a }),
        new THREE.MeshStandardMaterial({ map: tex.tramFront, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: tex.tramFront, roughness: 0.35 })
      ],
      trainOrange: [
        new THREE.MeshStandardMaterial({ map: tex.freightSide, roughness: 0.52 }),
        new THREE.MeshStandardMaterial({ map: tex.freightSide, roughness: 0.52 }),
        new THREE.MeshStandardMaterial({ map: tex.amberRoof, roughness: 0.48 }),
        new THREE.MeshStandardMaterial({ color: 0x451a03 }),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.56 }),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.56 })
      ],
      tramRail: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }),
      rampMat: new THREE.MeshStandardMaterial({ map: tex.rampTex, roughness: 0.35 }),
      barrierLowMat: new THREE.MeshStandardMaterial({ map: tex.barrierLow, roughness: 0.42 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 }),
      gateMat: new THREE.MeshStandardMaterial({ map: tex.gateHigh, roughness: 0.4 }),
      signMat: new THREE.MeshStandardMaterial({ map: tex.signPanel, roughness: 0.35 }),
      coinSide: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.22 }),
      coinFace: new THREE.MeshStandardMaterial({ map: tex.coinFace, metalness: 0.48, roughness: 0.24 }),
      coinGlintMat: new THREE.SpriteMaterial({ map: tex.coinGlint, transparent: true, opacity: 0, depthWrite: false }),
      sneakerGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.32, roughness: 0.35 }),
      whiteTrim: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
      magnetRed: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.35 }),
      silverTip: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 }),
      jetOrange: new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.32, roughness: 0.35 }),
      cyanTrim: new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.38, roughness: 0.3 }),
      goldStar: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.42, metalness: 0.5, roughness: 0.2 }),
      boardMat: new THREE.MeshStandardMaterial({ map: tex.zelligeBoard, emissive: 0x0891b2, emissiveIntensity: 0.22, roughness: 0.3 }),
      boxMat: new THREE.MeshStandardMaterial({ map: tex.mysteryBox, roughness: 0.28, metalness: 0.25 }),
      haloSneakers: new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }),
      haloMagnet: new THREE.MeshBasicMaterial({ color: 0xf87171, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }),
      haloJetpack: new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }),
      haloBoard: new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }),
      haloMult: new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
      haloBox: new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    };
    return { geos, mats };
  }

  class ObstaclePool {
    constructor(scene, shared) {
      this.scene = scene;
      this.shared = shared;
      this.buckets = { train_blue: [], train_orange: [], train_ramp: [], barrier_low: [], barrier_high: [], sign_panel: [] };
      const counts = { train_blue: 8, train_orange: 6, train_ramp: 6, barrier_low: 12, barrier_high: 12, sign_panel: 8 };
      Object.keys(counts).forEach((type) => {
        for (let i = 0; i < counts[type]; i++) {
          const mesh = this.createMesh(type);
          mesh.visible = false; scene.add(mesh);
          this.buckets[type].push(mesh);
        }
      });
    }

    createMesh(type) {
      const { geos, mats } = this.shared;
      const g = new THREE.Group();
      if (type === "train_blue" || type === "train_ramp") {
        const box = new THREE.Mesh(geos.trainBox, mats.tramBlue); box.position.set(0, TRAIN_HEIGHT / 2, -TRAIN_LEN / 2);
        const rL = new THREE.Mesh(geos.trainRail, mats.tramRail); rL.position.set(-0.92, TRAIN_HEIGHT + 0.05, -TRAIN_LEN / 2);
        const rR = rL.clone(); rR.position.x = 0.92;
        g.add(box, rL, rR);
        if (type === "train_ramp") {
          const ramp = new THREE.Mesh(geos.rampBoard, mats.rampMat);
          ramp.rotation.x = Math.atan2(TRAIN_HEIGHT, RAMP_LEN);
          ramp.position.set(0, TRAIN_HEIGHT / 2 - 0.08, RAMP_LEN / 2);
          g.add(ramp);
        }
      } else if (type === "train_orange") {
        const box = new THREE.Mesh(geos.trainBox, mats.trainOrange); box.position.set(0, TRAIN_HEIGHT / 2, -TRAIN_LEN / 2);
        g.add(box);
      } else if (type === "barrier_low") {
        const panel = new THREE.Mesh(geos.barrierLow, mats.barrierLowMat); panel.position.set(0, 0.56, 0);
        const lL = new THREE.Mesh(geos.barrierLeg, mats.darkMetal); lL.position.set(-0.88, 0.47, 0);
        const lR = lL.clone(); lR.position.x = 0.88;
        g.add(panel, lL, lR);
      } else if (type === "barrier_high") {
        const bar = new THREE.Mesh(geos.gateBar, mats.gateMat); bar.position.set(0, 1.88, 0);
        const pL = new THREE.Mesh(geos.gatePost, mats.darkMetal); pL.position.set(-0.98, 1.2, 0);
        const pR = pL.clone(); pR.position.x = 0.98;
        g.add(bar, pL, pR);
      } else if (type === "sign_panel") {
        const board = new THREE.Mesh(geos.signBoard, mats.signMat); board.position.set(0, 1.56, 0);
        const pL = new THREE.Mesh(geos.signPost, mats.darkMetal); pL.position.set(-0.78, 1.35, 0);
        const pR = pL.clone(); pR.position.x = 0.78;
        g.add(board, pL, pR);
      }
      return g;
    }

    acquire(type, lane, z, moveSpeed = 0) {
      const list = this.buckets[type];
      let mesh = list.pop();
      if (!mesh) { mesh = this.createMesh(type); this.scene.add(mesh); }
      mesh.visible = true; mesh.position.set(LANE_X[lane + 1], 0, z);
      const isTrain = type === "train_blue" || type === "train_orange" || type === "train_ramp";
      const height = type === "barrier_low" ? 0.95 : type === "barrier_high" ? 2.4 : TRAIN_HEIGHT;
      const len = isTrain ? TRAIN_LEN : 0.95;
      const rampLen = type === "train_ramp" ? RAMP_LEN : 0;
      return { type, lane, z, len, rampLen, height, moveSpeed, mesh, nearMissed: false };
    }

    release(obj) {
      obj.mesh.visible = false;
      const list = this.buckets[obj.type];
      if (list) list.push(obj.mesh);
    }
  }

  class PickupPool {
    constructor(scene, shared) {
      this.scene = scene;
      this.shared = shared;
      this.buckets = { coin: [], sneakers: [], magnet: [], jetpack: [], board: [], pogo: [], mult: [], box: [] };
      const counts = { coin: 95, sneakers: 3, magnet: 3, jetpack: 3, board: 3, pogo: 3, mult: 3, box: 3 };
      Object.keys(counts).forEach((kind) => {
        for (let i = 0; i < counts[kind]; i++) {
          const mesh = this.createMesh(kind);
          mesh.visible = false; scene.add(mesh);
          this.buckets[kind].push(mesh);
        }
      });
    }

    createMesh(kind) {
      const { geos, mats } = this.shared;
      const g = new THREE.Group();
      if (kind === "coin") {
        const cyl = new THREE.Mesh(geos.coinCyl, [mats.coinSide, mats.coinFace, mats.coinFace]);
        const glint = new THREE.Sprite(mats.coinGlintMat.clone());
        glint.position.set(0.24, 0.28, 0.14); glint.scale.set(0.5, 0.5, 1);
        g.add(cyl, glint);
        g.userData = { glint, phase: Math.random() * Math.PI * 2 };
        return g;
      }
      if (kind === "sneakers") {
        const base = new THREE.Mesh(geos.shoeBase, mats.sneakerGreen);
        const cuff = new THREE.Mesh(geos.shoeCuff, mats.sneakerGreen); cuff.position.set(0, 0.26, 0.16);
        const wL = new THREE.Mesh(geos.shoeWing, mats.whiteTrim); wL.position.set(-0.26, 0.22, 0.18); wL.rotation.z = 0.28;
        const wR = wL.clone(); wR.position.x = 0.26; wR.rotation.z = -0.28;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloSneakers); halo.position.y = -0.34;
        g.add(base, cuff, wL, wR, halo);
      } else if (kind === "magnet") {
        const lBar = new THREE.Mesh(geos.magBar, mats.magnetRed); lBar.position.set(-0.24, 0.08, 0);
        const rBar = new THREE.Mesh(geos.magBar, mats.magnetRed); rBar.position.set(0.24, 0.08, 0);
        const arc = new THREE.Mesh(geos.magArc, mats.magnetRed); arc.position.set(0, -0.22, 0);
        const tL = new THREE.Mesh(geos.magTip, mats.silverTip); tL.position.set(-0.24, 0.42, 0);
        const tR = tL.clone(); tR.position.x = 0.24;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloMagnet); halo.position.y = -0.42;
        g.add(lBar, rBar, arc, tL, tR, halo);
      } else if (kind === "jetpack") {
        const tkL = new THREE.Mesh(geos.jetTank, mats.jetOrange); tkL.position.set(-0.2, 0.08, 0);
        const tkR = tkL.clone(); tkR.position.x = 0.2;
        const nzL = new THREE.Mesh(geos.jetNozzle, mats.cyanTrim); nzL.position.set(-0.2, -0.38, 0); nzL.rotation.x = Math.PI;
        const nzR = nzL.clone(); nzR.position.x = 0.2;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloJetpack); halo.position.y = -0.52;
        g.add(tkL, tkR, nzL, nzR, halo);
      } else if (kind === "pogo") {
        const stem = new THREE.Mesh(geos.pogoStem, mats.cyanTrim);
        const bar = new THREE.Mesh(geos.pogoBar, mats.goldStar); bar.position.y = 0.52;
        const sp = new THREE.Mesh(geos.pogoSpring, mats.goldStar); sp.position.y = -0.38;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloBoard); halo.position.y = -0.58;
        g.add(stem, bar, sp, halo);
      } else if (kind === "mult") {
        const star = new THREE.Mesh(geos.multStar, mats.goldStar);
        const halo = new THREE.Mesh(geos.haloRing, mats.haloMult); halo.position.y = -0.44;
        g.add(star, halo);
      } else if (kind === "box") {
        const cube = new THREE.Mesh(geos.boxCube, mats.boxMat);
        cube.rotation.y = 0.4;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloBox); halo.position.y = -0.52;
        g.add(cube, halo);
      } else {
        const deck = new THREE.Mesh(geos.miniDeck, mats.boardMat);
        deck.rotation.x = 0.22; deck.rotation.z = 0.35;
        const halo = new THREE.Mesh(geos.haloRing, mats.haloBoard); halo.position.y = -0.35;
        g.add(deck, halo);
      }
      g.userData = { phase: Math.random() * Math.PI * 2 };
      return g;
    }

    acquire(kind, lane, y, z) {
      const list = this.buckets[kind];
      let mesh = list.pop();
      if (!mesh) { mesh = this.createMesh(kind); this.scene.add(mesh); }
      mesh.visible = true; mesh.rotation.set(0, 0, 0);
      mesh.position.set(LANE_X[lane + 1], y, z);
      return { kind, lane, baseY: y, y, z, collected: false, mesh };
    }

    release(pk) {
      pk.mesh.visible = false;
      const list = this.buckets[pk.kind];
      if (list) list.push(pk.mesh);
    }
  }

  // ==================== MODÈLE 3D DE SKATEBOARD PERSONNALISÉ (10 SKINS) ====================
  function buildBoardMesh(boardDef, tex) {
    const g = new THREE.Group();
    const deckTex = (tex.boards && tex.boards[boardDef.id]) || tex.zelligeBoard;
    const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.28, metalness: 0.24 });
    const rimMat = new THREE.MeshStandardMaterial({ color: boardDef.rim, roughness: 0.3, metalness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.5 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 1.88), deckMat);
    deck.position.y = 0.12;
    g.add(deck);

    // Nose & Tail relevés
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.34), rimMat);
    nose.position.set(0, 0.18, -1.04); nose.rotation.x = 0.38;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.09, 0.32), rimMat);
    tail.position.set(0, 0.17, 1.03); tail.rotation.x = -0.35;
    g.add(nose, tail);

    if (boardDef.shape === "winged") {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.62), rimMat);
      wingL.position.set(-0.56, 0.14, 0.25); wingL.rotation.y = 0.35;
      const wingR = wingL.clone(); wingR.position.x = 0.56; wingR.rotation.y = -0.35;
      g.add(wingL, wingR);
    } else if (boardDef.shape === "hotrod" || boardDef.shape === "rocket") {
      const pGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.68, 8);
      const pL = new THREE.Mesh(pGeo, boardDef.shape === "rocket" ? rimMat : darkMat);
      pL.rotation.x = Math.PI / 2; pL.position.set(-0.28, 0.12, 0.92);
      const pR = pL.clone(); pR.position.x = 0.28;
      g.add(pL, pR);
    } else if (boardDef.shape === "cyber") {
      const barGeo = new THREE.BoxGeometry(0.07, 0.08, 1.78);
      const bL = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0x22d3ee })); bL.position.set(-0.46, 0.13, 0);
      const bR = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: 0xe879f9 })); bR.position.set(0.46, 0.13, 0);
      g.add(bL, bR);
    } else if (boardDef.shape === "blade") {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 4), rimMat);
      fin.rotation.x = -Math.PI / 2; fin.rotation.z = Math.PI / 4; fin.position.set(0, 0.12, -1.25);
      g.add(fin);
    } else if (boardDef.shape === "monster") {
      const wGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12);
      wGeo.rotateZ(Math.PI / 2);
      [[-0.48, -0.58], [0.48, -0.58], [-0.48, 0.58], [0.48, 0.58]].forEach(([wx, wz]) => {
        const wheel = new THREE.Mesh(wGeo, darkMat); wheel.position.set(wx, 0.1, wz);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), rimMat);
        hub.rotation.z = Math.PI / 2; hub.position.set(wx, 0.1, wz);
        g.add(wheel, hub);
      });
    } else if (boardDef.shape === "surf") {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 4), rimMat);
      tip.scale.set(1.0, 0.25, 1.0); tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0.14, -1.22);
      g.add(tip);
    }
    return g;
  }

  // ==================== MODÈLE 3D PERSONNAGE CARTOON STYLISÉ (10 DESIGN UNIQUES) ====================
  function buildCharacterMesh(charDef, boardDef, tex, isAi) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: charDef.skin, roughness: 0.56 });
    const hairMat = new THREE.MeshStandardMaterial({ color: charDef.hair, roughness: 0.42 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: charDef.jacket, roughness: 0.46 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: charDef.shirt, roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: charDef.pants, roughness: 0.72 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: charDef.shoes, roughness: 0.35 });
    const accentMat = new THREE.MeshStandardMaterial({ color: charDef.accent, roughness: 0.36 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const irisMat = new THREE.MeshBasicMaterial({ color: charDef.iris });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Torse superposé cartoon
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.38), jacketMat);
    torso.position.y = 1.18;
    const frontTee = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.41), shirtMat);
    frontTee.position.set(0, 1.16, -0.02);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.42), darkMat);
    belt.position.y = 0.85;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.44), accentMat);
    buckle.position.y = 0.85;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), accentMat);
    pack.position.set(0, 1.22, 0.27);
    bodyPivot.add(torso, frontTee, belt, buckle, pack);

    // Accessoires de buste uniques
    if (charDef.acc === "fur_collar") {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 16), whiteMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 1.56;
      bodyPivot.add(collar);
    } else if (charDef.acc === "red_tie" || charDef.acc === "bow_tie") {
      const tie = charDef.acc === "red_tie"
        ? new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.08), accentMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), accentMat);
      tie.position.set(0, charDef.acc === "red_tie" ? 1.32 : 1.48, -0.24);
      bodyPivot.add(tie);
    } else if (charDef.acc === "headphones") {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 16), darkMat);
      band.rotation.x = Math.PI / 2; band.position.y = 1.55;
      const cL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 10), accentMat);
      cL.rotation.z = Math.PI / 2; cL.position.set(-0.28, 1.54, -0.1);
      const cR = cL.clone(); cR.position.x = 0.28;
      bodyPivot.add(band, cL, cR);
    } else if (charDef.acc === "dragon_wings") {
      const wGeo = new THREE.ConeGeometry(0.38, 0.72, 3);
      const wL = new THREE.Mesh(wGeo, accentMat); wL.rotation.z = 1.15; wL.position.set(-0.48, 1.32, 0.34);
      const wR = new THREE.Mesh(wGeo, accentMat); wR.rotation.z = -1.15; wR.position.set(0.48, 1.32, 0.34);
      bodyPivot.add(wL, wR);
    } else if (charDef.acc === "energy_bow") {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 18, Math.PI * 1.15), accentMat);
      bow.position.set(0, 1.28, 0.38); bow.rotation.z = -Math.PI * 0.55;
      const str = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.05, 0.02), whiteMat);
      str.position.set(0, 1.28, 0.42);
      bodyPivot.add(bow, str);
    } else if (charDef.acc === "gold_badge" || charDef.acc === "lime_badge") {
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), accentMat);
      badge.position.set(0.16, 1.3, -0.22); badge.rotation.y = Math.PI;
      bodyPivot.add(badge);
    }

    // Tête cartoon expressive surdimensionnée (face vers -Z en local)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 18, 16), skinMat);
    head.position.y = 1.98;
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), skinMat); earL.position.set(-0.4, 1.96, 0.02);
    const earR = earL.clone(); earR.position.x = 0.4;
    bodyPivot.add(head, earL, earR);

    // Yeux expressifs + iris + pupilles + reflets + sourcils + nez + sourire
    [-0.15, 0.15].forEach((ex) => {
      const scl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), whiteMat);
      scl.scale.set(0.9, 1.12, 0.48); scl.position.set(ex, 1.98, -0.35);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), irisMat);
      ir.scale.set(0.9, 1.08, 0.45); ir.position.set(ex, 1.98, -0.39);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
      pup.position.set(ex, 1.98, -0.41);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), whiteMat);
      shine.position.set(ex + 0.02, 2.01, -0.42);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.038, 0.05), hairMat);
      brow.position.set(ex, 2.11, -0.36); brow.rotation.z = ex < 0 ? -0.14 : 0.14;
      bodyPivot.add(scl, ir, pup, shine, brow);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    nose.position.set(0, 1.91, -0.41);
    const smile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.04), new THREE.MeshBasicMaterial({ color: 0x7c2d12 }));
    smile.position.set(0, 1.81, -0.38); smile.rotation.z = 0.08;
    bodyPivot.add(nose, smile);

    // Lunettes 3D (Rayan / Bruno)
    if (charDef.glasses === "rect_orange") {
      const gMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
      const fL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.04), gMat); fL.position.set(-0.15, 1.98, -0.42);
      const fR = fL.clone(); fR.position.x = 0.15;
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), gMat); br.position.set(0, 1.99, -0.42);
      bodyPivot.add(fL, fR, br);
    } else if (charDef.glasses === "round_clear") {
      const gMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3 });
      const rL = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 16), gMat); rL.position.set(-0.15, 1.98, -0.42);
      const rR = rL.clone(); rR.position.x = 0.15;
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.03), gMat); br.position.set(0, 1.98, -0.42);
      bodyPivot.add(rL, rR, br);
    }

    // Coiffures & chapeaux sculptés (10 styles uniques)
    if (charDef.hairStyle === "goggles_blonde") {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      crown.position.y = 2.04;
      const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 6), hairMat); s1.position.set(-0.18, 2.38, -0.1); s1.rotation.z = 0.45;
      const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), hairMat); s2.position.set(0.18, 2.4, -0.05); s2.rotation.z = -0.38;
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.11, 16), jacketMat); strap.position.y = 2.18;
      const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 12), accentMat); gL.rotation.x = Math.PI / 2; gL.position.set(-0.15, 2.2, -0.4);
      const gR = gL.clone(); gR.position.x = 0.15;
      bodyPivot.add(crown, s1, s2, strap, gL, gR);
    } else if (charDef.hairStyle === "frost_tuft") {
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      base.position.y = 2.04;
      const tL = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 7), hairMat); tL.position.set(-0.34, 2.36, 0.02); tL.rotation.z = 0.95;
      const tR = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 7), hairMat); tR.position.set(0.34, 2.36, 0.02); tR.rotation.z = -0.95;
      const tM = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 7), hairMat); tM.position.set(0, 2.48, -0.04);
      bodyPivot.add(base, tL, tR, tM);
    } else if (charDef.hairStyle === "spiky_teal") {
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      base.position.y = 2.04;
      [[-0.28, 2.38, 0.55], [0, 2.5, 0], [0.28, 2.38, -0.55], [-0.15, 2.42, 0.25], [0.15, 2.42, -0.25]].forEach(([x, y, rz]) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.46, 6), hairMat);
        sp.position.set(x, y, 0); sp.rotation.z = rz;
        bodyPivot.add(sp);
      });
    } else if (charDef.hairStyle === "bunny_beanie") {
      const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), whiteMat);
      beanie.position.y = 2.05;
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.14), whiteMat); eL.position.set(-0.46, 2.15, 0.06); eL.rotation.z = 0.72;
      const eR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.14), whiteMat); eR.position.set(0.46, 2.15, 0.06); eR.rotation.z = -0.72;
      const inL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.16), new THREE.MeshBasicMaterial({ color: 0xf472b6 })); inL.position.set(-0.46, 2.12, 0.06); inL.rotation.z = 0.72;
      const inR = inL.clone(); inR.position.x = 0.46; inR.rotation.z = -0.72;
      bodyPivot.add(beanie, eL, eR, inL, inR);
    } else if (charDef.hairStyle === "star_trucker") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ color: 0x4d7c0f }));
      cap.position.y = 2.05;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.42), darkMat); brim.position.set(0, 2.08, -0.34);
      const star = new THREE.Mesh(new THREE.CircleGeometry(0.1, 5), accentMat); star.position.set(0, 2.26, -0.4); star.rotation.y = Math.PI;
      const pL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), hairMat); pL.position.set(-0.34, 1.84, 0.18);
      const pR = pL.clone(); pR.position.x = 0.34;
      bodyPivot.add(cap, brim, star, pL, pR);
    } else if (charDef.hairStyle === "neon_mohawk") {
      const side = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0x365314 }));
      side.position.y = 2.04;
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48 - i * 0.04, 6), hairMat);
        sp.position.set(0, 2.48 - i * 0.05, -0.22 + i * 0.16); sp.rotation.x = 0.45;
        bodyPivot.add(sp);
      }
      bodyPivot.add(side);
    } else if (charDef.hairStyle === "archer_cap") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ color: 0x6366f1 }));
      cap.position.y = 2.05;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.38), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
      brim.position.set(0, 2.06, -0.34);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 8), hairMat);
      tail.position.set(0, 1.86, 0.48); tail.rotation.x = -0.8;
      bodyPivot.add(cap, brim, tail);
    } else if (charDef.hairStyle === "quiff_crown") {
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      base.position.y = 2.05;
      const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.58), hairMat);
      quiff.position.set(0, 2.4, -0.1); quiff.rotation.x = -0.28;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.22, 6), accentMat);
      crown.position.set(0, 2.6, -0.12);
      bodyPivot.add(base, quiff, crown);
    } else {
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      base.position.y = 2.05;
      const wave = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.28, 0.54), hairMat);
      wave.position.set(0, 2.38, -0.08); wave.rotation.x = -0.22;
      bodyPivot.add(base, wave);
    }

    // Bras articulés avec manches contrastées
    const armL = new THREE.Group(); armL.position.set(-0.45, 1.48, 0);
    const slL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.22), jacketMat); slL.position.y = -0.12;
    const hL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), skinMat); hL.position.y = -0.44;
    armL.add(slL, hL);
    const armR = new THREE.Group(); armR.position.set(0.45, 1.48, 0);
    const slR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.22), jacketMat); slR.position.y = -0.12;
    const hR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), skinMat); hR.position.y = -0.44;
    armR.add(slR, hR);
    bodyPivot.add(armL, armR);

    // Jambes + CHUNKY CARTOON SNEAKERS (semelle blanche épaisse + tige vive)
    function makeLeg(sideX) {
      const leg = new THREE.Group(); leg.position.set(sideX, 0.78, 0);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.26, charDef.isShorts ? 0.34 : 0.64, 0.26), pantsMat);
      upper.position.y = charDef.isShorts ? -0.16 : -0.32;
      leg.add(upper);
      if (charDef.isShorts) {
        const calf = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.32, 0.21), skinMat);
        calf.position.y = -0.46;
        leg.add(calf);
      }
      const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.5), shoeMat);
      shoeUpper.position.set(0, -0.63, -0.08);
      const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.56), whiteMat);
      shoeSole.position.set(0, -0.75, -0.08);
      leg.add(shoeUpper, shoeSole);
      return { leg, shoeUpper };
    }
    const L = makeLeg(-0.19), R = makeLeg(0.19);
    bodyPivot.add(L.leg, R.leg);

    // Skateboard 3D équipé
    const boardGroup = buildBoardMesh(boardDef, tex);
    boardGroup.visible = false;
    root.add(boardGroup);

    // Jetpack
    const jetGroup = new THREE.Group();
    const tankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.68, 10);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.45, roughness: 0.35 });
    const tankL = new THREE.Mesh(tankGeo, tankMat); tankL.position.set(-0.18, 1.2, 0.42);
    const tankR = tankL.clone(); tankR.position.x = 0.18;
    const flameMat = new THREE.SpriteMaterial({ map: tex.flameGlow, transparent: true, depthWrite: false });
    const flameL = new THREE.Sprite(flameMat); flameL.position.set(-0.18, 0.56, 0.42); flameL.scale.set(0.55, 0.9, 1);
    const flameR = new THREE.Sprite(flameMat); flameR.position.set(0.18, 0.56, 0.42); flameR.scale.set(0.55, 0.9, 1);
    jetGroup.add(tankL, tankR, flameL, flameR);
    jetGroup.visible = false;
    bodyPivot.add(jetGroup);

    // Étoiles de crash
    const dizzyGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.dizzyStar, transparent: true }));
      st.scale.set(0.42, 0.42, 1); st.position.set(Math.cos(a) * 0.65, 2.75, Math.sin(a) * 0.65);
      dizzyGroup.add(st);
    }
    dizzyGroup.visible = false;
    root.add(dizzyGroup);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({ map: tex.blobShadow, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04;
    root.add(shadow);

    if (isAi) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.aiBadge, transparent: true }));
      sprite.scale.set(1.05, 0.5, 1); sprite.position.set(0, 3.0, 0);
      root.add(sprite);
    }

    root.userData = {
      bodyPivot, armL, armR, legL: L.leg, legR: R.leg, shoeMeshL: L.shoeUpper, shoeMeshR: R.shoeUpper,
      boardGroup, jetGroup, flameL, flameR, dizzyGroup, shadow,
      defaultShoe: charDef.shoes
    };
    return root;
  }

  // ==================== GARDE ARTICULÉ ====================
  function buildGuardMesh(tex) {
    const g = new THREE.Group();
    const navy = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe9b48b, roughness: 0.65 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.96, 0.5), navy); body.position.y = 1.08;
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.09, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    badge.position.set(0.2, 1.24, -0.26); badge.rotation.y = Math.PI;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), skin); head.position.y = 1.88;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.74), dark); cap.position.y = 2.18;

    const armL = new THREE.Group(); armL.position.set(-0.54, 1.4, 0);
    const aL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), navy); aL.position.y = -0.24; armL.add(aL);
    const armR = new THREE.Group(); armR.position.set(0.54, 1.4, 0);
    const aR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.22), navy); aR.position.y = -0.24; armR.add(aR);
    const legL = new THREE.Group(); legL.position.set(-0.22, 0.64, 0);
    const lL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), dark); lL.position.y = -0.3; legL.add(lL);
    const legR = new THREE.Group(); legR.position.set(0.22, 0.64, 0);
    const lR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), dark); lR.position.y = -0.3; legR.add(lR);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: tex.blobShadow, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04;
    g.add(body, badge, head, cap, armL, armR, legL, legR, sh);
    g.userData = { armL, armR, legL, legR };
    return g;
  }

  // ==================== ENVIRONNEMENT PROPRE (LAMPADAIRES LATÉRAUX UNIQUEMENT) ====================
  function buildEnvironmentSegment(segIndex, tex) {
    const g = new THREE.Group();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(10.2, SEG_LEN), new THREE.MeshStandardMaterial({ map: tex.trackBed, roughness: 0.9 }));
    ground.rotation.x = -Math.PI / 2; ground.position.z = -SEG_LEN / 2;
    g.add(ground);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0x3b4559, roughness: 0.85 });
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, SEG_LEN), curbMat); curbL.position.set(-5.85, 0.17, -SEG_LEN / 2);
    const curbR = curbL.clone(); curbR.position.x = 5.85;
    const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, SEG_LEN), stripMat); stripL.position.set(-4.58, 0.18, -SEG_LEN / 2);
    const stripR = stripL.clone(); stripR.position.x = 4.58;
    g.add(curbL, curbR, stripL, stripR);

    const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.22 });
    LANE_X.forEach((lx) => {
      [-0.58, 0.58].forEach((off) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, SEG_LEN), railMat);
        rail.position.set(lx + off, 0.065, -SEG_LEN / 2);
        g.add(rail);
      });
    });

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const globeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 5.8, 6), poleMat); pL.position.set(-4.95, 2.9, -SEG_LEN / 2);
    const pR = pL.clone(); pR.position.x = 4.95;
    const gL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), globeMat); gL.position.set(-4.95, 5.9, -SEG_LEN / 2);
    const gR = gL.clone(); gR.position.x = 4.95;
    g.add(pL, pR, gL, gR);

    const roofColors = [0x6e7b8b, 0x7d6d68, 0x5c7275, 0x7a707d];
    const buildings = [];
    for (let i = 0; i < 2; i++) {
      const bz = -6.5 - i * 13;
      const hL = 9 + ((segIndex * 3 + i * 5) % 6);
      const hR = 9 + ((segIndex * 5 + i * 2) % 6);
      const bL = new THREE.Mesh(new THREE.BoxGeometry(6.4, hL, 12.6), new THREE.MeshStandardMaterial({ map: tex.facades[(segIndex + i) % tex.facades.length], roughness: 0.85 }));
      bL.position.set(-9.4, hL / 2, bz);
      const rL = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.6, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i) % roofColors.length], roughness: 0.85 }));
      rL.rotation.y = Math.PI / 4; rL.scale.set(0.74, 1, 1.32); rL.position.set(-9.5, hL + 1.25, bz);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(6.4, hR, 12.6), new THREE.MeshStandardMaterial({ map: tex.facades[(segIndex + i + 2) % tex.facades.length], roughness: 0.85 }));
      bR.position.set(9.4, hR / 2, bz);
      const rR = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.6, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i + 1) % roofColors.length], roughness: 0.85 }));
      rR.rotation.y = Math.PI / 4; rR.scale.set(0.74, 1, 1.32); rR.position.set(9.5, hR + 1.25, bz);
      g.add(bL, rL, bR, rR);
      buildings.push({ bL, rL, bR, rR });
    }
    g.userData = { buildings };
    return g;
  }

  function recycleSegment(seg, seed) {
    seg.position.z -= NUM_SEGS * SEG_LEN;
    const buildings = seg.userData.buildings;
    if (!buildings) return;
    buildings.forEach((pair, i) => {
      const sL = 0.82 + (((seed + i * 3) % 5) * 0.12);
      const sR = 0.82 + (((seed + i * 7 + 2) % 5) * 0.12);
      const hL = pair.bL.geometry.parameters.height * sL;
      const hR = pair.bR.geometry.parameters.height * sR;
      pair.bL.scale.y = sL; pair.bL.position.y = hL / 2; pair.rL.position.y = hL + 1.25;
      pair.bR.scale.y = sR; pair.bR.position.y = hR / 2; pair.rR.position.y = hR + 1.25;
    });
  }

  // ==================== LIGNES DE VITESSE ====================
  const speedLines = Array.from({ length: 24 }, (_, i) => ({
    side: i % 2 === 0 ? -1 : 1,
    yFrac: Math.random(),
    len: 0.14 + Math.random() * 0.16,
    speed: 1.6 + Math.random() * 1.4,
    alpha: 0.25 + Math.random() * 0.45,
    width: 1.5 + Math.random() * 2.2
  }));
  let fxCanvas = null, fxCtx = null;

  function renderSpeedLines(dt, intensity) {
    if (!fxCanvas || !fxCtx) return;
    const w = fxCanvas.width, h = fxCanvas.height;
    fxCtx.clearRect(0, 0, w, h);
    if (intensity <= 0.02) return;
    fxCtx.lineCap = "round";
    for (let i = 0; i < speedLines.length; i++) {
      const ln = speedLines[i];
      ln.yFrac += dt * ln.speed * (0.7 + intensity * 1.3);
      if (ln.yFrac > 1.25) ln.yFrac = -0.2;
      const edgeX = ln.side < 0 ? w * (0.02 + (i % 4) * 0.028) : w * (0.98 - (i % 4) * 0.028);
      const y1 = ln.yFrac * h;
      const y2 = y1 - ln.len * h * (0.7 + intensity * 0.5);
      fxCtx.strokeStyle = i % 3 === 0
        ? `rgba(125, 211, 252, ${Math.min(0.65, ln.alpha * intensity)})`
        : `rgba(255, 255, 255, ${Math.min(0.55, ln.alpha * intensity)})`;
      fxCtx.lineWidth = ln.width;
      fxCtx.beginPath(); fxCtx.moveTo(edgeX + ln.side * 6, y1); fxCtx.lineTo(edgeX - ln.side * 4, y2); fxCtx.stroke();
    }
  }

  // ==================== MOTEUR & ÉTAT ====================
  let renderer = null, scene = null, camera = null, textures = null, particles = null;
  let sharedAssets = null, obstaclePool = null, pickupPool = null;
  let skylineMesh = null, envSegments = [];
  let playerMesh = null, aiMesh = null, guardMesh = null;
  let activeObstacles = [], activePickups = [];
  let popupTimer = null, coinPopTimer = null;
  let lastPowerSig = "";
  let chunkCounter = 0;
  let baseFov = 72;
  let isPortrait = true;
  let deathOutcome = "crash";
  let currentTab = "chars";

  const state = {
    initialized: false, loading: false, active: false, phase: "idle",
    mode: "vs_ai", difficulty: "extreme",
    rafId: null, lastTime: 0, worldTime: 0, distance: 0, lastDistInt: 0,
    score: 0, runCoins: 0, speed: 28, nextSpawnZ: -48,
    guardTimer: 5.0, guardThreatTimer: 0, boardCooldown: 0, introSwoop: 0,
    shakeTimer: 0, dustTimer: 0, sparkTimer: 0, toastTimer: 0,
    freeBoardUsed: false, boostReady: true, nextBoostCoins: 40,
    lastLaneSwitchTime: 0, queuedAction: null, queuedTimer: 0,
    jetpackCleared: false,
    player: {
      charId: "kimo", boardId: "classic",
      lane: 0, prevLane: 0, targetLane: 0, x: 0, vx: 0, y: 0, vy: 0,
      squash: 1, rollTimer: 0, rollAngle: 0, pendingRoll: false, coyoteTimer: 0,
      boardTimer: 0, boardHits: 1, jetpackTimer: 0, pogoTimer: 0,
      sneakersTimer: 0, magnetTimer: 0, multTimer: 0, shield: false,
      invulnTimer: 0, alive: true, deathTimer: 0, runPhase: 0
    },
    ai: {
      charId: "nora", boardId: "classic", lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      rollTimer: 0, alive: true, distance: 0, score: 0, zOffset: -4.2, runPhase: 1.5, decisionTimer: 0
    }
  };

  let touchStartX = 0, touchStartY = 0, touchHandled = false, lastTapTime = 0;

  function showToast(msg) {
    state.toastTimer = 1.9;
    const el = document.getElementById("runner-toast");
    if (el) { el.textContent = msg; el.classList.remove("hidden"); }
  }

  function clearNotifications() {
    state.toastTimer = 0;
    document.getElementById("runner-toast")?.classList.add("hidden");
    const mp = document.getElementById("sr-mission-popup");
    if (mp) { mp.classList.remove("show"); mp.classList.add("hidden"); }
    clearTimeout(popupTimer);
  }

  function showMissionPopup(title, subtitle) {
    const el = document.getElementById("sr-mission-popup");
    const tEl = document.getElementById("sr-mission-popup-title");
    const sEl = document.getElementById("sr-mission-popup-sub");
    if (!el || !tEl || !sEl) return;
    tEl.textContent = title; sEl.textContent = subtitle;
    el.classList.remove("hidden"); el.classList.remove("show");
    void el.offsetWidth; el.classList.add("show");
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => { el.classList.remove("show"); el.classList.add("hidden"); }, 2700);
  }

  function hookMissionCallbacks() {
    if (!window.AtlasMissions) return;
    window.AtlasMissions.onMissionComplete = (m) => {
      const l = getLang();
      const lbl = l === "ar" ? m.labelAr : l === "en" ? m.labelEn : m.labelFr;
      showMissionPopup(`🏆 ${t("missionDone")}`, lbl);
      playSfx("mission"); renderMissionsPanel();
    };
    window.AtlasMissions.onSetComplete = ({ newMultiplier }) => {
      showMissionPopup(`🔥 ${t("setDone")}`, `${t("multUp")} → x${newMultiplier} !`);
      playSfx("win"); renderMissionsPanel(); updateHud();
    };
  }

  function renderMissionsPanel() {
    const listEl = document.getElementById("runner-missions-list");
    const headEl = document.getElementById("runner-missions-header");
    if (!listEl || !window.AtlasMissions) return;
    const ms = window.AtlasMissions.getState();
    const l = getLang();
    if (headEl) headEl.textContent = `🎯 ${t("missionsHeader")} · ${t("seriesLabel")} #${ms.setIndex} · x${ms.multiplier}`;
    listEl.innerHTML = ms.missions.map((m) => {
      const lbl = l === "ar" ? m.labelAr : l === "en" ? m.labelEn : m.labelFr;
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      return `<div class="sr-mission-row ${m.completed ? "done" : ""}">
        <div class="sr-mission-top"><span>${m.completed ? "✅ " : ""}${lbl}</span><strong>${m.progress}/${m.target}</strong></div>
        <div class="sr-mission-bar"><span style="width:${pct}%"></span></div>
      </div>`;
    }).join("");
  }

  function setShopTab(tab) {
    currentTab = tab;
    document.querySelectorAll("[data-sr-tab]").forEach((btn) => {
      const on = btn.dataset.srTab === tab;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll("[data-sr-panel]").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.srPanel !== tab);
    });
  }

  async function initThreeAsync() {
    if (state.initialized) return true;
    if (state.loading) return false;
    const canvas = document.getElementById("runner-canvas");
    if (!canvas || !window.THREE || !window.AtlasAssets) return false;
    state.loading = true;
    fxCanvas = document.getElementById("runner-fx-canvas");
    fxCtx = fxCanvas ? fxCanvas.getContext("2d") : null;
    const loader = document.getElementById("sr-loader");
    const fill = document.getElementById("sr-loader-fill");
    if (loader) loader.classList.remove("hidden");

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    textures = await window.AtlasAssets.loadAll(renderer, (pct) => { if (fill) fill.style.width = `${pct}%`; });

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xcfe8fa, 58, 138);

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(148, 24, 16),
      new THREE.MeshBasicMaterial({ map: textures.skyDome, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    skylineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 32),
      new THREE.MeshBasicMaterial({ map: textures.skylineFar, transparent: true, fog: false, depthWrite: false })
    );
    skylineMesh.position.set(0, 11.5, -112);
    scene.add(skylineMesh);

    camera = new THREE.PerspectiveCamera(72, 1, 0.2, 170);

    scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x3b4559, 1.08));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.05);
    sun.position.set(14, 28, -16);
    scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.45);
    fillLight.position.set(-14, 12, 18);
    scene.add(fillLight);

    sharedAssets = buildSharedAssets(textures);
    obstaclePool = new ObstaclePool(scene, sharedAssets);
    pickupPool = new PickupPool(scene, sharedAssets);
    particles = new ParticlePool(scene, textures);

    envSegments = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = buildEnvironmentSegment(i, textures);
      seg.position.z = -i * SEG_LEN + SEG_LEN * 0.5;
      scene.add(seg);
      envSegments.push(seg);
    }

    guardMesh = buildGuardMesh(textures);
    guardMesh.position.set(0, 0, 4.8);
    scene.add(guardMesh);

    hookMissionCallbacks();
    bindUI();
    state.initialized = true;
    state.loading = false;
    if (loader) loader.classList.add("hidden");
    resize();
    return true;
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    const aspect = w / Math.max(1, h);
    isPortrait = aspect < 0.72;
    baseFov = isPortrait ? 72 : 58;
    camera.aspect = aspect; camera.fov = baseFov; camera.updateProjectionMatrix();
    if (fxCanvas) { fxCanvas.width = w; fxCanvas.height = h; }
  }

  function releaseAllDynamic() {
    activeObstacles.forEach((o) => obstaclePool.release(o));
    activePickups.forEach((p) => pickupPool.release(p));
    activeObstacles = []; activePickups = [];
    if (particles) particles.clear();
  }

  function rebuildAvatars() {
    if (playerMesh) scene.remove(playerMesh);
    if (aiMesh) scene.remove(aiMesh);
    playerMesh = buildCharacterMesh(getChar(state.player.charId), getBoard(state.player.boardId), textures, false);
    scene.add(playerMesh);
    aiMesh = buildCharacterMesh(getChar(state.ai.charId), getBoard("classic"), textures, true);
    aiMesh.visible = state.mode === "vs_ai" && state.phase !== "idle";
    scene.add(aiMesh);
  }

  function addObstacle(type, lane, z, moveSpeed = 0) {
    const obj = obstaclePool.acquire(type, lane, z, moveSpeed);
    activeObstacles.push(obj); return obj;
  }
  function addPickup(kind, lane, y, z) {
    const pk = pickupPool.acquire(kind, lane, y, z);
    activePickups.push(pk); return pk;
  }
  function spawnCoinLine(lane, startZ, count, stepZ, y = 0.78) {
    for (let i = 0; i < count; i++) addPickup("coin", lane, y, startZ - i * stepZ);
  }
  function spawnCoinArc(lane, centerZ, spanZ, count, baseY, peakY) {
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0.5 : i / (count - 1);
      addPickup("coin", lane, baseY + Math.sin(u * Math.PI) * (peakY - baseY), centerZ + (0.5 - u) * spanZ);
    }
  }
  function pickRandomPowerKind() {
    const r = Math.random();
    if (r < 0.14) return "box";
    if (r < 0.30) return "pogo";
    if (r < 0.48) return "sneakers";
    if (r < 0.66) return "magnet";
    if (r < 0.80) return "jetpack";
    if (r < 0.90) return "mult";
    return "board";
  }

  // ==================== 5 SECTIONS CURATÉES SUBWAY SURFERS ====================
  function spawnSectionAt(baseZ) {
    const cfg = DIFFICULTIES[state.difficulty];
    const sec = Math.floor(Math.random() * 5);

    if (sec === 0) {
      // Section 1 : Autoroute Rampe → Toit enchaîné
      const rLane = [-1, 0, 1][Math.floor(Math.random() * 3)];
      const other = [-1, 0, 1].filter((l) => l !== rLane);
      addObstacle("train_ramp", rLane, baseZ, 0);
      addPickup("coin", rLane, 1.35, baseZ + 3.2);
      addPickup("coin", rLane, 2.35, baseZ + 1.2);
      spawnCoinLine(rLane, baseZ - 1.5, 4, 2.8, TRAIN_HEIGHT + 0.72);
      addObstacle("train_blue", rLane, baseZ - 20, 0);
      spawnCoinArc(rLane, baseZ - 17, 6.0, 3, TRAIN_HEIGHT + 0.7, TRAIN_HEIGHT + 2.2);
      addPickup(pickRandomPowerKind(), rLane, TRAIN_HEIGHT + 0.95, baseZ - 28);
      if (Math.random() < cfg.doubleChance) addObstacle("train_orange", other[0], baseZ - 6, 0);
      spawnCoinLine(other[1], baseZ + 2, 5, 2.8, 0.78);
    } else if (sec === 1) {
      // Section 2 : Train Express arrivant en face + voie sûre
      const lanes = [-1, 0, 1];
      const safe = lanes[Math.floor(Math.random() * 3)];
      const rest = lanes.filter((l) => l !== safe);
      addObstacle("train_blue", rest[0], baseZ - 6, cfg.movingTrains ? 10 : 0);
      if (Math.random() < cfg.doubleChance) addObstacle("sign_panel", rest[1], baseZ + 2, 0);
      addObstacle("barrier_low", safe, baseZ, 0);
      spawnCoinArc(safe, baseZ, 9.0, 5, 0.85, 2.75);
      addPickup(pickRandomPowerKind(), safe, 0.95, baseZ - 10);
    } else if (sec === 2) {
      // Section 3 : Rythme Bas (saut) → Haut (roulade) → Panneau
      const lanes = [-1, 0, 1];
      const safe = lanes[Math.floor(Math.random() * 3)];
      const rest = lanes.filter((l) => l !== safe);
      addObstacle("barrier_low", safe, baseZ + 2, 0);
      spawnCoinArc(safe, baseZ + 2, 8.8, 5, 0.85, 2.7);
      addObstacle("barrier_high", safe, baseZ - 12, 0);
      spawnCoinLine(safe, baseZ - 9.2, 3, 2.6, 0.56);
      addObstacle("sign_panel", rest[0], baseZ - 4, 0);
      if (Math.random() < cfg.doubleChance) addObstacle("barrier_low", rest[1], baseZ - 6, 0);
    } else if (sec === 3) {
      // Section 4 : Slalom Freight & Panneaux + Boîte Mystère / Pogo
      const mid = 0;
      addObstacle("train_orange", -1, baseZ, 0);
      addObstacle("sign_panel", 1, baseZ - 4, 0);
      spawnCoinLine(mid, baseZ + 2, 5, 2.8, 0.78);
      addPickup(Math.random() < 0.5 ? "box" : "pogo", mid, 0.98, baseZ - 12);
    } else {
      // Section 5 : Double Rampe Parallèle
      addObstacle("train_ramp", -1, baseZ, 0);
      addObstacle("train_ramp", 1, baseZ - 4, 0);
      spawnCoinLine(-1, baseZ - 2, 4, 2.8, TRAIN_HEIGHT + 0.72);
      spawnCoinLine(1, baseZ - 6, 4, 2.8, TRAIN_HEIGHT + 0.72);
      addObstacle("barrier_high", 0, baseZ, 0);
      spawnCoinLine(0, baseZ + 2.5, 3, 2.5, 0.56);
      addPickup(pickRandomPowerKind(), 1, TRAIN_HEIGHT + 0.95, baseZ - 15);
    }
  }

  function setupShowcaseScene() {
    releaseAllDynamic();
    const meta = getMeta();
    state.player.charId = getChar(meta.selectedChar).id;
    state.player.boardId = getBoard(meta.selectedBoard).id;
    state.player.lane = 0; state.player.prevLane = 0; state.player.targetLane = 0;
    state.player.x = 0; state.player.y = 0.25; state.player.vx = 0; state.player.squash = 1;
    state.player.boardTimer = 99; state.player.rollTimer = 0; state.player.deathTimer = 0;
    state.player.alive = true; state.player.invulnTimer = 0;
    state.ai.charId = CHARACTERS.find((c) => c.id !== state.player.charId).id;
    state.ai.alive = false;
    rebuildAvatars();

    // Décor coloré léger derrière la vitrine
    addObstacle("train_blue", -1, -18, 0);
    addObstacle("train_orange", 1, -22, 0);
    guardMesh.visible = false;
    playerMesh.visible = true;
    playerMesh.rotation.y = 0; // Face vers -Z = face à la caméra située à z = -6.8 !
    updateCharacterPose(playerMesh, state.player, true, 0, true);
    renderSpeedLines(0, 0);
    // Caméra 3/4 face reculée pour cadrer TOUT le personnage + sneakers + skate dans le haut de l'écran portrait
    camera.position.set(isPortrait ? 1.45 : 1.35, isPortrait ? 2.15 : 1.9, isPortrait ? -6.8 : -4.8);
    camera.lookAt(0, isPortrait ? -0.85 : 1.05, 0);
  }

  function resetPlayState() {
    releaseAllDynamic();
    clearNotifications();
    const cfg = DIFFICULTIES[state.difficulty];
    const meta = getMeta();
    const sel = getChar(meta.selectedChar);
    const bd = getBoard(meta.selectedBoard);
    const rival = CHARACTERS.find((c) => c.id !== sel.id);

    state.worldTime = 0; state.distance = 0; state.lastDistInt = 0; state.score = 0; state.runCoins = 0;
    state.speed = cfg.baseSpeed; state.guardTimer = 4.6; state.guardThreatTimer = 0;
    state.boardCooldown = 0; state.introSwoop = 0.55; state.jetpackCleared = false;
    state.shakeTimer = 0; state.dustTimer = 0; state.sparkTimer = 0;
    state.freeBoardUsed = false; state.boostReady = true; state.nextBoostCoins = 40;
    state.queuedAction = null; state.queuedTimer = 0; lastPowerSig = "";

    state.player = {
      charId: sel.id, boardId: bd.id,
      lane: 0, prevLane: 0, targetLane: 0, x: 0, vx: 0, y: 0, vy: 0, squash: 1,
      rollTimer: 0, rollAngle: 0, pendingRoll: false, coyoteTimer: 0,
      boardTimer: 0, boardHits: 1, jetpackTimer: 0, pogoTimer: 0,
      sneakersTimer: 0, magnetTimer: 0, multTimer: 0, shield: sel.id === "tarik",
      invulnTimer: 0, alive: true, deathTimer: 0, runPhase: 0
    };
    state.ai = {
      charId: rival.id, boardId: "classic", lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      rollTimer: 0, alive: state.mode === "vs_ai", distance: 0, score: 0, zOffset: -4.2, runPhase: 1.5, decisionTimer: 0
    };

    rebuildAvatars();
    playerMesh.rotation.y = 0; // Face vers -Z (regarde la piste devant lui, dos vers la caméra de poursuite à z = +12.2)
    playerMesh.visible = true;
    guardMesh.visible = true;
    for (let z = -48; z > -150; z -= 34) spawnSectionAt(z);
    state.nextSpawnZ = -152;
    playSfx("whistle");

    if (window.AtlasMissions) {
      window.AtlasMissions.startRun();
      renderMissionsPanel();
    }
  }

  function getFloorHeight(x, z, curY) {
    let floor = 0;
    for (let i = 0; i < activeObstacles.length; i++) {
      const o = activeObstacles[i];
      if (o.type === "barrier_low" || o.type === "barrier_high" || o.type === "sign_panel") continue;
      if (Math.abs(LANE_X[o.lane + 1] - x) > 1.18) continue;
      const frontZ = o.z + o.rampLen, backZ = o.z - o.len;
      if (z <= frontZ && z >= backZ) {
        if (o.rampLen > 0 && z >= o.z) floor = Math.max(floor, Math.max(0, Math.min(1, (frontZ - z) / o.rampLen)) * o.height);
        else if (curY >= o.height - 0.65) floor = Math.max(floor, o.height);
      }
    }
    return floor;
  }

  function updateCharacterPose(mesh, ent, onBoard, dt, isShowcase = false) {
    if (!mesh) return;
    const ud = mesh.userData;
    mesh.position.set(ent.x, ent.y, ent.zOffset || 0);

    const fl = isShowcase ? 0 : getFloorHeight(ent.x, ent.zOffset || 0, ent.y);
    const heightDiff = Math.max(0, ent.y - fl);
    ud.shadow.position.y = -heightDiff + 0.05;
    const sc = Math.max(0.42, 1.0 - heightDiff * 0.14);
    ud.shadow.scale.set(sc, sc, 1);
    ud.shadow.material.opacity = Math.max(0.18, 0.88 - heightDiff * 0.16);

    ent.squash = (ent.squash || 1) + (1 - (ent.squash || 1)) * Math.min(1, dt * 11);
    const invSq = 1 / Math.sqrt(Math.max(0.7, ent.squash));
    ud.bodyPivot.scale.set(invSq, ent.squash, invSq);

    ud.boardGroup.visible = onBoard && ent.alive !== false;
    ud.jetGroup.visible = Boolean(ent.jetpackTimer > 0 && ent.alive !== false);
    ud.dizzyGroup.visible = Boolean(ent.alive === false);

    if (ent.alive === false) {
      const prog = 1 - Math.max(0, ent.deathTimer / 0.85);
      ud.dizzyGroup.rotation.y += dt * 5.2;
      ud.bodyPivot.rotation.y = 0;
      ud.bodyPivot.rotation.x = Math.min(1.42, prog * 2.2);
      ud.bodyPivot.rotation.z = Math.sin(prog * Math.PI * 2) * 0.25;
      ud.bodyPivot.position.y = Math.max(0.18, Math.sin(prog * Math.PI) * 0.85);
      ud.armL.rotation.x = -1.35 + Math.sin(prog * 10) * 0.35;
      ud.armR.rotation.x = -1.1 - Math.sin(prog * 10) * 0.35;
      ud.legL.rotation.x = 0.7; ud.legR.rotation.x = -0.45;
      return;
    }

    if (ent.jetpackTimer > 0) {
      const f = 0.82 + Math.random() * 0.65;
      ud.flameL.scale.set(0.55, f, 1); ud.flameR.scale.set(0.55, f, 1);
    }

    const shoeCol = ent.sneakersTimer > 0 ? 0x22c55e : ud.defaultShoe;
    ud.shoeMeshL.material.color.setHex(shoeCol);
    ud.shoeMeshR.material.color.setHex(shoeCol);

    if (!isShowcase) {
      mesh.rotation.z = (ent.x - LANE_X[ent.targetLane + 1]) * 0.14;
    } else {
      mesh.rotation.z = 0;
    }

    if (ent.rollTimer > 0) {
      ent.rollAngle = (ent.rollAngle || 0) - dt * 11.5;
      ud.bodyPivot.rotation.x = ent.rollAngle; ud.bodyPivot.position.y = -0.22;
      ud.armL.rotation.x = -1.1; ud.armR.rotation.x = -1.1;
      ud.legL.rotation.x = 1.0; ud.legR.rotation.x = 1.0;
    } else if (ent.jetpackTimer > 0) {
      ent.rollAngle = 0; ud.bodyPivot.rotation.y = 0; ud.bodyPivot.rotation.x = 0.38;
      ud.bodyPivot.position.y = Math.sin(state.worldTime * 8) * 0.08;
      ud.armL.rotation.z = 0.35; ud.armR.rotation.z = -0.35;
      ud.armL.rotation.x = -0.8; ud.armR.rotation.x = -0.8;
      ud.legL.rotation.x = 0.25; ud.legR.rotation.x = 0.45;
    } else if (onBoard) {
      ent.rollAngle = 0; ud.bodyPivot.rotation.x = 0.08; ud.bodyPivot.rotation.y = isShowcase ? 0.32 : 0.36;
      ud.bodyPivot.position.y = Math.sin(state.worldTime * (isShowcase ? 3.5 : 9)) * (isShowcase ? 0.05 : 0.03) + 0.14;
      ud.armL.rotation.z = isShowcase ? 0.72 : 1.15; ud.armR.rotation.z = isShowcase ? -0.72 : -1.15;
      ud.armL.rotation.x = 0.1; ud.armR.rotation.x = -0.1;
      ud.legL.rotation.x = -0.16; ud.legR.rotation.x = 0.2;
    } else if (ent.y > fl + 0.35) {
      ent.rollAngle = 0; ud.bodyPivot.rotation.y = 0; ud.bodyPivot.rotation.x = 0.18; ud.bodyPivot.position.y = 0;
      ud.armL.rotation.z = 0.45; ud.armR.rotation.z = -0.45;
      ud.armL.rotation.x = -0.7; ud.armR.rotation.x = -0.7;
      ud.legL.rotation.x = -0.55; ud.legR.rotation.x = 0.35;
    } else {
      ent.rollAngle = 0; ud.bodyPivot.rotation.y = 0; ud.bodyPivot.rotation.x = 0.11;
      ud.bodyPivot.position.y = Math.abs(Math.sin(ent.runPhase * 2)) * 0.12;
      const swing = Math.sin(ent.runPhase * 2) * 0.88;
      ud.armL.rotation.z = 0.14; ud.armR.rotation.z = -0.14;
      ud.armL.rotation.x = swing; ud.armR.rotation.x = -swing;
      ud.legL.rotation.x = -swing; ud.legR.rotation.x = swing;
    }
  }

  // ==================== CONTRÔLES PRO (COYOTE, JUMP-CANCEL, FAST-DROP, ZAP) ====================
  function moveLeft() {
    if (state.phase !== "playing") return;
    if (state.player.targetLane > -1) {
      state.player.prevLane = state.player.targetLane;
      state.player.targetLane -= 1;
      state.lastLaneSwitchTime = state.worldTime;
      const bd = getBoard(state.player.boardId);
      if (state.player.boardTimer > 0 && bd.power === "zap") {
        state.player.x = LANE_X[state.player.targetLane + 1];
        particles.emitBoardSparks("cyanSpark", state.player.x, state.player.y, 0, 5);
      }
      if (window.AtlasMissions) window.AtlasMissions.record("lane_changes", 1);
    }
  }
  function moveRight() {
    if (state.phase !== "playing") return;
    if (state.player.targetLane < 1) {
      state.player.prevLane = state.player.targetLane;
      state.player.targetLane += 1;
      state.lastLaneSwitchTime = state.worldTime;
      const bd = getBoard(state.player.boardId);
      if (state.player.boardTimer > 0 && bd.power === "zap") {
        state.player.x = LANE_X[state.player.targetLane + 1];
        particles.emitBoardSparks("cyanSpark", state.player.x, state.player.y, 0, 5);
      }
      if (window.AtlasMissions) window.AtlasMissions.record("lane_changes", 1);
    }
  }
  function doJump(fromBuffer = false) {
    if (state.phase !== "playing" || state.player.jetpackTimer > 0) return;
    const p = state.player;
    const floor = getFloorHeight(p.x, 0, p.y);
    const canJump = p.y <= floor + 0.22 || p.coyoteTimer > 0;
    if (canJump) {
      const ch = getChar(p.charId);
      const bd = getBoard(p.boardId);
      const hasSuperJump = p.sneakersTimer > 0 || (p.boardTimer > 0 && (bd.power === "super_jump" || bd.power === "rocket" || bd.power === "all_star"));
      let vy = hasSuperJump ? 20.2 : 14.6;
      if (ch.id === "milo") vy *= 1.09;
      p.vy = vy;
      p.squash = 1.25;
      p.rollTimer = 0; // Jump-cancel instantané !
      p.pendingRoll = false;
      p.coyoteTimer = 0;
      particles.emitDust(p.x, floor, 0, 5);
      playSfx("jump");
      if (window.AtlasMissions) window.AtlasMissions.record("jumps", 1);
    } else if (!fromBuffer) {
      state.queuedAction = "jump";
      state.queuedTimer = 0.16;
    }
  }
  function doRoll() {
    if (state.phase !== "playing" || state.player.jetpackTimer > 0) return;
    const p = state.player;
    const floor = getFloorHeight(p.x, 0, p.y);
    if (p.y > floor + 0.28) {
      p.vy = -34; // Fast-drop slam !
      p.pendingRoll = true;
    } else {
      p.rollTimer = 0.62;
      p.squash = 0.78;
      particles.emitDust(p.x, floor, 0, 5);
    }
    playSfx("roll");
    if (window.AtlasMissions) window.AtlasMissions.record("rolls", 1);
  }
  function activateHoverboard() {
    if (state.phase !== "playing" || state.player.boardTimer > 0 || state.boardCooldown > 0) return;
    const bd = getBoard(state.player.boardId);
    const hits = bd.power === "double_shield" ? 2 : 1;
    if (state.player.charId === "ziko" && !state.freeBoardUsed) {
      state.freeBoardUsed = true;
      state.player.boardTimer = POWER_DURATIONS.board;
      state.player.boardHits = hits;
      playSfx("power"); showToast(`🛹 ${bd.name} !`);
      if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
      updateHud(); return;
    }
    const meta = getMeta();
    if (meta.hoverboards <= 0) { showToast("🛹 0!"); return; }
    mutateMeta((m) => { m.hoverboards = Math.max(0, m.hoverboards - 1); });
    state.player.boardTimer = POWER_DURATIONS.board;
    state.player.boardHits = hits;
    playSfx("power"); showToast(`🛹 ${bd.name} !`);
    if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
    updateHud();
  }
  function activateBoost() {
    if (state.phase !== "playing" || !state.boostReady || state.player.sneakersTimer > 0) return;
    state.boostReady = false;
    state.player.sneakersTimer = POWER_DURATIONS.sneakers * (state.player.charId === "bruno" ? 1.25 : 1);
    playSfx("power"); showToast("👟 " + t("sneakersOn"));
    if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
    updateHud();
  }

  function triggerCoinPop() {
    const el = document.getElementById("runner-coins-val");
    if (!el) return;
    el.classList.add("pop");
    clearTimeout(coinPopTimer);
    coinPopTimer = setTimeout(() => el.classList.remove("pop"), 140);
  }

  function blastObstaclesAhead(distAhead = 28) {
    for (let i = activeObstacles.length - 1; i >= 0; i--) {
      const o = activeObstacles[i];
      if (o.z > -distAhead && o.z - o.len < 4) {
        obstaclePool.release(o);
        activeObstacles.splice(i, 1);
      }
    }
  }

  function stepPlaying(dt) {
    const cfg = DIFFICULTIES[state.difficulty];
    const p = state.player;
    const ch = getChar(p.charId);
    const bd = getBoard(p.boardId);
    state.worldTime += dt;
    if (state.introSwoop > 0) state.introSwoop = Math.max(0, state.introSwoop - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.guardTimer > 0) state.guardTimer = Math.max(0, state.guardTimer - dt);
    if (state.guardThreatTimer > 0) state.guardThreatTimer = Math.max(0, state.guardThreatTimer - dt);
    if (state.boardCooldown > 0) state.boardCooldown = Math.max(0, state.boardCooldown - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (state.toastTimer > 0) {
      state.toastTimer = Math.max(0, state.toastTimer - dt);
      if (state.toastTimer === 0) document.getElementById("runner-toast")?.classList.add("hidden");
    }

    const boardSpeed = p.boardTimer > 0 && (bd.power === "speed" || bd.power === "all_star") ? 1.22 : p.boardTimer > 0 ? 1.07 : 1.0;
    const speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + state.worldTime * cfg.accel) * (p.jetpackTimer > 0 ? 1.42 : boardSpeed);
    state.speed = speed;
    const dz = speed * dt;
    const missionMult = window.AtlasMissions ? window.AtlasMissions.getMultiplier() : 1;
    const boardMult = p.boardTimer > 0 && bd.power === "double_score" ? 2 : 1;
    const mult = missionMult * (p.multTimer > 0 ? 2 : 1) * boardMult * (ch.id === "maya" ? 1.25 : 1);

    state.distance += dz * 0.5;
    state.score += dz * 1.9 * mult;
    const distInt = Math.floor(state.distance);
    if (distInt > state.lastDistInt) {
      if (window.AtlasMissions) {
        window.AtlasMissions.record("distance", distInt - state.lastDistInt);
        window.AtlasMissions.recordMax("score", state.score);
      }
      state.lastDistInt = distInt;
    }

    if (p.boardTimer > 0) p.boardTimer = Math.max(0, p.boardTimer - dt);
    if (p.jetpackTimer > 0) {
      p.jetpackTimer = Math.max(0, p.jetpackTimer - dt);
      if (p.jetpackTimer < 0.65 && !state.jetpackCleared) {
        state.jetpackCleared = true;
        blastObstaclesAhead(26);
      }
    } else state.jetpackCleared = false;
    if (p.pogoTimer > 0) p.pogoTimer = Math.max(0, p.pogoTimer - dt);
    if (p.sneakersTimer > 0) p.sneakersTimer = Math.max(0, p.sneakersTimer - dt);
    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    if (p.multTimer > 0) p.multTimer = Math.max(0, p.multTimer - dt);
    if (p.rollTimer > 0) p.rollTimer = Math.max(0, p.rollTimer - dt);

    if (state.queuedTimer > 0) {
      state.queuedTimer -= dt;
      if (state.queuedAction === "jump") {
        const flCheck = getFloorHeight(p.x, 0, p.y);
        if (p.y <= flCheck + 0.22 || p.coyoteTimer > 0) {
          state.queuedAction = null; state.queuedTimer = 0; doJump(true);
        }
      }
      if (state.queuedTimer <= 0) state.queuedAction = null;
    }

    if (skylineMesh) textures.skylineFar.offset.x = (state.worldTime * 0.014) % 1;
    envSegments.forEach((seg) => {
      seg.position.z += dz;
      if (seg.position.z > SEG_LEN * 1.2) { chunkCounter += 1; recycleSegment(seg, chunkCounter); }
    });

    const targetX = LANE_X[p.targetLane + 1];
    const stiffness = ch.id === "sami" ? 275 : 210;
    const damping = ch.id === "sami" ? 27 : 23;
    p.vx += ((targetX - p.x) * stiffness - p.vx * damping) * dt;
    p.x += p.vx * dt;

    const hasDrift = p.boardTimer > 0 && (bd.power === "drift" || bd.power === "rocket");
    const hasBoardMagnet = p.boardTimer > 0 && bd.power === "magnet";
    const magnetOn = p.magnetTimer > 0 || hasBoardMagnet;

    let floor = 0;
    if (p.jetpackTimer > 0) {
      p.y += (5.2 - p.y) * Math.min(1, dt * 8); p.vy = 0; p.coyoteTimer = 0.09;
    } else {
      floor = getFloorHeight(p.x, 0, p.y);
      const wasAirborne = p.y > floor + 0.15;
      if (p.y > floor || p.vy > 0) {
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        const grav = p.vy < 0 && (hasDrift || p.pogoTimer > 0) ? 17 : 38;
        p.vy -= grav * dt;
        p.y += p.vy * dt;
        if (p.y <= floor) {
          p.y = floor;
          if (p.pendingRoll) {
            p.pendingRoll = false; p.rollTimer = 0.6; p.squash = 0.72;
            particles.emitDust(p.x, floor, 0, 7);
          } else if (wasAirborne && p.vy < -6) {
            p.squash = 0.78; particles.emitDust(p.x, floor, 0, 6);
          }
          p.vy = 0;
        }
      } else {
        p.y = floor;
        p.coyoteTimer = 0.09; // Coyote time !
        if (p.boardTimer > 0) {
          state.sparkTimer -= dt;
          if (state.sparkTimer <= 0) {
            state.sparkTimer = 0.045;
            particles.emitBoardSparks(bd.spark, p.x, floor, 0, 2);
          }
        } else {
          state.dustTimer -= dt;
          if (state.dustTimer <= 0) { state.dustTimer = 0.13; particles.emitDust(p.x, floor, 0.25, 1); }
        }
      }
    }
    p.runPhase += dt * speed * 0.42;

    // Obstacles & Near-Miss
    for (let i = activeObstacles.length - 1; i >= 0; i--) {
      const o = activeObstacles[i];
      o.z += dz + o.moveSpeed * dt;
      o.mesh.position.z = o.z;
      if (!o.nearMissed && o.z > 0.2 && o.z < 1.6 && state.worldTime - state.lastLaneSwitchTime < 0.7) {
        const dx = Math.abs(LANE_X[o.lane + 1] - p.x);
        if (dx > 1.1 && dx < 2.85) {
          o.nearMissed = true;
          const nmBonus = (ch.id === "rayan" ? 100 : 50) * mult;
          state.score += nmBonus;
          particles.emitNearMiss(p.x, p.y + 0.4, 0);
          showToast(t("nearMiss")); playSfx("near");
          if (window.AtlasMissions) window.AtlasMissions.record("near_miss", 1);
        }
      }
      if (o.z - o.len > 16) { obstaclePool.release(o); activeObstacles.splice(i, 1); }
    }

    // Pièces & power-ups
    const pMult = ch.id === "bruno" ? 1.25 : 1;
    for (let i = activePickups.length - 1; i >= 0; i--) {
      const pk = activePickups[i];
      pk.z += dz;
      pk.mesh.rotation.y += dt * (pk.kind === "coin" ? 4.4 : 2.9);
      if (pk.kind === "coin") {
        const ud = pk.mesh.userData;
        if (ud && ud.glint) {
          const gl = Math.pow(Math.max(0, Math.sin(state.worldTime * 7.5 + ud.phase)), 4);
          ud.glint.material.opacity = gl; ud.glint.scale.set(0.25 + gl * 0.52, 0.25 + gl * 0.52, 1);
        }
        if (!pk.collected && magnetOn && pk.z > -22 && pk.z < 2.2) {
          pk.mesh.position.x += (p.x - pk.mesh.position.x) * Math.min(1, dt * 12);
          pk.y += (p.y + 0.9 - pk.y) * Math.min(1, dt * 12);
          pk.mesh.position.y = pk.y;
        }
      } else {
        pk.y = pk.baseY + Math.sin(state.worldTime * 4.5 + pk.mesh.userData.phase) * 0.16;
        pk.mesh.position.y = pk.y;
      }
      pk.mesh.position.z = pk.z;

      if (!pk.collected && Math.abs(pk.z) < 1.38 && Math.abs(pk.mesh.position.x - p.x) < 1.28 && Math.abs(pk.y - (p.y + 1.0)) < 1.5) {
        pk.collected = true;
        if (pk.kind === "coin") {
          let val = ch.id === "tarik" ? 2 : 1;
          if (ch.id === "lina" && Math.random() < 0.15) val += 1;
          state.runCoins += val; state.score += 18 * mult;
          if (!state.boostReady && state.runCoins >= state.nextBoostCoins) {
            state.boostReady = true; state.nextBoostCoins = state.runCoins + 40;
            showToast("👟 " + t("boostReady"));
          }
          particles.emitCoinBurst(pk.mesh.position.x, pk.y, 0);
          triggerCoinPop(); playSfx("coin");
          if (window.AtlasMissions) window.AtlasMissions.record("coins", val);
        } else if (pk.kind === "pogo") {
          p.vy = 22.5; p.pogoTimer = 1.65; p.rollTimer = 0; p.squash = 1.28;
          playSfx("pogo"); showToast("🦘 " + t("pogoOn"));
          for (let k = 0; k < 7; k++) addPickup("coin", p.targetLane, 3.2 + Math.sin((k / 6) * Math.PI) * 3.0, -10 - k * 3.2);
          if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
        } else if (pk.kind === "box") {
          playSfx("box");
          const rr = Math.random();
          if (rr < 0.4) { state.runCoins += 60; showToast(t("boxCoins").replace("{n}", "60")); }
          else if (rr < 0.68) { state.runCoins += 120; showToast(t("boxCoins").replace("{n}", "120")); }
          else if (rr < 0.85) { mutateMeta((m) => { m.hoverboards += 1; }); showToast(t("boxBoard")); }
          else { p.multTimer = 10; showToast(t("boxMult")); }
          particles.emitCoinBurst(pk.mesh.position.x, pk.y, 0);
          if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
        } else {
          if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
          playSfx("power");
          if (pk.kind === "jetpack") {
            p.jetpackTimer = POWER_DURATIONS.jetpack * pMult;
            showToast("🚀 " + t("jetpackOn"));
            for (let k = 0; k < 16; k++) addPickup("coin", ((Math.floor(k / 3) % 3) - 1), 5.3, -14 - k * 2.8);
          } else if (pk.kind === "sneakers") { p.sneakersTimer = POWER_DURATIONS.sneakers * pMult; showToast("👟 " + t("sneakersOn")); }
          else if (pk.kind === "magnet") { p.magnetTimer = POWER_DURATIONS.magnet * (ch.id === "nora" ? 1.3 : 1) * pMult; showToast("🧲 " + t("magnetOn")); }
          else if (pk.kind === "mult") { p.multTimer = POWER_DURATIONS.mult * pMult; showToast("⭐ " + t("multOn")); }
          else if (pk.kind === "board") {
            if (p.boardTimer <= 0) { p.boardTimer = POWER_DURATIONS.board; p.boardHits = bd.power === "double_shield" ? 2 : 1; showToast(`🛹 ${bd.name} !`); }
            else { mutateMeta((m) => { m.hoverboards += 1; }); showToast("+1 🛹"); }
          }
        }
        pickupPool.release(pk); activePickups.splice(i, 1); continue;
      }
      if (pk.z > 12) { pickupPool.release(pk); activePickups.splice(i, 1); }
    }

    state.nextSpawnZ += dz;
    while (state.nextSpawnZ > -140) {
      spawnSectionAt(state.nextSpawnZ);
      state.nextSpawnZ -= 34 + Math.random() * 10;
    }

    // Collisions avec 2-strike stumble latéral & invulnérabilité
    if (p.jetpackTimer <= 0 && p.pogoTimer <= 0 && p.invulnTimer <= 0) {
      for (let i = 0; i < activeObstacles.length; i++) {
        const o = activeObstacles[i];
        if (Math.abs(LANE_X[o.lane + 1] - p.x) > 1.0) continue;
        if (o.z > -0.5 && o.z - o.len < 0.5) {
          if (o.type === "barrier_low" && p.y > 0.65) continue;
          if (o.type === "barrier_high" && p.rollTimer > 0.05) continue;
          if ((o.type === "train_blue" || o.type === "train_orange" || o.type === "train_ramp") && p.y >= o.height - 0.62) continue;
          const isSideBump = Math.abs(p.x - LANE_X[p.targetLane + 1]) > 0.35 && o.z > 0.35;
          if (handleImpact(isSideBump)) return;
        }
      }
    }

    // IA Rival
    if (state.mode === "vs_ai" && state.ai.alive) {
      const ai = state.ai;
      ai.distance += speed * cfg.aiPace * dt * 0.5;
      ai.score += speed * cfg.aiPace * dt * 2;
      ai.runPhase += dt * speed * 0.42;
      const targetAiZ = Math.max(-18, Math.min(-2.2, -(ai.distance - state.distance) * 0.35 - 4.2));
      ai.zOffset += (targetAiZ - ai.zOffset) * Math.min(1, dt * 4);
      ai.x += (LANE_X[ai.targetLane + 1] - ai.x) * Math.min(1, dt * 13);
      const aiFloor = getFloorHeight(ai.x, ai.zOffset, ai.y);
      if (ai.y > aiFloor || ai.vy > 0) { ai.vy -= 36 * dt; ai.y += ai.vy * dt; if (ai.y <= aiFloor) { ai.y = aiFloor; ai.vy = 0; } } else ai.y = aiFloor;
      if (ai.rollTimer > 0) ai.rollTimer = Math.max(0, ai.rollTimer - dt);
      ai.decisionTimer -= dt;
      if (ai.decisionTimer <= 0) {
        ai.decisionTimer = 0.06;
        const imminent = activeObstacles.find((o) => o.lane === ai.targetLane && o.z < ai.zOffset - 0.5 && o.z > ai.zOffset - 13);
        if (imminent && Math.random() < cfg.aiEvasion) {
          if (imminent.type === "barrier_low" && ai.y <= aiFloor + 0.1) ai.vy = 14.0;
          else if (imminent.type === "barrier_high") ai.rollTimer = 0.6;
          else if (imminent.type !== "train_ramp") {
            const safe = [-1, 0, 1].find((l) => l !== ai.targetLane && !activeObstacles.some((o) => o.lane === l && o.z < ai.zOffset + 1 && o.z - o.len > ai.zOffset - 14));
            if (safe !== undefined) ai.targetLane = safe;
          }
        }
      }
      updateCharacterPose(aiMesh, ai, false, dt);
      if (ai.distance >= cfg.targetDist) finishGame(state.score >= ai.score ? "win" : "lose");
    }

    // Garde articulé (chasse au départ ou menace 2-strike)
    const showGuard = state.guardTimer > 0 || state.guardThreatTimer > 0;
    guardMesh.visible = showGuard;
    if (showGuard) {
      const threat = state.guardThreatTimer > 0;
      const sideOff = threat ? 0 : (p.x >= 0 ? -1.25 : 1.25);
      const gz = threat ? 2.5 : 4.6 + (4.6 - state.guardTimer) * 0.9;
      guardMesh.position.set(p.x * 0.85 + sideOff, 0, gz);
      const gud = guardMesh.userData;
      const gs = Math.sin(p.runPhase * 2.1) * 0.82;
      gud.armL.rotation.x = gs; gud.armR.rotation.x = -gs;
      gud.legL.rotation.x = -gs; gud.legR.rotation.x = gs;
    }

    // Clignotement d'invulnérabilité après bris du skate / bouclier
    playerMesh.visible = p.invulnTimer > 0 ? Math.floor(state.worldTime * 18) % 2 === 0 : true;
    updateCharacterPose(playerMesh, p, p.boardTimer > 0, dt);
    particles.update(dt);

    // FOV dynamique & lignes de vitesse
    const speedRatio = Math.max(0, Math.min(1, (speed - cfg.baseSpeed) / Math.max(1, cfg.maxSpeed - cfg.baseSpeed)));
    const targetFov = baseFov + speedRatio * 5.0 + (p.jetpackTimer > 0 ? 4.5 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }
    renderSpeedLines(dt, Math.max(speedRatio * 0.85, p.jetpackTimer > 0 ? 1.0 : p.boardTimer > 0 ? 0.55 : 0));

    // Caméra poursuite (~15° inclinaison) avec swoop d'intro fluide
    const onGround = p.y <= floor + 0.12 && p.rollTimer <= 0 && p.jetpackTimer <= 0;
    const bobY = onGround ? Math.sin(p.runPhase * 2) * 0.055 : 0;
    const bobRoll = onGround ? Math.cos(p.runPhase) * 0.01 : 0;
    const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.55 * state.shakeTimer : 0;
    const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.42 * state.shakeTimer : 0;
    const camZ = isPortrait ? 12.2 : 10.8;
    const tx = p.x * 0.52 + shakeX, ty = 5.4 + p.y * 0.74 + bobY + shakeY;
    if (state.introSwoop > 0) {
      const k = 1 - state.introSwoop / 0.55;
      const e = k * k * (3 - 2 * k);
      playerMesh.rotation.y = 0;
      const ang = Math.PI * e; // Arc fluide autour du côté droit : de -Z (face) vers +Z (dos)
      const rad = 6.8 * (1 - e) + camZ * e;
      camera.position.set(Math.sin(ang) * 4.2 + p.x * 0.52 * e, 2.15 * (1 - e) + ty * e, -Math.cos(ang) * rad);
      camera.lookAt(p.x * 0.36 * e, -0.85 * (1 - e) + (0.9 + p.y * 0.52) * e, -4.6 * e);
    } else {
      playerMesh.rotation.y = 0;
      camera.position.set(tx, ty, camZ);
      camera.lookAt(p.x * 0.36, 0.9 + p.y * 0.52, -4.6);
      camera.rotation.z += bobRoll;
    }

    if (state.mode === "vs_ai" && state.distance >= cfg.targetDist) {
      finishGame(!state.ai.alive || state.score >= state.ai.score ? "win" : "lose");
    }
  }

  function handleImpact(isSideBump) {
    const p = state.player;
    if (p.boardTimer > 0) {
      if (p.boardHits > 1) {
        p.boardHits -= 1; p.invulnTimer = 1.1; state.shakeTimer = 0.35;
        particles.emitCrash(p.x, p.y, 0); blastObstaclesAhead(26);
        showToast(t("savedBoardShield")); playSfx("power"); return false;
      }
      p.boardTimer = 0; state.boardCooldown = 0.8; p.invulnTimer = 1.25;
      state.shakeTimer = 0.42; state.guardTimer = 4.0;
      particles.emitCrash(p.x, p.y, 0); blastObstaclesAhead(28);
      showToast("🛹 " + t("savedBoard")); playSfx("power"); return false;
    }
    if (isSideBump) {
      if (state.guardThreatTimer <= 0) {
        // 1er choc latéral : trébuchement, rebond de voie et le garde se rapproche !
        p.targetLane = p.prevLane;
        p.invulnTimer = 0.85;
        state.guardThreatTimer = 6.5;
        state.shakeTimer = 0.28;
        particles.emitDust(p.x, p.y, 0, 8);
        playSfx("stumble"); showToast("⚠️ " + t("stumble"));
        return false;
      }
      // 2e choc latéral pendant la menace -> le garde t'attrape !
    }
    if (p.shield) {
      p.shield = false; p.invulnTimer = 1.2; state.shakeTimer = 0.36; state.guardTimer = 4.0;
      particles.emitNearMiss(p.x, p.y, 0); blastObstaclesAhead(26);
      showToast("🛡️ " + t("savedShield")); playSfx("roll"); return false;
    }
    p.alive = false; p.deathTimer = 0.85; state.shakeTimer = 0.65;
    state.phase = "dying"; playerMesh.visible = true;
    deathOutcome = state.mode === "vs_ai" && state.ai.alive ? "lose" : "crash";
    particles.emitCrash(p.x, p.y, 0);
    playSfx("crash");
    return true;
  }

  function finishGame(outcome) {
    state.phase = "gameover";
    const prevBest = getMeta().runnerBest || 0;
    const intScore = Math.floor(state.score);
    const isNewBest = intScore > prevBest && intScore > 0;
    const wonAi = outcome === "win";
    if (window.KalimaCloud && window.KalimaCloud.recordRunnerRun) {
      window.KalimaCloud.recordRunnerRun({ score: intScore, distance: Math.floor(state.distance), coinsEarned: state.runCoins, wonAi });
    } else if (isNewBest) {
      localStorage.setItem("kalimaplay_runner_best", String(intScore));
    }
    if (wonAi) playSfx("win");
    renderSpeedLines(0, 0);
    renderCharacters(); renderBoards(); renderMissionsPanel(); updateHud();
    showOverlay(outcome, isNewBest, Math.max(prevBest, intScore));
  }

  function loop(now) {
    if (!state.active) return;
    if (!state.lastTime) state.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000));
    state.lastTime = now;

    if (state.phase === "playing") {
      stepPlaying(dt); updateHud();
    } else if (state.phase === "dying") {
      state.player.deathTimer -= dt;
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      state.speed *= Math.max(0, 1 - dt * 5.2);
      envSegments.forEach((seg) => { seg.position.z += state.speed * dt; });
      particles.update(dt);
      updateCharacterPose(playerMesh, state.player, false, dt);
      renderSpeedLines(dt, 0);
      const sx = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.55 * state.shakeTimer : 0;
      const camZ = isPortrait ? 12.2 : 10.8;
      camera.position.set(state.player.x * 0.52 + sx, 5.4 + state.player.y * 0.74, camZ);
      camera.lookAt(state.player.x * 0.36, 0.9 + state.player.y * 0.52, -4.6);
      if (state.player.deathTimer <= 0) finishGame(deathOutcome);
    } else if (state.phase === "gameover") {
      particles.update(dt);
      if (playerMesh) playerMesh.userData.dizzyGroup.rotation.y += dt * 4.5;
    } else if (state.phase === "idle") {
      state.worldTime += dt;
      if (playerMesh) {
        playerMesh.rotation.y = Math.sin(state.worldTime * 0.85) * 0.32;
        updateCharacterPose(playerMesh, state.player, true, dt, true);
      }
      camera.position.set(isPortrait ? 1.45 : 1.35, isPortrait ? 2.15 : 1.9, isPortrait ? -6.8 : -4.8);
      camera.lookAt(0, isPortrait ? -0.85 : 1.05, 0);
    }

    renderer.render(scene, camera);
    state.rafId = requestAnimationFrame(loop);
  }

  function updateHud() {
    const meta = getMeta();
    const ch = getChar(state.player.charId);
    const bd = getBoard(state.player.boardId);
    const p = state.player;
    const baseMult = window.AtlasMissions ? window.AtlasMissions.getMultiplier() : 1;
    const boardMult = p.boardTimer > 0 && bd.power === "double_score" ? 2 : 1;
    const totalMult = baseMult * (p.multTimer > 0 ? 2 : 1) * boardMult * (ch.id === "maya" ? 1.25 : 1);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("runner-score-val", String(Math.floor(state.score)).padStart(6, "0"));
    set("runner-coins-val", state.runCoins);
    set("runner-mult-val", `x${Math.round(totalMult * 10) / 10}`);
    set("runner-bank-coins", meta.coins);
    set("runner-board-count-hud", meta.hoverboards);

    const hudTop = document.querySelector(".sr-hud-top");
    if (hudTop) hudTop.classList.toggle("hidden", state.phase === "idle");

    const boardBtn = document.getElementById("runner-btn-board");
    const boardRing = document.getElementById("runner-ring-board");
    if (boardBtn && boardRing) {
      if (p.boardTimer > 0) {
        boardBtn.classList.add("active");
        boardBtn.classList.toggle("low-time", p.boardTimer < 2.5);
        boardRing.style.strokeDashoffset = String(RING_CIRC * (1 - Math.max(0, Math.min(1, p.boardTimer / POWER_DURATIONS.board))));
      } else {
        boardBtn.classList.remove("active", "low-time");
        boardRing.style.strokeDashoffset = "0";
      }
    }

    const boostBtn = document.getElementById("runner-btn-boost");
    const boostRing = document.getElementById("runner-ring-boost");
    if (boostBtn && boostRing) {
      boostBtn.classList.toggle("hidden", !(state.phase === "playing" && state.boostReady && p.sneakersTimer <= 0));
      boostRing.style.strokeDashoffset = "0"; boostRing.style.stroke = "#4ADE80";
    }

    const aiHud = document.getElementById("runner-ai-hud");
    if (aiHud) {
      const showAi = state.mode === "vs_ai" && state.phase === "playing";
      aiHud.classList.toggle("hidden", !showAi);
      if (showAi) {
        const cfg = DIFFICULTIES[state.difficulty];
        set("runner-ai-dist-lbl", `${t("aiLabel")} ${Math.floor(state.ai.distance)}m / ${cfg.targetDist}m`);
        const pb = document.getElementById("runner-progress-player");
        const ab = document.getElementById("runner-progress-ai");
        if (pb) pb.style.width = `${Math.min(100, (state.distance / cfg.targetDist) * 100)}%`;
        if (ab) ab.style.width = `${Math.min(100, (state.ai.distance / cfg.targetDist) * 100)}%`;
      }
    }

    const pw = document.getElementById("runner-active-powers");
    if (pw) {
      const pMult = ch.id === "bruno" ? 1.25 : 1;
      const activeList = [];
      if (p.sneakersTimer > 0) activeList.push({ key: "sneakers", rem: p.sneakersTimer, max: POWER_DURATIONS.sneakers * pMult });
      if (p.magnetTimer > 0) activeList.push({ key: "magnet", rem: p.magnetTimer, max: POWER_DURATIONS.magnet * (ch.id === "nora" ? 1.3 : 1) * pMult });
      if (p.jetpackTimer > 0) activeList.push({ key: "jetpack", rem: p.jetpackTimer, max: POWER_DURATIONS.jetpack * pMult });
      if (p.multTimer > 0) activeList.push({ key: "mult", rem: p.multTimer, max: POWER_DURATIONS.mult * pMult });

      const sig = activeList.map((a) => a.key).join(",");
      if (sig !== lastPowerSig) {
        lastPowerSig = sig;
        pw.innerHTML = activeList.map((a) => {
          const pm = POWER_META[a.key];
          return `<div class="sr-pow-circle ${a.key}" data-pw="${a.key}">
            <svg class="sr-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
              <circle class="sr-ring-bg" cx="28" cy="28" r="24"/>
              <circle class="sr-ring-fg" cx="28" cy="28" r="24"/>
            </svg>
            <span class="sr-fab-emoji" aria-hidden="true">${pm.emoji}</span>
            <span class="sr-pow-sec">${Math.ceil(a.rem)}s</span>
          </div>`;
        }).join("");
      }
      activeList.forEach((a) => {
        const node = pw.querySelector(`[data-pw="${a.key}"]`);
        if (!node) return;
        const fg = node.querySelector(".sr-ring-fg");
        const sec = node.querySelector(".sr-pow-sec");
        if (fg) fg.style.strokeDashoffset = String(RING_CIRC * (1 - Math.max(0, Math.min(1, a.rem / a.max))));
        if (sec) sec.textContent = `${Math.ceil(a.rem)}s`;
        node.classList.toggle("low-time", a.rem < 2.5);
      });
    }
  }

  function renderCharacters() {
    const grid = document.getElementById("runner-char-grid");
    const meta = getMeta();
    const bankEl = document.getElementById("runner-bank-coins");
    if (bankEl) bankEl.textContent = meta.coins;
    if (!grid) return;
    grid.innerHTML = CHARACTERS.map((ch) => {
      const unlocked = meta.unlockedChars.includes(ch.id);
      const active = meta.selectedChar === ch.id;
      return `<button type="button" class="sr-char-card ${active ? "active" : ""}" data-char-id="${ch.id}">
        <span class="sr-char-portrait">${renderCharPortraitSvg(ch)}</span>
        <strong>${ch.name}</strong>
        <small>${perkLabel(ch)}</small>
        <span class="char-action-pill">${active ? "✓ " + t("equipped") : unlocked ? t("select") : "🪙 " + ch.cost}</span>
      </button>`;
    }).join("");
    grid.querySelectorAll(".sr-char-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = getChar(btn.dataset.charId);
        const cur = getMeta();
        if (cur.unlockedChars.includes(ch.id)) {
          mutateMeta((m) => { m.selectedChar = ch.id; }); playSfx("coin");
        } else if (cur.coins >= ch.cost) {
          mutateMeta((m) => { m.coins -= ch.cost; m.unlockedChars.push(ch.id); m.selectedChar = ch.id; }); playSfx("win");
        } else { showToast(t("notEnough")); return; }
        state.player.charId = ch.id;
        rebuildAvatars();
        if (state.phase === "idle") {
          playerMesh.rotation.y = 0;
          updateCharacterPose(playerMesh, state.player, true, 0, true);
        }
        renderCharacters();
      });
    });
  }

  function renderBoards() {
    const grid = document.getElementById("runner-board-grid");
    const meta = getMeta();
    if (!grid) return;
    grid.innerHTML = BOARDS.map((bd) => {
      const unlocked = meta.unlockedBoards.includes(bd.id);
      const active = meta.selectedBoard === bd.id;
      return `<button type="button" class="sr-board-card ${active ? "active" : ""}" data-board-id="${bd.id}">
        <span class="sr-board-preview">${renderBoardPreviewSvg(bd)}</span>
        <strong>${bd.name}</strong>
        <small>${boardLabel(bd)}</small>
        <span class="char-action-pill">${active ? "✓ " + t("equipped") : unlocked ? t("select") : "🪙 " + bd.cost}</span>
      </button>`;
    }).join("");
    grid.querySelectorAll(".sr-board-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bd = getBoard(btn.dataset.boardId);
        const cur = getMeta();
        if (cur.unlockedBoards.includes(bd.id)) {
          mutateMeta((m) => { m.selectedBoard = bd.id; }); playSfx("coin");
        } else if (cur.coins >= bd.cost) {
          mutateMeta((m) => { m.coins -= bd.cost; m.unlockedBoards.push(bd.id); m.selectedBoard = bd.id; }); playSfx("win");
        } else { showToast(t("notEnough")); return; }
        state.player.boardId = bd.id;
        rebuildAvatars();
        if (state.phase === "idle") {
          playerMesh.rotation.y = 0;
          updateCharacterPose(playerMesh, state.player, true, 0, true);
        }
        renderBoards();
      });
    });
  }

  function showOverlay(outcome, isNewBest = false, bestScoreVal = null) {
    const ov = document.getElementById("runner-overlay");
    const sheet = ov ? ov.querySelector(".sr-sheet") : null;
    const title = document.getElementById("runner-overlay-title");
    const desc = document.getElementById("runner-overlay-desc");
    const btn = document.getElementById("runner-btn-start");
    const boardFab = document.getElementById("runner-btn-board");
    const boostFab = document.getElementById("runner-btn-boost");
    const goStats = document.getElementById("runner-gameover-stats");
    const newBestEl = document.getElementById("runner-new-best");
    if (!ov) return;
    ov.classList.remove("hidden");
    if (boardFab) boardFab.classList.add("hidden");
    if (boostFab) boostFab.classList.add("hidden");
    clearNotifications();
    renderMissionsPanel();

    const isEnd = outcome === "win" || outcome === "lose" || outcome === "crash";
    if (sheet) sheet.classList.toggle("is-end", isEnd);
    if (goStats) goStats.classList.toggle("hidden", !isEnd);

    if (isEnd) {
      const best = bestScoreVal !== null ? bestScoreVal : (getMeta().runnerBest || 0);
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("runner-lbl-score", t("scoreLbl")); set("runner-lbl-best", t("bestLbl"));
      set("runner-final-score", Math.floor(state.score).toLocaleString());
      set("runner-best-score", Math.floor(best).toLocaleString());
      set("runner-final-dist", `${Math.floor(state.distance)}m`);
      set("runner-final-coins", `+${state.runCoins}`);
      if (newBestEl) { newBestEl.textContent = t("newBest"); newBestEl.classList.toggle("hidden", !isNewBest); }
    }

    if (outcome === "idle") { title.textContent = t("readyTitle"); desc.textContent = t("readySub"); btn.textContent = "▶ " + t("start"); }
    else if (outcome === "paused") { title.textContent = t("pausedTitle"); desc.textContent = t("pausedSub"); btn.textContent = "▶ " + t("resume"); }
    else if (outcome === "win") { title.textContent = "🏆 " + t("winTitle"); desc.textContent = `${t("aiLabel")} ${Math.floor(state.ai.score)} pts`; btn.textContent = "↻ " + t("restart"); }
    else if (outcome === "lose") { title.textContent = "🤖 " + t("loseTitle"); desc.textContent = `${t("aiLabel")} ${Math.floor(state.ai.score)} pts`; btn.textContent = "↻ " + t("restart"); }
    else { title.textContent = "💥 " + t("crashTitle"); desc.textContent = ""; btn.textContent = "↻ " + t("restart"); }
  }

  function syncLabels() {
    document.querySelectorAll("[data-runner-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.runnerMode === state.mode);
      b.textContent = b.dataset.runnerMode === "solo" ? t("solo") : t("vsAi");
    });
    document.querySelectorAll("[data-runner-diff]").forEach((b) => {
      b.textContent = diffLabel(b.dataset.runnerDiff);
      b.classList.toggle("active", b.dataset.runnerDiff === state.difficulty);
    });
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("runner-tab-chars", t("tabChars"));
    set("runner-tab-boards", t("tabBoards"));
    set("runner-tab-missions", t("tabMissions"));
    set("runner-btn-buy-board", `${t("buyBoard")} (${BOARD_COST}🪙)`);
    set("runner-btn-exit-hub", t("menu"));
  }

  function bindUI() {
    document.querySelectorAll("[data-sr-tab]").forEach((b) => {
      b.addEventListener("click", () => setShopTab(b.dataset.srTab));
    });
    document.querySelectorAll("[data-runner-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.mode = b.dataset.runnerMode; syncLabels(); updateHud(); });
    });
    document.querySelectorAll("[data-runner-diff]").forEach((b) => {
      b.addEventListener("click", () => { state.difficulty = b.dataset.runnerDiff; syncLabels(); });
    });
    document.getElementById("runner-btn-start")?.addEventListener("click", () => {
      if (state.phase === "paused") {
        state.phase = "playing"; state.lastTime = 0;
        document.getElementById("runner-overlay")?.classList.add("hidden");
        document.getElementById("runner-btn-board")?.classList.remove("hidden");
        if (state.boostReady && state.player.sneakersTimer <= 0) document.getElementById("runner-btn-boost")?.classList.remove("hidden");
      } else startGame();
    });
    document.getElementById("runner-btn-pause")?.addEventListener("click", () => {
      if (state.phase === "playing") { state.phase = "paused"; showOverlay("paused"); }
    });
    document.getElementById("runner-btn-board")?.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); activateHoverboard();
    });
    document.getElementById("runner-btn-boost")?.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); activateBoost();
    });
    document.getElementById("runner-btn-buy-board")?.addEventListener("click", () => {
      const cur = getMeta();
      if (cur.coins < BOARD_COST) { showToast(t("notEnough")); return; }
      mutateMeta((m) => { m.coins -= BOARD_COST; m.hoverboards += 1; });
      playSfx("coin"); updateHud();
    });

    const canvas = document.getElementById("runner-canvas");
    canvas.addEventListener("touchstart", (e) => {
      if (state.phase !== "playing" || !e.touches.length) return;
      const now = Date.now();
      if (now - lastTapTime < 280) { activateHoverboard(); lastTapTime = 0; } else lastTapTime = now;
      touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; touchHandled = false;
    }, { passive: true });
    canvas.addEventListener("touchmove", (e) => {
      if (state.phase !== "playing" || !e.touches.length || touchHandled) return;
      const dx = e.touches[0].clientX - touchStartX, dy = e.touches[0].clientY - touchStartY;
      if (Math.hypot(dx, dy) < 18) return;
      e.preventDefault(); touchHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) moveRight(); else moveLeft(); }
      else { if (dy < 0) doJump(); else doRoll(); }
    }, { passive: false });

    window.addEventListener("keydown", (e) => {
      if (!state.active) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        if (state.phase === "idle" || state.phase === "gameover") startGame(); else doJump();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") doRoll();
      else if (e.key === "h" || e.key === "H") activateHoverboard();
      else if (e.key === "e" || e.key === "E") activateBoost();
      else if ((e.key === "Escape" || e.key === "p" || e.key === "P") && state.phase === "playing") { state.phase = "paused"; showOverlay("paused"); }
    });
    window.addEventListener("resize", () => { if (state.active) resize(); });
  }

  function startGame() {
    if (!state.initialized) return;
    resetPlayState();
    state.phase = "playing"; state.lastTime = 0;
    document.getElementById("runner-overlay")?.classList.add("hidden");
    document.getElementById("runner-btn-board")?.classList.remove("hidden");
    document.getElementById("runner-btn-boost")?.classList.remove("hidden");
    updateHud();
  }

  function refreshMeta() {
    if (!state.initialized) return;
    renderCharacters(); renderBoards(); renderMissionsPanel(); updateHud();
  }

  async function open() {
    document.body.classList.add("runner-fullscreen-active");
    const ok = await initThreeAsync();
    if (!ok) return;
    state.active = true; state.phase = "idle"; state.lastTime = 0;
    resize(); syncLabels(); setShopTab(currentTab);
    renderCharacters(); renderBoards(); renderMissionsPanel();
    setupShowcaseScene(); updateHud(); showOverlay("idle");
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
  }

  function stop() {
    state.active = false; state.phase = "idle";
    renderSpeedLines(0, 0);
    document.body.classList.remove("runner-fullscreen-active");
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  }

  window.MedinaRush = { open, stop, startGame, refreshMeta };
})();
