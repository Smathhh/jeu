# 00 — Audit Visuel & Technique du Runner (`Atlas Rush 3D`)

**Date :** 20 décembre 2026  
**Stack :** Three.js `0.149.0` (WebGL) + Vanilla JS/CSS + Capacitor 6 (iOS/Android)  
**Cible :** *Mobile AAA Casual* — 60 FPS sur smartphone milieu de gamme, 100 % IP originale.

## Tableau d'audit initial (avant refonte)

| Domaine | Note /10 | Constat précis | Cause racine | Correction cible |
|---|---|---|---|---|
| **Personnages** | **4.5 / 10** | Silhouettes cubiques simples, noms & apparences trop proches d'un jeu existant (`Jake`, `Tricky`, `Fresh`). | Géométries primitives non nommées en IP propre ; manque de squash/stretch, roulade 360° et étoiles d'étourdissement au crash. | Roster 100 % original (**Kimo, Nora, Sami, Rayan, Maya, Tarik**), proportions stylisées, animations `run` / `jump` / `roll` 360° / `crash`. |
| **Obstacles** | **5.5 / 10** | Trains blancs génériques avec textures répétées et barrières basiques sans effet de frôlement (*near-miss*). | Textures générées inline dans `runner.js` sans direction artistique unifiée ni détection de proximité. | **Atlas City Tram** (crème/corail/turquoise), wagon ambre ondulé, wagon carrière, barrière chantier & portique street-art + détection *near-miss* (`+50`). |
| **Décors & Parallax** | **5.0 / 10** | Immeubles colorés mais pas de skyline lointaine ni de profondeur atmosphérique multi-couches. | Absence de couche de parallax lointaine et de dôme céleste dégradé chaud. | 4 couches de profondeur : **Sky Dome coucher de soleil doré** → **Skyline parallax (0.08×)** → **Façades graffiti (1.0×)** → **Voies/ponts/caténaires**. |
| **Éclairage & Ombres** | **4.0 / 10** | Rendu plat et froid (`#38bdf8`), aucune ombre de contact sous les personnages. | Lumière bleutée sans fog chaud ni *blob shadow* dynamique. | Lumière chaude dorée (`HemisphereLight` + `DirectionalLight` soleil), `Fog(0xffd7a8)` et **ombres douces radiales** scalées selon l'altitude `y`. |
| **Particules & Game Feel** | **3.0 / 10** | Zéro particule sur sauts, atterrissages, pièces, near-miss ou crash ; transitions de voie linéaires. | Aucun système de particules poolé dans la version WebGL. | **ParticlePool (90 sprites pré-alloués)** : poussière, éclats dorés, étincelles cyan *near-miss*, explosion crash & *screen shake* amorti. |
| **Pipeline Assets** | **3.5 / 10** | Textures construites en dur à l'intérieur de `runner.js`, aucun atlas ni chargement asynchrone. | Pas de module `asset-manager.js` ni de spritesheet UV partagé. | **`asset-manager.js` (`AtlasAssets`)** : atlas 4×4 (`512×512`), chargement asynchrone avec barre de progression, réutilisation matériaux & `dispose()`. |
| **UI & Missions** | **6.5 / 10** | HUD lisible et bouton Play contrasté, mais zéro système de missions / progression multiplicateur. | Absence de `MissionSystem` persistant. | **`mission-system.js` (`AtlasMissions`)** : séries de 3 missions progressives, 9 types, multiplicateur permanent (`x1 → x30`), panneau de suivi & popups live. |
| **Originalité IP** | **3.0 / 10** | Noms `Subway Rush`, `Jake`, `Tricky`, `Fresh` directement empruntés. | Nommage provisoire pendant le prototype initial. | Renommage complet en **Atlas Rush 3D (`أطلس رش 3D`)** + roster/univers/livrées 100 % originaux. |

## Objectif qualité post-refonte
- **Performance :** 60 FPS stables (zéro allocation par frame pour les particules, textures `256px`/`512px`, `anisotropy <= 4`, pixelRatio borné à `2`).
- **Direction artistique :** cartoon 3D coloré, rues urbaines ensoleillées à graffitis géométriques, lumière chaude dorée, forte saturation maîtrisée, ombres douces, zéro asset tiers.
