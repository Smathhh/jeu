# Kinetix Dash — Phase 1 : Prototype (Setup & Tests)

> Projet **100 % original** Unity (2022 LTS / Unity 6, URP, C#).  
> Format cible : Mobile portrait `1080×1920`, 60 FPS milieu de gamme.

## 1. Démarrage rapide dans Unity

1. Créez (ou ouvrez) un projet Unity **3D (URP)** en 2022 LTS ou Unity 6.
2. Copiez le dossier `Assets/_Project` de `unity-kinetix-runner/` dans le dossier `Assets/` de votre projet Unity.
3. Attendez la compilation des 3 assembly definitions :
   - `KinetixDash.Core`
   - `KinetixDash.Gameplay`
   - `KinetixDash.Editor` (Editor uniquement)
4. Ouvrez le menu Unity :  
   **`Tools > Kinetix Dash > Phase 1: Build Prototype Scene`**
5. Ouvrez la vue **Game**, réglez le format sur **`1080×1920 Portrait`**, puis cliquez sur **Play**.

---

## 2. Hiérarchie de la scène générée (`Phase1_Prototype.unity`)

```text
Phase1_Prototype
├── --- SYSTEMS ---
│   └── GameBootstrap                 (GameBootstrap)
├── --- ENVIRONMENT ---
│   ├── WarmDirectionalLight          (Light - Directional, Soft Shadows)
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
└── Main Camera                       (Camera, AudioListener, FollowCameraController)
```

---

## 3. Références Inspector à vérifier

### `GameBootstrap`
- `_playerConfig` → `Assets/_Project/Configs/PlayerConfig.asset`
- `_cameraConfig` → `Assets/_Project/Configs/CameraConfig.asset`
- `_playerController` → `Player`
- `_inputReader` → `Player`
- `_followCamera` → `Main Camera`
- `_spawnPoint` → `SpawnPoint`
- `_autoStartRun` → `true` (lance directement la course en Play Mode)

### `Player` (`PlayerController` & `PlayerInputReader`)
- `_config` → `PlayerConfig.asset`
- `_inputReader` → `Player`
- `_visualRoot` → `Player/VisualRoot`

### `Main Camera` (`FollowCameraController`)
- `_config` → `CameraConfig.asset`
- `_target` → `Player`

---

## 4. Contrôles de test

| Action | Clavier | Mobile / Souris |
| --- | --- | --- |
| Voie gauche | `A` ou `←` | Swipe gauche |
| Voie droite | `D` ou `→` | Swipe droite |
| Saut | `W`, `↑` ou `Espace` | Swipe haut |
| Roulade (sol) / Plongeon (air) | `S` ou `↓` | Swipe bas |
| Pause / Reprendre | `P` ou `Échap` | — |
| Redémarrer la course | `R` (ou `Espace`/`Entrée` en Game Over) | — |

---

## 5. Checklist de tests manuels — Phase 1

- [ ] **Démarrage** : la scène se génère sans erreur Console ; le joueur court automatiquement sur la voie centrale.
- [ ] **3 voies** : `A/D` ou `←/→` (et swipe gauche/droite) déplacent le joueur de façon fluide entre `-2.6m`, `0m`, `+2.6m` avec inclinaison (banking) du `VisualRoot`.
- [ ] **Input buffering** : appuyer légèrement avant d'atterrir déclenche bien l'action suivante sans perte d'input.
- [ ] **Saut** : passe proprement par-dessus `LowBarrier_01_Jump` (Z=24m).
- [ ] **Roulade** : passe proprement sous `HighGate_01_Roll` (Z=42m) ; la capsule du `CharacterController` se réduit bien à `0.9m` puis revient à `1.9m`.
- [ ] **Plongeon aérien** : appuyer sur `S/↓` en plein saut ramène rapidement au sol et enchaîne une roulade automatique à l'atterrissage.
- [ ] **Surface praticable** : sauter sur `SurfableBlock_01_Center` (Z=94m) permet de courir sur le toit sans crash.
- [ ] **Trébuchement latéral** : frotter le côté de `FullBlock_01_Left` pendant un changement de voie déclenche un `PlayerStumbledEvent` (log + secousse caméra) et rebondit vers la voie précédente.
- [ ] **Double trébuchement** : deux trébuchements dans la fenêtre `stumbleWindowSeconds` (2.5s) provoquent un crash fatal (`GameOver`).
- [ ] **Crash frontal & Game Over** : percuter `FullBlock_EndWall` ou une barrière non esquivée passe la `GameStateMachine` à `GameOver` avec secousse caméra.
- [ ] **Pause & Restart** : `P/Échap` fige puis reprend ; `R` remet le joueur au `SpawnPoint` et relance immédiatement la course.
- [ ] **Zéro allocation / Batching** : Profiler Unity sans pics GC dans `Update()` / `LateUpdate()` ; tous les matériaux sont partagés (`sharedMaterial`).

---

## 6. Architecture & Contraintes respectées

- **Namespaces & asmdef** : `KinetixDash.Core`, `KinetixDash.Gameplay`, `KinetixDash.Editor`.
- **Zéro singleton MonoBehaviour** : `ServiceLocator` statique léger + `EventBus` statique typé par canal générique (zéro boxing) + `GameBootstrap` unique.
- **Data-driven** : `PlayerConfigSO` et `CameraConfigSO`.
- **Performances** : zéro allocation dans `Tick()` / `Update()` / `LateUpdate()` / `OnControllerColliderHit()`.
