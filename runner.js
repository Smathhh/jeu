// ==================== SUBWAY RUSH 3D : GRAPHIQUES SUBWAY SURFERS, 6 PERSOS, TRAINS & VS IA ====================
(function () {
  "use strict";

  const BOARD_COST = 100;

  // 6 personnages jouables avec apparence 3D unique & bonus réel en jeu
  const CHARACTERS = [
    {
      id: "jake",
      name: "Jake",
      cost: 0,
      perkFr: "Équilibré",
      perkAr: "متوازن",
      perkEn: "Balanced",
      skin: "#F4C29F",
      jacket: "#2563EB",
      pants: "#1E3A8A",
      hat: "#DC2626",
      hatType: "cap",
      shoes: "#FACC15",
      accent: "#FFFFFF",
      boardColor: "#06B6D4"
    },
    {
      id: "tricky",
      name: "Tricky",
      cost: 0,
      perkFr: "Aimant +30%",
      perkAr: "مغناطيس +30%",
      perkEn: "Magnet +30%",
      skin: "#F7CBA8",
      jacket: "#F8FAFC",
      pants: "#0D9488",
      hat: "#E11D48",
      hatType: "beanie",
      shoes: "#EC4899",
      accent: "#FDE047",
      boardColor: "#EC4899"
    },
    {
      id: "fresh",
      name: "Fresh",
      cost: 250,
      perkFr: "+1 Board/course",
      perkAr: "+1 لوح مجاني",
      perkEn: "+1 Free Board",
      skin: "#9D6B48",
      jacket: "#EA580C",
      pants: "#334155",
      hat: "#111827",
      hatType: "hitop",
      shoes: "#22D3EE",
      accent: "#38BDF8",
      boardColor: "#F97316"
    },
    {
      id: "ninja",
      name: "Ninja",
      cost: 500,
      perkFr: "Esquive x1.4",
      perkAr: "سرعة حركة x1.4",
      perkEn: "Fast Lane Switch",
      skin: "#E8BE9E",
      jacket: "#0F172A",
      pants: "#1E293B",
      hat: "#0F172A",
      hatType: "ninja",
      shoes: "#B91C1C",
      accent: "#EF4444",
      boardColor: "#EF4444"
    },
    {
      id: "cyber",
      name: "Cyber",
      cost: 900,
      perkFr: "Score +25%",
      perkAr: "نقاط +25%",
      perkEn: "Score +25%",
      skin: "#EFC8AA",
      jacket: "#F43F5E",
      pants: "#0F172A",
      hat: "#06B6D4",
      hatType: "visor",
      shoes: "#06B6D4",
      accent: "#22D3EE",
      boardColor: "#22D3EE"
    },
    {
      id: "king",
      name: "Sultan",
      cost: 1500,
      perkFr: "Bouclier + Pièces ×2",
      perkAr: "درع + عملات ×2",
      perkEn: "Shield + 2× Coins",
      skin: "#DCAC88",
      jacket: "#991B1B",
      pants: "#1E293B",
      hat: "#F59E0B",
      hatType: "crown",
      shoes: "#F59E0B",
      accent: "#FDE047",
      boardColor: "#F59E0B"
    }
  ];

  const TRAIN_LIVERIES = [
    { body: "#2563EB", stripe: "#FACC15", graffiti: "#EC4899", roof: "#CBD5E1", route: "M1" },
    { body: "#DC2626", stripe: "#FFFFFF", graffiti: "#22D3EE", roof: "#E2E8F0", route: "M2" },
    { body: "#059669", stripe: "#FDE047", graffiti: "#F97316", roof: "#D1FAE5", route: "M3" },
    { body: "#D97706", stripe: "#0F172A", graffiti: "#38BDF8", roof: "#FEF3C7", route: "EX" }
  ];

  const DIFFICULTIES = {
    hard: {
      key: "hard",
      labelFr: "Difficile",
      labelAr: "صعب",
      labelEn: "Hard",
      baseSpeed: 24,
      maxSpeed: 54,
      accel: 0.72,
      waveGapMin: 20,
      waveGapMax: 27,
      movingTrains: false,
      aiEvasion: 0.92,
      aiBasePace: 0.99,
      targetDist: 1200,
      doubleChance: 0.45
    },
    extreme: {
      key: "extreme",
      labelFr: "Très Difficile",
      labelAr: "صعب جداً",
      labelEn: "Extreme",
      baseSpeed: 30,
      maxSpeed: 64,
      accel: 0.95,
      waveGapMin: 16.5,
      waveGapMax: 22.5,
      movingTrains: true,
      aiEvasion: 0.96,
      aiBasePace: 1.03,
      targetDist: 1800,
      doubleChance: 0.65
    },
    nightmare: {
      key: "nightmare",
      labelFr: "Cauchemar",
      labelAr: "كابوس",
      labelEn: "Nightmare",
      baseSpeed: 36,
      maxSpeed: 76,
      accel: 1.18,
      waveGapMin: 14,
      waveGapMax: 19.5,
      movingTrains: true,
      aiEvasion: 0.99,
      aiBasePace: 1.06,
      targetDist: 2500,
      doubleChance: 0.8
    }
  };

  const UI_TEXT = {
    fr: {
      title: "Subway Rush 3D",
      subtitle: "Surfe sur les trains, débloque 6 persos et bats l'IA !",
      solo: "Solo Extrême",
      vsAi: "Duel VS IA",
      start: "Jouer",
      restart: "Rejouer",
      score: "Score",
      dist: "Dist.",
      coins: "Pièces",
      best: "Record",
      aiLabel: "IA",
      winTitle: "Victoire contre l'IA !",
      loseTitle: "L'IA t'a battu !",
      crashTitle: "Arrêté par l'inspecteur !",
      hint: "Swipe (← → ↑ ↓) · Double-tap = Hoverboard · Clavier OK",
      boardOn: "Hoverboard !",
      jetpackOn: "Jetpack !",
      sneakersOn: "Super Baskets !",
      magnetOn: "Aimant !",
      multOn: "Score ×2 !",
      shieldSaved: "Bouclier sauvé !",
      boardSaved: "Board détruit — Sauvé !",
      aiCrashed: "L'IA s'est écrasée !",
      readyTitle: "Prêt à surfer ?",
      readyDesc: "Monte sur les rampes pour courir sur le toit des trains et échappe à l'inspecteur !",
      equipped: "Équipé",
      select: "Choisir",
      buyBoard: "+1 Board",
      notEnough: "Pas assez de pièces !"
    },
    ar: {
      title: "سابوي رش 3D",
      subtitle: "اركض فوق القطارات، افتح 6 شخصيات واهزم الذكاء الاصطناعي!",
      solo: "فردي صعب",
      vsAi: "ضد IA",
      start: "ابدأ",
      restart: "أعد اللعب",
      score: "النقاط",
      dist: "المسافة",
      coins: "العملات",
      best: "أفضل رقم",
      aiLabel: "IA",
      winTitle: "فزت على الذكاء الاصطناعي!",
      loseTitle: "الذكاء الاصطناعي فاز!",
      crashTitle: "أمسك بك المفتش!",
      hint: "اسحب (← → ↑ ↓) · نقرتان = لوح طائر",
      boardOn: "لوح طائر!",
      jetpackOn: "جيت باك!",
      sneakersOn: "حذاء قفز خارق!",
      magnetOn: "مغناطيس!",
      multOn: "مضاعف ×2!",
      shieldSaved: "الدرع أنقذك!",
      boardSaved: "اللوح أنقذك!",
      aiCrashed: "الذكاء الاصطناعي اصطدم!",
      readyTitle: "مستعد للجري؟",
      readyDesc: "اصعد المنحدرات للركض فوق القطارات واهرب من المفتش والكلب!",
      equipped: "مُختار",
      select: "اختيار",
      buyBoard: "+1 لوح",
      notEnough: "عملات غير كافية!"
    },
    en: {
      title: "Subway Rush 3D",
      subtitle: "Surf train roofs, unlock 6 characters & beat the AI!",
      solo: "Extreme Solo",
      vsAi: "Duel VS AI",
      start: "Play",
      restart: "Play Again",
      score: "Score",
      dist: "Dist.",
      coins: "Coins",
      best: "Best",
      aiLabel: "AI",
      winTitle: "You beat the AI!",
      loseTitle: "AI beat you!",
      crashTitle: "Caught by the Inspector!",
      hint: "Swipe (← → ↑ ↓) · Double-tap = Hoverboard · Keys OK",
      boardOn: "Hoverboard!",
      jetpackOn: "Jetpack!",
      sneakersOn: "Super Sneakers!",
      magnetOn: "Magnet!",
      multOn: "2× Multiplier!",
      shieldSaved: "Shield saved you!",
      boardSaved: "Hoverboard saved you!",
      aiCrashed: "AI crashed!",
      readyTitle: "Ready to surf?",
      readyDesc: "Hit ramps to surf train roofs and outrun the inspector & dog!",
      equipped: "Equipped",
      select: "Select",
      buyBoard: "+1 Board",
      notEnough: "Not enough coins!"
    }
  };

  function getLang() {
    const l = document.documentElement.getAttribute("lang");
    return UI_TEXT[l] ? l : "fr";
  }
  function t(key) {
    return UI_TEXT[getLang()][key] || UI_TEXT.fr[key] || key;
  }
  function diffLabel(k) {
    const d = DIFFICULTIES[k] || DIFFICULTIES.extreme;
    const l = getLang();
    return l === "ar" ? d.labelAr : l === "en" ? d.labelEn : d.labelFr;
  }
  function perkLabel(c) {
    const l = getLang();
    return l === "ar" ? c.perkAr : l === "en" ? c.perkEn : c.perkFr;
  }
  function getChar(id) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  // ==================== PERSISTENCE CLOUD (OU LOCALSTORAGE FALLBACK) ====================
  function getMeta() {
    if (window.KalimaCloud && window.KalimaCloud.getProgress) {
      return window.KalimaCloud.getProgress();
    }
    return {
      coins: parseInt(localStorage.getItem("kalimaplay_coins_fb") || "0", 10) || 0,
      unlockedChars: ["jake", "tricky"],
      selectedChar: "jake",
      hoverboards: 2,
      runnerBest: parseInt(localStorage.getItem("kalimaplay_runner_best") || "0", 10) || 0,
      runnerAiWins: parseInt(localStorage.getItem("kalimaplay_runner_ai_wins") || "0", 10) || 0
    };
  }

  function mutateMeta(fn) {
    if (window.KalimaCloud && window.KalimaCloud.updateProgress) {
      return window.KalimaCloud.updateProgress(fn);
    }
    const m = getMeta();
    fn(m);
    localStorage.setItem("kalimaplay_coins_fb", String(m.coins));
    return m;
  }

  // ==================== AUDIO WEB API ====================
  let audioCtx = null;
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
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.connect(g);
      g.connect(audioCtx.destination);

      if (type === "coin") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(1480, now + 0.07);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === "jump") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "slide") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
        g.gain.setValueAtTime(0.04, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === "power") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(1120, now + 0.22);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (type === "crash") {
        osc.type = "square";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.35);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === "win") {
        [523, 659, 784, 1046].forEach((f, i) => {
          const o = audioCtx.createOscillator();
          const gn = audioCtx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(f, now + i * 0.08);
          gn.gain.setValueAtTime(0.08, now + i * 0.08);
          gn.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
          o.connect(gn);
          gn.connect(audioCtx.destination);
          o.start(now + i * 0.08);
          o.stop(now + i * 0.08 + 0.2);
        });
      }
    } catch (_) {}
  }

  // ==================== ÉTAT DU JEU ====================
  const state = {
    initialized: false,
    running: false,
    phase: "idle",
    mode: "vs_ai",
    difficulty: "extreme",
    rafId: null,
    lastTime: 0,
    worldTime: 0,
    scrollDist: 0,
    distance: 0,
    score: 0,
    runCoins: 0,
    speed: 30,
    shakeTimer: 0,
    flashTimer: 0,
    nextSpawnZ: 42,
    inspectorTimer: 5.5,
    obstacles: [],
    pickups: [],
    particles: [],
    toast: "",
    toastTimer: 0,
    freeBoardUsed: false,
    player: {
      charId: "jake",
      lane: 0,
      targetLane: 0,
      y: 0,
      vy: 0,
      slideTimer: 0,
      shield: false,
      boardTimer: 0,
      jetpackTimer: 0,
      sneakersTimer: 0,
      magnetTimer: 0,
      multTimer: 0,
      alive: true,
      runPhase: 0
    },
    ai: {
      charId: "tricky",
      lane: 1,
      targetLane: 1,
      y: 0,
      vy: 0,
      slideTimer: 0,
      alive: true,
      distance: 0,
      score: 0,
      zOffset: 2.2,
      runPhase: 1.5,
      decisionTimer: 0
    }
  };

  let canvas = null;
  let ctx = null;
  let cssW = 420;
  let cssH = 540;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchHandled = false;
  let lastTapTime = 0;

  function resizeCanvas() {
    if (!canvas) return;
    const parentW = canvas.parentElement ? canvas.parentElement.clientWidth : window.innerWidth - 24;
    cssW = Math.max(290, Math.min(460, Math.floor(parentW)));
    cssH = Math.max(410, Math.min(540, Math.round(cssW * 1.24)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function showToast(msg) {
    state.toast = msg;
    state.toastTimer = 2.1;
  }

  function spawnParticles(lane, y, z, color, count) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        lane: lane + randRange(-0.28, 0.28),
        y: y + randRange(0.1, 1.0),
        z,
        vx: randRange(-2.2, 2.2),
        vy: randRange(2.0, 7.2),
        vz: randRange(-4, 4),
        life: randRange(0.28, 0.58),
        maxLife: 0.58,
        color
      });
    }
  }

  function resetEntities() {
    const cfg = DIFFICULTIES[state.difficulty];
    const meta = getMeta();
    const selChar = getChar(meta.selectedChar);
    const rivalPool = CHARACTERS.filter((c) => c.id !== selChar.id);
    const aiChar = rivalPool[Math.floor(Math.random() * rivalPool.length)];

    state.worldTime = 0;
    state.scrollDist = 0;
    state.distance = 0;
    state.score = 0;
    state.runCoins = 0;
    state.speed = cfg.baseSpeed;
    state.shakeTimer = 0;
    state.flashTimer = 0;
    state.inspectorTimer = 5.5;
    state.nextSpawnZ = 42;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.toast = "";
    state.toastTimer = 0;
    state.freeBoardUsed = false;

    state.player = {
      charId: selChar.id,
      lane: 0,
      targetLane: 0,
      y: 0,
      vy: 0,
      slideTimer: 0,
      shield: selChar.id === "king",
      boardTimer: 0,
      jetpackTimer: 0,
      sneakersTimer: 0,
      magnetTimer: 0,
      multTimer: 0,
      alive: true,
      runPhase: 0
    };

    state.ai = {
      charId: aiChar.id,
      lane: 1,
      targetLane: 1,
      y: 0,
      vy: 0,
      slideTimer: 0,
      alive: state.mode === "vs_ai",
      distance: 0,
      score: 0,
      zOffset: 2.2,
      runPhase: 1.4,
      decisionTimer: 0
    };

    for (let z = 36; z < 115; z += cfg.waveGapMax) {
      spawnWaveAt(z);
      state.nextSpawnZ = z + randRange(cfg.waveGapMin, cfg.waveGapMax);
    }
  }

  // Générateur de vagues 3D GARANTI franchissable (inclut rampes vers le toit des trains!)
  function spawnWaveAt(baseZ) {
    const cfg = DIFFICULTIES[state.difficulty];
    const lanes = [-1, 0, 1];
    const safeLane = lanes[Math.floor(Math.random() * 3)];
    const otherLanes = lanes.filter((l) => l !== safeLane);

    const spawnTwo = Math.random() < cfg.doubleChance + Math.min(0.15, state.distance / 9000);
    const blockedLanes = spawnTwo
      ? otherLanes
      : [otherLanes[Math.floor(Math.random() * otherLanes.length)]];

    blockedLanes.forEach((lane) => {
      const r = Math.random();
      const livery = TRAIN_LIVERIES[Math.floor(Math.random() * TRAIN_LIVERIES.length)];
      if (r < 0.34) {
        // Train avec RAMPE à l'avant → le joueur peut monter surfer sur le toit !
        const len = randRange(13, 18);
        state.obstacles.push({
          type: "train_ramp",
          lane,
          z: baseZ,
          rampLen: 4.5,
          len,
          height: 2.35,
          moveSpeed: 0,
          livery
        });
        // Rangée de pièces sur le toit du train !
        for (let i = 0; i < 4; i++) {
          state.pickups.push({
            kind: "coin",
            lane,
            y: 2.95,
            z: baseZ + 5.2 + i * 2.6,
            collected: false,
            aiCollected: false
          });
        }
      } else if (r < 0.58) {
        // Train classique (parfois roulant vers le joueur!)
        const moving = cfg.movingTrains && Math.random() < (state.difficulty === "nightmare" ? 0.55 : 0.35);
        state.obstacles.push({
          type: "train",
          lane,
          z: baseZ,
          rampLen: 0,
          len: moving ? 13 : randRange(11, 16),
          height: 2.35,
          moveSpeed: moving ? randRange(9, state.difficulty === "nightmare" ? 19 : 13) : 0,
          livery
        });
      } else if (r < 0.8) {
        state.obstacles.push({
          type: "barrier_low",
          lane,
          z: baseZ,
          rampLen: 0,
          len: 1.2,
          height: 0.95,
          moveSpeed: 0,
          livery
        });
      } else {
        state.obstacles.push({
          type: "barrier_high",
          lane,
          z: baseZ,
          rampLen: 0,
          len: 1.2,
          height: 2.25,
          moveSpeed: 0,
          livery
        });
      }
    });

    // Parfois une barrière basse/haute dans la voie sûre (toujours sautable/glissable)
    if (state.difficulty !== "hard" && Math.random() < 0.3) {
      const type = Math.random() < 0.5 ? "barrier_low" : "barrier_high";
      state.obstacles.push({
        type,
        lane: safeLane,
        z: baseZ,
        rampLen: 0,
        len: 1.2,
        height: type === "barrier_low" ? 0.95 : 2.25,
        moveSpeed: 0,
        livery: TRAIN_LIVERIES[0]
      });
    }

    // Pièces dans la voie sûre
    const count = 4;
    const hasLow = state.obstacles.some((o) => o.lane === safeLane && o.type === "barrier_low" && Math.abs(o.z - baseZ) < 2.5);
    for (let i = 0; i < count; i++) {
      state.pickups.push({
        kind: "coin",
        lane: safeLane,
        y: hasLow && i === 1 ? 1.6 : 0.6,
        z: baseZ - 4 + i * 2.8,
        collected: false,
        aiCollected: false
      });
    }

    // Power-up Subway Surfers (Jetpack, Super Sneakers, Aimant, Multiplicateur ×2)
    if (Math.random() < 0.17) {
      const kinds = ["jetpack", "sneakers", "magnet", "mult"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      state.pickups.push({
        kind,
        lane: safeLane,
        y: 0.78,
        z: baseZ - 6.5,
        collected: false,
        aiCollected: false
      });
    }
  }

  function spawnSkyCoins(startZ) {
    for (let i = 0; i < 16; i++) {
      const lane = (i % 6 < 2 ? -1 : i % 6 < 4 ? 0 : 1);
      state.pickups.push({
        kind: "coin",
        lane,
        y: 4.9,
        z: startZ + i * 3.0,
        collected: false,
        aiCollected: true
      });
    }
  }

  function project(lane, y, z) {
    const horizonY = cssH * 0.255;
    const fov = cssH * 0.62;
    const camZ = -5.4;
    const relZ = Math.max(0.6, z - camZ);
    const scale = (fov / relZ) * 0.36;
    const laneWorldWidth = 2.45;
    const camY = 3.15 + Math.max(0, state.player.y * 0.38);
    const sx = cssW * 0.5 + lane * laneWorldWidth * scale;
    const sy = horizonY + (camY - y) * scale;
    return { x: sx, y: sy, s: scale };
  }

  // Calcule la hauteur du sol sous un coureur (gère les rampes et le toit des trains!)
  function getFloorHeight(lane, z, curY) {
    let floor = 0;
    for (const o of state.obstacles) {
      if (o.type !== "train" && o.type !== "train_ramp") continue;
      if (Math.abs(o.lane - lane) > 0.52) continue;
      if (z >= o.z && z <= o.z + o.len) {
        if (o.type === "train_ramp" && z <= o.z + o.rampLen) {
          const progress = Math.max(0, Math.min(1, (z - o.z) / o.rampLen));
          floor = Math.max(floor, progress * o.height);
        } else if (curY >= o.height - 0.55) {
          // Déjà sur le toit (ou saut/rampe au-dessus) → on surfe sur le train !
          floor = Math.max(floor, o.height);
        }
      }
    }
    return floor;
  }

  // ==================== CONTRÔLES JOUEUR ====================
  function moveLeft() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.targetLane > -1) state.player.targetLane -= 1;
  }
  function moveRight() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.targetLane < 1) state.player.targetLane += 1;
  }
  function doJump() {
    if (state.phase !== "playing" || !state.player.alive) return;
    const floor = getFloorHeight(state.player.lane, 2, state.player.y);
    if (state.player.y <= floor + 0.14 && state.player.jetpackTimer <= 0) {
      state.player.vy = state.player.sneakersTimer > 0 ? 19.6 : 13.8;
      state.player.slideTimer = 0;
      playSfx("jump");
      spawnParticles(state.player.lane, floor, 2, "#FACC15", 5);
    }
  }
  function doSlide() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.jetpackTimer > 0) return;
    if (state.player.y > 0.2) state.player.vy = -24;
    state.player.slideTimer = 0.62;
    playSfx("slide");
  }
  function activateHoverboard() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.boardTimer > 0) return;
    const p = state.player;
    // Fresh obtient +1 hoverboard gratuit par course !
    if (p.charId === "fresh" && !state.freeBoardUsed) {
      state.freeBoardUsed = true;
      p.boardTimer = 12;
      playSfx("power");
      showToast("🛹 " + t("boardOn"));
      spawnParticles(p.lane, p.y + 0.3, 2, "#F97316", 12);
      updateHud();
      return;
    }
    const meta = getMeta();
    if (meta.hoverboards <= 0) {
      showToast("🛹 0!");
      return;
    }
    mutateMeta((m) => {
      m.hoverboards = Math.max(0, m.hoverboards - 1);
    });
    p.boardTimer = 12;
    playSfx("power");
    showToast("🛹 " + t("boardOn"));
    spawnParticles(p.lane, p.y + 0.3, 2, getChar(p.charId).boardColor, 12);
    updateHud();
  }

  // ==================== IA RIVAL SUR LA PISTE ====================
  function updateAI(dt) {
    const ai = state.ai;
    if (state.mode !== "vs_ai" || !ai.alive) return;
    const cfg = DIFFICULTIES[state.difficulty];
    const aiSpeed = state.speed * (cfg.aiBasePace + Math.sin(state.worldTime * 0.8) * 0.04);
    ai.distance += aiSpeed * dt * 0.5;
    ai.score += aiSpeed * dt * 2.0;
    ai.runPhase += dt * (aiSpeed * 0.42);

    const targetZOff = Math.max(-0.4, Math.min(18, (ai.distance - state.distance) * 0.32 + 3.4));
    ai.zOffset += (targetZOff - ai.zOffset) * Math.min(1, dt * 4);
    const aiZ = 2 + ai.zOffset;

    const aiFloor = getFloorHeight(ai.lane, aiZ, ai.y);
    if (ai.y > aiFloor || ai.vy > 0) {
      ai.vy -= 36 * dt;
      ai.y += ai.vy * dt;
      if (ai.y <= aiFloor) {
        ai.y = aiFloor;
        ai.vy = 0;
      }
    } else if (aiFloor > ai.y) {
      ai.y = aiFloor;
    }
    if (ai.slideTimer > 0) ai.slideTimer = Math.max(0, ai.slideTimer - dt);
    ai.lane += (ai.targetLane - ai.lane) * Math.min(1, dt * 13);

    ai.decisionTimer -= dt;
    if (ai.decisionTimer <= 0) {
      ai.decisionTimer = 0.06;
      const laneDanger = (lane) => {
        let d = 0;
        for (const o of state.obstacles) {
          if (o.lane !== lane) continue;
          const front = o.z - aiZ;
          const back = o.z + o.len - aiZ;
          if (back < -0.5 || front > 20) continue;
          if (o.type === "train_ramp") d += 2; // Sûr si montée!
          else if (o.type === "train" && ai.y < o.height - 0.5) d += Math.max(15, 130 - front * 4);
          else if (o.type === "barrier_low" || o.type === "barrier_high") d += 25;
        }
        return d;
      };
      const curDanger = laneDanger(ai.targetLane);
      const imminent = state.obstacles.find((o) => o.lane === ai.targetLane && o.z - aiZ > -1 && o.z - aiZ < 9.5 && o.type !== "train_ramp");
      if (imminent && Math.random() < cfg.aiEvasion) {
        if (imminent.type === "barrier_low" && ai.y <= aiFloor + 0.08) ai.vy = 13.8;
        else if (imminent.type === "barrier_high") ai.slideTimer = 0.65;
        else {
          const opts = [-1, 0, 1].filter((l) => l !== ai.targetLane);
          opts.sort((a, b) => laneDanger(a) - laneDanger(b));
          if (laneDanger(opts[0]) < curDanger) ai.targetLane = opts[0];
        }
      }
    }

    for (const o of state.obstacles) {
      if (Math.abs(o.lane - ai.lane) > 0.44) continue;
      if (o.type === "train_ramp") continue;
      if (aiZ + 0.45 > o.z && aiZ - 0.45 < o.z + o.len) {
        if (o.type === "train" && ai.y >= o.height - 0.45) continue;
        if (o.type === "barrier_low" && ai.y > 0.68) continue;
        if (o.type === "barrier_high" && ai.slideTimer > 0.05) continue;
        ai.alive = false;
        spawnParticles(ai.lane, ai.y + 0.8, aiZ, "#EF4444", 16);
        showToast(t("aiCrashed"));
        playSfx("win");
        break;
      }
    }
  }

  function finishGame(outcome) {
    state.phase = "gameover";
    state.running = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    const intScore = Math.floor(state.score);
    const intDist = Math.floor(state.distance);
    const wonAi = outcome === "win";
    if (window.KalimaCloud && window.KalimaCloud.recordRunnerRun) {
      window.KalimaCloud.recordRunnerRun({
        score: intScore,
        distance: intDist,
        coinsEarned: state.runCoins,
        wonAi
      });
    } else {
      mutateMeta((m) => {
        m.coins += state.runCoins;
        if (intScore > m.runnerBest) m.runnerBest = intScore;
        if (wonAi) m.runnerAiWins += 1;
      });
    }
    playSfx(wonAi ? "win" : "crash");
    renderCharacters();
    updateHud();
    showOverlay(outcome);
  }

  function clearNearbyObstacles(zPos, radius) {
    state.obstacles = state.obstacles.filter((o) => {
      if (o.z < zPos + radius && o.z + o.len > zPos - 2) {
        spawnParticles(o.lane, 1.0, Math.max(2, o.z), "#22D3EE", 8);
        return false;
      }
      return true;
    });
  }

  function step(dt) {
    const cfg = DIFFICULTIES[state.difficulty];
    const p = state.player;
    const ch = getChar(p.charId);
    state.worldTime += dt;
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);
    if (state.inspectorTimer > 0) state.inspectorTimer = Math.max(0, state.inspectorTimer - dt);

    const jetBoost = p.jetpackTimer > 0 ? 1.5 : 1.0;
    const effSpeed = Math.min(cfg.maxSpeed, cfg.baseSpeed + state.worldTime * cfg.accel) * jetBoost;
    state.speed = effSpeed;
    const dz = effSpeed * dt;

    const scoreMult = (p.multTimer > 0 ? 2 : 1) * (ch.id === "cyber" ? 1.25 : 1);
    state.scrollDist += dz;
    state.distance += dz * 0.5;
    state.score += dz * 1.8 * scoreMult;

    if (p.boardTimer > 0) p.boardTimer = Math.max(0, p.boardTimer - dt);
    if (p.jetpackTimer > 0) p.jetpackTimer = Math.max(0, p.jetpackTimer - dt);
    if (p.sneakersTimer > 0) p.sneakersTimer = Math.max(0, p.sneakersTimer - dt);
    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    if (p.multTimer > 0) p.multTimer = Math.max(0, p.multTimer - dt);
    if (p.slideTimer > 0) p.slideTimer = Math.max(0, p.slideTimer - dt);

    // Changement de voie rapide (bonus Ninja!)
    const laneSpeed = ch.id === "ninja" ? 21 : 15;
    p.lane += (p.targetLane - p.lane) * Math.min(1, dt * laneSpeed);

    // Mouvement vertical (Jetpack OU Gravité + Toit des trains)
    if (p.jetpackTimer > 0) {
      p.y += (4.7 - p.y) * Math.min(1, dt * 8);
      p.vy = 0;
    } else {
      const floor = getFloorHeight(p.lane, 2, p.y);
      if (p.y > floor || p.vy > 0) {
        p.vy -= 38 * dt;
        p.y += p.vy * dt;
        if (p.y <= floor) {
          p.y = floor;
          p.vy = 0;
        }
      } else if (floor > p.y) {
        p.y = floor;
      }
    }
    p.runPhase += dt * (effSpeed * 0.44);

    // Avancer obstacles & générer de nouvelles vagues
    for (const o of state.obstacles) {
      o.z -= dz + o.moveSpeed * dt;
    }
    state.obstacles = state.obstacles.filter((o) => o.z + o.len > -10);

    for (const pk of state.pickups) {
      pk.z -= dz;
      if (pk.kind === "coin" && !pk.collected && p.magnetTimer > 0 && pk.z > -1 && pk.z < 20) {
        pk.lane += (p.lane - pk.lane) * Math.min(1, dt * 11);
        pk.y += (Math.max(0.5, p.y + 0.6) - pk.y) * Math.min(1, dt * 11);
      }
    }
    state.pickups = state.pickups.filter((pk) => pk.z > -8 && (!pk.collected || pk.z > 0));

    state.nextSpawnZ -= dz;
    while (state.nextSpawnZ < 120) {
      spawnWaveAt(state.nextSpawnZ);
      const shrink = Math.min(2.4, state.worldTime * 0.04);
      state.nextSpawnZ += randRange(
        Math.max(12.2, cfg.waveGapMin - shrink),
        Math.max(16.5, cfg.waveGapMax - shrink)
      );
    }

    // Ramassage pièces & bonus
    const pZ = 2;
    for (const pk of state.pickups) {
      if (pk.collected) continue;
      if (Math.abs(pk.z - pZ) < 1.45 && Math.abs(pk.lane - p.lane) < 0.65) {
        if (Math.abs(pk.y - (p.y + 0.65)) < 1.25 || pk.kind !== "coin") {
          pk.collected = true;
          if (pk.kind === "coin") {
            const coinVal = ch.id === "king" ? 2 : 1;
            state.runCoins += coinVal;
            state.score += 18 * scoreMult;
            playSfx("coin");
            spawnParticles(pk.lane, pk.y, pZ, "#FACC15", 4);
          } else if (pk.kind === "jetpack") {
            p.jetpackTimer = 5.5;
            spawnSkyCoins(12);
            playSfx("power");
            showToast("🚀 " + t("jetpackOn"));
          } else if (pk.kind === "sneakers") {
            p.sneakersTimer = 9.0;
            playSfx("power");
            showToast("👟 " + t("sneakersOn"));
          } else if (pk.kind === "magnet") {
            p.magnetTimer = ch.id === "tricky" ? 9.8 : 7.5;
            playSfx("power");
            showToast("🧲 " + t("magnetOn"));
          } else if (pk.kind === "mult") {
            p.multTimer = 8.0;
            playSfx("power");
            showToast("⭐ " + t("multOn"));
          }
        }
      }
    }

    // Collisions (ignorées pendant Jetpack ou sur le toit du train!)
    if (p.jetpackTimer <= 0) {
      for (const o of state.obstacles) {
        if (Math.abs(o.lane - p.lane) > 0.44) continue;
        if (o.type === "train_ramp") {
          // Collision seulement si on fonce dans le côté du train sous la rampe
          if (pZ + 0.4 > o.z + o.rampLen && pZ - 0.4 < o.z + o.len && p.y < o.height - 0.55) {
            handleImpact();
            return;
          }
          continue;
        }
        if (pZ + 0.52 > o.z && pZ - 0.52 < o.z + o.len) {
          if (o.type === "train" && p.y >= o.height - 0.5) continue; // Sur le toit du train !
          if (o.type === "barrier_low" && p.y > 0.65) continue;
          if (o.type === "barrier_high" && p.slideTimer > 0.05) continue;
          if (handleImpact()) return;
        }
      }
    }

    updateAI(dt);
    if (state.mode === "vs_ai" && state.distance >= cfg.targetDist) {
      finishGame(!state.ai.alive || state.score >= state.ai.score ? "win" : "lose");
      return;
    }

    for (const pt of state.particles) {
      pt.life -= dt;
      pt.lane += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 14 * dt;
      pt.z += pt.vz * dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
  }

  function handleImpact() {
    const p = state.player;
    if (p.boardTimer > 0) {
      p.boardTimer = 0;
      state.shakeTimer = 0.25;
      state.flashTimer = 0.25;
      state.inspectorTimer = 4.5;
      clearNearbyObstacles(2, 16);
      showToast("🛹 " + t("boardSaved"));
      playSfx("power");
      return false;
    }
    if (p.shield) {
      p.shield = false;
      state.shakeTimer = 0.22;
      state.flashTimer = 0.22;
      state.inspectorTimer = 4.5;
      clearNearbyObstacles(2, 16);
      showToast("🛡️ " + t("shieldSaved"));
      playSfx("slide");
      return false;
    }
    p.alive = false;
    state.shakeTimer = 0.36;
    state.flashTimer = 0.32;
    spawnParticles(p.lane, p.y + 0.9, 2, "#EF4444", 18);
    if (state.mode === "vs_ai") finishGame(state.ai.alive ? "lose" : "win");
    else finishGame("crash");
    return true;
  }

  // ==================== RENDU SUBWAY SURFERS 3D ====================
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawSkyAndCity() {
    const horizonY = cssH * 0.255;
    // Ciel bleu éclatant style Subway Surfers
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 8);
    sky.addColorStop(0, "#1D4ED8");
    sky.addColorStop(0.55, "#38BDF8");
    sky.addColorStop(1, "#E0F2FE");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, horizonY + 10);

    // Nuages blancs
    const cloudDrift = (state.scrollDist * 0.06) % (cssW + 120);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 130 + 60 - cloudDrift + cssW + 120) % (cssW + 120)) - 60;
      const cy = 24 + (i % 2) * 24;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy - 6, 20, 0, Math.PI * 2);
      ctx.arc(cx + 34, cy, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gratte-ciel colorés en arrière-plan
    const bDrift = (state.scrollDist * 0.14) % 90;
    const bColors = ["#64748B", "#475569", "#334155", "#0EA5E9"];
    for (let x = -90; x < cssW + 90; x += 48) {
      const idx = Math.abs(Math.floor(x / 48)) % bColors.length;
      const h = 38 + ((idx * 23 + 17) % 44);
      const bx = x - bDrift;
      ctx.fillStyle = bColors[idx];
      ctx.fillRect(bx, horizonY - h, 42, h + 4);
      ctx.fillStyle = "rgba(254, 240, 138, 0.55)";
      for (let wy = horizonY - h + 8; wy < horizonY - 8; wy += 10) {
        ctx.fillRect(bx + 7, wy, 6, 5);
        ctx.fillRect(bx + 20, wy, 6, 5);
      }
    }

    // Ballast / gravier ferroviaire
    const ground = ctx.createLinearGradient(0, horizonY, 0, cssH);
    ground.addColorStop(0, "#78716C");
    ground.addColorStop(1, "#57534E");
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, cssW, cssH - horizonY);

    // Murs graffiti gauche & droite en perspective 3D
    const wallPanels = 8;
    const panelLen = 14;
    const wallOffset = state.scrollDist % panelLen;
    const colorsL = ["#F97316", "#EC4899", "#0EA5E9", "#A855F7"];
    const colorsR = ["#22C55E", "#FACC15", "#EF4444", "#3B82F6"];

    for (let i = wallPanels; i >= 0; i--) {
      const z0 = i * panelLen - wallOffset;
      const z1 = z0 + panelLen;
      if (z1 < -1) continue;
      const zNear = Math.max(0.2, z0);

      // Mur gauche
      const lb0 = project(-1.72, 0, zNear);
      const lb1 = project(-1.72, 0, z1);
      const lt0 = project(-1.72, 4.4, zNear);
      const lt1 = project(-1.72, 4.4, z1);
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(lb0.x, lb0.y);
      ctx.lineTo(lb1.x, lb1.y);
      ctx.lineTo(lt1.x, lt1.y);
      ctx.lineTo(lt0.x, lt0.y);
      ctx.closePath();
      ctx.fill();
      // Graffiti coloré
      ctx.fillStyle = colorsL[i % colorsL.length];
      const gm0 = project(-1.7, 1.0, zNear + 0.5);
      const gm1 = project(-1.7, 1.0, z1 - 0.5);
      const gt0 = project(-1.7, 3.0, zNear + 0.5);
      const gt1 = project(-1.7, 3.0, z1 - 0.5);
      ctx.beginPath();
      ctx.moveTo(gm0.x, gm0.y);
      ctx.lineTo(gm1.x, gm1.y);
      ctx.lineTo(gt1.x, gt1.y);
      ctx.lineTo(gt0.x, gt0.y);
      ctx.closePath();
      ctx.fill();

      // Mur droit
      const rb0 = project(1.72, 0, zNear);
      const rb1 = project(1.72, 0, z1);
      const rt0 = project(1.72, 4.4, zNear);
      const rt1 = project(1.72, 4.4, z1);
      ctx.fillStyle = "#CBD5E1";
      ctx.beginPath();
      ctx.moveTo(rb0.x, rb0.y);
      ctx.lineTo(rb1.x, rb1.y);
      ctx.lineTo(rt1.x, rt1.y);
      ctx.lineTo(rt0.x, rt0.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = colorsR[i % colorsR.length];
      const rgm0 = project(1.7, 1.0, zNear + 0.5);
      const rgm1 = project(1.7, 1.0, z1 - 0.5);
      const rgt0 = project(1.7, 3.0, zNear + 0.5);
      const rgt1 = project(1.7, 3.0, z1 - 0.5);
      ctx.beginPath();
      ctx.moveTo(rgm0.x, rgm0.y);
      ctx.lineTo(rgm1.x, rgm1.y);
      ctx.lineTo(rgt1.x, rgt1.y);
      ctx.lineTo(rgt0.x, rgt0.y);
      ctx.closePath();
      ctx.fill();
    }

    // Traverses en bois
    const sleeperOff = state.scrollDist % 2.1;
    ctx.strokeStyle = "#44403C";
    for (let z = 0; z < 98; z += 2.1) {
      const sz = z - sleeperOff;
      if (sz < 0.2) continue;
      [-1, 0, 1].forEach((lane) => {
        const a = project(lane - 0.42, 0, sz);
        const b = project(lane + 0.42, 0, sz);
        ctx.lineWidth = Math.max(1.5, a.s * 0.16);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
    }

    // 6 rails métalliques brillants (2 par voie)
    [-1.28, -0.72, -0.28, 0.28, 0.72, 1.28].forEach((rx) => {
      const a = project(rx, 0, 108);
      const b = project(rx, 0, -1);
      ctx.strokeStyle = "#E2E8F0";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });

    // Bordures de sécurité jaunes
    [-1.62, 1.62].forEach((lx) => {
      const a = project(lx, 0.02, 108);
      const b = project(lx, 0.02, -1);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });

    // Portiques métalliques au-dessus des rails
    const gantryOff = state.scrollDist % 36;
    for (let z = 12; z < 108; z += 36) {
      const gz = z - gantryOff;
      if (gz < 1.5) continue;
      const gl = project(-1.72, 4.35, gz);
      const gr = project(1.72, 4.35, gz);
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = Math.max(2, gl.s * 0.22);
      ctx.beginPath();
      ctx.moveTo(gl.x, gl.y);
      ctx.lineTo(gr.x, gr.y);
      ctx.stroke();
    }
  }

  function drawTrain3D(o) {
    const liv = o.livery || TRAIN_LIVERIES[0];
    const bodyStart = Math.max(0.2, o.z + (o.type === "train_ramp" ? o.rampLen : 0));
    const bodyEnd = o.z + o.len;
    if (bodyEnd < -1) return;

    const fBL = project(o.lane - 0.45, 0, bodyStart);
    const fBR = project(o.lane + 0.45, 0, bodyStart);
    const fTL = project(o.lane - 0.45, o.height, bodyStart);
    const fTR = project(o.lane + 0.45, o.height, bodyStart);
    const bTL = project(o.lane - 0.45, o.height, bodyEnd);
    const bTR = project(o.lane + 0.45, o.height, bodyEnd);
    const bBL = project(o.lane - 0.45, 0, bodyEnd);
    const bBR = project(o.lane + 0.45, 0, bodyEnd);

    // Flanc latéral 3D visible si train à gauche ou à droite
    if (o.lane > 0.05) {
      ctx.fillStyle = liv.body;
      ctx.beginPath();
      ctx.moveTo(fTL.x, fTL.y);
      ctx.lineTo(bTL.x, bTL.y);
      ctx.lineTo(bBL.x, bBL.y);
      ctx.lineTo(fBL.x, fBL.y);
      ctx.closePath();
      ctx.fill();
      // Bande graffiti latérale
      ctx.fillStyle = liv.graffiti;
      const g1 = project(o.lane - 0.455, 0.55, bodyStart + 1);
      const g2 = project(o.lane - 0.455, 0.55, bodyEnd - 1);
      const g3 = project(o.lane - 0.455, 1.35, bodyEnd - 1);
      const g4 = project(o.lane - 0.455, 1.35, bodyStart + 1);
      ctx.beginPath();
      ctx.moveTo(g1.x, g1.y);
      ctx.lineTo(g2.x, g2.y);
      ctx.lineTo(g3.x, g3.y);
      ctx.lineTo(g4.x, g4.y);
      ctx.closePath();
      ctx.fill();
    } else if (o.lane < -0.05) {
      ctx.fillStyle = liv.body;
      ctx.beginPath();
      ctx.moveTo(fTR.x, fTR.y);
      ctx.lineTo(bTR.x, bTR.y);
      ctx.lineTo(bBR.x, bBR.y);
      ctx.lineTo(fBR.x, fBR.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = liv.graffiti;
      const g1 = project(o.lane + 0.455, 0.55, bodyStart + 1);
      const g2 = project(o.lane + 0.455, 0.55, bodyEnd - 1);
      const g3 = project(o.lane + 0.455, 1.35, bodyEnd - 1);
      const g4 = project(o.lane + 0.455, 1.35, bodyStart + 1);
      ctx.beginPath();
      ctx.moveTo(g1.x, g1.y);
      ctx.lineTo(g2.x, g2.y);
      ctx.lineTo(g3.x, g3.y);
      ctx.lineTo(g4.x, g4.y);
      ctx.closePath();
      ctx.fill();
    }

    // Toit métallique du train
    ctx.fillStyle = liv.roof;
    ctx.beginPath();
    ctx.moveTo(fTL.x, fTL.y);
    ctx.lineTo(fTR.x, fTR.y);
    ctx.lineTo(bTR.x, bTR.y);
    ctx.lineTo(bTL.x, bTL.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Face avant (sauf si masquée par la rampe)
    const w = fTR.x - fTL.x;
    const h = fBL.y - fTL.y;
    ctx.fillStyle = liv.body;
    ctx.fillRect(fTL.x, fTL.y, w, h);
    ctx.fillStyle = liv.stripe;
    ctx.fillRect(fTL.x, fTL.y + h * 0.56, w, h * 0.14);
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    ctx.strokeRect(fTL.x, fTL.y, w, h);

    if (w > 12) {
      // Pare-brise
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(fTL.x + w * 0.12, fTL.y + h * 0.18, w * 0.76, h * 0.3);
      // Badge ligne M1/M2/M3
      ctx.fillStyle = liv.stripe;
      ctx.fillRect(fTL.x + w * 0.3, fTL.y + h * 0.04, w * 0.4, h * 0.11);
      // Phares
      ctx.fillStyle = o.moveSpeed > 0 ? "#FEF08A" : "#FFFBEB";
      ctx.beginPath();
      ctx.arc(fTL.x + w * 0.22, fTL.y + h * 0.8, Math.max(2, w * 0.1), 0, Math.PI * 2);
      ctx.arc(fTL.x + w * 0.78, fTL.y + h * 0.8, Math.max(2, w * 0.1), 0, Math.PI * 2);
      ctx.fill();
      if (o.moveSpeed > 0) {
        // Halo lumineux si train en mouvement !
        ctx.fillStyle = "rgba(254, 240, 138, 0.26)";
        ctx.beginPath();
        ctx.arc(fTL.x + w * 0.5, fTL.y + h * 0.8, w * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rampe jaune/noire inclinée à l'avant du train !
    if (o.type === "train_ramp" && o.z + o.rampLen > 0.2) {
      const rBL = project(o.lane - 0.45, 0, Math.max(0.2, o.z));
      const rBR = project(o.lane + 0.45, 0, Math.max(0.2, o.z));
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.moveTo(rBL.x, rBL.y);
      ctx.lineTo(rBR.x, rBR.y);
      ctx.lineTo(fTR.x, fTR.y);
      ctx.lineTo(fTL.x, fTL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Chevrons noirs indiquant la montée
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      [0.3, 0.65].forEach((f) => {
        const mz = Math.max(0.2, o.z + o.rampLen * f);
        const my = o.height * f;
        const c = project(o.lane, my + 0.05, mz);
        const sz = Math.max(4, c.s * 0.22);
        ctx.beginPath();
        ctx.moveTo(c.x - sz, c.y + sz * 0.5);
        ctx.lineTo(c.x, c.y - sz * 0.5);
        ctx.lineTo(c.x + sz, c.y + sz * 0.5);
        ctx.stroke();
      });
    }
  }

  function drawObstacle(o) {
    if (o.z > 108 || o.z + o.len < -2) return;
    if (o.type === "train" || o.type === "train_ramp") {
      drawTrain3D(o);
      return;
    }
    if (o.type === "barrier_low") {
      const bl = project(o.lane - 0.46, 0, Math.max(0.2, o.z));
      const tr = project(o.lane + 0.46, o.height, Math.max(0.2, o.z));
      const w = tr.x - bl.x;
      const h = bl.y - tr.y;
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(bl.x, tr.y, w, h * 0.58);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bl.x + w * 0.14, tr.y, w * 0.2, h * 0.58);
      ctx.fillRect(bl.x + w * 0.66, tr.y, w * 0.2, h * 0.58);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(bl.x, tr.y + h * 0.58, w * 0.14, h * 0.42);
      ctx.fillRect(tr.x - w * 0.14, tr.y + h * 0.58, w * 0.14, h * 0.42);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      ctx.strokeRect(bl.x, tr.y, w, h * 0.58);
    } else if (o.type === "barrier_high") {
      const bl = project(o.lane - 0.47, 0, Math.max(0.2, o.z));
      const tr = project(o.lane + 0.47, o.height, Math.max(0.2, o.z));
      const w = tr.x - bl.x;
      const h = bl.y - tr.y;
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(bl.x, tr.y, Math.max(3, w * 0.12), h);
      ctx.fillRect(tr.x - Math.max(3, w * 0.12), tr.y, Math.max(3, w * 0.12), h);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(bl.x, tr.y, w, h * 0.5);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(bl.x + w * 0.18, tr.y + h * 0.08, w * 0.16, h * 0.34);
      ctx.fillRect(bl.x + w * 0.66, tr.y + h * 0.08, w * 0.16, h * 0.34);
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = 2;
      ctx.strokeRect(bl.x, tr.y, w, h * 0.5);
    }
  }

  function drawPickup(pk) {
    if (pk.collected || pk.z > 105 || pk.z < -1) return;
    const bob = Math.sin(state.worldTime * 6 + pk.z) * 0.11;
    const pos = project(pk.lane, pk.y + bob, pk.z);
    const r = Math.max(3, pos.s * 0.27);
    ctx.save();
    if (pk.kind === "coin") {
      const spin = 0.45 + 0.55 * Math.abs(Math.cos(state.worldTime * 4.5 + pk.z * 0.5));
      ctx.fillStyle = "#FACC15";
      ctx.strokeStyle = "#B45309";
      ctx.lineWidth = Math.max(1.2, r * 0.18);
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, r * spin, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const palette = {
        jetpack: "#F97316",
        sneakers: "#22C55E",
        magnet: "#EF4444",
        mult: "#A855F7"
      };
      const symbols = {
        jetpack: "J",
        sneakers: "S",
        magnet: "M",
        mult: "2x"
      };
      ctx.fillStyle = palette[pk.kind] || "#0EA5E9";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (r > 5) {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `900 ${Math.round(r * 1.15)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(symbols[pk.kind] || "+", pos.x, pos.y + 1);
      }
    }
    ctx.restore();
  }

  function drawCharacter3D(entity, z, isAi) {
    const ch = getChar(entity.charId);
    const floor = getFloorHeight(entity.lane, z, entity.y);
    const shadowPos = project(entity.lane, floor, z);
    const bodyPos = project(entity.lane, entity.y, z);
    const s = bodyPos.s;
    const isSliding = entity.slideTimer > 0;
    const swing = Math.sin(entity.runPhase * 2) * s * 0.28;

    // Ombre dynamique au sol (ou sur le toit du train !)
    const shadowScale = Math.max(0.45, 1 - (entity.y - floor) * 0.14);
    ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
    ctx.beginPath();
    ctx.ellipse(shadowPos.x, shadowPos.y, s * 0.42 * shadowScale, s * 0.14 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hoverboard lumineux sous les pieds !
    if (!isAi && entity.boardTimer > 0) {
      ctx.fillStyle = ch.boardColor;
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      roundRect(ctx, bodyPos.x - s * 0.46, bodyPos.y - s * 0.14, s * 0.92, s * 0.2, s * 0.1);
      ctx.fill();
      ctx.stroke();
    }

    // Jetpack dans le dos avec flammes !
    if (!isAi && entity.jetpackTimer > 0) {
      ctx.fillStyle = "#475569";
      roundRect(ctx, bodyPos.x - s * 0.42, bodyPos.y - s * 1.18, s * 0.84, s * 0.56, s * 0.1);
      ctx.fill();
      ctx.fillStyle = Math.random() < 0.5 ? "#FACC15" : "#F97316";
      ctx.beginPath();
      ctx.arc(bodyPos.x - s * 0.24, bodyPos.y - s * 0.48, s * 0.18, 0, Math.PI * 2);
      ctx.arc(bodyPos.x + s * 0.24, bodyPos.y - s * 0.48, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bouclier actif (Sultan)
    if (!isAi && entity.shield) {
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bodyPos.x, bodyPos.y - s * 0.88, s * 0.86, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bodyH = isSliding ? s * 0.6 : s * 0.95;
    const bodyW = s * 0.6;
    const torsoY = bodyPos.y - bodyH - (isSliding ? 0.08 * s : s * 0.42);

    // Jambes & Baskets colorées (ou Super Sneakers vertes!)
    if (!isSliding) {
      const shoeCol = !isAi && entity.sneakersTimer > 0 ? "#22C55E" : ch.shoes;
      ctx.strokeStyle = ch.pants;
      ctx.lineWidth = Math.max(4, s * 0.18);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bodyPos.x - bodyW * 0.22, torsoY + bodyH * 0.9);
      ctx.lineTo(bodyPos.x - bodyW * 0.26, bodyPos.y + swing * 0.35);
      ctx.moveTo(bodyPos.x + bodyW * 0.22, torsoY + bodyH * 0.9);
      ctx.lineTo(bodyPos.x + bodyW * 0.26, bodyPos.y - swing * 0.35);
      ctx.stroke();

      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.arc(bodyPos.x - bodyW * 0.26, bodyPos.y + swing * 0.35, Math.max(3, s * 0.14), 0, Math.PI * 2);
      ctx.arc(bodyPos.x + bodyW * 0.26, bodyPos.y - swing * 0.35, Math.max(3, s * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }

    // Veste / Hoodie
    ctx.fillStyle = ch.jacket;
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2.2;
    roundRect(ctx, bodyPos.x - bodyW * 0.5, torsoY, bodyW, bodyH * 0.9, s * 0.16);
    ctx.fill();
    ctx.stroke();

    // Accessoire écharpe Ninja / bande Sultan
    if (ch.id === "ninja") {
      ctx.fillStyle = ch.accent;
      ctx.fillRect(bodyPos.x + bodyW * 0.1, torsoY + s * 0.08, s * 0.45, s * 0.12);
    } else if (ch.id === "fresh") {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(bodyPos.x - bodyW * 0.42, torsoY + s * 0.15, bodyW * 0.84, bodyH * 0.45);
      ctx.fillStyle = "#22D3EE";
      ctx.beginPath();
      ctx.arc(bodyPos.x - bodyW * 0.18, torsoY + s * 0.37, s * 0.1, 0, Math.PI * 2);
      ctx.arc(bodyPos.x + bodyW * 0.18, torsoY + s * 0.37, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tête
    const headR = s * 0.29;
    const headY = torsoY - headR * 0.72;
    ctx.fillStyle = ch.skin;
    ctx.beginPath();
    ctx.arc(bodyPos.x, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Coiffe distinctive de chaque personnage
    ctx.fillStyle = ch.hat;
    if (ch.hatType === "cap") {
      ctx.beginPath();
      ctx.arc(bodyPos.x, headY - headR * 0.18, headR * 1.02, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(bodyPos.x - headR * 0.2, headY - headR * 0.35, headR * 1.25, headR * 0.25);
    } else if (ch.hatType === "beanie") {
      ctx.beginPath();
      ctx.arc(bodyPos.x, headY - headR * 0.2, headR * 1.04, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = ch.accent;
      ctx.beginPath();
      ctx.arc(bodyPos.x, headY - headR * 1.15, headR * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch.hatType === "hitop") {
      ctx.fillRect(bodyPos.x - headR * 0.85, headY - headR * 1.45, headR * 1.7, headR * 0.9);
    } else if (ch.hatType === "ninja") {
      ctx.beginPath();
      ctx.arc(bodyPos.x, headY, headR * 1.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ch.accent;
      ctx.fillRect(bodyPos.x - headR * 0.95, headY - headR * 0.3, headR * 1.9, headR * 0.25);
    } else if (ch.hatType === "visor") {
      ctx.fillStyle = "#22D3EE";
      roundRect(ctx, bodyPos.x - headR * 0.95, headY - headR * 0.3, headR * 1.9, headR * 0.42, 6);
      ctx.fill();
    } else if (ch.hatType === "crown") {
      ctx.beginPath();
      ctx.moveTo(bodyPos.x - headR * 0.85, headY - headR * 0.45);
      ctx.lineTo(bodyPos.x - headR * 0.85, headY - headR * 1.35);
      ctx.lineTo(bodyPos.x - headR * 0.3, headY - headR * 0.9);
      ctx.lineTo(bodyPos.x, headY - headR * 1.45);
      ctx.lineTo(bodyPos.x + headR * 0.3, headY - headR * 0.9);
      ctx.lineTo(bodyPos.x + headR * 0.85, headY - headR * 1.35);
      ctx.lineTo(bodyPos.x + headR * 0.85, headY - headR * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Badge IA flottant
    if (isAi) {
      ctx.fillStyle = "#B9351C";
      roundRect(ctx, bodyPos.x - 20, headY - headR - 24, 40, 17, 6);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t("aiLabel"), bodyPos.x, headY - headR - 15);
    }
  }

  function drawInspector() {
    if (state.inspectorTimer <= 0 || state.phase !== "playing") return;
    const z = 0.25 - Math.max(0, (5.5 - state.inspectorTimer) * 0.25);
    if (z < -2.2) return;
    const pos = project(state.player.lane * 0.85, 0, z);
    const s = pos.s;
    // Inspecteur en uniforme bleu
    ctx.fillStyle = "#1E3A8A";
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    roundRect(ctx, pos.x - s * 0.38, pos.y - s * 1.25, s * 0.76, s * 0.95, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#F4C29F";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - s * 1.48, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    // Casquette police
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(pos.x - s * 0.34, pos.y - s * 1.78, s * 0.68, s * 0.2);
    // Chien de garde à côté !
    const dPos = project(state.player.lane * 0.85 + 0.48, 0, z + 0.35);
    ctx.fillStyle = "#92400E";
    roundRect(ctx, dPos.x - s * 0.2, dPos.y - s * 0.45, s * 0.4, s * 0.35, 6);
    ctx.fill();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawSkyAndCity();

    const sortedObs = [...state.obstacles].sort((a, b) => b.z - a.z);
    const sortedPk = [...state.pickups].sort((a, b) => b.z - a.z);
    const aiZ = 2 + state.ai.zOffset;
    let aiDrawn = !(state.mode === "vs_ai" && state.ai.alive);

    for (const o of sortedObs) {
      if (!aiDrawn && o.z < aiZ) {
        drawCharacter3D(state.ai, aiZ, true);
        aiDrawn = true;
      }
      drawObstacle(o);
    }
    if (!aiDrawn) drawCharacter3D(state.ai, aiZ, true);
    for (const pk of sortedPk) drawPickup(pk);

    drawCharacter3D(state.player, 2, false);
    drawInspector();

    for (const pt of state.particles) {
      const pos = project(pt.lane, pt.y, pt.z);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(2, pos.s * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state.flashTimer > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${state.flashTimer * 0.7})`;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    if (state.toastTimer > 0 && state.toast) {
      ctx.globalAlpha = Math.min(1, state.toastTimer * 1.6);
      ctx.fillStyle = "#0F172A";
      roundRect(ctx, cssW * 0.5 - 118, cssH * 0.13, 236, 34, 17);
      ctx.fill();
      ctx.fillStyle = "#FACC15";
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.toast, cssW * 0.5, cssH * 0.13 + 17);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function loop(now) {
    if (!state.running) return;
    if (!state.lastTime) state.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000));
    state.lastTime = now;
    if (state.phase === "playing") {
      step(dt);
      updateHud();
    }
    render();
    state.rafId = requestAnimationFrame(loop);
  }

  function renderCharacters() {
    const grid = document.getElementById("runner-char-grid");
    const bankEl = document.getElementById("runner-bank-coins");
    const boardCountEl = document.getElementById("runner-board-count");
    const meta = getMeta();
    if (bankEl) bankEl.textContent = meta.coins;
    if (boardCountEl) boardCountEl.textContent = meta.hoverboards;
    if (!grid) return;

    grid.innerHTML = CHARACTERS.map((ch) => {
      const unlocked = meta.unlockedChars.includes(ch.id);
      const active = meta.selectedChar === ch.id;
      return `
        <button type="button" class="runner-char-card ${active ? "active" : ""} ${unlocked ? "unlocked" : "locked"}" data-char-id="${ch.id}">
          <span class="char-swatch" style="background:${ch.jacket}; border-color:${ch.hat};">
            <span class="char-head" style="background:${ch.skin};"></span>
          </span>
          <strong>${ch.name}</strong>
          <small>${perkLabel(ch)}</small>
          <span class="char-action-pill">${active ? "✓ " + t("equipped") : unlocked ? t("select") : "🪙 " + ch.cost}</span>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".runner-char-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = getChar(btn.dataset.charId);
        const cur = getMeta();
        if (cur.unlockedChars.includes(ch.id)) {
          mutateMeta((m) => {
            m.selectedChar = ch.id;
          });
          playSfx("coin");
        } else if (cur.coins >= ch.cost) {
          mutateMeta((m) => {
            m.coins -= ch.cost;
            if (!m.unlockedChars.includes(ch.id)) m.unlockedChars.push(ch.id);
            m.selectedChar = ch.id;
          });
          playSfx("win");
        } else {
          showToast(t("notEnough"));
          render();
          return;
        }
        renderCharacters();
        if (state.phase !== "playing") {
          resetEntities();
          render();
        }
      });
    });
  }

  function updateHud() {
    const meta = getMeta();
    const cfg = DIFFICULTIES[state.difficulty];
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set("runner-score-val", Math.floor(state.score));
    set("runner-dist-val", Math.floor(state.distance) + "m");
    set("runner-coins-val", state.runCoins);
    set("runner-best-val", meta.runnerBest);
    set("runner-bank-coins", meta.coins);
    set("runner-board-count", meta.hoverboards);

    const wrap = document.getElementById("runner-ai-bar-wrap");
    if (wrap) {
      if (state.mode === "vs_ai") {
        wrap.classList.remove("hidden");
        const pPct = Math.min(100, Math.round((state.distance / cfg.targetDist) * 100));
        const aPct = Math.min(100, Math.round((state.ai.distance / cfg.targetDist) * 100));
        const pb = document.getElementById("runner-progress-player");
        const ab = document.getElementById("runner-progress-ai");
        if (pb) pb.style.width = pPct + "%";
        if (ab) ab.style.width = aPct + "%";
        set(
          "runner-ai-dist-lbl",
          state.ai.alive
            ? `${t("aiLabel")}: ${Math.floor(state.ai.distance)}m / ${cfg.targetDist}m`
            : `${t("aiLabel")}: 💥 ${Math.floor(state.ai.distance)}m`
        );
      } else {
        wrap.classList.add("hidden");
      }
    }

    const powersEl = document.getElementById("runner-active-powers");
    if (powersEl) {
      const p = state.player;
      const tags = [];
      if (p.boardTimer > 0) tags.push(`<span class="runner-power-pill">🛹 ${Math.ceil(p.boardTimer)}s</span>`);
      if (p.jetpackTimer > 0) tags.push(`<span class="runner-power-pill">🚀 ${Math.ceil(p.jetpackTimer)}s</span>`);
      if (p.sneakersTimer > 0) tags.push(`<span class="runner-power-pill">👟 ${Math.ceil(p.sneakersTimer)}s</span>`);
      if (p.magnetTimer > 0) tags.push(`<span class="runner-power-pill">🧲 ${Math.ceil(p.magnetTimer)}s</span>`);
      if (p.multTimer > 0) tags.push(`<span class="runner-power-pill">⭐ ×2 ${Math.ceil(p.multTimer)}s</span>`);
      if (p.shield) tags.push(`<span class="runner-power-pill">🛡️</span>`);
      powersEl.innerHTML = tags.join("");
    }
  }

  function showOverlay(outcome) {
    const ov = document.getElementById("runner-overlay");
    const titleEl = document.getElementById("runner-overlay-title");
    const descEl = document.getElementById("runner-overlay-desc");
    const btnEl = document.getElementById("runner-btn-start");
    if (!ov) return;
    ov.classList.remove("hidden");

    if (outcome === "idle") {
      titleEl.textContent = t("readyTitle");
      descEl.textContent = t("readyDesc");
      btnEl.textContent = "▶ " + t("start");
      return;
    }
    const intScore = Math.floor(state.score);
    if (outcome === "win") {
      titleEl.textContent = "🏆 " + t("winTitle");
      descEl.textContent = `${t("score")}: ${intScore} · +${state.runCoins} 🪙 · ${t("aiLabel")}: ${Math.floor(state.ai.score)} pts`;
    } else if (outcome === "lose") {
      titleEl.textContent = "🤖 " + t("loseTitle");
      descEl.textContent = `${t("score")}: ${intScore} · +${state.runCoins} 🪙 · ${t("aiLabel")}: ${Math.floor(state.ai.score)} pts`;
    } else {
      titleEl.textContent = "👮 " + t("crashTitle");
      descEl.textContent = `${t("score")}: ${intScore} · ${Math.floor(state.distance)}m · +${state.runCoins} 🪙`;
    }
    btnEl.textContent = "🔄 " + t("restart");
  }

  function syncLabels() {
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set("runner-title-text", t("title"));
    set("runner-subtitle-text", t("subtitle"));
    set("runner-mode-solo", t("solo"));
    set("runner-mode-ai", t("vsAi"));
    set("runner-lbl-score", t("score"));
    set("runner-lbl-dist", t("dist"));
    set("runner-lbl-coins", t("coins"));
    set("runner-lbl-best", t("best"));
    set("runner-hint-text", t("hint"));
    const buyBtn = document.getElementById("runner-btn-buy-board");
    if (buyBtn) buyBtn.textContent = `${t("buyBoard")} (${BOARD_COST}🪙)`;
    document.querySelectorAll("[data-runner-diff]").forEach((btn) => {
      btn.textContent = diffLabel(btn.dataset.runnerDiff);
      btn.classList.toggle("active", btn.dataset.runnerDiff === state.difficulty);
    });
    document.querySelectorAll("[data-runner-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.runnerMode === state.mode);
    });
  }

  function initOnce() {
    if (state.initialized) return;
    canvas = document.getElementById("runner-canvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    state.initialized = true;

    document.querySelectorAll("[data-runner-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.runnerMode;
        syncLabels();
        resetEntities();
        updateHud();
        render();
        showOverlay("idle");
      });
    });

    document.querySelectorAll("[data-runner-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.difficulty = btn.dataset.runnerDiff;
        syncLabels();
        resetEntities();
        updateHud();
        render();
        showOverlay("idle");
      });
    });

    const startBtn = document.getElementById("runner-btn-start");
    if (startBtn) startBtn.addEventListener("click", startGame);

    const buyBoardBtn = document.getElementById("runner-btn-buy-board");
    if (buyBoardBtn) {
      buyBoardBtn.addEventListener("click", () => {
        const cur = getMeta();
        if (cur.coins < BOARD_COST) {
          showToast(t("notEnough"));
          render();
          return;
        }
        mutateMeta((m) => {
          m.coins -= BOARD_COST;
          m.hoverboards += 1;
        });
        playSfx("coin");
        renderCharacters();
        updateHud();
      });
    }

    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        fn();
      });
    };
    bindBtn("runner-btn-left", moveLeft);
    bindBtn("runner-btn-right", moveRight);
    bindBtn("runner-btn-jump", doJump);
    bindBtn("runner-btn-slide", doSlide);
    bindBtn("runner-btn-board", activateHoverboard);

    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length) return;
        const now = Date.now();
        if (now - lastTapTime < 280) {
          activateHoverboard();
          lastTapTime = 0;
        } else {
          lastTapTime = now;
        }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchHandled = false;
      },
      { passive: true }
    );
    canvas.addEventListener(
      "touchmove",
      (e) => {
        if (state.phase !== "playing" || !e.touches.length || touchHandled) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        if (Math.hypot(dx, dy) < 22) return;
        e.preventDefault();
        touchHandled = true;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx > 0) moveRight();
          else moveLeft();
        } else {
          if (dy < 0) doJump();
          else doSlide();
        }
      },
      { passive: false }
    );

    window.addEventListener("keydown", (e) => {
      const screen = document.getElementById("screen-runner");
      if (!screen || !screen.classList.contains("active")) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        if (state.phase !== "playing") startGame();
        else doJump();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") doSlide();
      else if (e.key === "h" || e.key === "H") activateHoverboard();
    });

    window.addEventListener("resize", () => {
      const screen = document.getElementById("screen-runner");
      if (screen && screen.classList.contains("active")) {
        resizeCanvas();
        render();
      }
    });
  }

  function startGame() {
    initOnce();
    resizeCanvas();
    resetEntities();
    state.phase = "playing";
    state.running = true;
    state.lastTime = 0;
    const ov = document.getElementById("runner-overlay");
    if (ov) ov.classList.add("hidden");
    updateHud();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
  }

  function refreshMeta() {
    if (!state.initialized) return;
    renderCharacters();
    updateHud();
  }

  function open() {
    initOnce();
    resizeCanvas();
    syncLabels();
    renderCharacters();
    resetEntities();
    state.phase = "idle";
    state.running = false;
    updateHud();
    render();
    showOverlay("idle");
  }

  function stop() {
    state.running = false;
    state.phase = "idle";
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  window.MedinaRush = { open, stop, startGame, refreshMeta };
})();
