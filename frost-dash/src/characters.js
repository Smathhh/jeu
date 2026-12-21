// ==================== FROST DASH — PROCEDURAL TOY 3D CHARACTERS ====================
(function () {
  "use strict";

  const THREE = window.THREE;
  const CFG = window.FrostDashConfig;

  const matCache = new Map();
  function mat(color, roughness = 0.8, metalness = 0.05, emissive = null, emissiveIntensity = 0) {
    const key = `${color}_${roughness}_${metalness}_${emissive || ""}_${emissiveIntensity}`;
    if (matCache.has(key)) return matCache.get(key);
    const opts = {
      color,
      flatShading: true,
      roughness,
      metalness
    };
    if (emissive) {
      opts.emissive = emissive;
      opts.emissiveIntensity = emissiveIntensity;
    }
    const m = new THREE.MeshStandardMaterial(opts);
    matCache.set(key, m);
    return m;
  }

  const outlineMat = new THREE.MeshBasicMaterial({
    color: CFG.COLORS.outline,
    side: THREE.BackSide
  });

  function addOutline(mesh, scale = 1.05) {
    const hull = new THREE.Mesh(mesh.geometry, outlineMat);
    hull.scale.setScalar(scale);
    mesh.add(hull);
    return mesh;
  }

  function makeBox(w, h, d, m, outline = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    return outline ? addOutline(mesh, 1.045) : mesh;
  }

  function makeSphere(r, m, wSeg = 10, hSeg = 8, outline = false) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, wSeg, hSeg), m);
    return outline ? addOutline(mesh, 1.045) : mesh;
  }

  function makeCapsule(r, len, m, outline = false) {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 8), m);
    return outline ? addOutline(mesh, 1.05) : mesh;
  }

  function makeBadgeTexture(text, bgColor, textColor) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = bgColor;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = textColor;
    g.font = "900 72px system-ui, -apple-system, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function addFace(head, opts) {
    const eyeMat = mat("#0d1321", 0.15, 0.2);
    const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    const browMat = mat(opts.browColor || "#2b211a", 0.8);
    const eyeY = opts.eyeY ?? 0.02;
    const eyeZ = 0.245;

    [-0.1, 0.1].forEach((ex, i) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
      eye.position.set(ex, eyeY, eyeZ);
      if (opts.squint) eye.scale.set(1.1, 0.65, 0.8);
      head.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glintMat);
      glint.position.set(ex + 0.018, eyeY + 0.018, eyeZ + 0.038);
      head.add(glint);

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.065, 3, 5), browMat);
      brow.rotation.z = Math.PI / 2 + (opts.browTilt ? opts.browTilt[i] : 0);
      brow.position.set(ex, eyeY + 0.088 + (opts.browRaise && i === 1 ? 0.022 : 0), eyeZ - 0.01);
      head.add(brow);
    });

    if (opts.cheeks) {
      const cMat = mat("#ffb4a2", 0.9);
      const freckleMat = mat("#6b4423", 0.9);
      [-0.14, 0.14].forEach((cx) => {
        const ch = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), cMat);
        ch.scale.set(1.1, 0.75, 0.45);
        ch.position.set(cx, -0.055, eyeZ - 0.02);
        head.add(ch);
        for (let f = 0; f < 3; f++) {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.008, 4, 4), freckleMat);
          fr.position.set(cx + (f - 1) * 0.022, -0.048 + (f === 1 ? 0.012 : 0), eyeZ + 0.002);
          head.add(fr);
        }
      });
    }

    // Smile mouth
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(opts.smirk ? 0.048 : 0.062, 0.014, 5, 10, Math.PI),
      mat("#5a1f1f", 0.7)
    );
    smile.rotation.z = Math.PI + (opts.smirk ? 0.25 : 0);
    smile.position.set(opts.smirk ? 0.025 : 0, -0.085, eyeZ - 0.005);
    head.add(smile);
  }

  function makeStarRing() {
    const group = new THREE.Group();
    const starMat = mat(CFG.COLORS.yellow, 0.35, 0.1, CFG.COLORS.yellow, 0.5);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), starMat);
      star.position.set(Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38);
      group.add(star);
    }
    group.position.y = 0.46;
    group.visible = false;
    return group;
  }

  function makeChainAccessory(segments, segLen, rTop, rBot, colorA, colorB) {
    const chain = [];
    let parent = new THREE.Group();
    const rootChain = parent;
    for (let i = 0; i < segments; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, i === 0 ? 0 : -segLen);
      const seg = new THREE.Mesh(
        new THREE.CapsuleGeometry(THREE.MathUtils.lerp(rTop, rBot, i / Math.max(1, segments - 1)), segLen * 0.55, 3, 6),
        mat(i % 2 === 0 ? colorA : (colorB || colorA), 0.78)
      );
      seg.rotation.x = Math.PI / 2;
      seg.position.z = -segLen * 0.48;
      pivot.add(seg);
      parent.add(pivot);
      chain.push(pivot);
      parent = pivot;
    }
    return { root: rootChain, segments: chain };
  }

  // ==================== BUILD HUMAN RUNNERS (4 HEADS TALL: ~2.0u) ====================
  function createRunner(charId) {
    const isBolt = charId === "bolt";
    const isNubi = charId === "nubi";
    const isZuri = charId === "zuri";
    const isMiro = charId === "miro";

    const root = new THREE.Group();
    const hips = new THREE.Group();
    hips.position.y = 0.74;
    root.add(hips);

    const torso = new THREE.Group();
    torso.position.y = 0.02;
    hips.add(torso);

    const head = new THREE.Group();
    head.position.y = 0.78;
    torso.add(head);

    const armL = new THREE.Group();
    const armR = new THREE.Group();
    const shoulderX = isBolt ? 0.36 : 0.29;
    armL.position.set(shoulderX, 0.48, 0);
    armR.position.set(-shoulderX, 0.48, 0);
    torso.add(armL, armR);

    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(0.135, -0.02, 0);
    legR.position.set(-0.135, -0.02, 0);
    hips.add(legL, legR);

    const skinColor = isMiro ? "#e0a77a" : isZuri ? "#8a5a3c" : isBolt ? "#f2c9a0" : "#c68642";
    const topColor = isMiro ? "#ff7a2f" : isZuri ? "#ffd23f" : isBolt ? "#7b5cf0" : "#8fe3c7";
    const pantsColor = isMiro ? "#2b3a55" : isZuri ? "#7b5cf0" : isBolt ? "#6b8e23" : "#ff8fab";
    const shoeColor = isMiro ? "#ffffff" : isZuri ? "#ffffff" : isBolt ? "#ff7a2f" : "#3b82f6";
    const soleColor = isMiro ? "#2ec4b6" : isZuri ? "#e63946" : isBolt ? "#2b3a55" : "#ffffff";
    const handColor = isZuri ? "#2ec4b6" : isNubi ? "#ffffff" : skinColor;

    // Connected rounded pelvis block so torso & legs never show a gap
    const pelvis = makeBox(isBolt ? 0.48 : 0.41, 0.18, 0.29, mat(pantsColor, 0.82), true);
    pelvis.position.y = -0.02;
    hips.add(pelvis);

    // Rounded trapezoidal torso
    const torsoShapeW = isBolt ? 0.56 : 0.44;
    const chest = makeBox(torsoShapeW, 0.52, 0.32, mat(topColor, 0.78), true);
    chest.position.y = 0.27;
    torso.add(chest);

    const bellyColor = isMiro ? "#fff1d6" : isZuri ? "#ffffff" : isBolt ? "#9aa3b2" : "#ffffff";
    const belly = makeBox(torsoShapeW * 0.62, 0.38, 0.06, mat(bellyColor, 0.85));
    belly.position.set(0, 0.24, 0.145);
    torso.add(belly);

    // Collar / trim details
    if (isBolt) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 10), mat("#fff1d6", 0.9));
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.52;
      torso.add(collar);
    } else if (isZuri) {
      const collar = makeBox(0.32, 0.1, 0.28, mat("#ffd23f", 0.75));
      collar.position.y = 0.54;
      torso.add(collar);
    } else if (isNubi) {
      const furTrim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 6, 12), mat("#ffffff", 0.95));
      furTrim.rotation.x = Math.PI / 2;
      furTrim.position.y = 0.5;
      torso.add(furTrim);
    }

    // Head (diameter 0.5u => radius 0.26)
    const headMesh = makeSphere(0.265, mat(skinColor, 0.78), 12, 10, true);
    head.add(headMesh);
    addFace(head, {
      browColor: isZuri ? "#1f3a40" : isBolt ? "#1e1e1e" : "#3b261a",
      browRaise: isMiro,
      squint: isZuri,
      smirk: isZuri,
      cheeks: isNubi,
      browTilt: isMiro ? [0.12, -0.14] : isBolt ? [0.16, -0.16] : [0, 0]
    });

    // Arms (capsules + sphere hands)
    [armL, armR].forEach((arm, idx) => {
      const sleeve = makeCapsule(isBolt ? 0.085 : 0.072, 0.24, mat(topColor, 0.8), true);
      sleeve.position.y = -0.17;
      arm.add(sleeve);
      const hand = makeSphere(isNubi ? 0.085 : 0.07, mat(handColor, 0.75));
      hand.position.y = -0.36;
      arm.add(hand);
      arm.userData.side = idx === 0 ? 1 : -1;
    });

    // Legs (capsules + rounded shoes)
    [legL, legR].forEach((leg) => {
      const legMesh = makeCapsule(isBolt ? 0.095 : 0.082, 0.34, mat(pantsColor, 0.82), true);
      legMesh.position.y = -0.26;
      leg.add(legMesh);

      const shoe = makeBox(0.18, 0.13, 0.31, mat(shoeColor, 0.72), true);
      shoe.position.set(0, -0.58, 0.06);
      leg.add(shoe);

      const sole = makeBox(0.19, 0.045, 0.33, mat(soleColor, 0.75));
      sole.position.set(0, -0.64, 0.06);
      leg.add(sole);

      if (isZuri) {
        const boltMark = makeBox(0.03, 0.07, 0.11, mat("#e63946", 0.6));
        boltMark.rotation.x = -0.4;
        boltMark.position.set(0.095, -0.56, 0.08);
        leg.add(boltMark);
      }
    });

    // Character-specific silhouettes & animated accessories
    let springChain = null;
    let blinkLed = null;
    let beltCanteen = null;
    let moonPlush = null;

    if (isMiro) {
      // Red-panda hood + ears + ski goggles + yellow backpack + striped tail
      const hood = makeSphere(0.295, mat("#ff7a2f", 0.8), 10, 8);
      hood.scale.set(1.04, 0.82, 1.02);
      hood.position.set(0, 0.11, -0.055);
      head.add(hood);

      [-0.2, 0.2].forEach((ex) => {
        const ear = makeSphere(0.095, mat("#ff7a2f", 0.8), 8, 7, true);
        ear.position.set(ex, 0.28, -0.02);
        head.add(ear);
        const tip = makeSphere(0.052, mat("#fff1d6", 0.85), 6, 6);
        tip.position.set(ex, 0.31, 0.02);
        head.add(tip);
      });

      // Ski goggles resting on forehead
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.028, 5, 16), mat("#2ec4b6", 0.7));
      strap.rotation.x = Math.PI / 2 - 0.18;
      strap.position.set(0, 0.15, -0.01);
      head.add(strap);

      [-0.095, 0.095].forEach((gx) => {
        const rim = makeBox(0.16, 0.11, 0.06, mat("#2ec4b6", 0.55));
        rim.position.set(gx, 0.185, 0.225);
        head.add(rim);
        const lens = makeBox(0.125, 0.075, 0.025, mat("#ffd23f", 0.25, 0.3, "#ffd23f", 0.22));
        lens.position.set(gx, 0.185, 0.255);
        head.add(lens);
      });

      // Yellow backpack + green strap
      const pack = makeBox(0.32, 0.36, 0.18, mat("#ffd23f", 0.75), true);
      pack.position.set(0, 0.28, -0.22);
      torso.add(pack);
      const greenStrap = makeBox(0.055, 0.36, 0.36, mat("#7ed321", 0.78));
      greenStrap.position.set(0.13, 0.31, 0);
      torso.add(greenStrap);

      // Striped red-panda tail
      const tail = makeChainAccessory(5, 0.14, 0.085, 0.06, "#ff7a2f", "#fff1d6");
      tail.root.position.set(0, 0.04, -0.18);
      hips.add(tail.root);
      springChain = tail.segments;
    } else if (isZuri) {
      // Yellow headband + 6-segment turquoise braid + belt canteen
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.036, 5, 16), mat("#ffd23f", 0.65));
      band.rotation.x = Math.PI / 2 - 0.14;
      band.position.y = 0.12;
      head.add(band);

      const hairCap = makeSphere(0.275, mat("#2ec4b6", 0.72), 10, 8);
      hairCap.scale.set(1.03, 0.78, 1.03);
      hairCap.position.set(0, 0.11, -0.04);
      head.add(hairCap);

      const braid = makeChainAccessory(6, 0.12, 0.072, 0.036, "#2ec4b6", "#1d9f93");
      braid.root.position.set(0, 0.08, -0.22);
      head.add(braid.root);
      springChain = braid.segments;

      // Belt canteen
      beltCanteen = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 8), mat("#2ec4b6", 0.4, 0.25));
      beltCanteen.position.set(-0.26, 0.05, 0.02);
      hips.add(beltCanteen);
    } else if (isBolt) {
      // Short black hair + shaved lightning + red headphones w/ blinking LED + 8-segment green scarf
      const hair = makeSphere(0.272, mat("#1e2028", 0.8), 10, 8);
      hair.scale.set(1.02, 0.74, 1.02);
      hair.position.set(0, 0.12, -0.02);
      head.add(hair);

      const shaved = makeBox(0.02, 0.09, 0.14, mat("#f2c9a0", 0.8));
      shaved.rotation.x = 0.45;
      shaved.position.set(0.26, 0.08, 0.02);
      head.add(shaved);

      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.03, 5, 16, Math.PI), mat("#e63946", 0.55));
      arc.position.y = 0.06;
      head.add(arc);

      [-0.29, 0.29].forEach((hx, i) => {
        const cup = makeSphere(0.095, mat("#e63946", 0.45), 8, 8, true);
        cup.scale.set(0.55, 1, 1);
        cup.position.set(hx, 0.03, 0);
        head.add(cup);
        if (i === 0) {
          blinkLed = makeSphere(0.024, mat("#7ed321", 0.2, 0, "#7ed321", 1.1), 6, 6);
          blinkLed.position.set(hx + 0.048, 0.03, 0.03);
          head.add(blinkLed);
        }
      });

      const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 6, 12), mat("#7ed321", 0.8));
      neckWrap.rotation.x = Math.PI / 2;
      neckWrap.position.y = 0.54;
      torso.add(neckWrap);

      const scarf = makeChainAccessory(8, 0.11, 0.075, 0.045, "#7ed321", "#5fb80d");
      scarf.root.position.set(0.12, 0.52, -0.18);
      torso.add(scarf.root);
      springChain = scarf.segments;
    } else if (isNubi) {
      // Cloud beanie + light-blue pompom + patched round backpack + moon plushie
      const cloudColors = mat("#ffffff", 0.92);
      [[0, 0.24, -0.02, 0.22], [-0.17, 0.2, -0.03, 0.16], [0.17, 0.2, -0.03, 0.16], [0, 0.22, 0.1, 0.15]].forEach(([x, y, z, r]) => {
        const puff = makeSphere(r, cloudColors, 8, 7);
        puff.position.set(x, y, z);
        head.add(puff);
      });
      const pom = makeSphere(0.078, mat("#87cefa", 0.85), 8, 6);
      pom.position.set(0, 0.44, -0.02);
      head.add(pom);

      const pack = makeSphere(0.19, mat("#ffd23f", 0.78), 10, 8, true);
      pack.scale.set(1, 1.05, 0.6);
      pack.position.set(0, 0.28, -0.22);
      torso.add(pack);

      [["#ff7a2f", -0.07, 0.32], ["#7b5cf0", 0.07, 0.24], ["#2ec4b6", 0, 0.38]].forEach(([c, px, py]) => {
        const patch = makeSphere(0.04, mat(c, 0.7), 6, 6);
        patch.scale.set(1, 1, 0.35);
        patch.position.set(px, py, -0.335);
        torso.add(patch);
      });

      moonPlush = makeSphere(0.068, mat("#fff3b0", 0.6, 0, "#ffd23f", 0.35), 8, 6);
      moonPlush.scale.set(0.8, 1.05, 0.55);
      moonPlush.position.set(0.18, 0.14, -0.28);
      torso.add(moonPlush);

      root.scale.setScalar(0.88);
    }

    const stars = makeStarRing();
    head.add(stars);

    return {
      id: charId,
      root,
      hips,
      torso,
      head,
      armL,
      armR,
      legL,
      legR,
      stars,
      springChain,
      blinkLed,
      beltCanteen,
      moonPlush,
      spinAngle: 0,
      baseScale: isNubi ? 0.88 : 1.0
    };
  }

  // ==================== BUILD RIVO (RIVAL AI ROBOT) ====================
  function createRivo() {
    const root = new THREE.Group();
    const hips = new THREE.Group();
    hips.position.y = 0.74;
    root.add(hips);

    const torso = new THREE.Group();
    torso.position.y = 0.02;
    hips.add(torso);

    const rivoPelvis = makeBox(0.41, 0.16, 0.28, mat(CFG.COLORS.rivoBlue, 0.45, 0.25), true);
    rivoPelvis.position.y = -0.02;
    hips.add(rivoPelvis);

    const head = new THREE.Group();
    head.position.y = 0.78;
    torso.add(head);

    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(0.3, 0.48, 0);
    armR.position.set(-0.3, 0.48, 0);
    torso.add(armL, armR);

    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(0.135, 0, 0);
    legR.position.set(-0.135, 0, 0);
    hips.add(legL, legR);

    // White torso with glowing "IA" badge
    const chest = makeBox(0.45, 0.52, 0.32, mat("#f8fbff", 0.5, 0.18), true);
    chest.position.y = 0.27;
    torso.add(chest);

    const iaTex = makeBadgeTexture("IA", "#0b192c", "#4cc9f0");
    const iaPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.24),
      new THREE.MeshBasicMaterial({ map: iaTex })
    );
    iaPlate.position.set(0, 0.29, 0.165);
    torso.add(iaPlate);
    const iaPlateBack = iaPlate.clone();
    iaPlateBack.rotation.y = Math.PI;
    iaPlateBack.position.z = -0.165;
    torso.add(iaPlateBack);

    // Glacier blue ovoid head + black screen visor + 2 white LED eyes + 2 triangular antennas
    const skull = makeSphere(0.26, mat(CFG.COLORS.rivoBlue, 0.42, 0.25), 12, 10, true);
    skull.scale.set(0.95, 1.08, 0.95);
    head.add(skull);

    const visor = makeBox(0.36, 0.19, 0.12, mat("#0e1726", 0.15, 0.4));
    visor.position.set(0, 0.02, 0.2);
    head.add(visor);

    const ledMat = mat("#ffffff", 0.1, 0, "#a8f0ff", 1.2);
    [-0.085, 0.085].forEach((lx) => {
      const eye = makeBox(0.08, 0.05, 0.03, ledMat);
      eye.position.set(lx, 0.02, 0.26);
      head.add(eye);
    });

    [-0.18, 0.18].forEach((ax, i) => {
      const ant = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 4), mat(CFG.COLORS.rivoBlue, 0.45, 0.2));
      ant.position.set(ax, 0.3, -0.02);
      ant.rotation.z = i === 0 ? 0.32 : -0.32;
      head.add(ant);
    });

    // Floating cyan chevron overhead
    const chevron = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.24, 4),
      new THREE.MeshBasicMaterial({ color: CFG.COLORS.rivoBlue })
    );
    chevron.rotation.x = Math.PI;
    chevron.position.y = 0.68;
    head.add(chevron);

    [armL, armR].forEach((arm) => {
      const s = makeCapsule(0.068, 0.24, mat(CFG.COLORS.rivoBlue, 0.45, 0.25), true);
      s.position.y = -0.17;
      arm.add(s);
      const h = makeSphere(0.065, mat("#f8fbff", 0.4));
      h.position.y = -0.36;
      arm.add(h);
    });
    [legL, legR].forEach((leg) => {
      const l = makeCapsule(0.078, 0.34, mat(CFG.COLORS.rivoBlue, 0.45, 0.25), true);
      l.position.y = -0.26;
      leg.add(l);
      const boot = makeBox(0.17, 0.12, 0.29, mat("#f8fbff", 0.4), true);
      boot.position.set(0, -0.58, 0.06);
      leg.add(boot);
    });

    return {
      id: "rivo",
      root,
      hips,
      torso,
      head,
      armL,
      armR,
      legL,
      legR,
      chevron,
      baseScale: 1.0
    };
  }

  // ==================== BUILD WARDEN-9 (BULKY GUARDIAN ROBOT, 2.6u) ====================
  function createWarden() {
    const root = new THREE.Group();
    const hips = new THREE.Group();
    hips.position.y = 0.62;
    root.add(hips);

    const torso = new THREE.Group();
    torso.position.y = 0.22;
    hips.add(torso);

    // Round mustard body + belly + rivets
    const body = makeSphere(0.68, mat(CFG.COLORS.wardenMustard, 0.62, 0.3), 12, 10, true);
    body.scale.set(1.06, 1.15, 0.96);
    body.position.y = 0.56;
    torso.add(body);

    const rivetMat = mat("#594726", 0.5, 0.6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const riv = makeSphere(0.04, rivetMat, 5, 5);
      riv.position.set(Math.cos(a) * 0.52, 0.22 + (i % 2) * 0.1, Math.sin(a) * 0.52 + 0.1);
      torso.add(riv);
    }

    const head = new THREE.Group();
    head.position.set(0, 1.38, 0.05);
    torso.add(head);

    const visor = makeBox(0.76, 0.28, 0.26, mat("#141b26", 0.25, 0.5), true);
    visor.position.set(0, -0.02, 0.36);
    head.add(visor);

    const eyeLantern = makeSphere(0.11, mat("#ffd23f", 0.15, 0, "#ffd23f", 1.3), 8, 8);
    eyeLantern.position.set(0, -0.02, 0.48);
    head.add(eyeLantern);

    // Grey metal-brush mustache
    const mushMat = mat("#8d97a6", 0.55, 0.65);
    [-0.18, 0.18].forEach((mx, i) => {
      const side = makeBox(0.28, 0.1, 0.1, mushMat);
      side.rotation.z = i === 0 ? 0.28 : -0.28;
      side.position.set(mx, -0.23, 0.45);
      head.add(side);
    });

    // Rotating red beacon
    const beacon = new THREE.Group();
    beacon.position.set(0, 0.28, 0);
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.15, 0.2, 8),
      mat(CFG.COLORS.red, 0.2, 0.1, CFG.COLORS.red, 0.9)
    );
    beacon.add(dome);
    const bar = makeBox(0.32, 0.06, 0.08, mat("#ffffff", 0.1, 0, "#ff5555", 1.2));
    bar.position.y = 0.06;
    beacon.add(bar);
    head.add(beacon);

    // Short arms & legs
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    armL.position.set(0.72, 0.78, 0);
    armR.position.set(-0.72, 0.78, 0);
    torso.add(armL, armR);
    [armL, armR].forEach((arm) => {
      const a = makeCapsule(0.14, 0.34, mat(CFG.COLORS.wardenMustard, 0.65, 0.28), true);
      a.position.y = -0.22;
      arm.add(a);
    });

    const legL = new THREE.Group();
    const legR = new THREE.Group();
    legL.position.set(0.28, 0, 0);
    legR.position.set(-0.28, 0, 0);
    hips.add(legL, legR);
    [legL, legR].forEach((leg) => {
      const l = makeCapsule(0.16, 0.26, mat("#3a4659", 0.7, 0.3), true);
      l.position.y = -0.22;
      leg.add(l);
      const foot = makeBox(0.34, 0.18, 0.44, mat("#2b3a55", 0.7), true);
      foot.position.set(0, -0.46, 0.08);
      leg.add(foot);
    });

    return {
      id: "warden",
      root,
      hips,
      torso,
      head,
      armL,
      armR,
      legL,
      legR,
      beacon,
      baseScale: 1.0
    };
  }

  // ==================== PROCEDURAL SINUSOIDAL ANIMATIONS ====================
  function animateRig(rig, mode, t, opts) {
    const freq = (Math.PI * 2) / 0.5; // 0.5s run cycle
    const phase = t * freq;
    const base = rig.baseScale || 1.0;

    // Reset transient transforms smoothly
    rig.root.scale.setScalar(base);
    rig.hips.rotation.x = 0;
    rig.hips.rotation.z = 0;
    rig.torso.rotation.x = 0;
    rig.torso.rotation.z = 0;
    rig.head.rotation.x = 0;
    rig.head.rotation.y = 0;

    if (mode === "run" || mode === "jetpack") {
      const s = Math.sin(phase);
      const armAmp = THREE.MathUtils.degToRad(55);
      const legAmp = THREE.MathUtils.degToRad(50);

      if (mode === "jetpack") {
        rig.armL.rotation.x = -0.35;
        rig.armR.rotation.x = -0.35;
        rig.legL.rotation.x = 0.25 + s * 0.1;
        rig.legR.rotation.x = 0.1 - s * 0.1;
        rig.torso.rotation.x = 0.42;
        rig.hips.position.y = 0.74 + Math.sin(t * 7) * 0.05;
      } else {
        rig.armL.rotation.x = s * armAmp;
        rig.armR.rotation.x = -s * armAmp;
        rig.legL.rotation.x = -s * legAmp;
        rig.legR.rotation.x = s * legAmp;
        rig.torso.rotation.x = THREE.MathUtils.degToRad(8);
        rig.hips.position.y = 0.74 + Math.abs(Math.cos(phase)) * 0.08;
      }
      if (rig.id === "warden") {
        rig.hips.position.y = 0.62 + Math.abs(Math.cos(phase * 0.8)) * 0.07;
        rig.torso.rotation.z = Math.sin(phase * 0.8) * 0.12;
        rig.beacon.rotation.y = t * 9.0;
      }
    } else if (mode === "jump") {
      rig.torso.rotation.x = THREE.MathUtils.degToRad(12);
      rig.armL.rotation.x = -1.1;
      rig.armR.rotation.x = 0.65;
      rig.legL.rotation.x = -0.7;
      rig.legR.rotation.x = 0.5;
      rig.hips.position.y = 0.74;
    } else if (mode === "roll") {
      const p = (opts && opts.rollProgress) || 0;
      rig.hips.position.y = 0.42;
      rig.hips.rotation.x = p * Math.PI * 2;
      rig.armL.rotation.x = -1.2;
      rig.armR.rotation.x = -1.2;
      rig.legL.rotation.x = -1.1;
      rig.legR.rotation.x = -1.1;
      rig.root.scale.set(base * 1.05, base * 0.68, base * 1.05);
    } else if (mode === "stumble") {
      rig.torso.rotation.x = 0.45;
      rig.armL.rotation.x = -0.9;
      rig.armR.rotation.x = -0.9;
      rig.hips.position.y = 0.68;
    } else if (mode === "victory") {
      rig.hips.position.y = 0.74 + Math.abs(Math.sin(t * 7)) * 0.34;
      rig.armL.rotation.x = -2.4;
      rig.armR.rotation.x = -2.4;
      rig.legL.rotation.x = Math.sin(t * 7) * 0.35;
      rig.legR.rotation.x = -Math.sin(t * 7) * 0.35;
    } else if (mode === "defeat") {
      rig.torso.rotation.x = 0.25;
      rig.head.rotation.x = 0.42;
      rig.armL.rotation.x = 0.2;
      rig.armR.rotation.x = 0.2;
      rig.hips.position.y = 0.66;
    } else {
      // Idle (menu / turntable)
      const breathe = Math.sin(t * 2.4);
      rig.hips.position.y = 0.74 + breathe * 0.025;
      rig.armL.rotation.x = breathe * 0.08;
      rig.armR.rotation.x = -breathe * 0.08;
      rig.legL.rotation.x = 0;
      rig.legR.rotation.x = 0;
      rig.head.rotation.y = Math.sin(t * 1.1) * 0.14;
    }

    // Lane tilt (18° roll)
    if (opts && opts.laneTilt) {
      rig.hips.rotation.z = opts.laneTilt;
    }
    // Stretch & squash
    if (opts && opts.squashY && mode !== "roll") {
      const sy = opts.squashY;
      const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
      rig.root.scale.set(base * sxz, base * sy, base * sxz);
    }

    // Spinning stars during stumble
    if (rig.stars) {
      const showStars = Boolean(opts && opts.starsTimer > 0);
      rig.stars.visible = showStars;
      if (showStars) rig.stars.rotation.y = t * 8;
    }

    // Spring-phase secondary accessories
    if (rig.springChain) {
      const isIdle = mode === "idle";
      for (let i = 0; i < rig.springChain.length; i++) {
        const seg = rig.springChain[i];
        seg.rotation.y = Math.sin(t * (isIdle ? 2.8 : 9.0) - i * 0.6) * (isIdle ? 0.12 : 0.22);
        seg.rotation.x = (isIdle ? -0.35 : 0.08) + Math.cos(t * (isIdle ? 2.2 : 8.5) - i * 0.5) * 0.12;
      }
    }
    if (rig.blinkLed) {
      rig.blinkLed.visible = Math.floor(t * 4) % 2 === 0;
    }
    if (rig.beltCanteen) {
      rig.beltCanteen.rotation.x = Math.sin(phase) * (mode === "run" ? 0.45 : 0.08);
    }
    if (rig.moonPlush) {
      rig.moonPlush.rotation.z = Math.sin(t * 6) * 0.35;
    }
    if (rig.chevron) {
      rig.chevron.position.y = 0.7 + Math.sin(t * 5) * 0.08;
      rig.chevron.rotation.y = t * 2.5;
    }
  }

  // ==================== OFFSCREEN 256×256 PORTRAITS ====================
  function renderPortraits(renderer) {
    const out = {};
    const size = 256;
    const rt = new THREE.WebGLRenderTarget(size, size);
    const pScene = new THREE.Scene();
    pScene.background = new THREE.Color("#b8d7f5");

    const pCam = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    pCam.position.set(0.28, 1.62, 1.6);
    pCam.lookAt(0, 1.54, 0);

    const hemi = new THREE.HemisphereLight("#ffffff", "#9cc7f0", 1.05);
    const dir = new THREE.DirectionalLight("#fff5e6", 0.95);
    dir.position.set(2, 4, 3);
    pScene.add(hemi, dir);

    const canvas2d = document.createElement("canvas");
    canvas2d.width = size;
    canvas2d.height = size;
    const ctx2d = canvas2d.getContext("2d");
    const pixels = new Uint8Array(size * size * 4);
    const imgData = ctx2d.createImageData(size, size);

    const prevRT = renderer.getRenderTarget();
    CFG.CHARACTERS.forEach((ch) => {
      const rig = createRunner(ch.id);
      pScene.add(rig.root);
      renderer.setRenderTarget(rt);
      renderer.render(pScene, pCam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);
      // Flip Y into 2D canvas
      for (let y = 0; y < size; y++) {
        const srcRow = (size - 1 - y) * size * 4;
        const dstRow = y * size * 4;
        imgData.data.set(pixels.subarray(srcRow, srcRow + size * 4), dstRow);
      }
      ctx2d.putImageData(imgData, 0, 0);
      out[ch.id] = canvas2d.toDataURL("image/png");
      pScene.remove(rig.root);
    });
    renderer.setRenderTarget(prevRT);
    rt.dispose();
    return out;
  }

  window.FrostDashCharacters = {
    createRunner,
    createRivo,
    createWarden,
    animateRig,
    renderPortraits
  };
})();
