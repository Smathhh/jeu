// ==================== ÉTAT GLOBAL DE L'APPLICATION ====================
const TEAM_COLORS = [
  "#6366f1", // Indigo
  "#ec4899", // Rose
  "#10b981", // Émeraude
  "#f59e0b", // Ambre
  "#06b6d4", // Cyan
  "#a855f7", // Violet
  "#ef4444", // Rouge
  "#84cc16"  // Lime
];

const state = {
  players: ["Yassine", "Sarah", "Amine", "Lina", "Karim", "Nour"],
  divisionMode: "numTeams", // 'numTeams' ou 'playersPerTeam'
  numTeams: 2,
  playersPerTeam: 3,
  mainTimerSec: 60,
  stealTimerSec: 20,
  winningScore: 10,
  soundEnabled: true,

  teams: [], // [{ id, name, color, members: [], score: 0, currentExplainerIdx: 0 }]
  currentTeamIdx: 0,
  isStealPhase: false,
  currentWord: null,
  usedWordIds: new Set(),

  timerInterval: null,
  remainingSec: 0,
  totalPhaseSec: 60
};

// ==================== SYNTHÉTISEUR AUDIO (SANS FICHIER EXTERNE) ====================
let audioCtx = null;
function playTone(freq = 440, duration = 0.12, type = "sine") {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Ignorer si l'audio est bloqué par le navigateur
  }
}

function playSoundSuccess() {
  playTone(523.25, 0.1, "triangle");
  setTimeout(() => playTone(659.25, 0.1, "triangle"), 100);
  setTimeout(() => playTone(783.99, 0.22, "triangle"), 200);
}

function playSoundAlert() {
  playTone(300, 0.18, "sawtooth");
  setTimeout(() => playTone(240, 0.25, "sawtooth"), 180);
}

function playSoundTick() {
  playTone(800, 0.05, "sine");
}

// ==================== INITIALISATION DOM ====================
document.addEventListener("DOMContentLoaded", () => {
  renderPlayerChips();
  bindSetupEvents();
  bindTeamsEvents();
  bindGameEvents();
  bindModalEvents();
});

// ==================== NAVIGATION ENTRE ÉCRANS ====================
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");

  const resetBtn = document.getElementById("btn-reset-app");
  if (screenId === "screen-setup") {
    resetBtn.classList.add("hidden");
  } else {
    resetBtn.classList.remove("hidden");
  }
}

// ==================== ÉCRAN 1 : CONFIGURATION & JOUEURS ====================
function renderPlayerChips() {
  const container = document.getElementById("players-chips-container");
  const badge = document.getElementById("player-count-badge");
  badge.textContent = state.players.length;
  container.innerHTML = "";

  state.players.forEach((name, idx) => {
    const chip = document.createElement("div");
    chip.className = "player-chip";
    chip.innerHTML = `
      <span>👤 ${escapeHtml(name)}</span>
      <button type="button" title="Retirer" data-idx="${idx}">×</button>
    `;
    chip.querySelector("button").addEventListener("click", () => {
      state.players.splice(idx, 1);
      renderPlayerChips();
    });
    container.appendChild(chip);
  });
}

function bindSetupEvents() {
  // Bouton son
  const btnSound = document.getElementById("btn-sound-toggle");
  btnSound.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    btnSound.textContent = state.soundEnabled ? "🔊" : "🔇";
  });

  // Bouton Nouvelle Partie dans le header
  document.getElementById("btn-reset-app").addEventListener("click", () => {
    stopTimer();
    showScreen("screen-setup");
  });

  // Générer selon le nombre de personnes
  document.getElementById("btn-generate-numbered").addEventListener("click", () => {
    const count = parseInt(document.getElementById("quick-player-count").value, 10);
    if (isNaN(count) || count < 2) {
      alert("Veuillez entrer au moins 2 personnes.");
      return;
    }
    state.players = [];
    for (let i = 1; i <= count; i++) {
      state.players.push(`Personne ${i}`);
    }
    renderPlayerChips();
  });

  // Exemple rapide avec des prénoms
  document.getElementById("btn-autofill").addEventListener("click", () => {
    state.players = ["Yassine", "Sarah", "Amine", "Lina", "Karim", "Nour", "Mehdi", "Inès"];
    document.getElementById("quick-player-count").value = state.players.length;
    renderPlayerChips();
  });

  // Ajouter un joueur individuellement
  document.getElementById("form-add-player").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("input-player-name");
    const name = input.value.trim();
    if (!name) return;
    state.players.push(name);
    input.value = "";
    document.getElementById("quick-player-count").value = state.players.length;
    renderPlayerChips();
  });

  // Mode de division (Nombre d'équipes vs Personnes par équipe)
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.divisionMode = btn.dataset.mode;

      if (state.divisionMode === "numTeams") {
        document.getElementById("group-num-teams").classList.remove("hidden");
        document.getElementById("group-players-per-team").classList.add("hidden");
      } else {
        document.getElementById("group-num-teams").classList.add("hidden");
        document.getElementById("group-players-per-team").classList.remove("hidden");
      }
    });
  });

  // Boutons + / - (Steppers)
  document.querySelectorAll(".stepper-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const step = parseInt(btn.dataset.step, 10);
      const input = document.getElementById(targetId);
      const min = parseInt(input.min, 10);
      const max = parseInt(input.max, 10);
      let val = parseInt(input.value, 10) + step;
      if (val >= min && val <= max) {
        input.value = val;
      }
    });
  });

  // Diviser en équipes
  document.getElementById("btn-create-teams").addEventListener("click", () => {
    if (state.players.length < 2) {
      alert("Ajoutez au moins 2 personnes pour former des équipes !");
      return;
    }

    state.numTeams = parseInt(document.getElementById("input-num-teams").value, 10) || 2;
    state.playersPerTeam = parseInt(document.getElementById("input-players-per-team").value, 10) || 2;
    state.mainTimerSec = Math.max(5, parseInt(document.getElementById("input-main-timer").value, 10) || 60);
    state.stealTimerSec = Math.max(5, parseInt(document.getElementById("input-steal-timer").value, 10) || 20);
    state.winningScore = Math.max(1, parseInt(document.getElementById("input-winning-score").value, 10) || 10);

    generateTeams();
    renderTeamsPreview();
    showScreen("screen-teams");
  });
}

// ==================== DIVISION DES ÉQUIPES ====================
function generateTeams() {
  // Mélange aléatoire (Fisher-Yates)
  const shuffled = [...state.players];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  let teamCount = 2;
  if (state.divisionMode === "numTeams") {
    teamCount = Math.min(state.numTeams, shuffled.length);
  } else {
    teamCount = Math.max(2, Math.ceil(shuffled.length / state.playersPerTeam));
  }

  state.teams = Array.from({ length: teamCount }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    members: [],
    score: 0,
    currentExplainerIdx: 0
  }));

  // Répartition équilibrée des personnes dans les équipes
  shuffled.forEach((player, idx) => {
    state.teams[idx % teamCount].members.push(player);
  });
}

function renderTeamsPreview() {
  const grid = document.getElementById("teams-preview-grid");
  grid.innerHTML = "";

  state.teams.forEach((team, idx) => {
    const card = document.createElement("div");
    card.className = "team-card";
    card.style.borderTop = `5px solid ${team.color}`;

    const membersHtml = team.members
      .map((m, mIdx) => `<li class="team-member-item"><span>${mIdx + 1}.</span> ${escapeHtml(m)}</li>`)
      .join("");

    card.innerHTML = `
      <div class="team-card-header">
        <input type="text" class="team-name-input" data-team-idx="${idx}" value="${escapeHtml(team.name)}" />
        <span class="category-pill" style="background:${team.color}33; border-color:${team.color}; color:#fff;">
          ${team.members.length} pers.
        </span>
      </div>
      <ul class="team-member-list">${membersHtml}</ul>
    `;

    card.querySelector(".team-name-input").addEventListener("input", (e) => {
      state.teams[idx].name = e.target.value.trim() || `Team ${idx + 1}`;
    });

    grid.appendChild(card);
  });
}

function bindTeamsEvents() {
  document.getElementById("btn-back-setup").addEventListener("click", () => {
    showScreen("screen-setup");
  });

  document.getElementById("btn-reshuffle").addEventListener("click", () => {
    generateTeams();
    renderTeamsPreview();
  });

  document.getElementById("btn-start-match").addEventListener("click", () => {
    state.currentTeamIdx = 0;
    state.teams.forEach((t) => {
      t.score = 0;
      t.currentExplainerIdx = 0;
    });
    showScreen("screen-game");
    prepareNextTurn();
  });
}

// ==================== LOGIQUE DU JEU & CHRONOMÈTRE ====================
function getActiveTeam() {
  return state.teams[state.currentTeamIdx];
}

function getNextOtherTeam() {
  const nextIdx = (state.currentTeamIdx + 1) % state.teams.length;
  return state.teams[nextIdx];
}

function drawRandomWord() {
  if (state.usedWordIds.size >= WORD_DATABASE.length) {
    state.usedWordIds.clear();
  }
  const available = WORD_DATABASE.filter((w) => !state.usedWordIds.has(w.id));
  const picked = available[Math.floor(Math.random() * available.length)];
  state.usedWordIds.add(picked.id);
  state.currentWord = picked;
  renderWordOnCard(picked);
}

function renderWordOnCard(wordObj) {
  document.getElementById("word-category").textContent = wordObj.category || "Mot Mystère 🎯";
  document.getElementById("word-ar").textContent = wordObj.ar;
  document.getElementById("word-fr").textContent = wordObj.fr;
  document.getElementById("word-en").textContent = wordObj.en;

  // Réafficher le mot s'il était masqué
  document.getElementById("word-content-box").classList.remove("hidden");
  document.getElementById("word-hidden-overlay").classList.add("hidden");
}

function renderScoreboard() {
  const bar = document.getElementById("scoreboard-bar");
  bar.innerHTML = "";

  state.teams.forEach((team, idx) => {
    const pill = document.createElement("div");
    let extraClass = "";
    if (!state.isStealPhase && idx === state.currentTeamIdx) {
      extraClass = "active-turn";
    } else if (state.isStealPhase && idx !== state.currentTeamIdx) {
      extraClass = "steal-turn";
    }

    pill.className = `score-pill ${extraClass}`;
    pill.style.borderLeft = `6px solid ${team.color}`;
    pill.innerHTML = `
      <div class="score-team-info">
        <span class="score-team-name">${escapeHtml(team.name)}</span>
        <span class="score-team-sub">${team.members.map(escapeHtml).join(", ")}</span>
      </div>
      <div class="score-points">${team.score} <small style="font-size:0.75rem;color:#94a3b8">/ ${state.winningScore}</small></div>
    `;
    bar.appendChild(pill);
  });
}

function switchGameState(stateId) {
  document.querySelectorAll(".game-state").forEach((el) => el.classList.remove("active"));
  document.getElementById(stateId).classList.add("active");
}

function prepareNextTurn() {
  stopTimer();
  state.isStealPhase = false;
  renderScoreboard();

  const team = getActiveTeam();
  const explainer = team.members[team.currentExplainerIdx % team.members.length] || "Joueur 1";
  const teammates = team.members.filter((_, i) => i !== (team.currentExplainerIdx % team.members.length));

  const badge = document.getElementById("ready-team-badge");
  badge.textContent = `Tour de : ${team.name}`;
  badge.style.backgroundColor = `${team.color}33`;
  badge.style.borderColor = team.color;

  document.getElementById("ready-explainer-name").textContent = explainer;
  document.getElementById("ready-explainer-name-2").textContent = explainer;
  document.getElementById("ready-teammates-list").textContent =
    teammates.length > 0 ? teammates.join(", ") : "ton groupe";

  switchGameState("state-ready");
}

function startMainTurn() {
  state.isStealPhase = false;
  drawRandomWord();

  const team = getActiveTeam();
  const explainer = team.members[team.currentExplainerIdx % team.members.length] || "Joueur 1";

  const banner = document.getElementById("phase-banner");
  banner.className = "phase-banner normal-phase";
  document.getElementById("phase-title").textContent = `🎤 ${team.name} essaie de deviner !`;
  document.getElementById("phase-subtitle").textContent = `Expliqué par : ${explainer}`;

  document.getElementById("controls-normal-turn").classList.remove("hidden");
  document.getElementById("controls-steal-turn").classList.add("hidden");

  renderScoreboard();
  switchGameState("state-playing");

  startCountdown(state.mainTimerSec, () => {
    // Quand le temps normal est écoulé -> déclencher automatiquement le délai pour l'autre team !
    playSoundAlert();
    triggerStealPhase("⏰ Temps écoulé pour " + team.name + " !");
  });
}

function triggerStealPhase(reasonText) {
  stopTimer();
  state.isStealPhase = true;
  renderScoreboard();

  const activeTeam = getActiveTeam();
  const otherTeams = state.teams.filter((_, idx) => idx !== state.currentTeamIdx);

  const banner = document.getElementById("phase-banner");
  banner.className = "phase-banner steal-phase";

  if (otherTeams.length === 1) {
    document.getElementById("phase-title").textContent = `⚡ DÉLAI BONUS POUR ${otherTeams[0].name.toUpperCase()} !`;
  } else {
    document.getElementById("phase-title").textContent = `⚡ DÉLAI BONUS POUR LES AUTRES ÉQUIPES !`;
  }
  document.getElementById("phase-subtitle").textContent = `${state.stealTimerSec} secondes pour deviner et voler le point !`;

  document.getElementById("controls-normal-turn").classList.add("hidden");
  document.getElementById("controls-steal-turn").classList.remove("hidden");

  document.getElementById("steal-prompt-text").textContent =
    `${reasonText} L'autre team a ${state.stealTimerSec}s pour deviner le mot et prendre +1 point :`;

  // Générer le(s) bouton(s) pour que l'autre team prenne le point si elle devine juste
  const btnContainer = document.getElementById("steal-buttons-container");
  btnContainer.innerHTML = "";
  otherTeams.forEach((oTeam) => {
    const btn = document.createElement("button");
    btn.className = "success-btn";
    btn.textContent = `✅ ${oTeam.name} a deviné juste ! (+1 pt)`;
    btn.addEventListener("click", () => {
      awardPointToTeam(oTeam, true);
    });
    btnContainer.appendChild(btn);
  });

  startCountdown(state.stealTimerSec, () => {
    playSoundAlert();
    finishTurnWithoutPoint("⏰ Le délai de l'autre équipe est écoulé ! Personne ne marque de point.");
  });
}

function startCountdown(seconds, onExpire) {
  stopTimer();
  state.totalPhaseSec = seconds;
  state.remainingSec = seconds;
  updateTimerUI();

  state.timerInterval = setInterval(() => {
    state.remainingSec--;
    updateTimerUI();

    if (state.remainingSec <= 5 && state.remainingSec > 0) {
      playSoundTick();
    }

    if (state.remainingSec <= 0) {
      stopTimer();
      onExpire();
    }
  }, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function updateTimerUI() {
  const secEl = document.getElementById("timer-seconds");
  const circleEl = document.getElementById("timer-circle");
  const barEl = document.getElementById("timer-progress-bar");

  secEl.textContent = Math.max(0, state.remainingSec);
  const pct = Math.max(0, (state.remainingSec / state.totalPhaseSec) * 100);
  barEl.style.width = `${pct}%`;

  if (state.remainingSec <= 5) {
    circleEl.classList.add("urgent");
  } else {
    circleEl.classList.remove("urgent");
  }
}

function awardPointToTeam(winningTeam, wasStolen = false) {
  stopTimer();
  playSoundSuccess();
  winningTeam.score += 1;
  renderScoreboard();

  // Vérifier si l'équipe a atteint le score de victoire
  if (winningTeam.score >= state.winningScore) {
    advanceTurnPointer();
    showVictoryScreen(winningTeam);
    return;
  }

  document.getElementById("round-result-icon").textContent = wasStolen ? "⚡🎯" : "🎉";
  document.getElementById("round-result-title").textContent = wasStolen
    ? `Point volé par ${winningTeam.name} ! (+1 pt)`
    : `Bravo ${winningTeam.name} ! (+1 pt)`;

  document.getElementById("round-result-desc").textContent = wasStolen
    ? `${winningTeam.name} a trouvé le mot pendant le délai bonus et remporte le point !`
    : `Le groupe a deviné le mot dans le temps imparti !`;

  populateWordRecap();
  advanceTurnPointer();
  switchGameState("state-round-result");
}

function finishTurnWithoutPoint(reason) {
  stopTimer();
  document.getElementById("round-result-icon").textContent = "😅";
  document.getElementById("round-result-title").textContent = "Aucun point ce tour-ci";
  document.getElementById("round-result-desc").textContent = reason;

  populateWordRecap();
  advanceTurnPointer();
  switchGameState("state-round-result");
}

function populateWordRecap() {
  if (!state.currentWord) return;
  document.getElementById("recap-ar").textContent = `العربية : ${state.currentWord.ar}`;
  document.getElementById("recap-fr").textContent = `FR : ${state.currentWord.fr}`;
  document.getElementById("recap-en").textContent = `EN : ${state.currentWord.en}`;
}

function advanceTurnPointer() {
  const activeTeam = getActiveTeam();
  activeTeam.currentExplainerIdx = (activeTeam.currentExplainerIdx + 1) % Math.max(1, activeTeam.members.length);
  state.currentTeamIdx = (state.currentTeamIdx + 1) % state.teams.length;
}

function showVictoryScreen(winningTeam) {
  document.getElementById("victory-team-name").textContent = `🏆 ${winningTeam.name} remporte la partie !`;
  document.getElementById("victory-members").textContent = `Membres : ${winningTeam.members.join(" • ")}`;

  const lb = document.getElementById("final-leaderboard");
  const sorted = [...state.teams].sort((a, b) => b.score - a.score);
  lb.innerHTML = sorted
    .map(
      (t, i) => `
      <div class="leaderboard-row" style="border-left: 5px solid ${t.color}">
        <div>
          <strong>#${i + 1} ${escapeHtml(t.name)}</strong>
          <div style="font-size:0.82rem;color:#94a3b8">${t.members.map(escapeHtml).join(", ")}</div>
        </div>
        <div style="font-size:1.3rem;font-weight:900">${t.score} pts</div>
      </div>
    `
    )
    .join("");

  showScreen("screen-victory");
}

function bindGameEvents() {
  // Révéler le mot et lancer le chrono
  document.getElementById("btn-reveal-word").addEventListener("click", () => {
    startMainTurn();
  });

  // L'équipe active a trouvé !
  document.getElementById("btn-team-found").addEventListener("click", () => {
    awardPointToTeam(getActiveTeam(), false);
  });

  // L'équipe active ne sait pas -> donner le délai à l'autre team
  document.getElementById("btn-team-dont-know").addEventListener("click", () => {
    playSoundAlert();
    triggerStealPhase(`❓ ${getActiveTeam().name} ne sait pas !`);
  });

  // Pendant le délai de l'autre team : personne n'a trouvé
  document.getElementById("btn-nobody-found").addEventListener("click", () => {
    finishTurnWithoutPoint("Aucune équipe n'a réussi à deviner le mot.");
  });

  // Masquer / Réafficher le mot sur l'écran
  document.getElementById("btn-toggle-hide-word").addEventListener("click", () => {
    document.getElementById("word-content-box").classList.add("hidden");
    document.getElementById("word-hidden-overlay").classList.remove("hidden");
  });

  document.getElementById("btn-unhide-word").addEventListener("click", () => {
    document.getElementById("word-content-box").classList.remove("hidden");
    document.getElementById("word-hidden-overlay").classList.add("hidden");
  });

  // Changer de mot si déjà vu
  document.getElementById("btn-change-word").addEventListener("click", () => {
    drawRandomWord();
  });

  // Tour suivant
  document.getElementById("btn-next-turn").addEventListener("click", () => {
    prepareNextTurn();
  });

  // Rejouer avec les mêmes équipes
  document.getElementById("btn-play-again-same").addEventListener("click", () => {
    state.teams.forEach((t) => {
      t.score = 0;
      t.currentExplainerIdx = 0;
    });
    state.currentTeamIdx = 0;
    showScreen("screen-game");
    prepareNextTurn();
  });

  // Retour à l'accueil
  document.getElementById("btn-back-home").addEventListener("click", () => {
    showScreen("screen-setup");
  });
}

// ==================== MODAL : MOT PERSONNALISÉ TRILINGUE ====================
function bindModalEvents() {
  const modal = document.getElementById("modal-custom-word");

  document.getElementById("btn-custom-word-modal").addEventListener("click", () => {
    modal.classList.remove("hidden");
  });

  document.getElementById("btn-close-modal").addEventListener("click", () => {
    modal.classList.add("hidden");
  });

  document.getElementById("form-custom-word").addEventListener("submit", (e) => {
    e.preventDefault();
    const fr = document.getElementById("custom-fr").value.trim();
    const ar = document.getElementById("custom-ar").value.trim();
    const en = document.getElementById("custom-en").value.trim();
    if (!fr || !ar || !en) return;

    const customWord = {
      id: Date.now(),
      category: "Personnalisé ✨",
      fr,
      ar,
      en
    };
    WORD_DATABASE.push(customWord);
    state.currentWord = customWord;
    renderWordOnCard(customWord);

    document.getElementById("form-custom-word").reset();
    modal.classList.add("hidden");
  });
}

// Utilitaire de sécurité HTML
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
