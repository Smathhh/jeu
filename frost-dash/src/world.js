// ==================== FROST DASH — SNOWY WORLD, INSTANCED BUILDINGS & 30u CHUNKS ====================
(function () {
  "use strict";

  const THREE = window.THREE;
  const CFG = window.FrostDashConfig;

  function makeSkyTexture() {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, CFG.COLORS.skyTop);
    grad.addColorStop(0.58, CFG.COLORS.skyBot);
    grad.addColorStop(1.0, "#f4f8fc");
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeNoEntrySignTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = CFG.COLORS.violet;
    g.beginPath();
    g.arc(64, 64, 56, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#ffffff";
    g.stroke();
    g.fillStyle = "#ffffff";
    g.fillRect(24, 54, 80, 20);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createWorld(scene, entities) {
    // Sky dome + atmospheric fog (#cfe0f2, 40→120u)
    scene.background = new THREE.Color(CFG.COLORS.fog);
    scene.fog = new THREE.Fog(CFG.COLORS.fog, CFG.FOG_NEAR, CFG.FOG_FAR);

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(135, 16, 12),
      new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // Bright daylight lighting (no shadow maps for 60 fps mobile!)
    const hemi = new THREE.HemisphereLight("#ffffff", "#8ea7c4", 1.15);
    const sun = new THREE.DirectionalLight("#fff8eb", 0.92);
    sun.position.set(16, 28, -10);
    scene.add(hemi, sun);

    // Snowy ground & bright contrasting track ballast
    const snowGround = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 170),
      new THREE.MeshStandardMaterial({ color: CFG.COLORS.snow, roughness: 0.95, flatShading: true })
    );
    snowGround.rotation.x = -Math.PI / 2;
    snowGround.position.set(0, -0.02, 60);
    scene.add(snowGround);

    const ballast = new THREE.Mesh(
      new THREE.PlaneGeometry(7.6, 170),
      new THREE.MeshStandardMaterial({ color: CFG.COLORS.ballast, roughness: 0.92, flatShading: true })
    );
    ballast.rotation.x = -Math.PI / 2;
    ballast.position.set(0, 0.0, 60);
    scene.add(ballast);

    // Steel rails (2 per lane)
    const railGeo = new THREE.BoxGeometry(0.11, 0.1, 170);
    const railMat = new THREE.MeshStandardMaterial({ color: CFG.COLORS.rail, roughness: 0.35, metalness: 0.55 });
    CFG.LANE_X.forEach((lx) => {
      [-0.58, 0.58].forEach((off) => {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(lx + off, 0.05, 60);
        scene.add(rail);
      });
    });

    // Instanced wooden sleepers (1 every 2u, 1 draw call!)
    const SLEEPER_COUNT = 225;
    const sleeperGeo = new THREE.BoxGeometry(1.56, 0.06, 0.28);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: CFG.COLORS.sleeper, roughness: 0.88, flatShading: true });
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, SLEEPER_COUNT);
    sleepers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(sleepers);

    // Instanced snowy buildings (body + snow roof = 2 draw calls!)
    const BLD_COUNT = 28;
    const bldGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldMat = new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 0.86 });
    const bldInst = new THREE.InstancedMesh(bldGeo, bldMat, BLD_COUNT);
    bldInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const roofMat = new THREE.MeshStandardMaterial({ color: CFG.COLORS.snow, flatShading: true, roughness: 0.92 });
    const roofInst = new THREE.InstancedMesh(bldGeo, roofMat, BLD_COUNT);
    roofInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(bldInst, roofInst);

    const bldData = [];
    const tmpColor = new THREE.Color();
    for (let i = 0; i < BLD_COUNT; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const z = -6 + Math.floor(i / 2) * 10.5;
      const w = 6.2 + (i % 3) * 1.4;
      const h = 7.5 + ((i * 7) % 10) * 1.1;
      const d = 8.4;
      bldData.push({ side, x: side * (8.6 + w * 0.5), z, w, h, d, palIdx: 0 });
    }

    // Side lampposts + purple decorative "no entry" signs (no collision, sides ONLY)
    const PROP_COUNT = 14;
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6);
    const postMat = new THREE.MeshStandardMaterial({ color: "#2b3a55", flatShading: true });
    const lampPosts = new THREE.InstancedMesh(postGeo, postMat, PROP_COUNT);
    const lampHeadGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: "#fff3b0" });
    const lampHeads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, PROP_COUNT);
    scene.add(lampPosts, lampHeads);

    const propZ = [];
    for (let i = 0; i < PROP_COUNT; i++) propZ.push(i * 11);

    // Decorative purple "no entry" signs on sides
    const signTex = makeNoEntrySignTexture();
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true });
    const signGeo = new THREE.CircleGeometry(0.55, 16);
    const sideSigns = [];
    for (let i = 0; i < 4; i++) {
      const sg = new THREE.Group();
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), postMat);
      p.position.y = 1.1;
      sg.add(p);
      const disc = new THREE.Mesh(signGeo, signMat);
      disc.position.set(0, 2.25, -0.04);
      disc.rotation.y = Math.PI;
      sg.add(disc);
      sg.position.set((i % 2 === 0 ? 1 : -1) * 4.7, 0, 24 + i * 32);
      scene.add(sg);
      sideSigns.push(sg);
    }

    const dummy = new THREE.Object3D();
    let sleeperScroll = 0;
    let nextChunkZ = 28;
    let chunkIndex = 0;
    let chimneyTimer = 0;

    function syncBuildings(distanceMeters) {
      const palIdx = Math.floor(distanceMeters / CFG.PALETTE_CYCLE_METERS) % CFG.BUILDING_PALETTES.length;
      const pal = CFG.BUILDING_PALETTES[palIdx];
      for (let i = 0; i < BLD_COUNT; i++) {
        const b = bldData[i];
        dummy.position.set(b.x, b.h * 0.5, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.w, b.h, b.d);
        dummy.updateMatrix();
        bldInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.x, b.h + 0.35, b.z);
        dummy.scale.set(b.w + 0.4, 0.7, b.d + 0.4);
        dummy.updateMatrix();
        roofInst.setMatrixAt(i, dummy.matrix);

        if (b.palIdx !== palIdx) {
          b.palIdx = palIdx;
          tmpColor.set(pal.walls[i % pal.walls.length]);
          bldInst.setColorAt(i, tmpColor);
        }
      }
      bldInst.instanceMatrix.needsUpdate = true;
      roofInst.instanceMatrix.needsUpdate = true;
      if (bldInst.instanceColor) bldInst.instanceColor.needsUpdate = true;
    }

    function syncSleepers() {
      const rows = Math.floor(SLEEPER_COUNT / 3);
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const z = -10 + r * CFG.SLEEPER_SPACING - sleeperScroll;
        for (let l = 0; l < 3; l++) {
          dummy.position.set(CFG.LANE_X[l], 0.02, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          sleepers.setMatrixAt(idx++, dummy.matrix);
        }
      }
      sleepers.instanceMatrix.needsUpdate = true;
    }

    function syncLampPosts() {
      for (let i = 0; i < PROP_COUNT; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const x = side * 4.55;
        dummy.position.set(x, 2.1, propZ[i]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        lampPosts.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x - side * 0.25, 4.15, propZ[i]);
        dummy.updateMatrix();
        lampHeads.setMatrixAt(i, dummy.matrix);
      }
      lampPosts.instanceMatrix.needsUpdate = true;
      lampHeads.instanceMatrix.needsUpdate = true;
    }

    // ==================== 30u WEIGHTED CHUNK GENERATOR (ALWAYS PASSABLE!) ====================
    function spawnCoinLine(lane, zStart, count, y, step = 2.0) {
      for (let i = 0; i < count; i++) {
        entities.spawnCoin(CFG.LANE_X[lane], y, zStart + i * step);
      }
    }

    function spawnCoinArc(lane, zCenter) {
      for (let i = -2; i <= 2; i++) {
        const t = (i + 2) / 4;
        const y = 0.95 + Math.sin(t * Math.PI) * 2.15;
        entities.spawnCoin(CFG.LANE_X[lane], y, zCenter + i * 1.45);
      }
    }

    function generateChunk(zStart, distanceMeters) {
      chunkIndex++;
      // Pick pattern weighted by distance difficulty
      const late = distanceMeters > 260;
      const mid = distanceMeters > 90;

      // Golden rule: always pick at least one free/passable lane
      const safeLane = Math.floor(Math.random() * 3);
      const otherLanes = [0, 1, 2].filter((l) => l !== safeLane);

      const roll = Math.random();
      if (chunkIndex <= 1) {
        // Gentle opening chunk
        spawnCoinLine(1, zStart + 4, 6, 0.95, 2.1);
        entities.spawnObstacle("low_barrier", 0, zStart + 16);
        entities.spawnObstacle("high_barrier", 2, zStart + 16);
      } else if (roll < 0.24) {
        // Tram + yellow chevron ramp + roof coins, safe lane free with line
        const tramLane = otherLanes[0];
        entities.spawnObstacle("ramp", tramLane, zStart + 6.2);
        entities.spawnObstacle("tram", tramLane, zStart + 14.0);
        spawnCoinLine(tramLane, zStart + 10.2, 5, 3.6, 2.0);
        spawnCoinLine(safeLane, zStart + 5, 6, 0.95, 2.2);
        if (Math.random() < 0.55) {
          entities.spawnObstacle("low_barrier", otherLanes[1], zStart + 18);
        }
      } else if (roll < 0.48) {
        // Low & high barriers row (all lanes passable by jumping/rolling, safeLane empty)
        entities.spawnObstacle("low_barrier", otherLanes[0], zStart + 10);
        spawnCoinArc(otherLanes[0], zStart + 10);
        entities.spawnObstacle("high_barrier", otherLanes[1], zStart + 20);
        spawnCoinLine(otherLanes[1], zStart + 18, 4, 0.65, 1.5);
        spawnCoinLine(safeLane, zStart + 6, 6, 0.95, 2.2);
      } else if (roll < 0.72) {
        // Twin trams leaving 1 crystal-clear escape lane
        entities.spawnObstacle("tram", otherLanes[0], zStart + 13);
        entities.spawnObstacle("tram", otherLanes[1], zStart + 13);
        spawnCoinLine(safeLane, zStart + 6, 8, 0.95, 2.2);
      } else if (late && roll < 0.88) {
        // Moving rail cart + cones
        entities.spawnObstacle("rail_cart", otherLanes[0], zStart + 15);
        entities.spawnObstacle("cone", otherLanes[1], zStart + 10);
        entities.spawnObstacle("cone", otherLanes[1], zStart + 22);
        spawnCoinLine(safeLane, zStart + 6, 7, 0.95, 2.0);
      } else {
        // Slalom cones + jump barrier
        entities.spawnObstacle(mid ? "cone" : "low_barrier", otherLanes[0], zStart + 9);
        entities.spawnObstacle("high_barrier", otherLanes[1], zStart + 16);
        entities.spawnObstacle("low_barrier", otherLanes[0], zStart + 24);
        spawnCoinArc(otherLanes[0], zStart + 24);
        spawnCoinLine(safeLane, zStart + 4, 6, 0.95, 2.0);
      }

      // Periodic power-up pickup on the safe lane
      if (chunkIndex % 3 === 0) {
        const order = CFG.POWERUP_ORDER;
        const pType = order[Math.floor(Math.random() * order.length)];
        entities.spawnPickup(pType, safeLane, zStart + 25, 1.3);
      }
    }

    function reset() {
      sleeperScroll = 0;
      nextChunkZ = 28;
      chunkIndex = 0;
      for (let i = 0; i < BLD_COUNT; i++) {
        bldData[i].z = -6 + Math.floor(i / 2) * 10.5;
        bldData[i].palIdx = -1;
      }
      for (let i = 0; i < PROP_COUNT; i++) propZ[i] = i * 11;
      for (let i = 0; i < sideSigns.length; i++) {
        sideSigns[i].position.z = 24 + i * 32;
      }
      syncBuildings(0);
      syncSleepers();
      syncLampPosts();
      for (let k = 0; k < CFG.CHUNKS_AHEAD; k++) {
        generateChunk(nextChunkZ, 0);
        nextChunkZ += CFG.CHUNK_LENGTH;
      }
    }

    function update(dt, speed, distanceMeters, running) {
      if (!running) {
        syncBuildings(0);
        syncSleepers();
        syncLampPosts();
        return;
      }
      const dz = speed * dt;
      sleeperScroll = (sleeperScroll + dz) % CFG.SLEEPER_SPACING;
      nextChunkZ -= dz;

      for (let i = 0; i < BLD_COUNT; i++) {
        bldData[i].z -= dz;
        if (bldData[i].z < -18) bldData[i].z += 14 * 10.5;
      }
      for (let i = 0; i < PROP_COUNT; i++) {
        propZ[i] -= dz;
        if (propZ[i] < -12) propZ[i] += PROP_COUNT * 11;
      }
      for (let i = 0; i < sideSigns.length; i++) {
        sideSigns[i].position.z -= dz;
        if (sideSigns[i].position.z < -12) sideSigns[i].position.z += 128;
      }

      // Light chimney smoke in background
      chimneyTimer -= dt;
      if (chimneyTimer <= 0) {
        chimneyTimer = 0.45;
        const b = bldData[Math.floor(Math.random() * BLD_COUNT)];
        if (b.z > 10 && b.z < 90) {
          entities.emitParticle(b.x, b.h + 1.0, b.z, (Math.random() - 0.5) * 0.6, 2.2, 0, "#eaf3fb", 1.1, 2.1);
        }
      }

      while (nextChunkZ < CFG.CHUNKS_AHEAD * CFG.CHUNK_LENGTH) {
        generateChunk(nextChunkZ, distanceMeters);
        nextChunkZ += CFG.CHUNK_LENGTH;
      }

      syncBuildings(distanceMeters);
      syncSleepers();
      syncLampPosts();
    }

    reset();
    return { reset, update };
  }

  window.FrostDashWorld = { createWorld };
})();
