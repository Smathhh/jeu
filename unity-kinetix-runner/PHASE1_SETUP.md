# Kinetix Dash — Phase 1 : Prototype 100 % Mobile (Android puis iOS)

> Projet **100 % original** Unity (2022 LTS / Unity 6, URP, C#).  
> **Cible exclusive : mobile portrait `1080×1920`** (Android puis iOS). **Aucun clavier / PC en production.**  
> Voir aussi : [MOBILE_ANDROID_SETUP.md](MOBILE_ANDROID_SETUP.md) pour les Player Settings Android, ASTC, Addressables et la checklist appareil réel.

## 1. Prérequis Unity (Packages)

1. Créez (ou ouvrez) un projet Unity **3D (URP)** en **2022 LTS** ou **Unity 6**.
2. Installez via **Window > Package Manager** :
   - **Input System** (`com.unity.inputsystem`) — obligatoire. Dans `Project Settings > Player > Other Settings > Active Input Handling`, choisissez **`Input System Package (New)`**.
   - **Device Simulator Devices** (optionnel, recommandé pour tester encoches et Safe Area dans l'Éditeur).
   - **Addressables** (`com.unity.addressables`) — optionnel dès la Phase 1. Dès qu'il est installé, l'assemblage `KinetixDash.Addressables` s'active automatiquement grâce à la contrainte `KINETIX_ADDRESSABLES` (`versionDefines`).
3. Copiez `unity-kinetix-runner/Assets/_Project/` dans `Assets/` de votre projet Unity.
4. Exécutez dans l'ordre :
   - **`Tools > Kinetix Dash > Mobile: Apply Android & iOS Player Settings`**
   - **`Tools > Kinetix Dash > Phase 1: Build Prototype Scene`**
5. Passez la vue **Game** (ou **Simulator**) en **`1080×1920 Portrait`**, puis cliquez sur **Play**.

---

## 2. Hiérarchie de la scène générée (`Phase1_Prototype.unity`)

```text
Phase1_Prototype
├── --- SYSTEMS ---
│   ├── EventSystem                   (EventSystem, InputSystemUIInputModule)
│   └── GameBootstrap                 (GameBootstrap)
├── --- ENVIRONMENT ---
│   ├── WarmDirectionalLight          (Directional, Soft Shadows)
│   ├── Track_3Lanes                  (Ground + LaneDivider_0/1 + TrackCurb_0/1)
│   └── TestObstacles
│       ├── LowBarrier_01_Jump        (ObstacleCollider: LowBarrier, Z=24m)
│       ├── HighGate_01_Roll          (ObstacleCollider: HighGate, Z=42m, bas à Y=1.25m)
│       ├── FullBlock_01_Left         (ObstacleCollider: FullBlock, Z=60m)
│       ├── FullBlock_02_Right        (ObstacleCollider: FullBlock, Z=74m)
│       ├── SurfableBlock_01_Center   (ObstacleCollider: SurfableTop, Z=94m, L=16m)
│       ├── LowBarrier_02_Left        (ObstacleCollider: LowBarrier, Z=122m)
│       ├── HighGate_02_Right         (ObstacleCollider: HighGate, Z=138m)
│       ├── SurfableBlock_02_Center   (ObstacleCollider: SurfableTop, Z=158m, L=18m)
│       └── FullBlock_EndWall_-1/0/1  (ObstacleCollider: FullBlock, Z=198m)
├── --- PLAYER ---
│   ├── SpawnPoint                    (0, 0.05, 0)
│   └── Player                        (CharacterController, PlayerInputReader, PlayerController)
│       └── VisualRoot                (Torso, Head, Backpack — sans colliders)
├── --- UI ---
│   └── MobileCanvas                  (Canvas, CanvasScaler 1080×1920, GraphicRaycaster, MobilePrototypeHud)
│       └── SafeAreaRoot              (SafeAreaFitter)
│           ├── QualityBadge          (Text: Q: LOW / MED / HIGH)
│           ├── PlayingHudPanel       (PauseButton 116×116)
│           ├── MenuPanel             (PlayButton)
│           ├── PausedPanel           (ResumeButton, PauseRestartButton)
│           └── GameOverPanel         (GameOverTitle, GameOverRestartButton)
└── Main Camera                       (Camera, AudioListener, FollowCameraController)
```

---

## 3. Contrôles tactiles uniquement (`EnhancedTouch`)

- **Production (Android / iOS)** : swipes tactiles uniquement via `UnityEngine.InputSystem.EnhancedTouch`. Zéro code clavier, zéro `UnityEngine.Input`.
- **Éditeur Unity uniquement** : `TouchSimulation.Enable()` est activé sous `#if UNITY_EDITOR` afin de simuler les swipes avec la souris dans **Game View** ou **Device Simulator**.
- **Seuil adaptatif DPI** : `swipeMinScreenWidthRatio` (`0.06f`, ≈ `65 px` sur 1080p) avec plancher `swipeMinPixelsFallback` (`48 px`).
- **Protection UI** : tout contact débutant sur un bouton UI (`IsPointerOverGameObject`) est ignoré par le swipe.
- **Actions méta** : exclusivement via les boutons tactiles du `MobilePrototypeHud` (`Jouer`, `Pause`, `Reprendre`, `Rejouer`) qui publient sur l'`EventBus`.

| Geste tactile | Action |
| --- | --- |
| Swipe gauche | Voie gauche |
| Swipe droite | Voie droite |
| Swipe haut | Saut |
| Swipe bas (sol) | Roulade |
| Swipe bas (air) | Plongeon → roulade auto à l'atterrissage |
| Bouton `II` | Pause (sauvegarde auto) |
| Boutons `JOUER` / `REPRENDRE` / `REJOUER` | Transitions d'état |

---

## 4. Cycle de vie mobile & Qualité adaptative

- **Orientation & écran** : `GameBootstrap` verrouille `ScreenOrientation.Portrait` et `SleepTimeout.NeverSleep`.
- **Pause auto & sauvegarde** : `OnApplicationPause(true)`, `OnApplicationFocus(false)` et `OnApplicationQuit()` mettent automatiquement la partie en pause si le joueur est en `Playing` et écrivent `kinetix_phase1_save.json` de façon atomique (`*.tmp` → replace).
- **Qualité adaptative (`AdaptiveQualityService`)** :
  - Détecte le tier initial (`Low` / `Medium` / `High`) selon RAM, CPU et VRAM.
  - Applique `targetFrameRate = 60`, `renderScale` (`ScalableBufferManager`), `shadows`, `shadowDistance`, `antiAliasing`, `lodBias`, `globalTextureMipmapLimit` et `allowHDR = false`.
  - En cas de FPS moyen `< 50` pendant `5 s` cumulées (ex. chauffe Android), rétrograde automatiquement d'un cran (`High → Medium → Low`).
- **Chargement d'assets** : abstrait derrière `IAssetLoader` (`ResourcesFallbackAssetLoader` actif par défaut, `AddressablesAssetLoader` activé automatiquement dès l'installation de `com.unity.addressables`).

---

## 5. Checklist de tests manuels — Phase 1 (Éditeur + Device Simulator)

- [ ] **Input System actif** : aucune erreur console liée à `UnityEngine.Input` ou `StandaloneInputModule`.
- [ ] **Swipes via TouchSimulation** : clic-glissé gauche/droite/haut/bas fonctionne en Game View et Device Simulator.
- [ ] **Protection UI** : toucher le bouton `II` met en pause sans déclencher de saut ni de changement de voie.
- [ ] **Safe Area** : tester un appareil à encoche/Dynamic Island dans **Device Simulator** — le badge qualité et le bouton `II` restent dégagés.
- [ ] **Mécaniques runner** : saut (`LowBarrier`), roulade (`HighGate`), plongeon aérien → roulade auto, course sur `SurfableTop`, trébuchement latéral + rebond, double trébuchement → `GameOver`, crash frontal → `GameOver`.
- [ ] **Pause auto & sauvegarde** : passer en arrière-plan (ou perdre le focus) déclenche `Paused` et crée `kinetix_phase1_save.json`.
- [ ] **Qualité adaptative** : le badge affiche bien `Q: LOW/MED/HIGH (AUTO)`.
- [ ] **Budget mobile** : lancer **`Tools > Kinetix Dash > Mobile: Audit ASTC & Draw Call Budget`**.
