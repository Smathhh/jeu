// ==================== FROST DASH — TRILINGUAL RTL/LTR UI & HUD ====================
(function () {
  "use strict";

  const CFG = window.FrostDashConfig;

  function createUI(rootEl, handlers) {
    let portraits = {};
    let toastTimer = null;
    let currentLang = "fr";

    function t(key) {
      return (CFG.I18N[currentLang] && CFG.I18N[currentLang][key]) || CFG.I18N.fr[key] || key;
    }

    function applyDir(lang) {
      currentLang = lang;
      const dict = CFG.I18N[lang] || CFG.I18N.fr;
      document.documentElement.lang = lang;
      document.documentElement.dir = dict.dir;
    }

    function buildDOM() {
      rootEl.innerHTML = `
        <!-- MENU SCREEN -->
        <section id="fd-screen-menu" class="fd-screen">
          <div>
            <div class="fd-menu-top fd-interactive">
              <div class="fd-lang-switch" id="fd-lang-switch">
                <button type="button" class="fd-lang-btn" data-lang="fr">FR</button>
                <button type="button" class="fd-lang-btn" data-lang="en">EN</button>
                <button type="button" class="fd-lang-btn" data-lang="ar">عر</button>
              </div>
              <div class="fd-wallet">
                <span class="fd-wallet-item"><span class="fd-coin-dot"></span><span id="fd-menu-coins">0</span></span>
                <span class="fd-wallet-item">🏆<span id="fd-menu-trophies">0</span></span>
              </div>
            </div>
            <div class="fd-menu-title-wrap">
              <h1 class="fd-logo">FROST <span>DASH</span></h1>
              <div class="fd-tagline" id="fd-menu-tagline"></div>
            </div>
          </div>

          <div class="fd-menu-bottom">
            <div class="fd-tap-hint" id="fd-tap-hint"></div>
            <div class="fd-diff-row fd-interactive" id="fd-menu-diffs"></div>
            <div class="fd-menu-actions fd-interactive">
              <button type="button" class="fd-btn fd-btn-secondary" id="fd-btn-runners">👥</button>
              <button type="button" class="fd-btn fd-btn-play" id="fd-btn-play">JOUER</button>
              <button type="button" class="fd-btn fd-btn-icon" id="fd-btn-mute" aria-label="Sound">🔊</button>
            </div>
          </div>
        </section>

        <!-- CHARACTER SELECT SCREEN -->
        <section id="fd-screen-select" class="fd-screen hidden">
          <div class="fd-select-header fd-interactive">
            <button type="button" class="fd-btn fd-btn-secondary" id="fd-btn-select-back">←</button>
            <h2 class="fd-select-title" id="fd-select-title"></h2>
            <span style="width:48px;"></span>
          </div>
          <div class="fd-select-bottom fd-interactive">
            <div class="fd-char-info">
              <div class="fd-char-name" id="fd-sel-name">MIRO</div>
              <div class="fd-char-desc" id="fd-sel-desc"></div>
            </div>
            <div class="fd-char-grid" id="fd-char-grid"></div>
            <button type="button" class="fd-btn fd-btn-play" id="fd-btn-equip" style="width:100%;"></button>
          </div>
        </section>

        <!-- IN-GAME HUD -->
        <section id="fd-screen-hud" class="fd-screen hidden">
          <div class="fd-hud-top-stack">
            <div class="fd-hud-bar">
              <div class="fd-score-box">
                <span class="fd-score-num" id="fd-hud-score">0</span>
                <span class="fd-mult-badge" id="fd-hud-mult">×1</span>
              </div>
              <button type="button" class="fd-pause-btn fd-interactive" id="fd-btn-pause" aria-label="Pause">❚❚</button>
              <div class="fd-coins-box">
                <span class="fd-coin-dot"></span>
                <span id="fd-hud-coins">0</span>
              </div>
            </div>

            <div class="fd-ia-wrap">
              <div class="fd-ia-row">
                <span class="fd-ia-label" id="fd-ia-label">RIVO IA 0m / 1800m</span>
                <span class="fd-ia-gap" id="fd-ia-gap">0m</span>
              </div>
              <div class="fd-ia-track">
                <div class="fd-ia-fill-player" id="fd-ia-fill"></div>
                <div class="fd-ia-marker" id="fd-ia-dot-rivo" style="inset-inline-start:0%;"></div>
                <div class="fd-ia-marker player" id="fd-ia-dot-player" style="inset-inline-start:0%;"></div>
              </div>
            </div>

            <!-- Toast strictly BELOW the IA bar — never overlaps score -->
            <div class="fd-toast" id="fd-toast"></div>
          </div>

          <div class="fd-powers-row fd-interactive" id="fd-powers-row"></div>
        </section>

        <!-- PAUSE MODAL -->
        <div id="fd-modal-pause" class="fd-modal-backdrop hidden">
          <div class="fd-modal">
            <h2 id="fd-pause-title">PAUSE</h2>
            <button type="button" class="fd-btn fd-btn-play" id="fd-btn-resume" style="width:100%;"></button>
            <div class="fd-modal-actions">
              <button type="button" class="fd-btn fd-btn-secondary" id="fd-btn-pause-restart"></button>
              <button type="button" class="fd-btn fd-btn-secondary" id="fd-btn-pause-menu"></button>
            </div>
          </div>
        </div>

        <!-- RESULT MODAL -->
        <div id="fd-modal-result" class="fd-modal-backdrop hidden">
          <div class="fd-modal">
            <div class="fd-result-badge win" id="fd-res-badge">VICTOIRE !</div>
            <div class="fd-stats-grid">
              <div class="fd-stat-cell"><div class="fd-stat-label" id="fd-res-lbl-score"></div><div class="fd-stat-val" id="fd-res-score">0</div></div>
              <div class="fd-stat-cell"><div class="fd-stat-label" id="fd-res-lbl-best"></div><div class="fd-stat-val" id="fd-res-best">0</div></div>
              <div class="fd-stat-cell"><div class="fd-stat-label" id="fd-res-lbl-dist"></div><div class="fd-stat-val" id="fd-res-dist">0m</div></div>
              <div class="fd-stat-cell"><div class="fd-stat-label" id="fd-res-lbl-coins"></div><div class="fd-stat-val" id="fd-res-coins">0</div></div>
            </div>
            <div class="fd-stat-cell" style="background:#fff6cc; border-color:#ffd23f;">
              <div class="fd-stat-label" id="fd-res-lbl-trophies"></div>
              <div class="fd-stat-val" id="fd-res-trophies">+0 🏆</div>
            </div>
            <div class="fd-diff-row" id="fd-res-diffs"></div>
            <div class="fd-modal-actions">
              <button type="button" class="fd-btn fd-btn-play" id="fd-btn-res-replay" style="font-size:16px;"></button>
              <button type="button" class="fd-btn fd-btn-secondary" id="fd-btn-res-menu"></button>
            </div>
          </div>
        </div>
      `;

      // Power-up circular buttons (>= 56px with SVG cooldown ring)
      const pwrRow = document.getElementById("fd-powers-row");
      const r = 25;
      const circ = 2 * Math.PI * r;
      pwrRow.innerHTML = CFG.POWERUP_ORDER.map((key) => {
        const def = CFG.POWERUPS[key];
        return `
          <button type="button" class="fd-pwr-btn" data-pwr="${key}" aria-label="${key}">
            <svg class="fd-pwr-ring" viewBox="0 0 58 58">
              <circle cx="29" cy="29" r="${r}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="5"></circle>
              <circle class="fd-pwr-arc" cx="29" cy="29" r="${r}" fill="none" stroke="${def.color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ}"></circle>
            </svg>
            <span class="fd-pwr-ico">${def.emoji}</span>
            <span class="fd-pwr-badge" id="fd-pwr-badge-${key}">0</span>
          </button>
        `;
      }).join("");

      bindEvents();
    }

    function bindEvents() {
      rootEl.querySelectorAll(".fd-lang-btn").forEach((btn) => {
        btn.addEventListener("click", () => handlers.onLang(btn.dataset.lang));
      });
      document.getElementById("fd-btn-play").addEventListener("click", () => handlers.onPlay());
      document.getElementById("fd-btn-runners").addEventListener("click", () => handlers.onOpenSelect());
      document.getElementById("fd-btn-mute").addEventListener("click", () => handlers.onToggleMute());
      document.getElementById("fd-btn-select-back").addEventListener("click", () => handlers.onBackMenu());
      document.getElementById("fd-btn-equip").addEventListener("click", () => handlers.onConfirmChar());
      document.getElementById("fd-btn-pause").addEventListener("click", () => handlers.onPause());
      document.getElementById("fd-btn-resume").addEventListener("click", () => handlers.onResume());
      document.getElementById("fd-btn-pause-restart").addEventListener("click", () => handlers.onPlay());
      document.getElementById("fd-btn-pause-menu").addEventListener("click", () => handlers.onBackMenu());
      document.getElementById("fd-btn-res-replay").addEventListener("click", () => handlers.onPlay());
      document.getElementById("fd-btn-res-menu").addEventListener("click", () => handlers.onBackMenu());
      rootEl.querySelectorAll(".fd-pwr-btn").forEach((btn) => {
        btn.addEventListener("click", () => handlers.onUsePower(btn.dataset.pwr));
      });
    }

    function renderDiffButtons(containerId, activeDiff) {
      const box = document.getElementById(containerId);
      const labels = t("diff");
      box.innerHTML = CFG.DIFFICULTY_ORDER.map((d) =>
        `<button type="button" class="fd-diff-btn ${d === activeDiff ? "active" : ""}" data-diff="${d}">${labels[d]}</button>`
      ).join("");
      box.querySelectorAll(".fd-diff-btn").forEach((btn) => {
        btn.addEventListener("click", () => handlers.onDifficulty(btn.dataset.diff));
      });
    }

    function renderCharGrid(selectedId) {
      const grid = document.getElementById("fd-char-grid");
      grid.innerHTML = CFG.CHARACTERS.map((ch) => {
        const src = portraits[ch.id];
        const avatar = src
          ? `<img src="${src}" alt="${ch.name}" />`
          : `<div class="fd-char-avatar-ph" style="background:${ch.color};">${ch.name[0]}</div>`;
        return `
          <button type="button" class="fd-char-card ${ch.id === selectedId ? "active" : ""}" data-char="${ch.id}">
            ${avatar}
            <span>${ch.name}</span>
          </button>
        `;
      }).join("");
      grid.querySelectorAll(".fd-char-card").forEach((btn) => {
        btn.addEventListener("click", () => handlers.onPreviewChar(btn.dataset.char));
      });
    }

    function syncStatic(save, previewCharId) {
      applyDir(save.lang);
      rootEl.querySelectorAll(".fd-lang-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === save.lang));

      document.getElementById("fd-menu-tagline").textContent = t("tagline");
      document.getElementById("fd-menu-coins").textContent = String(save.coins);
      document.getElementById("fd-menu-trophies").textContent = String(save.trophies);
      document.getElementById("fd-btn-runners").textContent = "👥 " + t("runners");
      document.getElementById("fd-btn-play").textContent = t("play");
      document.getElementById("fd-btn-mute").textContent = save.muted ? "🔇" : "🔊";
      document.getElementById("fd-tap-hint").textContent = t("tapSpin");
      renderDiffButtons("fd-menu-diffs", save.difficulty);

      document.getElementById("fd-btn-select-back").textContent = "← " + t("back");
      document.getElementById("fd-select-title").textContent = t("selectTitle");
      const activeChar = previewCharId || save.selectedChar;
      const chObj = CFG.CHARACTERS.find((c) => c.id === activeChar) || CFG.CHARACTERS[0];
      document.getElementById("fd-sel-name").textContent = chObj.name;
      document.getElementById("fd-sel-desc").textContent = t("charDesc")[chObj.id];
      document.getElementById("fd-btn-equip").textContent = activeChar === save.selectedChar ? t("equipped") : t("equip");
      renderCharGrid(activeChar);

      document.getElementById("fd-pause-title").textContent = t("paused");
      document.getElementById("fd-btn-resume").textContent = t("resume");
      document.getElementById("fd-btn-pause-restart").textContent = t("restart");
      document.getElementById("fd-btn-pause-menu").textContent = t("menu");

      document.getElementById("fd-res-lbl-score").textContent = t("score");
      document.getElementById("fd-res-lbl-best").textContent = t("best");
      document.getElementById("fd-res-lbl-dist").textContent = t("distance");
      document.getElementById("fd-res-lbl-coins").textContent = t("coins");
      document.getElementById("fd-res-lbl-trophies").textContent = t("trophies");
      document.getElementById("fd-btn-res-replay").textContent = t("restart");
      document.getElementById("fd-btn-res-menu").textContent = t("menu");
      renderDiffButtons("fd-res-diffs", save.difficulty);
    }

    function setScreen(phase) {
      document.getElementById("fd-screen-menu").classList.toggle("hidden", phase !== "menu");
      document.getElementById("fd-screen-select").classList.toggle("hidden", phase !== "select");
      document.getElementById("fd-screen-hud").classList.toggle("hidden", !(phase === "playing" || phase === "paused" || phase === "result"));
      document.getElementById("fd-modal-pause").classList.toggle("hidden", phase !== "paused");
      document.getElementById("fd-modal-result").classList.toggle("hidden", phase !== "result");
    }

    function updateHUD(data) {
      document.getElementById("fd-hud-score").textContent = Math.floor(data.score).toLocaleString();
      document.getElementById("fd-hud-mult").textContent = "×" + data.multiplier;
      document.getElementById("fd-hud-coins").textContent = String(data.runCoins);

      // Rivo IA progress bar ("IA 120m / 1800m")
      const rDist = Math.min(CFG.RACE_GOAL, Math.round(data.rivoDistance));
      const pDist = Math.min(CFG.RACE_GOAL, Math.round(data.distance));
      document.getElementById("fd-ia-label").textContent = `${t("aiLabel")} ${rDist}m / ${CFG.RACE_GOAL}m`;

      const gap = Math.round(data.distance - data.rivoDistance);
      const gapEl = document.getElementById("fd-ia-gap");
      if (Math.abs(gap) < 1) {
        gapEl.textContent = t("even");
        gapEl.className = "fd-ia-gap";
      } else if (gap > 0) {
        gapEl.textContent = `+${gap}${t("ahead")}`;
        gapEl.className = "fd-ia-gap ahead";
      } else {
        gapEl.textContent = `${gap}${t("behind")}`;
        gapEl.className = "fd-ia-gap behind";
      }

      const pPct = Math.min(100, (pDist / CFG.RACE_GOAL) * 100);
      const rPct = Math.min(100, (rDist / CFG.RACE_GOAL) * 100);
      document.getElementById("fd-ia-fill").style.width = `${pPct}%`;
      document.getElementById("fd-ia-dot-player").style.insetInlineStart = `${pPct}%`;
      document.getElementById("fd-ia-dot-rivo").style.insetInlineStart = `${rPct}%`;

      // Circular power-up buttons
      const circ = 2 * Math.PI * 25;
      CFG.POWERUP_ORDER.forEach((key) => {
        const def = CFG.POWERUPS[key];
        const btn = rootEl.querySelector(`.fd-pwr-btn[data-pwr="${key}"]`);
        const arc = btn.querySelector(".fd-pwr-arc");
        const badge = document.getElementById(`fd-pwr-badge-${key}`);
        const remain = data.powers[key] || 0;
        const count = data.inventory[key] || 0;
        if (remain > 0) {
          btn.classList.add("active");
          btn.classList.remove("empty");
          const frac = Math.min(1, remain / def.duration);
          arc.setAttribute("stroke-dashoffset", String(circ * (1 - frac)));
          badge.textContent = Math.ceil(remain) + "s";
        } else {
          btn.classList.remove("active");
          btn.classList.toggle("empty", count <= 0);
          arc.setAttribute("stroke-dashoffset", String(circ));
          badge.textContent = String(count);
        }
      });
    }

    function showResult(info, save) {
      const badge = document.getElementById("fd-res-badge");
      badge.textContent = info.won ? t("victory") : t("defeat");
      badge.className = "fd-result-badge " + (info.won ? "win" : "lose");
      document.getElementById("fd-res-score").textContent = Math.floor(info.score).toLocaleString();
      document.getElementById("fd-res-best").textContent = Math.floor(save.bestScore).toLocaleString();
      document.getElementById("fd-res-dist").textContent = Math.round(info.distance) + "m";
      document.getElementById("fd-res-coins").textContent = String(info.runCoins);
      document.getElementById("fd-res-trophies").textContent = (info.trophyGain >= 0 ? "+" : "") + info.trophyGain + " 🏆";
      renderDiffButtons("fd-res-diffs", save.difficulty);
    }

    function showToast(msg) {
      const el = document.getElementById("fd-toast");
      el.textContent = msg;
      el.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove("show"), 1100);
    }

    buildDOM();
    return {
      t,
      setPortraits(map) { portraits = map || {}; },
      syncStatic,
      setScreen,
      updateHUD,
      showResult,
      showToast
    };
  }

  window.FrostDashUI = { createUI };
})();
