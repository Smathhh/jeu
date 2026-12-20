// ==================== MEDINA RUSH : 3-LANE RUNNER (DIFFICULTÉ EXTRÊME & VS IA) ====================
(function () {
  "use strict";

  const STORAGE_BEST = "kalimaplay_runner_best";
  const STORAGE_WINS = "kalimaplay_runner_ai_wins";

  const DIFFICULTIES = {
    hard: {
      key: "hard",
      labelFr: "Difficile",
      labelAr: "صعب",
      labelEn: "Hard",
      baseSpeed: 24,
      maxSpeed: 52,
      accel: 0.72,
      waveGapMin: 18,
      waveGapMax: 25,
      movingTrains: false,
      aiEvasion: 0.91,
      aiBasePace: 0.99,
      targetDist: 1200,
      doubleChance: 0.42
    },
    extreme: {
      key: "extreme",
      labelFr: "Très Difficile",
      labelAr: "صعب جداً",
      labelEn: "Extreme",
      baseSpeed: 30,
      maxSpeed: 62,
      accel: 0.95,
      waveGapMin: 14.5,
      waveGapMax: 20.5,
      movingTrains: true,
      aiEvasion: 0.96,
      aiBasePace: 1.03,
      targetDist: 1800,
      doubleChance: 0.62
    },
    nightmare: {
      key: "nightmare",
      labelFr: "Cauchemar",
      labelAr: "كابوس",
      labelEn: "Nightmare",
      baseSpeed: 36,
      maxSpeed: 74,
      accel: 1.18,
      waveGapMin: 12.2,
      waveGapMax: 17.5,
      movingTrains: true,
      aiEvasion: 0.99,
      aiBasePace: 1.06,
      targetDist: 2500,
      doubleChance: 0.78
    }
  };

  const UI_TEXT = {
    fr: {
      title: "Medina Rush",
      subtitle: "Cours dans la médina, esquive les trams et bats l'IA !",
      solo: "Solo Extrême",
      vsAi: "Duel VS IA",
      start: "Jouer",
      restart: "Rejouer",
      score: "Score",
      dist: "Dist.",
      coins: "Pièces",
      best: "Record",
      wins: "Victoires IA",
      aiLabel: "IA",
      winTitle: "Victoire contre l'IA !",
      loseTitle: "L'IA t'a battu !",
      crashTitle: "Crash !",
      targetLabel: "Objectif",
      hint: "Glisse (← → ↑ ↓) ou utilise les boutons / flèches du clavier",
      shieldOn: "Bouclier",
      magnetOn: "Aimant",
      turboOn: "Turbo ×2",
      aiCrashed: "L'IA s'est écrasée ! Tiens bon !",
      bothFinished: "Arrivée atteinte !",
      playAgain: "Rejouer",
      readyTitle: "Prêt à courir ?",
      readyDesc: "Choisis ton mode et ta difficulté. Les obstacles deviennent de plus en plus rapides !"
    },
    ar: {
      title: "سباق المدينة",
      subtitle: "اهرب عبر الأزقة، تفادى الترام واهزم الذكاء الاصطناعي!",
      solo: "فردي صعب",
      vsAi: "ضد IA",
      start: "ابدأ",
      restart: "أعد اللعب",
      score: "النقاط",
      dist: "المسافة",
      coins: "العملات",
      best: "أفضل رقم",
      wins: "فوز ضد IA",
      aiLabel: "IA",
      winTitle: "فزت على الذكاء الاصطناعي!",
      loseTitle: "الذكاء الاصطناعي فاز!",
      crashTitle: "اصطدام!",
      targetLabel: "الهدف",
      hint: "اسحب (← → ↑ ↓) أو استعمل الأزرار / الأسهم",
      shieldOn: "درع",
      magnetOn: "مغناطيس",
      turboOn: "تيربو ×2",
      aiCrashed: "الذكاء الاصطناعي اصطدم! استمر!",
      bothFinished: "وصلت لخط النهاية!",
      playAgain: "أعد اللعب",
      readyTitle: "مستعد للجري؟",
      readyDesc: "اختر الوضع ومستوى الصعوبة. السرعة تزداد باستمرار!"
    },
    en: {
      title: "Medina Rush",
      subtitle: "Dash through the medina, dodge trams and beat the AI!",
      solo: "Extreme Solo",
      vsAi: "Duel VS AI",
      start: "Play",
      restart: "Play Again",
      score: "Score",
      dist: "Dist.",
      coins: "Coins",
      best: "Best",
      wins: "AI Wins",
      aiLabel: "AI",
      winTitle: "You beat the AI!",
      loseTitle: "AI beat you!",
      crashTitle: "Crash!",
      targetLabel: "Goal",
      hint: "Swipe (← → ↑ ↓) or use buttons / arrow keys",
      shieldOn: "Shield",
      magnetOn: "Magnet",
      turboOn: "Turbo ×2",
      aiCrashed: "AI crashed! Keep going!",
      bothFinished: "Finish line reached!",
      playAgain: "Play Again",
      readyTitle: "Ready to run?",
      readyDesc: "Pick your mode and difficulty. Speed and traps ramp up fast!"
    }
  };

  function getLang() {
    const l = document.documentElement.getAttribute("lang");
    return UI_TEXT[l] ? l : "fr";
  }

  function t(key) {
    return UI_TEXT[getLang()][key] || UI_TEXT.fr[key] || key;
  }

  function diffLabel(diffKey) {
    const d = DIFFICULTIES[diffKey] || DIFFICULTIES.extreme;
    const l = getLang();
    return l === "ar" ? d.labelAr : l === "en" ? d.labelEn : d.labelFr;
  }

  // Audio SFX léger via Web Audio API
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
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "coin") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === "jump") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "slide") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.13);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "power") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1040, now + 0.2);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === "crash") {
        osc.type = "square";
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === "win") {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(freq, now + i * 0.08);
          g.gain.setValueAtTime(0.08, now + i * 0.08);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
          o.connect(g);
          g.connect(audioCtx.destination);
          o.start(now + i * 0.08);
          o.stop(now + i * 0.08 + 0.2);
        });
      }
    } catch (_) {}
  }

  // État du jeu
  const state = {
    initialized: false,
    running: false,
    phase: "idle", // 'idle' | 'playing' | 'gameover'
    mode: "vs_ai", // 'solo' | 'vs_ai'
    difficulty: "extreme", // 'hard' | 'extreme' | 'nightmare'
    rafId: null,
    lastTime: 0,
    worldTime: 0,
    scrollDist: 0,
    distance: 0,
    score: 0,
    coins: 0,
    speed: 30,
    bestScore: parseInt(localStorage.getItem(STORAGE_BEST) || "0", 10) || 0,
    aiWins: parseInt(localStorage.getItem(STORAGE_WINS) || "0", 10) || 0,
    shakeTimer: 0,
    flashTimer: 0,
    nextSpawnZ: 42,
    obstacles: [],
    pickups: [],
    particles: [],
    toast: "",
    toastTimer: 0,
    player: {
      lane: 0,
      targetLane: 0,
      y: 0,
      vy: 0,
      slideTimer: 0,
      shield: false,
      magnetTimer: 0,
      turboTimer: 0,
      alive: true,
      runPhase: 0
    },
    ai: {
      lane: 1,
      targetLane: 1,
      y: 0,
      vy: 0,
      slideTimer: 0,
      alive: true,
      distance: 0,
      score: 0,
      zOffset: 0.6,
      runPhase: 1.5,
      decisionTimer: 0,
      crashedOnce: false
    }
  };

  let canvas = null;
  let ctx = null;
  let cssW = 420;
  let cssH = 540;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchHandled = false;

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
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function resetEntities() {
    const cfg = DIFFICULTIES[state.difficulty];
    state.worldTime = 0;
    state.scrollDist = 0;
    state.distance = 0;
    state.score = 0;
    state.coins = 0;
    state.speed = cfg.baseSpeed;
    state.shakeTimer = 0;
    state.flashTimer = 0;
    state.nextSpawnZ = 42;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.toast = "";
    state.toastTimer = 0;

    state.player = {
      lane: 0,
      targetLane: 0,
      y: 0,
      vy: 0,
      slideTimer: 0,
      shield: false,
      magnetTimer: 0,
      turboTimer: 0,
      alive: true,
      runPhase: 0
    };

    state.ai = {
      lane: 1,
      targetLane: 1,
      y: 0,
      vy: 0,
      slideTimer: 0,
      alive: state.mode === "vs_ai",
      distance: 0,
      score: 0,
      zOffset: 1.5,
      runPhase: 1.2,
      decisionTimer: 0,
      crashedOnce: false
    };

    // Pré-générer les premières vagues pour un écran vivant dès le lancement
    for (let z = 34; z < 110; z += cfg.waveGapMax) {
      spawnWaveAt(z);
      state.nextSpawnZ = z + randRange(cfg.waveGapMin, cfg.waveGapMax);
    }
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
        lane: lane + randRange(-0.25, 0.25),
        y: y + randRange(0.2, 1.0),
        z: z,
        vx: randRange(-1.8, 1.8),
        vy: randRange(2.0, 6.5),
        vz: randRange(-4, 4),
        life: randRange(0.28, 0.58),
        maxLife: 0.58,
        color
      });
    }
  }

  // Générateur de vagues GARANTI franchissable (au moins 1 voie libre ou esquivable)
  function spawnWaveAt(baseZ) {
    const cfg = DIFFICULTIES[state.difficulty];
    const lanes = [-1, 0, 1];
    // Choisir 1 voie sûre prioritaire (pour garantir une solution 100% possible)
    const safeLane = lanes[Math.floor(Math.random() * 3)];
    const otherLanes = lanes.filter((l) => l !== safeLane);

    // Décider 1 ou 2 obstacles sur les autres voies
    const spawnTwo = Math.random() < cfg.doubleChance + Math.min(0.18, state.distance / 8000);
    const blockedLanes = spawnTwo
      ? otherLanes
      : [otherLanes[Math.floor(Math.random() * otherLanes.length)]];

    blockedLanes.forEach((lane) => {
      const r = Math.random();
      if (r < 0.48) {
        // Tram marocain (hauteur complète)
        const moving = cfg.movingTrains && Math.random() < (state.difficulty === "nightmare" ? 0.58 : 0.36);
        const len = moving ? 12 : randRange(10, 14);
        state.obstacles.push({
          type: "train",
          lane,
          z: baseZ,
          len,
          height: 2.35,
          moveSpeed: moving ? randRange(10, state.difficulty === "nightmare" ? 20 : 14) : 0,
          color: lane === 0 ? "#B9351C" : lane < 0 ? "#0F4C5C" : "#1B7268"
        });
      } else if (r < 0.75) {
        // Barrière basse (à sauter)
        state.obstacles.push({
          type: "barrier_low",
          lane,
          z: baseZ,
          len: 1.3,
          height: 0.95,
          moveSpeed: 0,
          color: "#F4A226"
        });
      } else {
        // Arche haute (à glisser dessous)
        state.obstacles.push({
          type: "barrier_high",
          lane,
          z: baseZ,
          len: 1.3,
          height: 2.25,
          moveSpeed: 0,
          color: "#E04F33"
        });
      }
    });

    // Parfois une barrière basse/haute dans la voie sûre (toujours franchissable par saut ou glissade!)
    if (state.difficulty !== "hard" && Math.random() < 0.34) {
      const type = Math.random() < 0.5 ? "barrier_low" : "barrier_high";
      state.obstacles.push({
        type,
        lane: safeLane,
        z: baseZ + (type === "barrier_low" ? 0 : 0.5),
        len: 1.2,
        height: type === "barrier_low" ? 0.9 : 2.25,
        moveSpeed: 0,
        color: type === "barrier_low" ? "#F4A226" : "#E04F33"
      });
    }

    // Pièces alignées dans la voie sûre
    const coinCount = 3 + Math.floor(Math.random() * 3);
    const hasLowBarrierOnSafe = state.obstacles.some(
      (o) => o.lane === safeLane && o.type === "barrier_low" && Math.abs(o.z - baseZ) < 3
    );
    for (let i = 0; i < coinCount; i++) {
      const cz = baseZ - 4 + i * 2.8;
      state.pickups.push({
        kind: "coin",
        lane: safeLane,
        y: hasLowBarrierOnSafe && i === 1 ? 1.55 : 0.55,
        z: cz,
        collected: false,
        aiCollected: false
      });
    }

    // Power-up rare (bouclier / aimant / turbo)
    if (Math.random() < 0.14) {
      const kinds = ["shield", "magnet", "turbo"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      state.pickups.push({
        kind,
        lane: safeLane,
        y: 0.7,
        z: baseZ - 6.5,
        collected: false,
        aiCollected: false
      });
    }
  }

  // Projection 3D -> 2D
  function project(lane, y, z) {
    const horizonY = cssH * 0.255;
    const fov = cssH * 0.62;
    const camZ = -5.2;
    const relZ = Math.max(0.6, z - camZ);
    const scale = fov / relZ;
    const laneWorldWidth = 2.45;
    const camY = 3.1;
    const sx = cssW * 0.5 + lane * laneWorldWidth * scale * 0.36;
    const sy = horizonY + (camY - y) * scale * 0.36;
    return { x: sx, y: sy, s: scale * 0.36 };
  }

  // Actions joueur
  function moveLeft() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.targetLane > -1) {
      state.player.targetLane -= 1;
    }
  }

  function moveRight() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.targetLane < 1) {
      state.player.targetLane += 1;
    }
  }

  function doJump() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.y <= 0.08) {
      state.player.vy = 13.8;
      state.player.slideTimer = 0;
      playSfx("jump");
      spawnParticles(state.player.lane, 0, 2, "#F4A226", 5);
    }
  }

  function doSlide() {
    if (state.phase !== "playing" || !state.player.alive) return;
    if (state.player.y > 0.15) {
      // Fast-fall comme dans Subway Surfers !
      state.player.vy = -22;
    }
    state.player.slideTimer = 0.62;
    playSfx("slide");
  }

  // Logique IA : regarde devant sur les 3 voies et évite les obstacles
  function updateAI(dt) {
    const ai = state.ai;
    if (state.mode !== "vs_ai" || !ai.alive) return;
    const cfg = DIFFICULTIES[state.difficulty];

    // Vitesse adaptative de l'IA (légèrement compétitive)
    const aiSpeed = state.speed * (cfg.aiBasePace + Math.sin(state.worldTime * 0.9) * 0.05);
    ai.distance += aiSpeed * dt * 0.5;
    ai.score += aiSpeed * dt * 2.1;
    ai.runPhase += dt * (aiSpeed * 0.42);

    // Position Z relative visible à l'écran (proche du joueur pour une vraie course!)
    const targetZOff = Math.max(-0.5, Math.min(18, (ai.distance - state.distance) * 0.35 + 3.2));
    ai.zOffset += (targetZOff - ai.zOffset) * Math.min(1, dt * 4);

    // Physique saut / glissade IA
    if (ai.y > 0 || ai.vy > 0) {
      ai.vy -= 36 * dt;
      ai.y += ai.vy * dt;
      if (ai.y <= 0) {
        ai.y = 0;
        ai.vy = 0;
      }
    }
    if (ai.slideTimer > 0) ai.slideTimer = Math.max(0, ai.slideTimer - dt);
    ai.lane += (ai.targetLane - ai.lane) * Math.min(1, dt * 13);

    // Analyse de danger
    ai.decisionTimer -= dt;
    const aiZ = 2 + ai.zOffset;
    if (ai.decisionTimer <= 0) {
      ai.decisionTimer = 0.06;

      const laneDanger = (lane) => {
        let danger = 0;
        for (const o of state.obstacles) {
          if (o.lane !== lane) continue;
          const front = o.z - aiZ;
          const back = o.z + o.len - aiZ;
          if (back < -0.5 || front > 22) continue;
          if (o.type === "train") {
            danger += Math.max(10, 120 - front * 4);
          } else if (o.type === "barrier_low") {
            danger += Math.max(4, 35 - front);
          } else if (o.type === "barrier_high") {
            danger += Math.max(4, 35 - front);
          }
        }
        return danger;
      };

      const curDanger = laneDanger(ai.targetLane);
      // Obstacle imminent dans la voie actuelle
      const imminent = state.obstacles.find((o) => {
        if (o.lane !== ai.targetLane) return false;
        const dist = o.z - aiZ;
        return dist > -1 && dist < 9.5;
      });

      if (imminent) {
        if (Math.random() < cfg.aiEvasion) {
          if (imminent.type === "barrier_low" && ai.y <= 0.05) {
            ai.vy = 13.6;
          } else if (imminent.type === "barrier_high" && ai.slideTimer <= 0.05) {
            ai.slideTimer = 0.65;
          } else {
            // Changer vers la voie la plus sûre
            const candidates = [-1, 0, 1].filter((l) => l !== ai.targetLane);
            candidates.sort((a, b) => laneDanger(a) - laneDanger(b));
            if (laneDanger(candidates[0]) < curDanger) {
              ai.targetLane = candidates[0];
            } else if (imminent.type === "barrier_low" && ai.y <= 0.05) {
              ai.vy = 13.6;
            } else if (imminent.type === "barrier_high") {
              ai.slideTimer = 0.65;
            }
          }
        }
      } else {
        // Sinon, chercher une voie avec pièces proches si elle est sûre
        const coin = state.pickups.find(
          (p) => p.kind === "coin" && !p.aiCollected && p.z - aiZ > 3 && p.z - aiZ < 13
        );
        if (coin && laneDanger(coin.lane) < 8) {
          ai.targetLane = coin.lane;
        }
      }
    }

    // Ramassage pièces IA
    for (const p of state.pickups) {
      if (p.aiCollected || p.kind !== "coin") continue;
      if (Math.abs(p.z - aiZ) < 1.3 && Math.abs(p.lane - ai.lane) < 0.55) {
        p.aiCollected = true;
        ai.score += 12;
      }
    }

    // Collision IA
    for (const o of state.obstacles) {
      if (Math.abs(o.lane - ai.lane) > 0.44) continue;
      if (aiZ + 0.5 > o.z && aiZ - 0.5 < o.z + o.len) {
        if (o.type === "barrier_low" && ai.y > 0.68) continue;
        if (o.type === "barrier_high" && ai.slideTimer > 0.05) continue;
        // L'IA s'est écrasée !
        ai.alive = false;
        ai.crashedOnce = true;
        spawnParticles(ai.lane, 0.8, aiZ, "#E04F33", 14);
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
    if (intScore > state.bestScore) {
      state.bestScore = intScore;
      localStorage.setItem(STORAGE_BEST, String(intScore));
    }
    if (outcome === "win") {
      state.aiWins += 1;
      localStorage.setItem(STORAGE_WINS, String(state.aiWins));
      playSfx("win");
    } else {
      playSfx("crash");
    }

    updateHud();
    showOverlay(outcome);
  }

  function step(dt) {
    const cfg = DIFFICULTIES[state.difficulty];
    state.worldTime += dt;
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);

    const p = state.player;
    const boost = p.turboTimer > 0 ? 1.48 : 1.0;
    const effectiveSpeed = Math.min(cfg.maxSpeed, cfg.baseSpeed + state.worldTime * cfg.accel) * boost;
    state.speed = effectiveSpeed;
    const dz = effectiveSpeed * dt;

    state.scrollDist += dz;
    state.distance += dz * 0.5;
    state.score += dz * (p.turboTimer > 0 ? 3.2 : 1.7);

    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    if (p.turboTimer > 0) p.turboTimer = Math.max(0, p.turboTimer - dt);
    if (p.slideTimer > 0) p.slideTimer = Math.max(0, p.slideTimer - dt);

    // Interpolation horizontale fluide & physique saut
    p.lane += (p.targetLane - p.lane) * Math.min(1, dt * 15);
    if (p.y > 0 || p.vy > 0) {
      p.vy -= 38 * dt;
      p.y += p.vy * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
      }
    }
    p.runPhase += dt * (effectiveSpeed * 0.44);

    // Avancer obstacles & générer de nouvelles vagues
    for (const o of state.obstacles) {
      o.z -= dz + o.moveSpeed * dt;
    }
    state.obstacles = state.obstacles.filter((o) => o.z + o.len > -10);

    for (const pk of state.pickups) {
      pk.z -= dz;
      // Aimant attire les pièces proches
      if (pk.kind === "coin" && !pk.collected && p.magnetTimer > 0 && pk.z > -1 && pk.z < 18) {
        pk.lane += (p.lane - pk.lane) * Math.min(1, dt * 10);
        pk.y += (Math.max(0.5, p.y + 0.5) - pk.y) * Math.min(1, dt * 10);
      }
    }
    state.pickups = state.pickups.filter((pk) => pk.z > -8 && (!pk.collected || pk.z > 0));

    state.nextSpawnZ -= dz;
    while (state.nextSpawnZ < 115) {
      spawnWaveAt(state.nextSpawnZ);
      const shrink = Math.min(2.6, state.worldTime * 0.045);
      state.nextSpawnZ += randRange(
        Math.max(10.5, cfg.waveGapMin - shrink),
        Math.max(14.5, cfg.waveGapMax - shrink)
      );
    }

    // Ramassage pièces & power-ups joueur
    const pZ = 2;
    for (const pk of state.pickups) {
      if (pk.collected) continue;
      if (Math.abs(pk.z - pZ) < 1.35 && Math.abs(pk.lane - p.lane) < 0.62) {
        if (Math.abs(pk.y - (p.y + 0.55)) < 1.15 || pk.kind !== "coin") {
          pk.collected = true;
          if (pk.kind === "coin") {
            state.coins += 1;
            state.score += p.turboTimer > 0 ? 30 : 15;
            playSfx("coin");
            spawnParticles(pk.lane, pk.y, pZ, "#F4A226", 4);
          } else if (pk.kind === "shield") {
            p.shield = true;
            playSfx("power");
            showToast("🛡️ " + t("shieldOn"));
            spawnParticles(pk.lane, pk.y, pZ, "#2A9D8F", 8);
          } else if (pk.kind === "magnet") {
            p.magnetTimer = 7.0;
            playSfx("power");
            showToast("🧲 " + t("magnetOn"));
            spawnParticles(pk.lane, pk.y, pZ, "#E04F33", 8);
          } else if (pk.kind === "turbo") {
            p.turboTimer = 3.5;
            playSfx("power");
            showToast("⚡ " + t("turboOn"));
            spawnParticles(pk.lane, pk.y, pZ, "#F4A226", 10);
          }
        }
      }
    }

    // Collisions joueur
    for (const o of state.obstacles) {
      if (Math.abs(o.lane - p.lane) > 0.44) continue;
      if (pZ + 0.55 > o.z && pZ - 0.55 < o.z + o.len) {
        if (o.type === "barrier_low" && p.y > 0.65) continue;
        if (o.type === "barrier_high" && p.slideTimer > 0.05) continue;

        if (p.turboTimer > 0) {
          // Turbo détruit l'obstacle !
          o.z = -99;
          state.score += 40;
          state.shakeTimer = 0.14;
          spawnParticles(o.lane, 1.0, pZ, "#F4A226", 12);
          playSfx("power");
          continue;
        }
        if (p.shield) {
          p.shield = false;
          o.z = -99;
          state.shakeTimer = 0.22;
          state.flashTimer = 0.22;
          spawnParticles(o.lane, 1.0, pZ, "#2A9D8F", 14);
          playSfx("slide");
          continue;
        }

        // Crash fatal
        p.alive = false;
        state.shakeTimer = 0.35;
        state.flashTimer = 0.3;
        spawnParticles(p.lane, 1.0, pZ, "#E04F33", 18);
        if (state.mode === "vs_ai") {
          finishGame(state.ai.alive ? "lose" : "win");
        } else {
          finishGame("crash");
        }
        return;
      }
    }

    // Mise à jour IA & condition de ligne d'arrivée
    updateAI(dt);
    if (state.mode === "vs_ai" && state.distance >= cfg.targetDist) {
      if (!state.ai.alive || state.score >= state.ai.score) {
        finishGame("win");
      } else {
        finishGame("lose");
      }
      return;
    }

    // Particules
    for (const pt of state.particles) {
      pt.life -= dt;
      pt.lane += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 14 * dt;
      pt.z += pt.vz * dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
  }

  // ==================== RENDU 3D PERSPECTIVE ====================
  function drawBackground() {
    const horizonY = cssH * 0.255;

    // Ciel coucher de soleil marocain chaud
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 10);
    sky.addColorStop(0, "#0F4C5C");
    sky.addColorStop(0.55, "#E04F33");
    sky.addColorStop(1, "#F4A226");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, horizonY + 12);

    // Soleil couchant
    ctx.fillStyle = "#FFF4E0";
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(cssW * 0.5, horizonY - 22, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Silhouettes de médina (coupoles & minarets)
    ctx.fillStyle = "#173742";
    const drift = (state.scrollDist * 0.12) % 90;
    for (let x = -90; x < cssW + 90; x += 90) {
      const bx = x - drift;
      // Bâtiment
      ctx.fillRect(bx, horizonY - 34, 52, 36);
      // Coupole
      ctx.beginPath();
      ctx.arc(bx + 26, horizonY - 34, 18, Math.PI, 0);
      ctx.fill();
      // Minaret fin
      ctx.fillRect(bx + 60, horizonY - 56, 16, 58);
      ctx.beginPath();
      ctx.moveTo(bx + 57, horizonY - 56);
      ctx.lineTo(bx + 68, horizonY - 72);
      ctx.lineTo(bx + 79, horizonY - 56);
      ctx.fill();
    }

    // Sol sable chaud de part et d'autre des rails
    const ground = ctx.createLinearGradient(0, horizonY, 0, cssH);
    ground.addColorStop(0, "#C99A63");
    ground.addColorStop(1, "#E8C794");
    ctx.fillStyle = ground;
    ctx.fillRect(0, horizonY, cssW, cssH - horizonY);

    // Tapis des 3 voies
    const farL = project(-1.58, 0, 110);
    const farR = project(1.58, 0, 110);
    const nearL = project(-1.58, 0, -1.5);
    const nearR = project(1.58, 0, -1.5);
    ctx.fillStyle = "#243D45";
    ctx.beginPath();
    ctx.moveTo(farL.x, farL.y);
    ctx.lineTo(farR.x, farR.y);
    ctx.lineTo(nearR.x, nearR.y);
    ctx.lineTo(nearL.x, nearL.y);
    ctx.closePath();
    ctx.fill();

    // Traverses en bois qui défilent
    const sleeperOffset = state.scrollDist % 2.4;
    ctx.strokeStyle = "#3E5B63";
    for (let z = 0; z < 96; z += 2.4) {
      const sz = z - sleeperOffset;
      if (sz < 0.2) continue;
      const pL = project(-1.5, 0, sz);
      const pR = project(1.5, 0, sz);
      ctx.lineWidth = Math.max(1.2, pL.s * 0.14);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
    }

    // Rails métalliques + séparateurs de voies
    [-1.45, -0.55, 0.55, 1.45].forEach((lx) => {
      const a = project(lx, 0, 108);
      const b = project(lx, 0, -1);
      ctx.strokeStyle = Math.abs(lx) > 1 ? "#F4A226" : "#FFF4E0";
      ctx.globalAlpha = Math.abs(lx) > 1 ? 0.95 : 0.45;
      ctx.lineWidth = Math.abs(lx) > 1 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Lignes de vitesse sur les côtés quand speed > 36
    if (state.speed > 35 || state.player.turboTimer > 0) {
      ctx.strokeStyle = state.player.turboTimer > 0 ? "#F4A226" : "#FFF4E0";
      ctx.globalAlpha = state.player.turboTimer > 0 ? 0.55 : 0.25;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const z = ((state.scrollDist * 1.4 + i * 17) % 85) + 4;
        const p1 = project(side * 1.95, 0.9 + (i % 3) * 0.7, z);
        const p2 = project(side * 1.95, 0.9 + (i % 3) * 0.7, z + 6);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawObstacle(o) {
    if (o.z > 105 || o.z + o.len < -2) return;
    if (o.type === "train") {
      const fBL = project(o.lane - 0.44, 0, Math.max(0.2, o.z));
      const fBR = project(o.lane + 0.44, 0, Math.max(0.2, o.z));
      const fTL = project(o.lane - 0.44, o.height, Math.max(0.2, o.z));
      const fTR = project(o.lane + 0.44, o.height, Math.max(0.2, o.z));
      const bTL = project(o.lane - 0.44, o.height, o.z + o.len);
      const bTR = project(o.lane + 0.44, o.height, o.z + o.len);

      // Toit du tram
      ctx.fillStyle = "#FFF4E0";
      ctx.beginPath();
      ctx.moveTo(fTL.x, fTL.y);
      ctx.lineTo(fTR.x, fTR.y);
      ctx.lineTo(bTR.x, bTR.y);
      ctx.lineTo(bTL.x, bTL.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Face avant du tram
      ctx.fillStyle = o.color;
      ctx.fillRect(fTL.x, fTL.y, fTR.x - fTL.x, fBL.y - fTL.y);
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = 2;
      ctx.strokeRect(fTL.x, fTL.y, fTR.x - fTL.x, fBL.y - fTL.y);

      const w = fTR.x - fTL.x;
      const h = fBL.y - fTL.y;
      if (w > 10) {
        // Pare-brise
        ctx.fillStyle = "#173742";
        ctx.fillRect(fTL.x + w * 0.14, fTL.y + h * 0.18, w * 0.72, h * 0.32);
        // Phares brillants (plus forts si train en mouvement!)
        ctx.fillStyle = o.moveSpeed > 0 ? "#FFD166" : "#FFF4E0";
        ctx.beginPath();
        ctx.arc(fTL.x + w * 0.24, fTL.y + h * 0.76, Math.max(2, w * 0.1), 0, Math.PI * 2);
        ctx.arc(fTL.x + w * 0.76, fTL.y + h * 0.76, Math.max(2, w * 0.1), 0, Math.PI * 2);
        ctx.fill();
        if (o.moveSpeed > 0 && w > 22) {
          ctx.fillStyle = "#F4A226";
          ctx.fillRect(fTL.x + w * 0.2, fTL.y + h * 0.05, w * 0.6, Math.max(3, h * 0.08));
        }
      }
    } else if (o.type === "barrier_low") {
      const bl = project(o.lane - 0.44, 0, Math.max(0.2, o.z));
      const tr = project(o.lane + 0.44, o.height, Math.max(0.2, o.z));
      const w = tr.x - bl.x;
      const h = bl.y - tr.y;
      ctx.fillStyle = "#F4A226";
      ctx.fillRect(bl.x, tr.y, w, h * 0.62);
      ctx.fillStyle = "#0F4C5C";
      ctx.fillRect(bl.x, tr.y + h * 0.62, w * 0.18, h * 0.38);
      ctx.fillRect(tr.x - w * 0.18, tr.y + h * 0.62, w * 0.18, h * 0.38);
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = 2;
      ctx.strokeRect(bl.x, tr.y, w, h * 0.62);
      // Flèche saut
      if (w > 18) {
        ctx.strokeStyle = "#B9351C";
        ctx.lineWidth = 2.5;
        const cx = bl.x + w * 0.5;
        const cy = tr.y + h * 0.31;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 3);
        ctx.lineTo(cx, cy - 4);
        ctx.lineTo(cx + 5, cy + 3);
        ctx.stroke();
      }
    } else if (o.type === "barrier_high") {
      // Arche haute (vide en bas pour glisser)
      const bl = project(o.lane - 0.46, 0, Math.max(0.2, o.z));
      const tr = project(o.lane + 0.46, o.height, Math.max(0.2, o.z));
      const w = tr.x - bl.x;
      const h = bl.y - tr.y;
      // Poteaux latéraux
      ctx.fillStyle = "#0F4C5C";
      ctx.fillRect(bl.x, tr.y, Math.max(3, w * 0.12), h);
      ctx.fillRect(tr.x - Math.max(3, w * 0.12), tr.y, Math.max(3, w * 0.12), h);
      // Panneau haut terracotta
      ctx.fillStyle = "#E04F33";
      ctx.fillRect(bl.x, tr.y, w, h * 0.52);
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = 2;
      ctx.strokeRect(bl.x, tr.y, w, h * 0.52);
      // Flèche bas
      if (w > 18) {
        ctx.strokeStyle = "#FFF4E0";
        ctx.lineWidth = 2.5;
        const cx = bl.x + w * 0.5;
        const cy = tr.y + h * 0.26;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy - 3);
        ctx.lineTo(cx, cy + 4);
        ctx.lineTo(cx + 5, cy - 3);
        ctx.stroke();
      }
    }
  }

  function drawPickup(pk) {
    if (pk.collected || pk.z > 100 || pk.z < -1) return;
    const bob = Math.sin(state.worldTime * 6 + pk.z) * 0.1;
    const pos = project(pk.lane, pk.y + bob, pk.z);
    const r = Math.max(3, pos.s * 0.26);
    ctx.save();
    if (pk.kind === "coin") {
      ctx.fillStyle = "#F4A226";
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = Math.max(1.2, r * 0.18);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (r > 6) {
        ctx.fillStyle = "#FFF4E0";
        ctx.beginPath();
        ctx.arc(pos.x - r * 0.25, pos.y - r * 0.22, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const col = pk.kind === "shield" ? "#1B7268" : pk.kind === "magnet" ? "#B9351C" : "#F4A226";
      ctx.fillStyle = col;
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (r > 5) {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold ${Math.round(r * 1.3)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const sym = pk.kind === "shield" ? "S" : pk.kind === "magnet" ? "M" : "T";
        ctx.fillText(sym, pos.x, pos.y + 1);
      }
    }
    ctx.restore();
  }

  function drawRunner(entity, z, isAi) {
    const shadowPos = project(entity.lane, 0, z);
    const bodyPos = project(entity.lane, entity.y, z);
    const scale = bodyPos.s;
    const isSliding = entity.slideTimer > 0;
    const swing = Math.sin(entity.runPhase * 2) * scale * 0.25;

    // Ombre au sol
    ctx.fillStyle = "rgba(15, 76, 92, 0.35)";
    ctx.beginPath();
    ctx.ellipse(shadowPos.x, shadowPos.y, scale * 0.42, scale * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bouclier actif joueur
    if (!isAi && entity.shield) {
      ctx.strokeStyle = "#2A9D8F";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bodyPos.x, bodyPos.y - scale * 0.85, scale * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    }

    const bodyH = isSliding ? scale * 0.65 : scale * 1.1;
    const bodyW = scale * 0.62;
    const torsoY = bodyPos.y - bodyH - (isSliding ? 0 : scale * 0.36);

    // Jambes animées
    if (!isSliding) {
      ctx.strokeStyle = "#0F4C5C";
      ctx.lineWidth = Math.max(4, scale * 0.18);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bodyPos.x - bodyW * 0.22, torsoY + bodyH * 0.85);
      ctx.lineTo(bodyPos.x - bodyW * 0.25, bodyPos.y + swing * 0.35);
      ctx.moveTo(bodyPos.x + bodyW * 0.22, torsoY + bodyH * 0.85);
      ctx.lineTo(bodyPos.x + bodyW * 0.25, bodyPos.y - swing * 0.35);
      ctx.stroke();
    }

    // Corps (djellaba/veste)
    ctx.fillStyle = isAi ? "#B9351C" : entity.turboTimer > 0 ? "#F4A226" : "#1B7268";
    ctx.strokeStyle = "#0F4C5C";
    ctx.lineWidth = 2.5;
    roundRect(ctx, bodyPos.x - bodyW * 0.5, torsoY, bodyW, bodyH * 0.85, scale * 0.16);
    ctx.fill();
    ctx.stroke();

    // Tête
    const headR = scale * 0.3;
    const headY = torsoY - headR * 0.65;
    ctx.fillStyle = isAi ? "#0F4C5C" : "#F4C29F";
    ctx.beginPath();
    ctx.arc(bodyPos.x, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chapeau / Badge IA
    if (isAi) {
      ctx.fillStyle = "#F4A226";
      ctx.beginPath();
      ctx.arc(bodyPos.x - headR * 0.35, headY, headR * 0.2, 0, Math.PI * 2);
      ctx.arc(bodyPos.x + headR * 0.35, headY, headR * 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Badge flottant IA
      ctx.fillStyle = "#B9351C";
      roundRect(ctx, bodyPos.x - 20, headY - headR - 22, 40, 17, 6);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t("aiLabel"), bodyPos.x, headY - headR - 13);
    } else {
      // Fez marocain joueur
      ctx.fillStyle = "#B9351C";
      ctx.beginPath();
      ctx.moveTo(bodyPos.x - headR * 0.65, headY - headR * 0.45);
      ctx.lineTo(bodyPos.x - headR * 0.45, headY - headR * 1.35);
      ctx.lineTo(bodyPos.x + headR * 0.45, headY - headR * 1.35);
      ctx.lineTo(bodyPos.x + headR * 0.65, headY - headR * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawBackground();

    // Trier obstacles et collectibles du plus loin au plus proche
    const sortedObs = [...state.obstacles].sort((a, b) => b.z - a.z);
    const sortedPickups = [...state.pickups].sort((a, b) => b.z - a.z);

    // Afficher l'IA derrière les obstacles plus proches
    const aiZ = 2 + state.ai.zOffset;
    let aiDrawn = !(state.mode === "vs_ai" && state.ai.alive);

    for (const o of sortedObs) {
      if (!aiDrawn && o.z < aiZ) {
        drawRunner(state.ai, aiZ, true);
        aiDrawn = true;
      }
      drawObstacle(o);
    }
    if (!aiDrawn) {
      drawRunner(state.ai, aiZ, true);
    }

    for (const pk of sortedPickups) {
      drawPickup(pk);
    }

    // Joueur toujours devant (z = 2)
    drawRunner(state.player, 2, false);

    // Particules
    for (const pt of state.particles) {
      const pos = project(pt.lane, pt.y, pt.z);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, Math.max(2, pos.s * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Flash impact
    if (state.flashTimer > 0) {
      ctx.fillStyle = `rgba(224, 79, 51, ${state.flashTimer * 0.8})`;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Toast en jeu (power-up ou IA crash)
    if (state.toastTimer > 0 && state.toast) {
      ctx.globalAlpha = Math.min(1, state.toastTimer * 1.6);
      ctx.fillStyle = "#0F4C5C";
      roundRect(ctx, cssW * 0.5 - 110, cssH * 0.14, 220, 34, 17);
      ctx.fill();
      ctx.fillStyle = "#FFF4E0";
      ctx.font = "800 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.toast, cssW * 0.5, cssH * 0.14 + 17);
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

  function updateHud() {
    const scoreEl = document.getElementById("runner-score-val");
    const distEl = document.getElementById("runner-dist-val");
    const coinsEl = document.getElementById("runner-coins-val");
    const bestEl = document.getElementById("runner-best-val");
    const aiBarWrap = document.getElementById("runner-ai-bar-wrap");
    const playerBar = document.getElementById("runner-progress-player");
    const aiBar = document.getElementById("runner-progress-ai");
    const aiDistLbl = document.getElementById("runner-ai-dist-lbl");
    const powersEl = document.getElementById("runner-active-powers");

    const cfg = DIFFICULTIES[state.difficulty];
    if (scoreEl) scoreEl.textContent = Math.floor(state.score);
    if (distEl) distEl.textContent = Math.floor(state.distance) + "m";
    if (coinsEl) coinsEl.textContent = state.coins;
    if (bestEl) bestEl.textContent = state.bestScore;

    if (aiBarWrap) {
      if (state.mode === "vs_ai") {
        aiBarWrap.classList.remove("hidden");
        const pPct = Math.min(100, Math.round((state.distance / cfg.targetDist) * 100));
        const aPct = Math.min(100, Math.round((state.ai.distance / cfg.targetDist) * 100));
        if (playerBar) playerBar.style.width = pPct + "%";
        if (aiBar) aiBar.style.width = aPct + "%";
        if (aiDistLbl) {
          aiDistLbl.textContent = state.ai.alive
            ? `${t("aiLabel")}: ${Math.floor(state.ai.distance)}m / ${cfg.targetDist}m`
            : `${t("aiLabel")}: 💥 ${Math.floor(state.ai.distance)}m`;
        }
      } else {
        aiBarWrap.classList.add("hidden");
      }
    }

    if (powersEl) {
      const tags = [];
      if (state.player.shield) tags.push(`<span class="runner-power-pill">🛡️ ${t("shieldOn")}</span>`);
      if (state.player.magnetTimer > 0) tags.push(`<span class="runner-power-pill">🧲 ${Math.ceil(state.player.magnetTimer)}s</span>`);
      if (state.player.turboTimer > 0) tags.push(`<span class="runner-power-pill">⚡ ${Math.ceil(state.player.turboTimer)}s</span>`);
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
      descEl.textContent = `${t("score")}: ${intScore} • ${t("dist")}: ${Math.floor(state.distance)}m • ${t("aiLabel")}: ${Math.floor(state.ai.score)} pts`;
    } else if (outcome === "lose") {
      titleEl.textContent = "🤖 " + t("loseTitle");
      descEl.textContent = `${t("score")}: ${intScore} • ${t("aiLabel")}: ${Math.floor(state.ai.score)} pts (${Math.floor(state.ai.distance)}m)`;
    } else {
      titleEl.textContent = "💥 " + t("crashTitle");
      descEl.textContent = `${t("score")}: ${intScore} • ${t("dist")}: ${Math.floor(state.distance)}m • ${t("best")}: ${state.bestScore}`;
    }
    btnEl.textContent = "🔄 " + t("restart");
  }

  function syncLabels() {
    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    setText("runner-title-text", t("title"));
    setText("runner-subtitle-text", t("subtitle"));
    setText("runner-mode-solo", t("solo"));
    setText("runner-mode-ai", t("vsAi"));
    setText("runner-lbl-score", t("score"));
    setText("runner-lbl-dist", t("dist"));
    setText("runner-lbl-coins", t("coins"));
    setText("runner-lbl-best", t("best"));
    setText("runner-hint-text", t("hint"));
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

    // Boutons de mode & difficulté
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

    // Contrôles tactiles boutons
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

    // Swipe sur le canvas
    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length) return;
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
        if (Math.hypot(dx, dy) < 24) return;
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

    // Clavier desktop
    window.addEventListener("keydown", (e) => {
      const screen = document.getElementById("screen-runner");
      if (!screen || !screen.classList.contains("active")) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        if (state.phase !== "playing") startGame();
        else doJump();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") doSlide();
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

  function open() {
    initOnce();
    resizeCanvas();
    syncLabels();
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

  window.MedinaRush = { open, stop, startGame };
})();
