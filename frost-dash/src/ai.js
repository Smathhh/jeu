// ==================== FROST DASH — RIVO AI RIVAL & WARDEN-9 GUARDIAN ====================
(function () {
  "use strict";

  const CFG = window.FrostDashConfig;
  const Chars = window.FrostDashCharacters;

  function createAI(scene, entities) {
    // 1. Rival AI: RIVO
    const rivoRig = Chars.createRivo();
    rivoRig.root.position.set(CFG.LANE_X[0], 0, 8);
    scene.add(rivoRig.root);

    // 2. Guardian: WARDEN-9
    const wardenRig = Chars.createWarden();
    wardenRig.root.visible = false;
    wardenRig.root.rotation.y = Math.PI; // faces +Z (towards player back)
    scene.add(wardenRig.root);

    const rivo = {
      lane: 0,
      x: CFG.LANE_X[0],
      y: 0,
      zOffset: 8,
      distance: 0,
      reactTimer: 0,
      jumpTimer: 0,
      rollTimer: 0,
      trailTimer: 0,
      stumbleTimer: 0
    };

    const warden = {
      activeTimer: 0, // > 0 means visible close behind player
      z: -12,
      x: 0,
      steamTimer: 0,
      tackled: false
    };

    function reset(difficultyKey) {
      const diff = CFG.AI_DIFFICULTIES[difficultyKey] || CFG.AI_DIFFICULTIES.medium;
      rivo.lane = 0;
      rivo.x = CFG.LANE_X[0];
      rivo.y = 0;
      rivo.zOffset = 6;
      rivo.distance = 6;
      rivo.reactTimer = diff.reactionMs / 1000;
      rivo.jumpTimer = 0;
      rivo.rollTimer = 0;
      rivo.stumbleTimer = 0;
      rivoRig.root.position.set(rivo.x, 0, rivo.zOffset);
      rivoRig.root.rotation.y = 0;
      rivoRig.root.visible = true;

      warden.activeTimer = 0;
      warden.z = -12;
      warden.x = 0;
      warden.tackled = false;
      wardenRig.root.visible = false;
      entities.wardenShadow.visible = false;
    }

    function triggerWardenChase(playerX) {
      warden.activeTimer = CFG.WARDEN_RECEDE_TIME;
      warden.x = playerX;
      wardenRig.root.visible = true;
      entities.wardenShadow.visible = true;
    }

    function triggerWardenTackle(playerX) {
      warden.tackled = true;
      warden.activeTimer = 99;
      warden.x = playerX;
      wardenRig.root.visible = true;
      entities.wardenShadow.visible = true;
    }

    function updateRivo(dt, playerSpeed, playerDistance, difficultyKey, worldTime) {
      const diff = CFG.AI_DIFFICULTIES[difficultyKey] || CFG.AI_DIFFICULTIES.medium;

      // Speed slightly modulated by difficulty + slight rubber-band so race feels exciting
      const gap = playerDistance - rivo.distance;
      const band = Math.max(-0.08, Math.min(0.10, gap * 0.0025));
      const stumbleMult = rivo.stumbleTimer > 0 ? 0.65 : 1.0;
      const rivoSpeed = playerSpeed * (diff.baseSpeedMult + band) * stumbleMult;
      rivo.distance += rivoSpeed * dt;
      if (rivo.stumbleTimer > 0) rivo.stumbleTimer -= dt;

      // Relative Z on screen (clamped visually when far so Rivo remains legible ahead/behind)
      const trueRelZ = rivo.distance - playerDistance;
      rivo.zOffset = Math.max(-11, Math.min(34, trueRelZ));

      // Obstacle avoidance brain using reactionMs + mistakeRate
      rivo.reactTimer -= dt;
      if (rivo.reactTimer <= 0) {
        rivo.reactTimer = diff.reactionMs / 1000;
        const ahead = entities.findObstacleAt(rivo.lane, rivo.zOffset + 1.0, rivo.zOffset + 9.5);
        if (ahead) {
          if (Math.random() < diff.mistakeRate) {
            rivo.stumbleTimer = 0.7;
          } else if (ahead.type === "low_barrier" || ahead.type === "cone") {
            rivo.jumpTimer = 0.6;
          } else if (ahead.type === "high_barrier") {
            rivo.rollTimer = 0.5;
          } else {
            // Switch to a clear lane
            const options = [0, 1, 2].filter((l) => l !== rivo.lane && !entities.findObstacleAt(l, rivo.zOffset + 0.5, rivo.zOffset + 10));
            if (options.length) rivo.lane = options[Math.floor(Math.random() * options.length)];
          }
        }
      }

      const targetX = CFG.LANE_X[rivo.lane];
      rivo.x += (targetX - rivo.x) * Math.min(1, dt * 11);

      // Jump / Roll motion
      let mode = "run";
      let rollProg = 0;
      if (rivo.jumpTimer > 0) {
        rivo.jumpTimer -= dt;
        const p = 1 - Math.max(0, rivo.jumpTimer / 0.6);
        rivo.y = Math.sin(p * Math.PI) * 2.2;
        mode = "jump";
      } else {
        rivo.y = entities.getSupportHeight(rivo.x, rivo.zOffset, rivo.y);
      }
      if (rivo.rollTimer > 0) {
        rivo.rollTimer -= dt;
        rollProg = 1 - Math.max(0, rivo.rollTimer / 0.5);
        mode = "roll";
      }
      if (rivo.stumbleTimer > 0) mode = "stumble";

      rivoRig.root.position.set(rivo.x, rivo.y, rivo.zOffset);
      rivoRig.root.visible = rivo.zOffset > -6.8;
      entities.rivoShadow.visible = rivoRig.root.visible;
      entities.rivoShadow.position.set(rivo.x, rivo.y > 0.2 ? 0.04 : 0.03, rivo.zOffset);
      const sScale = Math.max(0.4, 1 - rivo.y * 0.14);
      entities.rivoShadow.scale.setScalar(sScale);

      Chars.animateRig(rivoRig, mode, worldTime + 0.2, {
        rollProgress: rollProg,
        laneTilt: (targetX - rivo.x) * 0.12
      });

      // Cyan trail particles behind Rivo
      rivo.trailTimer -= dt;
      if (rivoRig.root.visible && rivo.trailTimer <= 0) {
        rivo.trailTimer = 0.08;
        entities.emitParticle(rivo.x, rivo.y + 0.85, rivo.zOffset - 0.3, (Math.random() - 0.5) * 0.4, 0.3, -1.0, CFG.COLORS.rivoBlue, 0.35, 0.8);
      }
    }

    function updateWarden(dt, playerX, worldTime) {
      if (warden.activeTimer > 0) {
        warden.activeTimer -= dt;
        // Stay low in frame (never cover >25% screen or block lanes ahead)
        const targetZ = warden.tackled ? -1.8 : -3.4;
        warden.z += (targetZ - warden.z) * Math.min(1, dt * 6);
        warden.x += (playerX - warden.x) * Math.min(1, dt * 7);
        wardenRig.root.visible = true;
        entities.wardenShadow.visible = true;

        // White shoulder steam puffs during chase
        warden.steamTimer -= dt;
        if (warden.steamTimer <= 0) {
          warden.steamTimer = 0.16;
          entities.emitParticle(warden.x + 0.65, 1.95, warden.z, 0.4, 1.6, -0.5, "#ffffff", 0.45, 1.2);
          entities.emitParticle(warden.x - 0.65, 1.95, warden.z, -0.4, 1.6, -0.5, "#ffffff", 0.45, 1.2);
        }
      } else {
        warden.z += (-13 - warden.z) * Math.min(1, dt * 3);
        if (warden.z < -10) {
          wardenRig.root.visible = false;
          entities.wardenShadow.visible = false;
        }
      }
      wardenRig.root.position.set(warden.x, 0, warden.z);
      entities.wardenShadow.position.set(warden.x, 0.03, warden.z);
      if (wardenRig.root.visible) {
        Chars.animateRig(wardenRig, "run", worldTime);
      }
    }

    return {
      rivo,
      warden,
      rivoRig,
      wardenRig,
      reset,
      triggerWardenChase,
      triggerWardenTackle,
      updateRivo,
      updateWarden,
      setMenuHidden() {
        rivoRig.root.visible = false;
        wardenRig.root.visible = false;
        entities.rivoShadow.visible = false;
        entities.wardenShadow.visible = false;
      }
    };
  }

  window.FrostDashAI = { createAI };
})();
