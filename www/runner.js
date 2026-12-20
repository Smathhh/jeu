// ==================== ATLAS RUSH 3D : RUNNER 3D ORIGINAL (AAA MOBILE CASUAL · 60 FPS) ====================
(function () {
  "use strict";

  const BOARD_COST = 100;
  const LANE_X = [-2.55, 0, 2.55];
  const TRAIN_HEIGHT = 2.65;
  const SEG_LEN = 26;
  const NUM_SEGS = 6;
  const PARTICLE_POOL_SIZE = 90;

  // Roster 100 % ORIGINAL (6 personnages uniques avec bonus réel)
  const CHARACTERS = [
    {
      id: "kimo", name: "Kimo", cost: 0,
      perkFr: "Équilibré", perkAr: "متوازن", perkEn: "Balanced",
      skin: 0xe9b48b, jacket: 0x0e9aa7, pants: 0x1d3557, hat: 0xf26430,
      hatType: "cap", shoes: 0xffb703, accent: 0xfff4e0, cssJacket: "#0E9AA7", cssHat: "#F26430", cssSkin: "#E9B48B"
    },
    {
      id: "nora", name: "Nora", cost: 0,
      perkFr: "Aimant +30%", perkAr: "مغناطيس +30%", perkEn: "Magnet +30%",
      skin: 0xf3c3a0, jacket: 0xfff8ec, pants: 0x2a9d8f, hat: 0xe04f33,
      hatType: "beanie", shoes: 0xf4a226, accent: 0xffd166, cssJacket: "#FFF8EC", cssHat: "#E04F33", cssSkin: "#F3C3A0"
    },
    {
      id: "sami", name: "Sami", cost: 250,
      perkFr: "+1 Board/course", perkAr: "+1 لوح مجاني", perkEn: "+1 Free Board",
      skin: 0xa47148, jacket: 0xf26430, pants: 0x243447, hat: 0x1b263b,
      hatType: "afro", shoes: 0x2ec4b6, accent: 0xffd166, cssJacket: "#F26430", cssHat: "#1B263B", cssSkin: "#A47148"
    },
    {
      id: "rayan", name: "Rayan", cost: 500,
      perkFr: "Esquive x1.4", perkAr: "حركة x1.4", perkEn: "Fast Switch",
      skin: 0xe5b895, jacket: 0x14213d, pants: 0x243447, hat: 0x14213d,
      hatType: "hood", shoes: 0xe04f33, accent: 0x2ec4b6, cssJacket: "#14213D", cssHat: "#2EC4B6", cssSkin: "#E5B895"
    },
    {
      id: "maya", name: "Maya", cost: 900,
      perkFr: "Score +25%", perkAr: "نقاط +25%", perkEn: "Score +25%",
      skin: 0xefc29e, jacket: 0xd946ef, pants: 0x1e293b, hat: 0x0ea5e9,
      hatType: "visor", shoes: 0x38bdf8, accent: 0xfde047, cssJacket: "#D946EF", cssHat: "#0EA5E9", cssSkin: "#EFC29E"
    },
    {
      id: "tarik", name: "Tarik", cost: 1500,
      perkFr: "Bouclier + ×2", perkAr: "درع + ×2", perkEn: "Shield + 2×",
      skin: 0xd8a682, jacket: 0x9b2226, pants: 0x14213d, hat: 0xffb703,
      hatType: "crown", shoes: 0xffb703, accent: 0xfef08a, cssJacket: "#9B2226", cssHat: "#FFB703", cssSkin: "#D8A682"
    }
  ];

  // Migration douce d'anciens IDs si présents dans localStorage
  const LEGACY_MAP = { jake: "kimo", tricky: "nora", fresh: "sami", ninja: "rayan", cyber: "maya", king: "tarik" };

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
      readyTitle: "Atlas Rush 3D", readySub: "Surfe sur les toits dorés, réussis tes missions et bats l'IA !",
      pausedTitle: "En pause", pausedSub: "Touchez Reprendre pour continuer la course.",
      winTitle: "Victoire contre l'IA !", loseTitle: "L'IA t'a battu !", crashTitle: "Crash !",
      equipped: "Équipé", select: "Choisir", buyBoard: "+1 Board",
      boardOn: "Hoverboard Zellige !", jetpackOn: "Turbo Jetpack !", sneakersOn: "Baskets Ressort !",
      magnetOn: "Aimant !", multOn: "Score ×2 !", savedBoard: "Board détruit — Sauvé !",
      savedShield: "Bouclier sauvé !", nearMiss: "FRÔLEMENT ! +50", notEnough: "Pas assez de pièces !",
      missionDone: "Mission validée !", setDone: "Série terminée !", multUp: "Multiplicateur",
      missionsHeader: "Missions", seriesLabel: "Série", loading: "Chargement 3D...", aiLabel: "IA"
    },
    ar: {
      start: "ابدأ", resume: "متابعة", restart: "أعد اللعب", menu: "القائمة",
      solo: "فردي صعب", vsAi: "ضد \u2066IA\u2069",
      readyTitle: "أطلس رش \u20663D\u2069", readySub: "اركض فوق القطارات، أكمل المهام واهزم \u2066IA\u2069!",
      pausedTitle: "متوقف مؤقتاً", pausedSub: "اضغط متابعة لمواصلة السباق.",
      winTitle: "فزت على الذكاء الاصطناعي!", loseTitle: "الذكاء الاصطناعي فاز!", crashTitle: "اصطدام!",
      equipped: "مُختار", select: "اختيار", buyBoard: "+1 لوح",
      boardOn: "لوح زليج طائر!", jetpackOn: "جيت باك!", sneakersOn: "حذاء خارق!",
      magnetOn: "مغناطيس!", multOn: "مضاعف ×2!", savedBoard: "اللوح أنقذك!",
      savedShield: "الدرع أنقذك!", nearMiss: "تفادٍ قريب! +50", notEnough: "عملات غير كافية!",
      missionDone: "تمت المهمة!", setDone: "اكتملت السلسلة!", multUp: "المضاعف",
      missionsHeader: "المهام", seriesLabel: "سلسلة", loading: "جاري التحميل...", aiLabel: "IA"
    },
    en: {
      start: "PLAY", resume: "RESUME", restart: "PLAY AGAIN", menu: "← Menu",
      solo: "Extreme Solo", vsAi: "Duel VS AI",
      readyTitle: "Atlas Rush 3D", readySub: "Surf sunlit trams, clear missions & outrun the AI!",
      pausedTitle: "Paused", pausedSub: "Tap Resume to keep running.",
      winTitle: "You beat the AI!", loseTitle: "AI beat you!", crashTitle: "Crash!",
      equipped: "Equipped", select: "Select", buyBoard: "+1 Board",
      boardOn: "Zellige Board!", jetpackOn: "Turbo Jetpack!", sneakersOn: "Spring Sneakers!",
      magnetOn: "Magnet!", multOn: "2× Score!", savedBoard: "Board saved you!",
      savedShield: "Shield saved you!", nearMiss: "NEAR MISS! +50", notEnough: "Not enough coins!",
      missionDone: "Mission Complete!", setDone: "Set Complete!", multUp: "Multiplier",
      missionsHeader: "Missions", seriesLabel: "Set", loading: "Loading 3D...", aiLabel: "AI"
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
  function normalizeCharId(id) {
    const mapped = LEGACY_MAP[id] || id;
    return CHARACTERS.some((c) => c.id === mapped) ? mapped : "kimo";
  }
  function getChar(id) {
    const nid = normalizeCharId(id);
    return CHARACTERS.find((c) => c.id === nid) || CHARACTERS[0];
  }

  function getMeta() {
    if (window.KalimaCloud && window.KalimaCloud.getProgress) {
      const m = window.KalimaCloud.getProgress();
      return {
        ...m,
        selectedChar: normalizeCharId(m.selectedChar),
        unlockedChars: Array.from(new Set(["kimo", "nora", ...(m.unlockedChars || []).map(normalizeCharId)]))
      };
    }
    return { coins: 0, unlockedChars: ["kimo", "nora"], selectedChar: "kimo", hoverboards: 3, runnerBest: 0, runnerAiWins: 0 };
  }
  function mutateMeta(fn) {
    if (window.KalimaCloud && window.KalimaCloud.updateProgress) return window.KalimaCloud.updateProgress(fn);
    const m = getMeta();
    fn(m);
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
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      if (type === "coin") {
        o.type = "triangle"; o.frequency.setValueAtTime(920, now); o.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
        g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o.start(now); o.stop(now + 0.11);
      } else if (type === "jump") {
        o.type = "sine"; o.frequency.setValueAtTime(290, now); o.frequency.exponentialRampToValueAtTime(640, now + 0.11);
        g.gain.setValueAtTime(0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.start(now); o.stop(now + 0.15);
      } else if (type === "roll") {
        o.type = "sawtooth"; o.frequency.setValueAtTime(230, now); o.frequency.exponentialRampToValueAtTime(95, now + 0.12);
        g.gain.setValueAtTime(0.038, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.start(now); o.stop(now + 0.15);
      } else if (type === "near") {
        o.type = "sine"; o.frequency.setValueAtTime(740, now); o.frequency.exponentialRampToValueAtTime(1260, now + 0.1);
        g.gain.setValueAtTime(0.065, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        o.start(now); o.stop(now + 0.14);
      } else if (type === "power") {
        o.type = "triangle"; o.frequency.setValueAtTime(480, now); o.frequency.exponentialRampToValueAtTime(1120, now + 0.22);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        o.start(now); o.stop(now + 0.26);
      } else if (type === "crash") {
        o.type = "square"; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(40, now + 0.35);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        o.start(now); o.stop(now + 0.4);
      } else if (type === "mission" || type === "win") {
        [523, 659, 784, 1046].forEach((f, i) => {
          const ox = audioCtx.createOscillator();
          const gx = audioCtx.createGain();
          ox.type = "triangle"; ox.frequency.setValueAtTime(f, now + i * 0.075);
          gx.gain.setValueAtTime(0.07, now + i * 0.075); gx.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.19);
          ox.connect(gx); gx.connect(audioCtx.destination);
          ox.start(now + i * 0.075); ox.stop(now + i * 0.075 + 0.2);
        });
      }
    } catch (_) {}
  }

  // ==================== SYSTÈME DE PARTICULES POOLÉ (ZERO ALLOCATION PAR FRAME) ====================
  class ParticlePool {
    constructor(scene, textures) {
      this.pool = [];
      this.textures = textures;
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const mat = new THREE.SpriteMaterial({
          map: textures.dustPuff,
          transparent: true,
          opacity: 0,
          depthWrite: false
        });
        const sprite = new THREE.Sprite(mat);
        sprite.visible = false;
        scene.add(sprite);
        this.pool.push({
          sprite,
          active: false,
          life: 0,
          maxLife: 0.5,
          vx: 0, vy: 0, vz: 0,
          gravity: 0,
          startScale: 0.4,
          endScale: 0.9
        });
      }
    }

    spawn(tex, x, y, z, vx, vy, vz, life, startScale, endScale, gravity = 0) {
      const p = this.pool.find((item) => !item.active);
      if (!p) return;
      p.active = true;
      p.life = life;
      p.maxLife = life;
      p.vx = vx; p.vy = vy; p.vz = vz;
      p.gravity = gravity;
      p.startScale = startScale;
      p.endScale = endScale;
      p.sprite.material.map = tex;
      p.sprite.material.opacity = 1;
      p.sprite.position.set(x, y, z);
      p.sprite.scale.set(startScale, startScale, 1);
      p.sprite.visible = true;
    }

    emitDust(x, y, z, count = 4) {
      for (let i = 0; i < count; i++) {
        this.spawn(
          this.textures.dustPuff,
          x + (Math.random() - 0.5) * 0.65,
          y + 0.15 + Math.random() * 0.15,
          z + (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 1.4,
          0.9 + Math.random() * 1.2,
          2.0 + Math.random() * 2.5,
          0.32 + Math.random() * 0.2,
          0.38, 0.95, 0
        );
      }
    }

    emitCoinBurst(x, y, z) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawn(
          this.textures.goldSpark,
          x, y, z,
          Math.cos(a) * 2.8, Math.sin(a) * 2.5 + 1.2, (Math.random() - 0.5) * 1.5,
          0.34, 0.45, 0.08, -6
        );
      }
    }

    emitNearMiss(x, y, z) {
      for (let i = 0; i < 8; i++) {
        this.spawn(
          this.textures.cyanSpark,
          x + (Math.random() - 0.5) * 0.6,
          y + 0.6 + Math.random() * 0.8,
          z,
          (Math.random() - 0.5) * 4.5,
          1.2 + Math.random() * 2.6,
          (Math.random() - 0.5) * 2.0,
          0.38, 0.55, 0.1, -3
        );
      }
    }

    emitCrash(x, y, z) {
      for (let i = 0; i < 14; i++) {
        const isStar = i % 2 === 0;
        this.spawn(
          isStar ? this.textures.dizzyStar : this.textures.dustPuff,
          x, y + 1.0, z,
          (Math.random() - 0.5) * 6.5,
          2.5 + Math.random() * 4.5,
          (Math.random() - 0.5) * 4.0,
          0.62, isStar ? 0.55 : 0.7, isStar ? 0.2 : 1.4, -10
        );
      }
    }

    update(dt) {
      for (const p of this.pool) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          p.sprite.visible = false;
          continue;
        }
        const tNorm = 1 - p.life / p.maxLife;
        p.vy += p.gravity * dt;
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        const sc = p.startScale + (p.endScale - p.startScale) * tNorm;
        p.sprite.scale.set(sc, sc, 1);
        p.sprite.material.opacity = 1 - tNorm;
      }
    }
  }

  // ==================== CONSTRUCTION DES MODÈLES 3D ORIGINAUX ====================
  function buildCharacterMesh(charDef, tex, isAi) {
    const root = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: charDef.skin, roughness: 0.65 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: charDef.jacket, roughness: 0.55 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: charDef.pants, roughness: 0.78 });
    const hatMat = new THREE.MeshStandardMaterial({ color: charDef.hat, roughness: 0.5 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: charDef.shoes, roughness: 0.45 });
    const accentMat = new THREE.MeshStandardMaterial({ color: charDef.accent, roughness: 0.4 });

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Torse + ceinture + sac à dos urbain
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.38), jacketMat);
    torso.position.y = 1.18;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.4), accentMat);
    stripe.position.y = 0.88;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), accentMat);
    pack.position.set(0, 1.22, 0.26);
    bodyPivot.add(torso, stripe, pack);

    // Tête
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 14), skinMat);
    head.position.y = 1.92;
    bodyPivot.add(head);

    if (charDef.hatType === "cap") {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
      cap.position.y = 1.96;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.38), hatMat);
      brim.position.set(0, 1.94, -0.28);
      bodyPivot.add(cap, brim);
    } else if (charDef.hatType === "beanie") {
      const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hatMat);
      beanie.position.y = 1.95;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accentMat);
      pom.position.y = 2.34;
      bodyPivot.add(beanie, pom);
    } else if (charDef.hatType === "afro") {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), hatMat);
      hair.position.set(0, 2.08, 0.02);
      bodyPivot.add(hair);
    } else if (charDef.hatType === "hood") {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 12), hatMat);
      hood.position.y = 1.94;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14), accentMat);
      band.position.y = 2.02;
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.68), accentMat);
      scarf.position.set(0.24, 1.56, 0.38);
      bodyPivot.add(hood, band, scarf);
    } else if (charDef.hatType === "visor") {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
      helm.position.y = 1.95;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.32), accentMat);
      visor.position.set(0, 1.9, -0.26);
      bodyPivot.add(helm, visor);
    } else if (charDef.hatType === "crown") {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.28, 6), hatMat);
      crown.position.y = 2.26;
      bodyPivot.add(crown);
    }

    // Bras articulés
    const armL = new THREE.Group();
    armL.position.set(-0.46, 1.48, 0);
    const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), skinMat);
    armMeshL.position.y = -0.26;
    armL.add(armMeshL);
    const armR = new THREE.Group();
    armR.position.set(0.46, 1.48, 0);
    const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), skinMat);
    armMeshR.position.y = -0.26;
    armR.add(armMeshR);
    bodyPivot.add(armL, armR);

    // Jambes + baskets articulées
    const legL = new THREE.Group();
    legL.position.set(-0.19, 0.78, 0);
    const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), pantsMat);
    legMeshL.position.y = -0.32;
    const shoeMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.44), shoeMat);
    shoeMeshL.position.set(0, -0.68, -0.06);
    legL.add(legMeshL, shoeMeshL);
    const legR = new THREE.Group();
    legR.position.set(0.19, 0.78, 0);
    const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.66, 0.24), pantsMat);
    legMeshR.position.y = -0.32;
    const shoeMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.19, 0.44), shoeMat);
    shoeMeshR.position.set(0, -0.68, -0.06);
    legR.add(legMeshR, shoeMeshR);
    bodyPivot.add(legL, legR);

    // Hoverboard Zellige 3D
    const boardGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.12, 1.9),
      new THREE.MeshStandardMaterial({ map: tex.zelligeBoard, roughness: 0.32, metalness: 0.22 })
    );
    deck.position.y = 0.08;
    boardGroup.add(deck);
    boardGroup.visible = false;
    root.add(boardGroup);

    // Jetpack turbo
    const jetGroup = new THREE.Group();
    const tankGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.68, 10);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.35 });
    const tankL = new THREE.Mesh(tankGeo, tankMat); tankL.position.set(-0.18, 1.2, 0.42);
    const tankR = tankL.clone(); tankR.position.x = 0.18;
    const flameMat = new THREE.SpriteMaterial({ map: tex.flameGlow, transparent: true, depthWrite: false });
    const flameL = new THREE.Sprite(flameMat); flameL.position.set(-0.18, 0.6, 0.42); flameL.scale.set(0.55, 0.9, 1);
    const flameR = new THREE.Sprite(flameMat); flameR.position.set(0.18, 0.6, 0.42); flameR.scale.set(0.55, 0.9, 1);
    jetGroup.add(tankL, tankR, flameL, flameR);
    jetGroup.visible = false;
    bodyPivot.add(jetGroup);

    // Étoiles tournantes au crash
    const dizzyGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.dizzyStar, transparent: true }));
      st.scale.set(0.42, 0.42, 1);
      st.position.set(Math.cos(a) * 0.6, 2.55, Math.sin(a) * 0.6);
      dizzyGroup.add(st);
    }
    dizzyGroup.visible = false;
    root.add(dizzyGroup);

    // Ombre douce de contact (Blob Shadow)
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({ map: tex.blobShadow, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    root.add(shadow);

    // Badge IA
    if (isAi) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.aiBadge, transparent: true }));
      sprite.scale.set(1.05, 0.5, 1);
      sprite.position.set(0, 2.8, 0);
      root.add(sprite);
    }

    root.userData = {
      bodyPivot, armL, armR, legL, legR, shoeMeshL, shoeMeshR,
      boardGroup, jetGroup, flameL, flameR, dizzyGroup, shadow,
      defaultShoe: charDef.shoes
    };
    return root;
  }

  function buildGuardMesh(tex) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
    body.position.y = 1.02;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe9b48b }));
    head.position.y = 1.8;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.72), new THREE.MeshStandardMaterial({ color: 0x14213d }));
    cap.position.y = 2.08;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: tex.blobShadow, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04;
    g.add(body, head, cap, sh);
    return g;
  }

  function buildObstacleMesh(type, len, tex) {
    const g = new THREE.Group();
    if (type === "atlas_tram" || type === "tram_ramp") {
      const mats = [
        new THREE.MeshStandardMaterial({ map: tex.tramSide, roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ map: tex.tramSide, roughness: 0.42 }),
        new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
        new THREE.MeshStandardMaterial({ map: tex.tramFront, roughness: 0.38 }),
        new THREE.MeshStandardMaterial({ map: tex.tramFront, roughness: 0.38 })
      ];
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.1, TRAIN_HEIGHT, len), mats);
      box.position.set(0, TRAIN_HEIGHT / 2, -len / 2);
      g.add(box);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, len), new THREE.MeshStandardMaterial({ color: 0x0e9aa7 }));
      railL.position.set(-0.92, TRAIN_HEIGHT + 0.05, -len / 2);
      const railR = railL.clone(); railR.position.x = 0.92;
      g.add(railL, railR);
    } else if (type === "amber_wagon" || type === "amber_ramp") {
      const mats = [
        new THREE.MeshStandardMaterial({ color: 0xc2593f, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ color: 0xc2593f, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: tex.amberRoof, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0x451a17 }),
        new THREE.MeshStandardMaterial({ color: 0x9b3a24, roughness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x9b3a24, roughness: 0.65 })
      ];
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.12, TRAIN_HEIGHT, len), mats);
      box.position.set(0, TRAIN_HEIGHT / 2, -len / 2);
      g.add(box);
    } else if (type === "quarry_wagon") {
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xa33c33, roughness: 0.7 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.5, len), wallMat); base.position.set(0, 0.75, -len / 2);
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.18, TRAIN_HEIGHT, len), wallMat); wL.position.set(-0.97, TRAIN_HEIGHT / 2, -len / 2);
      const wR = wL.clone(); wR.position.x = 0.97;
      const wF = new THREE.Mesh(new THREE.BoxGeometry(2.12, TRAIN_HEIGHT, 0.2), wallMat); wF.position.set(0, TRAIN_HEIGHT / 2, -0.1);
      const wB = wF.clone(); wB.position.z = -len + 0.1;
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.15, len - 0.5), new THREE.MeshStandardMaterial({ map: tex.quarryCoal, roughness: 0.95 }));
      cargo.position.set(0, 1.9, -len / 2);
      g.add(base, wL, wR, wF, wB, cargo);
    }

    if (type === "tram_ramp" || type === "amber_ramp") {
      const rampLen = 4.6;
      const diag = Math.hypot(rampLen, TRAIN_HEIGHT);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, diag), new THREE.MeshStandardMaterial({ color: 0xf4a226, roughness: 0.4 }));
      ramp.rotation.x = Math.atan2(TRAIN_HEIGHT, rampLen);
      ramp.position.set(0, TRAIN_HEIGHT / 2 - 0.08, rampLen / 2);
      g.add(ramp);
    }
    return g;
  }

  function buildEnvironmentSegment(segIndex, tex) {
    const g = new THREE.Group();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(10.4, SEG_LEN), new THREE.MeshStandardMaterial({ map: tex.trackBed, roughness: 0.92 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -SEG_LEN / 2;
    g.add(ground);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0xe5d5bd, roughness: 0.85 });
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, SEG_LEN), curbMat); curbL.position.set(-5.9, 0.16, -SEG_LEN / 2);
    const curbR = curbL.clone(); curbR.position.x = 5.9;
    g.add(curbL, curbR);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x718096, metalness: 0.72, roughness: 0.28 });
    LANE_X.forEach((lx) => {
      [-0.62, 0.62].forEach((off) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, SEG_LEN), railMat);
        rail.position.set(lx + off, 0.06, -SEG_LEN / 2);
        g.add(rail);
      });
    });

    const roofColors = [0x9b3a24, 0x4b3b34, 0x0f4c5c, 0x7c2d12];
    for (let i = 0; i < 2; i++) {
      const bz = -6.5 - i * 13;
      const hL = 10 + ((segIndex * 3 + i * 5) % 5);
      const hR = 9 + ((segIndex * 5 + i * 2) % 6);
      const bL = new THREE.Mesh(new THREE.BoxGeometry(6.5, hL, 12.6), new THREE.MeshStandardMaterial({ map: tex.facades[(segIndex + i) % tex.facades.length], roughness: 0.8 }));
      bL.position.set(-9.2, hL / 2, bz);
      const rL = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.0, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i) % roofColors.length] }));
      rL.rotation.y = Math.PI / 4; rL.scale.set(0.74, 1, 1.32); rL.position.set(-9.5, hL + 1.45, bz);

      const bR = new THREE.Mesh(new THREE.BoxGeometry(6.5, hR, 12.6), new THREE.MeshStandardMaterial({ map: tex.facades[(segIndex + i + 2) % tex.facades.length], roughness: 0.8 }));
      bR.position.set(9.2, hR / 2, bz);
      const rR = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.0, 4), new THREE.MeshStandardMaterial({ color: roofColors[(segIndex + i + 1) % roofColors.length] }));
      rR.rotation.y = Math.PI / 4; rR.scale.set(0.74, 1, 1.32); rR.position.set(9.5, hR + 1.45, bz);
      g.add(bL, rL, bR, rR);
    }

    // Poteaux & câbles caténaires
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f332c, roughness: 0.8 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x243447 });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.6, 6), poleMat); pL.position.set(-4.35, 3.8, -SEG_LEN / 2);
    const pR = pL.clone(); pR.position.x = 4.35;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.14, 0.14), wireMat); beam.position.set(0, 6.2, -SEG_LEN / 2);
    g.add(pL, pR, beam);
    LANE_X.forEach((lx) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, SEG_LEN), wireMat);
      w.position.set(lx, 5.8, -SEG_LEN / 2);
      g.add(w);
    });

    // Pont arche pierre & feu signalisation
    if (segIndex % 3 === 1) {
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xb58463, roughness: 0.85 });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.2, 3.2), bridgeMat); topBar.position.set(0, 7.2, -SEG_LEN + 3);
      const pillL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.0, 3.2), bridgeMat); pillL.position.set(-5.8, 3.5, -SEG_LEN + 3);
      const pillR = pillL.clone(); pillR.position.x = 5.8;
      g.add(topBar, pillL, pillR);

      const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b })); sigPole.position.set(1.3, 1.8, -8);
      const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 0.35), new THREE.MeshStandardMaterial({ color: 0x111827 })); sigBox.position.set(1.3, 3.8, -8);
      const redLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 })); redLamp.position.set(1.3, 4.08, -7.82);
      const grnLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshBasicMaterial({ color: 0x22c55e })); grnLamp.position.set(1.3, 3.55, -7.82);
      g.add(sigPole, sigBox, redLamp, grnLamp);
    }
    return g;
  }

  // ==================== MOTEUR & BOUCLE 60 FPS ====================
  let renderer = null, scene = null, camera = null, textures = null, particles = null;
  let skylineMesh = null, envSegments = [];
  let playerMesh = null, aiMesh = null, guardMesh = null;
  let activeObstacles = [], activePickups = [];
  let popupTimer = null;

  const state = {
    initialized: false,
    loading: false,
    active: false,
    phase: "idle", // 'idle' | 'playing' | 'paused' | 'gameover'
    mode: "vs_ai",
    difficulty: "extreme",
    rafId: null,
    lastTime: 0,
    worldTime: 0,
    distance: 0,
    lastDistInt: 0,
    score: 0,
    runCoins: 0,
    speed: 30,
    nextSpawnZ: -38,
    guardTimer: 5.5,
    shakeTimer: 0,
    dustTimer: 0,
    toastTimer: 0,
    freeBoardUsed: false,
    lastLaneSwitchTime: 0,
    player: {
      charId: "kimo", lane: 0, targetLane: 0, x: 0, vx: 0, y: 0, vy: 0,
      squash: 1, rollTimer: 0, rollAngle: 0, boardTimer: 0, jetpackTimer: 0,
      sneakersTimer: 0, magnetTimer: 0, multTimer: 0, shield: false, alive: true,
      crashedTimer: 0, runPhase: 0
    },
    ai: {
      charId: "nora", lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      rollTimer: 0, alive: true, distance: 0, score: 0, zOffset: -4.2, runPhase: 1.5, decisionTimer: 0
    }
  };

  let touchStartX = 0, touchStartY = 0, touchHandled = false, lastTapTime = 0;

  function showToast(msg) {
    state.toastTimer = 2.0;
    const el = document.getElementById("runner-toast");
    if (el) { el.textContent = msg; el.classList.remove("hidden"); }
  }

  function showMissionPopup(title, subtitle) {
    const el = document.getElementById("sr-mission-popup");
    const tEl = document.getElementById("sr-mission-popup-title");
    const sEl = document.getElementById("sr-mission-popup-sub");
    if (!el || !tEl || !sEl) return;
    tEl.textContent = title;
    sEl.textContent = subtitle;
    el.classList.remove("hidden");
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => {
      el.classList.remove("show");
      el.classList.add("hidden");
    }, 3100);
  }

  function hookMissionCallbacks() {
    if (!window.AtlasMissions) return;
    window.AtlasMissions.onMissionComplete = (m) => {
      const l = getLang();
      const lbl = l === "ar" ? m.labelAr : l === "en" ? m.labelEn : m.labelFr;
      showMissionPopup(`🏆 ${t("missionDone")}`, lbl);
      playSfx("mission");
      renderMissionsPanel();
    };
    window.AtlasMissions.onSetComplete = ({ newMultiplier }) => {
      showMissionPopup(`🔥 ${t("setDone")}`, `${t("multUp")} → x${newMultiplier} !`);
      playSfx("win");
      renderMissionsPanel();
      updateHud();
    };
  }

  function renderMissionsPanel() {
    const listEl = document.getElementById("runner-missions-list");
    const headEl = document.getElementById("runner-missions-header");
    if (!listEl || !window.AtlasMissions) return;
    const ms = window.AtlasMissions.getState();
    const l = getLang();
    if (headEl) {
      headEl.textContent = `🎯 ${t("missionsHeader")} · ${t("seriesLabel")} #${ms.setIndex} · x${ms.multiplier}`;
    }
    listEl.innerHTML = ms.missions.map((m) => {
      const lbl = l === "ar" ? m.labelAr : l === "en" ? m.labelEn : m.labelFr;
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      return `<div class="sr-mission-row ${m.completed ? "done" : ""}">
        <div class="sr-mission-top">
          <span>${m.completed ? "✅ " : ""}${lbl}</span>
          <strong>${m.progress}/${m.target}</strong>
        </div>
        <div class="sr-mission-bar"><span style="width:${pct}%"></span></div>
      </div>`;
    }).join("");
  }

  async function initThreeAsync() {
    if (state.initialized) return true;
    if (state.loading) return false;
    const canvas = document.getElementById("runner-canvas");
    if (!canvas || !window.THREE || !window.AtlasAssets) return false;
    state.loading = true;

    const loader = document.getElementById("sr-loader");
    const fill = document.getElementById("sr-loader-fill");
    if (loader) loader.classList.remove("hidden");

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    textures = await window.AtlasAssets.loadAll(renderer, (pct) => {
      if (fill) fill.style.width = `${pct}%`;
    });

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xffd7a8, 52, 130);

    // Couche Parallax 1 : Sky Dome chaud golden-hour
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(140, 24, 16),
      new THREE.MeshBasicMaterial({ map: textures.skyDome, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // Couche Parallax 2 : Skyline lointaine (0.08× vitesse)
    skylineMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 32),
      new THREE.MeshBasicMaterial({ map: textures.skylineFar, transparent: true, fog: false, depthWrite: false })
    );
    skylineMesh.position.set(0, 12, -108);
    scene.add(skylineMesh);

    camera = new THREE.PerspectiveCamera(60, 1, 0.2, 160);
    camera.position.set(0, 5.2, 7.6);

    // Lumière chaude dorée (directionnelle + hémisphère)
    scene.add(new THREE.HemisphereLight(0xfff4d6, 0x7a5442, 0.98));
    const sun = new THREE.DirectionalLight(0xfff0c2, 1.05);
    sun.position.set(18, 30, 16);
    scene.add(sun);

    particles = new ParticlePool(scene, textures);

    envSegments = [];
    for (let i = 0; i < NUM_SEGS; i++) {
      const seg = buildEnvironmentSegment(i, textures);
      seg.position.z = -i * SEG_LEN + SEG_LEN * 0.5;
      scene.add(seg);
      envSegments.push(seg);
    }

    guardMesh = buildGuardMesh(textures);
    guardMesh.position.set(0, 0, 4.5);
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
    playerMesh = buildCharacterMesh(getChar(state.player.charId), textures, false);
    scene.add(playerMesh);
    aiMesh = buildCharacterMesh(getChar(state.ai.charId), textures, true);
    aiMesh.visible = state.mode === "vs_ai";
    scene.add(aiMesh);
  }

  function spawnObstacle(type, lane, z, len, moveSpeed = 0) {
    let mesh, height = TRAIN_HEIGHT, rampLen = 0;
    if (type === "barrier_low") {
      height = 0.95;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.74, 0.35), new THREE.MeshStandardMaterial({ map: textures.barrierLow, roughness: 0.5 }));
      mesh.position.set(LANE_X[lane + 1], 0.56, z);
    } else if (type === "barrier_high") {
      height = 2.4;
      mesh = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.85, 0.28), new THREE.MeshStandardMaterial({ map: textures.gateHigh, roughness: 0.45 }));
      bar.position.y = 1.9;
      const lP = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.18), new THREE.MeshStandardMaterial({ color: 0x14213d })); lP.position.set(-0.98, 1.2, 0);
      const rP = lP.clone(); rP.position.x = 0.98;
      mesh.add(bar, lP, rP);
      mesh.position.set(LANE_X[lane + 1], 0, z);
    } else {
      rampLen = (type === "tram_ramp" || type === "amber_ramp") ? 4.6 : 0;
      mesh = buildObstacleMesh(type, len, textures);
      mesh.position.set(LANE_X[lane + 1], 0, z);
    }
    scene.add(mesh);
    activeObstacles.push({ type, lane, z, len, rampLen, height, moveSpeed, mesh, nearMissed: false });
  }

  function spawnPickup(kind, lane, y, z) {
    let mesh;
    if (kind === "coin") {
      const geo = new THREE.CylinderGeometry(0.42, 0.42, 0.11, 16);
      geo.rotateX(Math.PI / 2);
      mesh = new THREE.Mesh(geo, [
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.65, roughness: 0.25 }),
        new THREE.MeshStandardMaterial({ map: textures.coinFace, metalness: 0.45, roughness: 0.28 }),
        new THREE.MeshStandardMaterial({ map: textures.coinFace, metalness: 0.45, roughness: 0.28 })
      ]);
    } else {
      const colorMap = { jetpack: 0xf97316, sneakers: 0x10b981, magnet: 0xef4444, mult: 0xa855f7 };
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.48, 0),
        new THREE.MeshStandardMaterial({ color: colorMap[kind] || 0x0e9aa7, emissive: colorMap[kind] || 0x0e9aa7, emissiveIntensity: 0.4 })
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
        spawnObstacle("amber_ramp", lane, baseZ, 14, 0);
        for (let i = 0; i < 4; i++) spawnPickup("coin", lane, TRAIN_HEIGHT + 0.65, baseZ - 2 - i * 2.8);
      } else if (r < 0.44) {
        spawnObstacle("quarry_wagon", lane, baseZ, 12, 0);
      } else if (r < 0.68) {
        const moving = cfg.movingTrains && Math.random() < 0.38;
        spawnObstacle("atlas_tram", lane, baseZ, 14, moving ? 10 : 0);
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

  function setupShowcaseScene() {
    clearDynamicObjects();
    const meta = getMeta();
    state.player.charId = getChar(meta.selectedChar).id;
    state.player.lane = 0; state.player.targetLane = 0; state.player.x = 0; state.player.y = TRAIN_HEIGHT;
    state.player.vx = 0; state.player.squash = 1; state.player.boardTimer = 99; state.player.rollTimer = 0; state.player.crashedTimer = 0;
    state.ai.charId = CHARACTERS.find((c) => c.id !== state.player.charId).id;
    state.ai.alive = false;
    rebuildAvatars();

    spawnObstacle("amber_wagon", 0, 5, 16, 0);
    spawnObstacle("atlas_tram", -1, 1, 16, 0);
    spawnObstacle("quarry_wagon", 1, -11, 13, 0);
    spawnObstacle("atlas_tram", 0, -20, 14, 0);
    spawnObstacle("amber_ramp", -1, -24, 14, 0);
    for (let i = 0; i < 4; i++) spawnPickup("coin", -1, 3.6 + i * 0.25, -4 - i * 3.0);
    for (let i = 0; i < 4; i++) spawnPickup("coin", 0, 3.6 + i * 0.15, -20 - i * 3.0);

    guardMesh.visible = false;
    updateCharacterPose(playerMesh, state.player, true, 0, true);
    camera.position.set(0.15, 6.2, 7.6);
    camera.lookAt(0, 1.35, -10);
  }

  function resetPlayState() {
    clearDynamicObjects();
    const cfg = DIFFICULTIES[state.difficulty];
    const sel = getChar(getMeta().selectedChar);
    const rival = CHARACTERS.find((c) => c.id !== sel.id);

    state.worldTime = 0; state.distance = 0; state.lastDistInt = 0; state.score = 0; state.runCoins = 0;
    state.speed = cfg.baseSpeed; state.nextSpawnZ = -34; state.guardTimer = 5.5;
    state.shakeTimer = 0; state.dustTimer = 0; state.toastTimer = 0; state.freeBoardUsed = false;

    state.player = {
      charId: sel.id, lane: 0, targetLane: 0, x: 0, vx: 0, y: 0, vy: 0, squash: 1,
      rollTimer: 0, rollAngle: 0, boardTimer: 0, jetpackTimer: 0, sneakersTimer: 0,
      magnetTimer: 0, multTimer: 0, shield: sel.id === "tarik", alive: true, crashedTimer: 0, runPhase: 0
    };
    state.ai = {
      charId: rival.id, lane: 1, targetLane: 1, x: LANE_X[2], y: 0, vy: 0,
      rollTimer: 0, alive: state.mode === "vs_ai", distance: 0, score: 0, zOffset: -4.2, runPhase: 1.5, decisionTimer: 0
    };

    rebuildAvatars();
    guardMesh.visible = true;
    for (let z = -34; z > -120; z -= 26) spawnWaveAt(z);
    state.nextSpawnZ = -125;

    if (window.AtlasMissions) {
      window.AtlasMissions.startRun();
      renderMissionsPanel();
    }
  }

  function getFloorHeight(x, z, curY) {
    let floor = 0;
    for (const o of activeObstacles) {
      if (o.type === "barrier_low" || o.type === "barrier_high") continue;
      if (Math.abs(LANE_X[o.lane + 1] - x) > 1.25) continue;
      const frontZ = o.z + o.rampLen, backZ = o.z - o.len;
      if (z <= frontZ && z >= backZ) {
        if (o.rampLen > 0 && z >= o.z) {
          floor = Math.max(floor, Math.max(0, Math.min(1, (frontZ - z) / o.rampLen)) * o.height);
        } else if (curY >= o.height - 0.65) {
          floor = Math.max(floor, o.height);
        }
      }
    }
    return floor;
  }

  function updateCharacterPose(mesh, ent, onBoard, dt, isShowcase = false) {
    if (!mesh) return;
    const ud = mesh.userData;
    mesh.position.set(ent.x, ent.y, ent.zOffset || 0);

    // Ombre douce dynamique calée sur le sol / toit du train
    const fl = isShowcase ? ent.y : getFloorHeight(ent.x, ent.zOffset || 0, ent.y);
    const heightDiff = Math.max(0, ent.y - fl);
    ud.shadow.position.y = -heightDiff + 0.05;
    const sc = Math.max(0.45, 1.0 - heightDiff * 0.14);
    ud.shadow.scale.set(sc, sc, 1);
    ud.shadow.material.opacity = Math.max(0.2, 0.9 - heightDiff * 0.16);

    // Spring squash & stretch
    ent.squash = (ent.squash || 1) + (1 - (ent.squash || 1)) * Math.min(1, dt * 10);
    const invSq = 1 / Math.sqrt(Math.max(0.7, ent.squash));
    ud.bodyPivot.scale.set(invSq, ent.squash, invSq);

    ud.boardGroup.visible = onBoard && ent.alive !== false;
    ud.jetGroup.visible = Boolean(ent.jetpackTimer > 0);
    ud.dizzyGroup.visible = Boolean(ent.crashedTimer > 0);
    if (ent.crashedTimer > 0) {
      ud.dizzyGroup.rotation.y += dt * 4.5;
      ud.bodyPivot.rotation.x = -0.65;
      ud.bodyPivot.rotation.z = 0.25;
      ud.bodyPivot.position.y = 0.15;
      return;
    }

    if (ent.jetpackTimer > 0) {
      const f = 0.8 + Math.random() * 0.6;
      ud.flameL.scale.set(0.55, f, 1);
      ud.flameR.scale.set(0.55, f, 1);
    }

    const shoeCol = ent.sneakersTimer > 0 ? 0x10b981 : ud.defaultShoe;
    ud.shoeMeshL.material.color.setHex(shoeCol);
    ud.shoeMeshR.material.color.setHex(shoeCol);

    const laneTilt = (ent.x - LANE_X[ent.targetLane + 1]) * 0.14;
    mesh.rotation.z = laneTilt;

    if (ent.rollTimer > 0) {
      // Roulade complète 360° !
      ent.rollAngle = (ent.rollAngle || 0) - dt * 11;
      ud.bodyPivot.rotation.x = ent.rollAngle;
      ud.bodyPivot.position.y = -0.22;
      ud.armL.rotation.x = -1.1; ud.armR.rotation.x = -1.1;
      ud.legL.rotation.x = 1.0; ud.legR.rotation.x = 1.0;
    } else if (onBoard) {
      ent.rollAngle = 0;
      ud.bodyPivot.rotation.x = 0.1;
      ud.bodyPivot.rotation.y = 0.35;
      ud.bodyPivot.position.y = 0;
      ud.armL.rotation.z = 1.2; ud.armR.rotation.z = -1.2;
      ud.armL.rotation.x = 0.12; ud.armR.rotation.x = -0.12;
      ud.legL.rotation.x = -0.16; ud.legR.rotation.x = 0.2;
    } else if (ent.y > fl + 0.35 && !ent.jetpackTimer) {
      // Animation de saut dynamique
      ent.rollAngle = 0;
      ud.bodyPivot.rotation.y = 0;
      ud.bodyPivot.rotation.x = 0.18;
      ud.bodyPivot.position.y = 0;
      ud.armL.rotation.z = 0.45; ud.armR.rotation.z = -0.45;
      ud.armL.rotation.x = -0.7; ud.armR.rotation.x = -0.7;
      ud.legL.rotation.x = -0.55; ud.legR.rotation.x = 0.35;
    } else {
      // Course énergique
      ent.rollAngle = 0;
      ud.bodyPivot.rotation.y = 0;
      ud.bodyPivot.rotation.x = 0.1;
      ud.bodyPivot.position.y = Math.abs(Math.sin(ent.runPhase * 2)) * 0.12;
      const swing = Math.sin(ent.runPhase * 2) * 0.88;
      ud.armL.rotation.z = 0.14; ud.armR.rotation.z = -0.14;
      ud.armL.rotation.x = swing; ud.armR.rotation.x = -swing;
      ud.legL.rotation.x = -swing; ud.legR.rotation.x = swing;
    }
  }

  // ==================== CONTRÔLES ====================
  function moveLeft() {
    if (state.phase === "playing" && state.player.targetLane > -1) {
      state.player.targetLane -= 1;
      state.lastLaneSwitchTime = state.worldTime;
      if (window.AtlasMissions) window.AtlasMissions.record("lane_changes", 1);
    }
  }
  function moveRight() {
    if (state.phase === "playing" && state.player.targetLane < 1) {
      state.player.targetLane += 1;
      state.lastLaneSwitchTime = state.worldTime;
      if (window.AtlasMissions) window.AtlasMissions.record("lane_changes", 1);
    }
  }
  function doJump() {
    if (state.phase !== "playing") return;
    const floor = getFloorHeight(state.player.x, 0, state.player.y);
    if (state.player.y <= floor + 0.18 && state.player.jetpackTimer <= 0) {
      state.player.vy = state.player.sneakersTimer > 0 ? 19.5 : 14.2;
      state.player.squash = 1.24;
      state.player.rollTimer = 0;
      particles.emitDust(state.player.x, floor, 0, 5);
      playSfx("jump");
      if (window.AtlasMissions) window.AtlasMissions.record("jumps", 1);
    }
  }
  function doRoll() {
    if (state.phase !== "playing" || state.player.jetpackTimer > 0) return;
    if (state.player.y > 0.25) state.player.vy = -24;
    state.player.rollTimer = 0.62;
    state.player.squash = 0.78;
    particles.emitDust(state.player.x, getFloorHeight(state.player.x, 0, state.player.y), 0, 5);
    playSfx("roll");
    if (window.AtlasMissions) window.AtlasMissions.record("rolls", 1);
  }
  function activateHoverboard() {
    if (state.phase !== "playing" || state.player.boardTimer > 0) return;
    if (state.player.charId === "sami" && !state.freeBoardUsed) {
      state.freeBoardUsed = true;
      state.player.boardTimer = 12;
      playSfx("power"); showToast("🛹 " + t("boardOn"));
      if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
      updateHud(); return;
    }
    const meta = getMeta();
    if (meta.hoverboards <= 0) { showToast("🛹 0!"); return; }
    mutateMeta((m) => { m.hoverboards = Math.max(0, m.hoverboards - 1); });
    state.player.boardTimer = 12;
    playSfx("power"); showToast("🛹 " + t("boardOn"));
    if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
    updateHud();
  }

  function stepPlaying(dt) {
    const cfg = DIFFICULTIES[state.difficulty];
    const p = state.player;
    const ch = getChar(p.charId);
    state.worldTime += dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.guardTimer > 0) state.guardTimer = Math.max(0, state.guardTimer - dt);
    if (state.toastTimer > 0) {
      state.toastTimer = Math.max(0, state.toastTimer - dt);
      if (state.toastTimer === 0) document.getElementById("runner-toast")?.classList.add("hidden");
    }

    const speed = Math.min(cfg.maxSpeed, cfg.baseSpeed + state.worldTime * cfg.accel) * (p.jetpackTimer > 0 ? 1.45 : 1.0);
    state.speed = speed;
    const dz = speed * dt;
    const missionMult = window.AtlasMissions ? window.AtlasMissions.getMultiplier() : 1;
    const mult = missionMult * (p.multTimer > 0 ? 2 : 1) * (ch.id === "maya" ? 1.25 : 1);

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
    if (p.jetpackTimer > 0) p.jetpackTimer = Math.max(0, p.jetpackTimer - dt);
    if (p.sneakersTimer > 0) p.sneakersTimer = Math.max(0, p.sneakersTimer - dt);
    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    if (p.multTimer > 0) p.multTimer = Math.max(0, p.multTimer - dt);
    if (p.rollTimer > 0) p.rollTimer = Math.max(0, p.rollTimer - dt);

    // Défilement parallax multi-couches
    if (skylineMesh) {
      textures.skylineFar.offset.x = (state.worldTime * 0.015) % 1;
    }
    envSegments.forEach((seg) => {
      seg.position.z += dz;
      if (seg.position.z > SEG_LEN * 1.5) seg.position.z -= NUM_SEGS * SEG_LEN;
    });

    // Transition de voie élastique amortie (spring)
    const targetX = LANE_X[p.targetLane + 1];
    const stiffness = ch.id === "rayan" ? 260 : 185;
    const damping = ch.id === "rayan" ? 26 : 22;
    const ax = (targetX - p.x) * stiffness - p.vx * damping;
    p.vx += ax * dt;
    p.x += p.vx * dt;

    if (p.jetpackTimer > 0) {
      p.y += (5.0 - p.y) * Math.min(1, dt * 8);
      p.vy = 0;
    } else {
      const floor = getFloorHeight(p.x, 0, p.y);
      const wasAirborne = p.y > floor + 0.15;
      if (p.y > floor || p.vy > 0) {
        p.vy -= 38 * dt;
        p.y += p.vy * dt;
        if (p.y <= floor) {
          p.y = floor;
          if (wasAirborne && p.vy < -6) {
            p.squash = 0.78;
            particles.emitDust(p.x, floor, 0, 6);
          }
          p.vy = 0;
        }
      } else {
        p.y = floor;
        // Poussière de course rythmée
        state.dustTimer -= dt;
        if (state.dustTimer <= 0) {
          state.dustTimer = 0.14;
          particles.emitDust(p.x, floor, 0.25, 1);
        }
      }
    }
    p.runPhase += dt * speed * 0.42;

    // Obstacles & détection Near-Miss !
    for (const o of activeObstacles) {
      o.z += dz + o.moveSpeed * dt;
      o.mesh.position.z = o.z;
      if (!o.nearMissed && o.z > 0.2 && o.z < 1.6 && state.worldTime - state.lastLaneSwitchTime < 0.7) {
        const dx = Math.abs(LANE_X[o.lane + 1] - p.x);
        if (dx > 1.15 && dx < 2.95) {
          o.nearMissed = true;
          state.score += 50 * mult;
          particles.emitNearMiss(p.x, p.y + 0.4, 0);
          showToast(t("nearMiss"));
          playSfx("near");
          if (window.AtlasMissions) window.AtlasMissions.record("near_miss", 1);
        }
      }
    }
    activeObstacles = activeObstacles.filter((o) => {
      if (o.z - o.len > 14) { scene.remove(o.mesh); return false; }
      return true;
    });

    // Pièces & power-ups
    for (const pk of activePickups) {
      pk.z += dz;
      pk.mesh.rotation.y += dt * (pk.kind === "coin" ? 4.2 : 3.0);
      if (pk.kind === "coin" && !pk.collected && p.magnetTimer > 0 && pk.z > -20 && pk.z < 2) {
        pk.mesh.position.x += (p.x - pk.mesh.position.x) * Math.min(1, dt * 11);
        pk.mesh.position.y += (p.y + 0.9 - pk.mesh.position.y) * Math.min(1, dt * 11);
      }
      pk.mesh.position.z = pk.z;
      if (!pk.collected && Math.abs(pk.z) < 1.35 && Math.abs(pk.mesh.position.x - p.x) < 1.25 && Math.abs(pk.mesh.position.y - (p.y + 1.0)) < 1.45) {
        pk.collected = true;
        pk.mesh.visible = false;
        if (pk.kind === "coin") {
          const val = ch.id === "tarik" ? 2 : 1;
          state.runCoins += val;
          state.score += 18 * mult;
          particles.emitCoinBurst(pk.mesh.position.x, pk.mesh.position.y, 0);
          playSfx("coin");
          if (window.AtlasMissions) window.AtlasMissions.record("coins", val);
        } else {
          if (window.AtlasMissions) window.AtlasMissions.record("powerups", 1);
          playSfx("power");
          if (pk.kind === "jetpack") {
            p.jetpackTimer = 5.5; showToast("🚀 " + t("jetpackOn"));
            for (let i = 0; i < 14; i++) spawnPickup("coin", (i % 3) - 1, 5.1, -14 - i * 3.0);
          } else if (pk.kind === "sneakers") { p.sneakersTimer = 9; showToast("👟 " + t("sneakersOn")); }
          else if (pk.kind === "magnet") { p.magnetTimer = ch.id === "nora" ? 9.8 : 7.5; showToast("🧲 " + t("magnetOn")); }
          else if (pk.kind === "mult") { p.multTimer = 8; showToast("⭐ " + t("multOn")); }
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

    // Collisions
    if (p.jetpackTimer <= 0) {
      for (const o of activeObstacles) {
        if (Math.abs(LANE_X[o.lane + 1] - p.x) > 1.05) continue;
        if (o.z > -0.5 && o.z - o.len < 0.5) {
          if (o.type === "barrier_low" && p.y > 0.65) continue;
          if (o.type === "barrier_high" && p.rollTimer > 0.05) continue;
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
      if (ai.rollTimer > 0) ai.rollTimer = Math.max(0, ai.rollTimer - dt);

      ai.decisionTimer -= dt;
      if (ai.decisionTimer <= 0) {
        ai.decisionTimer = 0.06;
        const imminent = activeObstacles.find((o) => o.lane === ai.targetLane && o.z < ai.zOffset - 0.5 && o.z > ai.zOffset - 12);
        if (imminent && Math.random() < cfg.aiEvasion) {
          if (imminent.type === "barrier_low" && ai.y <= aiFloor + 0.1) ai.vy = 13.8;
          else if (imminent.type === "barrier_high") ai.rollTimer = 0.6;
          else if (imminent.type !== "amber_ramp" && imminent.type !== "tram_ramp") {
            const safe = [-1, 0, 1].find((l) => l !== ai.targetLane && !activeObstacles.some((o) => o.lane === l && o.z < ai.zOffset + 1 && o.z - o.len > ai.zOffset - 14));
            if (safe !== undefined) ai.targetLane = safe;
          }
        }
      }
      updateCharacterPose(aiMesh, ai, false, dt);
      if (ai.distance >= cfg.targetDist) finishGame(state.score >= ai.score ? "win" : "lose");
    }

    guardMesh.visible = state.guardTimer > 0;
    if (guardMesh.visible) guardMesh.position.set(p.x * 0.85, 0, 3.2 + (5.5 - state.guardTimer) * 0.7);

    updateCharacterPose(playerMesh, p, p.boardTimer > 0, dt);
    particles.update(dt);

    const shake = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.48 * state.shakeTimer : 0;
    camera.position.set(p.x * 0.55 + shake, 5.1 + p.y * 0.72 + shake, 7.2);
    camera.lookAt(p.x * 0.4, 2.0 + p.y * 0.55, -18);

    if (state.mode === "vs_ai" && state.distance >= cfg.targetDist) {
      finishGame(!state.ai.alive || state.score >= state.ai.score ? "win" : "lose");
    }
  }

  function handleImpact() {
    const p = state.player;
    if (p.boardTimer > 0) {
      p.boardTimer = 0; state.shakeTimer = 0.35; state.guardTimer = 4.5;
      particles.emitCrash(p.x, p.y, 0);
      activeObstacles = activeObstacles.filter((o) => { if (o.z > -15 && o.z - o.len < 4) { scene.remove(o.mesh); return false; } return true; });
      showToast("🛹 " + t("savedBoard")); playSfx("power");
      return false;
    }
    if (p.shield) {
      p.shield = false; state.shakeTimer = 0.3; state.guardTimer = 4.5;
      particles.emitNearMiss(p.x, p.y, 0);
      activeObstacles = activeObstacles.filter((o) => { if (o.z > -15 && o.z - o.len < 4) { scene.remove(o.mesh); return false; } return true; });
      showToast("🛡️ " + t("savedShield")); playSfx("roll");
      return false;
    }
    p.alive = false;
    p.crashedTimer = 2.0;
    state.shakeTimer = 0.55;
    particles.emitCrash(p.x, p.y, 0);
    updateCharacterPose(playerMesh, p, false, 0.016);
    playSfx("crash");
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
    renderMissionsPanel();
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
    } else if (state.phase === "gameover") {
      particles.update(dt);
      if (state.player.crashedTimer > 0 && playerMesh) {
        playerMesh.userData.dizzyGroup.rotation.y += dt * 4.5;
      }
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    } else if (state.phase === "idle") {
      state.worldTime += dt;
      activePickups.forEach((pk) => { pk.mesh.rotation.y += dt * 2.5; });
      if (playerMesh) playerMesh.userData.bodyPivot.position.y = Math.sin(state.worldTime * 3) * 0.06;
      camera.position.x = Math.sin(state.worldTime * 0.45) * 0.28;
      camera.lookAt(0, 1.35, -10);
    }

    renderer.render(scene, camera);
    state.rafId = requestAnimationFrame(loop);
  }

  function updateHud() {
    const meta = getMeta();
    const ch = getChar(state.player.charId);
    const baseMult = window.AtlasMissions ? window.AtlasMissions.getMultiplier() : 1;
    const totalMult = baseMult * (state.player.multTimer > 0 ? 2 : 1) * (ch.id === "maya" ? 1.25 : 1);
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("runner-score-val", String(Math.floor(state.score)).padStart(5, "0"));
    set("runner-coins-val", state.runCoins);
    set("runner-mult-val", `x${Math.round(totalMult * 10) / 10}`);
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
          mutateMeta((m) => { m.selectedChar = ch.id; }); playSfx("coin");
        } else if (cur.coins >= ch.cost) {
          mutateMeta((m) => { m.coins -= ch.cost; m.unlockedChars.push(ch.id); m.selectedChar = ch.id; }); playSfx("win");
        } else { showToast(t("notEnough")); return; }
        state.player.charId = ch.id;
        rebuildAvatars();
        updateCharacterPose(playerMesh, state.player, state.phase === "idle", 0, state.phase === "idle");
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
    renderMissionsPanel();

    if (outcome === "idle") {
      title.textContent = t("readyTitle"); desc.textContent = t("readySub"); btn.textContent = "▶ " + t("start");
    } else if (outcome === "paused") {
      title.textContent = t("pausedTitle"); desc.textContent = t("pausedSub"); btn.textContent = "▶ " + t("resume");
    } else if (outcome === "win") {
      title.textContent = "🏆 " + t("winTitle"); desc.textContent = `${Math.floor(state.score)} pts · +${state.runCoins} 🪙`; btn.textContent = "↻ " + t("restart");
    } else if (outcome === "lose") {
      title.textContent = "🤖 " + t("loseTitle"); desc.textContent = `${Math.floor(state.score)} pts · ${t("aiLabel")} ${Math.floor(state.ai.score)} pts`; btn.textContent = "↻ " + t("restart");
    } else {
      title.textContent = "💥 " + t("crashTitle"); desc.textContent = `${Math.floor(state.score)} pts · ${Math.floor(state.distance)}m · +${state.runCoins} 🪙`; btn.textContent = "↻ " + t("restart");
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
        state.phase = "playing"; state.lastTime = 0;
        document.getElementById("runner-overlay")?.classList.add("hidden");
        document.getElementById("runner-btn-board")?.classList.remove("hidden");
      } else startGame();
    });
    document.getElementById("runner-btn-pause")?.addEventListener("click", () => {
      if (state.phase === "playing") { state.phase = "paused"; showOverlay("paused"); }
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
      const dx = e.touches[0].clientX - touchStartX, dy = e.touches[0].clientY - touchStartY;
      if (Math.hypot(dx, dy) < 20) return;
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
      else if (e.key === "Escape" && state.phase === "playing") { state.phase = "paused"; showOverlay("paused"); }
    });
    window.addEventListener("resize", () => { if (state.active) resize(); });
  }

  function startGame() {
    if (!state.initialized) return;
    resetPlayState();
    state.phase = "playing"; state.lastTime = 0;
    document.getElementById("runner-overlay")?.classList.add("hidden");
    document.getElementById("runner-btn-board")?.classList.remove("hidden");
    updateHud();
  }

  function refreshMeta() {
    if (!state.initialized) return;
    renderCharacters();
    renderMissionsPanel();
    updateHud();
  }

  async function open() {
    document.body.classList.add("runner-fullscreen-active");
    const ok = await initThreeAsync();
    if (!ok) return;
    state.active = true; state.phase = "idle"; state.lastTime = 0;
    resize(); syncLabels(); renderCharacters(); renderMissionsPanel();
    setupShowcaseScene(); updateHud(); showOverlay("idle");
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
  }

  function stop() {
    state.active = false; state.phase = "idle";
    document.body.classList.remove("runner-fullscreen-active");
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  }

  window.MedinaRush = { open, stop, startGame, refreshMeta };
})();
