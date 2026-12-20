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

      // (0, 2) : Éclat spéculaire animé des pièces (coin glint)
      {
        const cx = cell * 0.5, cy = cell * 2.5;
        const glow = g.createRadialGradient(cx, cy, 2, cx, cy, 46);
        glow.addColorStop(0, "rgba(255, 255, 255, 1)");
        glow.addColorStop(0.3, "rgba(254, 240, 138, 0.85)");
        glow.addColorStop(1, "rgba(250, 204, 21, 0)");
        g.fillStyle = glow;
        g.beginPath(); g.arc(cx, cy, 46, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#FFFFFF";
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 54 : 10;
          const a = (i * Math.PI) / 4;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.fill();
      }

      // (1, 2) : Étincelle skate cyan / blanche / or
      {
        const cx = cell * 1.5, cy = cell * 2.5;
        const sg = g.createRadialGradient(cx, cy, 2, cx, cy, 48);
        sg.addColorStop(0, "rgba(255, 255, 255, 1)");
        sg.addColorStop(0.35, "rgba(34, 211, 238, 0.92)");
        sg.addColorStop(0.7, "rgba(253, 224, 71, 0.55)");
        sg.addColorStop(1, "rgba(14, 165, 233, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(cx, cy, 48, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#FFFFFF";
        g.beginPath();
        g.moveTo(cx, cy - 48); g.lineTo(cx + 12, cy); g.lineTo(cx, cy + 48); g.lineTo(cx - 12, cy);
        g.closePath(); g.fill();
      }

      // (2, 2) : Étincelle feu orange/jaune/blanc (Flame / Rocket boards)
      {
        const cx = cell * 2.5, cy = cell * 2.5;
        const fg = g.createRadialGradient(cx, cy, 2, cx, cy, 50);
        fg.addColorStop(0, "rgba(255, 255, 255, 1)");
        fg.addColorStop(0.28, "rgba(254, 240, 138, 0.95)");
        fg.addColorStop(0.65, "rgba(249, 115, 22, 0.85)");
        fg.addColorStop(1, "rgba(239, 68, 68, 0)");
        g.fillStyle = fg;
        g.beginPath(); g.arc(cx, cy, 50, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#FFF7ED";
        g.beginPath();
        g.moveTo(cx, cy - 50); g.lineTo(cx + 14, cy); g.lineTo(cx, cy + 44); g.lineTo(cx - 14, cy);
        g.closePath(); g.fill();
      }

      // (3, 2) : Étincelle prisme magenta/cyan/or (Cyber / Dragon / Prism boards)
      {
        const cx = cell * 3.5, cy = cell * 2.5;
        const pg = g.createRadialGradient(cx, cy, 2, cx, cy, 50);
        pg.addColorStop(0, "rgba(255, 255, 255, 1)");
        pg.addColorStop(0.32, "rgba(232, 121, 249, 0.92)");
        pg.addColorStop(0.68, "rgba(56, 189, 248, 0.72)");
        pg.addColorStop(1, "rgba(99, 102, 241, 0)");
        g.fillStyle = pg;
        g.beginPath(); g.arc(cx, cy, 50, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#FFFFFF";
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? 48 : 13;
          const a = (i * Math.PI) / 4;
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.closePath(); g.fill();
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

      // Bandes d'étage et corniche calmes (contraste atténué pour faire ressortir les obstacles)
      g.fillStyle = trim;
      g.fillRect(0, 0, w, 12);
      g.fillRect(0, 128, w, 6);
      g.fillRect(0, 250, w, 6);

      // Fenêtres douces et désaturées
      for (let row = 0; row < 2; row++) {
        const wy = 28 + row * 124;
        for (let col = 0; col < 3; col++) {
          const wx = 18 + col * 78;
          g.fillStyle = trim;
          g.fillRect(wx - 3, wy - 3, 56, 74);
          const wg = g.createLinearGradient(0, wy, 0, wy + 68);
          wg.addColorStop(0, "#9CB8CE");
          wg.addColorStop(0.65, "#C5D6E3");
          wg.addColorStop(1, "#DCE6EE");
          g.fillStyle = wg;
          g.fillRect(wx, wy, 50, 68);
          g.fillStyle = trim;
          g.fillRect(wx + 23, wy, 4, 68);
          g.fillRect(wx, wy + 34, 50, 4);
          // Jardinière discrète
          g.fillStyle = "#5F7A61";
          g.fillRect(wx + 2, wy + 64, 46, 9);
        }
      }

      // Motif géométrique mural doux en arrière-plan
      g.fillStyle = graffitiA;
      g.globalAlpha = 0.42;
      g.beginPath();
      g.moveTo(14, 378); g.lineTo(76, 320); g.lineTo(132, 348); g.lineTo(196, 312); g.lineTo(244, 378);
      g.closePath(); g.fill();
      g.fillStyle = graffitiB;
      g.beginPath(); g.arc(62, 350, 18, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(178, 344, 15, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;

      // Auvent rayé pastel
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = (x / 32) % 2 === 0 ? awning : "#EAEFF4";
        g.fillRect(x, 258, 32, 24);
      }
      g.fillStyle = "rgba(15, 23, 42, 0.14)";
      g.fillRect(0, 282, w, 7);
    });
  }

  function buildWorldTextures(renderer) {
    const fxAtlasCanvas = buildFxAtlasCanvas();

    // Ciel dégradé lumineux cartoon raccordé à la brume atmosphérique (#CFE8FA)
    const skyDome = toTexture(
      makeCanvas(512, 256, (g, w, h) => {
        const grad = g.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, "#1D6FE8");
        grad.addColorStop(0.34, "#58B8FC");
        grad.addColorStop(0.56, "#BCE2FA");
        grad.addColorStop(0.72, "#CFE8FA");
        grad.addColorStop(1.0, "#E8F1F8");
        g.fillStyle = grad;
        g.fillRect(0, 0, w, h);

        // Bandes de nuages stylisés cartoon en hauteur
        g.fillStyle = "rgba(255, 255, 255, 0.55)";
        const clouds = [
          [90, 62, 36, 13], [116, 56, 26, 11], [250, 74, 42, 14],
          [390, 58, 34, 12], [418, 62, 24, 10], [180, 92, 28, 9]
        ];
        clouds.forEach(([cx, cy, rx, ry]) => {
          g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
        });

        // Halo solaire doux
        const sg = g.createRadialGradient(w * 0.5, h * 0.52, 8, w * 0.5, h * 0.52, 76);
        sg.addColorStop(0, "rgba(255, 255, 245, 0.92)");
        sg.addColorStop(0.38, "rgba(254, 249, 195, 0.48)");
        sg.addColorStop(1, "rgba(207, 232, 250, 0)");
        g.fillStyle = sg;
        g.beginPath(); g.arc(w * 0.5, h * 0.52, 76, 0, Math.PI * 2); g.fill();
      }),
      { renderer }
    );

    // Skyline urbaine parallax désaturée qui fond dans la brume d'horizon
    const skylineFar = toTexture(
      makeCanvas(1024, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const palette = ["#9BB2C9", "#AEBFD2"];
        for (let layer = 0; layer < 2; layer++) {
          g.fillStyle = palette[layer];
          let x = 0;
          while (x < w) {
            const bw = 42 + ((x * 7 + layer * 19) % 48);
            const bh = 68 + ((x * 13 + layer * 31) % 92) - layer * 22;
            g.fillRect(x, h - bh, bw - 3, bh);
            if ((x + layer) % 3 === 0) {
              g.beginPath(); g.arc(x + (bw - 3) / 2, h - bh, (bw - 8) / 2, Math.PI, 0); g.fill();
            }
            g.fillStyle = "rgba(232, 241, 248, 0.42)";
            for (let wy = h - bh + 16; wy < h - 20; wy += 18) {
              g.fillRect(x + 9, wy, 5, 6);
              if (bw > 50) g.fillRect(x + 24, wy, 5, 6);
            }
            g.fillStyle = palette[layer];
            x += bw;
          }
        }
      }),
      { repeatX: 2, alpha: true, renderer }
    );

    // Voie sombre très contrastée (asphalte/ballast ardoise + traverses bois + séparateurs de lanes + bords lumineux)
    const trackBed = toTexture(
      makeCanvas(512, 512, (g, w, h) => {
        g.fillStyle = "#232936";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 1800; i++) {
          g.fillStyle = i % 2 === 0 ? "#1B202B" : "#30384A";
          g.fillRect(Math.random() * w, Math.random() * h, 4, 4);
        }
        const centers = [w * 0.18, w * 0.5, w * 0.82];
        // Traverses sombres nettes sur les 3 voies
        for (let y = 0; y < h; y += 56) {
          centers.forEach((cx) => {
            g.fillStyle = "#161B24";
            g.fillRect(cx - 56, y + 14, 112, 18);
            g.fillStyle = "#3C2E28";
            g.fillRect(cx - 54, y + 10, 108, 16);
            g.fillStyle = "#261C18";
            g.fillRect(cx - 54, y + 23, 108, 3);
          });
        }
        // Lignes pointillées subtiles de délimitation des 3 lanes
        g.fillStyle = "rgba(226, 232, 240, 0.28)";
        [w * 0.34, w * 0.66].forEach((lx) => {
          for (let y = 8; y < h; y += 64) {
            g.fillRect(lx - 3, y, 6, 34);
          }
        });
        // Bandes de sécurité claires contrastées sur les bords gauche/droite
        g.fillStyle = "#E2E8F0";
        g.fillRect(0, 0, 12, h);
        g.fillRect(w - 12, 0, 12, h);
        g.fillStyle = "#38BDF8";
        for (let y = 0; y < h; y += 64) {
          g.fillRect(12, y, 5, 32);
          g.fillRect(w - 17, y, 5, 32);
        }
      }),
      { repeatY: 2, renderer }
    );

    // Train Métro BLEU (saturé, lisible de loin)
    const tramFront = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        g.fillStyle = "#1D6FE8";
        g.fillRect(0, 0, w, h);
        // Toit crème lumineux
        g.fillStyle = "#F8FAFC";
        g.fillRect(0, 0, w, 40);
        // Bandeau destination cyan
        g.fillStyle = "#0EA5E9";
        g.fillRect(26, 12, w - 52, 22);
        // Pare-brise marine net avec reflet diagonal
        g.fillStyle = "#0F172A";
        g.fillRect(18, 48, w - 36, 108);
        const wg = g.createLinearGradient(0, 56, 0, 148);
        wg.addColorStop(0, "#7DD3FC");
        wg.addColorStop(0.55, "#0284C7");
        wg.addColorStop(1, "#0C4A6E");
        g.fillStyle = wg;
        g.fillRect(26, 56, w - 52, 92);
        g.fillStyle = "rgba(255,255,255,0.42)";
        g.beginPath(); g.moveTo(36, 60); g.lineTo(122, 60); g.lineTo(64, 144); g.lineTo(36, 144); g.fill();
        // Bande cyan & pare-chocs + phares jaunes brillants
        g.fillStyle = "#0EA5E9";
        g.fillRect(0, 162, w, 24);
        g.fillStyle = "#FEF08A";
        g.beginPath(); g.arc(54, 206, 19, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(w - 54, 206, 19, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#FFFFFF";
        g.beginPath(); g.arc(54, 206, 9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(w - 54, 206, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#0F172A";
        g.fillRect(0, 232, w, 24);
      }),
      { renderer }
    );

    const tramSide = toTexture(
      makeCanvas(512, 256, (g, w, h) => {
        g.fillStyle = "#1D6FE8";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#F8FAFC";
        g.fillRect(0, 0, w, 34);
        g.fillStyle = "#0EA5E9";
        g.fillRect(0, 174, w, 34);
        g.fillStyle = "#0F172A";
        g.fillRect(0, 208, w, 48);
        // Fenêtres vitrées
        for (let x = 24; x < w - 24; x += 82) {
          g.fillStyle = "#0F172A";
          g.fillRect(x - 4, 48, 66, 104);
          const wg = g.createLinearGradient(0, 52, 0, 146);
          wg.addColorStop(0, "#BAE6FD");
          wg.addColorStop(1, "#0284C7");
          g.fillStyle = wg;
          g.fillRect(x + 2, 54, 54, 92);
        }
        // Bande éclair blanche dynamique
        g.fillStyle = "#F8FAFC";
        g.fillRect(0, 176, w, 8);
      }),
      { renderer }
    );

    // Train Fret ORANGE saturé (distinct du métro bleu)
    const freightSide = toTexture(
      makeCanvas(512, 256, (g, w, h) => {
        g.fillStyle = "#EA580C";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#F97316";
        for (let x = 0; x < w; x += 48) {
          g.fillRect(x, 0, 22, h);
        }
        g.fillStyle = "#C2410C";
        g.fillRect(0, 0, w, 26);
        g.fillRect(0, 212, w, 44);
        // Rivets / nervures
        g.fillStyle = "#7C2D12";
        for (let x = 18; x < w; x += 48) {
          g.fillRect(x, 38, 6, 162);
        }
        // Bande jaune sécurité latérale
        g.fillStyle = "#FACC15";
        g.fillRect(0, 194, w, 14);
      }),
      { renderer }
    );

    const amberRoof = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        g.fillStyle = "#EA580C";
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 22) {
          g.fillStyle = "#FB923C";
          g.fillRect(0, y, w, 10);
          g.fillStyle = "#9A3412";
          g.fillRect(0, y + 16, w, 4);
        }
      }),
      { repeatY: 2, renderer }
    );

    // Rampe dorée haute visibilité avec chevrons pointant vers le haut
    const rampTex = toTexture(
      makeCanvas(256, 512, (g, w, h) => {
        g.fillStyle = "#FACC15";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#1E293B";
        g.fillRect(0, 0, 16, h);
        g.fillRect(w - 16, 0, 16, h);
        g.strokeStyle = "#0F172A";
        g.lineWidth = 22;
        g.lineCap = "round";
        g.lineJoin = "round";
        for (let y = 80; y < h; y += 110) {
          g.beginPath();
          g.moveTo(46, y + 42);
          g.lineTo(w / 2, y - 16);
          g.lineTo(w - 46, y + 42);
          g.stroke();
        }
      }),
      { renderer }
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

    // Barrière BASSE : Rouge & Blanc (SAUTER)
    const barrierLow = toTexture(
      makeCanvas(256, 96, (g, w, h) => {
        g.fillStyle = "#EF4444";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#FFFFFF";
        for (let x = -40; x < w + 40; x += 64) {
          g.beginPath();
          g.moveTo(x, 0); g.lineTo(x + 30, 0); g.lineTo(x + 4, h); g.lineTo(x - 26, h);
          g.fill();
        }
        g.strokeStyle = "#7F1D1D";
        g.lineWidth = 8;
        g.strokeRect(4, 4, w - 8, h - 8);
      }),
      { renderer }
    );

    // Barrière HAUTE : Jaune & Marine avec chevrons vers le bas (ROULADE)
    const gateHigh = toTexture(
      makeCanvas(256, 128, (g, w, h) => {
        g.fillStyle = "#FACC15";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#0F172A";
        g.fillRect(0, 0, w, 12);
        g.fillRect(0, h - 12, w, 12);
        for (let x = 22; x < w - 16; x += 56) {
          g.beginPath();
          g.moveTo(x, 30); g.lineTo(x + 28, 30); g.lineTo(x + 14, 94);
          g.closePath(); g.fill();
        }
      }),
      { renderer }
    );

    // Panneau routier : Magenta / Fuchsia vif + icône blanche (OBSTACLE PLEINE HAUTEUR)
    const signPanel = toTexture(
      makeCanvas(256, 192, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, "#D946EF");
        bg.addColorStop(1, "#A21CAF");
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#FFFFFF";
        g.lineWidth = 14;
        g.strokeRect(10, 10, w - 20, h - 20);
        // Cercle interdit / flèche déviation blanche très lisible
        g.strokeStyle = "#FFFFFF";
        g.lineWidth = 16;
        g.beginPath();
        g.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
        g.stroke();
        g.beginPath();
        g.moveTo(w / 2 - 38, h / 2 + 38);
        g.lineTo(w / 2 + 38, h / 2 - 38);
        g.stroke();
      }),
      { renderer }
    );

    // 10 textures procédurales uniques pour les skins de skateboard / hoverboard
    function buildBoardDeckTexture(id) {
      return toTexture(
        makeCanvas(128, 256, (g, w, h) => {
          if (id === "flame") {
            g.fillStyle = "#0F172A"; g.fillRect(0, 0, w, h);
            const fg = g.createLinearGradient(0, 0, 0, h);
            fg.addColorStop(0, "#FEF08A"); fg.addColorStop(0.35, "#F97316"); fg.addColorStop(0.75, "#DC2626"); fg.addColorStop(1, "#0F172A");
            g.fillStyle = fg;
            g.beginPath();
            g.moveTo(8, 20); g.quadraticCurveTo(w / 2, -10, w - 8, 20);
            g.lineTo(w - 10, 170); g.lineTo(w * 0.78, 128); g.lineTo(w * 0.62, 215);
            g.lineTo(w * 0.48, 148); g.lineTo(w * 0.34, 224); g.lineTo(w * 0.2, 134); g.lineTo(10, 175);
            g.closePath(); g.fill();
            g.strokeStyle = "#FACC15"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "cloud") {
            const sg = g.createLinearGradient(0, 0, 0, h);
            sg.addColorStop(0, "#0EA5E9"); sg.addColorStop(1, "#BAE6FD");
            g.fillStyle = sg; g.fillRect(0, 0, w, h);
            g.fillStyle = "#FFFFFF";
            [[38, 72, 26], [64, 62, 32], [90, 76, 24], [42, 174, 24], [70, 166, 30], [92, 178, 22]].forEach(([x, y, r]) => {
              g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
            });
            g.fillStyle = "#FACC15";
            g.beginPath(); g.moveTo(w / 2, 102); g.lineTo(w / 2 + 24, 128); g.lineTo(w / 2, 154); g.lineTo(w / 2 - 24, 128); g.closePath(); g.fill();
            g.strokeStyle = "#FACC15"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "wave") {
            const wg = g.createLinearGradient(0, 0, 0, h);
            wg.addColorStop(0, "#0F766E"); wg.addColorStop(0.5, "#0891B2"); wg.addColorStop(1, "#164E63");
            g.fillStyle = wg; g.fillRect(0, 0, w, h);
            for (let y = 26; y < h; y += 52) {
              g.fillStyle = "#22D3EE";
              g.beginPath(); g.moveTo(0, y + 18); g.bezierCurveTo(38, y - 16, 86, y + 36, w, y); g.lineTo(w, y + 22); g.lineTo(0, y + 28); g.closePath(); g.fill();
              g.strokeStyle = "#ECFEFF"; g.lineWidth = 4;
              g.beginPath(); g.moveTo(0, y + 12); g.bezierCurveTo(38, y - 20, 86, y + 32, w, y - 4); g.stroke();
            }
            g.strokeStyle = "#ECFEFF"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "cyber") {
            g.fillStyle = "#0B1120"; g.fillRect(0, 0, w, h);
            g.strokeStyle = "rgba(56, 189, 248, 0.3)"; g.lineWidth = 2;
            for (let y = 0; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
            for (let x = 0; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
            g.strokeStyle = "#22D3EE"; g.lineWidth = 6;
            g.beginPath(); g.moveTo(26, 20); g.lineTo(26, 98); g.lineTo(64, 128); g.lineTo(64, 236); g.stroke();
            g.strokeStyle = "#E879F9"; g.lineWidth = 6;
            g.beginPath(); g.moveTo(w - 26, 20); g.lineTo(w - 26, 98); g.lineTo(64, 128); g.lineTo(64, 236); g.stroke();
            g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(64, 128, 12, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#22D3EE"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "dragon") {
            const dg = g.createLinearGradient(0, 0, 0, h);
            dg.addColorStop(0, "#B91C1C"); dg.addColorStop(1, "#7F1D1D");
            g.fillStyle = dg; g.fillRect(0, 0, w, h);
            g.fillStyle = "rgba(250, 204, 21, 0.25)";
            for (let y = 18; y < h; y += 26) {
              const off = ((y / 26) % 2) * 16;
              for (let x = off; x < w; x += 32) {
                g.beginPath(); g.arc(x, y, 14, 0, Math.PI); g.fill();
              }
            }
            g.fillStyle = "#FACC15";
            g.beginPath(); g.moveTo(w / 2, 46); g.lineTo(w - 22, 128); g.lineTo(w / 2, 210); g.lineTo(22, 128); g.closePath(); g.fill();
            g.fillStyle = "#DC2626";
            g.beginPath(); g.moveTo(w / 2, 74); g.lineTo(w - 38, 128); g.lineTo(w / 2, 182); g.lineTo(38, 128); g.closePath(); g.fill();
            g.strokeStyle = "#FACC15"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "ninja") {
            g.fillStyle = "#111827"; g.fillRect(0, 0, w, h);
            g.fillStyle = "#1F2937";
            for (let y = 0; y < h; y += 16) {
              for (let x = ((y / 16) % 2) * 8; x < w; x += 16) g.fillRect(x, y, 8, 8);
            }
            g.strokeStyle = "#84CC16"; g.lineWidth = 10;
            g.beginPath(); g.moveTo(14, 42); g.lineTo(w - 14, 108); g.stroke();
            g.beginPath(); g.moveTo(w - 14, 126); g.lineTo(14, 198); g.stroke();
            g.strokeStyle = "#ECFCCB"; g.lineWidth = 3;
            g.beginPath(); g.moveTo(14, 42); g.lineTo(w - 14, 108); g.stroke();
            g.beginPath(); g.moveTo(w - 14, 126); g.lineTo(14, 198); g.stroke();
            g.strokeStyle = "#84CC16"; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "monster") {
            g.fillStyle = "#334155"; g.fillRect(0, 0, w, h);
            g.fillStyle = "#FACC15";
            for (let y = -20; y < h + 40; y += 44) {
              g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 26); g.lineTo(w, y + 44); g.lineTo(0, y + 18); g.closePath(); g.fill();
            }
            g.fillStyle = "#B91C1C"; g.fillRect(16, 62, w - 32, 132);
            g.fillStyle = "#F8FAFC";
            g.beginPath(); g.moveTo(w / 2, 86); g.lineTo(w - 30, 128); g.lineTo(w / 2, 170); g.lineTo(30, 128); g.closePath(); g.fill();
            g.strokeStyle = "#0F172A"; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12);
          } else if (id === "rocket") {
            g.fillStyle = "#F8FAFC"; g.fillRect(0, 0, w, h);
            g.fillStyle = "#DC2626"; g.fillRect(0, 0, w, 58); g.fillRect(0, h - 42, w, 42);
            g.fillStyle = "#1D4ED8"; g.fillRect(14, 58, 22, h - 100); g.fillRect(w - 36, 58, 22, h - 100);
            g.fillStyle = "#FACC15";
            g.beginPath();
            for (let i = 0; i < 10; i++) {
              const r = i % 2 === 0 ? 30 : 12;
              const a = (i * Math.PI) / 5 - Math.PI / 2;
              const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r;
              if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            g.closePath(); g.fill();
            g.strokeStyle = "#1D4ED8"; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
          } else if (id === "prism") {
            const stripes = ["#EF4444", "#F59E0B", "#22C55E", "#06B6D4", "#6366F1", "#EC4899"];
            stripes.forEach((col, i) => {
              g.fillStyle = col;
              g.beginPath();
              g.moveTo(0, i * 48 - 24); g.lineTo(w, i * 48 + 18); g.lineTo(w, i * 48 + 70); g.lineTo(0, i * 48 + 28);
              g.closePath(); g.fill();
            });
            g.fillStyle = "#FFFFFF";
            g.beginPath();
            g.moveTo(w / 2, 76); g.lineTo(w / 2 + 28, 128); g.lineTo(w / 2, 180); g.lineTo(w / 2 - 28, 128);
            g.closePath(); g.fill();
            g.strokeStyle = "#FFFFFF"; g.lineWidth = 7; g.strokeRect(8, 8, w - 16, h - 16);
          } else {
            // classic Zellige
            g.fillStyle = "#FACC15"; g.fillRect(0, 0, w, h);
            g.fillStyle = "#06B6D4"; g.fillRect(14, 14, w - 28, h - 28);
            for (let y = 38; y < h - 32; y += 44) {
              g.fillStyle = "#F97316";
              g.beginPath();
              g.moveTo(w / 2, y - 16); g.lineTo(w / 2 + 28, y); g.lineTo(w / 2, y + 16); g.lineTo(w / 2 - 28, y);
              g.closePath(); g.fill();
              g.fillStyle = "#FFFFFF";
              g.beginPath(); g.arc(w / 2, y, 7, 0, Math.PI * 2); g.fill();
            }
            g.strokeStyle = "#FFFFFF"; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
          }
        }),
        { renderer }
      );
    }

    const boards = {
      classic: buildBoardDeckTexture("classic"),
      flame: buildBoardDeckTexture("flame"),
      cloud: buildBoardDeckTexture("cloud"),
      wave: buildBoardDeckTexture("wave"),
      cyber: buildBoardDeckTexture("cyber"),
      dragon: buildBoardDeckTexture("dragon"),
      ninja: buildBoardDeckTexture("ninja"),
      monster: buildBoardDeckTexture("monster"),
      rocket: buildBoardDeckTexture("rocket"),
      prism: buildBoardDeckTexture("prism")
    };

    // Texture Mystery Box (Boîte Mystère violette & or)
    const mysteryBox = toTexture(
      makeCanvas(256, 256, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, "#7C3AED");
        bg.addColorStop(1, "#4C1D95");
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#FACC15";
        g.lineWidth = 22;
        g.strokeRect(14, 14, w - 28, h - 28);
        g.fillStyle = "#FEF08A";
        g.strokeStyle = "#78350F";
        g.lineWidth = 10;
        g.font = "900 156px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.strokeText("?", w / 2, h / 2 + 8);
        g.fillText("?", w / 2, h / 2 + 8);
      }),
      { renderer }
    );

    const zelligeBoard = boards.classic;

    // 6 façades colorées mais CALMES (désaturées) pour ne jamais masquer les obstacles
    const facades = [
      toTexture(buildFacadeCanvas("#B88A7A", "#E6DED8", "#6C8E9B", "#88A0A8", "#C8B3A2"), { renderer }),
      toTexture(buildFacadeCanvas("#7F96AB", "#E8EEF2", "#A97D74", "#98A4B3", "#7F9B97"), { renderer }),
      toTexture(buildFacadeCanvas("#8DA38D", "#E7ECE7", "#7D8B99", "#B4A78E", "#6F887D"), { renderer }),
      toTexture(buildFacadeCanvas("#BEA98C", "#EFECE6", "#788896", "#A68C7D", "#8F9DA6"), { renderer }),
      toTexture(buildFacadeCanvas("#958A9E", "#ECE9EF", "#7D959C", "#AD9BA8", "#8593A4"), { renderer }),
      toTexture(buildFacadeCanvas("#9EA8B3", "#EEF1F4", "#9F847B", "#889A99", "#B0A69E"), { renderer })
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
      coinGlint: sliceAtlasCell(fxAtlasCanvas, 0, 2, renderer),
      skateSpark: sliceAtlasCell(fxAtlasCanvas, 1, 2, renderer),
      fireSpark: sliceAtlasCell(fxAtlasCanvas, 2, 2, renderer),
      prismSpark: sliceAtlasCell(fxAtlasCanvas, 3, 2, renderer),
      skyDome,
      skylineFar,
      trackBed,
      tramFront,
      tramSide,
      freightSide,
      amberRoof,
      rampTex,
      quarryCoal,
      barrierLow,
      gateHigh,
      signPanel,
      zelligeBoard,
      boards,
      mysteryBox,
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
      else if (val && typeof val === "object") Object.values(val).forEach((t) => t && t.dispose && t.dispose());
    });
    cache = null;
    loadingPromise = null;
  }

  window.AtlasAssets = { loadAll, dispose, getCache: () => cache };
})();
