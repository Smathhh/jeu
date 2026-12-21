// ==================== KALIMAPLAY : MENU PRINCIPAL, PHOTOS, CATÉGORIES, OFFLINE & ONLINE ====================
const PLAYER_ID_KEY = "kalimaplay_player_id";
const PLAYER_NAME_KEY = "kalimaplay_player_name";
const PLAYER_PHOTO_KEY = "kalimaplay_player_photo";
const SERVER_URL_KEY = "kalimaplay_backend_url";
const ACTIVE_SESSION_KEY = "kalimaplay_active_session_v1";

const ALL_CATEGORIES = Object.keys(RAW_WORD_CATEGORIES);
const TEAM_COLORS = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#06b6d4", "#a855f7", "#ef4444", "#84cc16"];
const PHOTO_SEEDS = ["Yassine", "Sarah", "Amine", "Lina", "Karim", "Nour", "Mehdi", "Ines", "Omar", "Salma", "Zayd", "Aya"];

function getAvatarUrl(seed) {
  return `https://api.dicebear.com/9.x/adventurer/png?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}

function getOrCreatePlayerId() {
  // Utiliser sessionStorage en priorité pour que 2 onglets sur le même téléphone/PC aient 2 IDs différents lors des tests !
  let pid = sessionStorage.getItem(PLAYER_ID_KEY);
  if (!pid) {
    pid = "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
    sessionStorage.setItem(PLAYER_ID_KEY, pid);
  }
  return pid;
}

const appState = {
  gameType: "teams", // 'teams' (Kalima Teams) | 'imposter' (Jeu de l'Imposteur)
  mode: "OFFLINE", // 'OFFLINE' (1 téléphone) | 'ONLINE' (multi-téléphones)
  playerId: getOrCreatePlayerId(),
  playerName: localStorage.getItem(PLAYER_NAME_KEY) || "smath",
  playerPhoto: localStorage.getItem(PLAYER_PHOTO_KEY) || getAvatarUrl("smath"),
  selectedCategories: [...ALL_CATEGORIES],
  soundEnabled: true,
  serverBaseUrl: window.location.origin,

  // État pour l'ajout d'un joueur avec photo
  newPlayerAvatarIdx: 2,
  newPlayerCustomPhoto: null,

  // Paramètres de partie
  divisionMode: "numTeams",
  numTeams: 2,
  playersPerTeam: 2,
  mainTimerSec: 60,
  stealTimerSec: 20,
  winningScore: 10,

  // Paramètres & état Jeu de l'Imposteur (Mode 1 Téléphone)
  imposterCount: 1,
  imposterTimerSec: 120,
  imposterPassIdx: 0,
  imposterIds: [],
  imposterSpeakingOrder: [],
  imposterPhase: "pass", // 'pass' | 'discuss' | 'vote' | 'result'
  imposterResult: null,
  imposterOnlineRoleHidden: false,

  // État Mode Offline (1 seul téléphone)
  offlinePlayers: [
    { id: "p1", name: "Yassine", photo: getAvatarUrl("Yassine") },
    { id: "p2", name: "Sarah", photo: getAvatarUrl("Sarah") },
    { id: "p3", name: "Amine", photo: getAvatarUrl("Amine") },
    { id: "p4", name: "Lina", photo: getAvatarUrl("Lina") }
  ],
  offlineTeams: [],
  offlineTeamIdx: 0,
  offlineStatus: "lobby", // 'lobby' | 'teams_preview' | 'ready' | 'playing' | 'steal' | 'round_result' | 'victory'
  offlineWord: null,
  offlineUsedWordIds: new Set(),
  offlineWordHidden: false,
  offlineTimerInterval: null,
  offlineRemainingSec: 60,
  offlineTotalPhaseSec: 60,
  offlineLastResult: null,

  // État Mode Online (reçu via Socket.IO)
  room: null
};

// ==================== CONNEXION SOCKET.IO & PWA ====================
const VERCEL_BACKEND_URL = "https://kalimaplay.vercel.app";
const isNativeApp =
  window.location.protocol === "file:" ||
  window.location.protocol === "capacitor:" ||
  Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// Sur le Web (Vercel HTTPS ou localhost), toujours utiliser l'origine de la page pour éviter toute URL erronée dans localStorage
if (!isNativeApp) {
  localStorage.removeItem(SERVER_URL_KEY);
}
let savedBackendUrl = isNativeApp ? (localStorage.getItem(SERVER_URL_KEY) || VERCEL_BACKEND_URL) : "";
if (isNativeApp && /onrender\.com/i.test(savedBackendUrl)) {
  localStorage.removeItem(SERVER_URL_KEY);
  savedBackendUrl = VERCEL_BACKEND_URL;
}
if (isNativeApp) {
  appState.serverBaseUrl = savedBackendUrl || VERCEL_BACKEND_URL;
}

let socket = null;

function getApiBaseUrl() {
  if (savedBackendUrl) return savedBackendUrl.replace(/\/$/, "");
  return window.location.origin;
}

function connectSocket(customUrl) {
  try {
    if (typeof io !== "undefined") {
      if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
      }
      const targetUrl = customUrl || savedBackendUrl || undefined;
      socket = targetUrl
        ? io(targetUrl, { transports: ["websocket", "polling"], reconnection: true })
        : io({ transports: ["websocket", "polling"], reconnection: true });
      bindSocketEvents();
    }
  } catch (e) {
    console.error("Erreur init Socket.IO:", e);
  }
}

// Nettoyer les anciens Service Workers qui pourraient bloquer ou servir un ancien cache
if ("serviceWorker" in navigator && !isNativeApp) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => reg.update());
    }).catch(() => {});
    navigator.serviceWorker.register("/sw.js?v=5").catch(() => {});
  });
}

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const banner = document.getElementById("install-banner");
  if (banner) banner.classList.remove("hidden");
});

// ==================== AUDIO ====================
let audioCtx = null;
function playTone(freq = 440, duration = 0.12, type = "sine") {
  if (!appState.soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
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

// ==================== I18N (FR / العربية RTL / EN) & ICÔNES CATÉGORIES ====================
const HOME_I18N = {
  fr: {
    dir: "ltr",
    installText: "Installer KalimaPlay sur votre mobile",
    installBtn: "Installer",
    langGroupAria: "Choix de la langue",
    soundOnAria: "Son activé",
    soundOffAria: "Son coupé",
    menuBtn: "Accueil",
    heroTitle: "Fais deviner le mot !",
    heroSlogan: "Explique sans le dire, en équipe et sous pression.",
    badgeOffline: "Hors-ligne",
    badgeRecommended: "Recommandé",
    badgeMultiplayer: "Multijoueur",
    modeSingleTitle: "Un seul téléphone",
    modeSingleDesc: "Passez le même téléphone autour de la table à chaque tour.",
    modeMultiTitle: "Chacun son téléphone",
    modeMultiDesc: "Rejoignez la même salle par code ou QR code en temps réel.",
    modeSelectBtn: "Choisir ce mode",
    profileLabel: "Votre profil",
    profileEdit: "Modifier",
    howToPlay: "Comment jouer ?",
    profileSheetTitle: "Modifier votre profil",
    pseudoLabel: "Votre pseudo",
    chooseAvatarLabel: "Choisir un avatar",
    uploadPhotoLabel: "📷 Ma photo",
    saveProfileBtn: "Enregistrer",
    tutorialTitle: "Comment jouer en 3 étapes",
    step1Title: "Formez vos équipes",
    step1Desc: "Jouez sur un seul téléphone partagé ou chacun sur le sien via un code de salle.",
    step2Title: "Expliquez sans dire le mot",
    step2Desc: "Le mot s'affiche en Français, Arabe et Anglais. Votre équipe doit le deviner avant la fin du chrono.",
    step3Title: "Délai bonus pour l'autre équipe",
    step3Desc: "Si votre groupe passe ou manque de temps, l'équipe adverse a un délai bonus pour voler le point.",
    gotItBtn: "C'est compris !",
    catsSettingLabel: "Catégories de mots",
    selectAll: "Tout sélectionner",
    deselectAll: "Tout désélectionner",
    greetingEyebrow: "Soirée jeux entre amis 🍵",
    greetingQuestion: "On joue à quoi ?",
    imposterPlayersTag: "3–15 joueurs",
    teamsPlayersTag: "4+ joueurs",
    game1Badge: "Équipes ⚡",
    game1Title: "Kalima Teams",
    game1Desc: "Ta team contre la leur, qui devine le plus vite ?",
    playTeamsBtn: "Jouer en équipes",
    badgeNew: "NEW ✨",
    game2Badge: "Bluff & Vote",
    game2Title: "Imposteur",
    game2Desc: "Tout le monde connaît le mot... sauf un 😏",
    playImposterBtn: "Lancer la partie",
    changeGameBtn: "Changer de jeu",
    tipTitle: "💡 Astuce de soirée :",
    tipText: "Si tu es l'Imposteur, hoche la tête avec assurance et donne un indice vague !",
    runnerBadge: "Action × IA 🔥",
    runnerDiffTag: "Extrême",
    game3Title: "Atlas Rush 3D",
    game3Desc: "Surfe sur les toits dorés, réussis tes missions et bats l'IA !",
    playRunnerBtn: "Lancer la course",
    sudokuBadge: "Maths × IA",
    sudokuDiffTag: "56 niveaux",
    game4Title: "Crossmath Pro",
    game4Desc: "Équations croisées (+ − × ÷) & duel contre l'IA !",
    playSudokuBtn: "Défier l'IA"
  },
  ar: {
    dir: "rtl",
    installText: "ثبّت KalimaPlay على تيليفونك",
    installBtn: "تثبيت",
    langGroupAria: "اختيار اللغة",
    soundOnAria: "الصوت مفعّل",
    soundOffAria: "الصوت مكتوم",
    menuBtn: "الرئيسية",
    heroTitle: "اشرح الكلمة لفرقتك!",
    heroSlogan: "تحدّي الشرح السريع بلا ما تنطق الكلمة.",
    badgeOffline: "بلا أنترنيت",
    badgeRecommended: "موصى به",
    badgeMultiplayer: "جماعي",
    modeSingleTitle: "تيليفون واحد",
    modeSingleDesc: "دوزو نفس التيليفون بيناتكم فكل جولة.",
    modeMultiTitle: "كل واحد بتيليفونو",
    modeMultiDesc: "دخلو لنفس الغرفة بالكود ولا QR كود مباشرة.",
    modeSelectBtn: "اختار هاد الوضع",
    profileLabel: "البروفيل ديالك",
    profileEdit: "بدّل",
    howToPlay: "كيفاش نلعبو؟",
    profileSheetTitle: "بدّل البروفيل ديالك",
    pseudoLabel: "السمية ديالك",
    chooseAvatarLabel: "اختار الصورة",
    uploadPhotoLabel: "📷 صورتي",
    saveProfileBtn: "حفظ",
    tutorialTitle: "كيفاش نلعبو فـ 3 خطوات",
    step1Title: "ختارو اللعبة والوضع",
    step1Desc: "لعبو بتيليفون واحد كيدور بيناتكم ولا كل واحد بتيليفونو بالكود.",
    step2Title: "المحتال ولا تحدي الفرق",
    step2Desc: "الكلمات بثلاثة اللغات (العربية، الفرنسية، الإنجليزية) باش كلشي يفهم ويضحك.",
    step3Title: "صوّتو وجمعو النقاط",
    step3Desc: "شدّو المحتال ولا خطفو النقطة من الفرقة الأخرى فالمهلة الإضافية!",
    gotItBtn: "واخا، فهمت!",
    catsSettingLabel: "فئات الكلمات",
    selectAll: "تحديد الكل",
    deselectAll: "إلغاء الكل",
    greetingEyebrow: "سهرة النشاط والضحك 🍵",
    greetingQuestion: "واش نلعبو؟",
    imposterPlayersTag: "3–15 لاعبين",
    teamsPlayersTag: "4+ لاعبين",
    game1Badge: "فرق وتحدي ⚡",
    game1Title: "Kalima Teams · تحدي الفرق",
    game1Desc: "فرقتك ضد فرقتهم، شكون يخمن أسرع؟",
    playTeamsBtn: "العب مع فرقتك",
    badgeNew: "NEW ✨ جديد",
    game2Badge: "خداع وتصويت",
    game2Title: "Imposteur · المحتال",
    game2Desc: "الكل عارف الكلمة... إلا واحد 😏",
    playImposterBtn: "ابدأ اللعب",
    changeGameBtn: "بدّل اللعبة",
    tipTitle: "💡 نصيحة السهرة :",
    tipText: "إلى كنتي المحتال، متزربش فالجواب وتبع نفس الموجة ديالهم!",
    runnerBadge: "أكشن × IA 🔥",
    runnerDiffTag: "صعب جداً",
    game3Title: "Atlas Rush 3D · أطلس رش",
    game3Desc: "اركض فوق القطارات، أكمل المهام واهزم IA!",
    playRunnerBtn: "ابدأ السباق",
    sudokuBadge: "رياضيات × IA",
    sudokuDiffTag: "56 مرحلة",
    game4Title: "Crossmath Pro · لغز المعادلات",
    game4Desc: "معادلات متقاطعة (+ − × ÷) ومبارزة ضد IA!",
    playSudokuBtn: "تحدّى الذكاء الاصطناعي"
  },
  en: {
    dir: "ltr",
    installText: "Install KalimaPlay on your phone",
    installBtn: "Install",
    langGroupAria: "Language selection",
    soundOnAria: "Sound enabled",
    soundOffAria: "Sound muted",
    menuBtn: "Home",
    heroTitle: "Make them guess it!",
    heroSlogan: "Explain without saying the word, under the clock.",
    badgeOffline: "Offline",
    badgeRecommended: "Recommended",
    badgeMultiplayer: "Multiplayer",
    modeSingleTitle: "One shared phone",
    modeSingleDesc: "Pass the same phone around the table each turn.",
    modeMultiTitle: "Everyone on their phone",
    modeMultiDesc: "Join the same room via code or QR code in real time.",
    modeSelectBtn: "Choose this mode",
    profileLabel: "Your profile",
    profileEdit: "Edit",
    howToPlay: "How to play?",
    profileSheetTitle: "Edit your profile",
    pseudoLabel: "Your nickname",
    chooseAvatarLabel: "Pick an avatar",
    uploadPhotoLabel: "📷 My photo",
    saveProfileBtn: "Save",
    tutorialTitle: "How to play in 3 steps",
    step1Title: "Build your teams",
    step1Desc: "Play on one shared phone or everyone on their own device with a room code.",
    step2Title: "Describe without saying it",
    step2Desc: "The word appears in French, Arabic and English. Your team must guess before time runs out.",
    step3Title: "Bonus steal timer",
    step3Desc: "If your team passes or runs out of time, the opposing team gets a bonus window to steal the point.",
    gotItBtn: "Got it!",
    catsSettingLabel: "Word categories",
    selectAll: "Select all",
    deselectAll: "Deselect all",
    greetingEyebrow: "Game night with friends 🍵",
    greetingQuestion: "What are we playing?",
    imposterPlayersTag: "3–15 players",
    teamsPlayersTag: "4+ players",
    game1Badge: "Team Battle ⚡",
    game1Title: "Kalima Teams",
    game1Desc: "Your team vs theirs, who guesses faster?",
    playTeamsBtn: "Play in Teams",
    badgeNew: "NEW ✨",
    game2Badge: "Bluff & Vote",
    game2Title: "Imposteur",
    game2Desc: "Everyone knows the word... except one 😏",
    playImposterBtn: "Start Playing",
    changeGameBtn: "Change game",
    tipTitle: "💡 Game night tip:",
    tipText: "If you're the Impostor, nod confidently and give a clever, vague clue!",
    runnerBadge: "Action × AI 🔥",
    runnerDiffTag: "Extreme",
    game3Title: "Atlas Rush 3D",
    game3Desc: "Surf sunlit trams, clear missions & outrun the AI!",
    playRunnerBtn: "Start Running",
    sudokuBadge: "Math × AI",
    sudokuDiffTag: "56 stages",
    game4Title: "Crossmath Pro",
    game4Desc: "Interlocking (+ − × ÷) equations & AI duels!",
    playSudokuBtn: "Challenge AI"
  }
};

const CATEGORY_META = {
  "Animaux 🐾": {
    color: "#10b981",
    label: { fr: "Animaux", ar: "حيوانات", en: "Animals" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>'
  },
  "Objets & Maison 📦": {
    color: "#38bdf8",
    label: { fr: "Objets & Maison", ar: "أشياء ومنزل", en: "Home & Objects" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
  },
  "Nourriture & Boissons 🍕": {
    color: "#f59e0b",
    label: { fr: "Nourriture", ar: "طعام وشراب", en: "Food & Drinks" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>'
  },
  "Métiers & Rôles 👨‍⚕️": {
    color: "#a855f7",
    label: { fr: "Métiers", ar: "مهن", en: "Jobs" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>'
  },
  "Lieux, Villes & Nature 🌍": {
    color: "#06b6d4",
    label: { fr: "Lieux & Nature", ar: "أماكن وطبيعة", en: "Places & Nature" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>'
  },
  "Sports, Loisirs & Culture ⚽": {
    color: "#f43f5e",
    label: { fr: "Sports & Loisirs", ar: "رياضة وهوايات", en: "Sports & Hobbies" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'
  },
  "Transports, Tech & Corps Humain 🚀": {
    color: "#6366f1",
    label: { fr: "Tech & Voyages", ar: "تقنية وسفر", en: "Tech & Travel" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>'
  },
  "Marques & Logos 🏷️": {
    color: "#ec4899",
    label: { fr: "Marques & Logos", ar: "علامات وشعارات", en: "Brands & Logos" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>'
  },
  "Pays & Capitales 🗺️": {
    color: "#14b8a6",
    label: { fr: "Pays & Capitales", ar: "دول وعواصم", en: "Countries & Capitals" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>'
  },
  "Cinéma & Séries 🎬": {
    color: "#e11d48",
    label: { fr: "Cinéma & Séries", ar: "أفلام ومسلسلات", en: "Movies & Series" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>'
  },
  "Vêtements & Mode 👗": {
    color: "#d946ef",
    label: { fr: "Mode & Habits", ar: "ملابس وموضة", en: "Fashion & Clothes" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>'
  },
  "Sciences & Espace 🔬": {
    color: "#0ea5e9",
    label: { fr: "Sciences & Espace", ar: "علوم وفضاء", en: "Science & Space" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18h8"/><path d="M3 22h18"/><path d="M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2"/><path d="M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/></svg>'
  },
  "Musique & Fêtes 🎵": {
    color: "#f97316",
    label: { fr: "Musique & Fêtes", ar: "موسيقى وحفلات", en: "Music & Party" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
  },
  "Histoire & Légendes 🏺": {
    color: "#eab308",
    label: { fr: "Histoire & Légendes", ar: "تاريخ وأساطير", en: "History & Legends" },
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>'
  }
};

let currentUiLang = localStorage.getItem("kalimaplay_ui_lang") || "ar";

function applyUiLanguage(lang) {
  currentUiLang = HOME_I18N[lang] ? lang : "fr";
  localStorage.setItem("kalimaplay_ui_lang", currentUiLang);
  const t = HOME_I18N[currentUiLang];
  document.documentElement.lang = currentUiLang;
  document.documentElement.dir = t.dir;

  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.lang === currentUiLang));
  });
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (typeof t[key] === "string") el.textContent = t[key];
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const key = el.dataset.i18nAria;
    if (typeof t[key] === "string") el.setAttribute("aria-label", t[key]);
  });
  renderCategoriesEverywhere();
}

// ==================== INITIALISATION ====================
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("menu-my-name").value = appState.playerName;
  document.getElementById("menu-my-avatar-img").src = appState.playerPhoto;
  const hubAvatar = document.getElementById("hub-my-avatar-img");
  if (hubAvatar) hubAvatar.src = appState.playerPhoto;
  const nameDisp = document.getElementById("home-player-name-display");
  if (nameDisp) nameDisp.textContent = appState.playerName;
  const hubNameDisp = document.getElementById("hub-player-name-display");
  if (hubNameDisp) hubNameDisp.textContent = appState.playerName;

  renderMenuAvatarGallery();
  applyUiLanguage(currentUiLang);

  if (!isNativeApp) {
    try {
      const res = await fetch("/api/server-info");
      if (res.ok) {
        const info = await res.json();
        if (info.suggestedUrl && window.location.hostname === "localhost") {
          appState.serverBaseUrl = info.suggestedUrl;
        }
      }
    } catch (e) {}
  }

  bindHeaderAndMenuEvents();
  bindLobbyEvents();
  bindTeamsEvents();
  bindGameEvents();
  connectSocket();

  // Si l'URL contient ?room=ABCD, vérifier d'abord si ce joueur est DÉJÀ dans cette salle (pour rester dans la salle au reload F5)
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get("room") ? params.get("room").toUpperCase().trim() : null;
  const playParam = params.get("play");

  if (playParam === "runner" || (isNativeApp && !urlRoom && playParam !== "crossmath" && playParam !== "hub")) {
    showScreen("screen-runner", false);
    if (window.MedinaRush) window.MedinaRush.open();
    return;
  } else if (playParam === "crossmath") {
    showScreen("screen-math-sudoku", false);
    if (window.MathSudoku) window.MathSudoku.open();
    return;
  }

  const restored = await restoreSessionOnReload(urlRoom);

  if (!restored && urlRoom) {
    appState.mode = "ONLINE";
    document.getElementById("join-room-code").value = urlRoom;
    const joinNameInput = document.getElementById("join-player-name");
    if (joinNameInput) {
      joinNameInput.value = localStorage.getItem(PLAYER_NAME_KEY) || "";
      setTimeout(() => joinNameInput.focus(), 100);
    }
    showScreen("screen-online-auth", false);
  }

  // Synchronisation automatique toutes les 1.5s en mode Online (complète Socket.IO pour garantir l'affichage instantané des nouveaux joueurs)
  setInterval(async () => {
    if (appState.mode === "ONLINE" && appState.room && appState.room.code) {
      try {
        const res = await fetch(
          `${getApiBaseUrl()}/api/room-state?code=${encodeURIComponent(appState.room.code)}&playerId=${encodeURIComponent(appState.playerId)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok && data.roomState) {
            const oldPlayersCount = appState.room.players ? appState.room.players.length : 0;
            const newPlayersCount = data.roomState.players ? data.roomState.players.length : 0;
            const statusChanged = appState.room.status !== data.roomState.status;
            const wordChanged =
              (appState.room.secretWord?.id || null) !== (data.roomState.secretWord?.id || null);
            const guessesChanged =
              (appState.room.recentGuesses?.length || 0) !== (data.roomState.recentGuesses?.length || 0);
            const votesChanged =
              (appState.room.imposterVotesCount || 0) !== (data.roomState.imposterVotesCount || 0);
            if (oldPlayersCount !== newPlayersCount || statusChanged || wordChanged || guessesChanged || votesChanged) {
              appState.room = data.roomState;
              renderOnlineRoomState(data.roomState);
            } else if (
              data.roomState.status === "playing" ||
              data.roomState.status === "steal" ||
              data.roomState.status === "imposter_playing"
            ) {
              updateTimerDisplay(data.roomState.remainingSec, data.roomState.totalPhaseSec);
            }
          }
        }
      } catch (e) {}
    }
  }, 1500);
});

function saveActiveSession(screenId) {
  try {
    const currentScreen =
      screenId ||
      document.querySelector(".screen.active")?.id ||
      "screen-main-menu";
    const sessionData = {
      screenId: currentScreen,
      gameType: appState.gameType,
      mode: appState.mode,
      roomCode: appState.room ? appState.room.code : null,
      playerId: appState.playerId,
      playerName: appState.playerName,
      playerPhoto: appState.playerPhoto,
      selectedCategories: appState.selectedCategories,
      divisionMode: appState.divisionMode,
      numTeams: appState.numTeams,
      playersPerTeam: appState.playersPerTeam,
      mainTimerSec: appState.mainTimerSec,
      stealTimerSec: appState.stealTimerSec,
      winningScore: appState.winningScore,
      offlinePlayers: appState.offlinePlayers,
      offlineTeams: appState.offlineTeams,
      offlineTeamIdx: appState.offlineTeamIdx,
      offlineStatus: appState.offlineStatus,
      offlineWord: appState.offlineWord,
      offlineLastResult: appState.offlineLastResult
    };
    sessionStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(sessionData));
  } catch (e) {}
}

async function restoreSessionOnReload(urlRoomCode) {
  try {
    const raw = sessionStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw && !urlRoomCode) return false;
    const saved = raw ? JSON.parse(raw) : null;

    // 1. Si l'utilisateur était dans une salle ONLINE (ou recharge une URL ?room=XXXX où il est déjà présent)
    const targetRoomCode = urlRoomCode || (saved && saved.mode === "ONLINE" ? saved.roomCode : null);
    if (targetRoomCode && (!saved || saved.screenId !== "screen-main-menu")) {
      const res = await fetch(
        `${getApiBaseUrl()}/api/room-state?code=${encodeURIComponent(targetRoomCode)}&playerId=${encodeURIComponent(appState.playerId)}`
      );
      if (res.ok) {
        const data = await res.json();
        // Vérifier que le joueur fait bien déjà partie de cette salle
        const isAlreadyInRoom =
          data?.ok &&
          data?.roomState?.players?.some((p) => p.id === appState.playerId);
        if (isAlreadyInRoom) {
          appState.mode = "ONLINE";
          appState.room = data.roomState;
          renderOnlineRoomState(data.roomState);
          if (!socket) connectSocket();
          if (socket) {
            socket.emit("join_room", {
              roomCode: targetRoomCode,
              playerName: appState.playerName,
              playerId: appState.playerId,
              playerPhoto: appState.playerPhoto
            });
          }
          return true;
        }
      }
    }

    if (!saved || !saved.screenId || saved.screenId === "screen-games-hub") {
      return false;
    }

    if (saved.gameType) {
      appState.gameType = saved.gameType;
      updateGameTypeUI();
    }

    if (saved.screenId === "screen-main-menu") {
      showScreen("screen-main-menu");
      return true;
    }

    // 2. Si l'utilisateur était sur l'écran de choix Online (screen-online-auth)
    if (saved.screenId === "screen-online-auth") {
      appState.mode = "ONLINE";
      showScreen("screen-online-auth");
      return true;
    }

    // 3. Si l'utilisateur était en mode OFFLINE (Salon, Équipes, Plateau de jeu, Victoire)
    if (saved.mode === "OFFLINE") {
      appState.mode = "OFFLINE";
      if (Array.isArray(saved.selectedCategories) && saved.selectedCategories.length > 0) {
        appState.selectedCategories = saved.selectedCategories;
      }
      if (Array.isArray(saved.offlinePlayers) && saved.offlinePlayers.length > 0) {
        appState.offlinePlayers = saved.offlinePlayers;
      }
      if (Array.isArray(saved.offlineTeams)) {
        appState.offlineTeams = saved.offlineTeams;
      }
      appState.offlineTeamIdx = saved.offlineTeamIdx || 0;
      appState.offlineStatus = saved.offlineStatus || "lobby";
      appState.offlineWord = saved.offlineWord || null;
      appState.offlineLastResult = saved.offlineLastResult || null;
      appState.mainTimerSec = saved.mainTimerSec || 60;
      appState.stealTimerSec = saved.stealTimerSec || 20;
      appState.winningScore = saved.winningScore || 10;

      renderCategoriesEverywhere();

      if (saved.screenId === "screen-lobby") {
        renderOfflineLobby();
        showScreen("screen-lobby");
        return true;
      } else if (saved.screenId === "screen-teams" && appState.offlineTeams.length > 0) {
        renderOfflineTeamsPreview();
        showScreen("screen-teams");
        return true;
      } else if (saved.screenId === "screen-game" && appState.offlineTeams.length > 0) {
        // Si on recharge pendant le chrono, revenir à l'état du tour en cours
        if (appState.offlineStatus === "playing" || appState.offlineStatus === "steal") {
          appState.offlineStatus = "ready";
        }
        showScreen("screen-game");
        renderOfflineGameScreen();
        return true;
      } else if (saved.screenId === "screen-victory" && appState.offlineTeams.length > 0) {
        renderOfflineVictory();
        showScreen("screen-victory");
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function showScreen(screenId, persist = true) {
  if (screenId !== "screen-runner" && window.MedinaRush) {
    window.MedinaRush.stop();
  }
  if (screenId !== "screen-math-sudoku" && window.MathSudoku) {
    window.MathSudoku.stop();
  }
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");

  const backMenuBtn = document.getElementById("btn-back-main-menu");
  const roomPill = document.getElementById("room-code-header-pill");
  if (screenId === "screen-games-hub") {
    backMenuBtn.classList.add("hidden");
    roomPill.classList.add("hidden");
    if (window.location.search.includes("room=")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  } else if (screenId === "screen-main-menu") {
    backMenuBtn.classList.remove("hidden");
    roomPill.classList.add("hidden");
  } else {
    backMenuBtn.classList.remove("hidden");
    if (appState.mode === "ONLINE" && appState.room) {
      roomPill.classList.remove("hidden");
      // Mettre à jour l'URL avec ?room=CODE pour que F5 garde toujours le code de salle
      const expectedSearch = `?room=${appState.room.code}`;
      if (window.location.search !== expectedSearch) {
        window.history.replaceState({}, "", `${window.location.pathname}${expectedSearch}`);
      }
    } else {
      roomPill.classList.add("hidden");
    }
  }

  if (persist) {
    saveActiveSession(screenId);
  }
}

// ==================== GALERIE PHOTOS & UPLOAD CAMÉRA ====================
function renderMenuAvatarGallery() {
  const container = document.getElementById("menu-avatar-gallery");
  container.innerHTML = "";
  PHOTO_SEEDS.forEach((seed) => {
    const url = getAvatarUrl(seed);
    const img = document.createElement("img");
    img.src = url;
    img.className = `avatar-choice-item ${appState.playerPhoto === url ? "selected" : ""}`;
    img.addEventListener("click", () => {
      appState.playerPhoto = url;
      localStorage.setItem(PLAYER_PHOTO_KEY, url);
      document.getElementById("menu-my-avatar-img").src = url;
      const hubAvatar = document.getElementById("hub-my-avatar-img");
      if (hubAvatar) hubAvatar.src = url;
      renderMenuAvatarGallery();
    });
    container.appendChild(img);
  });
}

function readImageFileAsDataUrl(file, callback) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Redimensionner en carré 160x160 pour être léger en mémoire et sur Socket.IO
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext("2d");
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 160, 160);
      callback(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ==================== CATÉGORIES DE MOTS (TUILES SVG COHÉRENTES) ====================
function renderCategoriesEverywhere() {
  const container = document.getElementById("lobby-categories-container");
  if (!container) return;
  container.innerHTML = "";

  ALL_CATEGORIES.forEach((cat) => {
    const isSelected = appState.selectedCategories.includes(cat);
    const meta = CATEGORY_META[cat] || { color: "#6366f1", label: { fr: cat, ar: cat, en: cat }, icon: "" };
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "cat-tile-btn";
    tile.style.setProperty("--cat-color", meta.color);
    tile.setAttribute("aria-pressed", String(isSelected));
    tile.innerHTML = `
      <span class="cat-tile-top">
        <span class="cat-tile-icon" aria-hidden="true">${meta.icon}</span>
        <span class="cat-tile-check" aria-hidden="true">${isSelected ? "✓" : ""}</span>
      </span>
      <span class="cat-tile-name">${escapeHtml(meta.label[currentUiLang] || cat)}</span>
    `;
    tile.addEventListener("click", () => {
      if (isSelected) {
        if (appState.selectedCategories.length <= 1) {
          alert("Gardez au moins une catégorie sélectionnée !");
          return;
        }
        appState.selectedCategories = appState.selectedCategories.filter((c) => c !== cat);
      } else {
        appState.selectedCategories.push(cat);
      }
      renderCategoriesEverywhere();
      if (appState.mode === "ONLINE") emitOnlineSettings();
    });
    container.appendChild(tile);
  });
}

function updateGameTypeUI() {
  const t = HOME_I18N[currentUiLang];
  const heading = document.getElementById("selected-game-mode-heading");
  const sub = document.getElementById("selected-game-mode-sub");
  const blockTeams = document.getElementById("settings-block-teams");
  const blockImposter = document.getElementById("settings-block-imposter");

  if (appState.gameType === "imposter") {
    if (heading) heading.textContent = t.game2Title;
    if (sub) sub.textContent = t.game2Desc;
    if (blockTeams) blockTeams.classList.add("hidden");
    if (blockImposter) blockImposter.classList.remove("hidden");
  } else {
    if (heading) heading.textContent = t.game1Title;
    if (sub) sub.textContent = t.game1Desc;
    if (blockTeams) blockTeams.classList.remove("hidden");
    if (blockImposter) blockImposter.classList.add("hidden");
  }
}

// ==================== ÉVÉNEMENTS MENU PRINCIPAL & HEADER ====================
function bindHeaderAndMenuEvents() {
  const goMainMenu = () => {
    stopOfflineTimer();
    if (window.MedinaRush) window.MedinaRush.stop();
    if (window.MathSudoku) window.MathSudoku.stop();
    showScreen("screen-games-hub");
  };

  window.isKalimaSoundEnabled = () => appState.soundEnabled;

  document.getElementById("btn-brand-home").addEventListener("click", goMainMenu);
  document.getElementById("btn-back-main-menu").addEventListener("click", goMainMenu);
  document.getElementById("btn-back-to-games-hub").addEventListener("click", goMainMenu);

  // Choix du Jeu 1 : Kalima Teams
  document.getElementById("card-select-game-teams").addEventListener("click", () => {
    appState.gameType = "teams";
    updateGameTypeUI();
    showScreen("screen-main-menu");
  });

  // Choix du Jeu 2 : Jeu de l'Imposteur
  document.getElementById("card-select-game-imposter").addEventListener("click", () => {
    appState.gameType = "imposter";
    updateGameTypeUI();
    showScreen("screen-main-menu");
  });

  // Choix du Jeu 3 : Medina Rush (Runner 3 voies VS IA)
  const cardRunner = document.getElementById("card-select-game-runner");
  if (cardRunner) {
    cardRunner.addEventListener("click", () => {
      showScreen("screen-runner", false);
      if (window.MedinaRush) window.MedinaRush.open();
    });
  }

  // Choix du Jeu 4 : Math Sudoku Pro (Cages + Course & Duel IA)
  const cardSudoku = document.getElementById("card-select-game-sudoku");
  if (cardSudoku) {
    cardSudoku.addEventListener("click", () => {
      showScreen("screen-math-sudoku", false);
      if (window.MathSudoku) window.MathSudoku.open();
    });
  }

  // Bouton Cloud Sync / Google dans le header
  const btnOpenCloud = document.getElementById("btn-open-cloud-sync");
  if (btnOpenCloud) {
    btnOpenCloud.addEventListener("click", () => {
      if (window.KalimaCloud) window.KalimaCloud.openModal();
    });
  }

  // Bouton retour menu depuis Atlas Rush 3D fullscreen
  const btnExitRunner = document.getElementById("runner-btn-exit-hub");
  if (btnExitRunner) {
    btnExitRunner.addEventListener("click", goMainMenu);
  }

  // Bouton profil depuis le Hub des 2 jeux
  const btnOpenProfileHub = document.getElementById("btn-open-profile-sheet-hub");
  if (btnOpenProfileHub) {
    btnOpenProfileHub.addEventListener("click", () => {
      document.getElementById("sheet-profile").classList.remove("hidden");
      document.getElementById("menu-my-name").focus();
    });
  }

  document.getElementById("btn-sound-toggle").addEventListener("click", () => {
    appState.soundEnabled = !appState.soundEnabled;
    const btn = document.getElementById("btn-sound-toggle");
    const t = HOME_I18N[currentUiLang];
    btn.setAttribute("aria-pressed", String(appState.soundEnabled));
    btn.setAttribute("aria-label", appState.soundEnabled ? t.soundOnAria : t.soundOffAria);
    document.getElementById("icon-sound-on").hidden = !appState.soundEnabled;
    document.getElementById("icon-sound-off").hidden = appState.soundEnabled;
    document.getElementById("sound-sr-label").textContent = appState.soundEnabled ? t.soundOnAria : t.soundOffAria;
  });

  // Sélecteur de langue (FR | العربية | EN)
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyUiLanguage(btn.dataset.lang));
  });

  // Bottom sheet Profil
  document.getElementById("btn-open-profile-sheet").addEventListener("click", () => {
    document.getElementById("sheet-profile").classList.remove("hidden");
    document.getElementById("menu-my-name").focus();
  });
  document.getElementById("btn-save-profile-sheet").addEventListener("click", () => {
    const val = document.getElementById("menu-my-name").value.trim();
    if (val) {
      appState.playerName = val;
      localStorage.setItem(PLAYER_NAME_KEY, val);
    }
    const disp = document.getElementById("home-player-name-display");
    if (disp) disp.textContent = appState.playerName;
    const hubDisp = document.getElementById("hub-player-name-display");
    if (hubDisp) hubDisp.textContent = appState.playerName;
    document.getElementById("sheet-profile").classList.add("hidden");
  });

  // Bottom sheet Tutoriel 3 étapes
  document.getElementById("btn-open-tutorial").addEventListener("click", () => {
    document.getElementById("sheet-tutorial").classList.remove("hidden");
  });
  const btnTut2 = document.getElementById("btn-open-tutorial-2");
  if (btnTut2) {
    btnTut2.addEventListener("click", () => {
      document.getElementById("sheet-tutorial").classList.remove("hidden");
    });
  }

  // Bascule Mode Clair (Crème/Sable #FFF4E0) / Mode Nuit secondaire
  const btnTheme = document.getElementById("btn-theme-toggle");
  if (btnTheme) {
    if (localStorage.getItem("kalimaplay_dark_mode") === "1") {
      document.body.classList.add("dark-theme");
      btnTheme.textContent = "☀️";
    }
    btnTheme.addEventListener("click", () => {
      const isDark = document.body.classList.toggle("dark-theme");
      localStorage.setItem("kalimaplay_dark_mode", isDark ? "1" : "0");
      btnTheme.textContent = isDark ? "☀️" : "🌙";
    });
  }

  // Fermeture des bottom sheets
  document.querySelectorAll("[data-close-sheet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.closeSheet).classList.add("hidden");
    });
  });
  document.querySelectorAll(".sheet-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.add("hidden");
    });
  });

  // Bannière install dismiss
  const dismissInstall = document.getElementById("btn-dismiss-install");
  if (dismissInstall) {
    dismissInstall.addEventListener("click", () => {
      document.getElementById("install-banner").classList.add("hidden");
    });
  }

  // Sauvegarder le nom du profil
  document.getElementById("menu-my-name").addEventListener("input", (e) => {
    appState.playerName = e.target.value.trim() || "Joueur";
    localStorage.setItem(PLAYER_NAME_KEY, appState.playerName);
    const disp = document.getElementById("home-player-name-display");
    if (disp) disp.textContent = appState.playerName;
  });

  // Upload d'une vraie photo pour mon profil
  document.getElementById("input-upload-my-photo").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    readImageFileAsDataUrl(file, (dataUrl) => {
      appState.playerPhoto = dataUrl;
      localStorage.setItem(PLAYER_PHOTO_KEY, dataUrl);
      document.getElementById("menu-my-avatar-img").src = dataUrl;
      renderMenuAvatarGallery();
    });
  });

  // Tout sélectionner / Tout désélectionner les catégories dans les réglages
  document.getElementById("btn-select-all-cats").addEventListener("click", () => {
    appState.selectedCategories = [...ALL_CATEGORIES];
    renderCategoriesEverywhere();
    if (appState.mode === "ONLINE") emitOnlineSettings();
  });
  document.getElementById("btn-deselect-all-cats").addEventListener("click", () => {
    appState.selectedCategories = [ALL_CATEGORIES[0]];
    renderCategoriesEverywhere();
    if (appState.mode === "ONLINE") emitOnlineSettings();
  });

  // CHOIX MODE 1 : OFFLINE (1 SEUL TÉLÉPHONE)
  document.getElementById("card-choose-offline").addEventListener("click", () => {
    appState.mode = "OFFLINE";
    // Mettre à jour le 1er joueur avec le profil choisi au menu principal
    if (appState.offlinePlayers.length > 0) {
      appState.offlinePlayers[0].name = appState.playerName;
      appState.offlinePlayers[0].photo = appState.playerPhoto;
    }
    renderOfflineLobby();
    showScreen("screen-lobby");
  });

  // CHOIX MODE 2 : ONLINE (MULTI-TÉLÉPHONES)
  document.getElementById("card-choose-online").addEventListener("click", () => {
    appState.mode = "ONLINE";
    const createHostInput = document.getElementById("create-host-name");
    const joinNameInput = document.getElementById("join-player-name");
    if (createHostInput) createHostInput.value = appState.playerName;
    if (joinNameInput && !joinNameInput.value) joinNameInput.value = appState.playerName;
    showScreen("screen-online-auth");
  });

  // Créer une salle Online (via HTTP + synchronisation Socket.IO immédiate)
  document.getElementById("btn-create-online-room").addEventListener("click", async () => {
    const createHostInput = document.getElementById("create-host-name");
    if (createHostInput && createHostInput.value.trim()) {
      appState.playerName = createHostInput.value.trim();
      localStorage.setItem(PLAYER_NAME_KEY, appState.playerName);
    }

    const btn = document.getElementById("btn-create-online-room");
    const originalText = btn.textContent;
    btn.textContent = "⏳ Création de la salle...";
    btn.disabled = true;

    const payload = {
      playerName: appState.playerName,
      playerId: appState.playerId,
      playerPhoto: appState.playerPhoto,
      settings: {
        gameType: appState.gameType,
        imposterCount: parseInt(document.getElementById("input-imposter-count")?.value, 10) || 1,
        imposterTimerSec: parseInt(document.getElementById("input-imposter-timer")?.value, 10) || 120,
        divisionMode: appState.divisionMode,
        numTeams: appState.numTeams,
        playersPerTeam: appState.playersPerTeam,
        mainTimerSec: appState.mainTimerSec,
        stealTimerSec: appState.stealTimerSec,
        winningScore: appState.winningScore,
        categories: appState.selectedCategories
      }
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/create-room`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data && data.ok && data.roomState) {
        appState.mode = "ONLINE";
        appState.room = data.roomState;
        renderOnlineRoomState(data.roomState);
        // Raccorder le socket temps réel à cette salle
        if (!socket) connectSocket();
        if (socket) {
          socket.emit("join_room", {
            roomCode: data.roomCode,
            playerName: appState.playerName,
            playerId: appState.playerId,
            playerPhoto: appState.playerPhoto
          });
        }
      } else {
        alert("Erreur lors de la création de la salle.");
      }
    } catch (err) {
      if (!socket) connectSocket();
      if (socket) {
        socket.emit("create_room", payload);
      } else {
        alert("Impossible de joindre le serveur : " + err.message);
      }
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });

  // Rejoindre une salle Online (via HTTP + synchronisation Socket.IO immédiate)
  document.getElementById("form-join-room").addEventListener("submit", async (e) => {
    e.preventDefault();
    const joinNameInput = document.getElementById("join-player-name");
    const enteredName = joinNameInput ? joinNameInput.value.trim() : appState.playerName;
    if (!enteredName) {
      alert("Veuillez entrer votre prénom !");
      return;
    }
    appState.playerName = enteredName;
    localStorage.setItem(PLAYER_NAME_KEY, enteredName);
    // Générer un avatar associé au prénom si la personne n'a pas changé sa photo par défaut
    if (appState.playerPhoto.includes("seed=Yassine") && enteredName.toLowerCase() !== "yassine") {
      appState.playerPhoto = getAvatarUrl(enteredName);
    }

    const code = document.getElementById("join-room-code").value.trim().toUpperCase();
    if (!code) return;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/join-room`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: code,
          playerName: appState.playerName,
          playerId: appState.playerId,
          playerPhoto: appState.playerPhoto
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data?.error || "Salle introuvable. Vérifiez le code à 4 lettres !");
        return;
      }
      appState.mode = "ONLINE";
      appState.room = data.roomState;
      renderOnlineRoomState(data.roomState);
      if (!socket) connectSocket();
      if (socket) {
        socket.emit("join_room", {
          roomCode: code,
          playerName: appState.playerName,
          playerId: appState.playerId,
          playerPhoto: appState.playerPhoto
        });
      }
    } catch (err) {
      if (socket) {
        socket.emit(
          "join_room",
          {
            roomCode: code,
            playerName: appState.playerName,
            playerId: appState.playerId,
            playerPhoto: appState.playerPhoto
          },
          (cbRes) => {
            if (!cbRes || !cbRes.ok) alert(cbRes?.error || "Salle introuvable.");
          }
        );
      }
    }
  });

  // Bouton d'installation PWA
  const btnInstall = document.getElementById("btn-install-pwa");
  if (btnInstall) {
    btnInstall.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        document.getElementById("install-banner").classList.add("hidden");
      }
    });
  }

  // Configuration de l'URL du serveur Backend
  document.getElementById("btn-server-config").addEventListener("click", () => {
    const current = localStorage.getItem(SERVER_URL_KEY) || appState.serverBaseUrl;
    const input = prompt("🌐 Adresse du serveur Backend KalimaPlay (ex: http://192.168.11.107:3000) :", current);
    if (input !== null) {
      const cleaned = input.trim().replace(/\/$/, "");
      if (cleaned) {
        localStorage.setItem(SERVER_URL_KEY, cleaned);
        appState.serverBaseUrl = cleaned;
        connectSocket(cleaned);
        bindSocketEvents();
        alert("✅ Connecté à : " + cleaned);
      }
    }
  });
}

// ==================== ÉVÉNEMENTS SALON (OFFLINE & ONLINE) ====================
function bindLobbyEvents() {
  // Changer d'avatar pour le nouveau joueur à ajouter
  document.getElementById("btn-cycle-new-avatar").addEventListener("click", () => {
    appState.newPlayerCustomPhoto = null;
    appState.newPlayerAvatarIdx = (appState.newPlayerAvatarIdx + 1) % PHOTO_SEEDS.length;
    document.getElementById("new-player-photo-preview").src = getAvatarUrl(PHOTO_SEEDS[appState.newPlayerAvatarIdx]);
  });

  // Upload d'une photo depuis le téléphone pour un joueur ajouté
  document.getElementById("input-upload-player-photo").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    readImageFileAsDataUrl(file, (dataUrl) => {
      appState.newPlayerCustomPhoto = dataUrl;
      document.getElementById("new-player-photo-preview").src = dataUrl;
    });
  });

  // Générer N personnes avec leurs photos (Mode Offline)
  document.getElementById("btn-generate-by-count").addEventListener("click", () => {
    const count = parseInt(document.getElementById("input-quick-count").value, 10);
    if (isNaN(count) || count < 2) {
      alert("Entrez au moins 2 personnes.");
      return;
    }
    appState.offlinePlayers = [];
    for (let i = 1; i <= count; i++) {
      const seed = PHOTO_SEEDS[(i - 1) % PHOTO_SEEDS.length] + "_" + i;
      appState.offlinePlayers.push({
        id: "p_" + i + "_" + Date.now(),
        name: i === 1 ? appState.playerName : `Personne ${i}`,
        photo: i === 1 ? appState.playerPhoto : getAvatarUrl(seed)
      });
    }
    renderOfflineLobby();
  });

  // Ajouter un joueur avec son nom et sa photo
  document.getElementById("form-add-player-photo").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("input-new-player-name");
    const name = input.value.trim();
    if (!name) return;

    const photoUrl =
      appState.newPlayerCustomPhoto ||
      getAvatarUrl(PHOTO_SEEDS[appState.newPlayerAvatarIdx % PHOTO_SEEDS.length] + "_" + name);

    if (appState.mode === "OFFLINE") {
      appState.offlinePlayers.push({
        id: "p_" + Date.now(),
        name,
        photo: photoUrl
      });
      renderOfflineLobby();
    } else if (socket) {
      socket.emit("add_guest_player", { name, photo: photoUrl });
    }

    input.value = "";
    appState.newPlayerCustomPhoto = null;
    appState.newPlayerAvatarIdx = (appState.newPlayerAvatarIdx + 1) % PHOTO_SEEDS.length;
    document.getElementById("new-player-photo-preview").src = getAvatarUrl(PHOTO_SEEDS[appState.newPlayerAvatarIdx]);
  });

  // Copier le lien d'invitation (Online)
  document.getElementById("btn-copy-link").addEventListener("click", () => {
    const url = document.getElementById("lobby-join-url").textContent;
    navigator.clipboard?.writeText(url);
    const btn = document.getElementById("btn-copy-link");
    btn.textContent = "✅ Copié !";
    setTimeout(() => (btn.textContent = "📋 Copier le lien"), 2000);
  });

  // Mode de division
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      appState.divisionMode = btn.dataset.mode;
      if (appState.divisionMode === "numTeams") {
        document.getElementById("group-num-teams").classList.remove("hidden");
        document.getElementById("group-players-per-team").classList.add("hidden");
      } else {
        document.getElementById("group-num-teams").classList.add("hidden");
        document.getElementById("group-players-per-team").classList.remove("hidden");
      }
      if (appState.mode === "ONLINE") emitOnlineSettings();
    });
  });

  // Steppers + / -
  document.querySelectorAll(".stepper-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const step = parseInt(btn.dataset.step, 10);
      const input = document.getElementById(targetId);
      const val = parseInt(input.value, 10) + step;
      if (val >= parseInt(input.min, 10) && val <= parseInt(input.max, 10)) {
        input.value = val;
        if (appState.mode === "ONLINE") emitOnlineSettings();
      }
    });
  });

  // Bouton Lancer une manche du Jeu de l'Imposteur (Offline 1 Téléphone ou Online Multi-Téléphones)
  const btnStartImposter = document.getElementById("btn-start-imposter-round");
  if (btnStartImposter) {
    btnStartImposter.addEventListener("click", async () => {
      appState.imposterCount = Math.max(1, parseInt(document.getElementById("input-imposter-count")?.value, 10) || 1);
      appState.imposterTimerSec = Math.max(30, parseInt(document.getElementById("input-imposter-timer")?.value, 10) || 120);

      if (appState.mode === "OFFLINE") {
        if (appState.offlinePlayers.length < 3) {
          alert("Le Jeu de l'Imposteur nécessite au moins 3 joueurs !");
          return;
        }
        await startOfflineImposterRound();
      } else {
        if (appState.room && appState.room.players.length < 3) {
          alert("Il faut au moins 3 joueurs connectés pour lancer le Jeu de l'Imposteur !");
          return;
        }
        await sendOnlineRoomAction("imposter_start_round", {
          categories: appState.selectedCategories,
          imposterCount: appState.imposterCount,
          imposterTimerSec: appState.imposterTimerSec
        });
      }
    });
  }

  // Bouton Diviser en Teams
  document.getElementById("btn-host-divide-teams").addEventListener("click", () => {
    readSettingsFromInputs();
    if (appState.mode === "OFFLINE") {
      if (appState.offlinePlayers.length < 2) {
        alert("Ajoutez au moins 2 personnes !");
        return;
      }
      divideOfflinePlayersIntoTeams();
      renderOfflineTeamsPreview();
      showScreen("screen-teams");
    } else {
      if (appState.room && appState.room.players.length < 2) {
        alert("Il faut au moins 2 personnes pour former des Teams !");
        return;
      }
      emitOnlineSettings();
      socket.emit("generate_teams");
    }
  });
}

function readSettingsFromInputs() {
  const activeModeBtn = document.querySelector(".seg-btn.active");
  appState.divisionMode = activeModeBtn ? activeModeBtn.dataset.mode : "numTeams";
  appState.numTeams = parseInt(document.getElementById("input-num-teams").value, 10) || 2;
  appState.playersPerTeam = parseInt(document.getElementById("input-players-per-team").value, 10) || 2;
  appState.mainTimerSec = Math.max(10, parseInt(document.getElementById("input-main-timer").value, 10) || 60);
  appState.stealTimerSec = Math.max(5, parseInt(document.getElementById("input-steal-timer").value, 10) || 20);
  appState.winningScore = Math.max(1, parseInt(document.getElementById("input-winning-score").value, 10) || 10);
}

function emitOnlineSettings() {
  if (!socket || appState.mode !== "ONLINE" || !appState.room?.isHost) return;
  readSettingsFromInputs();
  socket.emit("update_settings", {
    divisionMode: appState.divisionMode,
    numTeams: appState.numTeams,
    playersPerTeam: appState.playersPerTeam,
    mainTimerSec: appState.mainTimerSec,
    stealTimerSec: appState.stealTimerSec,
    winningScore: appState.winningScore,
    categories: appState.selectedCategories
  });
}

// ==================== LOGIQUE MODE OFFLINE (1 SEUL TÉLÉPHONE) ====================
function renderOfflineLobby() {
  document.getElementById("online-invite-banner").classList.add("hidden");
  document.getElementById("offline-quick-count-box").classList.remove("hidden");
  document.getElementById("host-settings-panel").classList.remove("hidden");
  document.getElementById("guest-waiting-msg").classList.add("hidden");
  document.getElementById("lobby-mode-pill").textContent = "📱 Mode Offline (1 Téléphone)";
  document.getElementById("lobby-player-count").textContent = appState.offlinePlayers.length;

  const list = document.getElementById("lobby-players-list");
  list.innerHTML = "";
  appState.offlinePlayers.forEach((p, idx) => {
    const card = document.createElement("div");
    card.className = "player-photo-card";
    card.innerHTML = `
      <img src="${p.photo}" alt="${escapeHtml(p.name)}" class="avatar-sm" />
      <span>${escapeHtml(p.name)}</span>
      <button type="button" style="background:none;color:var(--terracotta);font-size:1.1rem;font-weight:900">×</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      appState.offlinePlayers.splice(idx, 1);
      renderOfflineLobby();
    });
    list.appendChild(card);
  });
  saveActiveSession("screen-lobby");
}

function divideOfflinePlayersIntoTeams() {
  const shuffled = [...appState.offlinePlayers];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  let teamCount = 2;
  if (appState.divisionMode === "numTeams") {
    teamCount = Math.max(2, Math.min(appState.numTeams, shuffled.length));
  } else {
    teamCount = Math.max(2, Math.ceil(shuffled.length / Math.max(1, appState.playersPerTeam)));
  }

  appState.offlineTeams = Array.from({ length: teamCount }, (_, i) => ({
    id: i + 1,
    name: `Team ${i + 1}`,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    members: [],
    score: 0,
    explainerIdx: 0
  }));

  shuffled.forEach((p, idx) => {
    appState.offlineTeams[idx % teamCount].members.push(p);
  });
}

function renderOfflineTeamsPreview() {
  document.getElementById("my-team-highlight-banner").textContent =
    "📱 Mode 1 Seul Téléphone : Voici les équipes formées avec leurs photos !";
  document.getElementById("host-teams-actions").classList.remove("hidden");

  const grid = document.getElementById("teams-preview-grid");
  grid.innerHTML = "";

  appState.offlineTeams.forEach((team) => {
    const card = document.createElement("div");
    card.className = "team-card";
    card.style.borderTop = `5px solid ${team.color}`;

    const membersHtml = team.members
      .map(
        (m, idx) => `
        <li class="team-member-item">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${m.photo}" alt="" class="avatar-sm" />
            <span>${idx + 1}. ${escapeHtml(m.name)}</span>
          </div>
        </li>
      `
      )
      .join("");

    card.innerHTML = `
      <div class="team-card-header">
        <input type="text" class="team-name-input" value="${escapeHtml(team.name)}" />
        <span class="category-pill">
          ${team.members.length} pers.
        </span>
      </div>
      <ul class="team-member-list">${membersHtml}</ul>
    `;

    card.querySelector(".team-name-input").addEventListener("input", (e) => {
      team.name = e.target.value.trim() || `Team ${team.id}`;
    });

    grid.appendChild(card);
  });
  saveActiveSession("screen-teams");
}

async function drawOfflineWord() {
  // 1. PRIORITÉ ABSOLUE : Tirer un mot 100% vérifié appartenant strictement aux catégories sélectionnées
  const validPool = WORD_DATABASE.filter((w) => appState.selectedCategories.includes(w.category));
  const effectivePool = validPool.length > 0 ? validPool : WORD_DATABASE;
  const unusedLocal = effectivePool.filter((w) => !appState.offlineUsedWordIds.has(w.id));

  if (unusedLocal.length > 0) {
    const picked = unusedLocal[Math.floor(Math.random() * unusedLocal.length)];
    appState.offlineUsedWordIds.add(picked.id);
    appState.offlineWord = picked;
    appState.offlineWordHidden = false;
    return picked;
  }

  // 2. Si tous les mots locaux des catégories sélectionnées ont été joués, demander un mot à l'API externe
  try {
    const catsParam = encodeURIComponent(appState.selectedCategories.join("|"));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    const res = await fetch(`${getApiBaseUrl()}/api/next-word?categories=${catsParam}`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (
        data &&
        data.ok &&
        data.word &&
        appState.selectedCategories.includes(data.word.category) &&
        !appState.offlineUsedWordIds.has(data.word.id)
      ) {
        appState.offlineUsedWordIds.add(data.word.id);
        appState.offlineWord = data.word;
        appState.offlineWordHidden = false;
        return data.word;
      }
    }
  } catch (e) {}

  // 3. Réinitialiser l'historique des catégories sélectionnées
  effectivePool.forEach((w) => appState.offlineUsedWordIds.delete(w.id));
  const picked = effectivePool[Math.floor(Math.random() * effectivePool.length)];
  appState.offlineUsedWordIds.add(picked.id);
  appState.offlineWord = picked;
  appState.offlineWordHidden = false;
  return picked;
}

function stopOfflineTimer() {
  if (appState.offlineTimerInterval) {
    clearInterval(appState.offlineTimerInterval);
    appState.offlineTimerInterval = null;
  }
}

function startOfflineCountdown(seconds, onExpire) {
  stopOfflineTimer();
  appState.offlineTotalPhaseSec = seconds;
  appState.offlineRemainingSec = seconds;
  updateTimerDisplay(seconds, seconds);

  appState.offlineTimerInterval = setInterval(() => {
    appState.offlineRemainingSec--;
    updateTimerDisplay(appState.offlineRemainingSec, appState.offlineTotalPhaseSec);
    if (appState.offlineRemainingSec <= 5 && appState.offlineRemainingSec > 0) {
      playSoundTick();
    }
    if (appState.offlineRemainingSec <= 0) {
      stopOfflineTimer();
      playSoundAlert();
      onExpire();
    }
  }, 1000);
}

function prepareOfflineTurn() {
  stopOfflineTimer();
  appState.offlineStatus = "ready";
  renderOfflineGameScreen();
}

async function startOfflinePlaying() {
  await drawOfflineWord();
  appState.offlineStatus = "playing";
  renderOfflineGameScreen();
  startOfflineCountdown(appState.mainTimerSec, () => {
    triggerOfflineSteal();
  });
}

function triggerOfflineSteal() {
  stopOfflineTimer();
  playSoundAlert();
  appState.offlineStatus = "steal";
  renderOfflineGameScreen();
  startOfflineCountdown(appState.stealTimerSec, () => {
    finishOfflineRound(null, false, "⏰ Le délai de l'autre Team est écoulé ! Aucun point.");
  });
}

function finishOfflineRound(winningTeam, wasStolen, customReason) {
  stopOfflineTimer();
  if (winningTeam) {
    playSoundSuccess();
    winningTeam.score += 1;
  }

  const activeTeam = appState.offlineTeams[appState.offlineTeamIdx];
  if (activeTeam && activeTeam.members.length > 0) {
    activeTeam.explainerIdx = (activeTeam.explainerIdx + 1) % activeTeam.members.length;
  }
  appState.offlineTeamIdx = (appState.offlineTeamIdx + 1) % appState.offlineTeams.length;

  if (winningTeam && winningTeam.score >= appState.winningScore) {
    appState.offlineStatus = "victory";
    renderOfflineVictory();
    showScreen("screen-victory");
    return;
  }

  appState.offlineLastResult = winningTeam
    ? {
        icon: wasStolen ? "⚡🎯" : "🎉",
        title: wasStolen ? `Point volé par ${winningTeam.name} ! (+1 pt)` : `Bravo ${winningTeam.name} ! (+1 pt)`,
        description: wasStolen
          ? `${winningTeam.name} a trouvé le mot pendant le délai bonus !`
          : `Le groupe a deviné le mot dans le temps imparti !`
      }
    : {
        icon: "😅",
        title: "Aucun point ce tour-ci",
        description: customReason || "Personne n'a trouvé le mot."
      };

  appState.offlineStatus = "round_result";
  renderOfflineGameScreen();
}

function renderOfflineGameScreen() {
  const activeTeam = appState.offlineTeams[appState.offlineTeamIdx];
  const explainer =
    activeTeam && activeTeam.members.length > 0
      ? activeTeam.members[activeTeam.explainerIdx % activeTeam.members.length]
      : { name: "Joueur", photo: getAvatarUrl("Joueur") };

  // Scoreboard
  const bar = document.getElementById("scoreboard-bar");
  bar.innerHTML = "";
  appState.offlineTeams.forEach((team, idx) => {
    let extraClass = "";
    if (appState.offlineStatus === "playing" && idx === appState.offlineTeamIdx) extraClass = "active-turn";
    if (appState.offlineStatus === "steal" && idx !== appState.offlineTeamIdx) extraClass = "steal-turn";
    const pill = document.createElement("div");
    pill.className = `score-pill ${extraClass}`;
    pill.style.borderLeft = `6px solid ${team.color}`;
    pill.innerHTML = `
      <div class="score-team-info">
        <span class="score-team-name">${escapeHtml(team.name)}</span>
        <span class="score-team-sub">${team.members.map((m) => escapeHtml(m.name)).join(", ")}</span>
      </div>
      <div class="score-points">${team.score} <small style="font-size:0.75rem;color:var(--ink-muted)">/ ${appState.winningScore}</small></div>
    `;
    bar.appendChild(pill);
  });

  document.getElementById("my-phone-identity").innerHTML = `
    <span>📱 <strong>Mode Offline (1 Seul Téléphone)</strong></span>
    <span style="color:var(--terracotta);font-weight:800">Passez le téléphone à l'explicateur du tour !</span>
  `;

  document.querySelectorAll(".game-state").forEach((el) => el.classList.remove("active"));
  saveActiveSession("screen-game");

  if (appState.offlineStatus === "ready") {
    document.getElementById("state-ready").classList.add("active");
    document.getElementById("ready-team-badge").textContent = `Tour de : ${activeTeam.name}`;
    document.getElementById("ready-explainer-photo").src = explainer.photo;
    document.getElementById("ready-explainer-name").textContent = explainer.name;
    document.getElementById("ready-role-instruction").textContent =
      `Passez le téléphone à ${explainer.name} ! Il/elle va voir le mot en Arabe, Français et Anglais et devra l'expliquer à son groupe sans le dire.`;
    document.getElementById("ready-explainer-actions").classList.remove("hidden");
    document.getElementById("ready-waiting-notice").classList.add("hidden");
  } else if (appState.offlineStatus === "playing" || appState.offlineStatus === "steal") {
    document.getElementById("state-playing").classList.add("active");
    document.getElementById("playing-explainer-photo").src = explainer.photo;

    const banner = document.getElementById("phase-banner");
    if (appState.offlineStatus === "playing") {
      banner.className = "phase-banner normal-phase";
      document.getElementById("phase-title").textContent = `🎤 ${activeTeam.name} essaie de deviner !`;
      document.getElementById("phase-subtitle").textContent = `Expliqué par : ${explainer.name}`;
    } else {
      banner.className = "phase-banner steal-phase";
      document.getElementById("phase-title").textContent = `⚡ DÉLAI BONUS POUR L'AUTRE TEAM !`;
      document.getElementById("phase-subtitle").textContent = `${appState.stealTimerSec}s pour deviner et voler +1 point !`;
    }

    document.getElementById("view-explainer-phone").classList.remove("hidden");
    document.getElementById("view-guesser-phone").classList.add("hidden");
    document.getElementById("view-spectator-phone").classList.add("hidden");

    if (appState.offlineWord) {
      document.getElementById("word-category").textContent = appState.offlineWord.category;
      document.getElementById("word-ar").textContent = appState.offlineWord.ar;
      document.getElementById("word-fr").textContent = appState.offlineWord.fr;
      document.getElementById("word-en").textContent = appState.offlineWord.en;
    }

    if (appState.offlineStatus === "playing") {
      document.getElementById("explainer-normal-controls").classList.remove("hidden");
      document.getElementById("explainer-steal-controls").classList.add("hidden");
    } else {
      document.getElementById("explainer-normal-controls").classList.add("hidden");
      document.getElementById("explainer-steal-controls").classList.remove("hidden");
      const container = document.getElementById("explainer-steal-buttons");
      container.innerHTML = "";
      appState.offlineTeams
        .filter((_, idx) => idx !== appState.offlineTeamIdx)
        .forEach((oTeam) => {
          const btn = document.createElement("button");
          btn.className = "success-btn";
          btn.textContent = `✅ ${oTeam.name} a deviné juste ! (+1 pt)`;
          btn.addEventListener("click", () => finishOfflineRound(oTeam, true));
          container.appendChild(btn);
        });
    }
  } else if (appState.offlineStatus === "round_result") {
    document.getElementById("state-round-result").classList.add("active");
    const res = appState.offlineLastResult || {};
    document.getElementById("round-result-icon").textContent = res.icon || "🎉";
    document.getElementById("round-result-title").textContent = res.title || "";
    document.getElementById("round-result-desc").textContent = res.description || "";
    if (appState.offlineWord) {
      document.getElementById("recap-ar").textContent = `العربية : ${appState.offlineWord.ar}`;
      document.getElementById("recap-fr").textContent = `FR : ${appState.offlineWord.fr}`;
      document.getElementById("recap-en").textContent = `EN : ${appState.offlineWord.en}`;
    }
  }
}

function renderOfflineVictory() {
  const sorted = [...appState.offlineTeams].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  if (winner) {
    document.getElementById("victory-team-name").textContent = `🏆 ${winner.name} remporte la partie !`;
    document.getElementById("victory-members").textContent = `Membres : ${winner.members.map((m) => m.name).join(" • ")}`;
    document.getElementById("victory-members-photos").innerHTML = winner.members
      .map((m) => `<img src="${m.photo}" alt="" class="avatar-md" />`)
      .join("");
  }
  const lb = document.getElementById("final-leaderboard");
  lb.innerHTML = sorted
    .map(
      (t, i) => `
      <div class="leaderboard-row" style="border-left: 5px solid ${t.color}">
        <div>
          <strong>#${i + 1} ${escapeHtml(t.name)}</strong>
          <div style="font-size:0.82rem;color:var(--ink-muted);font-weight:700">${t.members.map((m) => escapeHtml(m.name)).join(", ")}</div>
        </div>
        <div style="font-size:1.3rem;font-weight:900">${t.score} pts</div>
      </div>
    `
    )
    .join("");
}

// ==================== ÉVÉNEMENTS ÉQUIPES & JEU (OFFLINE + ONLINE) ====================
function bindTeamsEvents() {
  document.getElementById("btn-back-lobby").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      showScreen("screen-lobby");
    } else {
      socket.emit("back_to_lobby");
    }
  });

  document.getElementById("btn-reshuffle-teams").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      divideOfflinePlayersIntoTeams();
      renderOfflineTeamsPreview();
    } else {
      socket.emit("generate_teams");
    }
  });

  document.getElementById("btn-start-match").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      appState.offlineTeams.forEach((t) => {
        t.score = 0;
        t.explainerIdx = 0;
      });
      appState.offlineTeamIdx = 0;
      showScreen("screen-game");
      prepareOfflineTurn();
    } else {
      socket.emit("start_match");
    }
  });
}

async function sendOnlineRoomAction(action, payload = {}) {
  if (!appState.room || !appState.room.code) return;
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/room-action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode: appState.room.code,
        playerId: appState.playerId,
        action,
        payload
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ok && data.roomState) {
        appState.room = data.roomState;
        renderOnlineRoomState(data.roomState);
        return;
      }
    }
  } catch (e) {}

  // Fallback Socket.IO
  if (socket) {
    socket.emit(action, payload);
  }
}

function bindGameEvents() {
  document.getElementById("btn-start-turn").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      startOfflinePlaying();
    } else {
      sendOnlineRoomAction("start_turn", { categories: appState.selectedCategories });
    }
  });

  document.getElementById("btn-toggle-hide-word").addEventListener("click", () => {
    const wordBox = document.getElementById("trilingual-word-box");
    const hiddenBox = document.getElementById("word-hidden-box");
    const btn = document.getElementById("btn-toggle-hide-word");
    if (wordBox.classList.contains("hidden")) {
      wordBox.classList.remove("hidden");
      hiddenBox.classList.add("hidden");
      btn.textContent = "🙈 Masquer";
    } else {
      wordBox.classList.add("hidden");
      hiddenBox.classList.remove("hidden");
      btn.textContent = "👁️ Afficher";
    }
  });

  document.getElementById("btn-change-word").addEventListener("click", async () => {
    if (appState.mode === "OFFLINE") {
      await drawOfflineWord();
      renderOfflineGameScreen();
    } else {
      sendOnlineRoomAction("change_word", { categories: appState.selectedCategories });
    }
  });

  document.getElementById("btn-team-found-oral").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      finishOfflineRound(appState.offlineTeams[appState.offlineTeamIdx], false);
    } else {
      sendOnlineRoomAction("team_found_oral");
    }
  });

  document.getElementById("btn-team-dont-know").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      triggerOfflineSteal();
    } else {
      sendOnlineRoomAction("team_dont_know");
    }
  });

  document.getElementById("btn-nobody-found").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      finishOfflineRound(null, false, "Aucune équipe n'a trouvé le mot.");
    } else {
      sendOnlineRoomAction("nobody_found");
    }
  });

  document.getElementById("btn-next-turn").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      prepareOfflineTurn();
    } else {
      sendOnlineRoomAction("next_turn");
    }
  });

  document.getElementById("btn-play-again").addEventListener("click", () => {
    if (appState.mode === "OFFLINE") {
      appState.offlineTeams.forEach((t) => {
        t.score = 0;
        t.explainerIdx = 0;
      });
      appState.offlineTeamIdx = 0;
      showScreen("screen-game");
      prepareOfflineTurn();
    } else {
      sendOnlineRoomAction("play_again");
    }
  });
}

// ==================== RÉCEPTION TEMPS RÉEL SOCKET.IO (MODE ONLINE) ====================
function bindSocketEvents() {
  if (!socket) return;

  socket.on("room_state", (room) => {
    appState.mode = "ONLINE";
    const prevStatus = appState.room ? appState.room.status : null;
    appState.room = room;

    if (prevStatus !== room.status) {
      if (room.status === "steal") playSoundAlert();
      else if (room.status === "round_result" && room.lastRoundResult?.winningTeamId) playSoundSuccess();
      else if (room.status === "victory") playSoundSuccess();
    }

    renderOnlineRoomState(room);
  });

  socket.on("timer_tick", ({ remainingSec, totalPhaseSec }) => {
    if (appState.mode === "ONLINE") {
      updateTimerDisplay(remainingSec, totalPhaseSec);
      if (remainingSec <= 5 && remainingSec > 0) playSoundTick();
    }
  });
}

function renderOnlineRoomState(room) {
  document.getElementById("header-room-code").textContent = room.code;
  if (room.gameType) {
    appState.gameType = room.gameType;
    updateGameTypeUI();
  }

  if (room.status === "lobby") {
    showScreen("screen-lobby");
    renderOnlineLobby(room);
  } else if (room.status === "teams_preview") {
    showScreen("screen-teams");
    renderOnlineTeamsPreview(room);
  } else if (room.status === "ready" || room.status === "playing" || room.status === "steal" || room.status === "round_result") {
    showScreen("screen-game");
    renderOnlineGameScreen(room);
  } else if (room.status === "victory") {
    showScreen("screen-victory");
    renderOnlineVictory(room);
  } else if (room.status === "imposter_playing" || room.status === "imposter_voting" || room.status === "imposter_result") {
    showScreen("screen-imposter-game");
    renderOnlineImposterScreen(room);
  }
}

function renderOnlineLobby(room) {
  document.getElementById("online-invite-banner").classList.remove("hidden");
  document.getElementById("offline-quick-count-box").classList.add("hidden");
  document.getElementById("lobby-mode-pill").textContent = "🌐 Mode Online (Multi-Téléphones)";
  document.getElementById("lobby-room-code").textContent = room.code;

  const joinUrl = `${appState.serverBaseUrl}/?room=${room.code}`;
  document.getElementById("lobby-join-url").textContent = joinUrl;
  document.getElementById("lobby-qr-img").src =
    `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(joinUrl)}`;

  document.getElementById("lobby-player-count").textContent = room.players.length;

  const list = document.getElementById("lobby-players-list");
  list.innerHTML = "";
  room.players.forEach((p) => {
    const isMe = p.id === room.myPlayerId;
    const isHostPlayer = p.id === room.hostId;
    const photo = p.photo || getAvatarUrl(p.name);
    const card = document.createElement("div");
    card.className = `player-photo-card ${isMe ? "me-card" : ""}`;
    card.innerHTML = `
      <img src="${photo}" alt="" class="avatar-sm" />
      <span>${isHostPlayer ? "👑 " : ""}${escapeHtml(p.name)} ${isMe ? "(Moi)" : ""}</span>
      ${room.isHost && !isHostPlayer ? `<button type="button" style="background:none;color:var(--terracotta);font-size:1.1rem;font-weight:900">×</button>` : ""}
    `;
    const btn = card.querySelector("button");
    if (btn) {
      btn.addEventListener("click", () => socket.emit("remove_player", { targetPlayerId: p.id }));
    }
    list.appendChild(card);
  });

  if (room.isHost) {
    document.getElementById("host-settings-panel").classList.remove("hidden");
    document.getElementById("add-player-with-photo-box").classList.remove("hidden");
    document.getElementById("guest-waiting-msg").classList.add("hidden");
  } else {
    document.getElementById("host-settings-panel").classList.add("hidden");
    document.getElementById("add-player-with-photo-box").classList.add("hidden");
    document.getElementById("guest-waiting-msg").classList.remove("hidden");
  }
}

function renderOnlineTeamsPreview(room) {
  const banner = document.getElementById("my-team-highlight-banner");
  banner.innerHTML = room.myTeamName
    ? `📱 <strong>${escapeHtml(room.myName)}</strong>, vous êtes dans <strong>${escapeHtml(room.myTeamName)}</strong> !`
    : "Voici les équipes formées :";

  const actions = document.getElementById("host-teams-actions");
  if (room.isHost) actions.classList.remove("hidden");
  else actions.classList.add("hidden");

  const grid = document.getElementById("teams-preview-grid");
  grid.innerHTML = "";

  room.teams.forEach((team) => {
    const isMyTeam = team.id === room.myTeamId;
    const card = document.createElement("div");
    card.className = "team-card";
    card.style.borderTop = `5px solid ${team.color}`;

    const membersHtml = team.members
      .map(
        (m, idx) => `
        <li class="team-member-item">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${m.photo || getAvatarUrl(m.name)}" alt="" class="avatar-sm" />
            <span>${idx + 1}. ${escapeHtml(m.name)} ${m.id === room.myPlayerId ? "<strong>(Vous)</strong>" : ""}</span>
          </div>
          <span>${m.connected ? "🟢" : "⚪"}</span>
        </li>
      `
      )
      .join("");

    card.innerHTML = `
      <div class="team-card-header">
        <input type="text" class="team-name-input" value="${escapeHtml(team.name)}" ${!room.isHost && !isMyTeam ? "readonly" : ""} />
        <span class="category-pill">
          ${team.members.length} pers.
        </span>
      </div>
      <ul class="team-member-list">${membersHtml}</ul>
    `;

    card.querySelector(".team-name-input").addEventListener("change", (e) => {
      socket.emit("rename_team", { teamId: team.id, newName: e.target.value });
    });

    grid.appendChild(card);
  });
  saveActiveSession("screen-teams");
}

function renderOnlineGameScreen(room) {
  const bar = document.getElementById("scoreboard-bar");
  bar.innerHTML = "";
  room.teams.forEach((team) => {
    let extraClass = "";
    if (room.status === "playing" && team.id === room.activeTeamId) extraClass = "active-turn";
    else if (room.status === "steal" && team.id !== room.activeTeamId) extraClass = "steal-turn";
    const pill = document.createElement("div");
    pill.className = `score-pill ${extraClass}`;
    pill.style.borderLeft = `6px solid ${team.color}`;
    pill.innerHTML = `
      <div class="score-team-info">
        <span class="score-team-name">${escapeHtml(team.name)} ${team.id === room.myTeamId ? "⭐" : ""}</span>
        <span class="score-team-sub">${team.members.map((m) => escapeHtml(m.name)).join(", ")}</span>
      </div>
      <div class="score-points">${team.score} <small style="font-size:0.75rem;color:var(--ink-muted)">/ ${room.settings.winningScore}</small></div>
    `;
    bar.appendChild(pill);
  });

  document.getElementById("my-phone-identity").innerHTML = `
    <span>📱 Téléphone de : <strong>${escapeHtml(room.myName)}</strong> (${escapeHtml(room.myTeamName || "")})</span>
    <span style="color:var(--terracotta);font-weight:800">${room.myRole === "explainer" ? "🎙️ EXPLICATEUR" : room.myRole === "guesser" ? "🧠 DEVINEUR" : "👀 ÉQUIPE ADVERSE"}</span>
  `;

  document.querySelectorAll(".game-state").forEach((el) => el.classList.remove("active"));
  saveActiveSession("screen-game");
  const explainerPhoto = room.explainerPhoto || getAvatarUrl(room.explainerName);

  if (room.status === "ready") {
    document.getElementById("state-ready").classList.add("active");
    document.getElementById("ready-team-badge").textContent = `Tour de : ${room.activeTeamName}`;
    document.getElementById("ready-explainer-photo").src = explainerPhoto;
    document.getElementById("ready-explainer-name").textContent = room.explainerName;
    document.getElementById("waiting-explainer-name").textContent = room.explainerName;

    if (room.myRole === "explainer" || room.isHost) {
      document.getElementById("ready-role-instruction").textContent =
        "C'est à VOUS de faire deviner le mot en Arabe, Français et Anglais à votre groupe !";
      document.getElementById("ready-explainer-actions").classList.remove("hidden");
      document.getElementById("ready-waiting-notice").classList.add("hidden");
    } else {
      document.getElementById("ready-role-instruction").textContent =
        `${room.explainerName} va faire deviner le mot !`;
      document.getElementById("ready-explainer-actions").classList.add("hidden");
      document.getElementById("ready-waiting-notice").classList.remove("hidden");
    }
  } else if (room.status === "playing" || room.status === "steal") {
    document.getElementById("state-playing").classList.add("active");
    document.getElementById("playing-explainer-photo").src = explainerPhoto;

    const banner = document.getElementById("phase-banner");
    if (room.status === "playing") {
      banner.className = "phase-banner normal-phase";
      document.getElementById("phase-title").textContent = `🎤 ${room.activeTeamName} essaie de deviner !`;
      document.getElementById("phase-subtitle").textContent = `Expliqué par : ${room.explainerName}`;
    } else {
      banner.className = "phase-banner steal-phase";
      document.getElementById("phase-title").textContent = `⚡ DÉLAI BONUS POUR L'AUTRE TEAM !`;
      document.getElementById("phase-subtitle").textContent = `Devinez à l'oral pour voler +1 point !`;
    }

    updateTimerDisplay(room.remainingSec, room.totalPhaseSec);

    const viewExplainer = document.getElementById("view-explainer-phone");
    const viewGuesser = document.getElementById("view-guesser-phone");
    const viewSpectator = document.getElementById("view-spectator-phone");
    viewExplainer.classList.add("hidden");
    viewGuesser.classList.add("hidden");
    viewSpectator.classList.add("hidden");

    if (room.myRole === "explainer") {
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
            btn.textContent = `✅ ${oTeam.name} a deviné juste ! (+1 pt)`;
            btn.addEventListener("click", () => sendOnlineRoomAction("other_team_stole_oral", { winningTeamId: oTeam.id }));
            container.appendChild(btn);
          });
      }
    } else if ((room.status === "playing" && room.myRole === "guesser") || (room.status === "steal" && room.myRole === "opponent")) {
      viewGuesser.classList.remove("hidden");
      document.getElementById("guesser-category-hint").textContent = room.wordCategory || "Mot Mystère";
      const bannerEl = document.getElementById("guesser-role-banner");
      const titleEl = document.getElementById("guesser-oral-title");
      const descEl = document.getElementById("guesser-oral-desc");
      if (room.status === "playing") {
        bannerEl.textContent = `🗣️ ${room.explainerName} vous explique le mot à voix haute !`;
        titleEl.textContent = "Devinez à l'oral avec votre groupe !";
        descEl.textContent = `Seul(e) ${room.explainerName} peut valider sur son téléphone si votre équipe a trouvé.`;
      } else {
        bannerEl.textContent = `⚡ DÉLAI BONUS ! C'est à votre Team de deviner à l'oral !`;
        titleEl.textContent = "Tentez de voler le point !";
        descEl.textContent = `Dites votre réponse à voix haute ! ${room.explainerName} validera si vous avez juste.`;
      }
    } else {
      viewSpectator.classList.remove("hidden");
      const specTitle = document.getElementById("spectator-title");
      const specSub = document.getElementById("spectator-subtitle");
      if (room.status === "playing") {
        specTitle.textContent = `${room.activeTeamName} essaie de deviner à l'oral...`;
        specSub.textContent = "Écoutez bien ! S'ils ne savent pas ou que le chrono finit, votre équipe aura un délai bonus pour répondre !";
      } else {
        specTitle.textContent = "L'autre équipe tente de voler le point !";
        specSub.textContent = `${room.explainerName} validera si l'autre équipe trouve le mot.`;
      }
    }
  } else if (room.status === "round_result") {
    document.getElementById("state-round-result").classList.add("active");
    const res = room.lastRoundResult || {};
    document.getElementById("round-result-icon").textContent = res.icon || "🎉";
    document.getElementById("round-result-title").textContent = res.title || "";
    document.getElementById("round-result-desc").textContent = res.description || "";
    if (room.secretWord) {
      document.getElementById("recap-ar").textContent = `العربية : ${room.secretWord.ar}`;
      document.getElementById("recap-fr").textContent = `FR : ${room.secretWord.fr}`;
      document.getElementById("recap-en").textContent = `EN : ${room.secretWord.en}`;
    }
  }
}

function renderOnlineVictory(room) {
  const sorted = [...room.teams].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  if (winner) {
    document.getElementById("victory-team-name").textContent = `🏆 ${winner.name} remporte la partie !`;
    document.getElementById("victory-members").textContent = `Membres : ${winner.members.map((m) => m.name).join(" • ")}`;
    document.getElementById("victory-members-photos").innerHTML = winner.members
      .map((m) => `<img src="${m.photo || getAvatarUrl(m.name)}" alt="" class="avatar-md" />`)
      .join("");
  }
  const lb = document.getElementById("final-leaderboard");
  lb.innerHTML = sorted
    .map(
      (t, i) => `
      <div class="leaderboard-row" style="border-left: 5px solid ${t.color}">
        <div>
          <strong>#${i + 1} ${escapeHtml(t.name)}</strong>
          <div style="font-size:0.82rem;color:var(--ink-muted);font-weight:700">${t.members.map((m) => escapeHtml(m.name)).join(", ")}</div>
        </div>
        <div style="font-size:1.3rem;font-weight:900">${t.score} pts</div>
      </div>
    `
    )
    .join("");
}

function updateTimerDisplay(remainingSec, totalPhaseSec) {
  const secEl = document.getElementById("timer-seconds");
  const circleEl = document.getElementById("timer-circle");
  const barEl = document.getElementById("timer-progress-bar");
  if (secEl) secEl.textContent = Math.max(0, remainingSec);
  const pct = totalPhaseSec > 0 ? Math.max(0, (remainingSec / totalPhaseSec) * 100) : 0;
  if (barEl) barEl.style.width = `${pct}%`;
  if (circleEl) circleEl.classList.toggle("urgent", remainingSec <= 5);

  const imposterBadge = document.getElementById("imposter-timer-badge");
  if (imposterBadge) {
    imposterBadge.textContent = `${Math.max(0, remainingSec)}s`;
  }
}

// ==================== LOGIQUE COMPLÈTE DU JEU DE L'IMPOSTEUR (1 TÉLÉPHONE & MULTI-TÉLÉPHONES) ====================
function switchImposterSubState(stateId) {
  ["imposter-state-pass", "imposter-state-discuss", "imposter-state-vote", "imposter-state-result"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active", id === stateId);
  });
}

async function startOfflineImposterRound() {
  stopOfflineTimer();
  await drawOfflineWord();

  const players = [...appState.offlinePlayers];
  const shuffled = [...players].sort(() => Math.random() - 0.5);
  const maxImp = Math.min(appState.imposterCount || 1, Math.max(1, players.length - 2));
  appState.imposterIds = shuffled.slice(0, maxImp).map((p) => p.id);
  appState.imposterSpeakingOrder = [...players].sort(() => Math.random() - 0.5);
  appState.imposterPassIdx = 0;
  appState.imposterPhase = "pass";
  appState.imposterResult = null;

  showScreen("screen-imposter-game");
  renderOfflineImposterPassStep();
}

function renderOfflineImposterPassStep() {
  switchImposterSubState("imposter-state-pass");
  const players = appState.offlinePlayers;
  const currentPlayer = players[appState.imposterPassIdx];
  if (!currentPlayer) return;

  document.getElementById("imposter-pass-progress").textContent =
    `Joueur ${appState.imposterPassIdx + 1} / ${players.length}`;
  document.getElementById("imposter-pass-photo").src = currentPlayer.photo || getAvatarUrl(currentPlayer.name);
  document.getElementById("imposter-pass-name").textContent = currentPlayer.name;

  document.getElementById("btn-imposter-reveal-card").classList.remove("hidden");
  document.getElementById("imposter-secret-card-box").classList.add("hidden");
}

function revealOfflineImposterCardForCurrentPlayer() {
  const players = appState.offlinePlayers;
  const currentPlayer = players[appState.imposterPassIdx];
  if (!currentPlayer) return;

  const isImposter = appState.imposterIds.includes(currentPlayer.id);
  const word = appState.offlineWord || WORD_DATABASE[0];

  document.getElementById("btn-imposter-reveal-card").classList.add("hidden");
  document.getElementById("imposter-secret-card-box").classList.remove("hidden");
  document.getElementById("imposter-word-category").textContent = word.category;

  const roleBanner = document.getElementById("imposter-role-banner");
  const citizenWords = document.getElementById("imposter-citizen-words");
  const imposterAlert = document.getElementById("imposter-alert-box");

  if (isImposter) {
    roleBanner.className = "role-pill explainer-pill";
    roleBanner.textContent = "🕵️‍♂️ RÔLE SECRET : IMPOSTEUR";
    citizenWords.classList.add("hidden");
    imposterAlert.classList.remove("hidden");
  } else {
    roleBanner.className = "role-pill guesser-pill";
    roleBanner.textContent = "🟢 RÔLE SECRET : CITOYEN (INNOCENT)";
    citizenWords.classList.remove("hidden");
    imposterAlert.classList.add("hidden");
    document.getElementById("imposter-word-ar").textContent = word.ar;
    document.getElementById("imposter-word-fr").textContent = word.fr;
    document.getElementById("imposter-word-en").textContent = word.en;
  }

  const nextBtn = document.getElementById("btn-imposter-next-player");
  if (appState.imposterPassIdx + 1 < players.length) {
    nextBtn.textContent = "🙈 J'ai mémorisé ➡️ Passer au joueur suivant";
  } else {
    nextBtn.textContent = "🗣️ Tout le monde a vu ➡️ Démarrer les Indices & le Débat !";
  }
}

function startOfflineImposterDiscussion() {
  appState.imposterPhase = "discuss";
  switchImposterSubState("imposter-state-discuss");
  document.getElementById("imposter-online-my-role-box").classList.add("hidden");

  renderSpeakingOrderList(appState.imposterSpeakingOrder);
  startOfflineCountdown(appState.imposterTimerSec || 120, () => {
    openOfflineImposterVote();
  });
}

function renderSpeakingOrderList(orderList) {
  const container = document.getElementById("imposter-speaking-order-list");
  if (!container) return;
  container.innerHTML = (orderList || [])
    .map(
      (p, idx) => `
      <div class="player-photo-card">
        <img src="${p.photo || getAvatarUrl(p.name)}" alt="" class="avatar-sm" />
        <span><strong>#${idx + 1}</strong> ${escapeHtml(p.name)}</span>
      </div>
    `
    )
    .join("");
}

function openOfflineImposterVote() {
  stopOfflineTimer();
  appState.imposterPhase = "vote";
  appState.imposterVoterIdx = 0;
  appState.imposterVotes = {};
  switchImposterSubState("imposter-state-vote");
  renderOfflineIndividualVoterStep();
}

function renderOfflineIndividualVoterStep() {
  const players = appState.offlinePlayers;
  const currentVoter = players[appState.imposterVoterIdx];
  if (!currentVoter) {
    finalizeOfflineImposterVotes();
    return;
  }

  document.getElementById("imposter-online-vote-waiting").classList.add("hidden");
  document.getElementById("imposter-vote-grid").classList.remove("hidden");
  document.getElementById("imposter-voter-hero-box").classList.remove("hidden");

  document.getElementById("imposter-vote-progress-badge").textContent =
    `🗳️ Vote individuel : Joueur ${appState.imposterVoterIdx + 1} / ${players.length}`;
  document.getElementById("imposter-current-voter-photo").src =
    currentVoter.photo || getAvatarUrl(currentVoter.name);
  document.getElementById("imposter-current-voter-name").textContent = currentVoter.name;
  document.getElementById("imposter-voter-sub").textContent =
    `${currentVoter.name}, passez le téléphone et appuyez sur la personne que vous accusez d'être l'Imposteur :`;

  // Chaque joueur peut voter contre n'importe quel autre joueur (sauf lui-même)
  const candidates = players.filter((p) => p.id !== currentVoter.id);
  renderImposterVoteGrid(candidates, (accusedPlayer) => {
    appState.imposterVotes[currentVoter.id] = accusedPlayer.id;
    playSoundTick();
    if (appState.imposterVoterIdx + 1 < players.length) {
      appState.imposterVoterIdx += 1;
      renderOfflineIndividualVoterStep();
    } else {
      finalizeOfflineImposterVotes();
    }
  });
}

function renderImposterVoteGrid(playersList, onSelectPlayer) {
  const grid = document.getElementById("imposter-vote-grid");
  if (!grid) return;
  grid.innerHTML = "";
  playersList.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-tile-btn";
    btn.style.setProperty("--cat-color", "#f43f5e");
    btn.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;width:100%;">
        <img src="${p.photo || getAvatarUrl(p.name)}" alt="" class="avatar-md" />
        <div style="text-align:start;">
          <div style="font-weight:800;font-size:1rem;">${escapeHtml(p.name)}</div>
          <div style="font-size:0.82rem;color:var(--terracotta);font-weight:800;">🗳️ Voter contre ${escapeHtml(p.name)}</div>
        </div>
      </div>
    `;
    btn.addEventListener("click", () => onSelectPlayer(p));
    grid.appendChild(btn);
  });
}

function finalizeOfflineImposterVotes() {
  const players = appState.offlinePlayers;
  const votes = appState.imposterVotes || {};
  const voteCounts = {};
  const voteDetails = [];
  const imposterIdSet = new Set(appState.imposterIds || []);

  for (const [voterId, accusedId] of Object.entries(votes)) {
    voteCounts[accusedId] = (voteCounts[accusedId] || 0) + 1;
    const voterObj = players.find((p) => p.id === voterId);
    const accusedObj = players.find((p) => p.id === accusedId);
    if (voterObj && accusedObj) {
      voteDetails.push({
        voterId,
        voterName: voterObj.name,
        voterPhoto: voterObj.photo,
        accusedId,
        accusedName: accusedObj.name,
        votedImposter: imposterIdSet.has(accusedId)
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

  const accused = players.find((p) => p.id === mostVotedId) || players[0];
  const caught = mostVotedId ? imposterIdSet.has(mostVotedId) : false;

  if (caught) playSoundSuccess();
  else playSoundAlert();

  // Calcul du Tableau de Pointage selon les Rôles (Citoyen vs Imposteur)
  const scoreboard = players
    .map((p) => {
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
    })
    .sort((a, b) => b.totalScore - a.totalScore);

  const imposters = players.filter((p) => imposterIdSet.has(p.id));
  renderImposterResultView({
    caught,
    accusedName: accused ? accused.name : "Personne",
    accusedVotes: mostVotedId ? (voteCounts[mostVotedId] || 0) : 0,
    imposters,
    word: appState.offlineWord,
    voteDetails,
    scoreboard
  });
}

function renderImposterResultView({ caught, accusedName, accusedVotes, imposters, word, voteDetails, scoreboard }) {
  switchImposterSubState("imposter-state-result");
  document.getElementById("imposter-result-icon").textContent = caught ? "🎉🕵️‍♂️" : "😈🔥";
  document.getElementById("imposter-result-title").textContent = caught
    ? "Imposteur Démasqué ! Les Citoyens gagnent !"
    : "Mauvaise accusation ! L'Imposteur gagne !";
  document.getElementById("imposter-result-desc").textContent = caught
    ? `Majorité des votes contre ${accusedName} (${accusedVotes || 1} voix) qui était bien l'Imposteur !`
    : `La majorité a accusé ${accusedName} (${accusedVotes || 1} voix, Innocent). L'Imposteur a survécu !`;

  const revList = document.getElementById("imposter-revealed-list");
  revList.innerHTML = (imposters || [])
    .map(
      (imp) => `
      <div class="player-photo-card" style="border-color:#f43f5e;background:rgba(225,29,72,0.22);">
        <img src="${imp.photo || getAvatarUrl(imp.name)}" alt="" class="avatar-md" />
        <span>🕵️‍♂️ <strong>${escapeHtml(imp.name)}</strong></span>
      </div>
    `
    )
    .join("");

  if (word) {
    document.getElementById("imposter-recap-ar").textContent = `العربية : ${word.ar}`;
    document.getElementById("imposter-recap-fr").textContent = `FR : ${word.fr}`;
    document.getElementById("imposter-recap-en").textContent = `EN : ${word.en}`;
  }

  // Détail des votes individuels
  const votesEl = document.getElementById("imposter-votes-breakdown");
  if (votesEl) {
    if (!voteDetails || voteDetails.length === 0) {
      votesEl.innerHTML = `<span class="empty-guesses">Aucun détail de vote.</span>`;
    } else {
      votesEl.innerHTML = voteDetails
        .map(
          (v) => `
          <div class="guess-bubble" style="border-left-color:${v.votedImposter ? "#10b981" : "#f43f5e"}">
            <strong>${escapeHtml(v.voterName)}</strong> ➡️ a voté contre <strong>${escapeHtml(v.accusedName)}</strong> ${v.votedImposter ? "🎯" : "❌"}
          </div>
        `
        )
        .join("");
    }
  }

  // Tableau de pointage selon les rôles
  const sbEl = document.getElementById("imposter-role-scoreboard");
  if (sbEl && Array.isArray(scoreboard)) {
    sbEl.innerHTML = scoreboard
      .map(
        (row, idx) => `
        <div class="leaderboard-row" style="border-left: 5px solid ${row.role === "imposter" ? "#f43f5e" : "#10b981"}">
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="${row.photo || getAvatarUrl(row.name)}" alt="" class="avatar-sm" />
            <div>
              <div>
                <strong>#${idx + 1} ${escapeHtml(row.name)}</strong>
                <span class="badge ${row.role === "imposter" ? "badge-recommended" : "badge-offline"}" style="margin-inline-start:6px;font-size:11px;padding:2px 8px;">
                  ${row.role === "imposter" ? "🕵️ Imposteur" : "🟢 Citoyen"}
                </span>
              </div>
              <div style="font-size:0.82rem;color:var(--ink-muted);font-weight:700;margin-top:2px;">
                ${(row.reasons || []).map(escapeHtml).join(" • ")}
              </div>
            </div>
          </div>
          <div style="text-align:end;">
            <div style="font-size:0.9rem;color:${row.roundPoints > 0 ? "#0F4C5C" : "var(--ink-muted)"};font-weight:900;">
              +${row.roundPoints} pt${row.roundPoints > 1 ? "s" : ""}
            </div>
            <div style="font-size:1.3rem;font-weight:900;color:var(--terracotta);">
              ${row.totalScore} pts
            </div>
          </div>
        </div>
      `
      )
      .join("");
  }
}

function renderOnlineImposterScreen(room) {
  if (room.status === "imposter_playing") {
    switchImposterSubState("imposter-state-discuss");
    updateTimerDisplay(room.remainingSec, room.totalPhaseSec);
    renderSpeakingOrderList(room.speakingOrder || room.players);

    const myBox = document.getElementById("imposter-online-my-role-box");
    myBox.classList.remove("hidden");
    document.getElementById("imposter-online-category").textContent = room.wordCategory || "Catégorie";

    const rolePill = document.getElementById("imposter-online-role-pill");
    const wordsBox = document.getElementById("imposter-online-words");
    const bluffBox = document.getElementById("imposter-online-bluff-msg");

    if (room.myRole === "imposter") {
      rolePill.className = "role-pill explainer-pill";
      rolePill.textContent = "🕵️‍♂️ VOTRE RÔLE : VOUS ÊTES L'IMPOSTEUR !";
      wordsBox.classList.add("hidden");
      bluffBox.classList.remove("hidden");
    } else {
      rolePill.className = "role-pill guesser-pill";
      rolePill.textContent = "🟢 VOTRE RÔLE : CITOYEN (INNOCENT)";
      wordsBox.classList.remove("hidden");
      bluffBox.classList.add("hidden");
      if (room.secretWord) {
        document.getElementById("imposter-online-ar").textContent = room.secretWord.ar;
        document.getElementById("imposter-online-fr").textContent = room.secretWord.fr;
        document.getElementById("imposter-online-en").textContent = room.secretWord.en;
      }
    }
  } else if (room.status === "imposter_voting") {
    switchImposterSubState("imposter-state-vote");
    const totalPlayers = room.players.length;
    const votesCount = room.imposterVotesCount || 0;
    document.getElementById("imposter-vote-progress-badge").textContent =
      `🗳️ Votes enregistrés : ${votesCount} / ${totalPlayers}`;

    const meObj = room.players.find((p) => p.id === room.myPlayerId);
    document.getElementById("imposter-voter-hero-box").classList.remove("hidden");
    document.getElementById("imposter-current-voter-photo").src =
      (meObj && meObj.photo) || getAvatarUrl(room.myName || "Moi");
    document.getElementById("imposter-current-voter-name").textContent = room.myName || "Vous";

    const waitingBox = document.getElementById("imposter-online-vote-waiting");
    const voteGrid = document.getElementById("imposter-vote-grid");
    const forceBtn = document.getElementById("btn-imposter-force-finalize");

    if (room.myImposterVote) {
      voteGrid.classList.add("hidden");
      waitingBox.classList.remove("hidden");
      document.getElementById("imposter-online-votes-status").textContent =
        `${votesCount} / ${totalPlayers} joueurs ont voté.`;
      if (forceBtn) {
        forceBtn.classList.toggle("hidden", !room.isHost);
      }
    } else {
      waitingBox.classList.add("hidden");
      voteGrid.classList.remove("hidden");
      document.getElementById("imposter-voter-sub").textContent =
        "Votez sur votre téléphone contre la personne que vous soupçonnez :";
      const candidates = room.players.filter((p) => p.id !== room.myPlayerId);
      renderImposterVoteGrid(candidates, (accusedPlayer) => {
        sendOnlineRoomAction("imposter_cast_vote", { accusedPlayerId: accusedPlayer.id });
      });
    }
  } else if (room.status === "imposter_result" && room.imposterResult) {
    renderImposterResultView({
      caught: room.imposterResult.caught,
      accusedName: room.imposterResult.accusedName,
      accusedVotes: room.imposterResult.accusedVotes,
      imposters: room.imposterResult.imposters,
      word: room.secretWord,
      voteDetails: room.imposterResult.voteDetails,
      scoreboard: room.imposterResult.scoreboard
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const btnReveal = document.getElementById("btn-imposter-reveal-card");
  if (btnReveal) {
    btnReveal.addEventListener("click", revealOfflineImposterCardForCurrentPlayer);
  }

  const btnNextPlayer = document.getElementById("btn-imposter-next-player");
  if (btnNextPlayer) {
    btnNextPlayer.addEventListener("click", () => {
      if (appState.imposterPassIdx + 1 < appState.offlinePlayers.length) {
        appState.imposterPassIdx += 1;
        renderOfflineImposterPassStep();
      } else {
        startOfflineImposterDiscussion();
      }
    });
  }

  const btnGoVote = document.getElementById("btn-imposter-go-vote");
  if (btnGoVote) {
    btnGoVote.addEventListener("click", () => {
      if (appState.mode === "OFFLINE") {
        openOfflineImposterVote();
      } else {
        sendOnlineRoomAction("imposter_open_vote");
      }
    });
  }

  const btnToggleHideOnline = document.getElementById("btn-imposter-toggle-hide");
  if (btnToggleHideOnline) {
    btnToggleHideOnline.addEventListener("click", () => {
      const content = document.getElementById("imposter-online-role-content");
      const hidden = content.classList.toggle("hidden");
      btnToggleHideOnline.textContent = hidden ? "👁️ Afficher mon rôle" : "🙈 Masquer mon écran";
    });
  }

  const btnForceFinalize = document.getElementById("btn-imposter-force-finalize");
  if (btnForceFinalize) {
    btnForceFinalize.addEventListener("click", () => {
      sendOnlineRoomAction("imposter_finalize_votes");
    });
  }

  const btnNewRound = document.getElementById("btn-imposter-new-round");
  if (btnNewRound) {
    btnNewRound.addEventListener("click", async () => {
      if (appState.mode === "OFFLINE") {
        await startOfflineImposterRound();
      } else {
        await sendOnlineRoomAction("imposter_start_round", {
          categories: appState.selectedCategories,
          imposterCount: appState.imposterCount,
          imposterTimerSec: appState.imposterTimerSec
        });
      }
    });
  }

  const btnBackLobby = document.getElementById("btn-imposter-back-lobby");
  if (btnBackLobby) {
    btnBackLobby.addEventListener("click", () => {
      stopOfflineTimer();
      if (appState.mode === "OFFLINE") {
        showScreen("screen-lobby");
      } else if (socket) {
        socket.emit("back_to_lobby");
      }
    });
  }
});

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
