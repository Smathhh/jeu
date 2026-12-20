// ==================== ATLAS ASSETS : GESTIONNAIRE D'ASSETS, ATLAS 4×4 & CHARGEMENT ASYNC ====================
(function () {
  "use strict";

  const ANISOTROPY_MAX = 4;

  function makeCanvas(w, h, drawFn) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    drawFn(c.getContext("2d"), w, h);
    return c;
  }

  function toTexture(canvas, { repeatX = 1, repeatY = 1, alpha = false, renderer = null } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.generateMipmaps = true;
    if (renderer && renderer.capabilities) {
      tex.anisotropy = Math.min(ANISOTROPY_MAX, renderer.capabilities.getMaxAnisotropy());
    }
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    } else if (alpha) {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    tex.needsUpdate = true;
    return tex;
  }

  // Charge optionnellement une image externe si présente (fallback silencieux sur génération procédurale)
  function tryLoadOptionalImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 900);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });
  }

  // Atlas spritesheet 4×4 (512×512) pour particules, pièce soleil, ombres douces & badges
  function buildFxAtlasCanvas() {
    const size = 512;
    const cell = 128;
    return makeCanvas(size, size, (g) => {
      g.clearRect(0, 0, size, size);

      // (0, 0) : Pièce Soleil Dorée (original Compass Sunburst)
      {
        const cx = cell * 0.5, cy = cell * 0.5;
        const grad = g.createRadialGradient(cx - 12, cy - 14, 8, cx, cy, 56);
        grad.addColorStop(0, "#FFF6B8");
        grad.addColorStop(0.55, "#FACC15");
        grad.addColorStop(1, "#D97706");
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 54, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#92400E"; g.lineWidth = 8;
        g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "#F59E0B";
        g.beginPath();
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? 30 : 14;
          const a = (i * Math.PI) / 8;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.fill();
      }

      // (1, 0) : Nuage de poussière doux (warm cream puff)
      {
        const cx = cell * 1.5, cy = cell * 0.5;
        const grad = g.createRadialGradient(cx, cy, 6, cx, cy, 54);
        grad.addColorStop(0, "rgba(255, 243, 214, 0.95)");
        grad.addColorStop(0.55, "rgba(232, 200, 152, 0.65)");
        grad.addColorStop(1, "rgba(232, 200, 152, 0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      }

      // (2, 0) : Étincelle dorée (pièces / mission / crash)
      {
        const cx = cell * 2.5, cy = cell * 0.5;
        g.fillStyle = "#FEF08A";
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 52 : 16;
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.fill();
        g.fillStyle = "#FFFFFF";
        g.beginPath(); g.arc(cx, cy, 14, 0, Math.PI * 2); g.fill();
      }

      // (3, 0) : Étincelle turquoise (Near-Miss !)
      {
        const cx = cell * 3.5, cy = cell * 0.5;
        const grad = g.createRadialGradient(cx, cy, 4, cx, cy, 52);
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.4, "#22D3EE");
        grad.addColorStop(1, "rgba(14, 154, 167, 0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
      }

      // (0, 1) : Ombre douce radiale (Blob Shadow)
      {
        const cx = cell * 0.5, cy = cell * 1.5;
        const grad = g.createRadialGradient(cx, cy, 8, cx, cy, 56);
        grad.addColorStop(0, "rgba(38, 22, 18, 0.55)");
        grad.addColorStop(0.65, "rgba(38, 22, 18, 0.22)");
        grad.addColorStop(1, "rgba(38, 22, 18, 0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 56, 0, Math.PI * 2); g.fill();
      }

      // (1, 1) : Badge IA Rival
      {
        const x = cell + 10, y = cell + 34;
        g.fillStyle = "#B9351C";
        g.strokeStyle = "#FDE047";
        g.lineWidth = 6;
        g.fillRect(x, y, 108, 56);
        g.strokeRect(x, y, 108, 56);
        g.fillStyle = "#FFFFFF";
        g.font = "900 32px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("IA", cell * 1.5, cell * 1.5 + 1);
      }

      // (2, 1) : Étoile d'étourdissement (crash)
      {
        const cx = cell * 2.5, cy = cell * 1.5;
        g.fillStyle = "#FFB703";
        g.strokeStyle = "#78350F";
        g.lineWidth = 5;
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 44 : 20;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.fill(); g.stroke();
      }

      // (3, 1) : Flamme turbo chaude
      {
        const cx = cell * 3.5, cy = cell * 1.5;
        const grad = g.createRadialGradient(cx, cy, 4, cx, cy, 52);
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.35, "#FACC15");
        grad.addColorStop(0.75, "rgba(249, 115, 22, 0.85)");
        grad.addColorStop(1, "rgba(239, 68, 68, 0)");
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 52, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function sliceAtlasCell(atlasCanvas, col, row, renderer) {
    const tex = new THREE.CanvasTexture(atlasCanvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.repeat.set(0.25, 0.25);
    tex.offset.set(col * 0.25, 1 - (row + 1) * 0.25);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (renderer && renderer.capabilities) {
      tex.anisotropy = Math.min(ANISOTROPY_MAX, renderer.capabilities.getMaxAnisotropy());
    }
    tex.needsUpdate = true;
    return tex;
  }

  function buildFacadeCanvas(base, trim, awning, graffitiA, graffitiB) {
    return makeCanvas(256, 384, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);

      // Lignes d'étage et corniche chaude
      g.fillStyle = trim;
      g.fillRect(0, 0, w, 14);
      g.fillRect(0, 128, w, 8);
      g.fillRect(0, 250, w, 8);

      // Fenêtres arrondies lumineuses avec reflet ciel chaud
      for (let row = 0; row < 2; row++) {
        const wy = 28 + row * 124;
        for (let col = 0; col < 3; col++) {
          const wx = 18 + col * 78;
          g.fillStyle = trim;
          g.fillRect(wx - 4, wy - 4, 58, 76);
          const wg = g.createLinearGradient(0, wy, 0, wy + 68);
          wg.addColorStop(0, "#7DD3FC");
          wg.addColorStop(0.6, "#BAE6FD");
          wg.addColorStop(1, "#FDE68A");
          g.fillStyle = wg;
          g.fillRect(wx, wy, 50, 68);
          g.fillStyle = trim;
          g.fillRect(wx + 23, wy, 4, 68);
          g.fillRect(wx, wy + 34, 50, 4);
          // Jardinière colorée
          g.fillStyle = "#166534";
          g.fillRect(wx + 2, wy + 64, 46, 10);
          g.fillStyle = "#FB7185";
          g.fillRect(wx + 8, wy + 61, 8, 6);
          g.fillRect(wx + 28, wy + 60, 9, 7);
        }
      }

      // Fresque graffiti géométrique abstraite originale (aucun texte/logo)
      g.fillStyle = graffitiA;
      g.beginPath();
      g.moveTo(14, 378); g.lineTo(76, 314); g.lineTo(132, 344); g.lineTo(196, 304); g.lineTo(244, 378);
      g.closePath(); g.fill();
      g.fillStyle = graffitiB;
      g.beginPath(); g.arc(62, 346, 20, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(178, 340, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#FDE047";
      g.beginPath(); g.arc(124, 356, 12, 0, Math.PI * 2); g.fill();

      // Auvent rayé de boutique
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = (x / 32) % 2 === 0 ? awning : "#FFF8EC";
        g.fillRect(x, 260, 32, 26);
      }
      g.fillStyle = "rgba(15, 23, 42, 0.22)";
      g.fillRect(0, 286, w, 8);
    });
  }

  function buildWorldTextures(renderer) {
    const fxAtlasCanvas = buildFxAtlasCanvas();

    // Sky Dome chaud golden-hour (couche parallax 1)
    const skyDome = toTexture(
      makeCanvas(512, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, "#1D6FA5");
        grad.addColorStop(0.32, "#38BDF8");
        grad.addColorStop(0.54, "#FDE68A");
        grad.addColorStop(0.68, "#FDBA74");
        grad.addColorStop(1.0, "#FB923C");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);

        // Soleil doux chaud
        const sg = g.createRadialGradient(w * 0.5, h * 0.56, 6, w * 0.5, h * 0.56, 70);
        sg.addColorStop(0, "rgba(255, 251, 235, 0.95)");
        sg.addColorStop(0.45, "rgba(254, 240, 138, 0.5)");
        sg.addColorStop(1, "rgba(253, 186, 116, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(w * 0.5, h * 0.56, 70, 0, Math.PI * 2); g.fill();
      }),
      { renderer }
    );

    // Skyline urbaine parallax (couche 2, transparent en haut)
    const skylineFar = toTexture(
      makeCanvas(1024, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const palette = ["#9D81B3", "#B98EA7", "#DE9E82"];
        for (let layer = 0; layer < 2; layer++) {
          g.fillStyle = palette[layer];
          let x = 0;
          while (x < w) {
            const bw = 38 + ((x * 7 + layer * 19) % 44);
            const bh = 68 + ((x * 13 + layer * 31) % 95) - layer * 22;
            g.fillRect(x, h - bh, bw - 3, bh);
            // Dôme ou toit moderne aléatoire
            if ((x + layer) % 3 === 0) {
              g.beginPath(); g.arc(x + (bw - 3) / 2, h - bh, (bw - 8) / 2, Math.PI, 0); g.fill();
            }
            // Petites fenêtres dorées
            g.fillStyle = "rgba(254, 240, 138, 0.5)";
            for (let wy = h - bh + 14; wy < h - 18; wy += 16) {
              g.fillRect(x + 8, wy, 5, 6);
              if (bw > 48) g.fillRect(x + 22, wy, 5, 6);
            }
            g.fillStyle = palette[layer];
            x += bw;
          }
        }
      }),
      { repeatX: 2, alpha: true, renderer }
    );

    // Voie ballast chaude + traverses bois
    const trackBed = toTexture(
      makeCanvas(512, 512, (g, w, h) => {
        g.fillStyle = "#C7BBA4";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          const v = 148 + Math.floor(Math.random() * 58);
          g.fillStyle = `rgb(${v},${v - 8},${v - 18})`;
          g.fillRect(Math.random() * w, Math.random() * h, 4, 4);
        }
        const centers = [w * 0.17, w * 0.5, w * 0.83];
        for (let y = 0; y < h; y += 64) {
          centers.forEach((cx) => {
            g.fillStyle = "rgba(40, 26, 18, 0.25)";
            g.fillRect(cx - 58, y + 14, 116, 20);
            g.fillStyle = "#624E3F";
            g.fillRect(cx - 56, y + 10, 112, 18);
            g.fillStyle = "#4A3A2E";
            g.fillRect(cx - 56, y + 25, 112, 3);
          });
        }
      }),
      { repeatY: 2, renderer }
    );

    // Tram Urbain Atlas (livrée 100 % originale : crème / corail / turquoise)
    const tramFront = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        g.fillStyle = "#FFF5E4";
        g.fillRect(0, 0, w, h);
        // Bandeau turquoise supérieur
        g.fillStyle = "#0E9AA7";
        g.fillRect(0, 0, w, 46);
        g.fillStyle = "#F4A226";
        g.fillRect(88, 12, 80, 22);
        // Pare-brise arrondi cyan
        g.fillStyle = "#14213D";
        g.fillRect(22, 52, w - 44, 108);
        const wg = g.createLinearGradient(0, 60, 0, 152);
        wg.addColorStop(0, "#7DD3FC");
        wg.addColorStop(0.65, "#0EA5E9");
        wg.addColorStop(1, "#0369A1");
        g.fillStyle = wg;
        g.fillRect(32, 62, w - 64, 88);
        g.fillStyle = "rgba(255,255,255,0.34)";
        g.beginPath(); g.moveTo(40, 66); g.lineTo(126, 66); g.lineTo(70, 148); g.lineTo(40, 148); g.fill();
        // Nez corail + phares chauds
        g.fillStyle = "#E0533C";
        g.fillRect(0, 168, w, 62);
        g.fillStyle = "#FEF08A";
        g.beginPath(); g.arc(54, 198, 17, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(w - 54, 198, 17, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#F59E0B";
        g.beginPath(); g.arc(54, 198, 9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(w - 54, 198, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#1E293B";
        g.fillRect(0, 228, w, 28);
      }),
      { renderer }
    );

    const tramSide = toTexture(
      makeCanvas(512, 256, (g, w, h) => {
        g.fillStyle = "#FFF5E4";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#0E9AA7";
        g.fillRect(0, 182, w, 34);
        g.fillStyle = "#E0533C";
        g.fillRect(0, 216, w, 40);
        // Fenêtres vitrées
        for (let x = 22; x < w - 20; x += 82) {
          g.fillStyle = "#14213D";
          g.fillRect(x - 4, 48, 66, 102);
          const wg = g.createLinearGradient(0, 52, 0, 144);
          wg.addColorStop(0, "#7DD3FC");
          wg.addColorStop(1, "#0284C7");
          g.fillStyle = wg;
          g.fillRect(x + 2, 54, 54, 90);
        }
        // Ruban street-art original
        g.fillStyle = "#F4A226";
        g.beginPath(); g.moveTo(0, 184); g.lineTo(140, 162); g.lineTo(290, 192); g.lineTo(512, 168); g.lineTo(512, 196); g.lineTo(0, 196); g.closePath(); g.fill();
      }),
      { renderer }
    );

    const amberRoof = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        g.fillStyle = "#C2593F";
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 22) {
          g.fillStyle = "#D96B43";
          g.fillRect(0, y, w, 10);
          g.fillStyle = "#8C3824";
          g.fillRect(0, y + 16, w, 4);
        }
      }),
      { repeatY: 2, renderer }
    );

    const quarryCoal = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        g.fillStyle = "#2E2623";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 650; i++) {
          const v = 38 + Math.floor(Math.random() * 68);
          g.fillStyle = `rgb(${v + 4},${v},${v - 4})`;
          g.beginPath();
          g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 9, 0, Math.PI * 2);
          g.fill();
        }
      }),
      { renderer }
    );

    const barrierLow = toTexture(
      makeCanvas(256, 96, (g, w, h) => {
        g.fillStyle = "#E74C3C";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#FFF8EC";
        for (let x = -40; x < w + 40; x += 64) {
          g.beginPath();
          g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 4, h); g.lineTo(x - 26, h);
          g.fill();
        }
      }),
      { renderer }
    );

    const gateHigh = toTexture(
      makeCanvas(256, 128, (g, w, h) => {
        g.fillStyle = "#F4A226";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#14213D";
        for (let x = 22; x < w - 16; x += 56) {
          g.beginPath();
          g.moveTo(x, 26); g.lineTo(x + 28, 26); g.lineTo(x + 14, 96);
          g.closePath(); g.fill();
        }
      }),
      { renderer }
    );

    // Hoverboard Zellige original (corail / turquoise / or)
    const zelligeBoard = toTexture(
      makeCanvas(128, 256, (g, w, h) => {
        g.fillStyle = "#FFB703";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#0E9AA7";
        g.fillRect(14, 14, w - 28, h - 28);
        for (let y = 38; y < h - 32; y += 44) {
          g.fillStyle = "#E04F33";
          g.beginPath();
          g.moveTo(w / 2, y - 16); g.lineTo(w / 2 + 28, y); g.lineTo(w / 2, y + 16); g.lineTo(w / 2 - 28, y);
          g.closePath(); g.fill();
          g.fillStyle = "#FFF4E0";
          g.beginPath(); g.arc(w / 2, y, 7, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = "#FFF4E0";
        g.lineWidth = 6;
        g.strokeRect(12, 12, w - 24, h - 24);
      }),
      { renderer }
    );

    const facades = [
      toTexture(buildFacadeCanvas("#D96B43", "#FFF5E4", "#0E9AA7", "#0E9AA7", "#FFB703"), { renderer }),
      toTexture(buildFacadeCanvas("#5B9BD5", "#FFF8EC", "#E04F33", "#EC4899", "#2EC4B6"), { renderer }),
      toTexture(buildFacadeCanvas("#E8B05C", "#FFF4E0", "#0F4C5C", "#0F4C5C", "#E04F33"), { renderer }),
      toTexture(buildFacadeCanvas("#4C566A", "#F8FAFC", "#F4A226", "#22D3EE", "#F26430"), { renderer }),
      toTexture(buildFacadeCanvas("#94A362", "#FEF9C3", "#B9351C", "#FFB703", "#0E9AA7"), { renderer }),
      toTexture(buildFacadeCanvas("#F5E6CA", "#0F4C5C", "#E04F33", "#2EC4B6", "#F26430"), { renderer })
    ];

    return {
      fxAtlasCanvas,
      coinFace: sliceAtlasCell(fxAtlasCanvas, 0, 0, renderer),
      dustPuff: sliceAtlasCell(fxAtlasCanvas, 1, 0, renderer),
      goldSpark: sliceAtlasCell(fxAtlasCanvas, 2, 0, renderer),
      cyanSpark: sliceAtlasCell(fxAtlasCanvas, 3, 0, renderer),
      blobShadow: sliceAtlasCell(fxAtlasCanvas, 0, 1, renderer),
      aiBadge: sliceAtlasCell(fxAtlasCanvas, 1, 1, renderer),
      dizzyStar: sliceAtlasCell(fxAtlasCanvas, 2, 1, renderer),
      flameGlow: sliceAtlasCell(fxAtlasCanvas, 3, 1, renderer),
      skyDome,
      skylineFar,
      trackBed,
      tramFront,
      tramSide,
      amberRoof,
      quarryCoal,
      barrierLow,
      gateHigh,
      zelligeBoard,
      facades
    };
  }

  let cache = null;
  let loadingPromise = null;

  async function loadAll(renderer, onProgress) {
    if (cache) {
      if (onProgress) onProgress(100);
      return cache;
    }
    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {
      if (onProgress) onProgress(15);
      // Permettre l'ajout futur de textures PNG personnalisées sans bloquer si absentes
      await tryLoadOptionalImage("./assets/custom-atlas.png");
      if (onProgress) onProgress(55);
      await new Promise((r) => setTimeout(r, 16));
      cache = buildWorldTextures(renderer);
      if (onProgress) onProgress(100);
      return cache;
    })();

    return loadingPromise;
  }

  function dispose() {
    if (!cache) return;
    Object.values(cache).forEach((val) => {
      if (Array.isArray(val)) val.forEach((t) => t && t.dispose && t.dispose());
      else if (val && val.dispose) val.dispose();
    });
    cache = null;
    loadingPromise = null;
  }

  window.AtlasAssets = { loadAll, dispose, getCache: () => cache };
})();
