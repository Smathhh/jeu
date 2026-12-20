// ==================== MATH SUDOKU PRO : CAGES ARITHMÉTIQUES + COURSE & DUEL VS IA ====================
(function (root) {
  "use strict";

  const STORAGE_STATS = "kalimaplay_math_sudoku_stats";

  const DIFF_CFG = {
    hard: {
      key: "hard",
      size: 6,
      boxRows: 2,
      boxCols: 3,
      givens: 6,
      maxMistakes: 3,
      aiRaceIntervalMs: 4200,
      labelFr: "Difficile 6×6",
      labelAr: "صعب 6×6",
      labelEn: "Hard 6×6",
      mulWeight: 0.42
    },
    extreme: {
      key: "extreme",
      size: 9,
      boxRows: 3,
      boxCols: 3,
      givens: 18,
      maxMistakes: 3,
      aiRaceIntervalMs: 3400,
      labelFr: "Très Difficile 9×9",
      labelAr: "صعب جداً 9×9",
      labelEn: "Extreme 9×9",
      mulWeight: 0.56
    },
    nightmare: {
      key: "nightmare",
      size: 9,
      boxRows: 3,
      boxCols: 3,
      givens: 6,
      maxMistakes: 2,
      aiRaceIntervalMs: 2500,
      labelFr: "Cauchemar 9×9",
      labelAr: "كابوس 9×9",
      labelEn: "Nightmare 9×9",
      mulWeight: 0.72
    }
  };

  // Grilles canoniques valides pour permutation instantanée garantie 100% valide
  const BASE_6 = [
    [1, 2, 3, 4, 5, 6],
    [4, 5, 6, 1, 2, 3],
    [2, 3, 1, 5, 6, 4],
    [5, 6, 4, 2, 3, 1],
    [3, 1, 2, 6, 4, 5],
    [6, 4, 5, 3, 1, 2]
  ];

  const BASE_9 = [
    [1, 2, 3, 4, 5, 6, 7, 8, 9],
    [4, 5, 6, 7, 8, 9, 1, 2, 3],
    [7, 8, 9, 1, 2, 3, 4, 5, 6],
    [2, 3, 1, 5, 6, 4, 8, 9, 7],
    [5, 6, 4, 8, 9, 7, 2, 3, 1],
    [8, 9, 7, 2, 3, 1, 5, 6, 4],
    [3, 1, 2, 6, 4, 5, 9, 7, 8],
    [6, 4, 5, 9, 7, 8, 3, 1, 2],
    [9, 7, 8, 3, 1, 2, 6, 4, 5]
  ];

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function makeSolvedGrid(cfg) {
    const { size, boxRows, boxCols } = cfg;
    const base = size === 6 ? BASE_6 : BASE_9;
    const digits = shuffle(Array.from({ length: size }, (_, i) => i + 1));

    // Permutation des bandes de lignes et des lignes intra-bande
    const numBands = size / boxRows;
    const bandOrder = shuffle(Array.from({ length: numBands }, (_, i) => i));
    const rowOrder = [];
    for (const b of bandOrder) {
      const rows = shuffle(Array.from({ length: boxRows }, (_, i) => b * boxRows + i));
      rowOrder.push(...rows);
    }

    // Permutation des piles de colonnes et des colonnes intra-pile
    const numStacks = size / boxCols;
    const stackOrder = shuffle(Array.from({ length: numStacks }, (_, i) => i));
    const colOrder = [];
    for (const s of stackOrder) {
      const cols = shuffle(Array.from({ length: boxCols }, (_, i) => s * boxCols + i));
      colOrder.push(...cols);
    }

    let grid = rowOrder.map((r) => colOrder.map((c) => digits[base[r][c] - 1]));

    // Transposition aléatoire pour 9x9
    if (size === 9 && Math.random() < 0.5) {
      grid = grid[0].map((_, c) => grid.map((row) => row[c]));
    }
    return grid;
  }

  function buildCages(solution, cfg) {
    const { size, mulWeight } = cfg;
    const cageIdMap = Array.from({ length: size }, () => Array(size).fill(-1));
    const cages = [];
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ];

    const coords = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) coords.push([r, c]);
    }
    const ordered = shuffle(coords);

    for (const [sr, sc] of ordered) {
      if (cageIdMap[sr][sc] !== -1) continue;
      const targetLen = size === 6
        ? (Math.random() < 0.62 ? 2 : 3)
        : (Math.random() < 0.36 ? 2 : Math.random() < 0.8 ? 3 : 4);

      const cells = [[sr, sc]];
      const id = cages.length;
      cageIdMap[sr][sc] = id;

      while (cells.length < targetLen) {
        const neighbors = [];
        for (const [cr, cc] of cells) {
          for (const [dr, dc] of dirs) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && cageIdMap[nr][nc] === -1) {
              if (!neighbors.some(([x, y]) => x === nr && y === nc)) {
                neighbors.push([nr, nc]);
              }
            }
          }
        }
        if (!neighbors.length) break;
        const [nr, nc] = neighbors[Math.floor(Math.random() * neighbors.length)];
        cageIdMap[nr][nc] = id;
        cells.push([nr, nc]);
      }

      cages.push({ id, cells, op: "+", target: 0, label: "", colorIdx: 0 });
    }

    // Fusionner les rares cages isolées de taille 1 avec une voisine de taille < 4 si possible
    for (const cage of cages) {
      if (cage.cells.length !== 1) continue;
      const [r, c] = cage.cells[0];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const neighborCage = cages[cageIdMap[nr][nc]];
        if (neighborCage && neighborCage.id !== cage.id && neighborCage.cells.length <= 3) {
          neighborCage.cells.push([r, c]);
          cageIdMap[r][c] = neighborCage.id;
          cage.cells = [];
          break;
        }
      }
    }

    const activeCages = cages.filter((cg) => cg.cells.length > 0);
    // Réindexer proprement
    activeCages.forEach((cg, idx) => {
      cg.id = idx;
      for (const [r, c] of cg.cells) cageIdMap[r][c] = idx;
    });

    // Calculer les contraintes arithmétiques EXACTES à partir de la solution
    for (const cg of activeCages) {
      const vals = cg.cells.map(([r, c]) => solution[r][c]);
      // Trier les cellules pour que la case label soit la plus en haut à gauche
      cg.cells.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
      cg.anchor = cg.cells[0];

      if (vals.length === 1) {
        cg.op = "=";
        cg.target = vals[0];
      } else if (vals.length === 2) {
        const hi = Math.max(vals[0], vals[1]);
        const lo = Math.min(vals[0], vals[1]);
        const canDiv = lo > 0 && hi % lo === 0 && hi / lo >= 2;
        const roll = Math.random();
        if (canDiv && roll < 0.34) {
          cg.op = "÷";
          cg.target = hi / lo;
        } else if (roll < 0.34 + mulWeight * 0.55) {
          cg.op = "×";
          cg.target = hi * lo;
        } else if (roll < 0.85) {
          cg.op = "−";
          cg.target = hi - lo;
        } else {
          cg.op = "+";
          cg.target = hi + lo;
        }
      } else {
        const prod = vals.reduce((acc, v) => acc * v, 1);
        const sum = vals.reduce((acc, v) => acc + v, 0);
        if (prod <= 360 && Math.random() < mulWeight) {
          cg.op = "×";
          cg.target = prod;
        } else {
          cg.op = "+";
          cg.target = sum;
        }
      }
      cg.label = cg.op === "=" ? String(cg.target) : `${cg.target}${cg.op}`;
    }

    // Coloration gloutonne (5 teintes distinctes) pour qu'aucune cage adjacente ne partage la même couleur
    const adj = activeCages.map(() => new Set());
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const a = cageIdMap[r][c];
        for (const [dr, dc] of [[1, 0], [0, 1]]) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < size && nc < size) {
            const b = cageIdMap[nr][nc];
            if (a !== b) {
              adj[a].add(b);
              adj[b].add(a);
            }
          }
        }
      }
    }
    for (const cg of activeCages) {
      const used = new Set();
      adj[cg.id].forEach((nId) => {
        if (nId < cg.id) used.add(activeCages[nId].colorIdx);
      });
      let colorIdx = 0;
      while (used.has(colorIdx) && colorIdx < 5) colorIdx++;
      cg.colorIdx = colorIdx % 5;
    }

    return { cages: activeCages, cageIdMap };
  }

  function generateMathSudoku(difficulty = "extreme") {
    const cfg = DIFF_CFG[difficulty] || DIFF_CFG.extreme;
    const solution = makeSolvedGrid(cfg);
    const { cages, cageIdMap } = buildCages(solution, cfg);
    const givenMask = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(false));

    // Pré-remplir un nombre minimal de cases fixes (réparties équitablement)
    const allCells = [];
    for (let r = 0; r < cfg.size; r++) {
      for (let c = 0; c < cfg.size; c++) allCells.push([r, c]);
    }
    const shuffled = shuffle(allCells);
    let placed = 0;
    for (const [r, c] of shuffled) {
      if (placed >= cfg.givens) break;
      const cg = cages[cageIdMap[r][c]];
      if (cg.cells.length === 1) continue; // Les cages de 1 case sont déjà évidentes
      givenMask[r][c] = true;
      placed++;
    }

    return {
      difficulty: cfg.key,
      size: cfg.size,
      boxRows: cfg.boxRows,
      boxCols: cfg.boxCols,
      maxMistakes: cfg.maxMistakes,
      solution,
      cages,
      cageIdMap,
      givenMask
    };
  }

  // Export Node.js pour tests automatisés sans casser le navigateur
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { generateMathSudoku };
  }
  if (typeof document === "undefined") {
    return;
  }

  // ==================== INTERFACE NAVIGATEUR ====================
  const UI_TEXT = {
    fr: {
      title: "Math Sudoku Pro",
      subtitle: "Cages arithmétiques (+ − × ÷) · Niveau extrême & Duel IA",
      solo: "Solo",
      race: "Course IA",
      duel: "Duel IA",
      notes: "Notes",
      erase: "Effacer",
      hint: "Indice (-150)",
      newGrid: "Nouvelle grille",
      you: "Vous",
      ai: "IA",
      mistakes: "Erreurs",
      turnYou: "À votre tour !",
      turnAi: "L'IA réfléchit...",
      cagePrefix: "Cage",
      cellsLabel: "cases",
      opAdd: "Additionnez les chiffres pour obtenir",
      opSub: "Soustrayez les chiffres pour obtenir",
      opMul: "Multipliez les chiffres pour obtenir",
      opDiv: "Divisez le plus grand par le plus petit pour obtenir",
      opEq: "La valeur exacte de cette case est",
      aiThinking: "IA analyse les cages...",
      aiSolved: "IA résout",
      aiCompletedCage: "IA complète la cage",
      youCompletedCage: "Cage réussie ! +250 bonus",
      winTitle: "Victoire magistrale !",
      loseTitle: "L'IA a gagné cette manche !",
      gameOverTitle: "Trop d'erreurs !",
      streak: "Série",
      radarTitle: "Radar IA"
    },
    ar: {
      title: "سودوكو الرياضيات برو",
      subtitle: "مربعات حسابية (+ − × ÷) · صعوبة خارقة وتحدي IA",
      solo: "فردي",
      race: "سباق IA",
      duel: "مبارزة IA",
      notes: "ملاحظات",
      erase: "مسح",
      hint: "تلميح (-150)",
      newGrid: "شبكة جديدة",
      you: "أنت",
      ai: "IA",
      mistakes: "الأخطاء",
      turnYou: "دورك الآن!",
      turnAi: "الذكاء الاصطناعي يفكر...",
      cagePrefix: "مجموعة",
      cellsLabel: "خانات",
      opAdd: "اجمع الأرقام للحصول على",
      opSub: "اطرح الأرقام للحصول على",
      opMul: "اضرب الأرقام للحصول على",
      opDiv: "اقسم الأكبر على الأصغر للحصول على",
      opEq: "القيمة الصحيحة لهذه الخانة هي",
      aiThinking: "الذكاء الاصطناعي يحلل...",
      aiSolved: "الذكاء الاصطناعي حل",
      aiCompletedCage: "IA أكمل المجموعة",
      youCompletedCage: "مجموعة مكتملة! +250",
      winTitle: "فوز رائع!",
      loseTitle: "الذكاء الاصطناعي فاز!",
      gameOverTitle: "أخطاء كثيرة!",
      streak: "سلسلة",
      radarTitle: "رادار IA"
    },
    en: {
      title: "Math Sudoku Pro",
      subtitle: "Arithmetic cages (+ − × ÷) · Extreme & AI Duel",
      solo: "Solo",
      race: "Race AI",
      duel: "Duel AI",
      notes: "Notes",
      erase: "Erase",
      hint: "Hint (-150)",
      newGrid: "New Grid",
      you: "You",
      ai: "AI",
      mistakes: "Mistakes",
      turnYou: "Your turn!",
      turnAi: "AI is thinking...",
      cagePrefix: "Cage",
      cellsLabel: "cells",
      opAdd: "Add the digits to equal",
      opSub: "Subtract the digits to equal",
      opMul: "Multiply the digits to equal",
      opDiv: "Divide larger by smaller to equal",
      opEq: "The exact value of this cell is",
      aiThinking: "AI analyzing cages...",
      aiSolved: "AI solves",
      aiCompletedCage: "AI completed cage",
      youCompletedCage: "Cage solved! +250 bonus",
      winTitle: "Masterful Victory!",
      loseTitle: "AI won this round!",
      gameOverTitle: "Too many mistakes!",
      streak: "Streak",
      radarTitle: "AI Radar"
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
        o.frequency.exponentialRampToValueAtTime(780, now + 0.08);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        o.start(now);
        o.stop(now + 0.13);
      } else if (kind === "cage") {
        o.type = "triangle";
        o.frequency.setValueAtTime(660, now);
        o.frequency.exponentialRampToValueAtTime(1040, now + 0.15);
        g.gain.setValueAtTime(0.08, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        o.start(now);
        o.stop(now + 0.24);
      } else if (kind === "err") {
        o.type = "square";
        o.frequency.setValueAtTime(175, now);
        o.frequency.exponentialRampToValueAtTime(110, now + 0.18);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        o.start(now);
        o.stop(now + 0.21);
      } else if (kind === "ai") {
        o.type = "sine";
        o.frequency.setValueAtTime(340, now);
        o.frequency.exponentialRampToValueAtTime(290, now + 0.09);
        g.gain.setValueAtTime(0.05, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        o.start(now);
        o.stop(now + 0.12);
      }
    } catch (_) {}
  }

  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_STATS) || '{"wins":0,"played":0}');
    } catch (_) {
      return { wins: 0, played: 0 };
    }
  }

  function saveStats(won) {
    const s = loadStats();
    s.played += 1;
    if (won) s.wins += 1;
    localStorage.setItem(STORAGE_STATS, JSON.stringify(s));
  }

  const state = {
    initialized: false,
    mode: "race_ai", // 'solo' | 'race_ai' | 'duel_ai'
    difficulty: "extreme", // 'hard' | 'extreme' | 'nightmare'
    puzzle: null,
    board: [],
    owner: [], // 'given' | 'player' | 'ai' | 'hint' | null
    notes: [],
    aiBoard: [], // utilisée en mode Course VS IA
    selected: { r: 0, c: 0 },
    notesMode: false,
    playerScore: 0,
    aiScore: 0,
    streak: 0,
    mistakes: 0,
    aiMistakes: 0,
    turn: "player", // 'player' | 'ai' (mode duel_ai)
    elapsedSec: 0,
    finished: false,
    timerId: null,
    aiTimerId: null,
    aiTurnTimeout: null,
    aiStatus: ""
  };

  function clearTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.aiTimerId) {
      clearInterval(state.aiTimerId);
      state.aiTimerId = null;
    }
    if (state.aiTurnTimeout) {
      clearTimeout(state.aiTurnTimeout);
      state.aiTurnTimeout = null;
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function isBoardComplete(b) {
    const n = state.puzzle.size;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (b[r][c] === 0) return false;
      }
    }
    return true;
  }

  function countFilled(b) {
    const n = state.puzzle.size;
    let total = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (b[r][c] !== 0) total++;
      }
    }
    return total;
  }

  function isCageComplete(b, cageId) {
    const cg = state.puzzle.cages[cageId];
    return cg.cells.every(([r, c]) => b[r][c] === state.puzzle.solution[r][c]);
  }

  function countEmptyInCage(b, cageId) {
    const cg = state.puzzle.cages[cageId];
    return cg.cells.reduce((acc, [r, c]) => acc + (b[r][c] === 0 ? 1 : 0), 0);
  }

  // Choix intelligent de la prochaine case par l'IA (priorise les cages presque complètes!)
  function pickAiMove(targetBoard) {
    const n = state.puzzle.size;
    const empties = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (targetBoard[r][c] === 0) {
          const cid = state.puzzle.cageIdMap[r][c];
          const rem = countEmptyInCage(targetBoard, cid);
          empties.push({ r, c, cid, rem });
        }
      }
    }
    if (!empties.length) return null;
    empties.sort((a, b) => a.rem - b.rem);
    const minRem = empties[0].rem;
    const top = empties.filter((e) => e.rem === minRem);
    return top[Math.floor(Math.random() * top.length)];
  }

  function startTimers() {
    clearTimers();
    state.timerId = setInterval(() => {
      if (state.finished) return;
      state.elapsedSec += 1;
      const el = document.getElementById("ms-timer-val");
      if (el) el.textContent = formatTime(state.elapsedSec);
    }, 1000);

    if (state.mode === "race_ai") {
      const cfg = DIFF_CFG[state.difficulty];
      state.aiTimerId = setInterval(() => {
        if (state.finished) return;
        const move = pickAiMove(state.aiBoard);
        if (!move) return;
        state.aiBoard[move.r][move.c] = state.puzzle.solution[move.r][move.c];
        const cg = state.puzzle.cages[move.cid];
        if (isCageComplete(state.aiBoard, move.cid)) {
          state.aiScore += 250;
          state.aiStatus = `🤖 ${t("aiCompletedCage")} ${cg.label}`;
        } else {
          state.aiScore += 100;
          state.aiStatus = `🤖 ${t("aiSolved")} ${cg.label}`;
        }
        renderRadar();
        updateHud();

        if (isBoardComplete(state.aiBoard)) {
          finishGame("ai_win");
        }
      }, cfg.aiRaceIntervalMs);
    }
  }

  function finishGame(result) {
    state.finished = true;
    clearTimers();
    const won = result === "player_win";
    saveStats(won);
    if (window.KalimaCloud && window.KalimaCloud.recordSudokuResult) {
      window.KalimaCloud.recordSudokuResult({ won, score: state.playerScore });
    }

    const banner = document.getElementById("ms-result-banner");
    const titleEl = document.getElementById("ms-result-title");
    const descEl = document.getElementById("ms-result-desc");
    if (banner && titleEl && descEl) {
      banner.classList.remove("hidden");
      if (result === "player_win") {
        titleEl.textContent = "🏆 " + t("winTitle");
      } else if (result === "ai_win") {
        titleEl.textContent = "🤖 " + t("loseTitle");
      } else {
        titleEl.textContent = "💥 " + t("gameOverTitle");
      }
      descEl.textContent =
        state.mode === "solo"
          ? `${t("you")}: ${state.playerScore} pts • ${formatTime(state.elapsedSec)}`
          : `${t("you")}: ${state.playerScore} pts  VS  ${t("ai")}: ${state.aiScore} pts • ${formatTime(state.elapsedSec)}`;
    }
    updateHud();
  }

  function triggerAiDuelTurn() {
    if (state.finished || state.mode !== "duel_ai") return;
    state.turn = "ai";
    state.aiStatus = `🤖 ${t("turnAi")}`;
    updateHud();

    state.aiTurnTimeout = setTimeout(() => {
      if (state.finished || state.mode !== "duel_ai") return;
      const move = pickAiMove(state.board);
      if (!move) {
        finishDuel();
        return;
      }
      state.board[move.r][move.c] = state.puzzle.solution[move.r][move.c];
      state.owner[move.r][move.c] = "ai";
      state.notes[move.r][move.c].clear();
      state.selected = { r: move.r, c: move.c };
      const cg = state.puzzle.cages[move.cid];
      if (isCageComplete(state.board, move.cid)) {
        state.aiScore += 250;
        state.aiStatus = `🤖 ${t("aiCompletedCage")} ${cg.label} (+250)`;
      } else {
        state.aiScore += 100;
        state.aiStatus = `🤖 ${t("aiSolved")} ${cg.label} (+100)`;
      }
      playSfx("ai");

      if (isBoardComplete(state.board)) {
        renderBoard();
        finishDuel();
        return;
      }
      state.turn = "player";
      renderBoard();
      updateHud();
    }, 680);
  }

  function finishDuel() {
    if (state.playerScore >= state.aiScore) finishGame("player_win");
    else finishGame("ai_win");
  }

  function handleDigitInput(num) {
    if (state.finished) return;
    if (state.mode === "duel_ai" && state.turn !== "player") return;
    const { r, c } = state.selected;
    if (state.owner[r][c]) return;

    if (state.notesMode) {
      if (state.notes[r][c].has(num)) state.notes[r][c].delete(num);
      else state.notes[r][c].add(num);
      renderBoard();
      return;
    }

    if (num === state.puzzle.solution[r][c]) {
      state.board[r][c] = num;
      state.owner[r][c] = "player";
      state.notes[r][c].clear();
      state.streak += 1;
      const cid = state.puzzle.cageIdMap[r][c];
      const cageDone = isCageComplete(state.board, cid);
      const pts = 100 + Math.min(80, (state.streak - 1) * 15) + (cageDone ? 250 : 0);
      state.playerScore += pts;
      if (cageDone) {
        state.aiStatus = `✨ ${t("youCompletedCage")}`;
        playSfx("cage");
      } else {
        playSfx("ok");
      }

      renderBoard();
      updateHud();

      if (isBoardComplete(state.board)) {
        if (state.mode === "duel_ai") finishDuel();
        else finishGame("player_win");
        return;
      }
      if (state.mode === "duel_ai") {
        triggerAiDuelTurn();
      }
    } else {
      state.mistakes += 1;
      state.streak = 0;
      playSfx("err");
      const cellEl = document.querySelector(`.ms-cell[data-r="${r}"][data-c="${c}"]`);
      if (cellEl) {
        cellEl.classList.remove("ms-shake");
        void cellEl.offsetWidth;
        cellEl.classList.add("ms-shake");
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

  function handleErase() {
    if (state.finished) return;
    if (state.mode === "duel_ai" && state.turn !== "player") return;
    const { r, c } = state.selected;
    if (state.owner[r][c]) return;
    state.notes[r][c].clear();
    renderBoard();
  }

  function handleHint() {
    if (state.finished) return;
    if (state.mode === "duel_ai" && state.turn !== "player") return;
    const { r, c } = state.selected;
    let targetR = r;
    let targetC = c;
    if (state.owner[targetR][targetC]) {
      const n = state.puzzle.size;
      let found = false;
      for (let i = 0; i < n && !found; i++) {
        for (let j = 0; j < n && !found; j++) {
          if (!state.owner[i][j]) {
            targetR = i;
            targetC = j;
            found = true;
          }
        }
      }
      if (!found) return;
    }
    state.selected = { r: targetR, c: targetC };
    state.board[targetR][targetC] = state.puzzle.solution[targetR][targetC];
    state.owner[targetR][targetC] = "hint";
    state.notes[targetR][targetC].clear();
    state.playerScore = Math.max(0, state.playerScore - 150);
    playSfx("ok");
    renderBoard();
    updateHud();
    if (isBoardComplete(state.board)) {
      if (state.mode === "duel_ai") finishDuel();
      else finishGame("player_win");
    }
  }

  function renderCageBanner() {
    const el = document.getElementById("ms-cage-banner");
    if (!el || !state.puzzle) return;
    const { r, c } = state.selected;
    const cg = state.puzzle.cages[state.puzzle.cageIdMap[r][c]];
    if (!cg) return;
    let opText = t("opAdd");
    if (cg.op === "−") opText = t("opSub");
    else if (cg.op === "×") opText = t("opMul");
    else if (cg.op === "÷") opText = t("opDiv");
    else if (cg.op === "=") opText = t("opEq");
    el.innerHTML = `<strong>${t("cagePrefix")} ${cg.label}</strong> (${cg.cells.length} ${t("cellsLabel")}) — ${opText} <strong>${cg.target}</strong>`;
  }

  function renderBoard() {
    const gridEl = document.getElementById("ms-grid");
    if (!gridEl || !state.puzzle) return;
    const { size, boxRows, boxCols, cages, cageIdMap } = state.puzzle;
    const sel = state.selected;
    const selCageId = cageIdMap[sel.r][sel.c];
    const selBoxR = Math.floor(sel.r / boxRows);
    const selBoxC = Math.floor(sel.c / boxCols);

    gridEl.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
    gridEl.className = `ms-grid ms-size-${size}`;

    const html = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cid = cageIdMap[r][c];
        const cg = cages[cid];
        const isAnchor = cg.anchor[0] === r && cg.anchor[1] === c;
        const val = state.board[r][c];
        const ow = state.owner[r][c];
        const isSel = r === sel.r && c === sel.c;
        const sameCage = cid === selCageId;
        const samePeer = r === sel.r || c === sel.c || (Math.floor(r / boxRows) === selBoxR && Math.floor(c / boxCols) === selBoxC);

        const classes = ["ms-cell", `ms-cage-tint-${cg.colorIdx}`];
        if (samePeer) classes.push("ms-peer");
        if (sameCage) classes.push("ms-same-cage");
        if (isSel) classes.push("ms-selected");
        if (ow === "given") classes.push("ms-given");
        if (ow === "player") classes.push("ms-player-val");
        if (ow === "ai") classes.push("ms-ai-val");
        if (ow === "hint") classes.push("ms-hint-val");

        // Bordures épaisses des boîtes Sudoku & limites de cages
        const borderTopBox = r > 0 && r % boxRows === 0 ? "ms-box-t" : "";
        const borderLeftBox = c > 0 && c % boxCols === 0 ? "ms-box-l" : "";
        const borderTopCage = r > 0 && cageIdMap[r - 1][c] !== cid ? "ms-cg-t" : "";
        const borderLeftCage = c > 0 && cageIdMap[r][c - 1] !== cid ? "ms-cg-l" : "";
        if (borderTopBox) classes.push(borderTopBox);
        if (borderLeftBox) classes.push(borderLeftBox);
        if (borderTopCage) classes.push(borderTopCage);
        if (borderLeftCage) classes.push(borderLeftCage);

        let inner = isAnchor ? `<span class="ms-cage-label">${cg.label}</span>` : "";
        if (val !== 0) {
          inner += `<span class="ms-val">${val}</span>`;
        } else if (state.notes[r][c].size > 0) {
          const list = Array.from(state.notes[r][c]).sort((a, b) => a - b).join(" ");
          inner += `<span class="ms-notes">${list}</span>`;
        }

        html.push(
          `<button type="button" class="${classes.join(" ")}" data-r="${r}" data-c="${c}" aria-label="R${r + 1}C${c + 1}">${inner}</button>`
        );
      }
    }
    gridEl.innerHTML = html.join("");

    gridEl.querySelectorAll(".ms-cell").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selected = {
          r: parseInt(btn.dataset.r, 10),
          c: parseInt(btn.dataset.c, 10)
        };
        renderBoard();
        renderCageBanner();
      });
    });

    renderCageBanner();
  }

  function renderNumpad() {
    const pad = document.getElementById("ms-numpad");
    if (!pad || !state.puzzle) return;
    const n = state.puzzle.size;
    pad.innerHTML = Array.from({ length: n }, (_, i) => i + 1)
      .map((num) => `<button type="button" class="ms-num-btn" data-num="${num}">${num}</button>`)
      .join("");
    pad.querySelectorAll(".ms-num-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleDigitInput(parseInt(btn.dataset.num, 10)));
    });
  }

  function renderRadar() {
    const radarWrap = document.getElementById("ms-ai-radar-wrap");
    const radarGrid = document.getElementById("ms-ai-radar");
    if (!radarWrap || !radarGrid || !state.puzzle) return;
    if (state.mode !== "race_ai") {
      radarWrap.classList.add("hidden");
      return;
    }
    radarWrap.classList.remove("hidden");
    const n = state.puzzle.size;
    radarGrid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    const dots = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const filled = state.aiBoard[r][c] !== 0;
        const given = state.puzzle.givenMask[r][c];
        const cls = given ? "ms-rad-given" : filled ? "ms-rad-ai" : "ms-rad-empty";
        dots.push(`<span class="${cls}"></span>`);
      }
    }
    radarGrid.innerHTML = dots.join("");
  }

  function updateHud() {
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    const total = state.puzzle ? state.puzzle.size * state.puzzle.size : 81;
    const pPct = state.puzzle ? Math.round((countFilled(state.board) / total) * 100) : 0;
    const aPct = state.puzzle ? Math.round((countFilled(state.aiBoard) / total) * 100) : 0;

    setText("ms-player-score", state.playerScore);
    setText("ms-ai-score", state.aiScore);
    setText("ms-mistakes-val", `${state.mistakes}/${state.puzzle ? state.puzzle.maxMistakes : 3}`);
    setText("ms-streak-val", state.streak);
    setText("ms-timer-val", formatTime(state.elapsedSec));
    setText("ms-player-pct", `${pPct}%`);
    setText("ms-ai-pct", `${aPct}%`);

    const aiCard = document.getElementById("ms-ai-score-box");
    if (aiCard) aiCard.classList.toggle("hidden", state.mode === "solo");

    const statusEl = document.getElementById("ms-live-status");
    if (statusEl) {
      if (state.mode === "duel_ai") {
        statusEl.textContent = state.turn === "player" ? `🎯 ${t("turnYou")}` : `🤖 ${t("turnAi")}`;
        statusEl.classList.toggle("ai-turn", state.turn === "ai");
      } else if (state.mode === "race_ai") {
        statusEl.textContent = state.aiStatus || `🤖 ${t("aiThinking")}`;
        statusEl.classList.remove("ai-turn");
      } else {
        statusEl.textContent = state.aiStatus || "";
        statusEl.classList.remove("ai-turn");
      }
    }

    const notesBtn = document.getElementById("ms-btn-notes");
    if (notesBtn) notesBtn.classList.toggle("active", state.notesMode);
  }

  function syncLabels() {
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("ms-title-text", t("title"));
    setText("ms-subtitle-text", t("subtitle"));
    setText("ms-mode-solo", t("solo"));
    setText("ms-mode-race", t("race"));
    setText("ms-mode-duel", t("duel"));
    setText("ms-btn-notes", "✏️ " + t("notes"));
    setText("ms-btn-erase", "⌫ " + t("erase"));
    setText("ms-btn-hint", "💡 " + t("hint"));
    setText("ms-btn-new", "🔄 " + t("newGrid"));
    setText("ms-lbl-you", t("you"));
    setText("ms-lbl-ai", t("ai"));
    setText("ms-lbl-mistakes", t("mistakes"));
    setText("ms-lbl-streak", t("streak"));
    setText("ms-radar-title", t("radarTitle"));

    document.querySelectorAll("[data-ms-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.msMode === state.mode);
    });
    document.querySelectorAll("[data-ms-diff]").forEach((btn) => {
      btn.textContent = diffLabel(btn.dataset.msDiff);
      btn.classList.toggle("active", btn.dataset.msDiff === state.difficulty);
    });
  }

  function newGame() {
    clearTimers();
    state.puzzle = generateMathSudoku(state.difficulty);
    const n = state.puzzle.size;
    state.board = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => (state.puzzle.givenMask[r][c] ? state.puzzle.solution[r][c] : 0))
    );
    state.aiBoard = state.board.map((row) => row.slice());
    state.owner = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => (state.puzzle.givenMask[r][c] ? "given" : null))
    );
    state.notes = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => new Set())
    );
    state.selected = { r: 0, c: 0 };
    state.notesMode = false;
    state.playerScore = 0;
    state.aiScore = 0;
    state.streak = 0;
    state.mistakes = 0;
    state.turn = "player";
    state.elapsedSec = 0;
    state.finished = false;
    state.aiStatus = state.mode === "race_ai" ? `🤖 ${t("aiThinking")}` : "";

    const banner = document.getElementById("ms-result-banner");
    if (banner) banner.classList.add("hidden");

    syncLabels();
    renderNumpad();
    renderBoard();
    renderRadar();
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

    const notesBtn = document.getElementById("ms-btn-notes");
    if (notesBtn) {
      notesBtn.addEventListener("click", () => {
        state.notesMode = !state.notesMode;
        updateHud();
      });
    }
    const eraseBtn = document.getElementById("ms-btn-erase");
    if (eraseBtn) eraseBtn.addEventListener("click", handleErase);
    const hintBtn = document.getElementById("ms-btn-hint");
    if (hintBtn) hintBtn.addEventListener("click", handleHint);
    const newBtn = document.getElementById("ms-btn-new");
    if (newBtn) newBtn.addEventListener("click", newGame);
    const replayBtn = document.getElementById("ms-btn-replay");
    if (replayBtn) replayBtn.addEventListener("click", newGame);

    window.addEventListener("keydown", (e) => {
      const screen = document.getElementById("screen-math-sudoku");
      if (!screen || !screen.classList.contains("active") || !state.puzzle) return;
      const n = state.puzzle.size;
      if (e.key >= "1" && e.key <= String(n)) {
        handleDigitInput(parseInt(e.key, 10));
      } else if (e.key === "Backspace" || e.key === "Delete") {
        handleErase();
      } else if (e.key === "n" || e.key === "N") {
        state.notesMode = !state.notesMode;
        updateHud();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.selected.r = (state.selected.r + n - 1) % n;
        renderBoard();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        state.selected.r = (state.selected.r + 1) % n;
        renderBoard();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        state.selected.c = (state.selected.c + n - 1) % n;
        renderBoard();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        state.selected.c = (state.selected.c + 1) % n;
        renderBoard();
      }
    });
  }

  function open() {
    initOnce();
    newGame();
  }

  function stop() {
    clearTimers();
  }

  root.MathSudoku = { open, stop, newGame, generateMathSudoku };
})(typeof window !== "undefined" ? window : globalThis);
