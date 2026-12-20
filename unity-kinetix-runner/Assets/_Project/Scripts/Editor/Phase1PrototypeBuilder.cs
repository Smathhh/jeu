using KinetixDash.Core;
using KinetixDash.Gameplay;
using KinetixDash.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.UI;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace KinetixDash.EditorTools
{
    /// <summary>
    /// Constructeur automatique de la scène prototype Phase 1 (100 % Mobile Android / iOS).
    /// Génère les configs ScriptableObject, les matériaux URP partagés (sharedMaterial uniquement),
    /// la piste de test 3 voies, le rig joueur/caméra, l'EventSystem Input System et le Canvas portrait
    /// 1080x1920 avec Safe Area.
    /// </summary>
    public static class Phase1PrototypeBuilder
    {
        private const string ConfigFolder = "Assets/_Project/Configs";
        private const string MaterialFolder = "Assets/_Project/Materials";
        private const string ScenePath = "Assets/_Project/Scenes/Phase1_Prototype.unity";

        private const string PlayerConfigPath = "Assets/_Project/Configs/PlayerConfig.asset";
        private const string CameraConfigPath = "Assets/_Project/Configs/CameraConfig.asset";
        private const string QualityConfigPath = "Assets/_Project/Configs/MobileQualityConfig.asset";

        [MenuItem("Tools/Kinetix Dash/Phase 1: Build Prototype Scene")]
        public static void BuildPrototypeScene()
        {
            EnsureFolders();

            PlayerConfigSO playerConfig = GetOrCreateAsset<PlayerConfigSO>(PlayerConfigPath);
            CameraConfigSO cameraConfig = GetOrCreateAsset<CameraConfigSO>(CameraConfigPath);
            MobileQualityConfigSO qualityConfig = GetOrCreateAsset<MobileQualityConfigSO>(QualityConfigPath);

            Material matTrack = GetOrCreateSharedMaterial("M_Proto_Track", new Color(0.20f, 0.24f, 0.30f));
            Material matLaneEdge = GetOrCreateSharedMaterial("M_Proto_LaneEdge", new Color(0.95f, 0.78f, 0.30f));
            Material matLaneDivider = GetOrCreateSharedMaterial("M_Proto_LaneDivider", new Color(0.92f, 0.94f, 0.97f));
            Material matPlayerBody = GetOrCreateSharedMaterial("M_Proto_PlayerBody", new Color(0.11f, 0.65f, 0.68f));
            Material matPlayerAccent = GetOrCreateSharedMaterial("M_Proto_PlayerAccent", new Color(0.98f, 0.45f, 0.22f));
            Material matFullBlock = GetOrCreateSharedMaterial("M_Proto_FullBlock", new Color(0.84f, 0.26f, 0.24f));
            Material matLowBarrier = GetOrCreateSharedMaterial("M_Proto_LowBarrier", new Color(0.96f, 0.60f, 0.14f));
            Material matHighGate = GetOrCreateSharedMaterial("M_Proto_HighGate", new Color(0.25f, 0.50f, 0.92f));
            Material matSurfable = GetOrCreateSharedMaterial("M_Proto_Surfable", new Color(0.22f, 0.70f, 0.44f));

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            GameObject systemsRoot = new GameObject("--- SYSTEMS ---");
            GameObject envRoot = new GameObject("--- ENVIRONMENT ---");
            GameObject playerGroup = new GameObject("--- PLAYER ---");
            GameObject uiRoot = new GameObject("--- UI ---");

            CreateWarmDirectionalLight(envRoot.transform);

            float laneWidth = playerConfig.laneWidth;
            BuildTrack(envRoot.transform, laneWidth, 230f, matTrack, matLaneEdge, matLaneDivider);

            GameObject obstaclesRoot = new GameObject("TestObstacles");
            obstaclesRoot.transform.SetParent(envRoot.transform, false);
            BuildTestObstacles(obstaclesRoot.transform, laneWidth, matFullBlock, matLowBarrier, matHighGate, matSurfable);

            GameObject spawnPointGo = new GameObject("SpawnPoint");
            spawnPointGo.transform.SetParent(playerGroup.transform, false);
            spawnPointGo.transform.position = new Vector3(0f, 0.05f, 0f);

            PlayerController playerController = BuildPlayerRig(
                playerGroup.transform,
                playerConfig,
                matPlayerBody,
                matPlayerAccent,
                out PlayerInputReader inputReader
            );

            FollowCameraController followCamera = BuildFollowCamera(cameraConfig, playerController);

            // EventSystem basé sur Unity Input System (aucun module legacy).
            BuildInputSystemEventSystem(systemsRoot.transform);

            // Canvas mobile portrait 1080x1920 + Safe Area + boutons tactiles ≥ 112px.
            BuildMobileCanvas(uiRoot.transform);

            // Point de composition unique (GameBootstrap).
            GameObject bootstrapGo = new GameObject("GameBootstrap");
            bootstrapGo.transform.SetParent(systemsRoot.transform, false);
            GameBootstrap bootstrap = bootstrapGo.AddComponent<GameBootstrap>();
            bootstrap.Configure(
                playerConfig,
                cameraConfig,
                qualityConfig,
                playerController,
                inputReader,
                followCamera,
                spawnPointGo.transform,
                autoStartRun: true
            );
            EditorUtility.SetDirty(bootstrap);

            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.98f, 0.86f, 0.72f);
            RenderSettings.fogStartDistance = 65f;
            RenderSettings.fogEndDistance = 165f;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.76f, 0.72f, 0.68f);

            EditorSceneManager.SaveScene(scene, ScenePath);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            Debug.Log($"[KinetixDash] Scène mobile Phase 1 créée avec succès : {ScenePath}");
        }

        private static void EnsureFolders()
        {
            CreateFolderIfMissing("Assets", "_Project");
            CreateFolderIfMissing("Assets/_Project", "Configs");
            CreateFolderIfMissing("Assets/_Project", "Materials");
            CreateFolderIfMissing("Assets/_Project", "Scenes");
        }

        private static void CreateFolderIfMissing(string parent, string child)
        {
            string full = $"{parent}/{child}";
            if (!AssetDatabase.IsValidFolder(full))
            {
                AssetDatabase.CreateFolder(parent, child);
            }
        }

        private static T GetOrCreateAsset<T>(string assetPath) where T : ScriptableObject
        {
            T asset = AssetDatabase.LoadAssetAtPath<T>(assetPath);
            if (asset != null)
            {
                return asset;
            }

            asset = ScriptableObject.CreateInstance<T>();
            AssetDatabase.CreateAsset(asset, assetPath);
            EditorUtility.SetDirty(asset);
            return asset;
        }

        private static Material GetOrCreateSharedMaterial(string name, Color color)
        {
            string path = $"{MaterialFolder}/{name}.mat";
            Material existing = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (existing != null)
            {
                ApplyColorToMaterialAsset(existing, color);
                EditorUtility.SetDirty(existing);
                return existing;
            }

            Shader shader = Shader.Find("Universal Render Pipeline/Lit");
            if (shader == null)
            {
                shader = Shader.Find("Standard");
            }

            Material mat = new Material(shader) { name = name };
            ApplyColorToMaterialAsset(mat, color);
            AssetDatabase.CreateAsset(mat, path);
            return mat;
        }

        private static void ApplyColorToMaterialAsset(Material mat, Color color)
        {
            if (mat.HasProperty("_BaseColor"))
            {
                mat.SetColor("_BaseColor", color);
            }

            if (mat.HasProperty("_Color"))
            {
                mat.SetColor("_Color", color);
            }

            if (mat.HasProperty("_Smoothness"))
            {
                mat.SetFloat("_Smoothness", 0.25f);
            }
        }

        private static void CreateWarmDirectionalLight(Transform parent)
        {
            GameObject lightGo = new GameObject("WarmDirectionalLight");
            lightGo.transform.SetParent(parent, false);
            lightGo.transform.rotation = Quaternion.Euler(48f, -32f, 0f);

            Light light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = new Color(1f, 0.94f, 0.82f);
            light.intensity = 1.25f;
            light.shadows = LightShadows.Soft;
        }

        private static void BuildTrack(
            Transform parent,
            float laneWidth,
            float length,
            Material trackMat,
            Material edgeMat,
            Material dividerMat)
        {
            GameObject trackRoot = new GameObject("Track_3Lanes");
            trackRoot.transform.SetParent(parent, false);

            float totalWidth = laneWidth * 3f + 2.2f;
            float centerZ = length * 0.5f - 10f;

            GameObject ground = CreatePrimitiveNoDestroy("Ground", PrimitiveType.Cube, trackRoot.transform);
            ground.transform.position = new Vector3(0f, -0.5f, centerZ);
            ground.transform.localScale = new Vector3(totalWidth, 1f, length);
            ground.GetComponent<Renderer>().sharedMaterial = trackMat;

            float[] dividerXs = { -laneWidth * 0.5f, laneWidth * 0.5f };
            for (int i = 0; i < dividerXs.Length; i++)
            {
                GameObject line = CreatePrimitiveNoDestroy($"LaneDivider_{i}", PrimitiveType.Cube, trackRoot.transform);
                StripCollider(line);
                line.transform.position = new Vector3(dividerXs[i], 0.015f, centerZ);
                line.transform.localScale = new Vector3(0.12f, 0.03f, length);
                line.GetComponent<Renderer>().sharedMaterial = dividerMat;
            }

            float edgeX = laneWidth * 1.5f + 0.65f;
            float[] edgeXs = { -edgeX, edgeX };
            for (int i = 0; i < edgeXs.Length; i++)
            {
                GameObject curb = CreatePrimitiveNoDestroy($"TrackCurb_{i}", PrimitiveType.Cube, trackRoot.transform);
                curb.transform.position = new Vector3(edgeXs[i], 0.25f, centerZ);
                curb.transform.localScale = new Vector3(0.4f, 0.5f, length);
                curb.GetComponent<Renderer>().sharedMaterial = edgeMat;
            }
        }

        private static void BuildTestObstacles(
            Transform parent,
            float laneWidth,
            Material fullBlockMat,
            Material lowBarrierMat,
            Material highGateMat,
            Material surfableMat)
        {
            CreateObstacle(parent, "LowBarrier_01_Jump", ObstacleKind.LowBarrier, 0 * laneWidth, 24f, laneWidth * 0.85f, 1.05f, 0.6f, 0f, lowBarrierMat);
            CreateObstacle(parent, "HighGate_01_Roll", ObstacleKind.HighGate, 0 * laneWidth, 42f, laneWidth * 0.9f, 1.6f, 0.7f, 1.25f, highGateMat);
            CreateObstacle(parent, "FullBlock_01_Left", ObstacleKind.FullBlock, -1 * laneWidth, 60f, laneWidth * 0.85f, 2.8f, 1.2f, 0f, fullBlockMat);
            CreateObstacle(parent, "FullBlock_02_Right", ObstacleKind.FullBlock, 1 * laneWidth, 74f, laneWidth * 0.85f, 2.8f, 1.2f, 0f, fullBlockMat);
            CreateObstacle(parent, "SurfableBlock_01_Center", ObstacleKind.SurfableTop, 0 * laneWidth, 94f, laneWidth * 0.9f, 1.6f, 16f, 0f, surfableMat);
            CreateObstacle(parent, "LowBarrier_02_Left", ObstacleKind.LowBarrier, -1 * laneWidth, 122f, laneWidth * 0.85f, 1.05f, 0.6f, 0f, lowBarrierMat);
            CreateObstacle(parent, "HighGate_02_Right", ObstacleKind.HighGate, 1 * laneWidth, 138f, laneWidth * 0.9f, 1.6f, 0.7f, 1.25f, highGateMat);
            CreateObstacle(parent, "SurfableBlock_02_Center", ObstacleKind.SurfableTop, 0 * laneWidth, 158f, laneWidth * 0.9f, 1.9f, 18f, 0f, surfableMat);

            for (int lane = -1; lane <= 1; lane++)
            {
                CreateObstacle(parent, $"FullBlock_EndWall_{lane}", ObstacleKind.FullBlock, lane * laneWidth, 198f, laneWidth * 0.92f, 3.2f, 1.2f, 0f, fullBlockMat);
            }
        }

        private static void CreateObstacle(
            Transform parent,
            string name,
            ObstacleKind kind,
            float x,
            float z,
            float width,
            float height,
            float depth,
            float bottomOffsetY,
            Material material)
        {
            GameObject go = CreatePrimitiveNoDestroy(name, PrimitiveType.Cube, parent);
            go.transform.position = new Vector3(x, bottomOffsetY + height * 0.5f, z);
            go.transform.localScale = new Vector3(width, height, depth);
            go.GetComponent<Renderer>().sharedMaterial = material;

            ObstacleCollider descriptor = go.AddComponent<ObstacleCollider>();
            descriptor.Configure(kind, 0f);
            EditorUtility.SetDirty(descriptor);
        }

        private static PlayerController BuildPlayerRig(
            Transform parent,
            PlayerConfigSO playerConfig,
            Material bodyMat,
            Material accentMat,
            out PlayerInputReader inputReader)
        {
            GameObject playerGo = new GameObject("Player");
            playerGo.transform.SetParent(parent, false);
            playerGo.transform.position = new Vector3(0f, 0.05f, 0f);

            CharacterController cc = playerGo.AddComponent<CharacterController>();
            cc.height = playerConfig.standHeight;
            cc.radius = 0.42f;
            cc.center = new Vector3(0f, playerConfig.standHeight * 0.5f, 0f);
            cc.stepOffset = 0.35f;
            cc.slopeLimit = 45f;
            cc.skinWidth = 0.06f;

            inputReader = playerGo.AddComponent<PlayerInputReader>();
            inputReader.Initialize(playerConfig);

            PlayerController controller = playerGo.AddComponent<PlayerController>();

            GameObject visualRoot = new GameObject("VisualRoot");
            visualRoot.transform.SetParent(playerGo.transform, false);

            GameObject torso = CreatePrimitiveNoDestroy("Torso", PrimitiveType.Capsule, visualRoot.transform);
            StripCollider(torso);
            torso.transform.localPosition = new Vector3(0f, 0.85f, 0f);
            torso.transform.localScale = new Vector3(0.68f, 0.58f, 0.52f);
            torso.GetComponent<Renderer>().sharedMaterial = bodyMat;

            GameObject head = CreatePrimitiveNoDestroy("Head", PrimitiveType.Sphere, visualRoot.transform);
            StripCollider(head);
            head.transform.localPosition = new Vector3(0f, 1.56f, 0f);
            head.transform.localScale = new Vector3(0.46f, 0.46f, 0.46f);
            head.GetComponent<Renderer>().sharedMaterial = accentMat;

            GameObject pack = CreatePrimitiveNoDestroy("Backpack", PrimitiveType.Cube, visualRoot.transform);
            StripCollider(pack);
            pack.transform.localPosition = new Vector3(0f, 1.0f, -0.32f);
            pack.transform.localScale = new Vector3(0.42f, 0.48f, 0.22f);
            pack.GetComponent<Renderer>().sharedMaterial = accentMat;

            controller.Initialize(playerConfig, inputReader, visualRoot.transform);
            EditorUtility.SetDirty(inputReader);
            EditorUtility.SetDirty(controller);

            return controller;
        }

        private static FollowCameraController BuildFollowCamera(CameraConfigSO cameraConfig, PlayerController target)
        {
            GameObject camGo = new GameObject("Main Camera");
            camGo.tag = "MainCamera";

            Camera cam = camGo.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.98f, 0.84f, 0.66f);
            cam.fieldOfView = cameraConfig.baseFov;
            cam.nearClipPlane = 0.3f;
            cam.farClipPlane = 240f;
            cam.allowHDR = false;

            camGo.AddComponent<AudioListener>();

            FollowCameraController follow = camGo.AddComponent<FollowCameraController>();
            follow.Initialize(cameraConfig, target);
            EditorUtility.SetDirty(follow);
            return follow;
        }

        private static void BuildInputSystemEventSystem(Transform parent)
        {
            GameObject esGo = new GameObject("EventSystem");
            esGo.transform.SetParent(parent, false);
            esGo.AddComponent<EventSystem>();
            esGo.AddComponent<InputSystemUIInputModule>();
        }

        private static void BuildMobileCanvas(Transform parent)
        {
            Font font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (font == null)
            {
                font = Resources.GetBuiltinResource<Font>("Arial.ttf");
            }

            GameObject canvasGo = new GameObject("MobileCanvas");
            canvasGo.transform.SetParent(parent, false);

            Canvas canvas = canvasGo.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 10;

            CanvasScaler scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080f, 1920f);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 0.5f;

            canvasGo.AddComponent<GraphicRaycaster>();

            GameObject safeAreaGo = new GameObject("SafeAreaRoot", typeof(RectTransform));
            safeAreaGo.transform.SetParent(canvasGo.transform, false);
            RectTransform safeRect = safeAreaGo.GetComponent<RectTransform>();
            StretchFull(safeRect);
            safeAreaGo.AddComponent<SafeAreaFitter>();

            MobilePrototypeHud hud = canvasGo.AddComponent<MobilePrototypeHud>();

            // Badge qualité en haut à gauche
            GameObject badgeGo = CreateUiPanel("QualityBadge", safeAreaGo.transform, new Color(0.08f, 0.12f, 0.18f, 0.72f));
            RectTransform badgeRect = badgeGo.GetComponent<RectTransform>();
            badgeRect.anchorMin = new Vector2(0f, 1f);
            badgeRect.anchorMax = new Vector2(0f, 1f);
            badgeRect.pivot = new Vector2(0f, 1f);
            badgeRect.anchoredPosition = new Vector2(36f, -36f);
            badgeRect.sizeDelta = new Vector2(280f, 76f);
            Text qualityBadgeText = CreateUiLabel("QualityText", badgeGo.transform, "Q: MED (AUTO)", 30, font, Color.white);
            StretchFull(qualityBadgeText.rectTransform);

            // Panneau Playing (Bouton Pause tactile >= 112x112 px)
            GameObject playingPanel = CreateUiGroup("PlayingHudPanel", safeAreaGo.transform);
            Button pauseButton = CreateUiButton(
                "PauseButton",
                playingPanel.transform,
                "II",
                font,
                new Vector2(116f, 116f),
                new Color(0.08f, 0.12f, 0.18f, 0.85f),
                Color.white,
                42
            );
            RectTransform pauseRect = pauseButton.GetComponent<RectTransform>();
            pauseRect.anchorMin = new Vector2(1f, 1f);
            pauseRect.anchorMax = new Vector2(1f, 1f);
            pauseRect.pivot = new Vector2(1f, 1f);
            pauseRect.anchoredPosition = new Vector2(-36f, -36f);

            // Panneau Menu
            GameObject menuPanel = CreateUiPanel("MenuPanel", safeAreaGo.transform, new Color(0.05f, 0.08f, 0.14f, 0.55f));
            Button playButton = CreateUiButton(
                "PlayButton",
                menuPanel.transform,
                "JOUER",
                font,
                new Vector2(460f, 136f),
                new Color(0.11f, 0.65f, 0.68f, 1f),
                Color.white,
                48
            );
            CenterRect(playButton.GetComponent<RectTransform>(), Vector2.zero);

            // Panneau Pause
            GameObject pausedPanel = CreateUiPanel("PausedPanel", safeAreaGo.transform, new Color(0.05f, 0.08f, 0.14f, 0.72f));
            Button resumeButton = CreateUiButton(
                "ResumeButton",
                pausedPanel.transform,
                "REPRENDRE",
                font,
                new Vector2(480f, 128f),
                new Color(0.11f, 0.65f, 0.68f, 1f),
                Color.white,
                42
            );
            CenterRect(resumeButton.GetComponent<RectTransform>(), new Vector2(0f, 90f));

            Button pauseRestartButton = CreateUiButton(
                "PauseRestartButton",
                pausedPanel.transform,
                "REJOUER",
                font,
                new Vector2(480f, 128f),
                new Color(0.95f, 0.52f, 0.18f, 1f),
                Color.white,
                42
            );
            CenterRect(pauseRestartButton.GetComponent<RectTransform>(), new Vector2(0f, -90f));

            // Panneau Game Over
            GameObject gameOverPanel = CreateUiPanel("GameOverPanel", safeAreaGo.transform, new Color(0.28f, 0.06f, 0.06f, 0.74f));
            Text gameOverTitle = CreateUiLabel("GameOverTitle", gameOverPanel.transform, "FIN DE COURSE", font, 60, Color.white);
            RectTransform titleRect = gameOverTitle.rectTransform;
            titleRect.sizeDelta = new Vector2(820f, 120f);
            CenterRect(titleRect, new Vector2(0f, 120f));

            Button gameOverRestartButton = CreateUiButton(
                "GameOverRestartButton",
                gameOverPanel.transform,
                "REJOUER",
                font,
                new Vector2(480f, 136f),
                new Color(0.95f, 0.52f, 0.18f, 1f),
                Color.white,
                46
            );
            CenterRect(gameOverRestartButton.GetComponent<RectTransform>(), new Vector2(0f, -40f));

            menuPanel.SetActive(false);
            pausedPanel.SetActive(false);
            gameOverPanel.SetActive(false);

            hud.Configure(
                menuPanel,
                playingPanel,
                pausedPanel,
                gameOverPanel,
                playButton,
                pauseButton,
                resumeButton,
                pauseRestartButton,
                gameOverRestartButton,
                qualityBadgeText
            );
            EditorUtility.SetDirty(hud);
        }

        private static GameObject CreateUiGroup(string name, Transform parent)
        {
            GameObject go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            StretchFull(go.GetComponent<RectTransform>());
            return go;
        }

        private static GameObject CreateUiPanel(string name, Transform parent, Color color)
        {
            GameObject go = CreateUiGroup(name, parent);
            Image image = go.AddComponent<Image>();
            image.color = color;
            return go;
        }

        private static Button CreateUiButton(
            string name,
            Transform parent,
            string label,
            Font font,
            Vector2 size,
            Color bgColor,
            Color textColor,
            int fontSize)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Image), typeof(Button));
            go.transform.SetParent(parent, false);
            RectTransform rect = go.GetComponent<RectTransform>();
            rect.sizeDelta = size;

            Image img = go.GetComponent<Image>();
            img.color = bgColor;

            Button button = go.GetComponent<Button>();
            button.targetGraphic = img;

            Text text = CreateUiLabel("Label", go.transform, label, fontSize, font, textColor);
            StretchFull(text.rectTransform);
            return button;
        }

        private static Text CreateUiLabel(string name, Transform parent, string content, int fontSize, Font font, Color color)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Text));
            go.transform.SetParent(parent, false);
            Text text = go.GetComponent<Text>();
            text.text = content;
            text.font = font;
            text.fontSize = fontSize;
            text.color = color;
            text.alignment = TextAnchor.MiddleCenter;
            text.raycastTarget = false;
            return text;
        }

        private static Text CreateUiLabel(string name, Transform parent, string content, Font font, int fontSize, Color color)
        {
            return CreateUiLabel(name, parent, content, fontSize, font, color);
        }

        private static void StretchFull(RectTransform rect)
        {
            rect.anchorMin = Vector2.zero;
            rect.anchorMax = Vector2.one;
            rect.offsetMin = Vector2.zero;
            rect.offsetMax = Vector2.zero;
        }

        private static void CenterRect(RectTransform rect, Vector2 anchoredPos)
        {
            rect.anchorMin = new Vector2(0.5f, 0.5f);
            rect.anchorMax = new Vector2(0.5f, 0.5f);
            rect.pivot = new Vector2(0.5f, 0.5f);
            rect.anchoredPosition = anchoredPos;
        }

        private static GameObject CreatePrimitiveNoDestroy(string name, PrimitiveType type, Transform parent)
        {
            GameObject go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            return go;
        }

        private static void StripCollider(GameObject go)
        {
            Collider col = go.GetComponent<Collider>();
            if (col != null)
            {
                Object.DestroyImmediate(col);
            }
        }
    }
}
