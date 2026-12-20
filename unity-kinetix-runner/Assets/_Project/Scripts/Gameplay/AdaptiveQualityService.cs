using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Service C# pur gérant la qualité graphique adaptative (Low / Medium / High)
    /// selon la puissance détectée de l'appareil mobile et le FPS réel mesuré.
    /// Zéro allocation dans Tick().
    /// </summary>
    public sealed class AdaptiveQualityService
    {
        private readonly MobileQualityConfigSO _config;
        private readonly Camera _targetCamera;
        private readonly ISaveService _saveService;

        private QualityTier _currentTier = QualityTier.Medium;
        private float _sampleElapsed;
        private int _sampleFrames;
        private float _lowFpsAccumulated;
        private bool _allowDynamicDowngrade = true;

        public QualityTier CurrentTier => _currentTier;

        public AdaptiveQualityService(
            MobileQualityConfigSO config,
            Camera targetCamera,
            ISaveService saveService)
        {
            _config = config;
            _targetCamera = targetCamera;
            _saveService = saveService;
        }

        /// <summary>
        /// Applique le palier sauvegardé (si forcé par le joueur) ou détecte automatiquement
        /// le meilleur palier de départ selon RAM, CPU et VRAM.
        /// </summary>
        public void Initialize()
        {
            int savedOverride = _saveService != null ? _saveService.Data.qualityTierOverride : -1;
            if (savedOverride >= (int)QualityTier.Low && savedOverride <= (int)QualityTier.High)
            {
                _allowDynamicDowngrade = false;
                ApplyTier((QualityTier)savedOverride, isAutomatic: false, publishEvent: true);
            }
            else
            {
                _allowDynamicDowngrade = _config == null || _config.enableDynamicDowngrade;
                QualityTier detected = DetectHardwareTier();
                ApplyTier(detected, isAutomatic: true, publishEvent: true);
            }
        }

        /// <summary>
        /// Change manuellement le palier (ou repasse en automatique avec -1).
        /// </summary>
        public void SetManualTier(QualityTier tier)
        {
            _allowDynamicDowngrade = false;
            if (_saveService != null)
            {
                _saveService.SetQualityOverride((int)tier);
                _saveService.Save();
            }

            ApplyTier(tier, isAutomatic: false, publishEvent: true);
        }

        public void ResetToAutomatic()
        {
            _allowDynamicDowngrade = _config == null || _config.enableDynamicDowngrade;
            if (_saveService != null)
            {
                _saveService.SetQualityOverride(-1);
                _saveService.Save();
            }

            ApplyTier(DetectHardwareTier(), isAutomatic: true, publishEvent: true);
        }

        /// <summary>
        /// Échantillonnage FPS zéro-allocation par fenêtre d'une seconde.
        /// Rétrograde d'un cran en cas de throttling thermique prolongé.
        /// </summary>
        public void Tick(float unscaledDeltaTime)
        {
            if (!_allowDynamicDowngrade || _config == null || !_config.enableDynamicDowngrade)
            {
                return;
            }

            if (_currentTier == QualityTier.Low || unscaledDeltaTime <= 0f || unscaledDeltaTime > 0.5f)
            {
                return;
            }

            _sampleElapsed += unscaledDeltaTime;
            _sampleFrames++;

            if (_sampleElapsed < 1f)
            {
                return;
            }

            float avgFps = _sampleFrames / _sampleElapsed;
            _sampleElapsed = 0f;
            _sampleFrames = 0;

            if (avgFps < _config.downgradeFpsThreshold)
            {
                _lowFpsAccumulated += 1f;
                if (_lowFpsAccumulated >= _config.downgradeWindowSeconds)
                {
                    _lowFpsAccumulated = 0f;
                    QualityTier next = _currentTier == QualityTier.High ? QualityTier.Medium : QualityTier.Low;
                    Debug.Log($"[KinetixDash] FPS moyen bas ({avgFps:F1}) -> qualité adaptative {_currentTier} => {next}.");
                    ApplyTier(next, isAutomatic: true, publishEvent: true);
                }
            }
            else
            {
                _lowFpsAccumulated = Mathf.Max(0f, _lowFpsAccumulated - 0.5f);
            }
        }

        public static QualityTier DetectHardwareTier()
        {
            int ramMb = SystemInfo.systemMemorySize;
            int cpuCores = SystemInfo.processorCount;
            int vramMb = SystemInfo.graphicsMemorySize;

            if (ramMb <= 3500 || cpuCores <= 4 || (vramMb > 0 && vramMb <= 512))
            {
                return QualityTier.Low;
            }

            if (ramMb >= 6500 && cpuCores >= 8 && (vramMb == 0 || vramMb >= 1500))
            {
                return QualityTier.High;
            }

            return QualityTier.Medium;
        }

        private void ApplyTier(QualityTier tier, bool isAutomatic, bool publishEvent)
        {
            QualityTier previous = _currentTier;
            _currentTier = tier;
            _sampleElapsed = 0f;
            _sampleFrames = 0;
            _lowFpsAccumulated = 0f;

            QualityPreset preset = _config != null ? _config.GetPreset(tier) : BuildDefaultPreset(tier);

            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = preset.targetFrameRate;
            QualitySettings.shadows = preset.shadows;
            QualitySettings.shadowDistance = preset.shadowDistance;
            QualitySettings.antiAliasing = preset.antiAliasing;
            QualitySettings.lodBias = preset.lodBias;

#if UNITY_2022_2_OR_NEWER
            QualitySettings.globalTextureMipmapLimit = preset.textureMipmapLimit;
#else
            QualitySettings.masterTextureLimit = preset.textureMipmapLimit;
#endif

            ScalableBufferManager.ResizeBuffers(preset.renderScale, preset.renderScale);

            if (_targetCamera != null)
            {
                _targetCamera.allowHDR = preset.allowHdr;
            }

            if (publishEvent)
            {
                EventBus.Publish(new QualityTierChangedEvent(previous, tier, isAutomatic));
            }
        }

        private static QualityPreset BuildDefaultPreset(QualityTier tier)
        {
            switch (tier)
            {
                case QualityTier.Low:
                    return new QualityPreset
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
                case QualityTier.High:
                    return new QualityPreset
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
                default:
                    return new QualityPreset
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
            }
        }
    }
}
