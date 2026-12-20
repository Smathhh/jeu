using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Données complètes d'un personnage original (généré ou conçu à la main).
    /// Le statut verrouillé/débloqué est persisté dans SaveSystem (et initialisé depuis unlockedByDefault).
    /// </summary>
    [CreateAssetMenu(fileName = "Char_New", menuName = "Atlas Rush/Character Data")]
    public class CharacterData : ScriptableObject
    {
        [Header("Identité & Économie")]
        public string id = "char_00_kimo";
        public string displayName = "Kimo";
        public int seed = 1001;
        [Min(0)] public int price = 0;
        public CharacterRarity rarity = CharacterRarity.Common;
        public bool unlockedByDefault = false;

        [Header("Apparence & Prefab")]
        public GameObject bodyPrefab;
        public BodyMorph bodyMorph = BodyMorph.Athletic;
        public Color skinColor = new Color(0.91f, 0.71f, 0.55f);
        [Range(0, 14)] public int hairStyleIndex = 0;
        public Color hairColor = new Color(0.16f, 0.12f, 0.1f);
        [Range(0, 9)] public int outfitIndex = 0;
        public Color outfitPrimary = new Color(0.05f, 0.6f, 0.65f);
        public Color outfitSecondary = new Color(0.95f, 0.39f, 0.19f);
        public Color pantsColor = new Color(0.11f, 0.21f, 0.34f);
        public Color shoeColor = new Color(1f, 0.72f, 0.01f);
        public AccessoryType accessory = AccessoryType.Cap;

        [Header("Visage & Animations")]
        public FaceSet faceSet;
        [Range(0, 19)] public int facePresetIndex = 0;
        public RuntimeAnimatorController animatorOverride;

        [Header("Stats de gameplay (0–100)")]
        [Range(10, 100)] public int speedStat = 65;
        [Range(10, 100)] public int magnetStat = 55;
        [Range(1f, 2f)] public float scoreMultiplierBonus = 1f;

        /// <summary>Statut dynamique consultable par l'UI (synchronisé avec SaveSystem).</summary>
        public bool IsUnlocked()
        {
            if (unlockedByDefault) return true;
            return SaveSystem.Instance != null && SaveSystem.Instance.IsCharacterUnlocked(id);
        }
    }
}
