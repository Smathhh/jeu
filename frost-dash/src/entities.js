// ==================== FROST DASH — POOLED ENTITIES, PARTICLES & COLLISIONS ====================
(function () {
  "use strict";

  const THREE = window.THREE;
  const CFG = window.FrostDashConfig;

  function makeStripeTexture(c1, c2, diagonal) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = c1;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = c2;
    if (diagonal) {
      for (let i = -128; i < 256; i += 36) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + 18, 0);
        g.lineTo(i - 110, 128);
        g.lineTo(i - 128, 128);
        g.closePath();
        g.fill();
      }
    } else {
      // Yellow chevron texture for ramp
      g.lineWidth = 14;
      g.strokeStyle = c2;
      for (let y = 20; y < 140; y += 38) {
        g.beginPath();
        g.moveTo(16, y + 18);
        g.lineTo(64, y - 4);
        g.lineTo(112, y + 18);
        g.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function makeBlobShadowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, "rgba(27,36,51,0.52)");
    grad.addColorStop(0.65, "rgba(27,36,51,0.2)");
    grad.addColorStop(1, "rgba(27,36,51,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createEntities(scene) {
    const shadowTex = makeBlobShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      map: makeStripeTexture("#e63946", "#ffffff", true),
      flatShading: true,
      roughness: 0.7
    });
    const chevronMat = new THREE.MeshStandardMaterial({
      map: makeStripeTexture("#ffd23f", "#1b2433", false),
      flatShading: true,
      roughness: 0.65
    });

    const lowMat = new THREE.MeshStandardMaterial({ color: "#ff7a2f", flatShading: true, roughness: 0.72 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, roughness: 0.78 });
    const tramBodyMat = new THREE.MeshStandardMaterial({ color: "#2ec4b6", flatShading: true, roughness: 0.55 });
    const tramStripeMat = new THREE.MeshStandardMaterial({ color: "#ffd23f", flatShading: true, roughness: 0.5 });
    const tramGlassMat = new THREE.MeshStandardMaterial({ color: "#1b2433", flatShading: true, roughness: 0.2, metalness: 0.4 });
    const tramRoofMat = new THREE.MeshStandardMaterial({ color: "#eaf3fb", flatShading: true, roughness: 0.85 });
    const coneMat = new THREE.MeshStandardMaterial({ color: "#ff7a2f", flatShading: true, roughness: 0.65 });
    const cartMat = new THREE.MeshStandardMaterial({ color: "#7b5cf0", flatShading: true, roughness: 0.55 });
    const metalMat = new THREE.MeshStandardMaterial({ color: "#2b3a55", flatShading: true, roughness: 0.6, metalness: 0.4 });

    function makeBlobShadow(w, d) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMat);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.03;
      return m;
    }

    // ==================== OBSTACLE POOLS ====================
    function buildObstacleMesh(type) {
      const g = new THREE.Group();
      if (type === "tram") {
        // Length 10u, width 1.95u, roof height 2.8u
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.35, 10.0), tramBodyMat);
        body.position.y = 1.38;
        g.add(body);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 10.04), tramStripeMat);
        stripe.position.y = 1.05;
        g.add(stripe);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 9.9), tramRoofMat);
        roof.position.y = 2.68;
        g.add(roof);
        const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.72, 0.12), tramGlassMat);
        frontGlass.position.set(0, 1.95, -5.0);
        g.add(frontGlass);
        const backGlass = frontGlass.clone();
        backGlass.position.z = 5.0;
        g.add(backGlass);
        [-0.58, 0.58].forEach((lx) => {
          const light = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8),
            new THREE.MeshBasicMaterial({ color: "#ffd23f" })
          );
          light.rotation.x = Math.PI / 2;
          light.position.set(lx, 0.78, -5.02);
          g.add(light);
        });
        g.add(makeBlobShadow(2.4, 10.8));
      } else if (type === "ramp") {
        // Wedge leading from y=0 (at -Z end) up to y=2.75 (at +Z end), length 5.6u
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.lineTo(5.6, 0);
        shape.lineTo(5.6, 2.75);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.84, bevelEnabled: false });
        geo.rotateY(-Math.PI / 2);
        geo.translate(0.92, 0, -2.8);
        const wedge = new THREE.Mesh(geo, tramStripeMat);
        g.add(wedge);
        // Sloped top chevron deck
        const deck = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 6.24), chevronMat);
        deck.rotation.x = -Math.PI / 2 + Math.atan2(2.75, 5.6);
        deck.position.set(0, 1.4, 0);
        g.add(deck);
        g.add(makeBlobShadow(2.2, 6.0));
      } else if (type === "low_barrier") {
        // Jumpable barrier height 1.05u
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 0.34), lowMat);
        board.position.y = 0.76;
        g.add(board);
        const band = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 0.38), whiteMat);
        band.position.y = 0.76;
        g.add(band);
        [-0.72, 0.72].forEach((px) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.24), metalMat);
          leg.position.set(px, 0.36, 0);
          g.add(leg);
        });
        g.add(makeBlobShadow(2.2, 1.1));
      } else if (type === "high_barrier") {
        // Roll-under barrier: clearance below 1.25u, top at 2.65u
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.05, 0.36), stripeMat);
        board.position.y = 1.9;
        g.add(board);
        [-0.86, 0.86].forEach((px) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.22), metalMat);
          post.position.set(px, 1.25, 0);
          g.add(post);
        });
        g.add(makeBlobShadow(2.2, 0.9));
      } else if (type === "cone") {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), metalMat);
        base.position.y = 0.06;
        g.add(base);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 8), coneMat);
        cone.position.y = 0.56;
        g.add(cone);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.18, 8), whiteMat);
        collar.position.y = 0.6;
        g.add(collar);
        g.add(makeBlobShadow(1.1, 1.1));
      } else if (type === "rail_cart") {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 2.2), cartMat);
        box.position.y = 0.74;
        g.add(box);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 2.28), tramStripeMat);
        rim.position.y = 1.26;
        g.add(rim);
        [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].forEach(([wx, wz]) => {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8), metalMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(wx, 0.22, wz);
          g.add(wh);
        });
        g.add(makeBlobShadow(2.0, 2.6));
      }
      g.visible = false;
      scene.add(g);
      return g;
    }

    const poolSizes = { tram: 14, ramp: 8, low_barrier: 16, high_barrier: 16, cone: 14, rail_cart: 6 };
    const obstaclePools = {};
    Object.keys(poolSizes).forEach((type) => {
      obstaclePools[type] = [];
      for (let i = 0; i < poolSizes[type]; i++) {
        obstaclePools[type].push({
          type,
          active: false,
          mesh: buildObstacleMesh(type),
          lane: 1,
          x: 0,
          z: 0,
          halfW: 0.9,
          halfD: 0.25,
          minY: 0,
          maxY: 1.0,
          nearMissed: false,
          hit: false,
          moveDir: 1,
          moveTimer: 0
        });
      }
    });

    function spawnObstacle(type, lane, z) {
      const pool = obstaclePools[type];
      if (!pool) return null;
      let item = null;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) { item = pool[i]; break; }
      }
      if (!item) return null;
      item.active = true;
      item.lane = lane;
      item.x = CFG.LANE_X[lane];
      item.z = z;
      item.nearMissed = false;
      item.hit = false;
      item.moveDir = lane === 0 ? 1 : (lane === 2 ? -1 : (Math.random() < 0.5 ? 1 : -1));
      item.moveTimer = 0.4 + Math.random() * 1.2;

      if (type === "tram") {
        item.halfW = 0.94; item.halfD = 5.0; item.minY = 0; item.maxY = 2.82;
      } else if (type === "ramp") {
        item.halfW = 0.92; item.halfD = 2.8; item.minY = 0; item.maxY = 2.75;
      } else if (type === "low_barrier") {
        item.halfW = 0.88; item.halfD = 0.25; item.minY = 0; item.maxY = 1.05;
      } else if (type === "high_barrier") {
        item.halfW = 0.92; item.halfD = 0.25; item.minY = 1.28; item.maxY = 2.52;
      } else if (type === "cone") {
        item.halfW = 0.42; item.halfD = 0.42; item.minY = 0; item.maxY = 1.0;
      } else if (type === "rail_cart") {
        item.halfW = 0.84; item.halfD = 1.1; item.minY = 0; item.maxY = 1.32;
      }

      item.mesh.position.set(item.x, 0, item.z);
      item.mesh.visible = true;
      return item;
    }

    // ==================== INSTANCED COINS (1 DRAW CALL) ====================
    const MAX_COINS = 240;
    const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: CFG.COLORS.yellow,
      roughness: 0.28,
      metalness: 0.55,
      emissive: "#b88200",
      emissiveIntensity: 0.2
    });
    const coinInst = new THREE.InstancedMesh(coinGeo, coinMat, MAX_COINS);
    coinInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(coinInst);

    const coins = new Array(MAX_COINS);
    for (let i = 0; i < MAX_COINS; i++) {
      coins[i] = { active: false, x: 0, y: 0, z: 0, pulled: false };
    }

    function spawnCoin(x, y, z) {
      for (let i = 0; i < MAX_COINS; i++) {
        if (!coins[i].active) {
          coins[i].active = true;
          coins[i].x = x;
          coins[i].y = y;
          coins[i].z = z;
          coins[i].pulled = false;
          return;
        }
      }
    }

    // ==================== POWER-UP PICKUPS POOL ====================
    const MAX_PICKUPS = 12;
    const pickups = [];
    const pickupGeo = new THREE.OctahedronGeometry(0.46, 0);
    for (let i = 0; i < MAX_PICKUPS; i++) {
      const m = new THREE.Mesh(
        pickupGeo,
        new THREE.MeshStandardMaterial({ color: "#ff7a2f", flatShading: true, roughness: 0.3, emissive: "#ffffff", emissiveIntensity: 0.18 })
      );
      m.visible = false;
      scene.add(m);
      pickups.push({ active: false, type: "magnet", x: 0, y: 1.2, z: 0, mesh: m });
    }

    function spawnPickup(type, lane, z, y = 1.25) {
      for (let i = 0; i < MAX_PICKUPS; i++) {
        if (!pickups[i].active) {
          const p = pickups[i];
          const def = CFG.POWERUPS[type];
          p.active = true;
          p.type = type;
          p.x = CFG.LANE_X[lane];
          p.y = y;
          p.z = z;
          p.mesh.material.color.set(def.color);
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.visible = true;
          return;
        }
      }
    }

    // ==================== INSTANCED PARTICLES (1 DRAW CALL) ====================
    const MAX_PARTICLES = 160;
    const partGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const partMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    const partInst = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    partInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(partInst);

    const particles = new Array(MAX_PARTICLES);
    const tmpColor = new THREE.Color();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particles[i] = { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5, scale: 1 };
      partInst.setColorAt(i, tmpColor.set("#ffffff"));
    }

    function emitParticle(x, y, z, vx, vy, vz, colorHex, life, scale) {
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const pt = particles[i];
        if (!pt.active) {
          pt.active = true;
          pt.x = x; pt.y = y; pt.z = z;
          pt.vx = vx; pt.vy = vy; pt.vz = vz;
          pt.life = life;
          pt.maxLife = life;
          pt.scale = scale;
          tmpColor.set(colorHex);
          partInst.setColorAt(i, tmpColor);
          if (partInst.instanceColor) partInst.instanceColor.needsUpdate = true;
          return;
        }
      }
    }

    function emitBurst(x, y, z, colorHex, count, spread) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const spd = (0.4 + Math.random() * 0.8) * spread;
        emitParticle(
          x, y, z,
          Math.cos(a) * spd,
          1.2 + Math.random() * spread * 0.8,
          Math.sin(a) * spd,
          colorHex,
          0.35 + Math.random() * 0.25,
          0.7 + Math.random() * 0.6
        );
      }
    }

    // Character blob shadows
    const playerShadow = makeBlobShadow(1.15, 0.95);
    const rivoShadow = makeBlobShadow(1.05, 0.85);
    const wardenShadow = makeBlobShadow(1.85, 1.5);
    scene.add(playerShadow, rivoShadow, wardenShadow);

    // Reusable scratch dummy (ZERO allocations in update!)
    const dummy = new THREE.Object3D();

    // ==================== SUPPORT HEIGHT (TRAM ROOF + RAMP) ====================
    function getSupportHeight(x, z, currentY) {
      let best = 0;
      const ramps = obstaclePools.ramp;
      for (let i = 0; i < ramps.length; i++) {
        const r = ramps[i];
        if (!r.active) continue;
        if (Math.abs(x - r.x) < 1.0 && Math.abs(z - r.z) <= r.halfD + 0.15) {
          const t = THREE.MathUtils.clamp((z - (r.z - r.halfD)) / (r.halfD * 2), 0, 1);
          const h = t * r.maxY;
          if (h > best) best = h;
        }
      }
      const trams = obstaclePools.tram;
      for (let i = 0; i < trams.length; i++) {
        const tr = trams[i];
        if (!tr.active) continue;
        if (Math.abs(x - tr.x) < 1.0 && Math.abs(z - tr.z) <= tr.halfD + 0.1) {
          if (currentY >= tr.maxY - 0.65 && tr.maxY > best) {
            best = tr.maxY;
          }
        }
      }
      return best;
    }

    // Helper for AI lookahead
    function findObstacleAt(lane, zMin, zMax) {
      const types = Object.keys(obstaclePools);
      for (let ti = 0; ti < types.length; ti++) {
        const pool = obstaclePools[types[ti]];
        for (let i = 0; i < pool.length; i++) {
          const o = pool[i];
          if (!o.active || o.type === "ramp") continue;
          if (o.lane !== lane) continue;
          if (o.z + o.halfD >= zMin && o.z - o.halfD <= zMax) return o;
        }
      }
      return null;
    }

    function updateAndSync(dt, speed, worldTime, player) {
      const dz = speed * dt;
      let hitResult = null;
      let collectedCoins = 0;
      let collectedPickup = null;
      let nearMissedCount = 0;

      // Update obstacles + collisions
      const pHalfW = CFG.PLAYER_HALF_W * CFG.HITBOX_SHRINK;
      const pHalfD = CFG.PLAYER_HALF_D * CFG.HITBOX_SHRINK;
      const pHeight = (player.isRolling ? CFG.PLAYER_HEIGHT * 0.5 : CFG.PLAYER_HEIGHT) * CFG.HITBOX_SHRINK;
      const pMinY = player.y;
      const pMaxY = player.y + pHeight;

      const types = Object.keys(obstaclePools);
      for (let ti = 0; ti < types.length; ti++) {
        const pool = obstaclePools[types[ti]];
        for (let i = 0; i < pool.length; i++) {
          const o = pool[i];
          if (!o.active) continue;
          o.z -= dz;

          // Moving rail_cart changes lane smoothly
          if (o.type === "rail_cart") {
            o.moveTimer -= dt;
            if (o.moveTimer <= 0 && o.z > 8 && o.z < 55) {
              o.moveTimer = 1.6;
              let nextLane = o.lane + o.moveDir;
              if (nextLane < 0 || nextLane > 2) { o.moveDir *= -1; nextLane = o.lane + o.moveDir; }
              o.lane = nextLane;
            }
            const tx = CFG.LANE_X[o.lane];
            o.x += (tx - o.x) * Math.min(1, dt * 6);
          }

          o.mesh.position.set(o.x, 0, o.z);
          if (o.z < -16) {
            o.active = false;
            o.mesh.visible = false;
            continue;
          }

          // Skip collision on ramps (they lift you onto trams)
          if (o.type === "ramp") continue;

          // Near-miss bonus check
          if (!o.nearMissed && !o.hit && o.z < -0.5 && o.z > -2.5) {
            const dxAbs = Math.abs(player.x - o.x);
            if (dxAbs > o.halfW + pHalfW && dxAbs < o.halfW + pHalfW + 1.15 && Math.abs(pMinY - o.minY) < 2.2) {
              o.nearMissed = true;
              nearMissedCount++;
            }
          }

          // AABB check (player is at z = 0)
          if (o.hit || player.invuln > 0) continue;
          const overlapZ = (o.z - o.halfD) <= pHalfD && (o.z + o.halfD) >= -pHalfD;
          const overlapX = Math.abs(player.x - o.x) < (o.halfW + pHalfW);
          const overlapY = pMaxY > o.minY && pMinY < (o.maxY - (o.type === "tram" ? 0.55 : 0.05));

          if (overlapX && overlapZ && overlapY) {
            // Determine frontal vs lateral hit
            const isSide = Math.abs(player.x - o.x) > o.halfW * 0.62 && player.isSwitching;
            o.hit = true;
            if (isSide || o.type === "cone") {
              hitResult = "stumble";
            } else {
              hitResult = "crash";
            }
          }
        }
      }

      // Coins (InstancedMesh)
      const magnetActive = player.powers.magnet > 0;
      const magnetR = CFG.POWERUPS.magnet.radius;
      let ci = 0;
      for (let i = 0; i < MAX_COINS; i++) {
        const c = coins[i];
        if (!c.active) continue;
        c.z -= dz;
        if (magnetActive) {
          const dx = player.x - c.x;
          const dy = (player.y + 0.9) - c.y;
          const distSq = dx * dx + dy * dy + c.z * c.z;
          if (distSq < magnetR * magnetR || c.pulled) {
            c.pulled = true;
            c.x += dx * Math.min(1, dt * 14);
            c.y += dy * Math.min(1, dt * 14);
            c.z -= c.z * Math.min(1, dt * 14);
          }
        }
        // Collect check
        const cdx = c.x - player.x;
        const cdy = c.y - (player.y + 0.9);
        if (cdx * cdx + cdy * cdy + c.z * c.z < 1.1) {
          collectedCoins++;
          emitBurst(c.x, c.y, 0, CFG.COLORS.yellow, 4, 2.5);
          c.active = false;
          continue;
        }
        if (c.z < -12) { c.active = false; continue; }
        dummy.position.set(c.x, c.y + Math.sin(worldTime * 4 + c.z) * 0.08, c.z);
        dummy.rotation.set(0, worldTime * 3.2 + c.z * 0.3, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        coinInst.setMatrixAt(ci++, dummy.matrix);
      }
      coinInst.count = ci;
      coinInst.instanceMatrix.needsUpdate = true;

      // Power-up pickups
      for (let i = 0; i < MAX_PICKUPS; i++) {
        const p = pickups[i];
        if (!p.active) continue;
        p.z -= dz;
        p.mesh.position.set(p.x, p.y + Math.sin(worldTime * 3.6 + i) * 0.14, p.z);
        p.mesh.rotation.y = worldTime * 2.4;
        if (Math.abs(p.x - player.x) < 1.0 && Math.abs(p.z) < 1.0 && Math.abs(p.y - (player.y + 0.9)) < 1.5) {
          collectedPickup = p.type;
          emitBurst(p.x, p.y, 0, CFG.POWERUPS[p.type].color, 10, 4.0);
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        if (p.z < -12) { p.active = false; p.mesh.visible = false; }
      }

      // Particles (InstancedMesh)
      let pi = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const pt = particles[i];
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) { pt.active = false; continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt - dz * 0.35;
        pt.vy -= 5.0 * dt;
        const s = pt.scale * (pt.life / pt.maxLife);
        dummy.position.set(pt.x, pt.y, pt.z);
        dummy.rotation.set(pt.life * 6, pt.life * 4, 0);
        dummy.scale.setScalar(Math.max(0.01, s));
        dummy.updateMatrix();
        partInst.setMatrixAt(pi++, dummy.matrix);
      }
      partInst.count = pi;
      partInst.instanceMatrix.needsUpdate = true;

      return { hitResult, collectedCoins, collectedPickup, nearMissedCount };
    }

    function clearAll() {
      Object.keys(obstaclePools).forEach((type) => {
        const pool = obstaclePools[type];
        for (let i = 0; i < pool.length; i++) {
          pool[i].active = false;
          pool[i].mesh.visible = false;
        }
      });
      for (let i = 0; i < MAX_COINS; i++) coins[i].active = false;
      coinInst.count = 0;
      coinInst.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < MAX_PICKUPS; i++) {
        pickups[i].active = false;
        pickups[i].mesh.visible = false;
      }
      for (let i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
      partInst.count = 0;
      partInst.instanceMatrix.needsUpdate = true;
    }

    return {
      spawnObstacle,
      spawnCoin,
      spawnPickup,
      emitParticle,
      emitBurst,
      getSupportHeight,
      findObstacleAt,
      updateAndSync,
      clearAll,
      playerShadow,
      rivoShadow,
      wardenShadow
    };
  }

  window.FrostDashEntities = { createEntities };
})();
