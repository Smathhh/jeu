import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  Vibration,
  KeyboardAvoidingView,
  Platform,
  Image
} from "react-native";
import { io } from "socket.io-client";
import Constants from "expo-constants";
import { WORD_DATABASE, RAW_WORD_CATEGORIES } from "./words";

const ALL_CATEGORIES = Object.keys(RAW_WORD_CATEGORIES);

const TEAM_COLORS = [
  "#6366f1",
  "#ec4899",
  "#10b981",
  "#f59e0b",
  "#06b6d4",
  "#a855f7",
  "#ef4444",
  "#84cc16"
];

// Galerie de photos de profil illustrées (DiceBear Adventurer PNG)
const PHOTO_SEEDS = [
  "Yassine",
  "Sarah",
  "Amine",
  "Lina",
  "Karim",
  "Nour",
  "Mehdi",
  "Ines",
  "Omar",
  "Salma",
  "Zayd",
  "Aya"
];

function getAvatarUrl(seed) {
  return `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}

// Détection automatique de l'IP du serveur Backend pour le mode Online
function getAutoDetectedBackendUrl() {
  try {
    const debuggerHost =
      Constants.expoConfig?.hostUri ||
      Constants.manifest2?.extra?.expoGo?.debuggerHost ||
      Constants.manifest?.debuggerHost;
    if (debuggerHost) {
      const hostIp = debuggerHost.split(":")[0];
      if (hostIp && !hostIp.includes("expo.dev")) {
        return `http://${hostIp}:3000`;
      }
    }
  } catch (e) {}
  return "http://192.168.11.107:3000";
}

const DEFAULT_BACKEND_URL = getAutoDetectedBackendUrl();

export default function App() {
  // Navigation principale : 'MAIN_MENU' | 'OFFLINE' | 'ONLINE' | 'RULES'
  const [appMode, setAppMode] = useState("MAIN_MENU");

  // Profil du joueur (Nom + Photo)
  const [playerId] = useState(() => "mob_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7));
  const [playerName, setPlayerName] = useState("Yassine");
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const myPhotoUrl = getAvatarUrl(PHOTO_SEEDS[selectedPhotoIdx] || playerName || "Player");

  // Catégories sélectionnées (par défaut : toutes)
  const [selectedCategories, setSelectedCategories] = useState(ALL_CATEGORIES);

  // Paramètres communs de partie
  const [divisionMode, setDivisionMode] = useState("numTeams"); // 'numTeams' | 'playersPerTeam'
  const [numTeams, setNumTeams] = useState(2);
  const [playersPerTeam, setPlayersPerTeam] = useState(2);
  const [mainTimerSec, setMainTimerSec] = useState("60");
  const [stealTimerSec, setStealTimerSec] = useState("20");
  const [winningScore, setWinningScore] = useState("10");

  // ==================== ÉTAT MODE OFFLINE (1 SEUL TÉLÉPHONE - SANS SERVEUR) ====================
  const [offlineScreen, setOfflineScreen] = useState("setup"); // 'setup' | 'teams' | 'ready' | 'playing' | 'steal' | 'result' | 'victory'
  const [offlinePlayers, setOfflinePlayers] = useState([
    { id: "p1", name: "Yassine", photo: getAvatarUrl("Yassine") },
    { id: "p2", name: "Sarah", photo: getAvatarUrl("Sarah") },
    { id: "p3", name: "Amine", photo: getAvatarUrl("Amine") },
    { id: "p4", name: "Lina", photo: getAvatarUrl("Lina") }
  ]);
  const [newOfflineName, setNewOfflineName] = useState("");
  const [newOfflinePhotoIdx, setNewOfflinePhotoIdx] = useState(4);
  const [quickCount, setQuickCount] = useState("6");
  const [offlineTeams, setOfflineTeams] = useState([]);
  const [offlineTeamIdx, setOfflineTeamIdx] = useState(0);
  const [offlineWord, setOfflineWord] = useState(null);
  const [offlineUsedIds] = useState(() => new Set());
  const [offlineWordHidden, setOfflineWordHidden] = useState(false);
  const [offlineLastResult, setOfflineLastResult] = useState(null);
  const [offlineRemainingSec, setOfflineRemainingSec] = useState(60);
  const offlineTimerRef = useRef(null);

  // ==================== ÉTAT MODE ONLINE (MULTI-TÉLÉPHONES) ====================
  const [serverUrl, setServerUrl] = useState(DEFAULT_BACKEND_URL);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [connected, setConnected] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guessText, setGuessText] = useState("");
  const [room, setRoom] = useState(null);
  const [timer, setTimer] = useState({ remainingSec: 0, totalPhaseSec: 60 });
  const socketRef = useRef(null);

  // Connexion Socket.IO pour le mode Online
  useEffect(() => {
    connectToBackend(serverUrl);
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      stopOfflineTimer();
    };
  }, []);

  const connectToBackend = (url) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    const cleanUrl = url.trim().replace(/\/$/, "");
    const s = io(cleanUrl, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5
    });

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));

    s.on("room_state", (newRoom) => {
      setRoom((prev) => {
        if (prev && prev.status !== newRoom.status) {
          if (newRoom.status === "steal" || newRoom.status === "round_result") {
            Vibration.vibrate(400);
          }
        }
        return newRoom;
      });
      setTimer({
        remainingSec: newRoom.remainingSec || 0,
        totalPhaseSec: newRoom.totalPhaseSec || 60
      });
    });

    s.on("timer_tick", ({ remainingSec, totalPhaseSec }) => {
      setTimer({ remainingSec, totalPhaseSec });
    });

    socketRef.current = s;
  };

  // ==================== GESTION DES CATÉGORIES ====================
  const toggleCategory = (cat) => {
    if (selectedCategories.includes(cat)) {
      if (selectedCategories.length === 1) {
        Alert.alert("Attention", "Gardez au moins une catégorie sélectionnée !");
        return;
      }
      setSelectedCategories(selectedCategories.filter((c) => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  };

  // ==================== FONCTIONS MODE OFFLINE (1 SEUL TÉLÉPHONE) ====================
  const stopOfflineTimer = () => {
    if (offlineTimerRef.current) {
      clearInterval(offlineTimerRef.current);
      offlineTimerRef.current = null;
    }
  };

  const startOfflineCountdown = (seconds, onExpire) => {
    stopOfflineTimer();
    setOfflineRemainingSec(seconds);
    let rem = seconds;
    offlineTimerRef.current = setInterval(() => {
      rem -= 1;
      setOfflineRemainingSec(rem);
      if (rem <= 0) {
        stopOfflineTimer();
        Vibration.vibrate(400);
        onExpire();
      }
    }, 1000);
  };

  const addOfflinePlayer = () => {
    const clean = newOfflineName.trim();
    if (!clean) return;
    const photoSeed = PHOTO_SEEDS[newOfflinePhotoIdx % PHOTO_SEEDS.length] + "_" + clean;
    setOfflinePlayers([
      ...offlinePlayers,
      { id: "p_" + Date.now(), name: clean, photo: getAvatarUrl(photoSeed) }
    ]);
    setNewOfflineName("");
    setNewOfflinePhotoIdx((newOfflinePhotoIdx + 1) % PHOTO_SEEDS.length);
  };

  const generateOfflinePlayersByCount = () => {
    const count = parseInt(quickCount, 10);
    if (isNaN(count) || count < 2) {
      Alert.alert("Minimum 2", "Entrez au moins 2 personnes.");
      return;
    }
    const list = [];
    for (let i = 1; i <= count; i++) {
      const seed = PHOTO_SEEDS[(i - 1) % PHOTO_SEEDS.length] || `Joueur${i}`;
      list.push({
        id: "p_" + i + "_" + Date.now(),
        name: `Joueur ${i}`,
        photo: getAvatarUrl(seed + i)
      });
    }
    setOfflinePlayers(list);
  };

  const divideOfflineTeams = () => {
    if (offlinePlayers.length < 2) {
      Alert.alert("Attention", "Ajoutez au moins 2 joueurs !");
      return;
    }
    const shuffled = [...offlinePlayers];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    let tCount = 2;
    if (divisionMode === "numTeams") {
      tCount = Math.max(2, Math.min(numTeams, shuffled.length));
    } else {
      tCount = Math.max(2, Math.ceil(shuffled.length / Math.max(1, playersPerTeam)));
    }

    const teams = Array.from({ length: tCount }, (_, i) => ({
      id: i + 1,
      name: `Team ${i + 1}`,
      color: TEAM_COLORS[i % TEAM_COLORS.length],
      members: [],
      score: 0,
      explainerIdx: 0
    }));

    shuffled.forEach((p, idx) => {
      teams[idx % tCount].members.push(p);
    });

    setOfflineTeams(teams);
    setOfflineScreen("teams");
  };

  const drawOfflineWord = () => {
    const pool = WORD_DATABASE.filter((w) => selectedCategories.includes(w.category));
    const effectivePool = pool.length > 0 ? pool : WORD_DATABASE;
    let available = effectivePool.filter((w) => !offlineUsedIds.has(w.id));
    if (available.length === 0) {
      offlineUsedIds.clear();
      available = effectivePool;
    }
    const picked = available[Math.floor(Math.random() * available.length)];
    offlineUsedIds.add(picked.id);
    setOfflineWord(picked);
    setOfflineWordHidden(false);
    return picked;
  };

  const startOfflineMainTurn = () => {
    drawOfflineWord();
    setOfflineScreen("playing");
    const sec = Math.max(10, parseInt(mainTimerSec, 10) || 60);
    startOfflineCountdown(sec, () => {
      triggerOfflineStealPhase();
    });
  };

  const triggerOfflineStealPhase = () => {
    stopOfflineTimer();
    Vibration.vibrate(400);
    setOfflineScreen("steal");
    const sec = Math.max(5, parseInt(stealTimerSec, 10) || 20);
    startOfflineCountdown(sec, () => {
      finishOfflineTurn(null, false, "⏰ Le délai de l'autre Team est écoulé ! Aucun point.");
    });
  };

  const finishOfflineTurn = (winningTeamId, wasStolen, customDesc) => {
    stopOfflineTimer();
    const targetScore = Math.max(1, parseInt(winningScore, 10) || 10);
    let updatedTeams = [...offlineTeams];
    let winnerObj = null;

    if (winningTeamId) {
      updatedTeams = updatedTeams.map((t) => {
        if (t.id === winningTeamId) {
          const updated = { ...t, score: t.score + 1 };
          winnerObj = updated;
          return updated;
        }
        return t;
      });
    }

    // Avancer l'explicateur de l'équipe active
    const currentTeam = updatedTeams[offlineTeamIdx];
    if (currentTeam && currentTeam.members.length > 0) {
      currentTeam.explainerIdx = (currentTeam.explainerIdx + 1) % currentTeam.members.length;
    }

    setOfflineTeams(updatedTeams);
    setOfflineTeamIdx((offlineTeamIdx + 1) % updatedTeams.length);

    if (winnerObj && winnerObj.score >= targetScore) {
      setOfflineLastResult({
        icon: "🏆",
        title: `${winnerObj.name} gagne la partie !`,
        desc: `Score final atteint : ${winnerObj.score} points !`,
        winnerTeam: winnerObj
      });
      setOfflineScreen("victory");
      return;
    }

    if (winnerObj) {
      setOfflineLastResult({
        icon: wasStolen ? "⚡🎯" : "🎉",
        title: wasStolen
          ? `Point volé par ${winnerObj.name} ! (+1 pt)`
          : `Bravo ${winnerObj.name} ! (+1 pt)`,
        desc: customDesc || `${winnerObj.name} remporte le point de ce tour !`
      });
    } else {
      setOfflineLastResult({
        icon: "😅",
        title: "Aucun point ce tour-ci",
        desc: customDesc || "Personne n'a trouvé le mot."
      });
    }
    setOfflineScreen("result");
  };

  // ==================== FONCTIONS MODE ONLINE ====================
  const handleCreateOnlineRoom = () => {
    if (!playerName.trim()) {
      Alert.alert("Prénom requis", "Veuillez entrer votre prénom.");
      return;
    }
    if (!connected) {
      setShowServerConfig(true);
      Alert.alert(
        "Serveur non connecté",
        "Vérifiez que node server.js tourne sur votre PC ou utilisez le Mode Offline (1 seul téléphone) depuis le Menu Principal !"
      );
      return;
    }
    socketRef.current.emit("create_room", {
      playerName: playerName.trim(),
      playerId,
      playerPhoto: myPhotoUrl,
      settings: {
        divisionMode,
        numTeams,
        playersPerTeam,
        mainTimerSec: parseInt(mainTimerSec, 10) || 60,
        stealTimerSec: parseInt(stealTimerSec, 10) || 20,
        winningScore: parseInt(winningScore, 10) || 10,
        categories: selectedCategories
      }
    });
  };

  const handleJoinOnlineRoom = () => {
    if (!playerName.trim() || !joinCode.trim()) {
      Alert.alert("Champs requis", "Entrez votre prénom et le code de salle à 4 lettres.");
      return;
    }
    if (!connected) {
      setShowServerConfig(true);
      Alert.alert("Serveur non connecté", "Vérifiez l'adresse IP du serveur Backend en haut (🌐).");
      return;
    }
    socketRef.current.emit(
      "join_room",
      {
        roomCode: joinCode.trim().toUpperCase(),
        playerName: playerName.trim(),
        playerId,
        playerPhoto: myPhotoUrl
      },
      (res) => {
        if (!res || !res.ok) {
          Alert.alert("Erreur", res?.error || "Salle introuvable");
        }
      }
    );
  };

  const handleOnlineDivideTeams = () => {
    if (!room || room.players.length < 2) {
      Alert.alert("Pas assez de joueurs", "Ajoutez ou connectez au moins 2 personnes !");
      return;
    }
    socketRef.current.emit("update_settings", {
      divisionMode,
      numTeams,
      playersPerTeam,
      mainTimerSec: parseInt(mainTimerSec, 10) || 60,
      stealTimerSec: parseInt(stealTimerSec, 10) || 20,
      winningScore: parseInt(winningScore, 10) || 10,
      categories: selectedCategories
    });
    socketRef.current.emit("generate_teams");
  };

  const handleSubmitGuess = () => {
    if (!guessText.trim()) return;
    socketRef.current.emit("submit_guess", { guess: guessText.trim() });
    setGuessText("");
  };

  // Composant de sélection des catégories réutilisable (Offline & Online)
  const renderCategoriesSelector = () => (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.cardTitle}>🗂️ Catégories de Mots ({selectedCategories.length}/{ALL_CATEGORIES.length})</Text>
        <TouchableOpacity
          onPress={() =>
            setSelectedCategories(
              selectedCategories.length === ALL_CATEGORIES.length ? [ALL_CATEGORIES[0]] : ALL_CATEGORIES
            )
          }
        >
          <Text style={styles.linkText}>
            {selectedCategories.length === ALL_CATEGORIES.length ? "Réduire" : "Tout cocher"}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.chipsWrap}>
        {ALL_CATEGORIES.map((cat) => {
          const active = selectedCategories.includes(cat);
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, active && styles.catChipActive]}
              onPress={() => toggleCategory(cat)}
            >
              <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                {active ? "✅ " : "⬜ "}
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  // Composant de configuration des équipes et délais réutilisable
  const renderSettingsControls = (onActionPress, actionLabel) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>⚙️ Division des Teams & Délais</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.segBtn, divisionMode === "numTeams" && styles.segBtnActive]}
          onPress={() => setDivisionMode("numTeams")}
        >
          <Text style={styles.btnText}>Par nb de Teams</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, divisionMode === "playersPerTeam" && styles.segBtnActive]}
          onPress={() => setDivisionMode("playersPerTeam")}
        >
          <Text style={styles.btnText}>Personnes / Team</Text>
        </TouchableOpacity>
      </View>

      {divisionMode === "numTeams" ? (
        <View style={styles.stepperRow}>
          <Text style={styles.label}>Nombre de Teams : {numTeams}</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setNumTeams(Math.max(2, numTeams - 1))}>
              <Text style={styles.btnText}>−</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stepBtn} onPress={() => setNumTeams(Math.min(8, numTeams + 1))}>
              <Text style={styles.btnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.stepperRow}>
          <Text style={styles.label}>Personnes par Team : {playersPerTeam}</Text>
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => setPlayersPerTeam(Math.max(2, playersPerTeam - 1))}
            >
              <Text style={styles.btnText}>−</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.stepBtn}
              onPress={() => setPlayersPerTeam(Math.min(15, playersPerTeam + 1))}
            >
              <Text style={styles.btnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={[styles.row, { marginTop: 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>⏱️ Chrono (s)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={mainTimerSec}
            onChangeText={setMainTimerSec}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>⚡ Délai vol (s)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={stealTimerSec}
            onChangeText={setStealTimerSec}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>🏆 Score</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={winningScore}
            onChangeText={setWinningScore}
          />
        </View>
      </View>

      <TouchableOpacity style={[styles.ctaBtn, { marginTop: 16 }]} onPress={onActionPress}>
        <Text style={styles.ctaBtnText}>{actionLabel}</Text>
      </TouchableOpacity>
    </View>
  );

  const currentOfflineTeam = offlineTeams[offlineTeamIdx] || null;
  const currentOfflineExplainer =
    currentOfflineTeam && currentOfflineTeam.members.length > 0
      ? currentOfflineTeam.members[currentOfflineTeam.explainerIdx % currentOfflineTeam.members.length]
      : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* BARRE SUPÉRIEURE */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              stopOfflineTimer();
              setAppMode("MAIN_MENU");
            }}
          >
            <Text style={styles.brandTitle}>🎯 KalimaPlay</Text>
          </TouchableOpacity>

          <View style={styles.headerRight}>
            {appMode !== "MAIN_MENU" && (
              <TouchableOpacity
                style={styles.leaveBtn}
                onPress={() => {
                  stopOfflineTimer();
                  setRoom(null);
                  setAppMode("MAIN_MENU");
                }}
              >
                <Text style={styles.leaveBtnText}>🏠 Menu</Text>
              </TouchableOpacity>
            )}
            {appMode === "ONLINE" && (
              <TouchableOpacity
                style={[styles.iconBtn, connected ? styles.connectedDot : styles.disconnectedDot]}
                onPress={() => setShowServerConfig(!showServerConfig)}
              >
                <Text style={styles.iconBtnText}>🌐</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* CONFIG SERVEUR EN MODE ONLINE */}
        {appMode === "ONLINE" && showServerConfig && (
          <View style={styles.serverBox}>
            <Text style={styles.label}>🌐 Adresse IP du Serveur Backend (PC / Cloud) :</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={serverUrl}
                onChangeText={setServerUrl}
                placeholder="http://192.168.11.107:3000"
                placeholderTextColor="#64748b"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  connectToBackend(serverUrl);
                  setShowServerConfig(false);
                }}
              >
                <Text style={styles.btnText}>OK</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.helperText}>
              Statut : {connected ? "🟢 Connecté au serveur" : "🔴 Serveur non joint (lancez node server.js)"}
            </Text>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* ==================== MENU PRINCIPAL ==================== */}
          {appMode === "MAIN_MENU" && (
            <View>
              <View style={styles.heroCard}>
                <Image source={{ uri: myPhotoUrl }} style={styles.heroAvatar} />
                <Text style={styles.heroTitle}>KalimaPlay</Text>
                <Text style={styles.heroSubtitle}>
                  Jeu de Devinettes en Équipes • Français • العربية • English
                </Text>

                {/* Profil rapide avec photo */}
                <View style={styles.profileBox}>
                  <Text style={styles.label}>👤 Votre Profil (Nom & Photo) :</Text>
                  <TextInput
                    style={[styles.input, { marginBottom: 10, width: "100%" }]}
                    value={playerName}
                    onChangeText={setPlayerName}
                    placeholder="Votre prénom..."
                    placeholderTextColor="#64748b"
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.avatarPickerRow}>
                    {PHOTO_SEEDS.map((seed, idx) => {
                      const uri = getAvatarUrl(seed);
                      const isSel = selectedPhotoIdx === idx;
                      return (
                        <TouchableOpacity
                          key={seed}
                          onPress={() => setSelectedPhotoIdx(idx)}
                          style={[styles.avatarChoice, isSel && styles.avatarChoiceSelected]}
                        >
                          <Image source={{ uri }} style={styles.avatarThumb} />
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>

              {/* CHOIX DU MODE DE JEU : OFFLINE (1 TÉLÉPHONE) OU ONLINE (MULTI-TÉLÉPHONES) */}
              <TouchableOpacity
                style={[styles.modeCard, { borderColor: "#10b981" }]}
                onPress={() => {
                  setOfflineScreen("setup");
                  setAppMode("OFFLINE");
                }}
              >
                <View style={styles.modeIconBox}>
                  <Text style={styles.modeEmoji}>📱</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.modeTitle}>Mode Offline (1 Téléphone)</Text>
                    <View style={styles.tagGreen}>
                      <Text style={styles.tagText}>SANS SERVEUR</Text>
                    </View>
                  </View>
                  <Text style={styles.modeDesc}>
                    Jouez tous ensemble sur ce téléphone ! Divisez les personnes en Teams avec leurs photos, choisissez les catégories et passez le téléphone.
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeCard, { borderColor: "#6366f1" }]}
                onPress={() => setAppMode("ONLINE")}
              >
                <View style={[styles.modeIconBox, { backgroundColor: "#312e81" }]}>
                  <Text style={styles.modeEmoji}>🌐</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.modeTitle}>Mode Online (Multi-Mobiles)</Text>
                    <View style={styles.tagPurple}>
                      <Text style={styles.tagText}>{connected ? "🟢 EN LIGNE" : "WI-FI / CLOUD"}</Text>
                    </View>
                  </View>
                  <Text style={styles.modeDesc}>
                    Chaque personne joue sur son propre téléphone iOS ou Android avec un Code de Salle à 4 lettres !
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Aperçu rapide des catégories depuis le menu principal */}
              {renderCategoriesSelector()}
            </View>
          )}

          {/* ==================== MODE 1 : OFFLINE (1 SEUL TÉLÉPHONE) ==================== */}
          {appMode === "OFFLINE" && (
            <View>
              {/* ÉTAPE 1 : CONFIGURATION JOUEURS AVEC PHOTOS + CATÉGORIES */}
              {offlineScreen === "setup" && (
                <View>
                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>
                      👥 1. Les Participants ({offlinePlayers.length})
                    </Text>

                    {/* Génération rapide par nombre de personnes */}
                    <Text style={styles.label}>Générer selon le nombre de personnes :</Text>
                    <View style={[styles.row, { marginBottom: 14 }]}>
                      <TextInput
                        style={[styles.input, { width: 90, textAlign: "center", fontWeight: "800" }]}
                        keyboardType="numeric"
                        value={quickCount}
                        onChangeText={setQuickCount}
                      />
                      <TouchableOpacity
                        style={[styles.secondaryBtn, { flex: 1 }]}
                        onPress={generateOfflinePlayersByCount}
                      >
                        <Text style={styles.btnText}>⚡ Générer {quickCount} personnes</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Ajouter une personne avec son nom et sa photo */}
                    <Text style={styles.label}>Ou ajouter une personne avec sa photo :</Text>
                    <View style={styles.row}>
                      <TouchableOpacity
                        onPress={() => setNewOfflinePhotoIdx((newOfflinePhotoIdx + 1) % PHOTO_SEEDS.length)}
                        style={styles.avatarInputBtn}
                      >
                        <Image
                          source={{ uri: getAvatarUrl(PHOTO_SEEDS[newOfflinePhotoIdx % PHOTO_SEEDS.length]) }}
                          style={styles.avatarSmall}
                        />
                        <Text style={{ color: "#94a3b8", fontSize: 9 }}>Changer</Text>
                      </TouchableOpacity>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        value={newOfflineName}
                        onChangeText={setNewOfflineName}
                        placeholder="Prénom du joueur..."
                        placeholderTextColor="#64748b"
                      />
                      <TouchableOpacity style={styles.primaryBtn} onPress={addOfflinePlayer}>
                        <Text style={styles.btnText}>+ Ajouter</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Liste des joueurs avec leurs photos */}
                    <View style={[styles.chipsWrap, { marginTop: 14 }]}>
                      {offlinePlayers.map((p, idx) => (
                        <View key={p.id} style={styles.playerPhotoChip}>
                          <Image source={{ uri: p.photo }} style={styles.chipAvatar} />
                          <Text style={styles.chipText}>{p.name}</Text>
                          <TouchableOpacity
                            onPress={() =>
                              setOfflinePlayers(offlinePlayers.filter((_, i) => i !== idx))
                            }
                          >
                            <Text style={styles.removeBtnText}> ✕</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </View>

                  {renderCategoriesSelector()}
                  {renderSettingsControls(divideOfflineTeams, "🎲 Diviser en Teams & Continuer")}
                </View>
              )}

              {/* ÉTAPE 2 : APERÇU DES TEAMS AVEC PHOTOS */}
              {offlineScreen === "teams" && (
                <View>
                  <Text style={styles.sectionHeader}>🛡️ Équipes Formées</Text>
                  {offlineTeams.map((team) => (
                    <View
                      key={team.id}
                      style={[styles.card, { borderLeftWidth: 6, borderLeftColor: team.color }]}
                    >
                      <Text style={styles.cardTitle}>
                        {team.name} ({team.members.length} pers.)
                      </Text>
                      {team.members.map((m, idx) => (
                        <View key={m.id} style={styles.memberPhotoRow}>
                          <Image source={{ uri: m.photo }} style={styles.memberAvatar} />
                          <Text style={styles.memberLine}>
                            {idx + 1}. {m.name}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}

                  <View style={styles.row}>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, { flex: 1 }]}
                      onPress={() => setOfflineScreen("setup")}
                    >
                      <Text style={styles.btnText}>← Joueurs</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.secondaryBtn, { flex: 1 }]}
                      onPress={divideOfflineTeams}
                    >
                      <Text style={styles.btnText}>🔀 Mélanger</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.ctaBtn, { flex: 1.4 }]}
                      onPress={() => {
                        setOfflineTeamIdx(0);
                        setOfflineScreen("ready");
                      }}
                    >
                      <Text style={styles.ctaBtnText}>🚀 Jouer !</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* ÉTAPE 3 : PLATEAU DE JEU OFFLINE */}
              {(offlineScreen === "ready" ||
                offlineScreen === "playing" ||
                offlineScreen === "steal" ||
                offlineScreen === "result") && (
                <View>
                  {/* Scoreboard */}
                  <View style={styles.scoreboard}>
                    {offlineTeams.map((t, idx) => (
                      <View
                        key={t.id}
                        style={[
                          styles.scorePill,
                          { borderLeftColor: t.color },
                          idx === offlineTeamIdx && styles.activeScorePill
                        ]}
                      >
                        <Text style={styles.scoreTeamName}>{t.name}</Text>
                        <Text style={styles.scorePoints}>{t.score} pts</Text>
                      </View>
                    ))}
                  </View>

                  {/* PRÊT : PASSER LE TÉLÉPHONE À L'EXPLICATEUR (AVEC SA PHOTO) */}
                  {offlineScreen === "ready" && currentOfflineTeam && currentOfflineExplainer && (
                    <View style={[styles.card, { alignItems: "center" }]}>
                      <Text style={styles.turnBadge}>Tour de : {currentOfflineTeam.name}</Text>
                      <Image
                        source={{ uri: currentOfflineExplainer.photo }}
                        style={styles.explainerBigAvatar}
                      />
                      <Text style={styles.bigPrompt}>
                        Passez le téléphone à {currentOfflineExplainer.name} !
                      </Text>
                      <Text style={[styles.helperText, { textAlign: "center" }]}>
                        {currentOfflineExplainer.name} va voir le mot en Arabe, Français et Anglais et devra l'expliquer à son groupe sans le dire !
                      </Text>
                      <TouchableOpacity
                        style={[styles.ctaBtn, { width: "100%", marginTop: 12 }]}
                        onPress={startOfflineMainTurn}
                      >
                        <Text style={styles.ctaBtnText}>
                          👁️ Voir le Mot & Démarrer le Chrono
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* EN COURS OU DÉLAI DE VOL */}
                  {(offlineScreen === "playing" || offlineScreen === "steal") && offlineWord && (
                    <View style={styles.card}>
                      <View
                        style={[
                          styles.phaseBanner,
                          offlineScreen === "steal" && styles.stealBanner
                        ]}
                      >
                        <View style={styles.row}>
                          {currentOfflineExplainer && (
                            <Image
                              source={{ uri: currentOfflineExplainer.photo }}
                              style={styles.chipAvatar}
                            />
                          )}
                          <Text style={styles.phaseTitle}>
                            {offlineScreen === "playing"
                              ? `🎤 ${currentOfflineTeam?.name} devine (${currentOfflineExplainer?.name})`
                              : `⚡ DÉLAI BONUS POUR L'AUTRE TEAM !`}
                          </Text>
                        </View>
                        <Text style={styles.timerNumber}>{offlineRemainingSec}s</Text>
                      </View>

                      <View style={styles.rowBetween}>
                        <Text style={styles.categoryTag}>{offlineWord.category}</Text>
                        <TouchableOpacity
                          onPress={() => setOfflineWordHidden(!offlineWordHidden)}
                        >
                          <Text style={styles.linkText}>
                            {offlineWordHidden ? "👁️ Afficher le mot" : "🙈 Masquer le mot"}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {!offlineWordHidden ? (
                        <View style={styles.wordCard}>
                          <Text style={styles.langLabel}>العربية</Text>
                          <Text style={styles.wordAr}>{offlineWord.ar}</Text>
                          <View style={styles.divider} />
                          <Text style={styles.langLabel}>FRANÇAIS</Text>
                          <Text style={styles.wordFr}>{offlineWord.fr}</Text>
                          <View style={styles.divider} />
                          <Text style={styles.langLabel}>ENGLISH</Text>
                          <Text style={styles.wordEn}>{offlineWord.en}</Text>
                        </View>
                      ) : (
                        <View style={styles.wordCard}>
                          <Text style={styles.helperText}>
                            🔒 Mot masqué ! Appuyez sur "Afficher le mot" pour le revoir.
                          </Text>
                        </View>
                      )}

                      {offlineScreen === "playing" ? (
                        <View style={{ gap: 10 }}>
                          <TouchableOpacity
                            style={styles.successBtn}
                            onPress={() =>
                              finishOfflineTurn(currentOfflineTeam.id, false)
                            }
                          >
                            <Text style={styles.ctaBtnText}>
                              ✅ Trouvé par notre groupe ! (+1 pt)
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.warningBtn}
                            onPress={triggerOfflineStealPhase}
                          >
                            <Text style={styles.ctaBtnText}>
                              ❓ Ne sait pas ➡️ Délai pour l'autre Team
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.secondaryBtn}
                            onPress={drawOfflineWord}
                          >
                            <Text style={styles.btnText}>🔄 Changer de mot</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View style={{ gap: 10 }}>
                          <Text style={styles.guesserPrompt}>
                            ⚡ Le groupe n'a pas trouvé ! Si l'autre Team devine pendant ce délai, elle prend +1 point :
                          </Text>
                          {offlineTeams
                            .filter((_, idx) => idx !== offlineTeamIdx)
                            .map((ot) => (
                              <TouchableOpacity
                                key={ot.id}
                                style={styles.successBtn}
                                onPress={() => finishOfflineTurn(ot.id, true)}
                              >
                                <Text style={styles.ctaBtnText}>
                                  ✅ {ot.name} a deviné juste ! (+1 pt)
                                </Text>
                              </TouchableOpacity>
                            ))}
                          <TouchableOpacity
                            style={styles.dangerBtn}
                            onPress={() =>
                              finishOfflineTurn(null, false, "Aucune équipe n'a trouvé le mot.")
                            }
                          >
                            <Text style={styles.btnText}>❌ Personne n'a trouvé (0 pt)</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}

                  {/* RÉSULTAT DU TOUR OFFLINE */}
                  {offlineScreen === "result" && offlineLastResult && (
                    <View style={[styles.card, { alignItems: "center" }]}>
                      <Text style={{ fontSize: 44 }}>{offlineLastResult.icon}</Text>
                      <Text style={styles.bigPrompt}>{offlineLastResult.title}</Text>
                      <Text style={styles.helperText}>{offlineLastResult.desc}</Text>
                      {offlineWord && (
                        <View style={[styles.wordCard, { width: "100%" }]}>
                          <Text style={styles.wordAr}>{offlineWord.ar}</Text>
                          <Text style={styles.wordFr}>{offlineWord.fr}</Text>
                          <Text style={styles.wordEn}>{offlineWord.en}</Text>
                        </View>
                      )}
                      <TouchableOpacity
                        style={[styles.ctaBtn, { width: "100%" }]}
                        onPress={() => setOfflineScreen("ready")}
                      >
                        <Text style={styles.ctaBtnText}>➡️ Tour Suivant</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* VICTOIRE OFFLINE */}
              {offlineScreen === "victory" && (
                <View style={[styles.card, { alignItems: "center" }]}>
                  <Text style={{ fontSize: 52 }}>🏆</Text>
                  <Text style={styles.bigPrompt}>{offlineLastResult?.title}</Text>
                  <Text style={styles.helperText}>{offlineLastResult?.desc}</Text>
                  <TouchableOpacity
                    style={[styles.ctaBtn, { width: "100%", marginTop: 14 }]}
                    onPress={() => {
                      setOfflineTeams(
                        offlineTeams.map((t) => ({ ...t, score: 0, explainerIdx: 0 }))
                      );
                      setOfflineTeamIdx(0);
                      setOfflineScreen("ready");
                    }}
                  >
                    <Text style={styles.ctaBtnText}>🔄 Rejouer avec les mêmes Teams</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* ==================== MODE 2 : ONLINE (MULTI-TÉLÉPHONES) ==================== */}
          {appMode === "ONLINE" && (
            <View>
              {!room && (
                <View>
                  {/* Aperçu du joueur avec sa photo */}
                  <View style={[styles.card, styles.row]}>
                    <Image source={{ uri: myPhotoUrl }} style={styles.memberAvatar} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{playerName || "Joueur"}</Text>
                      <Text style={styles.helperText}>
                        Statut Serveur : {connected ? "🟢 Connecté" : "🔴 Non connecté (Appuyez sur 🌐)"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>📲 Rejoindre une Salle</Text>
                    <Text style={styles.label}>Code de la Salle (4 lettres) :</Text>
                    <TextInput
                      style={[styles.input, styles.codeInput]}
                      value={joinCode}
                      onChangeText={(t) => setJoinCode(t.toUpperCase())}
                      placeholder="AB12"
                      placeholderTextColor="#64748b"
                      maxLength={4}
                      autoCapitalize="characters"
                    />
                    <TouchableOpacity
                      style={[styles.ctaBtn, { marginTop: 14 }]}
                      onPress={handleJoinOnlineRoom}
                    >
                      <Text style={styles.ctaBtnText}>🚀 Rejoindre avec mon téléphone</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>👑 Créer une Nouvelle Salle</Text>
                    <Text style={styles.helperText}>
                      Créez une salle pour que chaque joueur rejoigne sur son téléphone avec sa photo.
                    </Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateOnlineRoom}>
                      <Text style={styles.btnText}>✨ Créer une Salle Multi-Mobile</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* LOBBY ONLINE AVEC PHOTOS & CATÉGORIES */}
              {room && room.status === "lobby" && (
                <View>
                  <View style={styles.inviteCard}>
                    <Text style={styles.inviteLabel}>CODE DE LA SALLE :</Text>
                    <Text style={styles.bigCode}>{room.code}</Text>
                    <Text style={styles.helperText}>
                      Chaque personne entre ce code sur son téléphone !
                    </Text>
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>
                      📱 Joueurs connectés ({room.players.length})
                    </Text>
                    <View style={styles.chipsWrap}>
                      {room.players.map((p) => (
                        <View
                          key={p.id}
                          style={[
                            styles.playerPhotoChip,
                            p.id === room.myPlayerId && styles.myChip
                          ]}
                        >
                          <Image
                            source={{ uri: p.photo || getAvatarUrl(p.name) }}
                            style={styles.chipAvatar}
                          />
                          <Text style={styles.chipText}>
                            {p.id === room.hostId ? "👑 " : ""}
                            {p.name}
                          </Text>
                        </View>
                      ))}
                    </View>

                    {room.isHost && (
                      <View style={{ marginTop: 16 }}>
                        <Text style={styles.label}>Ajouter une personne supplémentaire :</Text>
                        <View style={styles.row}>
                          <TextInput
                            style={[styles.input, { flex: 1 }]}
                            value={guestName}
                            onChangeText={setGuestName}
                            placeholder="Prénom..."
                            placeholderTextColor="#64748b"
                          />
                          <TouchableOpacity
                            style={styles.secondaryBtn}
                            onPress={() => {
                              if (guestName.trim()) {
                                socketRef.current.emit("add_guest_player", {
                                  name: guestName.trim(),
                                  photo: getAvatarUrl(guestName.trim())
                                });
                                setGuestName("");
                              }
                            }}
                          >
                            <Text style={styles.btnText}>+ Ajouter</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>

                  {room.isHost ? (
                    <View>
                      {renderCategoriesSelector()}
                      {renderSettingsControls(handleOnlineDivideTeams, "🎲 Diviser en Teams")}
                    </View>
                  ) : (
                    <View style={styles.warningBox}>
                      <Text style={styles.warningText}>
                        ⏳ En attente que l'hôte choisisse les catégories et divise les équipes...
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* APERÇU DES TEAMS ONLINE AVEC PHOTOS */}
              {room && room.status === "teams_preview" && (
                <View>
                  <Text style={styles.sectionHeader}>
                    🛡️ Vous êtes dans : {room.myTeamName || "Team"}
                  </Text>
                  {room.teams.map((team) => (
                    <View
                      key={team.id}
                      style={[styles.card, { borderLeftWidth: 6, borderLeftColor: team.color }]}
                    >
                      <Text style={styles.cardTitle}>
                        {team.name} ({team.members.length} pers.)
                      </Text>
                      {team.members.map((m, idx) => (
                        <View key={m.id} style={styles.memberPhotoRow}>
                          <Image
                            source={{ uri: m.photo || getAvatarUrl(m.name) }}
                            style={styles.memberAvatar}
                          />
                          <Text style={styles.memberLine}>
                            {idx + 1}. {m.name} {m.id === room.myPlayerId ? "⭐ (Vous)" : ""}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}

                  {room.isHost && (
                    <View style={styles.row}>
                      <TouchableOpacity
                        style={[styles.secondaryBtn, { flex: 1 }]}
                        onPress={() => socketRef.current.emit("generate_teams")}
                      >
                        <Text style={styles.btnText}>🔀 Mélanger</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.ctaBtn, { flex: 1.5 }]}
                        onPress={() => socketRef.current.emit("start_match")}
                      >
                        <Text style={styles.ctaBtnText}>🚀 Lancer le Jeu !</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              {/* PLATEAU DE JEU ONLINE */}
              {room &&
                (room.status === "ready" ||
                  room.status === "playing" ||
                  room.status === "steal" ||
                  room.status === "round_result") && (
                  <View>
                    <View style={styles.scoreboard}>
                      {room.teams.map((t) => (
                        <View
                          key={t.id}
                          style={[
                            styles.scorePill,
                            { borderLeftColor: t.color },
                            t.id === room.activeTeamId && styles.activeScorePill
                          ]}
                        >
                          <Text style={styles.scoreTeamName}>{t.name}</Text>
                          <Text style={styles.scorePoints}>{t.score} pts</Text>
                        </View>
                      ))}
                    </View>

                    {room.status === "ready" && (
                      <View style={[styles.card, { alignItems: "center" }]}>
                        <Text style={styles.turnBadge}>Tour de : {room.activeTeamName}</Text>
                        <Image
                          source={{
                            uri: room.explainerPhoto || getAvatarUrl(room.explainerName)
                          }}
                          style={styles.explainerBigAvatar}
                        />
                        <Text style={styles.bigPrompt}>
                          C'est à {room.explainerName} d'expliquer le mot !
                        </Text>
                        {room.myRole === "explainer" || room.isHost ? (
                          <TouchableOpacity
                            style={[styles.ctaBtn, { width: "100%", marginTop: 14 }]}
                            onPress={() => socketRef.current.emit("start_turn")}
                          >
                            <Text style={styles.ctaBtnText}>
                              👁️ Voir mon Mot Secret & Démarrer le Chrono
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={styles.helperText}>
                            📱 Dès que {room.explainerName} démarre, vous pourrez taper le mot sur votre téléphone !
                          </Text>
                        )}
                      </View>
                    )}

                    {(room.status === "playing" || room.status === "steal") && (
                      <View style={styles.card}>
                        <View
                          style={[
                            styles.phaseBanner,
                            room.status === "steal" && styles.stealBanner
                          ]}
                        >
                          <View style={styles.row}>
                            <Image
                              source={{
                                uri: room.explainerPhoto || getAvatarUrl(room.explainerName)
                              }}
                              style={styles.chipAvatar}
                            />
                            <Text style={styles.phaseTitle}>
                              {room.status === "playing"
                                ? `🎤 ${room.activeTeamName} (${room.explainerName})`
                                : `⚡ DÉLAI BONUS AUTRE TEAM !`}
                            </Text>
                          </View>
                          <Text style={styles.timerNumber}>{timer.remainingSec}s</Text>
                        </View>

                        {room.myRole === "explainer" && room.secretWord && (
                          <View>
                            <Text style={styles.categoryTag}>{room.secretWord.category}</Text>
                            <View style={styles.wordCard}>
                              <Text style={styles.langLabel}>العربية</Text>
                              <Text style={styles.wordAr}>{room.secretWord.ar}</Text>
                              <View style={styles.divider} />
                              <Text style={styles.langLabel}>FRANÇAIS</Text>
                              <Text style={styles.wordFr}>{room.secretWord.fr}</Text>
                              <View style={styles.divider} />
                              <Text style={styles.langLabel}>ENGLISH</Text>
                              <Text style={styles.wordEn}>{room.secretWord.en}</Text>
                            </View>

                            {room.status === "playing" ? (
                              <View style={{ gap: 10 }}>
                                <TouchableOpacity
                                  style={styles.successBtn}
                                  onPress={() => socketRef.current.emit("team_found_oral")}
                                >
                                  <Text style={styles.ctaBtnText}>
                                    ✅ Mon groupe a trouvé ! (+1 pt)
                                  </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={styles.warningBtn}
                                  onPress={() => socketRef.current.emit("team_dont_know")}
                                >
                                  <Text style={styles.ctaBtnText}>
                                    ❓ Ne sait pas ➡️ Délai à l'autre Team
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            ) : (
                              <View style={{ gap: 10 }}>
                                {room.teams
                                  .filter((t) => t.id !== room.activeTeamId)
                                  .map((ot) => (
                                    <TouchableOpacity
                                      key={ot.id}
                                      style={styles.successBtn}
                                      onPress={() =>
                                        socketRef.current.emit("other_team_stole_oral", {
                                          winningTeamId: ot.id
                                        })
                                      }
                                    >
                                      <Text style={styles.ctaBtnText}>
                                        ✅ {ot.name} a deviné juste ! (+1 pt)
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                <TouchableOpacity
                                  style={styles.dangerBtn}
                                  onPress={() => socketRef.current.emit("nobody_found")}
                                >
                                  <Text style={styles.btnText}>❌ Personne n'a trouvé</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        )}

                        {((room.status === "playing" && room.myRole === "guesser") ||
                          (room.status === "steal" && room.myRole === "opponent")) && (
                          <View>
                            <Text style={styles.guesserPrompt}>
                              {room.status === "playing"
                                ? `🧠 Écoutez ${room.explainerName} et tapez le mot (FR / AR / EN) :`
                                : `⚡ DÉLAI BONUS ! Tapez le mot pour voler +1 point :`}
                            </Text>
                            <View style={styles.row}>
                              <TextInput
                                style={[styles.input, { flex: 1 }]}
                                value={guessText}
                                onChangeText={setGuessText}
                                placeholder="Votre réponse..."
                                placeholderTextColor="#64748b"
                                onSubmitEditing={handleSubmitGuess}
                              />
                              <TouchableOpacity style={styles.ctaBtn} onPress={handleSubmitGuess}>
                                <Text style={styles.ctaBtnText}>Envoyer</Text>
                              </TouchableOpacity>
                            </View>
                            {room.status === "playing" && (
                              <TouchableOpacity
                                style={[styles.warningBtn, { marginTop: 12 }]}
                                onPress={() => socketRef.current.emit("team_dont_know")}
                              >
                                <Text style={styles.ctaBtnText}>
                                  ❓ On ne sait pas ➡️ Passer à l'autre Team
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        )}

                        {room.myRole !== "explainer" &&
                          !(
                            (room.status === "playing" && room.myRole === "guesser") ||
                            (room.status === "steal" && room.myRole === "opponent")
                          ) && (
                            <View style={styles.spectatorBox}>
                              <Text style={styles.spectatorText}>
                                👀 L'autre équipe joue... Si elle ne sait pas, votre téléphone va se débloquer avec un délai bonus pour voler le point !
                              </Text>
                            </View>
                          )}
                      </View>
                    )}

                    {room.status === "round_result" && (
                      <View style={[styles.card, { alignItems: "center" }]}>
                        <Text style={styles.bigPrompt}>
                          {room.lastRoundResult?.icon} {room.lastRoundResult?.title}
                        </Text>
                        <Text style={styles.helperText}>{room.lastRoundResult?.description}</Text>
                        {room.secretWord && (
                          <View style={[styles.wordCard, { width: "100%" }]}>
                            <Text style={styles.wordAr}>{room.secretWord.ar}</Text>
                            <Text style={styles.wordFr}>{room.secretWord.fr}</Text>
                            <Text style={styles.wordEn}>{room.secretWord.en}</Text>
                          </View>
                        )}
                        <TouchableOpacity
                          style={[styles.ctaBtn, { width: "100%" }]}
                          onPress={() => socketRef.current.emit("next_turn")}
                        >
                          <Text style={styles.ctaBtnText}>➡️ Tour Suivant</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}

              {room && room.status === "victory" && (
                <View style={[styles.card, { alignItems: "center" }]}>
                  <Text style={styles.bigCode}>🏆 VICTOIRE !</Text>
                  <TouchableOpacity
                    style={[styles.ctaBtn, { marginTop: 16, width: "100%" }]}
                    onPress={() => socketRef.current.emit("play_again")}
                  >
                    <Text style={styles.ctaBtnText}>🔄 Rejouer une partie</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#0f172a" },
  scrollContent: { padding: 16, paddingBottom: 48 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#1e293b",
    borderBottomWidth: 1,
    borderBottomColor: "#334155"
  },
  brandTitle: { color: "#f8fafc", fontSize: 20, fontWeight: "900" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#334155"
  },
  connectedDot: { borderWidth: 1.5, borderColor: "#10b981" },
  disconnectedDot: { borderWidth: 1.5, borderColor: "#ef4444" },
  iconBtnText: { fontSize: 16 },
  leaveBtn: {
    backgroundColor: "#334155",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8
  },
  leaveBtnText: { color: "#f8fafc", fontSize: 13, fontWeight: "700" },
  serverBox: {
    backgroundColor: "#1e293b",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#475569"
  },
  heroCard: {
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 18,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#334155"
  },
  heroAvatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: "#ec4899",
    marginBottom: 8
  },
  heroTitle: { color: "#f8fafc", fontSize: 26, fontWeight: "900" },
  heroSubtitle: { color: "#94a3b8", fontSize: 12, marginBottom: 14, textAlign: "center" },
  profileBox: {
    width: "100%",
    backgroundColor: "#0f172a",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#334155"
  },
  avatarPickerRow: { flexDirection: "row", marginTop: 4 },
  avatarChoice: {
    marginRight: 10,
    padding: 3,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: "transparent"
  },
  avatarChoiceSelected: { borderColor: "#ec4899", backgroundColor: "#831843" },
  avatarThumb: { width: 44, height: 44, borderRadius: 22 },
  modeCard: {
    backgroundColor: "#1e293b",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  modeIconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: "#064e3b",
    alignItems: "center",
    justifyContent: "center"
  },
  modeEmoji: { fontSize: 28 },
  modeTitle: { color: "#f8fafc", fontSize: 16, fontWeight: "900" },
  modeDesc: { color: "#94a3b8", fontSize: 12, marginTop: 4, lineHeight: 17 },
  tagGreen: {
    backgroundColor: "#065f46",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  tagPurple: {
    backgroundColor: "#3730a3",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  tagText: { color: "#ffffff", fontSize: 10, fontWeight: "800" },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#334155"
  },
  inviteCard: {
    backgroundColor: "#312e81",
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#6366f1"
  },
  inviteLabel: { color: "#cbd5e1", fontSize: 12, fontWeight: "700" },
  bigCode: { color: "#f472b6", fontSize: 38, fontWeight: "900", letterSpacing: 6, marginVertical: 4 },
  cardTitle: { color: "#f8fafc", fontSize: 16, fontWeight: "800", marginBottom: 10 },
  label: { color: "#cbd5e1", fontSize: 13, fontWeight: "600", marginBottom: 6 },
  helperText: { color: "#94a3b8", fontSize: 13, marginBottom: 8, lineHeight: 18 },
  linkText: { color: "#38bdf8", fontSize: 12, fontWeight: "700" },
  input: {
    backgroundColor: "#0f172a",
    color: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#334155"
  },
  codeInput: { fontSize: 22, fontWeight: "900", textAlign: "center", letterSpacing: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8
  },
  primaryBtn: {
    backgroundColor: "#6366f1",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center"
  },
  secondaryBtn: {
    backgroundColor: "#334155",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center"
  },
  ctaBtn: {
    backgroundColor: "#ec4899",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center"
  },
  successBtn: {
    backgroundColor: "#10b981",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },
  warningBtn: {
    backgroundColor: "#f59e0b",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },
  dangerBtn: {
    backgroundColor: "#ef4444",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center"
  },
  btnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  ctaBtnText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  playerPhotoChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: "#475569",
    gap: 8
  },
  chipAvatar: { width: 28, height: 28, borderRadius: 14 },
  avatarInputBtn: { alignItems: "center", justifyContent: "center" },
  avatarSmall: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: "#ec4899" },
  memberPhotoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#0f172a"
  },
  memberAvatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: "#6366f1" },
  explainerBigAvatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#ec4899",
    marginVertical: 10
  },
  removeBtnText: { color: "#fda4af", fontWeight: "900", fontSize: 14 },
  myChip: { backgroundColor: "#831843", borderColor: "#ec4899" },
  chipText: { color: "#f8fafc", fontWeight: "600", fontSize: 13 },
  catChip: {
    backgroundColor: "#0f172a",
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155"
  },
  catChipActive: { backgroundColor: "#312e81", borderColor: "#818cf8" },
  catChipText: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  catChipTextActive: { color: "#ffffff", fontWeight: "800" },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: "#0f172a",
    borderRadius: 10,
    alignItems: "center"
  },
  segBtnActive: { backgroundColor: "#6366f1" },
  stepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12
  },
  stepBtn: {
    width: 42,
    height: 40,
    backgroundColor: "#334155",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  warningBox: {
    backgroundColor: "#451a03",
    borderColor: "#f59e0b",
    borderWidth: 1,
    padding: 14,
    borderRadius: 12
  },
  warningText: { color: "#fde68a", fontWeight: "600", textAlign: "center" },
  sectionHeader: { color: "#f472b6", fontSize: 16, fontWeight: "800", marginBottom: 12 },
  memberLine: { color: "#e2e8f0", fontSize: 15, fontWeight: "600" },
  scoreboard: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  scorePill: {
    flex: 1,
    minWidth: 130,
    backgroundColor: "#1e293b",
    padding: 10,
    borderRadius: 12,
    borderLeftWidth: 5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  activeScorePill: { borderColor: "#818cf8", borderWidth: 1.5 },
  scoreTeamName: { color: "#f8fafc", fontWeight: "800", fontSize: 14 },
  scorePoints: { color: "#f472b6", fontWeight: "900", fontSize: 16 },
  turnBadge: { color: "#a5b4fc", fontWeight: "800", fontSize: 14 },
  bigPrompt: { color: "#f8fafc", fontSize: 19, fontWeight: "800", marginBottom: 6, textAlign: "center" },
  phaseBanner: {
    backgroundColor: "#312e81",
    padding: 12,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12
  },
  stealBanner: { backgroundColor: "#78350f", borderWidth: 1.5, borderColor: "#f59e0b" },
  phaseTitle: { color: "#f8fafc", fontWeight: "800", fontSize: 13 },
  timerNumber: { color: "#f472b6", fontWeight: "900", fontSize: 22 },
  categoryTag: {
    backgroundColor: "#831843",
    color: "#f9a8d4",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    fontSize: 12,
    fontWeight: "700"
  },
  wordCard: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155"
  },
  langLabel: { color: "#64748b", fontSize: 11, fontWeight: "700", marginBottom: 2 },
  wordAr: { color: "#38bdf8", fontSize: 30, fontWeight: "900", marginBottom: 6 },
  wordFr: { color: "#f8fafc", fontSize: 25, fontWeight: "900", marginBottom: 6 },
  wordEn: { color: "#a7f3d0", fontSize: 23, fontWeight: "800" },
  divider: { height: 1, backgroundColor: "#1e293b", width: "80%", marginVertical: 8 },
  guesserPrompt: { color: "#a7f3d0", fontWeight: "700", fontSize: 14, marginBottom: 10 },
  spectatorBox: {
    padding: 20,
    backgroundColor: "#0f172a",
    borderRadius: 14,
    alignItems: "center"
  },
  spectatorText: { color: "#94a3b8", textAlign: "center", lineHeight: 20 }
});
