using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Fabrique déterministe seedée (même seed = même personnage) couvrant :
    /// 8 morphologies × 12 peaux × 15 coiffures × 10 tenues × 8 accessoires × 20 visages,
    /// avec règles de cohérence visuelle (anti-clipping coiffures/chapeaux/lunettes).
    /// </summary>
    public static class CharacterFactory
    {
        public static readonly string[] OriginalFirstNames =
        {
            "Kimo", "Nora", "Sami", "Rayan", "Maya", "Tarik", "Lina", "Zayd",
            "Amira", "Yanis", "Dina", "Omar", "Ines", "Fares", "Salma", "Badr",
            "Hana", "Adel", "Rima", "Karim", "Nadia", "Ilias", "Sofia", "Malik"
        };

        public static readonly Color[] SkinPalette =
        {
            new Color(0.98f, 0.85f, 0.74f), new Color(0.95f, 0.78f, 0.64f), new Color(0.91f, 0.71f, 0.55f),
            new Color(0.87f, 0.65f, 0.48f), new Color(0.82f, 0.58f, 0.42f), new Color(0.76f, 0.52f, 0.36f),
            new Color(0.68f, 0.45f, 0.31f), new Color(0.60f, 0.39f, 0.27f), new Color(0.52f, 0.33f, 0.23f),
            new Color(0.44f, 0.27f, 0.19f), new Color(0.37f, 0.22f, 0.15f), new Color(0.31f, 0.18f, 0.13f)
        };

        public static readonly Color[] HairPalette =
        {
            new Color(0.10f, 0.08f, 0.08f), new Color(0.20f, 0.13f, 0.09f), new Color(0.35f, 0.22f, 0.12f),
            new Color(0.55f, 0.34f, 0.16f), new Color(0.78f, 0.56f, 0.22f), new Color(0.86f, 0.24f, 0.18f),
            new Color(0.06f, 0.55f, 0.62f), new Color(0.45f, 0.20f, 0.65f)
        };

        public static readonly Color[,] OutfitPalettes =
        {
            { new Color(0.05f, 0.60f, 0.65f), new Color(0.95f, 0.39f, 0.19f) }, // Turquoise / Corail
            { new Color(0.95f, 0.39f, 0.19f), new Color(1.00f, 0.72f, 0.01f) }, // Corail / Safran
            { new Color(0.11f, 0.21f, 0.34f), new Color(0.18f, 0.77f, 0.71f) }, // Marine / Menthe
            { new Color(0.88f, 0.31f, 0.20f), new Color(1.00f, 0.96f, 0.88f) }, // Terracotta / Crème
            { new Color(0.08f, 0.45f, 0.41f), new Color(0.96f, 0.64f, 0.15f) }, // Émeraude / Ambre
            { new Color(0.61f, 0.13f, 0.15f), new Color(1.00f, 0.76f, 0.03f) }, // Grenat / Or
            { new Color(0.24f, 0.34f, 0.72f), new Color(0.99f, 0.82f, 0.25f) }, // Cobalt / Soleil
            { new Color(0.85f, 0.27f, 0.52f), new Color(0.98f, 0.96f, 0.92f) }, // Framboise / Crème
            { new Color(0.22f, 0.25f, 0.32f), new Color(0.98f, 0.45f, 0.09f) }, // Ardoise / Orange
            { new Color(0.15f, 0.52f, 0.30f), new Color(0.96f, 0.84f, 0.42f) }  // Forêt / Sable
        };

        /// <summary>
        /// Crée un CharacterData en mémoire rempli de façon déterministe depuis `seed`.
        /// </summary>
        public static CharacterData CreateSeededData(int index, int seed, FaceSet defaultFaceSet, RuntimeAnimatorController defaultAnimator)
        {
            System.Random rng = new System.Random(seed);
            CharacterData data = ScriptableObject.CreateInstance<CharacterData>();

            string baseName = OriginalFirstNames[index % OriginalFirstNames.Length];
            string suffix = index >= OriginalFirstNames.Length ? $"_{index / OriginalFirstNames.Length + 1}" : "";
            data.displayName = baseName + suffix;
            data.id = $"char_{index:00}_{baseName.ToLowerInvariant()}{suffix}";
            data.seed = seed;

            data.bodyMorph = (BodyMorph)rng.Next(0, 8);
            data.skinColor = SkinPalette[rng.Next(0, SkinPalette.Length)];
            data.hairStyleIndex = rng.Next(0, 15);
            data.hairColor = HairPalette[rng.Next(0, HairPalette.Length)];

            int outfitIdx = rng.Next(0, 10);
            data.outfitIndex = outfitIdx;
            data.outfitPrimary = OutfitPalettes[outfitIdx, 0];
            data.outfitSecondary = OutfitPalettes[outfitIdx, 1];
            data.pantsColor = new Color(0.11f, 0.19f, 0.30f);
            data.shoeColor = OutfitPalettes[outfitIdx, 1];

            data.accessory = (AccessoryType)rng.Next(0, 8);
            data.facePresetIndex = rng.Next(0, 20);
            data.faceSet = defaultFaceSet;
            data.animatorOverride = defaultAnimator;

            ResolveCoherentCombo(data);

            // Rareté & économie cohérentes
            if (index < 2)
            {
                data.rarity = CharacterRarity.Common;
                data.price = 0;
                data.unlockedByDefault = true;
            }
            else
            {
                double r = rng.NextDouble();
                if (r < 0.45) { data.rarity = CharacterRarity.Common; data.price = 250 + rng.Next(0, 3) * 100; }
                else if (r < 0.78) { data.rarity = CharacterRarity.Rare; data.price = 600 + rng.Next(0, 3) * 150; }
                else if (r < 0.94) { data.rarity = CharacterRarity.Epic; data.price = 1100 + rng.Next(0, 3) * 200; }
                else { data.rarity = CharacterRarity.Legendary; data.price = 1800 + rng.Next(0, 2) * 300; }
            }

            int rarityBoost = (int)data.rarity * 10;
            data.speedStat = Mathf.Clamp(50 + rng.Next(0, 25) + rarityBoost, 10, 100);
            data.magnetStat = Mathf.Clamp(45 + rng.Next(0, 28) + rarityBoost, 10, 100);
            data.scoreMultiplierBonus = 1f + (int)data.rarity * 0.15f;
            return data;
        }

        /// <summary>
        /// Évite les combinaisons incohérentes (ex: casquette/bonnet sur afro/crête haute, faible contraste vêtement/peau).
        /// </summary>
        public static void ResolveCoherentCombo(CharacterData data)
        {
            if (data == null) return;
            bool isTallHair = (data.hairStyleIndex % 5 == 1) || (data.hairStyleIndex % 5 == 2); // Afro ou Mohawk
            bool isHeadgear = data.accessory == AccessoryType.Cap || data.accessory == AccessoryType.Beanie || data.accessory == AccessoryType.Crown;

            if (isTallHair && isHeadgear)
            {
                data.accessory = AccessoryType.Headphones; // Remplacement élégant sans clipping
            }

            // Assurer un contraste minimal entre tenue principale et couleur de peau
            float diff = Mathf.Abs(ColorLuminance(data.outfitPrimary) - ColorLuminance(data.skinColor));
            if (diff < 0.12f)
            {
                data.outfitPrimary = new Color(0.05f, 0.45f, 0.52f);
            }
        }

        private static float ColorLuminance(Color c) => 0.2126f * c.r + 0.7152f * c.g + 0.0722f * c.b;

        /// <summary>
        /// Instancie le personnage prêt à jouer (avec son FaceController) dans la scène.
        /// </summary>
        public static GameObject SpawnCharacter(CharacterData data, Transform parent, Material fallbackBodyMat = null, Material fallbackFaceMat = null)
        {
            if (data == null) return null;
            GameObject instance;
            if (data.bodyPrefab != null)
            {
                instance = Object.Instantiate(data.bodyPrefab, parent);
                instance.name = data.displayName;
            }
            else
            {
                instance = CharacterProceduralBuilder.BuildProceduralCharacter(data, fallbackBodyMat, fallbackFaceMat, parent);
            }

            FaceController face = instance.GetComponentInChildren<FaceController>();
            if (face != null && data.faceSet != null)
            {
                face.ApplyFaceSet(data.faceSet, data.skinColor);
            }
            return instance;
        }
    }
}
