# Guide de Configuration Unity — **Atlas Rush 3D** (2022 LTS / Unity 6 · URP)

Ce dossier (`unity-atlas-rush/`) contient l'architecture complète **C# / URP / Assembly Definitions** pour le runner 3D mobile **100 % original**.

---

## 1. Arborescence complète

```text
unity-atlas-rush/
├── UNITY_SETUP_GUIDE.md
└── Assets/
    ├── _Art/
    │   └── ToGenerate/
    │       ├── 01_face_atlas_4x4.md
    │       ├── 02_character_lowpoly_body.md
    │       ├── 03_hairstyles_15_pack.md
    │       ├── 04_accessories_8_pack.md
    │       ├── 05_ui_mainmenu_icons.md
    │       └── 06_studio_backdrop.md
    └── _Project/
        ├── Shaders/
        │   └── AtlasFaceURP.shader
        └── Scripts/
            ├── Core/
            │   ├── AtlasRush.Core.asmdef
            │   ├── GameEnums.cs
            │   ├── GameEvents.cs
            │   ├── MissionData.cs
            │   └── SaveSystem.cs
            ├── Characters/
            │   ├── AtlasRush.Characters.asmdef
            │   ├── FaceSet.cs
            │   ├── CharacterData.cs
            │   ├── CharacterCatalog.cs
            │   ├── FaceController.cs
            │   ├── CharacterProceduralBuilder.cs
            │   ├── CharacterFactory.cs
            │   └── CharacterAnimatorBridge.cs
            ├── UI/
            │   ├── AtlasRush.UI.asmdef
            │   ├── SafeAreaFitter.cs
            │   ├── UIScreen.cs
            │   ├── UIManager.cs
            │   ├── CharacterPreviewStudio.cs
            │   ├── MainMenuView.cs
            │   ├── CharactersView.cs
            │   ├── MissionsView.cs
            │   ├── SettingsView.cs
            │   └── LoadingScreenView.cs
            ├── Gameplay/
            │   ├── AtlasRush.Gameplay.asmdef
            │   ├── GameplayCharacterSpawner.cs
            │   └── RunnerController3Lane.cs
            └── Editor/
                ├── AtlasRush.Editor.asmdef
                ├── CharacterGeneratorWindow.cs
                └── MainMenuSceneBuilder.cs
```

---

## 2. Configuration rapide (5 minutes dans Unity)

1. Créez un projet **Unity 2022.3 LTS** ou **Unity 6** avec le template **3D (URP)**.
2. Copiez le contenu de `unity-atlas-rush/Assets/` dans le dossier `Assets/` de votre projet Unity.
3. Installez **TextMeshPro** (import des *TMP Essential Resources* au premier lancement).
4. Exécutez **`Tools > Characters > Generate N Characters`** :
   - Choisissez `12` (ou jusqu'à `48`) personnages et cliquez sur **Générer**.
   - Génère automatiquement : `FaceAtlas_Placeholder.png`, `FaceSet_Default.asset`, matériaux partagés URP (`CharBody_URP`, `CharFace_URP`), `AtlasRunnerHumanoid.controller`, les `CharacterData`, les Prefabs et `CharacterCatalog.asset`.
5. Exécutez **`Tools > Atlas Rush > Setup MainMenu Scene`** :
   - Crée la scène `Assets/_Project/Scenes/MainMenu.unity` avec Canvas Portrait **`1080×1920`**, `SafeAreaFitter`, `SaveSystem`, `CharacterPreviewStudio` (`RenderTexture` `512×768` + éclairage 3 points) et `UIManager`.

---

## 3. Hiérarchie recommandée & références à assigner

### Scène `MainMenu`
- `SaveSystem` → composant `SaveSystem`
- `CharacterPreviewStudio` → `studioCamera`, `turntablePivot`, `targetRenderTexture`, `fallbackBodyMat`, `fallbackFaceMat`
- `MainMenuCanvas` (`CanvasScaler`: Scale With Screen Size, `1080×1920`, Match `0.5`)
  - `SafeArea` (`SafeAreaFitter`)
    - `CharacterPreview_RawImage` (`texture = CharacterPreviewRT`)
    - `TopHUD` → `CoinsText`, `KeysText`, `BestScoreText`, `MultiplierText`
    - `MainMenuScreen` (`MainMenuView` + `CanvasGroup`) → boutons `JOUER`, `PERSONNAGES`, `MISSIONS`, `BOUTIQUE`, `PARAMÈTRES`
    - `CharactersScreen` (`CharactersView` + `CanvasGroup`) → `Back`, `Prev`, `Next`, `FaceZoom`, `Name`, `Rarity`, `SpeedSlider`, `MagnetSlider`, `BonusText`, `ActionButton`
    - `MissionsScreen` (`MissionsView` + `CanvasGroup`) → `SeriesHeaderText` + 3 `MissionRowUI`
    - `ShopScreen` (`UIScreen` + `CanvasGroup`)
    - `SettingsScreen` (`SettingsView` + `CanvasGroup`) → `Sound`, `Music`, `Vibration`, `QualityDropdown`, `LanguageDropdown`
    - `LoadingScreen` (`LoadingScreenView` + `CanvasGroup`) → `ProgressBar`, `PercentText`
- `UIManager` → assigner les 6 écrans, les 4 `TMP_Text`, `CharacterCatalog.asset`, `CharacterPreviewStudio`, `gameplaySceneName = "Gameplay"`, `AudioSource` + clip clic.

### Scène `Gameplay`
- Ajoutez `GameplayCharacterSpawner` et `RunnerController3Lane` sur le même GameObject `PlayerRoot`.
- Assignez `catalog = CharacterCatalog.asset`, `runnerController`, `fallbackBodyMaterial`, `fallbackFaceMaterial`.
- Ajoutez les scènes `MainMenu` et `Gameplay` dans **File > Build Settings**.

---

## 4. Mapping des animations Mixamo (Humanoid)
Dans `Assets/_Project/GeneratedCharacters/AtlasRunnerHumanoid.controller`, glissez vos clips `.fbx` (Rig = **Humanoid**, Loop Time activé sur `IdleMenu` et `Run`) dans chacun des 8 états : `IdleMenu`, `Run`, `Jump`, `Roll`, `StrafeLeft`, `StrafeRight`, `Crash`, `Victory`.

---

## 5. Checklist de tests manuels
- [ ] `Tools > Characters > Generate N Characters` génère sans erreur `CharacterCatalog`, `FaceSet_Default`, `FaceAtlas_Placeholder.png` et `N` prefabs.
- [ ] Même seed = personnage strictement identique (aucun chapeau sur afro/crête haute).
- [ ] Dans `MainMenu`, le personnage sélectionné s'affiche dans la `RenderTexture`, tourne doucement, cligne des yeux automatiquement et fait des sourires/clins d'œil.
- [ ] Dans `PERSONNAGES`, le swipe gauche/droite fait défiler les héros, le bouton zoom cadre le visage en gros plan, et **Acheter / Sélectionner** met à jour les pièces et `atlas_rush_save.json`.
- [ ] Dans `MISSIONS`, les 3 missions actives affichent leur barre de progression et le multiplicateur.
- [ ] Dans `PARAMÈTRES`, changer son/musique/vibrations/qualité/langue persiste après redémarrage.
- [ ] Cliquer sur **JOUER** affiche l'écran de chargement asynchrone et instancie exactement le personnage choisi dans `Gameplay` avec son `FaceController` actif.
- [ ] En course : `LookAt(targetLane)` déplace les pupilles vers la voie visée, `Jump` / `Roll` / `Crash` déclenchent les expressions faciales et mettent à jour les missions.
- [ ] Profiler Unity : `0 B GC Alloc` en continu dans `FaceController.Update` et `RunnerController3Lane.Update` ; matériaux partagés avec `MaterialPropertyBlock` (Draw Calls bas).
