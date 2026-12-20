using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;
using AtlasRush.Characters;

namespace AtlasRush.EditorTools
{
    /// <summary>
    /// Fenêtre éditeur : Tools > Characters > Generate N Characters.
    /// Crée automatiquement l'atlas de visage PNG, le FaceSet, les matériaux URP partagés,
    /// l'Animator Controller compatible Mixamo Humanoid, N ScriptableObjects + Prefabs et le CharacterCatalog.
    /// </summary>
    public class CharacterGeneratorWindow : EditorWindow
    {
        private int _count = 12;
        private int _baseSeed = 2026;
        private string _outputFolder = "Assets/_Project/GeneratedCharacters";

        [MenuItem("Tools/Characters/Generate N Characters")]
        public static void OpenWindow()
        {
            GetWindow<CharacterGeneratorWindow>("Generate Characters");
        }

        private void OnGUI()
        {
            GUILayout.Label("Atlas Rush — Générateur de Personnages", EditorStyles.boldLabel);
            _count = EditorGUILayout.IntSlider("Nombre de personnages", _count, 2, 48);
            _baseSeed = EditorGUILayout.IntField("Seed de base", _baseSeed);
            _outputFolder = EditorGUILayout.TextField("Dossier de sortie", _outputFolder);

            EditorGUILayout.Space(10);
            if (GUILayout.Button($"Générer {_count} personnages complets", GUILayout.Height(36)))
            {
                GenerateCharacters(_count, _baseSeed, _outputFolder);
            }
        }

        public static void GenerateCharacters(int count, int baseSeed, string rootFolder)
        {
            EnsureFolder(rootFolder);
            EnsureFolder($"{rootFolder}/Data");
            EnsureFolder($"{rootFolder}/Prefabs");
            EnsureFolder($"{rootFolder}/Materials");

            // 1. Atlas de visage placeholder (1024×1024 PNG transparent)
            string atlasPath = $"{rootFolder}/FaceAtlas_Placeholder.png";
            Texture2D atlasTex = CharacterProceduralBuilder.GeneratePlaceholderFaceAtlas(1024);
            File.WriteAllBytes(atlasPath, atlasTex.EncodeToPNG());
            Object.DestroyImmediate(atlasTex);
            AssetDatabase.ImportAsset(atlasPath);
            TextureImporter importer = AssetImporter.GetAtPath(atlasPath) as TextureImporter;
            if (importer != null)
            {
                importer.alphaIsTransparency = true;
                importer.mipmapEnabled = false;
                importer.SaveAndReimport();
            }
            Texture2D importedAtlas = AssetDatabase.LoadAssetAtPath<Texture2D>(atlasPath);

            // 2. FaceSet ScriptableObject
            string faceSetPath = $"{rootFolder}/FaceSet_Default.asset";
            FaceSet faceSet = AssetDatabase.LoadAssetAtPath<FaceSet>(faceSetPath);
            if (faceSet == null)
            {
                faceSet = CreateInstance<FaceSet>();
                AssetDatabase.CreateAsset(faceSet, faceSetPath);
            }
            faceSet.atlasTexture = importedAtlas;
            EditorUtility.SetDirty(faceSet);

            // 3. Matériaux URP partagés (1 corps + 1 visage pour tout le jeu -> batching optimal !)
            Material bodyMat = GetOrCreateMaterial($"{rootFolder}/Materials/CharBody_URP.mat", Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard"));
            Shader faceShader = Shader.Find("AtlasRush/URP/FaceAtlas") ?? Shader.Find("Universal Render Pipeline/Unlit");
            Material faceMat = GetOrCreateMaterial($"{rootFolder}/Materials/CharFace_URP.mat", faceShader);
            if (faceMat.HasProperty("_BaseMap")) faceMat.SetTexture("_BaseMap", importedAtlas);

            // 4. Animator Controller Humanoid compatible Mixamo
            RuntimeAnimatorController animCtrl = CreateOrUpdateAnimatorController($"{rootFolder}/AtlasRunnerHumanoid.controller");

            // 5. CharacterCatalog
            string catalogPath = $"{rootFolder}/CharacterCatalog.asset";
            CharacterCatalog catalog = AssetDatabase.LoadAssetAtPath<CharacterCatalog>(catalogPath);
            if (catalog == null)
            {
                catalog = CreateInstance<CharacterCatalog>();
                AssetDatabase.CreateAsset(catalog, catalogPath);
            }
            catalog.characters.Clear();

            // 6. Génération déterministe des N CharacterData + Prefabs
            for (int i = 0; i < count; i++)
            {
                int seed = baseSeed + i * 137;
                CharacterData data = CharacterFactory.CreateSeededData(i, seed, faceSet, animCtrl);

                string dataPath = $"{rootFolder}/Data/{data.id}.asset";
                AssetDatabase.CreateAsset(data, dataPath);

                GameObject tempGo = CharacterProceduralBuilder.BuildProceduralCharacter(data, bodyMat, faceMat);
                string prefabPath = $"{rootFolder}/Prefabs/{data.id}.prefab";
                GameObject savedPrefab = PrefabUtility.SaveAsPrefabAsset(tempGo, prefabPath);
                Object.DestroyImmediate(tempGo);

                data.bodyPrefab = savedPrefab;
                EditorUtility.SetDirty(data);
                catalog.characters.Add(data);
            }

            EditorUtility.SetDirty(catalog);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log($"[CharacterGeneratorWindow] ✅ {count} personnages originaux générés dans {rootFolder}");
        }

        private static RuntimeAnimatorController CreateOrUpdateAnimatorController(string path)
        {
            AnimatorController existing = AssetDatabase.LoadAssetAtPath<AnimatorController>(path);
            if (existing != null) return existing;

            AnimatorController ctrl = AnimatorController.CreateAnimatorControllerAtPath(path);
            ctrl.AddParameter("Speed", AnimatorControllerParameterType.Float);
            ctrl.AddParameter("Grounded", AnimatorControllerParameterType.Bool);
            ctrl.AddParameter("Jump", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("Roll", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("StrafeLeft", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("StrafeRight", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("Crash", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("IdleMenu", AnimatorControllerParameterType.Trigger);
            ctrl.AddParameter("Victory", AnimatorControllerParameterType.Trigger);

            AnimatorStateMachine sm = ctrl.layers[0].stateMachine;
            AnimatorState idle = sm.AddState("IdleMenu");
            AnimatorState run = sm.AddState("Run");
            AnimatorState jump = sm.AddState("Jump");
            AnimatorState roll = sm.AddState("Roll");
            AnimatorState strafeL = sm.AddState("StrafeLeft");
            AnimatorState strafeR = sm.AddState("StrafeRight");
            AnimatorState crash = sm.AddState("Crash");
            AnimatorState victory = sm.AddState("Victory");
            sm.defaultState = idle;

            // Transitions propres (assignez vos clips Mixamo Humanoid sur chaque état !)
            var idleToRun = idle.AddTransition(run);
            idleToRun.AddCondition(AnimatorConditionMode.Greater, 0.1f, "Speed");
            idleToRun.duration = 0.12f;

            var anyToJump = sm.AddAnyStateTransition(jump);
            anyToJump.AddCondition(AnimatorConditionMode.If, 0f, "Jump");
            anyToJump.duration = 0.08f;
            jump.AddTransition(run).hasExitTime = true;

            var anyToRoll = sm.AddAnyStateTransition(roll);
            anyToRoll.AddCondition(AnimatorConditionMode.If, 0f, "Roll");
            anyToRoll.duration = 0.08f;
            roll.AddTransition(run).hasExitTime = true;

            var anyToL = sm.AddAnyStateTransition(strafeL);
            anyToL.AddCondition(AnimatorConditionMode.If, 0f, "StrafeLeft");
            anyToL.duration = 0.06f;
            strafeL.AddTransition(run).hasExitTime = true;

            var anyToR = sm.AddAnyStateTransition(strafeR);
            anyToR.AddCondition(AnimatorConditionMode.If, 0f, "StrafeRight");
            anyToR.duration = 0.06f;
            strafeR.AddTransition(run).hasExitTime = true;

            var anyToCrash = sm.AddAnyStateTransition(crash);
            anyToCrash.AddCondition(AnimatorConditionMode.If, 0f, "Crash");
            anyToCrash.duration = 0.05f;

            var anyToVictory = sm.AddAnyStateTransition(victory);
            anyToVictory.AddCondition(AnimatorConditionMode.If, 0f, "Victory");
            anyToVictory.duration = 0.15f;

            var anyToIdle = sm.AddAnyStateTransition(idle);
            anyToIdle.AddCondition(AnimatorConditionMode.If, 0f, "IdleMenu");
            anyToIdle.duration = 0.15f;

            return ctrl;
        }

        private static Material GetOrCreateMaterial(string path, Shader shader)
        {
            Material mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(shader);
                mat.enableInstancing = true;
                AssetDatabase.CreateAsset(mat, path);
            }
            return mat;
        }

        private static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = Path.GetDirectoryName(path)?.Replace("\\", "/");
            string name = Path.GetFileName(path);
            if (!string.IsNullOrEmpty(parent) && !AssetDatabase.IsValidFolder(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, name);
        }
    }
}
