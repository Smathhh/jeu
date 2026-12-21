// ==================== FROST DASH — FIXED 1/60s GAME LOOP & ORCHESTRATION ====================
(function () {
  "use strict";

  const THREE = window.THREE;
  const CFG = window.FrostDashConfig;
  const Audio = window.FrostDashAudio;
  const Chars = window.FrostDashCharacters;
  const Entities = window.FrostDashEntities;
  const World = window.FrostDashWorld;
  const AI = window.FrostDashAI;
  const Input = window.FrostDashInput;
  const UI = window.FrostDashUI;

  // ==================== LOCAL STORAGE (start coins = 0, trophies = 0) ====================
  function loadSave() {
    try {
      const raw = localStorage.getItem(CFG.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: Number(parsed.bestScore) || 0,
          coins: Number(parsed.coins) || 0,
          trophies: Number(parsed.trophies) || 0,
          selectedChar: CFG.CHARACTERS.some((c) => c.id === parsed.selectedChar) ? parsed.selectedChar : "miro",
          difficulty: CFG.AI_DIFFICULTIES[parsed.difficulty] ? parsed.difficulty : "medium",
          lang: CFG.I18N[parsed.lang] ? parsed.lang : "fr",
          muted: Boolean(parsed.muted)
        };
      }
    } catch (_) {}
    return {
      bestScore: 0,
      coins: 0,
      trophies: 0,
      selectedChar: "miro",
      difficulty: "medium",
      lang: "fr",
      muted: false
    };
  }

  function persistSave(s) {
    try { localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(s)); } catch (_) {}
  }

  const save = loadSave();
  Audio.setMuted(save.muted);

  // ==================== RENDERER & CAMERA ====================
  const canvas = document.getElementById("fd-canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false; // blob shadows only for stable 60 fps

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CFG.CAMERA.fov, window.innerWidth / window.innerHeight, CFG.CAMERA.near, CFG.CAMERA.far);

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Build modular systems
  const entities = Entities.createEntities(scene);
  const world = World.createWorld(scene, entities);
  const ai = AI.createAI(scene, entities);

  // Pre-build the 4 runner rigs once (swap visibility cleanly, zero GC)
  const runnerRigs = {};
  CFG.CHARACTERS.forEach((ch) => {
    const rig = Chars.createRunner(ch.id);
    rig.root.visible = ch.id === save.selectedChar;
    scene.add(rig.root);
    runnerRigs[ch.id] = rig;
  });

  let activeRig = runnerRigs[save.selectedChar];
  let previewCharId = save.selectedChar;
  let phase = "menu"; // 'menu' | 'select' | 'playing' | 'paused' | 'result'

  // Game state (mutated in-place, zero `new` in loop)
  const player = {
    lane: 1,
    prevLane: 1,
    laneFromX: 0,
    laneSwitchT: 1,
    x: 0,
    prevX: 0,
    y: 0,
    prevY: 0,
    isSwitching: false,
    isJumping: false,
    jumpT: 0,
    jumpDuration: CFG.JUMP_DURATION,
    jumpHeight: CFG.JUMP_HEIGHT,
    fastFalling: false,
    isRolling: false,
    rollTimer: 0,
    squashY: 1,
    invuln: 0,
    starsTimer: 0,
    lastStumbleAt: -99,
    powers: { magnet: 0, jetpack: 0, double: 0, boots: 0, lightning: 0 },
    inventory: { magnet: 1, jetpack: 1, double: 1, boots: 1, lightning: 1 }
  };

  let worldTime = 0;
  let runTime = 0;
  let speed = CFG.SPEED_START;
  let distance = 0;
  let cleanDistance = 0;
  let score = 0;
  let multiplier = 1;
  let runCoins = 0;
  let shakeTimer = 0;
  let menuSpinAngle = 0;
  let menuSpinVel = 0;
  let resultWon = false;

  // Scratch vectors (zero allocations per frame)
  const camTarget = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  // Render 256×256 offscreen head portraits once
  const portraits = Chars.renderPortraits(renderer);

  // ==================== UI ====================
  const ui = UI.createUI(document.getElementById("fd-ui"), {
    onLang(lang) {
      save.lang = lang;
      persistSave(save);
      ui.syncStatic(save, previewCharId);
    },
    onDifficulty(diff) {
      save.difficulty = diff;
      persistSave(save);
      ui.syncStatic(save, previewCharId);
    },
    onToggleMute() {
      save.muted = !save.muted;
      Audio.setMuted(save.muted);
      persistSave(save);
      ui.syncStatic(save, previewCharId);
    },
    onOpenSelect() {
      previewCharId = save.selectedChar;
      swapActiveRig(previewCharId);
      phase = "select";
      menuSpinAngle = 0;
      ai.setMenuHidden();
      entities.clearAll();
      ui.syncStatic(save, previewCharId);
      ui.setScreen("select");
    },
    onPreviewChar(charId) {
      previewCharId = charId;
      swapActiveRig(charId);
      menuSpinAngle = 0;
      menuSpinVel = 5.0;
      Audio.play("spin");
      ui.syncStatic(save, previewCharId);
    },
    onConfirmChar() {
      save.selectedChar = previewCharId;
      persistSave(save);
      Audio.play("power");
      goToMenu();
    },
    onBackMenu() {
      goToMenu();
    },
    onPlay() {
      Audio.unlock();
      startGame();
    },
    onPause() {
      if (phase === "playing") {
        phase = "paused";
        ui.setScreen("paused");
      }
    },
    onResume() {
      if (phase === "paused") {
        phase = "playing";
        ui.setScreen("playing");
        lastFrameTime = performance.now();
      }
    },
    onUsePower(key) {
      if (phase !== "playing") return;
      if (player.powers[key] > 0 || (player.inventory[key] || 0) <= 0) return;
      player.inventory[key] -= 1;
      activatePower(key);
    }
  });
  ui.setPortraits(portraits);
  ui.syncStatic(save, previewCharId);
  ui.setScreen("menu");

  function swapActiveRig(charId) {
    Object.keys(runnerRigs).forEach((id) => {
      runnerRigs[id].root.visible = id === charId;
    });
    activeRig = runnerRigs[charId];
  }

  function goToMenu() {
    phase = "menu";
    swapActiveRig(save.selectedChar);
    activeRig.root.position.set(0, 0, 0);
    activeRig.root.rotation.y = 0; // face camera at +Z in menu
    entities.clearAll();
    world.reset();
    ai.setMenuHidden();
    entities.playerShadow.visible = true;
    entities.playerShadow.position.set(0, 0.03, 0);
    ui.syncStatic(save, save.selectedChar);
    ui.setScreen("menu");
  }

  function resetPlayer() {
    player.lane = 1;
    player.prevLane = 1;
    player.laneFromX = CFG.LANE_X[1];
    player.laneSwitchT = 1;
    player.x = CFG.LANE_X[1];
    player.prevX = player.x;
    player.y = 0;
    player.prevY = 0;
    player.isSwitching = false;
    player.isJumping = false;
    player.jumpT = 0;
    player.fastFalling = false;
    player.isRolling = false;
    player.rollTimer = 0;
    player.squashY = 1;
    player.invuln = 0;
    player.starsTimer = 0;
    player.lastStumbleAt = -99;
    CFG.POWERUP_ORDER.forEach((k) => {
      player.powers[k] = 0;
      player.inventory[k] = CFG.POWERUPS[k].startCount;
    });
  }

  function startGame() {
    swapActiveRig(save.selectedChar);
    resetPlayer();
    entities.clearAll();
    world.reset();
    ai.reset(save.difficulty);
    input.clearBuffer();

    activeRig.root.position.set(player.x, 0, 0);
    activeRig.root.rotation.y = 0; // face +Z away from chase camera
    entities.playerShadow.visible = true;

    runTime = 0;
    speed = CFG.SPEED_START;
    distance = 0;
    cleanDistance = 0;
    score = 0;
    multiplier = 1;
    runCoins = 0;
    shakeTimer = 0;
    resultWon = false;

    phase = "playing";
    ui.setScreen("playing");
    lastFrameTime = performance.now();
  }

  function activatePower(key) {
    const def = CFG.POWERUPS[key];
    player.powers[key] = def.duration;
    if (key === "jetpack" || key === "lightning") {
      player.invuln = Math.max(player.invuln, def.duration + 0.5);
    }
    Audio.play("power");
    ui.showToast(`${def.emoji} ${ui.t("pwrs")[key]} (${def.duration}s)`);
  }

  function finishGame(won) {
    resultWon = won;
    phase = "result";
    if (!won) {
      ai.triggerWardenTackle(player.x);
      Audio.play("crash");
    } else {
      Audio.play("win");
    }
    const diff = CFG.AI_DIFFICULTIES[save.difficulty];
    const trophyGain = won ? diff.trophyWin : 0;
    save.coins += runCoins;
    save.trophies += trophyGain;
    if (score > save.bestScore) save.bestScore = Math.floor(score);
    persistSave(save);
    ui.showResult({ won, score, distance, runCoins, trophyGain }, save);
    ui.setScreen("result");
  }

  // ==================== INPUT WITH 120ms BUFFER ====================
  const input = Input.createInput({
    onAction(action) {
      if (phase !== "playing") return true;
      if (action === "left") {
        if (player.lane <= 0) return true;
        player.laneFromX = player.x;
        player.prevLane = player.lane;
        player.lane -= 1;
        player.laneSwitchT = 0;
        player.isSwitching = true;
        Audio.play("lane");
        return true;
      }
      if (action === "right") {
        if (player.lane >= 2) return true;
        player.laneFromX = player.x;
        player.prevLane = player.lane;
        player.lane += 1;
        player.laneSwitchT = 0;
        player.isSwitching = true;
        Audio.play("lane");
        return true;
      }
      if (action === "up") {
        if (player.powers.jetpack > 0) return true;
        if (player.isJumping) return false; // buffer swipe!
        player.isRolling = false;
        player.rollTimer = 0;
        player.isJumping = true;
        player.jumpT = 0;
        player.fastFalling = false;
        player.jumpDuration = CFG.JUMP_DURATION;
        player.jumpHeight = CFG.JUMP_HEIGHT * (player.powers.boots > 0 ? CFG.POWERUPS.boots.jumpMult : 1.0);
        player.squashY = 1.06;
        entities.emitBurst(player.x, player.y + 0.1, 0, CFG.COLORS.snow, 4, 1.8);
        Audio.play("jump");
        return true;
      }
      if (action === "down") {
        if (player.powers.jetpack > 0) return true;
        if (player.isJumping) {
          player.fastFalling = true;
          Audio.play("roll");
          return true;
        }
        player.isRolling = true;
        player.rollTimer = CFG.ROLL_DURATION;
        Audio.play("roll");
        return true;
      }
      return false;
    },
    onTap() {
      if (phase === "menu" || phase === "select") {
        menuSpinVel = Math.PI * 3.8; // smooth 360° tap spin
        Audio.play("spin");
      }
    },
    onPause() {
      if (phase === "playing") { phase = "paused"; ui.setScreen("paused"); }
      else if (phase === "paused") { phase = "playing"; ui.setScreen("playing"); lastFrameTime = performance.now(); }
    }
  });
  input.bind(document.getElementById("fd-ui"));
  input.bind(canvas);

  // ==================== FIXED 1/60s SIMULATION STEP ====================
  function step(dt) {
    worldTime += dt;

    if (phase === "menu" || phase === "select") {
      world.update(dt, 0, 0, false);
      if (menuSpinVel > 0.05) {
        menuSpinAngle += menuSpinVel * dt;
        menuSpinVel *= 0.9;
      } else {
        menuSpinVel = 0;
      }
      activeRig.root.position.set(0, 0, 0);
      activeRig.root.rotation.y = menuSpinAngle;
      Chars.animateRig(activeRig, "idle", worldTime);
      return;
    }

    if (phase === "result") {
      ai.updateWarden(dt, player.x, worldTime);
      Chars.animateRig(activeRig, resultWon ? "victory" : "defeat", worldTime);
      return;
    }

    if (phase !== "playing") return;

    runTime += dt;
    input.flushBuffer();

    // Progressive speed: start 14 u/s, +0.35 u/s every 10s, max 32 u/s
    const targetSpeed = Math.min(CFG.SPEED_MAX, CFG.SPEED_START + Math.floor(runTime / CFG.SPEED_STEP_INTERVAL) * CFG.SPEED_STEP);
    const boost = player.powers.lightning > 0 ? CFG.POWERUPS.lightning.speedBonus : 0;
    const stumbleSlow = player.starsTimer > 0 ? (1 - CFG.STUMBLE_SPEED_LOSS) : 1.0;
    speed = (targetSpeed + boost) * stumbleSlow;

    // Power-up countdowns
    for (let i = 0; i < CFG.POWERUP_ORDER.length; i++) {
      const k = CFG.POWERUP_ORDER[i];
      if (player.powers[k] > 0) player.powers[k] = Math.max(0, player.powers[k] - dt);
    }
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.starsTimer > 0) player.starsTimer = Math.max(0, player.starsTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    // Store previous position for interpolation
    player.prevX = player.x;
    player.prevY = player.y;

    // Ease-out lane switch (0.12s)
    if (player.isSwitching) {
      player.laneSwitchT = Math.min(1, player.laneSwitchT + dt / CFG.LANE_SWITCH_DURATION);
      const ease = 1 - Math.pow(1 - player.laneSwitchT, 3);
      player.x = player.laneFromX + (CFG.LANE_X[player.lane] - player.laneFromX) * ease;
      if (player.laneSwitchT >= 1) player.isSwitching = false;
    }

    // Vertical physics: Jetpack / Jump arc / Support (ramp & tram roof)
    const supportY = entities.getSupportHeight(player.x, 0, player.y);
    if (player.powers.jetpack > 0) {
      player.y += (CFG.POWERUPS.jetpack.height - player.y) * Math.min(1, dt * 8);
      player.isJumping = false;
      player.isRolling = false;
      entities.emitParticle(player.x, player.y + 0.1, -0.3, (Math.random() - 0.5) * 0.6, -2.5, -0.6, CFG.COLORS.orange, 0.25, 1.1);
    } else if (player.isJumping) {
      player.jumpT += dt * (player.fastFalling ? 3.2 : 1.0);
      const u = Math.min(1, player.jumpT / player.jumpDuration);
      const arcY = Math.sin(u * Math.PI) * player.jumpHeight;
      player.y = Math.max(supportY, arcY);
      if (u >= 1 || (u > 0.55 && arcY <= supportY + 0.05)) {
        player.isJumping = false;
        player.fastFalling = false;
        player.y = supportY;
        player.squashY = 0.92;
        entities.emitBurst(player.x, supportY + 0.08, 0, CFG.COLORS.snow, 5, 2.0);
      }
    } else {
      if (player.y > supportY) {
        player.y = Math.max(supportY, player.y - 16 * dt);
      } else {
        player.y = supportY;
      }
    }

    // Roll timer
    if (player.isRolling) {
      player.rollTimer -= dt;
      if (player.rollTimer <= 0) player.isRolling = false;
    }

    // Squash/stretch recovery
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 10);

    // Distance, Multiplier (×1 → ×2 → ×3 every 500m without collision), Score
    const dStep = speed * dt;
    distance += dStep;
    cleanDistance += dStep;
    multiplier = Math.min(CFG.MAX_MULTIPLIER, 1 + Math.floor(cleanDistance / CFG.MULTIPLIER_DISTANCE));
    score += dStep * multiplier * 1.4;

    // Update world, entities, AI
    world.update(dt, speed, distance, true);
    const res = entities.updateAndSync(dt, speed, worldTime, player);

    if (res.collectedCoins > 0) {
      const gain = res.collectedCoins * (player.powers.double > 0 ? 2 : 1);
      runCoins += gain;
      score += gain * 10;
      Audio.play("coin");
    }
    if (res.collectedPickup) {
      activatePower(res.collectedPickup);
    }
    if (res.nearMissedCount > 0) {
      score += 50 * res.nearMissedCount;
      Audio.play("near");
      ui.showToast(ui.t("nearMiss"));
    }

    if (res.hitResult === "crash") {
      finishGame(false);
      return;
    } else if (res.hitResult === "stumble") {
      if (runTime - player.lastStumbleAt < CFG.STUMBLE_WINDOW) {
        finishGame(false);
        return;
      }
      player.lastStumbleAt = runTime;
      player.starsTimer = CFG.STUMBLE_STARS;
      player.invuln = CFG.STUMBLE_INVULN;
      cleanDistance = 0;
      multiplier = 1;
      shakeTimer = 0.25;
      ai.triggerWardenChase(player.x);
      Audio.play("stumble");
      ui.showToast("⚠️ " + ui.t("stumble"));
    }

    ai.updateRivo(dt, speed, distance, save.difficulty, worldTime);
    ai.updateWarden(dt, player.x, worldTime);

    // Race finish check (1800m)
    if (distance >= CFG.RACE_GOAL || ai.rivo.distance >= CFG.RACE_GOAL) {
      finishGame(distance >= ai.rivo.distance);
      return;
    }

    ui.updateHUD({
      score,
      multiplier,
      runCoins,
      distance,
      rivoDistance: ai.rivo.distance,
      powers: player.powers,
      inventory: player.inventory
    });
  }

  // ==================== INTERPOLATED RENDER ====================
  let accumulator = 0;
  let lastFrameTime = performance.now();
  let fpsFrames = 0;
  let fpsLastCheck = performance.now();
  let currentFps = 60;

  function render(alpha) {
    if (phase === "menu") {
      camera.position.set(0.0, 2.35, 5.2);
      camera.lookAt(0, 1.05, 0);
    } else if (phase === "select") {
      camera.position.set(0.0, 1.78, 3.65);
      camera.lookAt(0, 1.02, 0);
    } else {
      const ix = player.prevX + (player.x - player.prevX) * alpha;
      const iy = player.prevY + (player.y - player.prevY) * alpha;

      activeRig.root.position.set(ix, iy, 0);
      activeRig.root.visible = player.invuln <= 0 || Math.floor(worldTime * 14) % 2 === 0;

      // Blob shadow follows floor directly below runner
      entities.playerShadow.position.set(ix, iy > 0.2 ? 0.04 : 0.03, 0);
      entities.playerShadow.scale.setScalar(Math.max(0.38, 1 - iy * 0.14));

      const animMode = player.powers.jetpack > 0
        ? "jetpack"
        : player.starsTimer > 0
          ? "stumble"
          : player.isRolling
            ? "roll"
            : player.isJumping
              ? "jump"
              : "run";

      const tilt = player.isSwitching ? (CFG.LANE_X[player.lane] - ix) * 0.14 : 0;
      Chars.animateRig(activeRig, animMode, worldTime, {
        rollProgress: player.isRolling ? (1 - player.rollTimer / CFG.ROLL_DURATION) : 0,
        laneTilt: THREE.MathUtils.clamp(tilt, -0.32, 0.32),
        squashY: player.squashY,
        starsTimer: player.starsTimer
      });

      // Exact spec pursuit camera: FOV 62°, (x*0.6, 4.6, -7.5) looking at (x, 1.2, +9)
      // Gently follow player height during Jetpack flight so runner stays framed
      const shakeX = shakeTimer > 0 ? Math.sin(worldTime * 55) * 0.18 : 0;
      const shakeY = shakeTimer > 0 ? Math.cos(worldTime * 48) * 0.14 : 0;
      const camLift = Math.max(0, iy - 1.2);
      camTarget.set(ix * CFG.CAMERA.xFollow + shakeX, CFG.CAMERA.offsetY + camLift * 0.72 + shakeY, CFG.CAMERA.offsetZ);
      camLook.set(ix, CFG.CAMERA.lookY + camLift * 0.82, CFG.CAMERA.lookZ);
      camera.position.lerp(camTarget, 0.35);
      camera.lookAt(camLook);
    }

    renderer.render(scene, camera);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const frameDt = Math.min(CFG.MAX_FRAME_DT, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    accumulator += frameDt;
    while (accumulator >= CFG.FIXED_DT) {
      step(CFG.FIXED_DT);
      accumulator -= CFG.FIXED_DT;
    }

    render(accumulator / CFG.FIXED_DT);

    fpsFrames++;
    if (now - fpsLastCheck >= 1000) {
      currentFps = fpsFrames;
      fpsFrames = 0;
      fpsLastCheck = now;
    }
  }

  goToMenu();
  requestAnimationFrame(loop);

  // Telemetry & debug handle
  window.FrostDash = {
    getStats() {
      return {
        phase,
        fps: currentFps,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        charId: save.selectedChar,
        difficulty: save.difficulty,
        lang: save.lang,
        distance: Math.round(distance),
        rivoDistance: Math.round(ai.rivo.distance),
        speed: Number(speed.toFixed(1)),
        multiplier,
        score: Math.floor(score),
        coins: runCoins
      };
    },
    start() { startGame(); },
    openSelect() {
      previewCharId = save.selectedChar;
      swapActiveRig(previewCharId);
      phase = "select";
      ui.syncStatic(save, previewCharId);
      ui.setScreen("select");
    }
  };
})();
