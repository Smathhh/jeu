const express = require("express");
const http = require("http");
const path = require("path");
const os = require("os");
const fs = require("fs");
const crypto = require("crypto");
const { Server } = require("socket.io");
const { WORD_DATABASE } = require("./words");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(
  express.static(path.join(__dirname), {
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
      if (/\.(html|js|css|json)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        res.setHeader("Pragma", "no-cache");
        res.setHeader("Expires", "0");
      }
    }
  })
);
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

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

// Stockage en mémoire des salles de jeu
// roomCode -> RoomState
const rooms = new Map();

function getLocalIpAddresses() {
  const interfaces = os.networkInterfaces();
  const wifiIps = [];
  const otherIps = [];
  for (const name of Object.keys(interfaces)) {
    const lower = name.toLowerCase();
    const isVirtual = lower.includes("vmware") || lower.includes("wsl") || lower.includes("vbox") || lower.includes("virtual");
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal && !iface.address.startsWith("169.254.")) {
        if (lower.includes("wi-fi") || lower.includes("wifi") || lower.includes("wlan")) {
          wifiIps.push(iface.address);
        } else if (!isVirtual) {
          otherIps.push(iface.address);
        } else {
          otherIps.push(iface.address);
        }
      }
    }
  }
  return [...wifiIps, ...otherIps];
}

app.get("/api/server-info", (req, res) => {
  const ips = getLocalIpAddresses();
  const port = process.env.PORT || 3000;
  res.json({
    ips,
    port,
    suggestedUrl: ips.length > 0 ? `http://${ips[0]}:${port}` : `${req.protocol}://${req.get("host")}`
  });
});

// Endpoint HTTP de création de salle (garantit l'ouverture immédiate même si le WebSocket est en cours de connexion)
app.post("/api/create-room", (req, res) => {
  const { playerName, playerId, playerPhoto, settings } = req.body || {};
  const cleanName = (playerName || "Hôte").trim().slice(0, 25);
  const pid = playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const code = generateRoomCode();
  const defaultPhoto = playerPhoto || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(cleanName)}`;

  const room = {
    code,
    hostId: pid,
    status: "lobby",
    settings: {
      gameType: settings?.gameType || "teams",
      imposterCount: Math.max(1, parseInt(settings?.imposterCount, 10) || 1),
      imposterTimerSec: Math.max(30, parseInt(settings?.imposterTimerSec, 10) || 120),
      divisionMode: settings?.divisionMode || "numTeams",
      numTeams: parseInt(settings?.numTeams, 10) || 2,
      playersPerTeam: parseInt(settings?.playersPerTeam, 10) || 2,
      mainTimerSec: Math.max(10, parseInt(settings?.mainTimerSec, 10) || 60),
      stealTimerSec: Math.max(5, parseInt(settings?.stealTimerSec, 10) || 20),
      winningScore: Math.max(1, parseInt(settings?.winningScore, 10) || 10),
      categories: Array.isArray(settings?.categories) ? settings.categories : []
    },
    players: [
      {
        id: pid,
        name: cleanName,
        photo: defaultPhoto,
        socketId: null,
        connected: true,
        teamId: null
      }
    ],
    teams: [],
    currentTeamIdx: 0,
    currentWord: null,
    usedWordIds: new Set(),
    timerInterval: null,
    remainingSec: 0,
    totalPhaseSec: 60,
    lastRoundResult: null,
    recentGuesses: []
  };

  rooms.set(code, room);
  const personalState = buildSanitizedStateForPlayer(room, pid);
  res.json({ ok: true, roomCode: code, playerId: pid, roomState: personalState });
});

// Endpoint HTTP pour rejoindre une salle
app.post("/api/join-room", (req, res) => {
  const { roomCode, playerName, playerId, playerPhoto } = req.body || {};
  const code = (roomCode || "").toUpperCase().trim();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ ok: false, error: "Code de salle introuvable. Vérifiez les 4 lettres !" });
  }

  const cleanName = (playerName || "Joueur").trim().slice(0, 25);
  const defaultPhoto = playerPhoto || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(cleanName + "_" + Date.now())}`;
  let pid = playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  // Important : chercher uniquement par ID unique du téléphone (playerId), jamais par prénom pour ne pas écraser un autre joueur !
  let existing = room.players.find((p) => p.id === pid);

  if (existing) {
    existing.connected = true;
    existing.name = cleanName || existing.name;
    if (playerPhoto) existing.photo = playerPhoto;
    pid = existing.id;
  } else {
    const newPlayer = {
      id: pid,
      name: cleanName,
      photo: defaultPhoto,
      socketId: null,
      connected: true,
      teamId: null
    };
    if (room.teams.length > 0) {
      const smallestTeam = [...room.teams].sort((a, b) => a.memberIds.length - b.memberIds.length)[0];
      smallestTeam.memberIds.push(pid);
      newPlayer.teamId = smallestTeam.id;
    }
    room.players.push(newPlayer);
  }

  broadcastRoomState(room);
  const personalState = buildSanitizedStateForPlayer(room, pid);
  res.json({ ok: true, roomCode: code, playerId: pid, roomState: personalState });
});

// Endpoint HTTP de synchronisation d'état en temps réel (garantit que l'hôte et tous les joueurs voient les nouveaux arrivants même si WebSocket est filtré)
app.get("/api/room-state", (req, res) => {
  const code = (req.query.code || "").toUpperCase().trim();
  const pid = req.query.playerId;
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ ok: false, error: "Salle introuvable" });
  }
  const personalState = buildSanitizedStateForPlayer(room, pid);
  res.json({ ok: true, roomState: personalState });
});

// Endpoint HTTP pour exporter un mot trilingue frais depuis les APIs externes (utilisable aussi en mode 1 seul téléphone)
app.get("/api/next-word", async (req, res) => {
  try {
    const rawCats = req.query.categories ? String(req.query.categories).split("|").filter(Boolean) : [];
    const word = await getNextTrilingualWord(rawCats, null);
    res.json({ ok: true, word });
  } catch (e) {
    const fallback = WORD_DATABASE[Math.floor(Math.random() * WORD_DATABASE.length)];
    res.json({ ok: true, word: fallback });
  }
});

// Endpoint HTTP universel pour les actions de jeu (garantit que "Voir le mot", "Trouvé", "Ne sait pas", etc. fonctionnent toujours sur mobile même si WebSocket coupe)
app.post("/api/room-action", async (req, res) => {
  const { roomCode, playerId, action, payload } = req.body || {};
  const code = (roomCode || "").toUpperCase().trim();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ ok: false, error: "Salle introuvable" });
  }

  const explainerId = getCurrentExplainerId(room);

  if (action === "start_turn") {
    if (room.status === "ready" && (playerId === explainerId || playerId === room.hostId)) {
      if (Array.isArray(payload?.categories) && payload.categories.length > 0) {
        room.settings.categories = payload.categories;
      }
      await drawWordForRoom(room);
      room.status = "playing";
      room.recentGuesses = [];
      const activeTeam = getCurrentActiveTeam(room);
      startRoomCountdown(room, room.settings.mainTimerSec, () => {
        triggerStealPhase(room, `⏰ Temps écoulé pour ${activeTeam ? activeTeam.name : "le groupe"} !`);
      });
      broadcastRoomState(room);
    }
  } else if (action === "change_word") {
    if (room.status === "playing" && (playerId === explainerId || playerId === room.hostId)) {
      if (Array.isArray(payload?.categories) && payload.categories.length > 0) {
        room.settings.categories = payload.categories;
      }
      await drawWordForRoom(room);
      broadcastRoomState(room);
    }
  } else if (action === "team_found_oral") {
    if (room.status === "playing" && (playerId === explainerId || playerId === room.hostId)) {
      const activeTeam = getCurrentActiveTeam(room);
      if (activeTeam) awardPointAndEndRound(room, activeTeam, null, false);
    }
  } else if (action === "team_dont_know") {
    if (room.status === "playing" && (playerId === explainerId || playerId === room.hostId)) {
      const activeTeam = getCurrentActiveTeam(room);
      triggerStealPhase(room, `❓ ${activeTeam ? activeTeam.name : "Le groupe"} ne sait pas !`);
    }
  } else if (action === "other_team_stole_oral") {
    if (room.status === "steal" && (playerId === explainerId || playerId === room.hostId) && payload?.winningTeamId) {
      const team = room.teams.find((t) => t.id === payload.winningTeamId);
      if (team) awardPointAndEndRound(room, team, null, true);
    }
  } else if (action === "nobody_found") {
    if (room.status === "steal" && (playerId === explainerId || playerId === room.hostId)) {
      finishRoundWithoutPoint(room, "Aucune équipe n'a trouvé le mot.");
    }
  } else if (action === "next_turn") {
    if (room.status === "round_result") {
      room.status = "ready";
      room.recentGuesses = [];
      broadcastRoomState(room);
    }
  } else if (action === "play_again") {
    room.teams.forEach((t) => {
      t.score = 0;
      t.currentExplainerIdx = 0;
    });
    room.currentTeamIdx = 0;
    room.recentGuesses = [];
    room.status = "ready";
    broadcastRoomState(room);
  } else if (action === "imposter_start_round") {
    if (playerId === room.hostId && room.players.length >= 3) {
      if (Array.isArray(payload?.categories) && payload.categories.length > 0) {
        room.settings.categories = payload.categories;
      }
      if (payload?.imposterCount) room.settings.imposterCount = Math.max(1, parseInt(payload.imposterCount, 10) || 1);
      if (payload?.imposterTimerSec) room.settings.imposterTimerSec = Math.max(30, parseInt(payload.imposterTimerSec, 10) || 120);
      room.settings.gameType = "imposter";

      await drawWordForRoom(room);
      const shuffledPlayers = [...room.players].sort(() => Math.random() - 0.5);
      const maxImposters = Math.min(room.settings.imposterCount || 1, Math.max(1, room.players.length - 2));
      room.imposterIds = shuffledPlayers.slice(0, maxImposters).map((p) => p.id);
      room.speakingOrder = [...room.players]
        .sort(() => Math.random() - 0.5)
        .map((p) => ({ id: p.id, name: p.name, photo: p.photo }));
      room.imposterVotes = {};
      room.imposterResult = null;
      room.status = "imposter_playing";

      startRoomCountdown(room, room.settings.imposterTimerSec || 120, () => {
        room.status = "imposter_voting";
        broadcastRoomState(room);
      });
      broadcastRoomState(room);
    }
  } else if (action === "imposter_open_vote") {
    stopRoomTimer(room);
    room.imposterVotes = room.imposterVotes || {};
    room.status = "imposter_voting";
    broadcastRoomState(room);
  } else if (action === "imposter_cast_vote" && payload?.accusedPlayerId) {
    if (room.status === "imposter_voting") {
      room.imposterVotes = room.imposterVotes || {};
      const voter = payload.voterId || playerId;
      room.imposterVotes[voter] = payload.accusedPlayerId;

      if (Object.keys(room.imposterVotes).length >= room.players.length) {
        finalizeRoomImposterVotes(room);
      } else {
        broadcastRoomState(room);
      }
    }
  } else if (action === "imposter_finalize_votes" || (action === "imposter_eliminate" && payload?.accusedPlayerId)) {
    if (action === "imposter_eliminate" && payload?.accusedPlayerId) {
      room.imposterVotes = room.imposterVotes || {};
      room.imposterVotes[playerId] = payload.accusedPlayerId;
    }
    finalizeRoomImposterVotes(room);
  } else if (action === "submit_guess" && payload?.guess) {
    if (room.status === "playing" || room.status === "steal") {
      const player = room.players.find((p) => p.id === playerId);
      const activeTeam = getCurrentActiveTeam(room);
      const playerTeam = player ? room.teams.find((t) => t.memberIds.includes(player.id)) : null;
      if (
        player &&
        playerTeam &&
        activeTeam &&
        player.id !== explainerId &&
        ((room.status === "playing" && playerTeam.id === activeTeam.id) ||
          (room.status === "steal" && playerTeam.id !== activeTeam.id))
      ) {
        const cleanGuess = String(payload.guess).trim().slice(0, 40);
        if (cleanGuess) {
          const correct = isGuessCorrect(cleanGuess, room.currentWord);
          room.recentGuesses.push({
            playerName: player.name,
            teamName: playerTeam.name,
            teamColor: playerTeam.color,
            text: cleanGuess,
            correct
          });
          if (correct) {
            awardPointAndEndRound(room, playerTeam, player.name, room.status === "steal");
          } else {
            broadcastRoomState(room);
          }
        }
      }
    }
  }

  return res.json({ ok: true, roomState: buildSanitizedStateForPlayer(room, playerId) });
});

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  do {
    code = "";
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

// Normalisation pour vérifier si une réponse tapée sur téléphone correspond au mot (FR, AR ou EN)
function normalizeAnswer(str) {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Enlever les accents français
    .replace(/[أإآ]/g, "ا")         // Normaliser Alif arabe
    .replace(/ة/g, "ه")              // Normaliser Ta Marbuta
    .replace(/ى/g, "ي")              // Normaliser Ya
    .replace(/\(.*?\)/g, "")         // Ignorer les précisions entre parenthèses ex: "بطيخ (دلاح)"
    .replace(/[^a-z0-9\u0600-\u06FF\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractAcceptableAnswers(wordObj) {
  if (!wordObj) return [];
  const rawVariants = [];
  [wordObj.fr, wordObj.ar, wordObj.en].forEach((val) => {
    if (!val) return;
    rawVariants.push(val);
    // Ajouter aussi ce qui est entre parenthèses ou séparé par "/"
    const insideParens = val.match(/\((.*?)\)/g);
    if (insideParens) {
      insideParens.forEach((p) => rawVariants.push(p.replace(/[()]/g, "")));
    }
    val.split(/[\/,]/).forEach((part) => rawVariants.push(part));
  });

  const normalizedSet = new Set();
  rawVariants.forEach((v) => {
    const norm = normalizeAnswer(v);
    if (norm.length >= 2) {
      normalizedSet.add(norm);
      // Sans article français/anglais éventuel
      const withoutArticle = norm.replace(/^(le |la |les |l |un |une |the |a |an |ال)/, "").trim();
      if (withoutArticle.length >= 2) {
        normalizedSet.add(withoutArticle);
      }
    }
  });
  return [...normalizedSet];
}

function isGuessCorrect(guessStr, wordObj) {
  const normGuess = normalizeAnswer(guessStr);
  if (!normGuess || normGuess.length < 2) return false;
  const withoutArt = normGuess.replace(/^(le |la |les |l |un |une |the |a |an |ال)/, "").trim();
  const acceptable = extractAcceptableAnswers(wordObj);
  return acceptable.includes(normGuess) || (withoutArt.length >= 2 && acceptable.includes(withoutArt));
}

// ==================== BASE DE MOTS VÉRIFIÉE PAR CATÉGORIE + EXPANSION EXTERNE STRICTE ====================
// Utilisation de rel_spc (hyponymes stricts : "est un type spécifique de...") uniquement quand tous les mots vérifiés d'une catégorie ont été joués
const CATEGORY_STRICT_HYPONYMS = {
  "Animaux 🐾": ["animal", "bird", "mammal", "reptile", "insect", "fish"],
  "Objets & Maison 📦": ["furniture", "appliance", "tool", "utensil", "container"],
  "Nourriture & Boissons 🍕": ["fruit", "vegetable", "dessert", "beverage", "dish", "spice"],
  "Métiers & Rôles 👨‍⚕️": ["profession", "worker", "scientist", "specialist"],
  "Lieux, Villes & Nature 🌍": ["building", "landform", "shop", "monument"],
  "Sports, Loisirs & Culture ⚽": ["sport", "game", "hobby"],
  "Transports, Tech & Corps Humain 🚀": ["vehicle", "aircraft", "vessel", "organ", "device"],
  "Vêtements & Mode 👗": ["clothing", "garment", "footwear", "jewelry"],
  "Sciences & Espace 🔬": ["planet", "element", "instrument"],
  "Musique & Fêtes 🎵": ["musical_instrument", "dance"]
};

const externalWordQueue = new Map();
const globalUsedExternalEn = new Set(WORD_DATABASE.map((w) => w.en.toLowerCase()));
let externalWordIdCounter = 10000;

function capitalizeFirst(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

async function fetchWithTimeout(url, timeoutMs = 2000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

async function translateEnToLang(enWord, targetLang) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${targetLang}&dt=t&q=${encodeURIComponent(enWord)}`;
    const res = await fetchWithTimeout(url, 1800);
    if (res.ok) {
      const data = await res.json();
      const translated = data?.[0]?.[0]?.[0];
      if (translated && translated.trim()) {
        return translated.trim();
      }
    }
  } catch (e) {}
  return null;
}

async function fetchExternalWordsForCategory(category, count = 3) {
  const hyponyms = CATEGORY_STRICT_HYPONYMS[category];
  if (!hyponyms || hyponyms.length === 0) return [];
  const seed = hyponyms[Math.floor(Math.random() * hyponyms.length)];

  try {
    const res = await fetchWithTimeout(
      `https://api.datamuse.com/words?rel_spc=${encodeURIComponent(seed)}&md=pf&max=60`,
      1800
    );
    if (!res.ok) return [];
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    const candidates = items
      .filter((item) => {
        if (!item.word || !Array.isArray(item.tags)) return false;
        if (!item.tags.includes("n")) return false;
        if (!/^[a-zA-Z]{3,15}$/.test(item.word)) return false;
        const freqTag = item.tags.find((t) => t.startsWith("f:"));
        const freq = freqTag ? parseFloat(freqTag.slice(2)) : 0;
        if (freq < 2.5) return false;
        return !globalUsedExternalEn.has(item.word.toLowerCase());
      })
      .sort(() => Math.random() - 0.5)
      .slice(0, count);

    const results = [];
    await Promise.all(
      candidates.map(async (c) => {
        const enClean = capitalizeFirst(c.word.toLowerCase());
        globalUsedExternalEn.add(c.word.toLowerCase());
        const [frRaw, arRaw] = await Promise.all([
          translateEnToLang(c.word, "fr"),
          translateEnToLang(c.word, "ar")
        ]);
        if (frRaw && arRaw && frRaw.toLowerCase() !== c.word.toLowerCase()) {
          results.push({
            id: externalWordIdCounter++,
            category,
            fr: capitalizeFirst(frRaw),
            ar: arRaw,
            en: enClean,
            source: "external-api"
          });
        }
      })
    );

    if (!externalWordQueue.has(category)) externalWordQueue.set(category, []);
    externalWordQueue.get(category).push(...results);
    return results;
  } catch (e) {
    return [];
  }
}

async function getNextTrilingualWord(selectedCats, usedIdSet) {
  const allCats = [...new Set(WORD_DATABASE.map((w) => w.category))];
  const validSelected = Array.isArray(selectedCats)
    ? selectedCats.filter((c) => allCats.includes(c))
    : [];
  const cats = validSelected.length > 0 ? validSelected : allCats;
  const chosenCat = cats[Math.floor(Math.random() * cats.length)];

  // 1. PRIORITÉ ABSOLUE : Tirer un mot 100% vérifié appartenant strictement à la catégorie choisie (chosenCat)
  const catPool = WORD_DATABASE.filter((w) => w.category === chosenCat);
  const unusedInCat = usedIdSet ? catPool.filter((w) => !usedIdSet.has(w.id)) : catPool;

  if (unusedInCat.length > 0) {
    const picked = unusedInCat[Math.floor(Math.random() * unusedInCat.length)];
    if (usedIdSet) usedIdSet.add(picked.id);
    return picked;
  }

  // 2. Si d'autres catégories sélectionnées ont encore des mots vérifiés non joués
  const allSelectedPool = WORD_DATABASE.filter((w) => cats.includes(w.category));
  const unusedInSelected = usedIdSet
    ? allSelectedPool.filter((w) => !usedIdSet.has(w.id))
    : allSelectedPool;
  if (unusedInSelected.length > 0) {
    const picked = unusedInSelected[Math.floor(Math.random() * unusedInSelected.length)];
    if (usedIdSet) usedIdSet.add(picked.id);
    return picked;
  }

  // 3. Si tous les mots vérifiés de la catégorie ont été joués, importer un hyponyme strict via l'API externe
  let queue = externalWordQueue.get(chosenCat) || [];
  if (queue.length === 0) {
    await fetchExternalWordsForCategory(chosenCat, 3);
    queue = externalWordQueue.get(chosenCat) || [];
  }
  while (queue.length > 0) {
    const candidate = queue.shift();
    if (!usedIdSet || !usedIdSet.has(candidate.id)) {
      if (usedIdSet) usedIdSet.add(candidate.id);
      return candidate;
    }
  }

  // 4. Réinitialiser les mots utilisés pour ces catégories si tout a été épuisé
  if (usedIdSet) {
    allSelectedPool.forEach((w) => usedIdSet.delete(w.id));
  }
  const fallbackPool = catPool.length > 0 ? catPool : WORD_DATABASE;
  const picked = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
  if (usedIdSet) usedIdSet.add(picked.id);
  return picked;
}

async function drawWordForRoom(room) {
  const picked = await getNextTrilingualWord(room.settings?.categories, room.usedWordIds);
  room.currentWord = picked;
  return picked;
}

function stopRoomTimer(room) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
}

function startRoomCountdown(room, seconds, onExpire) {
  stopRoomTimer(room);
  room.totalPhaseSec = seconds;
  room.remainingSec = seconds;
  broadcastTimer(room);

  room.timerInterval = setInterval(() => {
    room.remainingSec--;
    broadcastTimer(room);

    if (room.remainingSec <= 0) {
      stopRoomTimer(room);
      onExpire();
    }
  }, 1000);
}

function broadcastTimer(room) {
  io.to(room.code).emit("timer_tick", {
    remainingSec: Math.max(0, room.remainingSec),
    totalPhaseSec: room.totalPhaseSec
  });
}

function getCurrentActiveTeam(room) {
  if (!room.teams || room.teams.length === 0) return null;
  return room.teams[room.currentTeamIdx % room.teams.length];
}

function getCurrentExplainerId(room) {
  const team = getCurrentActiveTeam(room);
  if (!team || team.memberIds.length === 0) return null;
  return team.memberIds[team.currentExplainerIdx % team.memberIds.length];
}

function finalizeRoomImposterVotes(room) {
  stopRoomTimer(room);
  const votes = room.imposterVotes || {};
  const voteCounts = {};
  const voteDetails = [];

  for (const [voterId, accusedId] of Object.entries(votes)) {
    voteCounts[accusedId] = (voteCounts[accusedId] || 0) + 1;
    const voterObj = room.players.find((p) => p.id === voterId);
    const accusedObj = room.players.find((p) => p.id === accusedId);
    if (voterObj && accusedObj) {
      voteDetails.push({
        voterId,
        voterName: voterObj.name,
        voterPhoto: voterObj.photo,
        accusedId,
        accusedName: accusedObj.name,
        votedImposter: (room.imposterIds || []).includes(accusedId)
      });
    }
  }

  let mostVotedId = null;
  let maxVotes = 0;
  for (const [accId, cnt] of Object.entries(voteCounts)) {
    if (cnt > maxVotes) {
      maxVotes = cnt;
      mostVotedId = accId;
    }
  }

  const accused = room.players.find((p) => p.id === mostVotedId) || room.players[0];
  const imposterIdSet = new Set(room.imposterIds || []);
  const caught = mostVotedId ? imposterIdSet.has(mostVotedId) : false;

  // Calcul du Tableau de Pointage selon les Rôles (Citoyen vs Imposteur)
  const scoreboard = room.players.map((p) => {
    const isImp = imposterIdSet.has(p.id);
    const myVotedTarget = votes[p.id];
    const votesAgainstMe = voteCounts[p.id] || 0;
    let roundPoints = 0;
    const reasons = [];

    if (isImp) {
      if (!caught) {
        roundPoints += 3;
        reasons.push("🕵️ Imposteur survivant (+3)");
      }
      if (votesAgainstMe === 0) {
        roundPoints += 1;
        reasons.push("👻 Aucun soupçon / 0 vote (+1)");
      }
      if (roundPoints === 0) {
        reasons.push("❌ Démasqué par le groupe (0)");
      }
    } else {
      if (caught) {
        roundPoints += 2;
        reasons.push("🟢 Victoire des Citoyens (+2)");
      }
      if (myVotedTarget && imposterIdSet.has(myVotedTarget)) {
        roundPoints += 1;
        reasons.push("🎯 Vote juste contre l'Imposteur (+1)");
      }
      if (roundPoints === 0) {
        reasons.push("😅 Trompé par l'Imposteur (0)");
      }
    }

    p.imposterScore = (p.imposterScore || 0) + roundPoints;
    return {
      id: p.id,
      name: p.name,
      photo: p.photo,
      role: isImp ? "imposter" : "citizen",
      roundPoints,
      totalScore: p.imposterScore,
      votesReceived: votesAgainstMe,
      reasons
    };
  }).sort((a, b) => b.totalScore - a.totalScore);

  const imposters = room.players.filter((p) => imposterIdSet.has(p.id));
  room.imposterResult = {
    caught,
    accusedName: accused ? accused.name : "Personne",
    accusedPhoto: accused ? accused.photo : null,
    accusedVotes: mostVotedId ? (voteCounts[mostVotedId] || 0) : 0,
    imposters: imposters.map((p) => ({ id: p.id, name: p.name, photo: p.photo })),
    voteDetails,
    scoreboard
  };
  room.status = "imposter_result";
  broadcastRoomState(room);
}

// Construit l'état personnalisé pour chaque joueur (seul l'explicateur reçoit le mot secret pendant "playing" et "steal")
function buildSanitizedStateForPlayer(room, playerId) {
  const activeTeam = getCurrentActiveTeam(room);
  const explainerId = getCurrentExplainerId(room);
  const explainerPlayer = room.players.find((p) => p.id === explainerId);

  const playerObj = room.players.find((p) => p.id === playerId);
  const myTeam = room.teams.find((t) => t.memberIds.includes(playerId));

  // Le mot est visible uniquement par l'explicateur pendant que la manche est en cours,
  // ou par les innocents dans le Jeu de l'Imposteur,
  // ou par tout le monde une fois la manche terminée (round_result / victory / imposter_result)
  const isImposterPlayer = Array.isArray(room.imposterIds) && room.imposterIds.includes(playerId);
  const canSeeSecretWord =
    ((room.status === "playing" || room.status === "steal") && playerId === explainerId) ||
    ((room.status === "imposter_playing" || room.status === "imposter_voting") && !isImposterPlayer);
  const canSeeRecapWord =
    room.status === "round_result" || room.status === "victory" || room.status === "imposter_result";

  let myRole = "spectator";
  if (room.status === "ready" || room.status === "playing" || room.status === "steal") {
    if (playerId === explainerId) {
      myRole = "explainer";
    } else if (myTeam && activeTeam && myTeam.id === activeTeam.id) {
      myRole = "guesser"; // Membre du groupe qui doit deviner pendant le tour normal
    } else if (myTeam) {
      myRole = "opponent"; // Membre de l'autre équipe (qui joue pendant le délai de vol !)
    }
  } else if (room.status === "imposter_playing" || room.status === "imposter_voting" || room.status === "imposter_result") {
    myRole = isImposterPlayer ? "imposter" : "innocent";
  }

  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status, // 'lobby' | 'teams_preview' | 'ready' | 'playing' | 'steal' | 'round_result' | 'victory'
    settings: room.settings,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      photo: p.photo || null,
      connected: p.connected,
      teamId: p.teamId
    })),
    teams: room.teams.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      score: t.score,
      members: t.memberIds
        .map((mid) => room.players.find((p) => p.id === mid))
        .filter(Boolean)
        .map((p) => ({ id: p.id, name: p.name, photo: p.photo || null, connected: p.connected }))
    })),
    currentTeamIdx: room.currentTeamIdx,
    activeTeamId: activeTeam ? activeTeam.id : null,
    activeTeamName: activeTeam ? activeTeam.name : "",
    activeTeamColor: activeTeam ? activeTeam.color : "#6366f1",
    explainerId,
    explainerName: explainerPlayer ? explainerPlayer.name : "Joueur",
    explainerPhoto: explainerPlayer ? explainerPlayer.photo || null : null,
    myPlayerId: playerId,
    myName: playerObj ? playerObj.name : "",
    myTeamId: myTeam ? myTeam.id : null,
    myTeamName: myTeam ? myTeam.name : "",
    myRole, // 'explainer' | 'guesser' | 'opponent' | 'spectator'
    isHost: playerId === room.hostId,
    remainingSec: room.remainingSec,
    totalPhaseSec: room.totalPhaseSec,
    secretWord: canSeeSecretWord || canSeeRecapWord ? room.currentWord : null,
    wordCategory: room.currentWord ? room.currentWord.category : "",
    lastRoundResult: room.lastRoundResult,
    recentGuesses: room.recentGuesses.slice(-8),
    gameType: room.settings?.gameType || "teams",
    imposterCount: room.settings?.imposterCount || 1,
    imposterResult: room.status === "imposter_result" ? room.imposterResult : null,
    speakingOrder: room.speakingOrder || [],
    imposterVotesCount: room.imposterVotes ? Object.keys(room.imposterVotes).length : 0,
    myImposterVote: room.imposterVotes ? (room.imposterVotes[playerId] || null) : null,
    votedPlayerIds: room.imposterVotes ? Object.keys(room.imposterVotes) : []
  };
}

function broadcastRoomState(room) {
  for (const player of room.players) {
    if (player.socketId) {
      const personalState = buildSanitizedStateForPlayer(room, player.id);
      io.to(player.socketId).emit("room_state", personalState);
    }
  }
}

function dividePlayersIntoTeams(room) {
  const shuffled = [...room.players];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  let teamCount = 2;
  if (room.settings.divisionMode === "numTeams") {
    teamCount = Math.max(2, Math.min(room.settings.numTeams, shuffled.length));
  } else {
    teamCount = Math.max(2, Math.ceil(shuffled.length / Math.max(1, room.settings.playersPerTeam)));
  }

  room.teams = Array.from({ length: teamCount }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    memberIds: [],
    score: 0,
    currentExplainerIdx: 0
  }));

  shuffled.forEach((p, idx) => {
    const targetTeam = room.teams[idx % teamCount];
    targetTeam.memberIds.push(p.id);
    p.teamId = targetTeam.id;
  });
}

function triggerStealPhase(room, reasonText) {
  stopRoomTimer(room);
  room.status = "steal";
  room.recentGuesses.push({
    system: true,
    text: `${reasonText} ⚡ Délai de ${room.settings.stealTimerSec}s pour l'autre Team !`
  });
  broadcastRoomState(room);

  startRoomCountdown(room, room.settings.stealTimerSec, () => {
    finishRoundWithoutPoint(room, "⏰ Le délai de l'autre Team est écoulé ! Personne ne marque de point.");
  });
}

function awardPointAndEndRound(room, winningTeam, finderName, wasStolen) {
  stopRoomTimer(room);
  winningTeam.score += 1;

  room.lastRoundResult = {
    icon: wasStolen ? "⚡🎯" : "🎉",
    title: wasStolen
      ? `Point volé par ${winningTeam.name} ! (+1 pt)`
      : `Bravo ${winningTeam.name} ! (+1 pt)`,
    description: finderName
      ? `${finderName} (${winningTeam.name}) a trouvé le mot "${room.currentWord.fr}" !`
      : `${winningTeam.name} a deviné le mot juste !`,
    winningTeamId: winningTeam.id,
    wasStolen
  };

  advanceTurnPointers(room);

  if (winningTeam.score >= room.settings.winningScore) {
    room.status = "victory";
  } else {
    room.status = "round_result";
  }

  broadcastRoomState(room);
}

function finishRoundWithoutPoint(room, reason) {
  stopRoomTimer(room);
  room.lastRoundResult = {
    icon: "😅",
    title: "Aucun point ce tour-ci",
    description: reason,
    winningTeamId: null,
    wasStolen: false
  };
  advanceTurnPointers(room);
  room.status = "round_result";
  broadcastRoomState(room);
}

function advanceTurnPointers(room) {
  const activeTeam = getCurrentActiveTeam(room);
  if (activeTeam && activeTeam.memberIds.length > 0) {
    activeTeam.currentExplainerIdx = (activeTeam.currentExplainerIdx + 1) % activeTeam.memberIds.length;
  }
  if (room.teams.length > 0) {
    room.currentTeamIdx = (room.currentTeamIdx + 1) % room.teams.length;
  }
}

// ==================== SOCKET.IO EVENTS ====================
io.on("connection", (socket) => {
  // Créer une nouvelle salle (Room)
  socket.on("create_room", ({ playerName, playerId, playerPhoto, settings }, callback) => {
    const cleanName = (playerName || "Hôte").trim().slice(0, 25);
    const pid = playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const code = generateRoomCode();
    const defaultPhoto = playerPhoto || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(cleanName)}`;

    const room = {
      code,
      hostId: pid,
      status: "lobby",
      settings: {
        divisionMode: settings?.divisionMode || "numTeams",
        numTeams: parseInt(settings?.numTeams, 10) || 2,
        playersPerTeam: parseInt(settings?.playersPerTeam, 10) || 2,
        mainTimerSec: Math.max(10, parseInt(settings?.mainTimerSec, 10) || 60),
        stealTimerSec: Math.max(5, parseInt(settings?.stealTimerSec, 10) || 20),
        winningScore: Math.max(1, parseInt(settings?.winningScore, 10) || 10),
        categories: Array.isArray(settings?.categories) ? settings.categories : []
      },
      players: [
        {
          id: pid,
          name: cleanName,
          photo: defaultPhoto,
          socketId: socket.id,
          connected: true,
          teamId: null
        }
      ],
      teams: [],
      currentTeamIdx: 0,
      currentWord: null,
      usedWordIds: new Set(),
      timerInterval: null,
      remainingSec: 0,
      totalPhaseSec: 60,
      lastRoundResult: null,
      recentGuesses: []
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = pid;

    broadcastRoomState(room);
    if (callback) callback({ ok: true, roomCode: code, playerId: pid });
  });

  // Rejoindre une salle existante depuis son téléphone
  socket.on("join_room", ({ roomCode, playerName, playerId, playerPhoto }, callback) => {
    const code = (roomCode || "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      if (callback) callback({ ok: false, error: "Code de salle introuvable. Vérifiez les 4 lettres !" });
      return;
    }

    const cleanName = (playerName || "Joueur").trim().slice(0, 25);
    const defaultPhoto = playerPhoto || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(cleanName)}`;
    let pid = playerId;
    // Chercher uniquement par playerId unique, jamais par nom !
    let existing = pid ? room.players.find((p) => p.id === pid) : null;

    if (existing) {
      existing.socketId = socket.id;
      existing.connected = true;
      existing.name = cleanName || existing.name;
      if (playerPhoto) existing.photo = playerPhoto;
      pid = existing.id;
    } else {
      pid = pid || `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newPlayer = {
        id: pid,
        name: cleanName,
        photo: defaultPhoto,
        socketId: socket.id,
        connected: true,
        teamId: null
      };
      // Si la partie a déjà commencé, l'assigner automatiquement à l'équipe ayant le moins de joueurs
      if (room.teams.length > 0) {
        const smallestTeam = [...room.teams].sort((a, b) => a.memberIds.length - b.memberIds.length)[0];
        smallestTeam.memberIds.push(pid);
        newPlayer.teamId = smallestTeam.id;
      }
      room.players.push(newPlayer);
    }

    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = pid;

    broadcastRoomState(room);
    if (callback) callback({ ok: true, roomCode: code, playerId: pid });
  });

  // Mettre à jour les paramètres de la salle (Hôte)
  socket.on("update_settings", (newSettings) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.data.playerId !== room.hostId) return;

    room.settings = {
      divisionMode: newSettings.divisionMode || room.settings.divisionMode,
      numTeams: Math.max(2, parseInt(newSettings.numTeams, 10) || 2),
      playersPerTeam: Math.max(1, parseInt(newSettings.playersPerTeam, 10) || 2),
      mainTimerSec: Math.max(10, parseInt(newSettings.mainTimerSec, 10) || 60),
      stealTimerSec: Math.max(5, parseInt(newSettings.stealTimerSec, 10) || 20),
      winningScore: Math.max(1, parseInt(newSettings.winningScore, 10) || 10),
      categories: Array.isArray(newSettings.categories) ? newSettings.categories : room.settings.categories || []
    };
    broadcastRoomState(room);
  });

  // Ajouter des joueurs/bots ou personnes supplémentaires depuis le téléphone de l'hôte si certains n'ont pas de téléphone
  socket.on("add_guest_player", ({ name, photo }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !name) return;
    const cleanName = name.trim().slice(0, 25);
    const pid = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    room.players.push({
      id: pid,
      name: cleanName,
      photo: photo || `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(cleanName)}`,
      socketId: null,
      connected: true,
      teamId: null
    });
    broadcastRoomState(room);
  });

  // Supprimer un joueur dans le lobby (Hôte)
  socket.on("remove_player", ({ targetPlayerId }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.data.playerId !== room.hostId) return;
    if (targetPlayerId === room.hostId) return;
    room.players = room.players.filter((p) => p.id !== targetPlayerId);
    broadcastRoomState(room);
  });

  // Diviser les joueurs en équipes (Hôte)
  socket.on("generate_teams", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.data.playerId !== room.hostId) return;
    if (room.players.length < 2) return;

    dividePlayersIntoTeams(room);
    room.status = "teams_preview";
    broadcastRoomState(room);
  });

  // Renommer une équipe
  socket.on("rename_team", ({ teamId, newName }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const team = room.teams.find((t) => t.id === teamId);
    if (team && newName && newName.trim()) {
      team.name = newName.trim().slice(0, 24);
      broadcastRoomState(room);
    }
  });

  // Retourner au lobby
  socket.on("back_to_lobby", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.data.playerId !== room.hostId) return;
    stopRoomTimer(room);
    room.status = "lobby";
    broadcastRoomState(room);
  });

  // Démarrer le match !
  socket.on("start_match", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || socket.data.playerId !== room.hostId) return;
    if (room.teams.length < 2) {
      dividePlayersIntoTeams(room);
    }
    room.teams.forEach((t) => {
      t.score = 0;
      t.currentExplainerIdx = 0;
    });
    room.currentTeamIdx = 0;
    room.recentGuesses = [];
    room.status = "ready";
    broadcastRoomState(room);
  });

  // L'explicateur (ou l'hôte) clique sur "Voir mon mot & Lancer le chrono"
  socket.on("start_turn", async () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "ready") return;
    const explainerId = getCurrentExplainerId(room);
    if (socket.data.playerId !== explainerId && socket.data.playerId !== room.hostId) return;

    await drawWordForRoom(room);
    room.status = "playing";
    room.recentGuesses = [];
    broadcastRoomState(room);

    const activeTeam = getCurrentActiveTeam(room);
    startRoomCountdown(room, room.settings.mainTimerSec, () => {
      triggerStealPhase(room, `⏰ Temps écoulé pour ${activeTeam ? activeTeam.name : "le groupe"} !`);
    });
  });

  // Changer de mot si déjà connu
  socket.on("change_word", async () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "playing") return;
    const explainerId = getCurrentExplainerId(room);
    if (socket.data.playerId !== explainerId && socket.data.playerId !== room.hostId) return;

    await drawWordForRoom(room);
    broadcastRoomState(room);
  });

  // Un joueur soumet une proposition de réponse depuis son propre téléphone !
  socket.on("submit_guess", ({ guess }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || (room.status !== "playing" && room.status !== "steal")) return;

    const player = room.players.find((p) => p.id === socket.data.playerId);
    if (!player) return;

    const explainerId = getCurrentExplainerId(room);
    if (player.id === explainerId) return; // L'explicateur n'a pas le droit de deviner !

    const activeTeam = getCurrentActiveTeam(room);
    const playerTeam = room.teams.find((t) => t.memberIds.includes(player.id));
    if (!playerTeam || !activeTeam) return;

    // Vérifier que c'est bien le tour de l'équipe du joueur
    if (room.status === "playing" && playerTeam.id !== activeTeam.id) {
      return; // Pendant le tour normal, seule l'équipe active peut deviner
    }
    if (room.status === "steal" && playerTeam.id === activeTeam.id) {
      return; // Pendant le délai de vol, seules les autres équipes peuvent deviner !
    }

    const cleanGuess = (guess || "").trim().slice(0, 40);
    if (!cleanGuess) return;

    const correct = isGuessCorrect(cleanGuess, room.currentWord);

    room.recentGuesses.push({
      playerName: player.name,
      teamName: playerTeam.name,
      teamColor: playerTeam.color,
      text: cleanGuess,
      correct
    });

    if (correct) {
      const wasStolen = room.status === "steal";
      awardPointAndEndRound(room, playerTeam, player.name, wasStolen);
    } else {
      broadcastRoomState(room);
    }
  });

  // Validation vocale / manuelle par l'explicateur ou l'hôte ("Mon groupe a trouvé à l'oral !")
  socket.on("team_found_oral", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "playing") return;
    const explainerId = getCurrentExplainerId(room);
    if (socket.data.playerId !== explainerId && socket.data.playerId !== room.hostId) return;

    const activeTeam = getCurrentActiveTeam(room);
    if (activeTeam) {
      awardPointAndEndRound(room, activeTeam, null, false);
    }
  });

  // Le groupe ne sait pas -> Passer immédiatement au délai de l'autre équipe !
  socket.on("team_dont_know", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "playing") return;
    const activeTeam = getCurrentActiveTeam(room);
    triggerStealPhase(room, `❓ ${activeTeam ? activeTeam.name : "Le groupe"} ne sait pas !`);
  });

  // Pendant le délai de vol : validation manuelle qu'une autre équipe a trouvé à l'oral
  socket.on("other_team_stole_oral", ({ winningTeamId }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "steal") return;
    const team = room.teams.find((t) => t.id === winningTeamId);
    if (team) {
      awardPointAndEndRound(room, team, null, true);
    }
  });

  // Personne n'a trouvé pendant le délai de vol
  socket.on("nobody_found", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "steal") return;
    finishRoundWithoutPoint(room, "Aucune équipe n'a trouvé le mot.");
  });

  // Passer au tour suivant
  socket.on("next_turn", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "round_result") return;
    room.status = "ready";
    room.recentGuesses = [];
    broadcastRoomState(room);
  });

  // Rejouer avec les mêmes équipes
  socket.on("play_again", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    room.teams.forEach((t) => {
      t.score = 0;
      t.currentExplainerIdx = 0;
    });
    room.currentTeamIdx = 0;
    room.recentGuesses = [];
    room.status = "ready";
    broadcastRoomState(room);
  });

  // Gestion de la déconnexion d'un téléphone
  socket.on("disconnect", () => {
    const code = socket.data.roomCode;
    const pid = socket.data.playerId;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    const player = room.players.find((p) => p.id === pid);
    if (player) {
      player.connected = false;
      broadcastRoomState(room);
    }
  });
});

// ==================== CLOUD SYNC & GOOGLE SIGN-IN (PROGRESSION PERMANENTE) ====================
const DATA_DIR = process.env.VERCEL ? "/tmp/kalimaplay-data" : path.join(__dirname, "data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");
const CLOUD_SESSION_SECRET = process.env.CLOUD_SESSION_SECRET || "kalimaplay-cloud-secret-v1-change-in-prod";
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || "").trim();
const DEFAULT_UNLOCKED_CHARS = ["kimo", "nora"];
const DEFAULT_UNLOCKED_BOARDS = ["classic"];
const LEGACY_CHAR_MAP = { jake: "kimo", tricky: "nora", fresh: "sami", ninja: "rayan", cyber: "maya", king: "tarik" };

let pgPool = null;
const fileProfiles = new Map();

function loadFileProfiles() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(PROFILES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(PROFILES_FILE, "utf8"));
      Object.entries(raw || {}).forEach(([k, v]) => fileProfiles.set(k, v));
    }
  } catch (e) {
    console.warn("Cloud file store init warning:", e.message);
  }
}

function saveFileProfiles() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const obj = Object.fromEntries(fileProfiles.entries());
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(obj, null, 2), "utf8");
  } catch (e) {
    console.warn("Cloud file store save warning:", e.message);
  }
}

async function initCloudStore() {
  if (process.env.DATABASE_URL) {
    try {
      const { Pool } = require("pg");
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false }
      });
      await pool.query(`
        CREATE TABLE IF NOT EXISTS kalima_profiles (
          account_key TEXT PRIMARY KEY,
          email TEXT,
          display_name TEXT,
          password_hash TEXT,
          provider TEXT,
          progress JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      pgPool = pool;
      console.log("✅ Cloud Sync PostgreSQL connecté (sauvegarde 100% permanente).");
      return;
    } catch (e) {
      console.error("⚠️ Connexion PostgreSQL échouée, fallback fichier local:", e.message);
      pgPool = null;
    }
  }
  loadFileProfiles();
  console.log("ℹ️ Cloud Sync actif en mode fichier local (ajoutez DATABASE_URL pour Postgres permanent).");
}

function sanitizeProgress(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const unlocked = new Set(DEFAULT_UNLOCKED_CHARS);
  if (Array.isArray(src.unlockedChars)) {
    src.unlockedChars.forEach((c) => {
      if (typeof c === "string" && /^[a-z0-9_-]{2,20}$/i.test(c)) {
        const low = c.toLowerCase();
        unlocked.add(LEGACY_CHAR_MAP[low] || low);
      }
    });
  }
  const num = (v, fallback = 0) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  };
  const rawSel = typeof src.selectedChar === "string" ? src.selectedChar.toLowerCase() : "kimo";
  const mappedSel = LEGACY_CHAR_MAP[rawSel] || rawSel;
  const unlockedBoards = new Set(DEFAULT_UNLOCKED_BOARDS);
  if (Array.isArray(src.unlockedBoards)) {
    src.unlockedBoards.forEach((b) => {
      if (typeof b === "string" && /^[a-z0-9_-]{2,20}$/i.test(b)) {
        unlockedBoards.add(b.toLowerCase());
      }
    });
  }
  const rawBoard = typeof src.selectedBoard === "string" ? src.selectedBoard.toLowerCase() : "classic";
  const rawUpg = src.upgrades && typeof src.upgrades === "object" ? src.upgrades : {};
  const clampLvl = (v) => Math.max(1, Math.min(5, num(v, 1)));
  return {
    coins: Math.min(9999999, num(src.coins, 0)),
    unlockedChars: Array.from(unlocked),
    selectedChar: unlocked.has(mappedSel) ? mappedSel : "kimo",
    unlockedBoards: Array.from(unlockedBoards),
    selectedBoard: unlockedBoards.has(rawBoard) ? rawBoard : "classic",
    hoverboards: Math.min(999, num(src.hoverboards, 2)),
    headstarts: Math.min(99, num(src.headstarts, 1)),
    upgrades: {
      jetpack: clampLvl(rawUpg.jetpack),
      sneakers: clampLvl(rawUpg.sneakers),
      magnet: clampLvl(rawUpg.magnet),
      mult: clampLvl(rawUpg.mult)
    },
    runnerBest: Math.min(99999999, num(src.runnerBest, 0)),
    runnerBestDist: Math.min(9999999, num(src.runnerBestDist, 0)),
    runnerAiWins: Math.min(999999, num(src.runnerAiWins, 0)),
    sudokuWins: Math.min(999999, num(src.sudokuWins, 0)),
    sudokuPlayed: Math.min(999999, num(src.sudokuPlayed, 0)),
    sudokuBestScore: Math.min(9999999, num(src.sudokuBestScore, 0)),
    missionState: src.missionState && typeof src.missionState === "object" ? src.missionState : null,
    playerName: typeof src.playerName === "string" ? src.playerName.trim().slice(0, 25) : "",
    playerPhoto: typeof src.playerPhoto === "string" ? src.playerPhoto.slice(0, 500) : "",
    updatedAt: num(src.updatedAt, Date.now())
  };
}

function mergeProgress(cloudRaw, localRaw, preferUnionMax = false) {
  const cloud = sanitizeProgress(cloudRaw);
  const local = sanitizeProgress(localRaw);
  const unlocked = new Set([...DEFAULT_UNLOCKED_CHARS, ...cloud.unlockedChars, ...local.unlockedChars]);
  const unlockedBoards = new Set([...DEFAULT_UNLOCKED_BOARDS, ...(cloud.unlockedBoards || []), ...(local.unlockedBoards || [])]);
  const localNewer = (local.updatedAt || 0) >= (cloud.updatedAt || 0);
  const newer = localNewer ? local : cloud;

  return {
    coins: preferUnionMax ? Math.max(cloud.coins, local.coins) : newer.coins,
    unlockedChars: Array.from(unlocked),
    selectedChar: unlocked.has(newer.selectedChar) ? newer.selectedChar : "kimo",
    unlockedBoards: Array.from(unlockedBoards),
    selectedBoard: unlockedBoards.has(newer.selectedBoard) ? newer.selectedBoard : "classic",
    hoverboards: preferUnionMax ? Math.max(cloud.hoverboards, local.hoverboards) : newer.hoverboards,
    headstarts: preferUnionMax ? Math.max(cloud.headstarts || 0, local.headstarts || 0) : (newer.headstarts || 0),
    upgrades: {
      jetpack: Math.max((cloud.upgrades && cloud.upgrades.jetpack) || 1, (local.upgrades && local.upgrades.jetpack) || 1),
      sneakers: Math.max((cloud.upgrades && cloud.upgrades.sneakers) || 1, (local.upgrades && local.upgrades.sneakers) || 1),
      magnet: Math.max((cloud.upgrades && cloud.upgrades.magnet) || 1, (local.upgrades && local.upgrades.magnet) || 1),
      mult: Math.max((cloud.upgrades && cloud.upgrades.mult) || 1, (local.upgrades && local.upgrades.mult) || 1)
    },
    runnerBest: Math.max(cloud.runnerBest, local.runnerBest),
    runnerBestDist: Math.max(cloud.runnerBestDist, local.runnerBestDist),
    runnerAiWins: Math.max(cloud.runnerAiWins, local.runnerAiWins),
    sudokuWins: Math.max(cloud.sudokuWins, local.sudokuWins),
    sudokuPlayed: Math.max(cloud.sudokuPlayed, local.sudokuPlayed),
    sudokuBestScore: Math.max(cloud.sudokuBestScore, local.sudokuBestScore),
    playerName: newer.playerName || cloud.playerName || local.playerName,
    playerPhoto: newer.playerPhoto || cloud.playerPhoto || local.playerPhoto,
    updatedAt: Math.max(cloud.updatedAt || 0, local.updatedAt || 0, Date.now())
  };
}

function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pin), salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPin(pin, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, keyHex] = stored.split(":");
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(String(pin), salt, 32);
  return keyBuf.length === derived.length && crypto.timingSafeEqual(keyBuf, derived);
}

function signCloudToken(accountKey) {
  const payload = Buffer.from(
    JSON.stringify({ accountKey, exp: Date.now() + 30 * 24 * 60 * 60 * 1000 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", CLOUD_SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyCloudToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", CLOUD_SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.accountKey || data.exp < Date.now()) return null;
    return data.accountKey;
  } catch (_) {
    return null;
  }
}

async function getProfile(accountKey) {
  if (pgPool) {
    const { rows } = await pgPool.query(
      "SELECT account_key, email, display_name, password_hash, provider, progress FROM kalima_profiles WHERE account_key = $1",
      [accountKey]
    );
    if (!rows.length) return null;
    const r = rows[0];
    return {
      accountKey: r.account_key,
      email: r.email || "",
      displayName: r.display_name || "",
      passwordHash: r.password_hash || "",
      provider: r.provider || "local",
      progress: sanitizeProgress(r.progress)
    };
  }
  const p = fileProfiles.get(accountKey);
  return p ? { ...p, progress: sanitizeProgress(p.progress) } : null;
}

async function upsertProfile(profile) {
  const clean = {
    accountKey: profile.accountKey,
    email: profile.email || "",
    displayName: profile.displayName || "",
    passwordHash: profile.passwordHash || "",
    provider: profile.provider || "local",
    progress: sanitizeProgress(profile.progress)
  };
  if (pgPool) {
    await pgPool.query(
      `INSERT INTO kalima_profiles (account_key, email, display_name, password_hash, provider, progress, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW())
       ON CONFLICT (account_key) DO UPDATE SET
         email = EXCLUDED.email,
         display_name = EXCLUDED.display_name,
         password_hash = EXCLUDED.password_hash,
         provider = EXCLUDED.provider,
         progress = EXCLUDED.progress,
         updated_at = NOW()`,
      [clean.accountKey, clean.email, clean.displayName, clean.passwordHash, clean.provider, JSON.stringify(clean.progress)]
    );
  } else {
    fileProfiles.set(clean.accountKey, clean);
    saveFileProfiles();
  }
  return clean;
}

function publicAccount(profile) {
  return {
    accountKey: profile.accountKey,
    email: profile.email,
    displayName: profile.displayName,
    provider: profile.provider
  };
}

const cloudStoreReady = initCloudStore();
app.use("/api/cloud", async (req, res, next) => {
  try { await cloudStoreReady; } catch (_) {}
  next();
});

app.get("/api/cloud/config", (req, res) => {
  res.json({
    ok: true,
    googleClientId: GOOGLE_CLIENT_ID,
    persistentDb: Boolean(pgPool),
    dbMode: pgPool ? "postgres" : "file"
  });
});

app.post("/api/cloud/auth", async (req, res) => {
  try {
    const { mode, identifier, pin, displayName, progress } = req.body || {};
    const cleanId = String(identifier || "").trim().toLowerCase().slice(0, 80);
    const cleanPin = String(pin || "").trim();
    if (cleanId.length < 3) {
      return res.status(400).json({ ok: false, error: "Identifiant / e-mail invalide (3 caractères min)." });
    }
    if (cleanPin.length < 4 || cleanPin.length > 32) {
      return res.status(400).json({ ok: false, error: "Le code PIN / mot de passe doit contenir 4 à 32 caractères." });
    }

    const accountKey = `local:${cleanId}`;
    const existing = await getProfile(accountKey);

    if (mode === "register") {
      if (existing) {
        return res.status(409).json({ ok: false, error: "Ce compte existe déjà. Utilisez Connexion." });
      }
      const cleanName = String(displayName || cleanId.split("@")[0]).trim().slice(0, 25);
      const saved = await upsertProfile({
        accountKey,
        email: cleanId,
        displayName: cleanName,
        passwordHash: hashPin(cleanPin),
        provider: "local",
        progress: sanitizeProgress(progress)
      });
      return res.json({
        ok: true,
        token: signCloudToken(accountKey),
        account: publicAccount(saved),
        progress: saved.progress
      });
    }

    if (!existing || !verifyPin(cleanPin, existing.passwordHash)) {
      return res.status(401).json({ ok: false, error: "Identifiant ou code PIN incorrect." });
    }
    const merged = mergeProgress(existing.progress, progress, true);
    const saved = await upsertProfile({ ...existing, progress: merged });
    return res.json({
      ok: true,
      token: signCloudToken(accountKey),
      account: publicAccount(saved),
      progress: saved.progress
    });
  } catch (e) {
    console.error("Cloud auth error:", e);
    return res.status(500).json({ ok: false, error: "Erreur serveur Cloud Sync." });
  }
});

app.post("/api/cloud/google", async (req, res) => {
  try {
    const { idToken, progress } = req.body || {};
    if (!idToken || typeof idToken !== "string") {
      return res.status(400).json({ ok: false, error: "Jeton Google manquant." });
    }
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!resp.ok) {
      return res.status(401).json({ ok: false, error: "Jeton Google invalide ou expiré." });
    }
    const info = await resp.json();
    if (!info.sub || (GOOGLE_CLIENT_ID && info.aud !== GOOGLE_CLIENT_ID)) {
      return res.status(401).json({ ok: false, error: "Client Google non autorisé." });
    }
    const accountKey = `google:${info.sub}`;
    const existing = await getProfile(accountKey);
    const merged = existing
      ? mergeProgress(existing.progress, progress, true)
      : sanitizeProgress(progress);
    const saved = await upsertProfile({
      accountKey,
      email: info.email || "",
      displayName: (info.name || info.given_name || info.email || "Joueur").slice(0, 25),
      passwordHash: "",
      provider: "google",
      progress: merged
    });
    return res.json({
      ok: true,
      token: signCloudToken(accountKey),
      account: publicAccount(saved),
      progress: saved.progress
    });
  } catch (e) {
    console.error("Google auth error:", e);
    return res.status(500).json({ ok: false, error: "Échec de vérification Google." });
  }
});

app.get("/api/cloud/progress", async (req, res) => {
  try {
    const accountKey = verifyCloudToken(req.headers.authorization);
    if (!accountKey) return res.status(401).json({ ok: false, error: "Session expirée." });
    const profile = await getProfile(accountKey);
    if (!profile) return res.status(404).json({ ok: false, error: "Compte introuvable." });
    return res.json({ ok: true, account: publicAccount(profile), progress: profile.progress });
  } catch (e) {
    console.error("Cloud get error:", e);
    return res.status(500).json({ ok: false, error: "Erreur lecture progression." });
  }
});

app.post("/api/cloud/progress", async (req, res) => {
  try {
    const accountKey = verifyCloudToken(req.headers.authorization);
    if (!accountKey) return res.status(401).json({ ok: false, error: "Session expirée." });
    const profile = await getProfile(accountKey);
    if (!profile) return res.status(404).json({ ok: false, error: "Compte introuvable." });
    const merged = mergeProgress(profile.progress, req.body?.progress, false);
    const saved = await upsertProfile({ ...profile, progress: merged });
    return res.json({ ok: true, account: publicAccount(saved), progress: saved.progress });
  } catch (e) {
    console.error("Cloud save error:", e);
    return res.status(500).json({ ok: false, error: "Erreur sauvegarde progression." });
  }
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  cloudStoreReady.finally(() => {
    server.listen(PORT, "0.0.0.0", () => {
      const ips = getLocalIpAddresses();
      console.log(`====================================================`);
      console.log(`🚀 KalimaPlay Multi-Mobile Server démarré sur le port ${PORT}`);
      console.log(`💻 Local:   http://localhost:${PORT}`);
      ips.forEach((ip) => {
        console.log(`📱 Mobile (Wi-Fi): http://${ip}:${PORT}`);
      });
      console.log(`====================================================`);
    });
  });
}

module.exports = server;
