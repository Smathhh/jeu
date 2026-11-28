// ==================== CLIENT MULTI-MOBILE (SOCKET.IO) + FALLBACK LOCAL ====================
const PLAYER_ID_KEY = "kalimaplay_player_id";
const PLAYER_NAME_KEY = "kalimaplay_player_name";
const SERVER_URL_KEY = "kalimaplay_backend_url";

// Permet à l'application mobile native (Android APK / iOS IPA) de se connecter au serveur backend
const savedBackendUrl = localStorage.getItem(SERVER_URL_KEY) || "";
let socket = null;

function connectSocket(customUrl) {
  try {
    if (typeof io !== "undefined") {
      if (socket) socket.disconnect();
      const targetUrl = customUrl || savedBackendUrl || undefined;
      socket = targetUrl ? io(targetUrl, { transports: ["websocket", "polling"] }) : io();
    }
  } catch (e) {
    console.warn("Socket.IO non disponible, mode local uniquement.");
  }
}
connectSocket();

// Enregistrement du Service Worker pour installation mobile iOS & Android (PWA)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const installBtn = document.getElementById("btn-install-pwa");
  if (installBtn) installBtn.classList.remove("hidden");
});

function getOrCreatePlayerId() {
  let pid = localStorage.getItem(PLAYER_ID_KEY);
  if (!pid) {
    pid = "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    localStorage.setItem(PLAYER_ID_KEY, pid);
  }
  return pid;
}

const clientState = {
  playerId: getOrCreatePlayerId(),
  playerName: localStorage.getItem(PLAYER_NAME_KEY) || "",
  roomCode: null,
  soundEnabled: true,
  serverBaseUrl: window.location.origin,
  room: null // Dernier état reçu du serveur
};

// ==================== SYNTHÉTISEUR AUDIO ====================
let audioCtx = null;
function playTone(freq = 440, duration = 0.12, type = "sine") {
  if (!clientState.soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.14, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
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

// ==================== INITIALISATION ====================
document.addEventListener("DOMContentLoaded", async () => {
  // Pré-remplir le prénom sauvegardé
  if (clientState.playerName) {
    document.getElementById("join-player-name").value = clientState.playerName;
    document.getElementById("create-player-name").value = clientState.playerName;
  }

  // Si l'URL contient ?room=ABCD (via QR Code ou lien partagé)
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get("room");
  if (urlRoom) {
    document.getElementById("join-room-code").value = urlRoom.toUpperCase();
    document.getElementById("join-player-name").focus();
  }

  // Récupérer l'adresse IP locale Wi-Fi du serveur pour générer un QR code accessible par les téléphones
  try {
    const res = await fetch("/api/server-info");
    if (res.ok) {
      const info = await res.json();
      if (info.suggestedUrl && window.location.hostname === "localhost") {
        clientState.serverBaseUrl = info.suggestedUrl;
      }
    }
  } catch (e) {}

  bindHomeEvents();
  bindLobbyEvents();
  bindTeamsEvents();
  bindGameEvents();
  bindSocketEvents();
});

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");

  const leaveBtn = document.getElementById("btn-leave-room");
  const roomPill = document.getElementById("room-code-header-pill");
  if (screenId === "screen-home") {
    leaveBtn.classList.add("hidden");
    roomPill.classList.add("hidden");
  } else {
    leaveBtn.classList.remove("hidden");
    roomPill.classList.remove("hidden");
  }
}

// ==================== ÉVÉNEMENTS ACCUEIL ====================
function bindHomeEvents() {
  // Bouton d'installation de l'application sur iOS / Android
  const btnInstall = document.getElementById("btn-install-pwa");
  if (btnInstall) {
    btnInstall.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        btnInstall.classList.add("hidden");
      } else {
        alert("📱 Pour installer sur iPhone (iOS) : appuyez sur le bouton 'Partager' de Safari puis 'Sur l'écran d'accueil'.\n📱 Sur Android : menu Chrome (⋮) puis 'Installer l'application'.");
      }
    });
  }

  // Configuration de l'URL du serveur Backend (pour l'application compilée iOS / Android)
  const btnServerConfig = document.getElementById("btn-server-config");
  if (btnServerConfig) {
    btnServerConfig.addEventListener("click", () => {
      const current = localStorage.getItem(SERVER_URL_KEY) || clientState.serverBaseUrl;
      const input = prompt(
        "🌐 Adresse du serveur Backend KalimaPlay (ex: http://192.168.1.15:3000 ou votre URL cloud) :",
        current
      );
      if (input !== null) {
        const cleaned = input.trim().replace(/\/$/, "");
        if (cleaned) {
          localStorage.setItem(SERVER_URL_KEY, cleaned);
          clientState.serverBaseUrl = cleaned;
          connectSocket(cleaned);
          bindSocketEvents();
          alert("✅ Connecté au serveur : " + cleaned);
        } else {
          localStorage.removeItem(SERVER_URL_KEY);
          window.location.reload();
        }
      }
    });
  }

  document.getElementById("btn-sound-toggle").addEventListener("click", () => {
    clientState.soundEnabled = !clientState.soundEnabled;
    document.getElementById("btn-sound-toggle").textContent = clientState.soundEnabled ? "🔊" : "🔇";
  });

  document.getElementById("btn-leave-room").addEventListener("click", () => {
    window.location.href = window.location.pathname;
  });

  // Créer une salle Multi-Mobile
  document.getElementById("form-create-room").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("create-player-name").value.trim();
    if (!name) return;
    localStorage.setItem(PLAYER_NAME_KEY, name);
    clientState.playerName = name;

    if (!socket || !socket.connected) {
      alert("Serveur temps réel non détecté. Lancement en mode local !");
      startLocalModeWithHost(name);
      return;
    }

    socket.emit(
      "create_room",
      {
        playerName: name,
        playerId: clientState.playerId
      },
      (res) => {
        if (res && res.ok) {
          clientState.roomCode = res.roomCode;
        }
      }
    );
  });

  // Rejoindre une salle depuis son téléphone
  document.getElementById("form-join-room").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("join-player-name").value.trim();
    const code = document.getElementById("join-room-code").value.trim().toUpperCase();
    if (!name || !code) return;

    localStorage.setItem(PLAYER_NAME_KEY, name);
    clientState.playerName = name;

    if (!socket || !socket.connected) {
      alert("Impossible de rejoindre : le serveur Node.js n'est pas connecté.");
      return;
    }

    socket.emit(
      "join_room",
      {
        roomCode: code,
        playerName: name,
        playerId: clientState.playerId
      },
      (res) => {
        if (!res || !res.ok) {
          alert(res?.error || "Salle introuvable.");
        } else {
          clientState.roomCode = res.roomCode;
        }
      }
    );
  });

  // Mode 1 seul téléphone (Hôte crée une salle et ajoute directement tous les prénoms dessus)
  document.getElementById("btn-go-local-mode").addEventListener("click", () => {
    const hostName = document.getElementById("create-player-name").value.trim() || "Joueur 1";
    if (socket && socket.connected) {
      socket.emit("create_room", { playerName: hostName, playerId: clientState.playerId }, (res) => {
        if (res && res.ok) {
          ["Joueur 2", "Joueur 3", "Joueur 4"].forEach((g) => {
            socket.emit("add_guest_player", { name: g });
          });
        }
      });
    } else {
      startLocalModeWithHost(hostName);
    }
  });
}

// ==================== ÉVÉNEMENTS LOBBY ====================
function bindLobbyEvents() {
  // Copier le lien d'invitation pour WhatsApp / SMS
  document.getElementById("btn-copy-link").addEventListener("click", () => {
    const url = document.getElementById("lobby-join-url").textContent;
    navigator.clipboard?.writeText(url);
    const btn = document.getElementById("btn-copy-link");
    btn.textContent = "✅ Lien copié !";
    setTimeout(() => (btn.textContent = "📋 Copier le lien d'invitation"), 2000);
  });

  // Ajouter un invité sans téléphone
  document.getElementById("form-add-guest").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("input-guest-name");
    const name = input.value.trim();
    if (!name) return;
    socket.emit("add_guest_player", { name });
    input.value = "";
  });

  // Choix du mode de division
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.mode;
      if (mode === "numTeams") {
        document.getElementById("group-num-teams").classList.remove("hidden");
        document.getElementById("group-players-per-team").classList.add("hidden");
      } else {
        document.getElementById("group-num-teams").classList.add("hidden");
        document.getElementById("group-players-per-team").classList.remove("hidden");
      }
      emitHostSettings();
    });
  });

  // Boutons + / -
  document.querySelectorAll(".stepper-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const step = parseInt(btn.dataset.step, 10);
      const input = document.getElementById(targetId);
      const min = parseInt(input.min, 10);
      const max = parseInt(input.max, 10);
      const val = parseInt(input.value, 10) + step;
      if (val >= min && val <= max) {
        input.value = val;
        emitHostSettings();
      }
    });
  });

  ["input-main-timer", "input-steal-timer", "input-winning-score"].forEach((id) => {
    document.getElementById(id).addEventListener("change", emitHostSettings);
  });

  // Diviser en Teams
  document.getElementById("btn-host-divide-teams").addEventListener("click", () => {
    if (clientState.room && clientState.room.players.length < 2) {
      alert("Il faut au moins 2 personnes connectées (ou ajoutées) pour former des Teams !");
      return;
    }
    emitHostSettings();
    socket.emit("generate_teams");
  });
}

function emitHostSettings() {
  if (!socket || !clientState.room || !clientState.room.isHost) return;
  const activeModeBtn = document.querySelector(".seg-btn.active");
  socket.emit("update_settings", {
    divisionMode: activeModeBtn ? activeModeBtn.dataset.mode : "numTeams",
    numTeams: parseInt(document.getElementById("input-num-teams").value, 10) || 2,
    playersPerTeam: parseInt(document.getElementById("input-players-per-team").value, 10) || 2,
    mainTimerSec: parseInt(document.getElementById("input-main-timer").value, 10) || 60,
    stealTimerSec: parseInt(document.getElementById("input-steal-timer").value, 10) || 20,
    winningScore: parseInt(document.getElementById("input-winning-score").value, 10) || 10
  });
}

// ==================== ÉVÉNEMENTS ÉQUIPES & JEU ====================
function bindTeamsEvents() {
  document.getElementById("btn-back-lobby").addEventListener("click", () => {
    socket.emit("back_to_lobby");
  });

  document.getElementById("btn-reshuffle-teams").addEventListener("click", () => {
    socket.emit("generate_teams");
  });

  document.getElementById("btn-start-match").addEventListener("click", () => {
    socket.emit("start_match");
  });
}

function bindGameEvents() {
  document.getElementById("btn-start-turn").addEventListener("click", () => {
    socket.emit("start_turn");
  });

  document.getElementById("btn-change-word").addEventListener("click", () => {
    socket.emit("change_word");
  });

  document.getElementById("btn-team-found-oral").addEventListener("click", () => {
    socket.emit("team_found_oral");
  });

  document.getElementById("btn-team-dont-know").addEventListener("click", () => {
    socket.emit("team_dont_know");
  });

  document.getElementById("btn-guesser-give-up").addEventListener("click", () => {
    socket.emit("team_dont_know");
  });

  document.getElementById("btn-nobody-found").addEventListener("click", () => {
    socket.emit("nobody_found");
  });

  // Soumettre une proposition de mot depuis son téléphone !
  document.getElementById("form-submit-guess").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("input-phone-guess");
    const guess = input.value.trim();
    if (!guess) return;
    socket.emit("submit_guess", { guess });
    input.value = "";
    input.focus();
  });

  document.getElementById("btn-next-turn").addEventListener("click", () => {
    socket.emit("next_turn");
  });

  document.getElementById("btn-play-again").addEventListener("click", () => {
    socket.emit("play_again");
  });
}

// ==================== RÉCEPTION TEMPS RÉEL SOCKET.IO ====================
function bindSocketEvents() {
  if (!socket) return;

  socket.on("room_state", (room) => {
    const prevStatus = clientState.room ? clientState.room.status : null;
    clientState.room = room;
    clientState.roomCode = room.code;

    // Effets sonores lors des changements de phase
    if (prevStatus !== room.status) {
      if (room.status === "steal") {
        playSoundAlert();
      } else if (room.status === "round_result" && room.lastRoundResult?.winningTeamId) {
        playSoundSuccess();
      } else if (room.status === "victory") {
        playSoundSuccess();
      }
    }

    renderFullRoomState(room);
  });

  socket.on("timer_tick", ({ remainingSec, totalPhaseSec }) => {
    updateTimerDisplay(remainingSec, totalPhaseSec);
    if (remainingSec <= 5 && remainingSec > 0) {
      playSoundTick();
    }
  });
}

// ==================== RENDU DE L'INTERFACE SELON L'ÉTAT DU SERVEUR ====================
function renderFullRoomState(room) {
  document.getElementById("header-room-code").textContent = room.code;

  if (room.status === "lobby") {
    showScreen("screen-lobby");
    renderLobby(room);
  } else if (room.status === "teams_preview") {
    showScreen("screen-teams");
    renderTeamsPreview(room);
  } else if (room.status === "ready" || room.status === "playing" || room.status === "steal" || room.status === "round_result") {
    showScreen("screen-game");
    renderGameScreen(room);
  } else if (room.status === "victory") {
    showScreen("screen-victory");
    renderVictoryScreen(room);
  }
}

function renderLobby(room) {
  document.getElementById("lobby-room-code").textContent = room.code;
  const joinUrl = `${clientState.serverBaseUrl}/?room=${room.code}`;
  document.getElementById("lobby-join-url").textContent = joinUrl;

  // Générer le QR Code pointant vers l'URL de la salle
  const qrImg = document.getElementById("lobby-qr-img");
  const encodedUrl = encodeURIComponent(joinUrl);
  qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodedUrl}`;

  document.getElementById("lobby-player-count").textContent = room.players.length;

  const list = document.getElementById("lobby-players-list");
  list.innerHTML = "";
  room.players.forEach((p) => {
    const isMe = p.id === room.myPlayerId;
    const isHostPlayer = p.id === room.hostId;
    const chip = document.createElement("div");
    chip.className = `player-chip ${isMe ? "me-chip" : ""}`;
    chip.innerHTML = `
      <span>${isHostPlayer ? "👑" : "📱"} ${escapeHtml(p.name)} ${isMe ? "(Moi)" : ""}</span>
      ${room.isHost && !isHostPlayer ? `<button type="button" title="Retirer">×</button>` : ""}
    `;
    const btn = chip.querySelector("button");
    if (btn) {
      btn.addEventListener("click", () => {
        socket.emit("remove_player", { targetPlayerId: p.id });
      });
    }
    list.appendChild(chip);
  });

  // Affichage Hôte vs Joueur invité
  if (room.isHost) {
    document.getElementById("host-settings-panel").classList.remove("hidden");
    document.getElementById("host-add-guest-box").classList.remove("hidden");
    document.getElementById("guest-waiting-msg").classList.add("hidden");
  } else {
    document.getElementById("host-settings-panel").classList.add("hidden");
    document.getElementById("host-add-guest-box").classList.add("hidden");
    document.getElementById("guest-waiting-msg").classList.remove("hidden");
  }
}

function renderTeamsPreview(room) {
  const banner = document.getElementById("my-team-highlight-banner");
  if (room.myTeamName) {
    banner.innerHTML = `📱 <strong>${escapeHtml(room.myName)}</strong>, vous êtes dans <strong>${escapeHtml(room.myTeamName)}</strong> !`;
  } else {
    banner.textContent = "Voici les équipes formées :";
  }

  const actions = document.getElementById("host-teams-actions");
  if (room.isHost) {
    actions.classList.remove("hidden");
  } else {
    actions.classList.add("hidden");
  }

  const grid = document.getElementById("teams-preview-grid");
  grid.innerHTML = "";

  room.teams.forEach((team) => {
    const isMyTeam = team.id === room.myTeamId;
    const card = document.createElement("div");
    card.className = "team-card";
    card.style.borderTop = `5px solid ${team.color}`;
    if (isMyTeam) {
      card.style.boxShadow = `0 0 24px ${team.color}55`;
    }

    const membersHtml = team.members
      .map(
        (m, idx) => `
        <li class="team-member-item">
          <span>${idx + 1}. ${escapeHtml(m.name)} ${m.id === room.myPlayerId ? "<strong>(Vous)</strong>" : ""}</span>
          <span>${m.connected ? "🟢" : "⚪"}</span>
        </li>
      `
      )
      .join("");

    card.innerHTML = `
      <div class="team-card-header">
        <input type="text" class="team-name-input" value="${escapeHtml(team.name)}" ${!room.isHost && !isMyTeam ? "readonly" : ""} />
        <span class="category-pill" style="background:${team.color}33; border-color:${team.color}; color:#fff;">
          ${team.members.length} pers.
        </span>
      </div>
      <ul class="team-member-list">${membersHtml}</ul>
    `;

    const nameInput = card.querySelector(".team-name-input");
    nameInput.addEventListener("change", (e) => {
      socket.emit("rename_team", { teamId: team.id, newName: e.target.value });
    });

    grid.appendChild(card);
  });
}

function renderGameScreen(room) {
  // 1. Scoreboard
  const bar = document.getElementById("scoreboard-bar");
  bar.innerHTML = "";
  room.teams.forEach((team) => {
    let extraClass = "";
    if (room.status === "playing" && team.id === room.activeTeamId) {
      extraClass = "active-turn";
    } else if (room.status === "steal" && team.id !== room.activeTeamId) {
      extraClass = "steal-turn";
    }
    const pill = document.createElement("div");
    pill.className = `score-pill ${extraClass}`;
    pill.style.borderLeft = `6px solid ${team.color}`;
    pill.innerHTML = `
      <div class="score-team-info">
        <span class="score-team-name">${escapeHtml(team.name)} ${team.id === room.myTeamId ? "⭐" : ""}</span>
        <span class="score-team-sub">${team.members.map((m) => escapeHtml(m.name)).join(", ")}</span>
      </div>
      <div class="score-points">${team.score} <small style="font-size:0.75rem;color:#94a3b8">/ ${room.settings.winningScore}</small></div>
    `;
    bar.appendChild(pill);
  });

  // 2. Barre d'identité du téléphone
  const roleLabels = {
    explainer: "🎙️ Rôle sur ce tour : EXPLICATEUR (Vous avez le mot secret !)",
    guesser: "🧠 Rôle sur ce tour : DEVINEUR (Écoutez et tapez le mot sur votre téléphone !)",
    opponent: room.status === "steal"
      ? "⚡ DÉLAI BONUS : C'est à VOTRE TEAM de deviner sur votre téléphone pour voler le point !"
      : "👀 Rôle : Équipe adverse (Attendez un éventuel délai bonus si l'autre groupe ne sait pas)",
    spectator: "👀 Spectateur"
  };
  document.getElementById("my-phone-identity").innerHTML = `
    <span>📱 Téléphone de : <strong>${escapeHtml(room.myName)}</strong> (${escapeHtml(room.myTeamName || "Sans équipe")})</span>
    <span style="color:#f472b6;font-weight:700">${roleLabels[room.myRole] || ""}</span>
  `;

  // Activer la sous-vue correspondante
  document.querySelectorAll(".game-state").forEach((el) => el.classList.remove("active"));

  if (room.status === "ready") {
    document.getElementById("state-ready").classList.add("active");
    const badge = document.getElementById("ready-team-badge");
    badge.textContent = `Tour de : ${room.activeTeamName}`;
    badge.style.borderColor = room.activeTeamColor;

    document.getElementById("ready-explainer-name").textContent = room.explainerName;
    document.getElementById("waiting-explainer-name").textContent = room.explainerName;

    if (room.myRole === "explainer" || room.isHost) {
      document.getElementById("ready-role-instruction").textContent =
        room.myRole === "explainer"
          ? "C'est à VOUS de faire deviner le mot à votre groupe ! Le mot en Arabe, Français et Anglais va s'afficher uniquement sur votre téléphone."
          : `En tant qu'hôte, vous pouvez aussi lancer le chrono pour ${room.explainerName}.`;
      document.getElementById("ready-explainer-actions").classList.remove("hidden");
      document.getElementById("ready-waiting-notice").classList.add("hidden");
    } else {
      document.getElementById("ready-role-instruction").textContent =
        room.myRole === "guesser"
          ? `${room.explainerName} est dans votre groupe et va vous expliquer le mot ! Préparez-vous à taper la réponse sur votre téléphone.`
          : `C'est le tour de ${room.activeTeamName}. S'ils ne trouvent pas, votre téléphone se débloquera pour voler le point !`;
      document.getElementById("ready-explainer-actions").classList.add("hidden");
      document.getElementById("ready-waiting-notice").classList.remove("hidden");
    }
  } else if (room.status === "playing" || room.status === "steal") {
    document.getElementById("state-playing").classList.add("active");
    renderPlayingOrStealState(room);
  } else if (room.status === "round_result") {
    document.getElementById("state-round-result").classList.add("active");
    const res = room.lastRoundResult || {};
    document.getElementById("round-result-icon").textContent = res.icon || "🎉";
    document.getElementById("round-result-title").textContent = res.title || "Fin du tour";
    document.getElementById("round-result-desc").textContent = res.description || "";

    if (room.secretWord) {
      document.getElementById("recap-ar").textContent = `العربية : ${room.secretWord.ar}`;
      document.getElementById("recap-fr").textContent = `FR : ${room.secretWord.fr}`;
      document.getElementById("recap-en").textContent = `EN : ${room.secretWord.en}`;
    }
  }
}

function renderPlayingOrStealState(room) {
  const banner = document.getElementById("phase-banner");
  if (room.status === "playing") {
    banner.className = "phase-banner normal-phase";
    document.getElementById("phase-title").textContent = `🎤 ${room.activeTeamName} essaie de deviner !`;
    document.getElementById("phase-subtitle").textContent = `Expliqué par : ${room.explainerName}`;
  } else {
    banner.className = "phase-banner steal-phase";
    document.getElementById("phase-title").textContent = `⚡ DÉLAI BONUS POUR L'AUTRE TEAM !`;
    document.getElementById("phase-subtitle").textContent = `Devinez sur votre téléphone pour voler +1 point !`;
  }

  updateTimerDisplay(room.remainingSec, room.totalPhaseSec);

  // Masquer les 3 vues de rôles puis afficher celle qui correspond au téléphone courant
  const viewExplainer = document.getElementById("view-explainer-phone");
  const viewGuesser = document.getElementById("view-guesser-phone");
  const viewSpectator = document.getElementById("view-spectator-phone");
  viewExplainer.classList.add("hidden");
  viewGuesser.classList.add("hidden");
  viewSpectator.classList.add("hidden");

  if (room.myRole === "explainer") {
    // 1. Téléphone de l'Explicateur : voit le mot trilingue
    viewExplainer.classList.remove("hidden");
    if (room.secretWord) {
      document.getElementById("word-category").textContent = room.secretWord.category;
      document.getElementById("word-ar").textContent = room.secretWord.ar;
      document.getElementById("word-fr").textContent = room.secretWord.fr;
      document.getElementById("word-en").textContent = room.secretWord.en;
    }

    if (room.status === "playing") {
      document.getElementById("explainer-normal-controls").classList.remove("hidden");
      document.getElementById("explainer-steal-controls").classList.add("hidden");
    } else {
      document.getElementById("explainer-normal-controls").classList.add("hidden");
      document.getElementById("explainer-steal-controls").classList.remove("hidden");

      const container = document.getElementById("explainer-steal-buttons");
      container.innerHTML = "";
      room.teams
        .filter((t) => t.id !== room.activeTeamId)
        .forEach((oTeam) => {
          const btn = document.createElement("button");
          btn.className = "success-btn";
          btn.textContent = `✅ ${oTeam.name} a trouvé à l'oral ! (+1 pt)`;
          btn.addEventListener("click", () => {
            socket.emit("other_team_stole_oral", { winningTeamId: oTeam.id });
          });
          container.appendChild(btn);
        });
    }
  } else if (
    (room.status === "playing" && room.myRole === "guesser") ||
    (room.status === "steal" && room.myRole === "opponent")
  ) {
    // 2. Téléphone d'un joueur qui doit deviner maintenant !
    viewGuesser.classList.remove("hidden");
    document.getElementById("guesser-category-hint").textContent = room.wordCategory || "Mot Mystère";

    const roleBanner = document.getElementById("guesser-role-banner");
    const giveUpBtn = document.getElementById("btn-guesser-give-up");

    if (room.status === "playing") {
      roleBanner.textContent = `🧠 ${room.explainerName} vous explique le mot ! Tapez la réponse en FR, العربية ou EN :`;
      giveUpBtn.classList.remove("hidden");
    } else {
      roleBanner.textContent = `⚡ DÉLAI BONUS POUR VOTRE TEAM ! Tapez le mot sur votre téléphone pour voler +1 point :`;
      giveUpBtn.classList.add("hidden");
    }
  } else {
    // 3. Téléphone en attente
    viewSpectator.classList.remove("hidden");
    if (room.status === "playing") {
      document.getElementById("spectator-title").textContent = `🎤 ${room.activeTeamName} essaie de deviner...`;
      document.getElementById("spectator-subtitle").textContent =
        "Attention ! S'ils ne savent pas ou que le chrono expire, VOTRE téléphone va se débloquer avec un délai bonus pour voler le point !";
    } else {
      document.getElementById("spectator-title").textContent = `⚡ L'autre Team tente de voler le point !`;
      document.getElementById("spectator-subtitle").textContent =
        "Votre temps est écoulé, voyons si l'autre équipe arrive à trouver pendant son délai...";
    }
  }

  // Fil en direct des propositions tapées sur les téléphones
  const feed = document.getElementById("live-guesses-list");
  if (!room.recentGuesses || room.recentGuesses.length === 0) {
    feed.innerHTML = `<span class="empty-guesses">Aucune proposition envoyée pour l'instant...</span>`;
  } else {
    feed.innerHTML = room.recentGuesses
      .map((g) => {
        if (g.system) {
          return `<div class="guess-bubble system-msg">${escapeHtml(g.text)}</div>`;
        }
        return `
          <div class="guess-bubble" style="border-left-color:${g.teamColor || "#6366f1"}">
            <strong>${escapeHtml(g.playerName)} :</strong> ${escapeHtml(g.text)} ${g.correct ? "✅" : "❌"}
          </div>
        `;
      })
      .join("");
  }
}

function updateTimerDisplay(remainingSec, totalPhaseSec) {
  const secEl = document.getElementById("timer-seconds");
  const circleEl = document.getElementById("timer-circle");
  const barEl = document.getElementById("timer-progress-bar");

  secEl.textContent = Math.max(0, remainingSec);
  const pct = totalPhaseSec > 0 ? Math.max(0, (remainingSec / totalPhaseSec) * 100) : 0;
  barEl.style.width = `${pct}%`;

  if (remainingSec <= 5) {
    circleEl.classList.add("urgent");
  } else {
    circleEl.classList.remove("urgent");
  }
}

function renderVictoryScreen(room) {
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  if (winner) {
    document.getElementById("victory-team-name").textContent = `🏆 ${winner.name} remporte la partie !`;
    document.getElementById("victory-members").textContent = `Membres : ${winner.members.map((m) => m.name).join(" • ")}`;
  }

  const lb = document.getElementById("final-leaderboard");
  lb.innerHTML = sorted
    .map(
      (t, i) => `
      <div class="leaderboard-row" style="border-left: 5px solid ${t.color}">
        <div>
          <strong>#${i + 1} ${escapeHtml(t.name)}</strong>
          <div style="font-size:0.82rem;color:#94a3b8">${t.members.map((m) => escapeHtml(m.name)).join(", ")}</div>
        </div>
        <div style="font-size:1.3rem;font-weight:900">${t.score} pts</div>
      </div>
    `
    )
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
