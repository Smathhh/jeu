using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UI;
using AtlasRush.Core;
using AtlasRush.UI;

namespace AtlasRush.EditorTools
{
    /// <summary>
    /// Crée en un clic le squelette complet de la scène MainMenu (Canvas 1080×1920 Portrait, Safe Area,
    /// SaveSystem, UIManager et Studio 3D avec RenderTexture + éclairage chaud 3 points).
    /// </summary>
    public static class MainMenuSceneBuilder
    {
        [MenuItem("Tools/Atlas Rush/Setup MainMenu Scene")]
        public static void BuildScene()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            // 1. SaveSystem persistant
            GameObject saveGo = new GameObject("SaveSystem");
            saveGo.AddComponent<SaveSystem>();

            // 2. RenderTexture pour la preview 3D studio
            string rtPath = "Assets/_Project/CharacterPreviewRT.renderTexture";
            RenderTexture rt = AssetDatabase.LoadAssetAtPath<RenderTexture>(rtPath);
            if (rt == null)
            {
                rt = new RenderTexture(512, 768, 16, RenderTextureFormat.ARGB32);
                rt.name = "CharacterPreviewRT";
                AssetDatabase.CreateAsset(rt, rtPath);
            }

            // 3. Studio 3D isolé
            GameObject studioRoot = new GameObject("CharacterPreviewStudio");
            studioRoot.transform.position = new Vector3(100f, 0f, 0f);
            CharacterPreviewStudio studio = studioRoot.AddComponent<CharacterPreviewStudio>();

            GameObject pivot = new GameObject("TurntablePivot");
            pivot.transform.SetParent(studioRoot.transform, false);

            GameObject camGo = new GameObject("StudioCamera");
            camGo.transform.SetParent(studioRoot.transform, false);
            camGo.transform.localPosition = new Vector3(0f, 1.35f, 3.85f);
            Camera studioCam = camGo.AddComponent<Camera>();
            studioCam.clearFlags = CameraClearFlags.SolidColor;
            studioCam.backgroundColor = new Color(0.11f, 0.24f, 0.34f, 0f);
            studioCam.targetTexture = rt;

            // Éclairage studio 3 points (Key chaud, Fill doux, Rim doré)
            AddStudioLight(studioRoot.transform, "KeyLight", new Vector3(30f, -35f, 0f), new Color(1f, 0.94f, 0.82f), 1.4f);
            AddStudioLight(studioRoot.transform, "FillLight", new Vector3(15f, 55f, 0f), new Color(0.75f, 0.90f, 1f), 0.6f);
            AddStudioLight(studioRoot.transform, "RimLight", new Vector3(25f, 165f, 0f), new Color(1f, 0.78f, 0.42f), 0.9f);

            // Assigner les références sérialisées du studio
            SerializedObject studioSo = new SerializedObject(studio);
            studioSo.FindProperty("studioCamera").objectReferenceValue = studioCam;
            studioSo.FindProperty("turntablePivot").objectReferenceValue = pivot.transform;
            studioSo.FindProperty("targetRenderTexture").objectReferenceValue = rt;
            studioSo.ApplyModifiedPropertiesWithoutUndo();

            // 4. Canvas Portrait 1080×1920 + SafeAreaFitter
            GameObject canvasGo = new GameObject("MainMenuCanvas");
            Canvas canvas = canvasGo.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            CanvasScaler scaler = canvasGo.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080f, 1920f);
            scaler.matchWidthOrHeight = 0.5f;
            canvasGo.AddComponent<GraphicRaycaster>();

            GameObject safeGo = CreateUIObject("SafeArea", canvasGo.transform);
            safeGo.AddComponent<SafeAreaFitter>();

            // Aperçu 3D (RawImage lié au RenderTexture)
            GameObject previewGo = CreateUIObject("CharacterPreview_RawImage", safeGo.transform);
            RawImage raw = previewGo.AddComponent<RawImage>();
            raw.texture = rt;

            // Conteneur UIManager
            GameObject uiMgrGo = new GameObject("UIManager");
            uiMgrGo.AddComponent<UIManager>();

            // Sauvegarder la scène
            string sceneDir = "Assets/_Project/Scenes";
            if (!AssetDatabase.IsValidFolder(sceneDir)) AssetDatabase.CreateFolder("Assets/_Project", "Scenes");
            string scenePath = $"{sceneDir}/MainMenu.unity";
            EditorSceneManager.SaveScene(scene, scenePath);
            Debug.Log($"[MainMenuSceneBuilder] ✅ Scène créée : {scenePath}. Assignez les écrans et boutons selon UNITY_SETUP_GUIDE.md !");
        }

        private static GameObject CreateUIObject(string name, Transform parent)
        {
            GameObject go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            return go;
        }

        private static void AddStudioLight(Transform parent, string name, Vector3 euler, Color color, float intensity)
        {
            GameObject l = new GameObject(name);
            l.transform.SetParent(parent, false);
            l.transform.localRotation = Quaternion.Euler(euler);
            Light light = l.AddComponent<Light>();
            light.type = LightType.Directional;
            light.color = color;
            light.intensity = intensity;
        }
    }
}
