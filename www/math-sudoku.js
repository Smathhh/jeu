// ==================== CROSSMATH PRO : MOTS CROISÉS MATHÉMATIQUES (+ − × ÷) & DUEL VS IA ====================
(function (root) {
  "use strict";

  const STAGE_KEY = "kalimaplay_crossmath_stage";

  // 56 niveaux aux noms inspirants (Maroc & Merveilles du monde)
  const STAGE_NAMES = [
    "The Grand Canyon", "Chefchaouen", "Atlas Summit", "Sahara Dunes", "Ouzoud Falls", "Aït Benhaddou", "Essaouira Breeze", "Merzouga Stars",
    "Toubkal Peak", "Dades Valley", "Todgha Gorge", "Volubilis Ruins", "Fes Medina", "Marrakech Soul", "Rabat Coast", "Tangier Bay",
    "Agadir Sunset", "Ifrane Pines", "Dakhla Lagoon", "Legzira Arch", "Kyoto Temple", "Machu Picchu", "Petra Rose", "Santorini Blue",
    "Amalfi Cliffs", "Bali Terraces", "Banff Lakes", "Cappadocia Sky", "Reykjavik Lights", "Patagonia Wind", "Yosemite Valley", "Fjord Echo",
    "Cairo Pyramids", "Luxor Gold", "Wadi Rum", "Zanzibar Tide", "Kilimanjaro", "Victoria Falls", "Serengeti Dawn", "Table Mountain",
    "Alhambra Arch", "Lisbon Hills", "Cinque Terre", "Dolomites Crest", "Swiss Glacier", "Lofoten Drift", "Skye Mist", "Meteora Towers",
    "Mount Fuji", "Zhangjiajie", "Ha Long Bay", "Angkor Dawn", "Hampi Stones", "Bagan Horizon", "Milford Sound", "Aurora Crown"
  ];

  const DIFF_CFG = {
    hard: {
      key: "hard",
      targetEqs: 7,
      minEqs: 5,
      minBlanks: 8,
      maxBlanks: 12,
      maxNum: 15,
      maxProd: 96,
      maxMistakes: 5,
      hints: 3,
      aiRaceIntervalMs: 4200,
      opWeights: [
        ["+", 0.25],
        ["−", 0.28],
        ["×", 0.26],
        ["÷", 0.21]
      ],
      labelFr: "Difficile",
      labelAr: "صعب",
      labelEn: "Hard"
    },
    extreme: {
      key: "extreme",
      targetEqs: 10,
      minEqs: 7,
      minBlanks: 12,
      maxBlanks: 17,
      maxNum: 24,
      maxProd: 180,
      maxMistakes: 4,
      hints: 2,
      aiRaceIntervalMs: 3200,
      opWeights: [
        ["+", 0.16],
        ["−", 0.27],
        ["×", 0.32],
        ["÷", 0.25]
      ],
      labelFr: "Très Difficile",
      labelAr: "صعب جداً",
      labelEn: "Extreme"
    },
    nightmare: {
      key: "nightmare",
      targetEqs: 13,
      minEqs: 9,
      minBlanks: 16,
      maxBlanks: 23,
      maxNum: 36,
      maxProd: 320,
      maxMistakes: 3,
      hints: 1,
      aiRaceIntervalMs: 2300,
      opWeights: [
        ["+", 0.10],
        ["−", 0.25],
        ["×", 0.36],
        ["÷", 0.29]
      ],
      labelFr: "Cauchemar",
      labelAr: "كابوس",
      labelEn: "Nightmare"
    }
  };

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function pickOp(cfg) {
    let r = Math.random();
    for (const [op, w] of cfg.opWeights) {
      r -= w;
      if (r <= 0) return op;
    }
    return "×";
  }

  function evalOp(a, op, b) {
    if (op === "+") return a + b;
    if (op === "−") return a - b;
    if (op === "×") return a * b;
    if (op === "÷") return b !== 0 && a % b === 0 ? a / b : NaN;
    return NaN;
  }

  function opSymbol(op) {
    if (op === "÷") return "/";
    return op;
  }

  // Génère un triplet [A, op, B, C] entier strictement positif qui respecte une valeur imposée `fixedVal` à `slot` (0=A, 1=B, 2=C)
  function solveTripleWithAnchor(fixedVal, slot, cfg) {
    const ops = shuffle([pickOp(cfg), pickOp(cfg), "×", "÷", "−", "+"]);
    const maxVal = Math.max(cfg.maxNum * 2, 48);

    for (const op of ops) {
      for (let attempt = 0; attempt < 18; attempt++) {
        let a = 0, b = 0, c = 0;
        if (op === "+") {
          if (slot === 0) {
            a = fixedVal;
            b = randInt(1, cfg.maxNum);
            c = a + b;
          } else if (slot === 1) {
            b = fixedVal;
            a = randInt(1, cfg.maxNum);
            c = a + b;
          } else {
            if (fixedVal < 2) continue;
            c = fixedVal;
            a = randInt(1, Math.min(c - 1, cfg.maxNum));
            b = c - a;
          }
          if (a >= 1 && b >= 1 && c >= 2 && c <= Math.max(cfg.maxNum * 2.5, 90)) return [a, op, b, c];
        } else if (op === "−") {
          if (slot === 0) {
            if (fixedVal < 2) continue;
            a = fixedVal;
            b = randInt(1, Math.min(a - 1, cfg.maxNum));
            c = a - b;
          } else if (slot === 1) {
            b = fixedVal;
            c = randInt(1, cfg.maxNum);
            a = b + c;
          } else {
            c = fixedVal;
            b = randInt(1, cfg.maxNum);
            a = b + c;
          }
          if (a >= 2 && b >= 1 && c >= 1 && a <= Math.max(cfg.maxNum * 2.5, 90)) return [a, op, b, c];
        } else if (op === "×") {
          if (slot === 0) {
            if (fixedVal < 2) continue;
            a = fixedVal;
            const bMax = Math.max(2, Math.floor(cfg.maxProd / a));
            if (bMax < 2) continue;
            b = randInt(2, Math.min(bMax, 14));
            c = a * b;
          } else if (slot === 1) {
            if (fixedVal < 2) continue;
            b = fixedVal;
            const aMax = Math.max(2, Math.floor(cfg.maxProd / b));
            if (aMax < 2) continue;
            a = randInt(2, Math.min(aMax, 14));
            c = a * b;
          } else {
            if (fixedVal < 4) continue;
            c = fixedVal;
            const divs = [];
            for (let d = 2; d <= Math.floor(Math.sqrt(c)); d++) {
              if (c % d === 0 && c / d <= 36) divs.push(d);
            }
            if (!divs.length) continue;
            const d = divs[Math.floor(Math.random() * divs.length)];
            if (Math.random() < 0.5) { a = d; b = c / d; } else { b = d; a = c / d; }
          }
          if (a >= 2 && b >= 2 && c >= 4 && c <= cfg.maxProd) return [a, op, b, c];
        } else if (op === "÷") {
          if (slot === 0) {
            if (fixedVal < 4) continue;
            a = fixedVal;
            const divs = [];
            for (let d = 2; d <= Math.floor(a / 2); d++) {
              if (a % d === 0 && a / d >= 1 && a / d <= maxVal) divs.push(d);
            }
            if (!divs.length) continue;
            b = divs[Math.floor(Math.random() * divs.length)];
            c = a / b;
          } else if (slot === 1) {
            if (fixedVal < 2 || fixedVal > 14) continue;
            b = fixedVal;
            const qMax = Math.max(2, Math.min(14, Math.floor(cfg.maxProd / b)));
            c = randInt(2, qMax);
            a = b * c;
          } else {
            if (fixedVal < 1) continue;
            c = fixedVal;
            const dMax = Math.max(2, Math.min(12, Math.floor(cfg.maxProd / c)));
            if (dMax < 2) continue;
            b = randInt(2, dMax);
            a = b * c;
          }
          if (a >= 2 && b >= 2 && c >= 1 && a <= cfg.maxProd && a % b === 0 && a / b === c) return [a, op, b, c];
        }
      }
    }
    return null;
  }

  function makeSeedTriple(cfg) {
    for (let i = 0; i < 40; i++) {
      const a = randInt(2, Math.min(cfg.maxNum, 15));
      const t = solveTripleWithAnchor(a, 0, cfg);
      if (t) return t;
    }
    return [7, "×", 5, 35];
  }

  function key(r, c) {
    return `${r},${c}`;
  }

  // Générateur constructif de mots croisés mathématiques (Crossmath) garanti 100% cohérent
  function buildSingleCrossmath(cfg) {
    const MAX_DIM = 13; // Grille de travail avant recadrage (indices pairs = nombres, impairs = opérateurs)
    const cells = new Map(); // "r,c" -> { r, c, kind: 'num'|'op'|'eq', value, eqIds: [] }
    const equations = [];

    function canPlace(coords, triple, dir) {
      // Vérifier qu'aucune case hors-limites, aucun conflit de valeur, et aucune collision latérale illégale
      const [a, op, b, c] = triple;
      const spec = [
        { r: coords[0][0], c: coords[0][1], kind: "num", val: a },
        { r: coords[1][0], c: coords[1][1], kind: "op", val: op },
        { r: coords[2][0], c: coords[2][1], kind: "num", val: b },
        { r: coords[3][0], c: coords[3][1], kind: "eq", val: "=" },
        { r: coords[4][0], c: coords[4][1], kind: "num", val: c }
      ];

      // Garder le puzzle compact (largeur max 9 colonnes = 2 équations en largeur sur mobile)
      let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
      cells.forEach((cell) => {
        if (cell.r < minR) minR = cell.r;
        if (cell.r > maxR) maxR = cell.r;
        if (cell.c < minC) minC = cell.c;
        if (cell.c > maxC) maxC = cell.c;
      });
      for (const s of spec) {
        if (s.r < minR) minR = s.r;
        if (s.r > maxR) maxR = s.r;
        if (s.c < minC) minC = s.c;
        if (s.c > maxC) maxC = s.c;
      }
      if (maxC - minC > 8) return false; // Max 9 colonnes -> ultra lisible sur 390px !
      if (maxR - minR > MAX_DIM - 1) return false;

      let sharedNums = 0;
      for (let i = 0; i < 5; i++) {
        const s = spec[i];
        if (s.r < 0 || s.c < 0) return false;
        const ex = cells.get(key(s.r, s.c));
        if (ex) {
          if (s.kind !== "num" || ex.kind !== "num" || ex.value !== s.val) return false;
          // Interdire 2 équations parallèles qui se chevauchent sur la même ligne
          if (ex.dirs && ex.dirs.has(dir)) return false;
          sharedNums++;
        } else {
          // Pour un opérateur/égal ou nouvelle case nombre, éviter de coller perpendiculairement à un opérateur voisin
          const perp = dir === "H" ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
          if (s.kind !== "num") {
            for (const [dr, dc] of perp) {
              if (cells.has(key(s.r + dr, s.c + dc))) return false;
            }
          } else {
            // Vérifier qu'on ne touche pas accidentellement un autre nombre sans opérateur entre eux
            for (const [dr, dc] of perp) {
              if (cells.has(key(s.r + dr, s.c + dc))) return false;
            }
          }
        }
      }
      // Vérifier les bouts (avant A et après C) pour éviter 2 nombres collés bout à bout
      const dr = dir === "H" ? 0 : 1;
      const dc = dir === "H" ? 1 : 0;
      if (cells.has(key(coords[0][0] - dr, coords[0][1] - dc))) return false;
      if (cells.has(key(coords[4][0] + dr, coords[4][1] + dc))) return false;

      return equations.length === 0 ? true : sharedNums === 1;
    }

    function placeEquation(coords, triple, dir) {
      const [a, op, b, c] = triple;
      const eqId = equations.length;
      const spec = [
        { r: coords[0][0], c: coords[0][1], kind: "num", val: a },
        { r: coords[1][0], c: coords[1][1], kind: "op", val: op },
        { r: coords[2][0], c: coords[2][1], kind: "num", val: b },
        { r: coords[3][0], c: coords[3][1], kind: "eq", val: "=" },
        { r: coords[4][0], c: coords[4][1], kind: "num", val: c }
      ];
      for (const s of spec) {
        const k = key(s.r, s.c);
        let cell = cells.get(k);
        if (!cell) {
          cell = { r: s.r, c: s.c, kind: s.kind, value: s.val, eqIds: [], dirs: new Set() };
          cells.set(k, cell);
        }
        cell.eqIds.push(eqId);
        cell.dirs.add(dir);
      }
      equations.push({
        id: eqId,
        dir,
        aCoord: coords[0],
        opCoord: coords[1],
        bCoord: coords[2],
        eqCoord: coords[3],
        cCoord: coords[4],
        op,
        a,
        b,
        c
      });
    }

    function eqCoordsFromAnchor(ar, ac, slot, dir) {
      const offset = slot * 2; // slot 0 -> 0, slot 1 -> 2, slot 2 -> 4
      const sr = dir === "H" ? ar : ar - offset;
      const sc = dir === "H" ? ac - offset : ac;
      const dr = dir === "H" ? 0 : 1;
      const dc = dir === "H" ? 1 : 0;
      return [0, 1, 2, 3, 4].map((i) => [sr + i * dr, sc + i * dc]);
    }

    // 1. Placer la première équation horizontale au centre
    const seed = makeSeedTriple(cfg);
    placeEquation(eqCoordsFromAnchor(4, 2, 0, "H"), seed, "H");

    // 2. Étendre en croisant des nombres existants (H <-> V)
    let attempts = 0;
    while (equations.length < cfg.targetEqs && attempts < 260) {
      attempts++;
      const numCells = [];
      cells.forEach((cell) => {
        if (cell.kind === "num" && cell.dirs.size === 1) numCells.push(cell);
      });
      if (!numCells.length) break;
      const anchor = numCells[Math.floor(Math.random() * numCells.length)];
      const newDir = anchor.dirs.has("H") ? "V" : "H";
      const slots = shuffle([0, 1, 2]);
      let placed = false;

      for (const slot of slots) {
        const coords = eqCoordsFromAnchor(anchor.r, anchor.c, slot, newDir);
        const triple = solveTripleWithAnchor(anchor.value, slot, cfg);
        if (!triple) continue;
        if (canPlace(coords, triple, newDir)) {
          placeEquation(coords, triple, newDir);
          placed = true;
          break;
        }
      }
      if (!placed) continue;
    }

    if (equations.length < cfg.minEqs) return null;

    // 3. Recadrer la bounding box à partir de (0, 0)
    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    cells.forEach((cell) => {
      if (cell.r < minR) minR = cell.r;
      if (cell.r > maxR) maxR = cell.r;
      if (cell.c < minC) minC = cell.c;
      if (cell.c > maxC) maxC = cell.c;
    });

    const rows = maxR - minR + 1;
    const cols = maxC - minC + 1;
    const finalCells = [];
    const cellMap = new Map();

    cells.forEach((cell) => {
      const nc = {
        r: cell.r - minR,
        c: cell.c - minC,
        kind: cell.kind,
        value: cell.value,
        eqIds: cell.eqIds.slice(),
        hidden: false
      };
      finalCells.push(nc);
      cellMap.set(key(nc.r, nc.c), nc);
    });

    const finalEqs = equations.map((eq) => ({
      id: eq.id,
      dir: eq.dir,
      aKey: key(eq.aCoord[0] - minR, eq.aCoord[1] - minC),
      opKey: key(eq.opCoord[0] - minR, eq.opCoord[1] - minC),
      bKey: key(eq.bCoord[0] - minR, eq.bCoord[1] - minC),
      cKey: key(eq.cCoord[0] - minR, eq.cCoord[1] - minC),
      op: eq.op,
      a: eq.a,
      b: eq.b,
      c: eq.c
    }));

    // 4. Masquer des cases de façon difficile MAIS sans ambiguïté commutative
    const numCandidates = shuffle(finalCells.filter((c) => c.kind === "num"));
    const targetBlanks = Math.min(
      cfg.maxBlanks,
      Math.max(cfg.minBlanks, Math.round(numCandidates.length * 0.56))
    );

    let hiddenCount = 0;
    for (const cand of numCandidates) {
      if (hiddenCount >= targetBlanks) break;
      // Tester si masquer cette case viole une règle de lisibilité
      let ok = true;
      for (const eid of cand.eqIds) {
        const eq = finalEqs[eid];
        const aCell = cellMap.get(eq.aKey);
        const bCell = cellMap.get(eq.bKey);
        const cCell = cellMap.get(eq.cKey);
        const ck = key(cand.r, cand.c);
        const aH = aCell.hidden || eq.aKey === ck;
        const bH = bCell.hidden || eq.bKey === ck;
        const cH = cCell.hidden || eq.cKey === ck;
        const totalH = (aH ? 1 : 0) + (bH ? 1 : 0) + (cH ? 1 : 0);

        // Éviter de masquer les 3 cases d'une même équation sur Hard/Extreme
        if (totalH === 3 && cfg.key !== "nightmare") {
          ok = false;
          break;
        }
        // Règle anti-ambiguïté : sur + ou ×, ne jamais masquer A et B en même temps si aucun n'est une intersection
        if ((eq.op === "+" || eq.op === "×") && aH && bH) {
          if (aCell.eqIds.length < 2 && bCell.eqIds.length < 2) {
            ok = false;
            break;
          }
        }
      }
      if (!ok) continue;
      cand.hidden = true;
      hiddenCount++;
    }

    // S'assurer que chaque équation a au moins 1 case à deviner si possible
    for (const eq of finalEqs) {
      const aCell = cellMap.get(eq.aKey);
      const bCell = cellMap.get(eq.bKey);
      const cCell = cellMap.get(eq.cKey);
      if (!aCell.hidden && !bCell.hidden && !cCell.hidden && hiddenCount < cfg.maxBlanks + 2) {
        cCell.hidden = true;
        hiddenCount++;
      }
    }

    if (hiddenCount < cfg.minBlanks - 2) return null;

    // 5. Construire la réserve exacte des tuiles (trayTiles)
    const trayTiles = shuffle(
      finalCells
        .filter((c) => c.hidden)
        .map((c, idx) => ({ id: `t_${idx}`, value: c.value, used: false }))
    );

    return {
      difficulty: cfg.key,
      rows,
      cols,
      maxMistakes: cfg.maxMistakes,
      hintsAllowed: cfg.hints,
      cells: finalCells,
      equations: finalEqs,
      trayTiles
    };
  }

  function generateCrossmath(difficulty = "extreme") {
    const cfg = DIFF_CFG[difficulty] || DIFF_CFG.extreme;
    for (let i = 0; i < 60; i++) {
      const p = buildSingleCrossmath(cfg);
      if (p) return p;
    }
    return buildSingleCrossmath(DIFF_CFG.hard);
  }

  // Export Node.js pour tests automatisés
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { generateCrossmath };
  }
  if (typeof document === "undefined") {
    return;
  }

  // ==================== INTERFACE CROSSMATH TACTILE ====================
  const UI_TEXT = {
    fr: {
      solo: "Solo",
      race: "Course IA",
      duel: "Duel IA",
      mistakes: "Erreurs",
      completed: "Terminés",
      you: "Vous",
      ai: "IA",
      turnYou: "À vous de placer un nombre !",
      turnAi: "L'IA analyse les équations...",
      aiSolved: "IA résout",
      eqBonus: "Équation réussie ! +200",
      pickSlot: "Touchez une case vide, puis choisissez un nombre en bas.",
      winTitle: "Bravo ! Grille résolue",
      loseTitle: "L'IA a gagné cette manche",
      overTitle: "Trop d'erreurs !",
      nextStage: "Niveau suivant",
      replay: "Rejouer",
      paused: "En pause — appuyez pour reprendre",
      resume: "Reprendre",
      noHints: "Plus d'indices !",
      allClear: "Toutes les équations sont justes !"
    },
    ar: {
      solo: "فردي",
      race: "سباق IA",
      duel: "مبارزة IA",
      mistakes: "الأخطاء",
      completed: "مكتمل",
      you: "أنت",
      ai: "IA",
      turnYou: "دورك! اختر خانة ثم رقماً.",
      turnAi: "الذكاء الاصطناعي يفكر...",
      aiSolved: "IA يحل",
      eqBonus: "معادلة صحيحة! +200",
      pickSlot: "اضغط على خانة فارغة ثم اختر الرقم المناسب من الأسفل.",
      winTitle: "ممتاز! حللت الشبكة",
      loseTitle: "الذكاء الاصطناعي فاز!",
      overTitle: "أخطاء كثيرة!",
      nextStage: "المستوى التالي",
      replay: "أعد اللعب",
      paused: "متوقف مؤقتاً",
      resume: "متابعة",
      noHints: "انتهت التلميحات!",
      allClear: "جميع المعادلات صحيحة!"
    },
    en: {
      solo: "Solo",
      race: "Race AI",
      duel: "Duel AI",
      mistakes: "Mistakes",
      completed: "Completed",
      you: "You",
      ai: "AI",
      turnYou: "Your turn — place a tile!",
      turnAi: "AI is solving...",
      aiSolved: "AI solved",
      eqBonus: "Equation solved! +200",
      pickSlot: "Tap an empty tile, then pick a number below.",
      winTitle: "Puzzle Solved!",
      loseTitle: "AI won this round",
      overTitle: "Too many mistakes!",
      nextStage: "Next Stage",
      replay: "Play Again",
      paused: "Paused — tap to resume",
      resume: "Resume",
      noHints: "No hints left!",
      allClear: "Every equation is valid!"
    }
  };

  function getLang() {
    const l = document.documentElement.getAttribute("lang");
    return UI_TEXT[l] ? l : "fr";
  }
  function t(k) {
    return UI_TEXT[getLang()][k] || UI_TEXT.fr[k] || k;
  }
  function diffLabel(k) {
    const cfg = DIFF_CFG[k] || DIFF_CFG.extreme;
    const l = getLang();
    return l === "ar" ? cfg.labelAr : l === "en" ? cfg.labelEn : cfg.labelFr;
  }

  // Audio léger
  let audioCtx = null;
  function playSfx(kind) {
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
      o.connect(g);
      g.connect(audioCtx.destination);
      if (kind === "ok") {
        o.type = "triangle";
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(790, now + 0.08);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        o.start(now);
        o.stop(now + 0.12);
      } else if (kind === "eq") {
        o.type = "triangle";
        o.frequency.setValueAtTime(660, now);
        o.frequency.exponentialRampToValueAtTime(1120, now + 0.16);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o.start(now);
        o.stop(now + 0.25);
      } else if (kind === "err") {
        o.type = "square";
        o.frequency.setValueAtTime(165, now);
        o.frequency.exponentialRampToValueAtTime(105, now + 0.16);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        o.start(now);
        o.stop(now + 0.2);
      } else if (kind === "ai") {
        o.type = "sine";
        o.frequency.setValueAtTime(360, now);
        o.frequency.exponentialRampToValueAtTime(300, now + 0.09);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        o.start(now);
        o.stop(now + 0.12);
      }
    } catch (_) {}
  }

  function getStageIndex() {
    return Math.min(STAGE_NAMES.length - 1, parseInt(localStorage.getItem(STAGE_KEY) || "0", 10) || 0);
  }
  function advanceStage() {
    const next = Math.min(STAGE_NAMES.length - 1, getStageIndex() + 1);
    localStorage.setItem(STAGE_KEY, String(next));
  }

  const state = {
    initialized: false,
    mode: "race_ai", // 'solo' | 'race_ai' | 'duel_ai'
    difficulty: "extreme",
    puzzle: null,
    cellMap: new Map(),
    filled: new Map(), // "r,c" -> { value, owner: 'player'|'ai'|'hint', tileId }
    aiFilled: new Set(), // pour le mode race_ai
    tray: [],
    sortAsc: true,
    selectedKey: null,
    history: [], // pour Undo [{ cellKey, tileId }]
    hintsLeft: 2,
    playerScore: 0,
    aiScore: 0,
    mistakes: 0,
    turn: "player",
    elapsedSec: 0,
    paused: false,
    finished: false,
    justSolvedKeys: new Set(),
    timerId: null,
    aiTimerId: null,
    aiTurnTimeout: null,
    statusText: ""
  };

  function clearTimers() {
    if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
    if (state.aiTimerId) { clearInterval(state.aiTimerId); state.aiTimerId = null; }
    if (state.aiTurnTimeout) { clearTimeout(state.aiTurnTimeout); state.aiTurnTimeout = null; }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function hiddenCells() {
    return state.puzzle ? state.puzzle.cells.filter((c) => c.hidden) : [];
  }

  function getCellCurrentValue(k) {
    const c = state.cellMap.get(k);
    if (!c || c.kind !== "num") return null;
    if (!c.hidden) return c.value;
    const f = state.filled.get(k);
    return f ? f.value : null;
  }

  function isEqSolved(eq, aiMode = false) {
    const valOf = (k) => {
      const c = state.cellMap.get(k);
      if (!c.hidden) return c.value;
      if (aiMode) return state.aiFilled.has(k) ? c.value : null;
      const f = state.filled.get(k);
      return f ? f.value : null;
    };
    const a = valOf(eq.aKey), b = valOf(eq.bKey), cc = valOf(eq.cKey);
    if (a === null || b === null || cc === null) return false;
    return evalOp(a, eq.op, b) === cc;
  }

  function allBlanksSolved() {
    return hiddenCells().every((c) => state.filled.has(key(c.r, c.c)));
  }

  function selectNextEmpty(preferEqIds = []) {
    // Chercher d'abord dans les équations liées à la case courante
    for (const eid of preferEqIds) {
      const eq = state.puzzle.equations[eid];
      if (!eq) continue;
      for (const k of [eq.aKey, eq.bKey, eq.cKey]) {
        const c = state.cellMap.get(k);
        if (c && c.hidden && !state.filled.has(k)) {
          state.selectedKey = k;
          return;
        }
      }
    }
    const next = hiddenCells().find((c) => !state.filled.has(key(c.r, c.c)));
    state.selectedKey = next ? key(next.r, next.c) : null;
  }

  function startTimers() {
    clearTimers();
    state.timerId = setInterval(() => {
      if (state.finished || state.paused) return;
      state.elapsedSec += 1;
      const el = document.getElementById("ms-timer-val");
      if (el) el.textContent = formatTime(state.elapsedSec);
    }, 1000);

    if (state.mode === "race_ai") {
      const cfg = DIFF_CFG[state.difficulty];
      state.aiTimerId = setInterval(() => {
        if (state.finished || state.paused) return;
        const remaining = hiddenCells().filter((c) => !state.aiFilled.has(key(c.r, c.c)));
        if (!remaining.length) return;
        // L'IA choisit une équation presque finie pour aller plus vite
        remaining.sort((c1, c2) => {
          const score = (cell) =>
            Math.min(
              ...cell.eqIds.map((eid) => {
                const eq = state.puzzle.equations[eid];
                return [eq.aKey, eq.bKey, eq.cKey].filter((k) => {
                  const cc = state.cellMap.get(k);
                  return cc.hidden && !state.aiFilled.has(k);
                }).length;
              })
            );
          return score(c1) - score(c2);
        });
        const pick = remaining[0];
        const pk = key(pick.r, pick.c);
        state.aiFilled.add(pk);
        state.aiScore += 100;
        const eq = state.puzzle.equations[pick.eqIds[0]];
        if (isEqSolved(eq, true)) {
          state.aiScore += 200;
          state.statusText = `🤖 ${t("aiSolved")} ${eq.a} ${opSymbol(eq.op)} ${eq.b} = ${eq.c}`;
        } else {
          state.statusText = `🤖 ${t("aiSolved")} (${state.aiFilled.size}/${hiddenCells().length})`;
        }
        updateHud();
        if (state.aiFilled.size >= hiddenCells().length) {
          finishGame("ai_win");
        }
      }, cfg.aiRaceIntervalMs);
    }
  }

  function finishGame(result) {
    state.finished = true;
    clearTimers();
    const won = result === "player_win";
    if (won) advanceStage();
    if (window.KalimaCloud && window.KalimaCloud.recordSudokuResult) {
      window.KalimaCloud.recordSudokuResult({ won, score: state.playerScore });
    }
    const banner = document.getElementById("ms-result-banner");
    const titleEl = document.getElementById("ms-result-title");
    const descEl = document.getElementById("ms-result-desc");
    const replayBtn = document.getElementById("ms-btn-replay");
    if (banner && titleEl && descEl) {
      banner.classList.remove("hidden");
      if (result === "player_win") titleEl.textContent = "🏆 " + t("winTitle");
      else if (result === "ai_win") titleEl.textContent = "🤖 " + t("loseTitle");
      else titleEl.textContent = "💥 " + t("overTitle");
      descEl.textContent =
        state.mode === "solo"
          ? `${t("you")}: ${state.playerScore} pts • ${formatTime(state.elapsedSec)}`
          : `${t("you")}: ${state.playerScore} pts  VS  ${t("ai")}: ${state.aiScore} pts • ${formatTime(state.elapsedSec)}`;
      if (replayBtn) replayBtn.textContent = won ? "▶ " + t("nextStage") : "↻ " + t("replay");
    }
    updateHud();
  }

  function triggerAiDuelTurn() {
    if (state.finished || state.mode !== "duel_ai") return;
    state.turn = "ai";
    state.statusText = `🤖 ${t("turnAi")}`;
    updateHud();

    state.aiTurnTimeout = setTimeout(() => {
      if (state.finished || state.mode !== "duel_ai") return;
      const empties = hiddenCells().filter((c) => !state.filled.has(key(c.r, c.c)));
      if (!empties.length) {
        finishGame(state.playerScore >= state.aiScore ? "player_win" : "ai_win");
        return;
      }
      // Stratégique : l'IA préfère fermer une équation pour voler le bonus +200 !
      empties.sort((c1, c2) => {
        const rem = (cell) =>
          Math.min(
            ...cell.eqIds.map((eid) => {
              const eq = state.puzzle.equations[eid];
              return [eq.aKey, eq.bKey, eq.cKey].filter((k) => {
                const cc = state.cellMap.get(k);
                return cc.hidden && !state.filled.has(k);
              }).length;
            })
          );
        return rem(c1) - rem(c2);
      });
      const target = empties[0];
      const tk = key(target.r, target.c);
      const tile = state.tray.find((tr) => !tr.used && tr.value === target.value);
      if (tile) tile.used = true;
      state.filled.set(tk, { value: target.value, owner: "ai", tileId: tile ? tile.id : null });

      let bonus = 0;
      state.justSolvedKeys.clear();
      target.eqIds.forEach((eid) => {
        const eq = state.puzzle.equations[eid];
        if (isEqSolved(eq, false)) {
          bonus += 200;
          [eq.aKey, eq.opKey, eq.bKey, eq.cKey].forEach((k) => state.justSolvedKeys.add(k));
        }
      });
      state.aiScore += 100 + bonus;
      state.statusText = `🤖 ${t("aiSolved")} ${target.value}${bonus ? " (+200)" : ""}`;
      playSfx("ai");

      if (allBlanksSolved()) {
        renderBoard();
        renderTray();
        finishGame(state.playerScore >= state.aiScore ? "player_win" : "ai_win");
        return;
      }
      selectNextEmpty(target.eqIds);
      state.turn = "player";
      renderBoard();
      renderTray();
      updateHud();
    }, 650);
  }

  function handleTrayPick(tileId) {
    if (state.finished || state.paused) return;
    if (state.mode === "duel_ai" && state.turn !== "player") return;
    if (!state.selectedKey) return;
    const cell = state.cellMap.get(state.selectedKey);
    if (!cell || !cell.hidden || state.filled.has(state.selectedKey)) return;
    const tile = state.tray.find((tr) => tr.id === tileId && !tr.used);
    if (!tile) return;

    // Vérifier si la tuile est juste pour cette case (ou valide toutes les équations touchées si complètes)
    if (tile.value === cell.value) {
      tile.used = true;
      state.filled.set(state.selectedKey, { value: tile.value, owner: "player", tileId: tile.id });
      state.history.push({ cellKey: state.selectedKey, tileId: tile.id });

      let eqBonus = 0;
      state.justSolvedKeys.clear();
      cell.eqIds.forEach((eid) => {
        const eq = state.puzzle.equations[eid];
        if (isEqSolved(eq, false)) {
          eqBonus += 200;
          [eq.aKey, eq.opKey, eq.bKey, eq.cKey].forEach((k) => state.justSolvedKeys.add(k));
        }
      });
      state.playerScore += 100 + eqBonus;
      if (eqBonus > 0) {
        state.statusText = `✨ ${t("eqBonus")}`;
        playSfx("eq");
      } else {
        playSfx("ok");
      }

      if (allBlanksSolved()) {
        renderBoard();
        renderTray();
        finishGame(state.mode === "duel_ai" && state.aiScore > state.playerScore ? "ai_win" : "player_win");
        return;
      }

      selectNextEmpty(cell.eqIds);
      renderBoard();
      renderTray();
      updateHud();

      if (state.mode === "duel_ai") {
        triggerAiDuelTurn();
      }
    } else {
      // Erreur : secouer la case & incrémenter les erreurs
      state.mistakes += 1;
      playSfx("err");
      const el = document.querySelector(`.cm-cell[data-key="${state.selectedKey}"]`);
      if (el) {
        el.classList.remove("cm-shake");
        void el.offsetWidth;
        el.classList.add("cm-shake");
      }
      updateHud();
      if (state.mistakes >= state.puzzle.maxMistakes) {
        finishGame("gameover");
        return;
      }
      if (state.mode === "duel_ai") {
        triggerAiDuelTurn();
      }
    }
  }

  function handleUndo() {
    if (state.finished || state.paused || state.mode === "duel_ai") return;
    const last = state.history.pop();
    if (!last) return;
    state.filled.delete(last.cellKey);
    const tile = state.tray.find((tr) => tr.id === last.tileId);
    if (tile) tile.used = false;
    state.selectedKey = last.cellKey;
    state.playerScore = Math.max(0, state.playerScore - 100);
    renderBoard();
    renderTray();
    updateHud();
  }

  function handleSort() {
    state.sortAsc = !state.sortAsc;
    state.tray.sort((a, b) => (state.sortAsc ? a.value - b.value : b.value - a.value));
    renderTray();
  }

  function handleHint() {
    if (state.finished || state.paused) return;
    if (state.mode === "duel_ai" && state.turn !== "player") return;
    if (state.hintsLeft <= 0) {
      state.statusText = t("noHints");
      updateHud();
      return;
    }
    let tk = state.selectedKey;
    if (!tk || !state.cellMap.get(tk)?.hidden || state.filled.has(tk)) {
      const next = hiddenCells().find((c) => !state.filled.has(key(c.r, c.c)));
      if (!next) return;
      tk = key(next.r, next.c);
    }
    const cell = state.cellMap.get(tk);
    const tile = state.tray.find((tr) => !tr.used && tr.value === cell.value);
    if (tile) tile.used = true;
    state.filled.set(tk, { value: cell.value, owner: "hint", tileId: tile ? tile.id : null });
    state.hintsLeft -= 1;
    playSfx("eq");

    if (allBlanksSolved()) {
      renderBoard();
      renderTray();
      finishGame(state.mode === "duel_ai" && state.aiScore > state.playerScore ? "ai_win" : "player_win");
      return;
    }
    selectNextEmpty(cell.eqIds);
    renderBoard();
    renderTray();
    updateHud();
  }

  function togglePause() {
    if (state.finished) return;
    state.paused = !state.paused;
    const ov = document.getElementById("ms-pause-overlay");
    if (ov) ov.classList.toggle("hidden", !state.paused);
    const btn = document.getElementById("ms-btn-pause");
    if (btn) btn.setAttribute("aria-pressed", String(state.paused));
    updateHud();
  }

  function renderEquationBanner() {
    const el = document.getElementById("ms-eq-banner");
    if (!el || !state.puzzle || !state.selectedKey) {
      if (el) el.textContent = t("pickSlot");
      return;
    }
    const cell = state.cellMap.get(state.selectedKey);
    if (!cell || !cell.eqIds.length) {
      el.textContent = t("pickSlot");
      return;
    }
    const eq = state.puzzle.equations[cell.eqIds[0]];
    const disp = (k) => {
      const v = getCellCurrentValue(k);
      return v === null ? "?" : String(v);
    };
    const arrow = eq.dir === "H" ? "→" : "↓";
    el.innerHTML = `<span class="cm-eq-dir">${arrow}</span> <strong>${disp(eq.aKey)}</strong> ${opSymbol(eq.op)} <strong>${disp(eq.bKey)}</strong> = <strong>${disp(eq.cKey)}</strong>`;
  }

  function renderBoard() {
    const boardEl = document.getElementById("ms-board");
    if (!boardEl || !state.puzzle) return;
    const { rows, cols } = state.puzzle;
    boardEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

    // Mettre en évidence les équations de la case sélectionnée
    const activeEqKeys = new Set();
    if (state.selectedKey) {
      const selCell = state.cellMap.get(state.selectedKey);
      if (selCell) {
        selCell.eqIds.forEach((eid) => {
          const eq = state.puzzle.equations[eid];
          [eq.aKey, eq.opKey, eq.bKey, eq.cKey].forEach((k) => activeEqKeys.add(k));
        });
      }
    }

    const html = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = key(r, c);
        const cell = state.cellMap.get(k);
        if (!cell) {
          html.push(`<div class="cm-spacer" aria-hidden="true"></div>`);
          continue;
        }
        if (cell.kind === "op" || cell.kind === "eq") {
          const cls = ["cm-cell", "cm-tile-op"];
          if (state.justSolvedKeys.has(k)) cls.push("cm-just-solved");
          if (activeEqKeys.has(k)) cls.push("cm-eq-active");
          html.push(`<div class="${cls.join(" ")}">${cell.kind === "op" ? opSymbol(cell.value) : "="}</div>`);
        } else if (!cell.hidden) {
          const cls = ["cm-cell", "cm-tile-fixed"];
          if (state.justSolvedKeys.has(k)) cls.push("cm-just-solved");
          if (activeEqKeys.has(k)) cls.push("cm-eq-active");
          html.push(`<div class="${cls.join(" ")}">${cell.value}</div>`);
        } else {
          const placed = state.filled.get(k);
          const isSel = state.selectedKey === k;
          const cls = ["cm-cell"];
          if (placed) {
            cls.push(placed.owner === "ai" ? "cm-tile-ai" : "cm-tile-player");
          } else {
            cls.push("cm-tile-empty");
          }
          if (isSel) cls.push("cm-selected");
          if (activeEqKeys.has(k) && !isSel) cls.push("cm-eq-active");
          if (state.justSolvedKeys.has(k)) cls.push("cm-just-solved");
          html.push(
            `<button type="button" class="${cls.join(" ")}" data-key="${k}" aria-label="${placed ? placed.value : "empty"}">${placed ? placed.value : ""}</button>`
          );
        }
      }
    }
    boardEl.innerHTML = html.join("");

    boardEl.querySelectorAll("button.cm-cell").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.paused || state.finished) return;
        const k = btn.dataset.key;
        if (state.filled.has(k) && state.mode !== "duel_ai") {
          // Taper une case placée par le joueur la renvoie dans le plateau
          const placed = state.filled.get(k);
          if (placed.owner === "player" && placed.tileId) {
            state.filled.delete(k);
            const tr = state.tray.find((x) => x.id === placed.tileId);
            if (tr) tr.used = false;
            state.history = state.history.filter((h) => h.cellKey !== k);
            state.selectedKey = k;
            renderBoard();
            renderTray();
            updateHud();
            return;
          }
        }
        state.selectedKey = k;
        renderBoard();
        renderEquationBanner();
      });
    });

    renderEquationBanner();
  }

  function renderTray() {
    const trayEl = document.getElementById("ms-tray");
    if (!trayEl) return;
    const avail = state.tray.filter((tr) => !tr.used);
    if (!avail.length) {
      trayEl.innerHTML = `<div class="cm-tray-done">✨ ${t("allClear")}</div>`;
      return;
    }
    trayEl.innerHTML = avail
      .map(
        (tr) => `<button type="button" class="cm-tray-tile" data-tile-id="${tr.id}">${tr.value}</button>`
      )
      .join("");
    trayEl.querySelectorAll(".cm-tray-tile").forEach((btn) => {
      btn.addEventListener("click", () => handleTrayPick(btn.dataset.tileId));
    });
  }

  function updateHud() {
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    const stageIdx = getStageIndex();
    const totalBlanks = hiddenCells().length || 1;
    const playerDone = state.filled.size;
    const pPct = Math.round((playerDone / totalBlanks) * 100);
    const aPct = Math.round((state.aiFilled.size / totalBlanks) * 100);

    set("ms-stage-name", STAGE_NAMES[stageIdx]);
    set("ms-stage-progress", `${stageIdx + 1} / ${STAGE_NAMES.length} ${t("completed")}`);
    set("ms-mistakes-text", `${t("mistakes")}: ${state.mistakes}/${state.puzzle ? state.puzzle.maxMistakes : 4}`);
    set("ms-timer-val", formatTime(state.elapsedSec));
    set("ms-hint-count", `×${state.hintsLeft}`);

    const vsPill = document.getElementById("ms-vs-pill");
    if (vsPill) {
      if (state.mode === "solo") {
        vsPill.classList.add("hidden");
      } else {
        vsPill.classList.remove("hidden");
        const aiDisplay = state.mode === "race_ai" ? `${aPct}%` : `${state.aiScore} pts`;
        const youDisplay = state.mode === "race_ai" ? `${pPct}%` : `${state.playerScore} pts`;
        vsPill.textContent = `${t("you")} ${youDisplay}  VS  ${t("ai")} ${aiDisplay}`;
      }
    }

    const statusEl = document.getElementById("ms-live-status");
    if (statusEl) {
      if (state.mode === "duel_ai") {
        statusEl.textContent = state.turn === "player" ? t("turnYou") : `🤖 ${t("turnAi")}`;
        statusEl.classList.toggle("ai-turn", state.turn === "ai");
      } else {
        statusEl.textContent = state.statusText || "";
        statusEl.classList.remove("ai-turn");
      }
    }

    const undoBtn = document.getElementById("ms-btn-undo");
    if (undoBtn) undoBtn.disabled = state.history.length === 0 || state.mode === "duel_ai";
  }

  function syncLabels() {
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set("ms-mode-solo", t("solo"));
    set("ms-mode-race", t("race"));
    set("ms-mode-duel", t("duel"));
    set("ms-pause-text", t("paused"));
    set("ms-btn-resume", t("resume"));
    document.querySelectorAll("[data-ms-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.msMode === state.mode);
    });
    document.querySelectorAll("[data-ms-diff]").forEach((b) => {
      b.textContent = diffLabel(b.dataset.msDiff);
      b.classList.toggle("active", b.dataset.msDiff === state.difficulty);
    });
  }

  function newGame() {
    clearTimers();
    state.puzzle = generateCrossmath(state.difficulty);
    state.cellMap = new Map();
    state.puzzle.cells.forEach((c) => state.cellMap.set(key(c.r, c.c), c));
    state.filled = new Map();
    state.aiFilled = new Set();
    state.tray = state.puzzle.trayTiles.map((tr) => ({ ...tr, used: false }));
    state.history = [];
    state.hintsLeft = state.puzzle.hintsAllowed;
    state.playerScore = 0;
    state.aiScore = 0;
    state.mistakes = 0;
    state.turn = "player";
    state.elapsedSec = 0;
    state.paused = false;
    state.finished = false;
    state.justSolvedKeys = new Set();
    state.statusText = state.mode === "race_ai" ? `🤖 ${t("turnAi")}` : "";

    const banner = document.getElementById("ms-result-banner");
    if (banner) banner.classList.add("hidden");
    const pov = document.getElementById("ms-pause-overlay");
    if (pov) pov.classList.add("hidden");

    selectNextEmpty([]);
    syncLabels();
    renderBoard();
    renderTray();
    updateHud();
    startTimers();
  }

  function initOnce() {
    if (state.initialized) return;
    state.initialized = true;

    document.querySelectorAll("[data-ms-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.msMode;
        newGame();
      });
    });
    document.querySelectorAll("[data-ms-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.difficulty = btn.dataset.msDiff;
        newGame();
      });
    });

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    };
    bind("ms-btn-new", newGame);
    bind("ms-btn-replay", newGame);
    bind("ms-btn-sort", handleSort);
    bind("ms-btn-undo", handleUndo);
    bind("ms-btn-hint", handleHint);
    bind("ms-btn-pause", togglePause);
    bind("ms-btn-resume", togglePause);
  }

  function open() {
    initOnce();
    newGame();
  }

  function stop() {
    clearTimers();
  }

  root.MathSudoku = { open, stop, newGame, generateCrossmath };
})(typeof window !== "undefined" ? window : globalThis);
