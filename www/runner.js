// ==================== SUBWAY RUSH 3D : MOTEUR WEBGL THREE.JS FULLSCREEN ====================
(function () {
  "use strict";

  const BOARD_COST = 100;
  const LANE_X = [-2.55, 0, 2.55];
  const TRAIN_HEIGHT = 2.65;
  const SEG_LEN = 26;
  const NUM_SEGS = 6;

  // 6 personnages jouables avec apparence 3D articulée unique & bonus réel
  const CHARACTERS = [
    {
      id: "jake", name: "Jake", cost: 0,
      perkFr: "Équilibré", perkAr: "متوازن", perkEn: "Balanced",
      skin: 0xf4c29f, jacket: 0x2563eb, pants: 0x1e3a8a, hat: 0xdc2626,
      hatType: "cap", shoes: 0xfacc15, accent: 0xffffff, board: 0xef4444, cssJacket: "#2563EB", cssHat: "#DC2626", cssSkin: "#F4C29F"
    },
    {
      id: "tricky", name: "Tricky", cost: 0,
      perkFr: "Aimant +30%", perkAr: "مغناطيس +30%", perkEn: "Magnet +30%",
      skin: 0xf6c59f, jacket: 0xf8fafc, pants: 0x6087b8, hat: 0xd92638,
      hatType: "beanie", shoes: 0xf43f5e, accent: 0xfde047, board: 0xdc2626, cssJacket: "#F8FAFC", cssHat: "#D92638", cssSkin: "#F6C59F"
    },
    {
      id: "fresh", name: "Fresh", cost: 250,
      perkFr: "+1 Board/course", perkAr: "+1 لوح مجاني", perkEn: "+1 Free Board",
      skin: 0x9d6b48, jacket: 0xea580c, pants: 0x334155, hat: 0x111827,
      hatType: "hitop", shoes: 0x22d3ee, accent: 0x38bdf8, board: 0xf97316, cssJacket: "#EA580C", cssHat: "#111827", cssSkin: "#9D6B48"
    },
    {
      id: "ninja", name: "Ninja", cost: 500,
      perkFr: "Esquive x1.4", perkAr: "حركة x1.4", perkEn: "Fast Switch",
      skin: 0xe8be9e, jacket: 0x0f172a, pants: 0x1e293b, hat: 0x0f172a,
      hatType: "ninja", shoes: 0xb91c1c, accent: 0xef4444, board: 0xb91c1c, cssJacket: "#0F172A", cssHat: "#EF4444", cssSkin: "#E8BE9E"
    },
    {
      id: "cyber", name: "Cyber", cost: 900,
      perkFr: "Score +25%", perkAr: "نقاط +25%", perkEn: "Score +25%",
      skin: 0xefc8aa, jacket: 0xf43f5e, pants: 0x0f172a, hat: 0x06b6d4,
      hatType: "visor", shoes: 0x06b6d4, accent: 0x22d3ee, board: 0x06b6d4, cssJacket: "#F43F5E", cssHat: "#06B6D4", cssSkin: "#EFC8AA"
    },
    {
      id: "king", name: "Sultan", cost: 1500,
      perkFr: "Bouclier + ×2", perkAr: "درع + ×2", perkEn: "Shield + 2×",
      skin: 0xdcac88, jacket: 0x991b1b, pants: 0x1e293b, hat: 0xf59e0b,
      hatType: "crown", shoes: 0xf59e0b, accent: 0xfde047, board: 0xf59e0b, cssJacket: "#991B1B", cssHat: "#F59E0B", cssSkin: "#DCAC88"
    }
  ];

  const DIFFICULTIES = {
    hard: {
      key: "hard", labelFr: "Difficile", labelAr: "صعب", labelEn: "Hard",
      baseSpeed: 24, maxSpeed: 48, accel: 0.55, waveGapMin: 22, waveGapMax: 29,
      movingTrains: false, aiEvasion: 0.92, aiPace: 0.99, targetDist: 1200, doubleChance: 0.45
    },
    extreme: {
      key: "extreme", labelFr: "Très Difficile", labelAr: "صعب جداً", labelEn: "Extreme",
      baseSpeed: 30, maxSpeed: 58, accel: 0.78, waveGapMin: 18, waveGapMax: 24,
      movingTrains: true, aiEvasion: 0.96, aiPace: 1.03, targetDist: 1800, doubleChance: 0.65
    },
    nightmare: {
      key: "nightmare", labelFr: "Cauchemar", labelAr: "كابوس", labelEn: "Nightmare",
      baseSpeed: 36, maxSpeed: 68, accel: 1.0, waveGapMin: 15, waveGapMax: 21,
      movingTrains: true, aiEvasion: 0.99, aiPace: 1.06, targetDist: 2500, doubleChance: 0.8
    }
  };

  const UI_TEXT = {
    fr: {
      start: "JOUER", resume: "REPRENDRE", restart: "REJOUER", menu: "← Menu",
      solo: "Solo Extrême", vsAi: "Duel VS IA",
      readyTitle: "Subway Rush 3D", readySub: "Surfe sur les toits, évite les métros et bats l'IA !",
      pausedTitle: "En pause", pausedSub: "Touchez Reprendre pour continuer la course.",
      winTitle: "Victoire contre l'IA !", loseTitle: "L'IA t'a battu !", crashTitle: "Arrêté par l'inspecteur !",
      equipped: "Équipé", select: "Choisir", buyBoard: "+1 Board",
      boardOn: "Hoverboard !", jetpackOn: "Jetpack !", sneakersOn: "Super Baskets !",
      magnetOn: "Aimant !", multOn: "Score ×2 !", savedBoard: "Hoverboard détruit — Sauvé !",
      savedShield: "Bouclier sauvé !", aiCrashed: "L'IA s'est écrasée !", notEnough: "Pas assez de pièces !",
      aiLabel: "IA"
    },
    ar: {
      start: "ابدأ", resume: "متابعة", restart: "أعد اللعب", menu: "القائمة",
      solo: "فردي صعب", vsAi: "ضد IA",
      readyTitle: "سابوي رش \u20663D\u2069", readySub: "اركض فوق القطارات، تفادى المترو واهزم \u2066IA\u2069!",
      pausedTitle: "متوقف مؤقتاً", pausedSub: "اضغط متابعة لمواصلة السباق.",
      winTitle: "فزت على الذكاء الاصطناعي!", loseTitle: "الذكاء الاصطناعي فاز!", crashTitle: "أمسك بك المفتش!",
      equipped: "مُختار", select: "اختيار", buyBoard: "+1 لوح",
      boardOn: "لوح طائر!", jetpackOn: "جيت باك!", sneakersOn: "حذاء خارق!",
      magnetOn: "مغناطيس!", multOn: "مضاعف ×2!", savedBoard: "اللوح أنقذك!",
      savedShield: "الدرع أنقذك!", aiCrashed: "الذكاء الاصطناعي اصطدم!", notEnough: "عملات غير كافية!",
      aiLabel: "IA"
    },
    en: {
      start: "PLAY", resume: "RESUME", restart: "PLAY AGAIN", menu: "← Menu",
      solo: "Extreme Solo", vsAi: "Duel VS AI",
      readyTitle: "Subway Rush 3D", readySub: "Surf train roofs, dodge metros & beat the AI!",
      pausedTitle: "Paused", pausedSub: "Tap Resume to keep running.",
      winTitle: "You beat the AI!", loseTitle: "AI beat you!", crashTitle: "Caught by the Inspector!",
      equipped: "Equipped", select: "Select", buyBoard: "+1 Board",
      boardOn: "Hoverboard!", jetpackOn: "Jetpack!", sneakersOn: "Super Sneakers!",
      magnetOn: "Magnet!", multOn: "2× Multiplier!", savedBoard: "Hoverboard saved you!",
      savedShield: "Shield saved you!", aiCrashed: "AI crashed!", notEnough: "Not enough coins!",
      aiLabel: "AI"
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
  function getChar(id) { return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0]; }

  function getMeta() {
    if (window.KalimaCloud && window.KalimaCloud.getProgress) return window.KalimaCloud.getProgress();
    return {
      coins: parseInt(localStorage.getItem("kalimaplay_coins_fb") || "0", 10) || 0,
      unlockedChars: ["jake", "tricky"],
      selectedChar: "tricky",
      hoverboards: 3,
      runnerBest: parseInt(localStorage.getItem("kalimaplay_runner_best") || "0", 10) || 0,
      runnerAiWins: parseInt(localStorage.getItem("kalimaplay_runner_ai_wins") || "0", 10) || 0
    };
  }
  function mutateMeta(fn) {
    if (window.KalimaCloud && window.KalimaCloud.updateProgress) return window.KalimaCloud.updateProgress(fn);
    const m = getMeta();
    fn(m);
    localStorage.setItem("kalimaplay_coins_fb", String(m.coins));
    return m;
  }

  // Audio SFX léger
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
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      if (type === "coin") {
        o.type = "triangle"; o.frequency.setValueAtTime(920, now); o.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
        g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o.start(now); o.stop(now + 0.11);
      } else if (type === "jump") {
        o.type = "sine"; o.frequency.setValueAtTime(280, now); o.frequency.exponentialRampToValueAtTime(620, now + 0.12);
        g.gain.setValueAtTime(0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.start(now); o.stop(now + 0.15);
      } else if (type === "slide") {
        o.type = "sawtooth"; o.frequency.setValueAtTime(210, now); o.frequency.exponentialRampToValueAtTime(90, now + 0.11);
        g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        o.start(now); o.stop(now + 0.14);
      } else if (type === "power") {
        o.type = "triangle"; o.frequency.setValueAtTime(480, now); o.frequency.exponentialRampToValueAtTime(1120, now + 0.22);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        o.start(now); o.stop(now + 0.26);
      } else if (type === "crash") {
        o.type = "square"; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.34);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        o.start(now); o.stop(now + 0.4);
      } else if (type === "win") {
        [523, 659, 784, 1046].forEach((f, i) => {
          const ox = audioCtx.createOscillator();
          const gx = audioCtx.createGain();
          ox.type = "triangle"; ox.frequency.setValueAtTime(f, now + i * 0.08);
          gx.gain.setValueAtTime(0.07, now + i * 0.08); gx.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
          ox.connect(gx); gx.connect(audioCtx.destination);
          ox.start(now + i * 0.08); ox.stop(now + i * 0.08 + 0.2);
        });
      }
    } catch (_) {}
  }

  // ==================== TEXTURES PROCÉDURALES HAUTE QUALITÉ ====================
  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    drawFn(c.getContext("2d"), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  function buildTextures() {
    const trackBed = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#b8b4aa";
      g.fillRect(0, 0, w, h);
      // Graviers ballast
      for (let i = 0; i < 1600; i++) {
        const v = 135 + Math.floor(Math.random() * 65);
        g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        g.fillRect(Math.random() * w, Math.random() * h, 4, 4);
      }
      // Traverses bois sur 3 voies
      const centers = [w * 0.17, w * 0.5, w * 0.83];
      for (let y = 0; y < h; y += 64) {
        centers.forEach((cx) => {
          g.fillStyle = "#5b514a";
          g.fillRect(cx - 56, y + 10, 112, 18);
          g.fillStyle = "#463d37";
          g.fillRect(cx - 56, y + 26, 112, 4);
        });
      }
    }, 1, 2);

    const corrugatedRed = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#a33c33";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 22) {
        g.fillStyle = "#bd4b40";
        g.fillRect(0, y, w, 10);
        g.fillStyle = "#7a2720";
        g.fillRect(0, y + 16, w, 4);
      }
    }, 1, 2);

    const metroFront = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#f1f5f9";
      g.fillRect(0, 0, w, h);
      // Bande haute noire arrondie
      g.fillStyle = "#1e293b";
      g.fillRect(20, 18, w - 40, 152);
      // Pare-brise bleu ciel brillant
      const wg = g.createLinearGradient(0, 42, 0, 156);
      wg.addColorStop(0, "#38bdf8");
      wg.addColorStop(0.55, "#0ea5e9");
      wg.addColorStop(1, "#0284c7");
      g.fillStyle = wg;
      g.fillRect(36, 40, w - 72, 110);
      // Reflet vitre
      g.fillStyle = "rgba(255,255,255,0.3)";
      g.beginPath();
      g.moveTo(42, 46); g.lineTo(135, 46); g.lineTo(68, 146); g.lineTo(42, 146); g.fill();
      // Phares jaunes lumineux
      g.fillStyle = "#fef08a";
      g.beginPath(); g.arc(62, 198, 16, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(w - 62, 198, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f59e0b";
      g.beginPath(); g.arc(62, 198, 8, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(w - 62, 198, 8, 0, Math.PI * 2); g.fill();
      // Pare-chocs
      g.fillStyle = "#334155";
      g.fillRect(10, 224, w - 20, 28);
    });

    const metroSide = makeCanvasTex(512, 256, (g, w, h) => {
      g.fillStyle = "#f8fafc";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#c4b5fd";
      g.fillRect(0, 190, w, 28);
      g.fillStyle = "#334155";
      g.fillRect(0, 218, w, 38);
      for (let x = 22; x < w - 20; x += 82) {
        g.fillStyle = "#1e293b";
        g.fillRect(x - 4, 48, 66, 98);
        const wg = g.createLinearGradient(0, 52, 0, 140);
        wg.addColorStop(0, "#7dd3fc");
        wg.addColorStop(1, "#0284c7");
        g.fillStyle = wg;
        g.fillRect(x + 2, 54, 54, 86);
      }
    });

    const coalTex = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#292524";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const v = 32 + Math.floor(Math.random() * 68);
        g.fillStyle = `rgb(${v},${v},${v - 2})`;
        g.beginPath();
        g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 9, 0, Math.PI * 2);
        g.fill();
      }
    });

    const starCoin = makeCanvasTex(128, 128, (g, w, h) => {
      const grad = g.createRadialGradient(w * 0.4, h * 0.35, 8, w * 0.5, h * 0.5, w * 0.5);
      grad.addColorStop(0, "#fef08a");
      grad.addColorStop(0.65, "#facc15");
      grad.addColorStop(1, "#d97706");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#b45309";
      g.lineWidth = 10;
      g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
      // Étoile centrale dorée
      g.fillStyle = "#f59e0b";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 34 : 15;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = 64 + Math.cos(a) * r;
        const py = 64 + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    });

    const barrierTex = makeCanvasTex(256, 96, (g, w, h) => {
      g.fillStyle = "#dc2626";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff";
      for (let x = -40; x < w + 40; x += 64) {
        g.beginPath();
        g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 4, h); g.lineTo(x - 26, h);
        g.fill();
      }
    });

    const boardDeck = makeCanvasTex(128, 256, (g, w, h) => {
      g.fillStyle = "#f59e0b";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#b91c1c";
      g.fillRect(14, 14, w - 28, h - 28);
      for (let y = 26; y < h - 26; y += 22) {
        g.fillStyle = "#991b1b";
        g.fillRect(22, y, w - 44, 10);
      }
      g.strokeStyle = "#fde047";
      g.lineWidth = 8;
      g.strokeRect(10, 10, w - 20, h - 20);
    });

    const aiBadge = makeCanvasTex(128, 56, (g, w, h) => {
      g.fillStyle = "#b9351c";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#fef08a";
      g.lineWidth = 6;
      g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = "#ffffff";
      g.font = "900 32px Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("IA", w / 2, h / 2 + 2);
    });

    const makeBuilding = (base, trim, awning) =>
      makeCanvasTex(256, 384, (g, w, h) => {
        g.fillStyle = base;
        g.fillRect(0, 0, w, h);
        // Corniches
        g.fillStyle = trim;
        g.fillRect(0, 0, w, 14);
        g.fillRect(0, 128, w, 8);
        g.fillRect(0, 258, w, 8);
        // Fenêtres lumineuses
        for (let row = 0; row < 2; row++) {
          const wy = 32 + row * 128;
          for (let col = 0; col < 3; col++) {
            const wx = 20 + col * 78;
            g.fillStyle = trim;
            g.fillRect(wx - 4, wy - 4, 58, 76);
            const wg = g.createLinearGradient(0, wy, 0, wy + 68);
            wg.addColorStop(0, "#7dd3fc");
            wg.addColorStop(1, "#cbd5e1");
            g.fillStyle = wg;
            g.fillRect(wx, wy, 50, 68);
            g.fillStyle = "#ffffff";
            g.fillRect(wx + 23, wy, 4, 68);
            g.fillRect(wx, wy + 34, 50, 4);
          }
        }
        // Store rayé au rez-de-chaussée
        for (let x = 0; x < w; x += 32) {
          g.fillStyle = (x / 32) % 2 === 0 ? awning : "#ffffff";
          g.fillRect(x, 286, 32, 24);
        }
        g.fillStyle = "#1e293b";
        g.fillRect(28, 316, 62, 68);
        g.fillRect(148, 316, 80, 68);
      });

    const buildings = [
      makeBuilding("#d97757", "#f8fafc", "#dc2626"),
      makeBuilding("#84b4d8", "#f1f5f9", "#1d4ed8"),
      makeBuilding("#b9382f", "#fef3c7", "#0f4c5c"),
      makeBuilding("#4b5563", "#e2e8f0", "#f59e0b"),
      makeBuilding("#a3a86b", "#fef9c3", "#9a3412"),
      makeBuilding("#e8dcc4", "#78350f", "#0d9488")
    ];

    return { trackBed, corrugatedRed, metroFront, metroSide, coalTex, starCoin, barrierTex, boardDeck, aiBadge, buildings };
  }

  // ==================== BUILDERS 3D ====================
  function buildCharacterMesh(charDef, tex, isAi) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: charDef.skin, roughness: 0.7 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: charDef.jacket, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: charDef.pants, roughness: 0.8 });
    const hatMat = new THREE.MeshStandardMaterial({ color: charDef.hat, roughness: 0.55 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: charDef.shoes, roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: charDef.accent, roughness: 0.45 });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Torse
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.36), jacketMat);
    torso.position.y = 1.18;
    bodyPivot.add(torso);

    // Bande sportive sur le hoodie (style Tricky / Jake)
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.38), accentMat);
    stripe.position.y = 0.86;
    bodyPivot.add(stripe);

    // Tête
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), skinMat);
    head.position.y = 1.9;
    bodyPivot.add(head);

    // Coiffe distinctive
    if (charDef.hatType === "beanie") {
      const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hatMat);
      beanie.position.y = 1.93;
      bodyPivot.add(beanie);
      // Mèches blondes sur les côtés comme Tricky !
      const hairL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), accentMat);
      hairL.position.set(-0.34, 1.68, -0.05);
      hairL.rotation.z = 0.45;
      const hairR = hairL.clone();
      hairR.position.x = 0.34;
      hairR.rotation.z = -0.45;
      bodyPivot.add(hairL, hairR);
    } else if (charDef.hatType === "cap") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
      cap.position.y = 1.95;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.38), hatMat);
      brim.position.set(0, 1.93, -0.28);
      bodyPivot.add(cap, brim);
    } else if (charDef.hatType === "hitop") {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.55), hatMat);
      hair.position.y = 2.22;
      bodyPivot.add(hair);
    } else if (charDef.hatType === "ninja") {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), hatMat);
      mask.position.y = 1.91;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.1, 14), accentMat);
      band.position.y = 2.02;
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.65), accentMat);
      scarf.position.set(0.22, 1.56, 0.35);
      bodyPivot.add(mask, band, scarf);
    } else if (charDef.hatType === "visor") {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
      helm.position.y = 1.94;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.32), accentMat);
      visor.position.set(0, 1.88, -0.26);
      bodyPivot.add(helm, visor);
    } else if (charDef.hatType === "crown") {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.28, 6), hatMat);
      crown.position.y = 2.24;
      bodyPivot.add(crown);
    }

    // Bras articulés (s'écartent pour l'équilibre sur l'Hoverboard !)
    const armL = new THREE.Group();
    armL.position.set(-0.44, 1.48, 0);
    const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.62, 0.19), skinMat);
    armMeshL.position.y = -0.26;
    armL.add(armMeshL);
    bodyPivot.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.44, 1.48, 0);
    const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.62, 0.19), skinMat);
    armMeshR.position.y = -0.26;
    armR.add(armMeshR);
    bodyPivot.add(armR);

    // Jambes + baskets articulées
    const legL = new THREE.Group();
    legL.position.set(-0.18, 0.78, 0);
    const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), pantsMat);
    legMeshL.position.y = -0.32;
    const shoeMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.42), shoeMat);
    shoeMeshL.position.set(0, -0.68, -0.06);
    legL.add(legMeshL, shoeMeshL);
    bodyPivot.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.18, 0.78, 0);
    const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), pantsMat);
    legMeshR.position.y = -0.32;
    const shoeMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.42), shoeMat);
    shoeMeshR.position.set(0, -0.68, -0.06);
    legR.add(legMeshR, shoeMeshR);
    bodyPivot.add(legR);

    // Hoverboard 3D rouge & or fidèle à la capture !
    const boardGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.12, 1.85),
      new THREE.MeshStandardMaterial({ map: tex.boardDeck, roughness: 0.35, metalness: 0.25 })
    );
    deck.position.y = 0.08;
    boardGroup.add(deck);
    boardGroup.visible = false;
    root.add(boardGroup);

    // Jetpack 3D
    const jetGroup = new THREE.Group();
    const tankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.68, 10);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
    const tankL = new THREE.Mesh(tankGeo, tankMat);
    tankL.position.set(-0.18, 1.2, 0.3);
    const tankR = tankL.clone(); tankR.position.x = 0.18;
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 8), flameMat);
    flameL.position.set(-0.18, 0.62, 0.3); flameL.rotation.x = Math.PI;
    const flameR = flameL.clone(); flameR.position.x = 0.18;
    jetGroup.add(tankL, tankR, flameL, flameR);
    jetGroup.visible = false;
    bodyPivot.add(jetGroup);

    // Badge IA flottant
    if (isAi) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.aiBadge }));
      sprite.scale.set(1.05, 0.46, 1);
      sprite.position.set(0, 2.75, 0);
      root.add(sprite);
    }

    root.userData = { bodyPivot, armL, armR, legL, legR, shoeMeshL, shoeMeshR, boardGroup, jetGroup, flameL, flameR, defaultShoe: charDef.shoes };
    return root;
  }

  function buildInspectorGroup() {
    const g = new THREE.Group();
    const cop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
    cop.position.y = 1.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf4c29f }));
    head.position.y = 1.78;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.72), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    cap.position.y = 2.08;
    // Chien de garde brun
    const dog = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.78), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    dog.position.set(0.9, 0.32, -0.35);
    g.add(cop, head, cap, dog);
    return g;
  }

  function buildTrainMesh(type, len, tex) {
    const g = new THREE.Group();
    if (type === "metro_train" || type === "metro_ramp") {
      const bodyGeo = new THREE.BoxGeometry(2.08, TRAIN_HEIGHT, len);
      const mats = [
        new THREE.MeshStandardMaterial({ map: tex.metroSide, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex.metroSide, roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshStandardMaterial({ map: tex.metroFront, roughness: 0.35 }),
        new THREE.MeshStandardMaterial({ map: tex.metroFront, roughness: 0.35 })
      ];
      const box = new THREE.Mesh(bodyGeo, mats);
      box.position.set(0, TRAIN_HEIGHT / 2, -len / 2);
      g.add(box);
      // Bordure de toit blanche
      const capL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, len), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      capL.position.set(-0.92, TRAIN_HEIGHT + 0.05, -len / 2);
      const capR = capL.clone(); capR.position.x = 0.92;
      g.add(capL, capR);
    } else if (type === "red_wagon" || type === "red_ramp") {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.12, TRAIN_HEIGHT, len),
        [
          new THREE.MeshStandardMaterial({ color: 0xa33c33, roughness: 0.65 }),
          new THREE.MeshStandardMaterial({ color: 0xa33c33, roughness: 0.65 }),
          new THREE.MeshStandardMaterial({ map: tex.corrugatedRed, roughness: 0.55 }),
          new THREE.MeshStandardMaterial({ color: 0x451a17 }),
          new THREE.MeshStandardMaterial({ color: 0x8a2f27, roughness: 0.7 }),
          new THREE.MeshStandardMaterial({ color: 0x8a2f27, roughness: 0.7 })
        ]
      );
      body.position.set(0, TRAIN_HEIGHT / 2, -len / 2);
      g.add(body);
    } else if (type === "coal_wagon") {
      // Wagon rouge ouvert rempli de charbon (exactement comme la voie droite de la capture !)
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x9e322a, roughness: 0.7 });
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.5, len), wallMat);
      floor.position.set(0, 0.75, -len / 2);
      const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.18, TRAIN_HEIGHT, len), wallMat);
      wallL.position.set(-0.97, TRAIN_HEIGHT / 2, -len / 2);
      const wallR = wallL.clone(); wallR.position.x = 0.97;
      const wallF = new THREE.Mesh(new THREE.BoxGeometry(2.12, TRAIN_HEIGHT, 0.2), wallMat);
      wallF.position.set(0, TRAIN_HEIGHT / 2, -0.1);
      const wallB = wallF.clone(); wallB.position.z = -len + 0.1;
      const coal = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 1.15, len - 0.5),
        new THREE.MeshStandardMaterial({ map: tex.coalTex, roughness: 0.95 })
      );
      coal.position.set(0, 1.9, -len / 2);
      g.add(floor, wallL, wallR, wallF, wallB, coal);
    }

    // Rampe inclinée jaune/noire si train_ramp
    if (type === "metro_ramp" || type === "red_ramp") {
      const rampLen = 4.6;
      const diag = Math.hypot(rampLen, TRAIN_HEIGHT);
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(2.02, 0.18, diag),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
      );
      ramp.rotation.x = Math.atan2(TRAIN_HEIGHT, rampLen);
      ramp.position.set(0, TRAIN_HEIGHT / 2 - 0.08, rampLen / 2);
      g.add(ramp);
    }

    return g;
  }

  function buildEnvironmentSegment(segIndex, tex) {
    const g = new THREE.Group();

    // Sol ballast
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(10.2, SEG_LEN),
      new THREE.MeshStandardMaterial({ map: tex.trackBed, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -SEG_LEN / 2;
    g.add(ground);

    // Trottoirs / bordures béton
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 });
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, SEG_LEN), curbMat);
    curbL.position.set(-5.8, 0.15, -SEG_LEN / 2);
    const curbR = curbL.clone(); curbR.position.x = 5.8;
    g.add(curbL, curbR);

    // 6 rails acier brillants
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.25 });
    LANE_X.forEach((lx) => {
      [-0.62, 0.62].forEach((off) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, SEG_LEN), railMat);
        rail.position.set(lx + off, 0.06, -SEG_LEN / 2);
        g.add(rail);
      });
    });

    // Immeubles colorés gauche & droite + toits en pente
    const roofColors = [0x4b3b34, 0x7c2d12, 0x334155, 0x9a3412];
    for (let i = 0; i < 2; i++) {
      const bz = -6.5 - i * 13;
      const hL = 10 + ((segIndex * 3 + i * 5) % 5);
      const hR = 9 + ((segIndex * 5 + i * 2) % 6);
      const bTexL = tex.buildings[(segIndex + i) % tex.buildings.length];
      const bTexR = tex.buildings[(segIndex + i + 2) % tex.buildings.length];

      const bL = new THREE.Mesh(new THREE.BoxGeometry(6.5, hL, 12.6), new THREE.MeshStandardMaterial({ map: bTexL, roughness: 0.8 }));
      bL.position.set(-9.2, hL / 2, bz);
      const rL = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.0, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i) % roofColors.length] }));
      rL.rotation.y = Math.PI / 4; rL.scale.set(0.74, 1, 1.32); rL.position.set(-9.5, hL + 1.45, bz);
      g.add(bL, rL);

      const bR = new THREE.Mesh(new THREE.BoxGeometry(6.5, hR, 12.6), new THREE.MeshStandardMaterial({ map: bTexR, roughness: 0.8 }));
      bR.position.set(9.2, hR / 2, bz);
      const rR = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.0, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i + 1) % roofColors.length] }));
      rR.rotation.y = Math.PI / 4; rR.scale.set(0.74, 1, 1.32); rR.position.set(9.5, hR + 1.45, bz);
      g.add(bR, rR);
    }

    // Poteaux & câbles caténaires aériens
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f332c, roughness: 0.8 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 6), poleMat);
    pL.position.set(-4.35, 3.8, -SEG_LEN / 2);
    const pR = pL.clone(); pR.position.x = 4.35;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.14, 0.14), wireMat);
    beam.position.set(0, 6.2, -SEG_LEN / 2);
    g.add(pL, pR, beam);

    // Câbles longitudinaux
    [-2.55, 0, 2.55].forEach((lx) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, SEG_LEN), wireMat);
      w.position.set(lx, 5.8, -SEG_LEN / 2);
      g.add(w);
    });

    // Arche de pont ferroviaire & feu de signalisation rouge/vert tous les 3 segments !
    if (segIndex % 3 === 1) {
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x6b4f41, roughness: 0.85 });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 3.2), bridgeMat);
      topBar.position.set(0, 7.2, -SEG_LEN + 3);
      const pillL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.0, 3.2), bridgeMat);
      pillL.position.set(-5.8, 3.5, -SEG_LEN + 3);
      const pillR = pillL.clone(); pillR.position.x = 5.8;
      g.add(topBar, pillL, pillR);

      // Feu rouge/vert brillant entre les voies
      const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      sigPole.position.set(1.3, 1.8, -8);
      const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 0.35), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      sigBox.position.set(1.3, 3.8, -8);
      const redLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      redLamp.position.set(1.3, 4.08, -7.82);
      const grnLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      grnLamp.position.set(1.3, 3.55, -7.82);
      g.add(sigPole, sigBox, redLamp, grnLamp);
    }

    return g;
  }

  // ==================== ÉTAT GLOBAL DU MOTEUR ====================
  let renderer = null, scene = null, camera = null, textures = null;
  let envSegments = [];
  let playerMesh = null, aiMesh = null, inspectorMesh = null;
  let activeObstacles = [], activePickups = [];

  const state = {
    initialized: false,
    active: false,
    phase: "idle", // 'idle' | 'playing' | 'paused' | 'gameover'
    mode: "vs_ai",
    difficulty: "extreme",
    rafId: null,
    lastTime: 0,
    worldTime: 0,
    distance: 0,
    score: 0,
    runCoins: 0,
    speed: 30,
    nextSpawnZ: -38,
    inspectorTimer: 5.5,
    shakeTimer: 0,
    toast: "",
    toastTimer: 0,
    freeBoardUsed: false,
    player: {
      charId: "tricky", lane: 0, targetLane: 0, x: 0, y: 0, vy: 0,
      slideTimer: 0, boardTimer: 0, jetpackTimer: 0, sneakersTimer: 0, magnetTimer: 0, multTimer: 0, shield: false, alive: true, runPhase: 0
    },
    ai: {
      charId: "jake", lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      slideTimer: 0, alive: true, distance: 0, score: 0, zOffset: -4, runPhase: 1.5, decisionTimer: 0
    }
  };

  let touchStartX = 0, touchStartY = 0, touchHandled = false, lastTapTime = 0;

  function showToast(msg) {
    state.toast = msg;
    state.toastTimer = 2.0;
    const el = document.getElementById("runner-toast");
    if (el) {
      el.textContent = msg;
      el.classList.remove("hidden");
    }
  }

  function initThree() {
    if (state.initialized) return true;
    const canvas = document.getElementById("runner-canvas");
    if (!canvas || !window.THREE) return false;

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x38bdf8);
    scene.fog = new THREE.Fog(0x7dd3fc, 48, 128);

    camera = new THREE.PerspectiveCamera(60, 1, 0.2, 160);
    camera.position.set(0, 5.2, 7.6);

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x57534e, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 0.95);
    sun.position.set(16, 28, 14);
    scene.add(sun);

    textures = buildTextures();

    envSegments = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = buildEnvironmentSegment(i, textures);
      seg.position.z = -i * SEG_LEN + SEG_LEN * 0.5;
      scene.add(seg);
      envSegments.push(seg);
    }

    inspectorMesh = buildInspectorGroup();
    inspectorMesh.position.set(0, 0, 4.5);
    scene.add(inspectorMesh);

    state.initialized = true;
    resize();
    bindUI();
    return true;
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function clearDynamicObjects() {
    activeObstacles.forEach((o) => scene.remove(o.mesh));
    activePickups.forEach((p) => scene.remove(p.mesh));
    activeObstacles = [];
    activePickups = [];
  }

  function rebuildAvatars() {
    if (playerMesh) scene.remove(playerMesh);
    if (aiMesh) scene.remove(aiMesh);
    const selChar = getChar(state.player.charId);
    playerMesh = buildCharacterMesh(selChar, textures, false);
    scene.add(playerMesh);

    const rivalChar = getChar(state.ai.charId);
    aiMesh = buildCharacterMesh(rivalChar, textures, true);
    aiMesh.visible = state.mode === "vs_ai";
    scene.add(aiMesh);
  }

  function spawnObstacle(type, lane, z, len, moveSpeed = 0) {
    let mesh;
    let height = TRAIN_HEIGHT;
    let rampLen = 0;
    if (type === "barrier_low") {
      height = 0.95;
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.72, 0.35),
        new THREE.MeshStandardMaterial({ map: textures.barrierTex, roughness: 0.5 })
      );
      mesh.position.set(LANE_X[lane + 1], 0.56, z);
    } else if (type === "barrier_high") {
      height = 2.4;
      mesh = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.85, 0.28), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
      bar.position.y = 1.9;
      const lP = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      lP.position.set(-0.98, 1.2, 0);
      const rP = lP.clone(); rP.position.x = 0.98;
      mesh.add(bar, lP, rP);
      mesh.position.set(LANE_X[lane + 1], 0, z);
    } else {
      rampLen = (type === "metro_ramp" || type === "red_ramp") ? 4.6 : 0;
      mesh = buildTrainMesh(type, len, textures);
      mesh.position.set(LANE_X[lane + 1], 0, z);
    }
    scene.add(mesh);
    activeObstacles.push({ type, lane, z, len, rampLen, height, moveSpeed, mesh });
  }

  function spawnPickup(kind, lane, y, z) {
    let mesh;
    if (kind === "coin") {
      const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18);
      geo.rotateX(Math.PI / 2);
      const mats = [
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.25 }),
        new THREE.MeshStandardMaterial({ map: textures.starCoin, metalness: 0.45, roughness: 0.3 }),
        new THREE.MeshStandardMaterial({ map: textures.starCoin, metalness: 0.45, roughness: 0.3 })
      ];
      mesh = new THREE.Mesh(geo, mats);
    } else {
      const colorMap = { jetpack: 0xf97316, sneakers: 0x22c55e, magnet: 0xef4444, mult: 0xa855f7 };
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({ color: colorMap[kind] || 0x0ea5e9, emissive: colorMap[kind] || 0x0ea5e9, emissiveIntensity: 0.35 })
      );
    }
    mesh.position.set(LANE_X[lane + 1], y, z);
    scene.add(mesh);
    activePickups.push({ kind, lane, y, z, collected: false, mesh });
  }

  function spawnWaveAt(baseZ) {
    const cfg = DIFFICULTIES[state.difficulty];
    const lanes = [-1, 0, 1];
    const safeLane = lanes[Math.floor(Math.random() * 3)];
    const otherLanes = lanes.filter((l) => l !== safeLane);
    const blocked = Math.random() < cfg.doubleChance ? otherLanes : [otherLanes[Math.floor(Math.random() * otherLanes.length)]];

    blocked.forEach((lane) => {
      const r = Math.random();
      if (r < 0.26) {
        const len = 14;
        spawnObstacle("red_ramp", lane, baseZ, len, 0);
        for (let i = 0; i < 4; i++) spawnPickup("coin", lane, TRAIN_HEIGHT + 0.65, baseZ - 2 - i * 2.8);
      } else if (r < 0.45) {
        spawnObstacle("coal_wagon", lane, baseZ, 12, 0);
      } else if (r < 0.68) {
        const moving = cfg.movingTrains && Math.random() < 0.38;
        spawnObstacle("metro_train", lane, baseZ, 14, moving ? 10 : 0);
      } else if (r < 0.85) {
        spawnObstacle("barrier_low", lane, baseZ, 1.0, 0);
      } else {
        spawnObstacle("barrier_high", lane, baseZ, 1.0, 0);
      }
    });

    for (let i = 0; i < 4; i++) spawnPickup("coin", safeLane, 0.72, baseZ + 2 - i * 2.8);
    if (Math.random() < 0.18) {
      const kinds = ["jetpack", "sneakers", "magnet", "mult"];
      spawnPickup(kinds[Math.floor(Math.random() * kinds.length)], safeLane, 0.9, baseZ - 8);
    }
  }

  // Scène vitrine spectaculaire (identique à la capture Subway Surfers !) dès l'ouverture
  function setupShowcaseScene() {
    clearDynamicObjects();
    const meta = getMeta();
    state.player.charId = getChar(meta.selectedChar).id;
    state.player.lane = 0; state.player.targetLane = 0; state.player.x = 0; state.player.y = TRAIN_HEIGHT;
    state.player.boardTimer = 99; state.player.slideTimer = 0; state.player.jetpackTimer = 0;
    const rivals = CHARACTERS.filter((c) => c.id !== state.player.charId);
    state.ai.charId = rivals[0].id;
    state.ai.alive = false;
    rebuildAvatars();

    spawnObstacle("red_wagon", 0, 5, 16, 0);
    spawnObstacle("metro_train", -1, 1, 16, 0);
    spawnObstacle("coal_wagon", 1, -11, 13, 0);
    spawnObstacle("metro_train", 0, -20, 14, 0);
    spawnObstacle("red_ramp", -1, -24, 14, 0);
    for (let i = 0; i < 4; i++) spawnPickup("coin", -1, 3.6 + i * 0.25, -4 - i * 3.0);
    for (let i = 0; i < 4; i++) spawnPickup("coin", 0, 3.6 + i * 0.15, -20 - i * 3.0);

    inspectorMesh.visible = false;
    updateCharacterPose(playerMesh, state.player, true, 0);
    // Cadre la caméra pour voir le héros surfer sur le toit du wagon rouge juste au-dessus du panneau Jouer !
    camera.position.set(0.15, 6.2, 7.6);
    camera.lookAt(0, 1.15, -10);
  }

  function resetPlayState() {
    clearDynamicObjects();
    const cfg = DIFFICULTIES[state.difficulty];
    const meta = getMeta();
    const sel = getChar(meta.selectedChar);
    const rival = CHARACTERS.filter((c) => c.id !== sel.id)[0];

    state.worldTime = 0; state.distance = 0; state.score = 0; state.runCoins = 0;
    state.speed = cfg.baseSpeed; state.nextSpawnZ = -34; state.inspectorTimer = 5.5;
    state.shakeTimer = 0; state.toastTimer = 0; state.freeBoardUsed = false;

    state.player = {
      charId: sel.id, lane: 0, targetLane: 0, x: 0, y: 0, vy: 0,
      slideTimer: 0, boardTimer: 0, jetpackTimer: 0, sneakersTimer: 0, magnetTimer: 0, multTimer: 0,
      shield: sel.id === "king", alive: true, runPhase: 0
    };
    state.ai = {
      charId: rival.id, lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      slideTimer: 0, alive: state.mode === "vs_ai", distance: 0, score: 0, zOffset: -4.2, runPhase: 1.5, decisionTimer: 0
    };

    rebuildAvatars();
    inspectorMesh.visible = true;
    for (let z = -34; z > -120; z -= 26) spawnWaveAt(z);
    state.nextSpawnZ = -125;
  }

  function getFloorHeight(x, z, curY) {
    let floor = 0;
    for (const o of activeObstacles) {
      if (o.type === "barrier_low" || o.type === "barrier_high") continue;
      if (Math.abs(LANE_X[o.lane + 1] - x) > 1.25) continue;
      const frontZ = o.z + o.rampLen;
      const backZ = o.z - o.len;
      if (z <= frontZ && z >= backZ) {
        if (o.rampLen > 0 && z >= o.z) {
          const prog = Math.max(0, Math.min(1, (frontZ - z) / o.rampLen));
          floor = Math.max(floor, prog * o.height);
        } else if (curY >= o.height - 0.65) {
          floor = Math.max(floor, o.height);
        }
      }
    }
    return floor;
  }

  function updateCharacterPose(mesh, ent, onBoard, dt) {
    if (!mesh) return;
    const ud = mesh.userData;
    mesh.position.set(ent.x, ent.y, ent.zOffset || 0);
    const laneTilt = (ent.x - LANE_X[ent.targetLane + 1]) * 0.14;
    mesh.rotation.z = laneTilt;
    ud.boardGroup.visible = onBoard;
    ud.jetGroup.visible = Boolean(ent.jetpackTimer > 0);
    if (ent.jetpackTimer > 0) {
      const f = 0.8 + Math.random() * 0.6;
      ud.flameL.scale.y = f; ud.flameR.scale.y = f;
    }

    const shoeCol = ent.sneakersTimer > 0 ? 0x22c55e : ud.defaultShoe;
    ud.shoeMeshL.material.color.setHex(shoeCol);
    ud.shoeMeshR.material.color.setHex(shoeCol);

    if (ent.slideTimer > 0) {
      ud.bodyPivot.rotation.x = Math.min(Math.PI * 0.45, ud.bodyPivot.rotation.x + dt * 12);
      ud.bodyPivot.position.y = -0.38;
    } else {
      ud.bodyPivot.rotation.x = onBoard ? 0.12 : 0.08;
      ud.bodyPivot.position.y = 0;
    }

    if (onBoard) {
      // Pose surf ICONIQUE bras écartés comme dans la capture !
      ud.bodyPivot.rotation.y = 0.35;
      ud.armL.rotation.z = 1.25; ud.armR.rotation.z = -1.25;
      ud.armL.rotation.x = 0.15; ud.armR.rotation.x = -0.15;
      ud.legL.rotation.x = -0.18; ud.legR.rotation.x = 0.22;
    } else {
      ud.bodyPivot.rotation.y = 0;
      const swing = Math.sin(ent.runPhase * 2) * 0.85;
      ud.armL.rotation.z = 0.12; ud.armR.rotation.z = -0.12;
      ud.armL.rotation.x = swing; ud.armR.rotation.x = -swing;
      ud.legL.rotation.x = -swing; ud.legR.rotation.x = swing;
    }
  }

  // ==================== CONTRÔLES ====================
  function moveLeft() {
    if (state.phase === "playing" && state.player.targetLane > -1) state.player.targetLane -= 1;
  }
  function moveRight() {
    if (state.phase === "playing" && state.player.targetLane < 1) state.player.targetLane += 1;
  }
  function doJump() {
    if (state.phase !== "playing") return;
    const floor = getFloorHeight(state.player.x, 0, state.player.y);
    if (state.player.y <= floor + 0.18 && state.player.jetpackTimer <= 0) {
      state.player.vy = state.player.sneakersTimer > 0 ? 19.5 : 14.2;
      state.player.slideTimer = 0;
      playSfx("jump");
    }
  }
  function doSlide() {
    if (state.phase !== "playing" || state.player.jetpackTimer > 0) return;
    if (state.player.y > 0.25) state.player.vy = -24;
    state.player.slideTimer = 0.62;
    playSfx("slide");
  }
  function activateHoverboard() {
    if (state.phase !== "playing" || state.player.boardTimer > 0) return;
    if (state.player.charId === "fresh" && !state.freeBoardUsed) {
      state.freeBoardUsed = true;
      state.player.boardTimer = 12;
      playSfx("power");
      showToast("🛹 " + t("boardOn"));
      updateHud();
      return;
    }
    const meta = getMeta();
    if (meta.hoverboards <= 0) { showToast("🛹 0!"); return; }
    mutateMeta((m) => { m.hoverboards = Math.max(0, m.hoverboards - 1); });
    state.player.boardTimer = 12;
    playSfx("power");
    showToast("🛹 " + t("boardOn"));
    updateHud();
  }

  function stepPlaying(dt) {
    const cfg = DIFFICULTIES[state.difficulty];
    const p = state.player;
    const ch = getChar(p.charId);
    state.worldTime += dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.inspectorTimer > 0) state.inspectorTimer = Math.max(0, state.inspectorTimer - dt);
    if (state.toastTimer > 0) {
      state.toastTimer = Math.max(0, state.toastTimer - dt);
      if (state.toastTimer === 0) document.getElementById("runner-toast")?.classList.add("hidden");
    }

    const speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + state.worldTime * cfg.accel) * (p.jetpackTimer > 0 ? 1.45 : 1.0);
    state.speed = speed;
    const dz = speed * dt;
    const mult = (p.multTimer > 0 ? 2 : 1) * (ch.id === "cyber" ? 1.25 : 1);
    state.distance += dz * 0.5;
    state.score += dz * 1.9 * mult;

    if (p.boardTimer > 0) p.boardTimer = Math.max(0, p.boardTimer - dt);
    if (p.jetpackTimer > 0) p.jetpackTimer = Math.max(0, p.jetpackTimer - dt);
    if (p.sneakersTimer > 0) p.sneakersTimer = Math.max(0, p.sneakersTimer - dt);
    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    if (p.multTimer > 0) p.multTimer = Math.max(0, p.multTimer - dt);
    if (p.slideTimer > 0) p.slideTimer = Math.max(0, p.slideTimer - dt);

    // Défilement du décor 3D
    envSegments.forEach((seg) => {
      seg.position.z += dz;
      if (seg.position.z > SEG_LEN * 1.5) seg.position.z -= NUM_SEGS * SEG_LEN;
    });

    // Joueur X / Y
    const targetX = LANE_X[p.targetLane + 1];
    p.x += (targetX - p.x) * Math.min(1, dt * (ch.id === "ninja" ? 21 : 15));
    if (p.jetpackTimer > 0) {
      p.y += (5.0 - p.y) * Math.min(1, dt * 8);
      p.vy = 0;
    } else {
      const floor = getFloorHeight(p.x, 0, p.y);
      if (p.y > floor || p.vy > 0) {
        p.vy -= 38 * dt;
        p.y += p.vy * dt;
        if (p.y <= floor) { p.y = floor; p.vy = 0; }
      } else if (floor > p.y) {
        p.y = floor;
      }
    }
    p.runPhase += dt * speed * 0.42;

    // Obstacles
    for (const o of activeObstacles) {
      o.z += dz + o.moveSpeed * dt;
      o.mesh.position.z = o.z;
    }
    activeObstacles = activeObstacles.filter((o) => {
      if (o.z - o.len > 14) { scene.remove(o.mesh); return false; }
      return true;
    });

    // Pièces & bonus
    for (const pk of activePickups) {
      pk.z += dz;
      if (pk.kind === "coin") {
        pk.mesh.rotation.y += dt * 4.2;
        if (!pk.collected && p.magnetTimer > 0 && pk.z > -20 && pk.z < 2) {
          pk.mesh.position.x += (p.x - pk.mesh.position.x) * Math.min(1, dt * 11);
          pk.mesh.position.y += (p.y + 0.9 - pk.mesh.position.y) * Math.min(1, dt * 11);
        }
      } else {
        pk.mesh.rotation.y += dt * 3;
      }
      pk.mesh.position.z = pk.z;
      if (!pk.collected && Math.abs(pk.z) < 1.3 && Math.abs(pk.mesh.position.x - p.x) < 1.25 && Math.abs(pk.mesh.position.y - (p.y + 1.0)) < 1.45) {
        pk.collected = true;
        pk.mesh.visible = false;
        if (pk.kind === "coin") {
          state.runCoins += ch.id === "king" ? 2 : 1;
          state.score += 18 * mult;
          playSfx("coin");
        } else if (pk.kind === "jetpack") {
          p.jetpackTimer = 5.5; playSfx("power"); showToast("🚀 " + t("jetpackOn"));
          for (let i = 0; i < 14; i++) spawnPickup("coin", (i % 3) - 1, 5.1, -14 - i * 3.0);
        } else if (pk.kind === "sneakers") {
          p.sneakersTimer = 9; playSfx("power"); showToast("👟 " + t("sneakersOn"));
        } else if (pk.kind === "magnet") {
          p.magnetTimer = ch.id === "tricky" ? 9.8 : 7.5; playSfx("power"); showToast("🧲 " + t("magnetOn"));
        } else if (pk.kind === "mult") {
          p.multTimer = 8; playSfx("power"); showToast("⭐ " + t("multOn"));
        }
      }
    }
    activePickups = activePickups.filter((pk) => {
      if (pk.z > 10 || pk.collected) { scene.remove(pk.mesh); return false; }
      return true;
    });

    state.nextSpawnZ += dz;
    while (state.nextSpawnZ > -120) {
      spawnWaveAt(state.nextSpawnZ);
      state.nextSpawnZ -= cfg.waveGapMin + Math.random() * (cfg.waveGapMax - cfg.waveGapMin);
    }

    // Collisions joueur
    if (p.jetpackTimer <= 0) {
      for (const o of activeObstacles) {
        if (Math.abs(LANE_X[o.lane + 1] - p.x) > 1.05) continue;
        if (o.z > -0.5 && o.z - o.len < 0.5) {
          if (o.type === "barrier_low" && p.y > 0.65) continue;
          if (o.type === "barrier_high" && p.slideTimer > 0.05) continue;
          if (o.type !== "barrier_low" && o.type !== "barrier_high" && p.y >= o.height - 0.62) continue;
          if (handleImpact()) return;
        }
      }
    }

    // IA 3D Rival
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
      if (ai.slideTimer > 0) ai.slideTimer = Math.max(0, ai.slideTimer - dt);

      ai.decisionTimer -= dt;
      if (ai.decisionTimer <= 0) {
        ai.decisionTimer = 0.06;
        const imminent = activeObstacles.find((o) => o.lane === ai.targetLane && o.z < ai.zOffset - 0.5 && o.z > ai.zOffset - 12);
        if (imminent && Math.random() < cfg.aiEvasion) {
          if (imminent.type === "barrier_low" && ai.y <= aiFloor + 0.1) ai.vy = 13.8;
          else if (imminent.type === "barrier_high") ai.slideTimer = 0.6;
          else if (imminent.type !== "red_ramp" && imminent.type !== "metro_ramp") {
            const safe = [-1, 0, 1].find((l) => l !== ai.targetLane && !activeObstacles.some((o) => o.lane === l && o.z < ai.zOffset + 1 && o.z - o.len > ai.zOffset - 14));
            if (safe !== undefined) ai.targetLane = safe;
          }
        }
      }
      updateCharacterPose(aiMesh, ai, false, dt);
      if (ai.distance >= cfg.targetDist) finishGame(state.score >= ai.score ? "win" : "lose");
    }

    // Inspecteur + chien derrière le joueur
    if (state.inspectorTimer > 0) {
      inspectorMesh.visible = true;
      inspectorMesh.position.set(p.x * 0.85, 0, 3.2 + (5.5 - state.inspectorTimer) * 0.7);
    } else {
      inspectorMesh.visible = false;
    }

    updateCharacterPose(playerMesh, p, p.boardTimer > 0, dt);

    // Caméra over-the-shoulder dynamique
    const shake = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    camera.position.set(p.x * 0.55 + shake, 5.1 + p.y * 0.72 + shake, 7.2);
    camera.lookAt(p.x * 0.4, 2.0 + p.y * 0.55, -18);

    if (state.mode === "vs_ai" && state.distance >= cfg.targetDist) {
      finishGame(!state.ai.alive || state.score >= state.ai.score ? "win" : "lose");
    }
  }

  function handleImpact() {
    const p = state.player;
    if (p.boardTimer > 0) {
      p.boardTimer = 0; state.shakeTimer = 0.28; state.inspectorTimer = 4.5;
      activeObstacles = activeObstacles.filter((o) => {
        if (o.z > -15 && o.z - o.len < 4) { scene.remove(o.mesh); return false; }
        return true;
      });
      showToast("🛹 " + t("savedBoard")); playSfx("power");
      return false;
    }
    if (p.shield) {
      p.shield = false; state.shakeTimer = 0.25; state.inspectorTimer = 4.5;
      activeObstacles = activeObstacles.filter((o) => {
        if (o.z > -15 && o.z - o.len < 4) { scene.remove(o.mesh); return false; }
        return true;
      });
      showToast("🛡️ " + t("savedShield")); playSfx("slide");
      return false;
    }
    p.alive = false; playSfx("crash");
    finishGame(state.mode === "vs_ai" && state.ai.alive ? "lose" : "crash");
    return true;
  }

  function finishGame(outcome) {
    state.phase = "gameover";
    const intScore = Math.floor(state.score);
    const wonAi = outcome === "win";
    if (window.KalimaCloud && window.KalimaCloud.recordRunnerRun) {
      window.KalimaCloud.recordRunnerRun({ score: intScore, distance: Math.floor(state.distance), coinsEarned: state.runCoins, wonAi });
    }
    if (wonAi) playSfx("win");
    renderCharacters();
    updateHud();
    showOverlay(outcome);
  }

  function loop(now) {
    if (!state.active) return;
    if (!state.lastTime) state.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - state.lastTime) / 1000));
    state.lastTime = now;

    if (state.phase === "playing") {
      stepPlaying(dt);
      updateHud();
    } else if (state.phase === "idle") {
      // Animation subtile des pièces dorées & balancement du héros sur l'hoverboard !
      state.worldTime += dt;
      activePickups.forEach((pk) => { pk.mesh.rotation.y += dt * 2.5; });
      if (playerMesh) playerMesh.userData.bodyPivot.position.y = Math.sin(state.worldTime * 3) * 0.06;
      camera.position.x = Math.sin(state.worldTime * 0.5) * 0.25;
      camera.lookAt(0, 1.15, -10);
    }

    renderer.render(scene, camera);
    state.rafId = requestAnimationFrame(loop);
  }

  function updateHud() {
    const meta = getMeta();
    const ch = getChar(state.player.charId);
    const mult = (state.player.multTimer > 0 ? 2 : 1) * (ch.id === "cyber" ? 1.25 : 1);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("runner-score-val", String(Math.floor(state.score)).padStart(5, "0"));
    set("runner-coins-val", state.runCoins);
    set("runner-mult-val", `x${Math.round(mult * 2) / 2}`);
    set("runner-bank-coins", meta.coins);
    set("runner-board-count-hud", meta.hoverboards);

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
      const p = state.player;
      const tags = [];
      if (p.boardTimer > 0) tags.push(`<span class="sr-pow">🛹 ${Math.ceil(p.boardTimer)}s</span>`);
      if (p.jetpackTimer > 0) tags.push(`<span class="sr-pow">🚀 ${Math.ceil(p.jetpackTimer)}s</span>`);
      if (p.sneakersTimer > 0) tags.push(`<span class="sr-pow">👟 ${Math.ceil(p.sneakersTimer)}s</span>`);
      if (p.magnetTimer > 0) tags.push(`<span class="sr-pow">🧲 ${Math.ceil(p.magnetTimer)}s</span>`);
      if (p.multTimer > 0) tags.push(`<span class="sr-pow">⭐ ×2 ${Math.ceil(p.multTimer)}s</span>`);
      pw.innerHTML = tags.join("");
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
        <span class="char-swatch" style="background:${ch.cssJacket}; border-color:${ch.cssHat};"><span class="char-head" style="background:${ch.cssSkin};"></span></span>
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
          mutateMeta((m) => { m.selectedChar = ch.id; });
          playSfx("coin");
        } else if (cur.coins >= ch.cost) {
          mutateMeta((m) => { m.coins -= ch.cost; m.unlockedChars.push(ch.id); m.selectedChar = ch.id; });
          playSfx("win");
        } else {
          showToast(t("notEnough"));
          return;
        }
        state.player.charId = ch.id;
        rebuildAvatars();
        updateCharacterPose(playerMesh, state.player, state.phase === "idle", 0);
        renderCharacters();
      });
    });
  }

  function showOverlay(outcome) {
    const ov = document.getElementById("runner-overlay");
    const title = document.getElementById("runner-overlay-title");
    const desc = document.getElementById("runner-overlay-desc");
    const btn = document.getElementById("runner-btn-start");
    const boardFab = document.getElementById("runner-btn-board");
    if (!ov) return;
    ov.classList.remove("hidden");
    if (boardFab) boardFab.classList.add("hidden");

    if (outcome === "idle") {
      title.textContent = t("readyTitle");
      desc.textContent = t("readySub");
      btn.textContent = "▶ " + t("start");
    } else if (outcome === "paused") {
      title.textContent = t("pausedTitle");
      desc.textContent = t("pausedSub");
      btn.textContent = "▶ " + t("resume");
    } else if (outcome === "win") {
      title.textContent = "🏆 " + t("winTitle");
      desc.textContent = `${Math.floor(state.score)} pts · +${state.runCoins} 🪙`;
      btn.textContent = "↻ " + t("restart");
    } else if (outcome === "lose") {
      title.textContent = "🤖 " + t("loseTitle");
      desc.textContent = `${Math.floor(state.score)} pts · ${t("aiLabel")} ${Math.floor(state.ai.score)} pts`;
      btn.textContent = "↻ " + t("restart");
    } else {
      title.textContent = "👮 " + t("crashTitle");
      desc.textContent = `${Math.floor(state.score)} pts · ${Math.floor(state.distance)}m · +${state.runCoins} 🪙`;
      btn.textContent = "↻ " + t("restart");
    }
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
    const buy = document.getElementById("runner-btn-buy-board");
    if (buy) buy.textContent = `${t("buyBoard")} (${BOARD_COST}🪙)`;
    const exit = document.getElementById("runner-btn-exit-hub");
    if (exit) exit.textContent = t("menu");
  }

  function bindUI() {
    document.querySelectorAll("[data-runner-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.mode = b.dataset.runnerMode; syncLabels(); updateHud(); });
    });
    document.querySelectorAll("[data-runner-diff]").forEach((b) => {
      b.addEventListener("click", () => { state.difficulty = b.dataset.runnerDiff; syncLabels(); });
    });
    document.getElementById("runner-btn-start")?.addEventListener("click", () => {
      if (state.phase === "paused") {
        state.phase = "playing";
        state.lastTime = 0;
        document.getElementById("runner-overlay")?.classList.add("hidden");
        document.getElementById("runner-btn-board")?.classList.remove("hidden");
      } else {
        startGame();
      }
    });
    document.getElementById("runner-btn-pause")?.addEventListener("click", () => {
      if (state.phase === "playing") {
        state.phase = "paused";
        showOverlay("paused");
      }
    });
    document.getElementById("runner-btn-board")?.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); activateHoverboard();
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
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (Math.hypot(dx, dy) < 20) return;
      e.preventDefault(); touchHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) moveRight(); else moveLeft(); }
      else { if (dy < 0) doJump(); else doSlide(); }
    }, { passive: false });

    window.addEventListener("keydown", (e) => {
      if (!state.active) return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") moveLeft();
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") moveRight();
      else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        if (state.phase === "idle" || state.phase === "gameover") startGame();
        else doJump();
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") doSlide();
      else if (e.key === "h" || e.key === "H") activateHoverboard();
      else if (e.key === "Escape" && state.phase === "playing") { state.phase = "paused"; showOverlay("paused"); }
    });
    window.addEventListener("resize", () => { if (state.active) resize(); });
  }

  function startGame() {
    if (!initThree()) return;
    resetPlayState();
    state.phase = "playing";
    state.lastTime = 0;
    document.getElementById("runner-overlay")?.classList.add("hidden");
    document.getElementById("runner-btn-board")?.classList.remove("hidden");
    updateHud();
  }

  function refreshMeta() {
    if (!state.initialized) return;
    renderCharacters();
    updateHud();
  }

  function open() {
    document.body.classList.add("runner-fullscreen-active");
    if (!initThree()) return;
    state.active = true;
    state.phase = "idle";
    state.lastTime = 0;
    resize();
    syncLabels();
    renderCharacters();
    setupShowcaseScene();
    updateHud();
    showOverlay("idle");
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
  }

  function stop() {
    state.active = false;
    state.phase = "idle";
    document.body.classList.remove("runner-fullscreen-active");
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  }

  window.MedinaRush = { open, stop, startGame, refreshMeta };
})();
