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
  Platform
} from "react-native";
import { io } from "socket.io-client";
import Constants from "expo-constants";

// Détecte automatiquement l'adresse IP Wi-Fi du PC qui fait tourner Expo + le serveur Node.js (ex: 192.168.11.107)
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
  const [serverUrl, setServerUrl] = useState(DEFAULT_BACKEND_URL);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [connected, setConnected] = useState(false);

  const [playerId] = useState(() => "mob_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7));
  const [playerName, setPlayerName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guessText, setGuessText] = useState("");

  // Paramètres hôte
  const [divisionMode, setDivisionMode] = useState("numTeams");
  const [numTeams, setNumTeams] = useState(2);
  const [playersPerTeam, setPlayersPerTeam] = useState(2);
  const [mainTimerSec, setMainTimerSec] = useState("60");
  const [stealTimerSec, setStealTimerSec] = useState("20");
  const [winningScore, setWinningScore] = useState("10");

  const [room, setRoom] = useState(null);
  const [timer, setTimer] = useState({ remainingSec: 0, totalPhaseSec: 60 });

  const socketRef = useRef(null);

  useEffect(() => {
    connectToBackend(serverUrl);
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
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

  const handleCreateRoom = () => {
    if (!playerName.trim()) {
      Alert.alert("Prénom requis", "Veuillez entrer votre prénom.");
      return;
    }
    if (!connected) {
      Alert.alert("Serveur non connecté", "Vérifiez l'adresse IP du serveur Backend (bouton 🌐 en haut).");
      return;
    }
    socketRef.current.emit("create_room", { playerName: playerName.trim(), playerId });
  };

  const handleJoinRoom = () => {
    if (!playerName.trim() || !joinCode.trim()) {
      Alert.alert("Champs requis", "Entrez votre prénom et le code à 4 lettres.");
      return;
    }
    if (!connected) {
      Alert.alert("Serveur non connecté", "Vérifiez l'adresse IP du serveur Backend (bouton 🌐 en haut).");
      return;
    }
    socketRef.current.emit(
      "join_room",
      { roomCode: joinCode.trim().toUpperCase(), playerName: playerName.trim(), playerId },
      (res) => {
        if (!res || !res.ok) {
          Alert.alert("Erreur", res?.error || "Salle introuvable");
        }
      }
    );
  };

  const handleDivideTeams = () => {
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
      winningScore: parseInt(winningScore, 10) || 10
    });
    socketRef.current.emit("generate_teams");
  };

  const handleSubmitGuess = () => {
    if (!guessText.trim()) return;
    socketRef.current.emit("submit_guess", { guess: guessText.trim() });
    setGuessText("");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* HEADER MOBILE */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>📱 KalimaPlay</Text>
            <Text style={styles.brandSub}>iOS & Android • FR / العربية / EN</Text>
          </View>
          <View style={styles.headerRight}>
            {room && (
              <View style={styles.roomBadge}>
                <Text style={styles.roomBadgeText}>{room.code}</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.iconBtn, connected ? styles.connectedDot : styles.disconnectedDot]}
              onPress={() => setShowServerConfig(!showServerConfig)}
            >
              <Text style={styles.iconBtnText}>🌐</Text>
            </TouchableOpacity>
            {room && (
              <TouchableOpacity style={styles.leaveBtn} onPress={() => setRoom(null)}>
                <Text style={styles.leaveBtnText}>Quitter</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* BARRE DE CONFIGURATION SERVEUR BACKEND */}
        {showServerConfig && (
          <View style={styles.serverBox}>
            <Text style={styles.label}>🌐 URL du Serveur Backend (Wi-Fi / Cloud) :</Text>
            <View style={styles.row}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={serverUrl}
                onChangeText={setServerUrl}
                placeholder="http://192.168.1.10:3000"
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
                <Text style={styles.btnText}>Connecter</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.helperText}>
              Statut : {connected ? "🟢 Connecté au serveur" : "🔴 Non connecté"}
            </Text>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* ==================== 1. ÉCRAN ACCUEIL ==================== */}
          {!room && (
            <View>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>📲 Rejoindre une Salle</Text>
                <Text style={styles.label}>Votre Prénom :</Text>
                <TextInput
                  style={styles.input}
                  value={playerName}
                  onChangeText={setPlayerName}
                  placeholder="Ex: Yassine, Sarah..."
                  placeholderTextColor="#64748b"
                />
                <Text style={[styles.label, { marginTop: 12 }]}>Code de la Salle (4 lettres) :</Text>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  value={joinCode}
                  onChangeText={(t) => setJoinCode(t.toUpperCase())}
                  placeholder="AB12"
                  placeholderTextColor="#64748b"
                  maxLength={4}
                  autoCapitalize="characters"
                />
                <TouchableOpacity style={[styles.ctaBtn, { marginTop: 14 }]} onPress={handleJoinRoom}>
                  <Text style={styles.ctaBtnText}>🚀 Rejoindre avec mon téléphone</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>👑 Créer une Nouvelle Salle</Text>
                <Text style={styles.helperText}>
                  Créez une salle pour diviser les joueurs en équipes et lancer la partie sur tous les téléphones.
                </Text>
                <Text style={styles.label}>Votre Prénom (Hôte) :</Text>
                <TextInput
                  style={styles.input}
                  value={playerName}
                  onChangeText={setPlayerName}
                  placeholder="Ex: Amine"
                  placeholderTextColor="#64748b"
                />
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 14 }]} onPress={handleCreateRoom}>
                  <Text style={styles.btnText}>✨ Créer une Salle Multi-Mobile</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ==================== 2. ÉCRAN LOBBY ==================== */}
          {room && room.status === "lobby" && (
            <View>
              <View style={styles.inviteCard}>
                <Text style={styles.inviteLabel}>CODE DE LA SALLE :</Text>
                <Text style={styles.bigCode}>{room.code}</Text>
                <Text style={styles.helperText}>
                  Tous les joueurs entrent ce code sur leur téléphone iOS ou Android !
                </Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>📱 Joueurs connectés ({room.players.length})</Text>
                <View style={styles.chipsWrap}>
                  {room.players.map((p) => (
                    <View
                      key={p.id}
                      style={[styles.chip, p.id === room.myPlayerId && styles.myChip]}
                    >
                      <Text style={styles.chipText}>
                        {p.id === room.hostId ? "👑 " : "📱 "}
                        {p.name} {p.id === room.myPlayerId ? "(Moi)" : ""}
                      </Text>
                    </View>
                  ))}
                </View>

                {room.isHost && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={styles.label}>Ajouter une personne sans téléphone :</Text>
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
                            socketRef.current.emit("add_guest_player", { name: guestName.trim() });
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
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>⚙️ Division des Teams & Délais</Text>
                  <View style={styles.row}>
                    <TouchableOpacity
                      style={[
                        styles.segBtn,
                        divisionMode === "numTeams" && styles.segBtnActive
                      ]}
                      onPress={() => setDivisionMode("numTeams")}
                    >
                      <Text style={styles.btnText}>Par nb de Teams</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.segBtn,
                        divisionMode === "playersPerTeam" && styles.segBtnActive
                      ]}
                      onPress={() => setDivisionMode("playersPerTeam")}
                    >
                      <Text style={styles.btnText}>Personnes / Team</Text>
                    </TouchableOpacity>
                  </View>

                  {divisionMode === "numTeams" ? (
                    <View style={styles.stepperRow}>
                      <Text style={styles.label}>Nombre de Teams : {numTeams}</Text>
                      <View style={styles.row}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setNumTeams(Math.max(2, numTeams - 1))}
                        >
                          <Text style={styles.btnText}>−</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setNumTeams(Math.min(8, numTeams + 1))}
                        >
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
                  </View>

                  <TouchableOpacity
                    style={[styles.ctaBtn, { marginTop: 16 }]}
                    onPress={handleDivideTeams}
                  >
                    <Text style={styles.ctaBtnText}>🎲 Diviser en Teams</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.warningBox}>
                  <Text style={styles.warningText}>
                    ⏳ En attente que l'hôte divise les équipes et lance la partie...
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* ==================== 3. APERÇU DES ÉQUIPES ==================== */}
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
                    <Text key={m.id} style={styles.memberLine}>
                      {idx + 1}. {m.name} {m.id === room.myPlayerId ? "⭐ (Vous)" : ""}
                    </Text>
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

          {/* ==================== 4. PLATEAU DE JEU SUR MOBILE ==================== */}
          {room &&
            (room.status === "ready" ||
              room.status === "playing" ||
              room.status === "steal" ||
              room.status === "round_result") && (
              <View>
                {/* SCOREBOARD */}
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

                {/* ÉTAT : PRÊT */}
                {room.status === "ready" && (
                  <View style={styles.card}>
                    <Text style={styles.turnBadge}>Tour de : {room.activeTeamName}</Text>
                    <Text style={styles.bigPrompt}>
                      C'est à {room.explainerName} d'expliquer le mot !
                    </Text>
                    {room.myRole === "explainer" || room.isHost ? (
                      <TouchableOpacity
                        style={[styles.ctaBtn, { marginTop: 16 }]}
                        onPress={() => socketRef.current.emit("start_turn")}
                      >
                        <Text style={styles.ctaBtnText}>
                          👁️ Voir mon Mot Secret & Démarrer le Chrono
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.helperText}>
                        📱 Regardez votre écran : dès que {room.explainerName} démarre, vous pourrez taper le mot !
                      </Text>
                    )}
                  </View>
                )}

                {/* ÉTAT : EN JEU OU DÉLAI DE VOL */}
                {(room.status === "playing" || room.status === "steal") && (
                  <View style={styles.card}>
                    <View
                      style={[
                        styles.phaseBanner,
                        room.status === "steal" && styles.stealBanner
                      ]}
                    >
                      <Text style={styles.phaseTitle}>
                        {room.status === "playing"
                          ? `🎤 ${room.activeTeamName} devine (${room.explainerName} explique)`
                          : `⚡ DÉLAI BONUS POUR L'AUTRE TEAM !`}
                      </Text>
                      <Text style={styles.timerNumber}>{timer.remainingSec}s</Text>
                    </View>

                    {/* VUE 1 : TÉLÉPHONE DE L'EXPLICATEUR (CARTE TRILINGUE) */}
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

                    {/* VUE 2 : TÉLÉPHONE D'UN JOUEUR QUI DOIT DEVINER */}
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

                    {/* VUE 3 : TÉLÉPHONE EN ATTENTE */}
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

                {/* ÉTAT : RÉSULTAT DU TOUR */}
                {room.status === "round_result" && (
                  <View style={styles.card}>
                    <Text style={styles.bigPrompt}>
                      {room.lastRoundResult?.icon} {room.lastRoundResult?.title}
                    </Text>
                    <Text style={styles.helperText}>{room.lastRoundResult?.description}</Text>
                    {room.secretWord && (
                      <View style={styles.wordCard}>
                        <Text style={styles.wordAr}>{room.secretWord.ar}</Text>
                        <Text style={styles.wordFr}>{room.secretWord.fr}</Text>
                        <Text style={styles.wordEn}>{room.secretWord.en}</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.ctaBtn}
                      onPress={() => socketRef.current.emit("next_turn")}
                    >
                      <Text style={styles.ctaBtnText}>➡️ Tour Suivant</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

          {/* ==================== 5. VICTOIRE ==================== */}
          {room && room.status === "victory" && (
            <View style={styles.card}>
              <Text style={styles.bigCode}>🏆 VICTOIRE !</Text>
              <TouchableOpacity
                style={[styles.ctaBtn, { marginTop: 16 }]}
                onPress={() => socketRef.current.emit("play_again")}
              >
                <Text style={styles.ctaBtnText}>🔄 Rejouer une partie</Text>
              </TouchableOpacity>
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
  brandSub: { color: "#94a3b8", fontSize: 11 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  roomBadge: {
    backgroundColor: "#312e81",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#6366f1"
  },
  roomBadgeText: { color: "#f472b6", fontWeight: "900", letterSpacing: 1 },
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8
  },
  leaveBtnText: { color: "#f8fafc", fontSize: 12, fontWeight: "700" },
  serverBox: {
    backgroundColor: "#1e293b",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#475569"
  },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 18,
    padding: 18,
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
  cardTitle: { color: "#f8fafc", fontSize: 18, fontWeight: "800", marginBottom: 10 },
  label: { color: "#cbd5e1", fontSize: 13, fontWeight: "600", marginBottom: 6 },
  helperText: { color: "#94a3b8", fontSize: 13, marginBottom: 10, lineHeight: 18 },
  input: {
    backgroundColor: "#0f172a",
    color: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#334155"
  },
  codeInput: { fontSize: 22, fontWeight: "900", textAlign: "center", letterSpacing: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  primaryBtn: {
    backgroundColor: "#6366f1",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center"
  },
  secondaryBtn: {
    backgroundColor: "#334155",
    paddingVertical: 13,
    paddingHorizontal: 16,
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
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center"
  },
  warningBtn: {
    backgroundColor: "#f59e0b",
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center"
  },
  dangerBtn: {
    backgroundColor: "#ef4444",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center"
  },
  btnText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
  ctaBtnText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: "#312e81",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: "#6366f1"
  },
  myChip: { backgroundColor: "#831843", borderColor: "#ec4899" },
  chipText: { color: "#f8fafc", fontWeight: "600", fontSize: 13 },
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
  memberLine: { color: "#e2e8f0", fontSize: 15, paddingVertical: 4 },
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
  turnBadge: { color: "#a5b4fc", fontWeight: "800", fontSize: 14, marginBottom: 6 },
  bigPrompt: { color: "#f8fafc", fontSize: 20, fontWeight: "800", marginBottom: 10 },
  phaseBanner: {
    backgroundColor: "#312e81",
    padding: 12,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14
  },
  stealBanner: { backgroundColor: "#78350f", borderWidth: 1.5, borderColor: "#f59e0b" },
  phaseTitle: { color: "#f8fafc", fontWeight: "800", fontSize: 13, flex: 1 },
  timerNumber: { color: "#f472b6", fontWeight: "900", fontSize: 24, marginLeft: 10 },
  categoryTag: {
    alignSelf: "flex-start",
    backgroundColor: "#831843",
    color: "#f9a8d4",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10
  },
  wordCard: {
    backgroundColor: "#0f172a",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#334155"
  },
  langLabel: { color: "#64748b", fontSize: 11, fontWeight: "700", marginBottom: 2 },
  wordAr: { color: "#38bdf8", fontSize: 30, fontWeight: "900", marginBottom: 6 },
  wordFr: { color: "#f8fafc", fontSize: 26, fontWeight: "900", marginBottom: 6 },
  wordEn: { color: "#a7f3d0", fontSize: 24, fontWeight: "800" },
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
