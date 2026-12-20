using KinetixDash.Core;
using KinetixDash.Gameplay;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace KinetixDash.EditorTools
{
    /// <summary>
    /// Constructeur automatique de la scène prototype Phase 1 pour Kinetix Dash.
    /// Génère les ScriptableObjects de config, des matériaux URP partagés (sharedMaterial uniquement),
    /// une piste de test 3 voies avec tous les types d'obstacles et le rig joueur/caméra.
    /// </summary>
    public static class Phase1PrototypeBuilder
    {
        private const string ConfigFolder = "Assets/_Project/Configs";
        private const string MaterialFolder = "Assets/_Project/Materials";
        private const string ScenePath = "Assets/_Project/Scenes/Phase1_Prototype.unity";

        private const string PlayerConfigPath = "Assets/_Project/Configs/PlayerConfig.asset";
        private const string CameraConfigPath = "Assets/_Project/Configs/CameraConfig.asset";

        [MenuItem("Tools/Kinetix Dash/Phase 1: Build Prototype Scene")]
        public static void BuildPrototypeScene()
        {
            EnsureFolders();

            PlayerConfigSO playerConfig = GetOrCreateAsset<PlayerConfigSO>(PlayerConfigPath);
            CameraConfigSO cameraConfig = GetOrCreateAsset<CameraConfigSO>(CameraConfigPath);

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

            // Groupes hiérarchiques propres
            GameObject systemsRoot = new GameObject("--- SYSTEMS ---");
            GameObject envRoot = new GameObject("--- ENVIRONMENT ---");
            GameObject playerGroup = new GameObject("--- PLAYER ---");

            // Lumière directionnelle chaude (style cartoon lumineux)
            CreateWarmDirectionalLight(envRoot.transform);

            // Piste 3 voies (220m de long pour tester confortablement)
            float laneWidth = playerConfig.laneWidth;
            BuildTrack(envRoot.transform, laneWidth, 230f, matTrack, matLaneEdge, matLaneDivider);

            // Obstacles de test couvrant tous les cas de collision
            GameObject obstaclesRoot = new GameObject("TestObstacles");
            obstaclesRoot.transform.SetParent(envRoot.transform, false);
            BuildTestObstacles(obstaclesRoot.transform, laneWidth, matFullBlock, matLowBarrier, matHighGate, matSurfable);

            // Point de départ et rig joueur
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

            // Caméra suiveuse portrait
            FollowCameraController followCamera = BuildFollowCamera(cameraConfig, playerController);

            // Point de composition unique (GameBootstrap)
            GameObject bootstrapGo = new GameObject("GameBootstrap");
            bootstrapGo.transform.SetParent(systemsRoot.transform, false);
            GameBootstrap bootstrap = bootstrapGo.AddComponent<GameBootstrap>();
            bootstrap.Configure(
                playerConfig,
                cameraConfig,
                playerController,
                inputReader,
                followCamera,
                spawnPointGo.transform,
                autoStartRun: true
            );
            EditorUtility.SetDirty(bootstrap);

            // Paramètres d'ambiance (brouillard chaud léger + ciel lumineux)
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.98f, 0.86f, 0.72f);
            RenderSettings.fogStartDistance = 65f;
            RenderSettings.fogEndDistance = 165f;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.76f, 0.72f, 0.68f);

            // Sauvegarde de la scène
            EditorSceneManager.SaveScene(scene, ScenePath);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();

            Debug.Log($"[KinetixDash] Scène prototype Phase 1 créée avec succès : {ScenePath}");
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

            // Sol principal
            GameObject ground = CreatePrimitiveNoDestroy("Ground", PrimitiveType.Cube, trackRoot.transform);
            ground.transform.position = new Vector3(0f, -0.5f, centerZ);
            ground.transform.localScale = new Vector3(totalWidth, 1f, length);
            ground.GetComponent<Renderer>().sharedMaterial = trackMat;

            // Séparateurs de voies (visuel uniquement, sans collider)
            float[] dividerXs = { -laneWidth * 0.5f, laneWidth * 0.5f };
            for (int i = 0; i < dividerXs.Length; i++)
            {
                GameObject line = CreatePrimitiveNoDestroy($"LaneDivider_{i}", PrimitiveType.Cube, trackRoot.transform);
                StripCollider(line);
                line.transform.position = new Vector3(dividerXs[i], 0.015f, centerZ);
                line.transform.localScale = new Vector3(0.12f, 0.03f, length);
                line.GetComponent<Renderer>().sharedMaterial = dividerMat;
            }

            // Bordures extérieures colorées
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
            // Séquence pédagogique pour tester toutes les mécaniques Phase 1
            CreateObstacle(parent, "LowBarrier_01_Jump", ObstacleKind.LowBarrier, 0 * laneWidth, 24f, laneWidth * 0.85f, 1.05f, 0.6f, 0f, lowBarrierMat);
            CreateObstacle(parent, "HighGate_01_Roll", ObstacleKind.HighGate, 0 * laneWidth, 42f, laneWidth * 0.9f, 1.6f, 0.7f, 1.25f, highGateMat);
            CreateObstacle(parent, "FullBlock_01_Left", ObstacleKind.FullBlock, -1 * laneWidth, 60f, laneWidth * 0.85f, 2.8f, 1.2f, 0f, fullBlockMat);
            CreateObstacle(parent, "FullBlock_02_Right", ObstacleKind.FullBlock, 1 * laneWidth, 74f, laneWidth * 0.85f, 2.8f, 1.2f, 0f, fullBlockMat);
            CreateObstacle(parent, "SurfableBlock_01_Center", ObstacleKind.SurfableTop, 0 * laneWidth, 94f, laneWidth * 0.9f, 1.6f, 16f, 0f, surfableMat);
            CreateObstacle(parent, "LowBarrier_02_Left", ObstacleKind.LowBarrier, -1 * laneWidth, 122f, laneWidth * 0.85f, 1.05f, 0.6f, 0f, lowBarrierMat);
            CreateObstacle(parent, "HighGate_02_Right", ObstacleKind.HighGate, 1 * laneWidth, 138f, laneWidth * 0.9f, 1.6f, 0.7f, 1.25f, highGateMat);
            CreateObstacle(parent, "SurfableBlock_02_Center", ObstacleKind.SurfableTop, 0 * laneWidth, 158f, laneWidth * 0.9f, 1.9f, 18f, 0f, surfableMat);

            // Mur final sur les 3 voies pour tester GameOver + Redémarrage (R)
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

            // Placeholder visuel original (sans colliders)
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

            camGo.AddComponent<AudioListener>();

            FollowCameraController follow = camGo.AddComponent<FollowCameraController>();
            follow.Initialize(cameraConfig, target);
            EditorUtility.SetDirty(follow);
            return follow;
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
