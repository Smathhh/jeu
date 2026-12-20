// ==================== KALIMAPLAY CLOUD SYNC & GOOGLE SIGN-IN ====================
(function () {
  "use strict";

  const PROGRESS_KEY = "kalimaplay_cloud_progress_v1";
  const TOKEN_KEY = "kalimaplay_cloud_token";
  const ACCOUNT_KEY = "kalimaplay_cloud_account";
  const DEFAULT_UNLOCKED = ["kimo", "nora"];
  const DEFAULT_BOARDS = ["classic"];
  const DEFAULT_UPGRADES = { jetpack: 1, sneakers: 1, magnet: 1, mult: 1 };
  const LEGACY_CHAR_MAP = { jake: "kimo", tricky: "nora", fresh: "sami", ninja: "rayan", cyber: "maya", king: "tarik" };
  const VERCEL_FALLBACK_URL = "https://kalimaplay.vercel.app";

  let serverConfig = { googleClientId: "", persistentDb: false, dbMode: "file" };
  let syncTimer = null;
  let lastSyncState = "idle"; // 'idle' | 'syncing' | 'ok' | 'error'
  let googleLoaded = false;

  function apiBase() {
    if (typeof window.getApiBaseUrl === "function") {
      return window.getApiBaseUrl();
    }
    const proto = window.location.protocol;
    if (proto === "file:" || proto === "capacitor:" || (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) {
      return VERCEL_FALLBACK_URL;
    }
    return window.location.origin;
  }

  function sanitize(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const unlocked = new Set(DEFAULT_UNLOCKED);
    if (Array.isArray(src.unlockedChars)) {
      src.unlockedChars.forEach((c) => {
        if (typeof c === "string" && c.length >= 2) {
          const low = c.toLowerCase();
          unlocked.add(LEGACY_CHAR_MAP[low] || low);
        }
      });
    }
    const num = (v, fb = 0) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fb;
    };
    const rawSel = typeof src.selectedChar === "string" ? src.selectedChar.toLowerCase() : "kimo";
    const mappedSel = LEGACY_CHAR_MAP[rawSel] || rawSel;
    const unlockedBoards = new Set(DEFAULT_BOARDS);
    if (Array.isArray(src.unlockedBoards)) {
      src.unlockedBoards.forEach((b) => {
        if (typeof b === "string" && b.length >= 2) unlockedBoards.add(b.toLowerCase());
      });
    }
    const rawBoard = typeof src.selectedBoard === "string" ? src.selectedBoard.toLowerCase() : "classic";
    const rawUpg = src.upgrades && typeof src.upgrades === "object" ? src.upgrades : {};
    const clampLvl = (v) => Math.max(1, Math.min(5, num(v, 1)));
    const upgrades = {
      jetpack: clampLvl(rawUpg.jetpack),
      sneakers: clampLvl(rawUpg.sneakers),
      magnet: clampLvl(rawUpg.magnet),
      mult: clampLvl(rawUpg.mult)
    };
    return {
      coins: num(src.coins, 0),
      unlockedChars: Array.from(unlocked),
      selectedChar: unlocked.has(mappedSel) ? mappedSel : "kimo",
      unlockedBoards: Array.from(unlockedBoards),
      selectedBoard: unlockedBoards.has(rawBoard) ? rawBoard : "classic",
      hoverboards: num(src.hoverboards, 2),
      headstarts: Math.min(99, num(src.headstarts, 1)),
      upgrades,
      runnerBest: num(src.runnerBest, 0),
      runnerBestDist: num(src.runnerBestDist, 0),
      runnerAiWins: num(src.runnerAiWins, 0),
      sudokuWins: num(src.sudokuWins, 0),
      sudokuPlayed: num(src.sudokuPlayed, 0),
      sudokuBestScore: num(src.sudokuBestScore, 0),
      missionState: src.missionState && typeof src.missionState === "object" ? src.missionState : null,
      playerName: typeof src.playerName === "string" ? src.playerName.trim().slice(0, 25) : "",
      playerPhoto: typeof src.playerPhoto === "string" ? src.playerPhoto.slice(0, 500) : "",
      updatedAt: num(src.updatedAt, 0)
    };
  }

  function migrateLegacy(base) {
    const p = sanitize(base);
    const oldBest = parseInt(localStorage.getItem("kalimaplay_runner_best") || "0", 10) || 0;
    const oldWins = parseInt(localStorage.getItem("kalimaplay_runner_ai_wins") || "0", 10) || 0;
    if (oldBest > p.runnerBest) p.runnerBest = oldBest;
    if (oldWins > p.runnerAiWins) p.runnerAiWins = oldWins;
    try {
      const sud = JSON.parse(localStorage.getItem("kalimaplay_math_sudoku_stats") || "{}");
      if ((sud.wins || 0) > p.sudokuWins) p.sudokuWins = sud.wins;
      if ((sud.played || 0) > p.sudokuPlayed) p.sudokuPlayed = sud.played;
    } catch (_) {}
    const pname = localStorage.getItem("kalimaplay_player_name");
    const pphoto = localStorage.getItem("kalimaplay_player_photo");
    if (!p.playerName && pname) p.playerName = pname;
    if (!p.playerPhoto && pphoto) p.playerPhoto = pphoto;
    return p;
  }

  function getProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) return sanitize(JSON.parse(raw));
    } catch (_) {}
    const migrated = migrateLegacy({});
    saveLocal(migrated);
    return migrated;
  }

  function saveLocal(p) {
    const clean = sanitize(p);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(clean));
    localStorage.setItem("kalimaplay_runner_best", String(clean.runnerBest));
    localStorage.setItem("kalimaplay_runner_ai_wins", String(clean.runnerAiWins));
    localStorage.setItem("kalimaplay_math_sudoku_stats", JSON.stringify({ wins: clean.sudokuWins, played: clean.sudokuPlayed }));
    return clean;
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function getAccount() {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null");
    } catch (_) {
      return null;
    }
  }

  function setSession(token, account) {
    if (token && account) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ACCOUNT_KEY);
    }
  }

  function applyProgressToApp(p) {
    if (p.playerName) {
      localStorage.setItem("kalimaplay_player_name", p.playerName);
      const disp = document.getElementById("hub-player-name-display");
      if (disp) disp.textContent = p.playerName;
    }
    if (p.playerPhoto) {
      localStorage.setItem("kalimaplay_player_photo", p.playerPhoto);
      const img = document.getElementById("hub-my-avatar-img");
      if (img) img.src = p.playerPhoto;
    }
    if (window.MedinaRush && typeof window.MedinaRush.refreshMeta === "function") {
      window.MedinaRush.refreshMeta();
    }
    updateHeaderBadge();
    renderModalState();
  }

  function updateHeaderBadge() {
    const btn = document.getElementById("btn-open-cloud-sync");
    const dot = document.getElementById("cloud-status-dot");
    if (!btn || !dot) return;
    const acc = getAccount();
    if (acc && getToken()) {
      dot.className = lastSyncState === "error" ? "cloud-dot err" : "cloud-dot ok";
      btn.title = `Cloud actif : ${acc.displayName || acc.email}`;
    } else {
      dot.className = "cloud-dot off";
      btn.title = "Sauvegarder ma progression (Cloud / Google)";
    }
  }

  function schedulePush() {
    if (!getToken()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      pushProgressNow();
    }, 900);
  }

  async function pushProgressNow() {
    const token = getToken();
    if (!token) return false;
    lastSyncState = "syncing";
    updateHeaderBadge();
    try {
      const resp = await fetch(`${apiBase()}/api/cloud/progress`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ progress: getProgress() })
      });
      if (resp.status === 401) {
        setSession("", null);
        lastSyncState = "idle";
        updateHeaderBadge();
        renderModalState();
        return false;
      }
      const data = await resp.json();
      if (data && data.ok && data.progress) {
        saveLocal(data.progress);
        lastSyncState = "ok";
        updateHeaderBadge();
        renderModalState();
        return true;
      }
    } catch (_) {
      lastSyncState = "error";
      updateHeaderBadge();
    }
    return false;
  }

  async function pullProgressNow() {
    const token = getToken();
    if (!token) return false;
    try {
      const resp = await fetch(`${apiBase()}/api/cloud/progress`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (resp.status === 401) {
        setSession("", null);
        updateHeaderBadge();
        return false;
      }
      const data = await resp.json();
      if (data && data.ok && data.progress) {
        const local = getProgress();
        const unlocked = Array.from(new Set([...local.unlockedChars, ...(data.progress.unlockedChars || [])]));
        const unlockedBoards = Array.from(new Set([...(local.unlockedBoards || DEFAULT_BOARDS), ...(data.progress.unlockedBoards || [])]));
        const ru = data.progress.upgrades || {};
        const lu = local.upgrades || DEFAULT_UPGRADES;
        const upgrades = {
          jetpack: Math.max(lu.jetpack || 1, ru.jetpack || 1),
          sneakers: Math.max(lu.sneakers || 1, ru.sneakers || 1),
          magnet: Math.max(lu.magnet || 1, ru.magnet || 1),
          mult: Math.max(lu.mult || 1, ru.mult || 1)
        };
        const localNewer = (local.updatedAt || 0) > (data.progress.updatedAt || 0);
        const merged = {
          ...(localNewer ? local : data.progress),
          unlockedChars: unlocked,
          unlockedBoards,
          upgrades,
          headstarts: Math.max(local.headstarts || 0, data.progress.headstarts || 0),
          runnerBest: Math.max(local.runnerBest, data.progress.runnerBest || 0),
          runnerBestDist: Math.max(local.runnerBestDist, data.progress.runnerBestDist || 0),
          runnerAiWins: Math.max(local.runnerAiWins, data.progress.runnerAiWins || 0),
          sudokuWins: Math.max(local.sudokuWins, data.progress.sudokuWins || 0),
          sudokuPlayed: Math.max(local.sudokuPlayed, data.progress.sudokuPlayed || 0),
          sudokuBestScore: Math.max(local.sudokuBestScore, data.progress.sudokuBestScore || 0)
        };
        saveLocal(merged);
        if (data.account) setSession(token, data.account);
        lastSyncState = "ok";
        applyProgressToApp(merged);
        return true;
      }
    } catch (_) {
      lastSyncState = "error";
      updateHeaderBadge();
    }
    return false;
  }

  function updateProgress(mutator) {
    const current = getProgress();
    const copy = sanitize(current);
    mutator(copy);
    copy.updatedAt = Date.now();
    const saved = saveLocal(copy);
    updateHeaderBadge();
    schedulePush();
    return saved;
  }

  function recordRunnerRun({ score = 0, distance = 0, coinsEarned = 0, wonAi = false }) {
    return updateProgress((p) => {
      p.coins += Math.max(0, Math.floor(coinsEarned));
      if (score > p.runnerBest) p.runnerBest = Math.floor(score);
      if (distance > p.runnerBestDist) p.runnerBestDist = Math.floor(distance);
      if (wonAi) p.runnerAiWins += 1;
    });
  }

  function recordSudokuResult({ won = false, score = 0 }) {
    return updateProgress((p) => {
      p.sudokuPlayed += 1;
      if (won) p.sudokuWins += 1;
      if (score > p.sudokuBestScore) p.sudokuBestScore = Math.floor(score);
    });
  }

  // ==================== CODE DE SAUVEGARDE PORTABLE (HORS-LIGNE) ====================
  function checksum(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
    return (h >>> 0).toString(36).slice(0, 6);
  }

  function exportSaveCode() {
    const json = JSON.stringify(getProgress());
    const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `KLP-${checksum(b64)}-${b64}`;
  }

  function importSaveCode(code) {
    const clean = String(code || "").trim();
    const m = clean.match(/^KLP-([a-z0-9]+)-([A-Za-z0-9_-]+)$/);
    if (!m) throw new Error("Code de sauvegarde invalide.");
    const [, sig, b64] = m;
    if (checksum(b64) !== sig) throw new Error("Code corrompu ou modifié.");
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4);
    const parsed = JSON.parse(decodeURIComponent(escape(atob(padded))));
    const local = getProgress();
    const merged = sanitize({
      ...local,
      ...parsed,
      coins: Math.max(local.coins, Number(parsed.coins) || 0),
      hoverboards: Math.max(local.hoverboards, Number(parsed.hoverboards) || 0),
      unlockedChars: Array.from(new Set([...local.unlockedChars, ...(parsed.unlockedChars || [])])),
      unlockedBoards: Array.from(new Set([...(local.unlockedBoards || DEFAULT_BOARDS), ...(parsed.unlockedBoards || [])])),
      headstarts: Math.max(local.headstarts || 0, Number(parsed.headstarts) || 0),
      upgrades: {
        jetpack: Math.max((local.upgrades && local.upgrades.jetpack) || 1, Number(parsed.upgrades && parsed.upgrades.jetpack) || 1),
        sneakers: Math.max((local.upgrades && local.upgrades.sneakers) || 1, Number(parsed.upgrades && parsed.upgrades.sneakers) || 1),
        magnet: Math.max((local.upgrades && local.upgrades.magnet) || 1, Number(parsed.upgrades && parsed.upgrades.magnet) || 1),
        mult: Math.max((local.upgrades && local.upgrades.mult) || 1, Number(parsed.upgrades && parsed.upgrades.mult) || 1)
      },
      runnerBest: Math.max(local.runnerBest, Number(parsed.runnerBest) || 0),
      runnerBestDist: Math.max(local.runnerBestDist, Number(parsed.runnerBestDist) || 0),
      runnerAiWins: Math.max(local.runnerAiWins, Number(parsed.runnerAiWins) || 0),
      sudokuWins: Math.max(local.sudokuWins, Number(parsed.sudokuWins) || 0),
      sudokuPlayed: Math.max(local.sudokuPlayed, Number(parsed.sudokuPlayed) || 0),
      sudokuBestScore: Math.max(local.sudokuBestScore, Number(parsed.sudokuBestScore) || 0),
      updatedAt: Date.now()
    });
    saveLocal(merged);
    applyProgressToApp(merged);
    schedulePush();
    return merged;
  }

  // ==================== GOOGLE SIGN-IN ====================
  function initGoogleButton() {
    const slot = document.getElementById("cloud-google-btn-slot");
    const note = document.getElementById("cloud-google-note");
    if (!slot) return;
    if (!serverConfig.googleClientId) {
      slot.innerHTML = "";
      if (note) {
        note.classList.remove("hidden");
        note.textContent = "Google Sign-In prêt ! Ajoutez GOOGLE_CLIENT_ID sur Render pour activer le bouton officiel (en attendant, le compte E-mail/PIN et les codes KLP fonctionnent immédiatement).";
      }
      return;
    }
    if (note) note.classList.add("hidden");
    const render = () => {
      if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
      window.google.accounts.id.initialize({
        client_id: serverConfig.googleClientId,
        callback: async (response) => {
          setFeedback("Connexion Google en cours...", false);
          try {
            const resp = await fetch(`${apiBase()}/api/cloud/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ idToken: response.credential, progress: getProgress() })
            });
            const data = await resp.json();
            if (!data.ok) {
              setFeedback(data.error || "Erreur Google Sign-In.", true);
              return;
            }
            setSession(data.token, data.account);
            saveLocal(data.progress);
            lastSyncState = "ok";
            applyProgressToApp(data.progress);
            setFeedback("✅ Compte Google connecté & progression sauvegardée !", false);
          } catch (_) {
            setFeedback("Impossible de contacter le serveur.", true);
          }
        }
      });
      slot.innerHTML = "";
      window.google.accounts.id.renderButton(slot, {
        theme: "outline",
        size: "large",
        shape: "pill",
        width: 280
      });
    };
    if (googleLoaded) {
      render();
      return;
    }
    googleLoaded = true;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.defer = true;
    s.onload = render;
    document.head.appendChild(s);
  }

  // ==================== MODAL UI ====================
  function setFeedback(msg, isErr) {
    const el = document.getElementById("cloud-feedback");
    if (!el) return;
    el.textContent = msg;
    el.className = "cloud-feedback " + (msg ? (isErr ? "is-err" : "is-ok") : "hidden");
  }

  function renderModalState() {
    const p = getProgress();
    const acc = getAccount();
    const loggedIn = Boolean(acc && getToken());

    const statusBanner = document.getElementById("cloud-status-banner");
    const authForms = document.getElementById("cloud-auth-forms");
    const connectedBox = document.getElementById("cloud-connected-box");
    const summaryEl = document.getElementById("cloud-progress-summary");
    const dbBadge = document.getElementById("cloud-db-mode-badge");

    if (dbBadge) {
      dbBadge.textContent = serverConfig.persistentDb
        ? "🗄️ Base permanente PostgreSQL"
        : "💾 Sauvegarde serveur active (ajoutez DATABASE_URL pour Postgres)";
    }

    if (statusBanner) {
      statusBanner.textContent = loggedIn
        ? `✅ Connecté : ${acc.displayName || acc.email} (${acc.provider === "google" ? "Google" : "Compte Cloud"})`
        : "⚠️ Mode local : liez un compte pour ne jamais perdre vos pièces, personnages et records !";
      statusBanner.classList.toggle("connected", loggedIn);
    }

    if (authForms) authForms.classList.toggle("hidden", loggedIn);
    if (connectedBox) connectedBox.classList.toggle("hidden", !loggedIn);

    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="cloud-stat-pill"><span>🪙</span><strong>${p.coins}</strong><small>Pièces</small></div>
        <div class="cloud-stat-pill"><span>🏃</span><strong>${p.unlockedChars.length}/6</strong><small>Persos</small></div>
        <div class="cloud-stat-pill"><span>🛹</span><strong>${p.hoverboards}</strong><small>Boards</small></div>
        <div class="cloud-stat-pill"><span>🏆</span><strong>${p.runnerBest}</strong><small>Record</small></div>
        <div class="cloud-stat-pill"><span>🧠</span><strong>${p.sudokuWins}</strong><small>Sudoku</small></div>
      `;
    }
  }

  function openModal() {
    const modal = document.getElementById("sheet-cloud-account");
    if (!modal) return;
    setFeedback("", false);
    renderModalState();
    initGoogleButton();
    modal.classList.remove("hidden");
  }

  function closeModal() {
    const modal = document.getElementById("sheet-cloud-account");
    if (modal) modal.classList.add("hidden");
  }

  async function submitAuth(mode) {
    const idEl = document.getElementById("cloud-input-id");
    const pinEl = document.getElementById("cloud-input-pin");
    const identifier = idEl ? idEl.value.trim() : "";
    const pin = pinEl ? pinEl.value.trim() : "";
    const displayName = localStorage.getItem("kalimaplay_player_name") || "";

    setFeedback("Connexion au serveur Cloud...", false);
    try {
      const resp = await fetch(`${apiBase()}/api/cloud/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, identifier, pin, displayName, progress: getProgress() })
      });
      const data = await resp.json();
      if (!data.ok) {
        setFeedback(data.error || "Erreur d'authentification.", true);
        return;
      }
      setSession(data.token, data.account);
      saveLocal(data.progress);
      lastSyncState = "ok";
      applyProgressToApp(data.progress);
      setFeedback(mode === "register" ? "✅ Compte créé & progression sauvegardée !" : "✅ Connecté & progression restaurée !", false);
    } catch (_) {
      setFeedback("Serveur Cloud injoignable. Utilisez le code KLP en hors-ligne.", true);
    }
  }

  async function fetchConfigAndSync() {
    try {
      const resp = await fetch(`${apiBase()}/api/cloud/config`);
      const cfg = await resp.json();
      if (cfg && cfg.ok) {
        serverConfig = cfg;
      }
    } catch (_) {}
    updateHeaderBadge();
    if (getToken()) {
      await pullProgressNow();
    }
  }

  function bindModalEvents() {
    const btnClose = document.getElementById("btn-close-cloud-sheet");
    if (btnClose) btnClose.addEventListener("click", closeModal);
    const modal = document.getElementById("sheet-cloud-account");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal();
      });
    }

    const btnLogin = document.getElementById("btn-cloud-login");
    if (btnLogin) btnLogin.addEventListener("click", () => submitAuth("login"));
    const btnReg = document.getElementById("btn-cloud-register");
    if (btnReg) btnReg.addEventListener("click", () => submitAuth("register"));

    const btnSyncNow = document.getElementById("btn-cloud-sync-now");
    if (btnSyncNow) {
      btnSyncNow.addEventListener("click", async () => {
        setFeedback("Synchronisation en cours...", false);
        const ok = await pushProgressNow();
        setFeedback(ok ? "✅ Progression synchronisée !" : "Erreur réseau pendant la sync.", !ok);
      });
    }

    const btnLogout = document.getElementById("btn-cloud-logout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        setSession("", null);
        lastSyncState = "idle";
        updateHeaderBadge();
        renderModalState();
        setFeedback("Déconnecté (vos données locales restent sur cet appareil).", false);
      });
    }

    const btnExport = document.getElementById("btn-cloud-export-code");
    if (btnExport) {
      btnExport.addEventListener("click", async () => {
        const code = exportSaveCode();
        const box = document.getElementById("cloud-save-code-input");
        if (box) box.value = code;
        try {
          await navigator.clipboard.writeText(code);
          setFeedback("📋 Code KLP copié ! Gardez-le en sécurité.", false);
        } catch (_) {
          setFeedback("Code généré ci-dessous — copiez-le manuellement.", false);
        }
      });
    }

    const btnImport = document.getElementById("btn-cloud-import-code");
    if (btnImport) {
      btnImport.addEventListener("click", () => {
        const box = document.getElementById("cloud-save-code-input");
        try {
          importSaveCode(box ? box.value : "");
          setFeedback("✅ Sauvegarde restaurée & fusionnée avec succès !", false);
        } catch (err) {
          setFeedback(err.message || "Code invalide.", true);
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindModalEvents();
    updateHeaderBadge();
    fetchConfigAndSync();
  });

  window.KalimaCloud = {
    getProgress,
    updateProgress,
    recordRunnerRun,
    recordSudokuResult,
    exportSaveCode,
    importSaveCode,
    openModal,
    closeModal,
    pushProgressNow,
    pullProgressNow
  };
})();
