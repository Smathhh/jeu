using UnityEngine;
using AtlasRush.Core;
using AtlasRush.Characters;

namespace AtlasRush.Gameplay
{
    /// <summary>
    /// Instancie dans la scène Gameplay le personnage sélectionné dans le MainMenu,
    /// avec son FaceController et son CharacterAnimatorBridge reliés au contrôleur 3 voies.
    /// </summary>
    public class GameplayCharacterSpawner : MonoBehaviour
    {
        [SerializeField] private CharacterCatalog catalog;
        [SerializeField] private Transform spawnPoint;
        [SerializeField] private RunnerController3Lane runnerController;
        [SerializeField] private Material fallbackBodyMaterial;
        [SerializeField] private Material fallbackFaceMaterial;

        public GameObject SpawnedCharacter { get; private set; }
        public CharacterData ActiveData { get; private set; }

        private void Start()
        {
            if (catalog == null)
            {
                Debug.LogError("[GameplayCharacterSpawner] CharacterCatalog non assigné !");
                return;
            }

            string selectedId = SaveSystem.Instance != null ? SaveSystem.Instance.Data.selectedCharacterId : "";
            ActiveData = catalog.GetById(selectedId);
            if (ActiveData == null) return;

            Transform parent = spawnPoint != null ? spawnPoint : transform;
            SpawnedCharacter = CharacterFactory.SpawnCharacter(ActiveData, parent, fallbackBodyMaterial, fallbackFaceMaterial);
            SpawnedCharacter.transform.localPosition = Vector3.zero;
            SpawnedCharacter.transform.localRotation = Quaternion.identity;

            FaceController face = SpawnedCharacter.GetComponentInChildren<FaceController>();
            CharacterAnimatorBridge animBridge = SpawnedCharacter.GetComponentInChildren<CharacterAnimatorBridge>();

            if (runnerController != null)
            {
                runnerController.BindCharacter(animBridge, face, ActiveData);
            }
        }
    }
}
