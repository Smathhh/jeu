using System.Collections.Generic;
using UnityEditor;
using UnityEditor.Build;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace KinetixDash.EditorTools
{
    /// <summary>
    /// Outils d'éditeur pour configurer les Player Settings Android / iOS
    /// et auditer le budget mobile (ASTC + estimation des draw calls < 100).
    /// </summary>
    public static class MobileBuildConfigurator
    {
        private const int DrawCallBudget = 100;

        [MenuItem("Tools/Kinetix Dash/Mobile: Apply Android & iOS Player Settings")]
        public static void ApplyMobilePlayerSettings()
        {
            // Orientation Portrait stricte (commun Android & iOS)
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.Portrait;
            PlayerSettings.allowedAutorotateToPortrait = true;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = false;
            PlayerSettings.allowedAutorotateToLandscapeRight = false;

            // Optimisation de taille / performances
            PlayerSettings.stripEngineCode = true;
            PlayerSettings.gpuSkinning = true;
            PlayerSettings.gcIncremental = true;

            // Android : IL2CPP, ARM64, API 24+, Target Auto, Vulkan + GLES3, ASTC, AAB
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetManagedStrippingLevel(NamedBuildTarget.Android, ManagedStrippingLevel.Medium);
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel24;
            PlayerSettings.Android.targetSdkVersion = AndroidSdkVersions.AndroidApiLevelAuto;
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.Android, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { GraphicsDeviceType.Vulkan, GraphicsDeviceType.OpenGLES3 });
            EditorUserBuildSettings.androidBuildSubtarget = MobileTextureSubtarget.ASTC;
            EditorUserBuildSettings.buildAppBundle = true;

            // iOS : pré-configuration cohérente (IL2CPP, ARM64, Metal, ASTC)
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.iOS, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetManagedStrippingLevel(NamedBuildTarget.iOS, ManagedStrippingLevel.Medium);
            PlayerSettings.SetArchitecture(NamedBuildTarget.iOS, 1);
            PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.iOS, false);
            PlayerSettings.SetGraphicsAPIs(BuildTarget.iOS, new[] { GraphicsDeviceType.Metal });

            AssetDatabase.SaveAssets();
            Debug.Log("[KinetixDash] Player Settings Android (IL2CPP, ARM64, API 24+, ASTC, AAB) et iOS appliqués.");
        }

        [MenuItem("Tools/Kinetix Dash/Mobile: Audit ASTC & Draw Call Budget")]
        public static void AuditAstcAndDrawCalls()
        {
            AuditTexturesAstc();
            AuditSceneDrawCallEstimate();
        }

        private static void AuditTexturesAstc()
        {
            string[] guids = AssetDatabase.FindAssets("t:Texture2D", new[] { "Assets/_Project" });
            int total = 0;
            int nonAstc = 0;

            for (int i = 0; i < guids.Length; i++)
            {
                string path = AssetDatabase.GUIDToAssetPath(guids[i]);
                TextureImporter importer = AssetImporter.GetAtPath(path) as TextureImporter;
                if (importer == null)
                {
                    continue;
                }

                total++;
                TextureImporterPlatformSettings android = importer.GetPlatformTextureSettings("Android");
                TextureImporterPlatformSettings ios = importer.GetPlatformTextureSettings("iPhone");

                bool androidOk = android.overridden && IsAstcFormat(android.format);
                bool iosOk = ios.overridden && IsAstcFormat(ios.format);

                if (!androidOk || !iosOk)
                {
                    nonAstc++;
                    Debug.LogWarning($"[KinetixDash][ASTC] Texture non configurée en ASTC Android/iOS : {path} (Android={android.format}, iOS={ios.format})");
                }
            }

            Debug.Log($"[KinetixDash][ASTC] Audit terminé : {total} texture(s) analysée(s), {nonAstc} à convertir en ASTC.");
        }

        private static void AuditSceneDrawCallEstimate()
        {
            Scene activeScene = SceneManager.GetActiveScene();
            GameObject[] roots = activeScene.GetRootGameObjects();

            int rendererCount = 0;
            HashSet<Material> uniqueMaterials = new HashSet<Material>();

            for (int i = 0; i < roots.Length; i++)
            {
                Renderer[] renderers = roots[i].GetComponentsInChildren<Renderer>(includeInactive: false);
                for (int r = 0; r < renderers.Length; r++)
                {
                    Renderer rend = renderers[r];
                    if (!rend.enabled)
                    {
                        continue;
                    }

                    rendererCount++;
                    Material[] mats = rend.sharedMaterials;
                    for (int m = 0; m < mats.Length; m++)
                    {
                        if (mats[m] != null)
                        {
                            uniqueMaterials.Add(mats[m]);
                        }
                    }
                }
            }

            string status = rendererCount <= DrawCallBudget ? "OK" : "ATTENTION (dépassement potentiel)";
            Debug.Log(
                $"[KinetixDash][Budget] Scène '{activeScene.name}' : {rendererCount} renderers actifs, " +
                $"{uniqueMaterials.Count} matériaux partagés uniques (budget cible < {DrawCallBudget} draw calls) => {status}. " +
                "Validez le chiffre exact dans Frame Debugger sur appareil réel Android."
            );
        }

        private static bool IsAstcFormat(TextureImporterFormat format)
        {
            return format == TextureImporterFormat.ASTC_4x4 ||
                   format == TextureImporterFormat.ASTC_5x5 ||
                   format == TextureImporterFormat.ASTC_6x6 ||
                   format == TextureImporterFormat.ASTC_8x8 ||
                   format == TextureImporterFormat.ASTC_10x10 ||
                   format == TextureImporterFormat.ASTC_12x12;
        }
    }
}
