# Kinetix Dash — Configuration Mobile Android / iOS, ASTC & Addressables

Guide opérationnel pour **Phase 1 — 100 % Mobile uniquement (Android puis iOS)**.  
Vous pouvez appliquer automatiquement tous les réglages ci-dessous dans Unity via :  
**`Tools > Kinetix Dash > Mobile: Apply Android & iOS Player Settings`**.

---

## 1. Player Settings Android recommandés

| Paramètre Unity (`Player Settings > Android`) | Valeur recommandée | Raison |
| --- | --- | --- |
| **Default Orientation** | `Portrait` (auto-rotate désactivé sauf `Portrait`) | Jeu pensé exclusivement en portrait `1080×1920`. |
| **Scripting Backend** | `IL2CPP` | Requis pour Google Play (64-bit) et meilleures perfs CPU. |
| **Target Architectures** | `ARM64` (coché uniquement) | Standard Play Store moderne, binaire plus léger. |
| **Minimum API Level** | `Android 7.0 (API 24)` | Couverture très large + support Vulkan / ASTC / EnhancedTouch. |
| **Target API Level** | `Automatic (highest installed)` (API 34+ / 35) | Conformité Google Play actuelle. |
| **Graphics APIs** | `Vulkan`, puis `OpenGLES3` (Auto décoché) | Meilleures perfs GPU avec fallback propre. |
| **Texture Compression** | `ASTC` (`Build Settings > Texture Compression`) | Compression GPU mobile moderne, faible RAM/VRAM. |
| **Managed Stripping Level** | `Medium` | Réduit la taille APK/AAB sans casser les scripts. |
| **Strip Engine Code** | `Activé` | Retire les modules Unity inutilisés (gains taille/temps de lancement). |
| **GPU Skinning** | `Activé` | Soulage le CPU pour les personnages animés (Phase 4). |
| **Incremental GC** | `Activé` | Évite les pics GC perceptibles à 60 FPS. |
| **Build App Bundle (Google Play)** | `Activé (AAB)` | Format obligatoire Play Store, téléchargement allégé. |
| **Active Input Handling** | `Input System Package (New)` | 100 % tactile `EnhancedTouch`, zéro module legacy. |

### Pré-configuration iOS (étape suivante)
- **Orientation** : `Portrait` uniquement.
- **Scripting Backend** : `IL2CPP`, **Architecture** : `ARM64`.
- **Graphics API** : `Metal` uniquement.
- **Texture Compression** : `ASTC`.
- **Managed Stripping Level** : `Medium`.

---

## 2. Budget Performance, ASTC & Addressables

### Budget cible (Android milieu de gamme)
- **FPS cible** : `60 FPS` constant (`Application.targetFrameRate = 60`, `vSyncCount = 0`).
- **Draw calls** : **`< 100 draw calls`** (visez 50–80 en course pour garder de la marge sur les effets Phase 7).
- **Mémoire & Batching** : matériaux URP partagés (`sharedMaterial` uniquement), SRP Batcher activé sur l'asset URP Pipeline.

### Conventions ASTC (Android & iOS)
- **Décors / sols / chunks (Phases 2+)** : `ASTC 6x6` (bon équilibre netteté/poids).
- **Personnages / atlas visages / UI / icônes (Phases 4–5)** : `ASTC 4x4` (détails nets sans artefacts).
- **Props lointains / skybox / ombres** : `ASTC 8x8`.
- **Audit éditeur** : lancez **`Tools > Kinetix Dash > Mobile: Audit ASTC & Draw Call Budget`**.

### Addressables (assets lourds)
1. Installez **`com.unity.addressables`** depuis le Package Manager.
2. L'assemblage **`KinetixDash.Addressables`** se compile automatiquement (`KINETIX_ADDRESSABLES`).
3. Groupes recommandés à partir des phases 2–5 :
   - `Core_Local` (bundle local) : configs, HUD minimal, joueur par défaut.
   - `World_Biomes` (local ou distant) : chunks de décors, textures ASTC 6x6.
   - `Characters_Skins` (local ou distant) : meshes/atlas personnages supplémentaires.
   - `Audio_Music` (streaming/compressé Vorbis) : musiques et boucles d'ambiance.
4. Dans le bootstrap (ou la scène de lancement Phase 5), appelez `gameBootstrap.SetAssetLoader(new AddressablesAssetLoader())` pour remplacer le fallback `ResourcesFallbackAssetLoader`.

---

## 3. Checklist de test sur appareil réel Android

### Préparation
- [ ] Activer **Options développeur** + **Débogage USB** sur le smartphone Android (API 24+, idéalement un milieu de gamme 4–6 Go RAM).
- [ ] Compiler en **Development Build + Autoconnect Profiler** pour la passe perf, puis re-tester un build **Release IL2CPP ARM64** sans Profiler.

### Affichage & Ergonomie
- [ ] L'application s'ouvre strictement en **Portrait** (aucune rotation involontaire en paysage).
- [ ] L'écran ne s'éteint pas pendant une course (`SleepTimeout.NeverSleep`).
- [ ] **Safe Area** : le badge qualité et le bouton `II` ne sont pas masqués par la caméra frontale, l'encoche ou la barre gestuelle système.
- [ ] Boutons tactiles confortables au pouce (`≥ 116 px` à `1080×1920`).

### Contrôles tactiles & Gameplay
- [ ] Swipes gauche / droite / haut / bas réactifs et précis (tester petits swipes courts et rapides).
- [ ] Aucun conflit entre appui sur le bouton `II` et détection de swipe.
- [ ] Enchaînement saut, roulade sous `HighGate`, plongeon aérien → roulade auto, course sur `SurfableTop`.
- [ ] Trébuchement latéral + rebond + double trébuchement → `GameOver`, puis `REJOUER` instantané.

### Cycle de vie OS & Persistance
- [ ] Appuyer sur **Home** en pleine course → revenir dans l'app : la partie est bien passée en **Paused** (jamais de mort injuste au retour).
- [ ] Simuler un **appel entrant / tiroir de notifications** (`OnApplicationFocus(false)`) : pause auto déclenchée.
- [ ] Forcer la fermeture (**swipe up** dans le sélecteur d'apps) puis relancer : le fichier `kinetix_phase1_save.json` conserve bien le meilleur score (`bestDistance`).

### Performance, Draw Calls & Thermique
- [ ] **Unity Profiler** (sur appareil réel) : frame time moyen `≤ 16.6 ms` (`60 FPS`), **0 B GC Alloc** par frame dans `Update()` / `LateUpdate()` / `Tick()`.
- [ ] **Frame Debugger** : draw calls / batches totaux **`< 100`**.
- [ ] **Qualité adaptative** : vérifier le palier initial auto (`LOW` / `MED` / `HIGH`) sur le badge ; jouer 5–10 min en continu pour vérifier la stabilité thermique et l'éventuelle rétrogradation automatique propre.
- [ ] **Build final Release** : vérifier l'absence totale d'erreurs dans `adb logcat -s Unity`.
