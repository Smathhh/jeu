using System;
using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Réglages de rendu appliqués par palier de qualité sur mobile (Android / iOS).
    /// </summary>
    [Serializable]
    public struct QualityPreset
    {
        [Range(30, 60)] public int targetFrameRate;
        [Range(0.55f, 1f)] public float renderScale;
        public ShadowQuality shadows;
        [Min(0f)] public float shadowDistance;
        [Tooltip("0, 2 ou 4x MSAA.")]
        public int antiAliasing;
        [Range(0.4f, 1.5f)] public float lodBias;
        [Tooltip("0 = pleine résolution, 1 = demi-résolution des textures.")]
        [Range(0, 2)] public int textureMipmapLimit;
        public bool allowHdr;
    }

    /// <summary>
    /// Configuration data-driven de la qualité adaptative mobile (Low / Medium / High).
    /// </summary>
    [CreateAssetMenu(fileName = "MobileQualityConfig", menuName = "Kinetix Dash/Configs/Mobile Quality Config")]
    public sealed class MobileQualityConfigSO : ScriptableObject
    {
        [Header("Budget cible")]
        [Tooltip("Nombre maximal de draw calls visé sur Android milieu de gamme.")]
        [Min(20)]
        public int maxDrawCallBudget = 100;

        [Header("Rétrogradation thermique dynamique")]
        [Tooltip("Active la baisse automatique du palier si le FPS réel reste sous le seuil.")]
        public bool enableDynamicDowngrade = true;

        [Tooltip("FPS moyen en dessous duquel le chrono de rétrogradation progresse.")]
        [Range(25f, 58f)]
        public float downgradeFpsThreshold = 50f;

        [Tooltip("Durée cumulée sous le seuil avant de descendre d'un palier (secondes).")]
        [Min(2f)]
        public float downgradeWindowSeconds = 5f;

        [Header("Paliers graphiques")]
        public QualityPreset lowPreset = new QualityPreset
        {
            targetFrameRate = 60,
            renderScale = 0.72f,
            shadows = ShadowQuality.Disable,
            shadowDistance = 0f,
            antiAliasing = 0,
            lodBias = 0.65f,
            textureMipmapLimit = 1,
            allowHdr = false
        };

        public QualityPreset mediumPreset = new QualityPreset
        {
            targetFrameRate = 60,
            renderScale = 0.85f,
            shadows = ShadowQuality.HardOnly,
            shadowDistance = 24f,
            antiAliasing = 0,
            lodBias = 0.85f,
            textureMipmapLimit = 0,
            allowHdr = false
        };

        public QualityPreset highPreset = new QualityPreset
        {
            targetFrameRate = 60,
            renderScale = 1.0f,
            shadows = ShadowQuality.All,
            shadowDistance = 42f,
            antiAliasing = 2,
            lodBias = 1.0f,
            textureMipmapLimit = 0,
            allowHdr = false
        };

        public QualityPreset GetPreset(QualityTier tier)
        {
            switch (tier)
            {
                case QualityTier.Low:
                    return lowPreset;
                case QualityTier.High:
                    return highPreset;
                default:
                    return mediumPreset;
            }
        }
    }
}
