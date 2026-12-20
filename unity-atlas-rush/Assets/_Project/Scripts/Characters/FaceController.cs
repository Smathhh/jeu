using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Pilote les expressions faciales, le clignement automatique et le regard vers la voie cible
    /// via MaterialPropertyBlock (0 instanciation de matériau, 0 allocation dans Update).
    /// </summary>
    public class FaceController : MonoBehaviour
    {
        [SerializeField] private Renderer faceRenderer;
        [SerializeField] private FaceSet faceSet;
        [SerializeField] private Color skinColor = new Color(0.91f, 0.71f, 0.55f);

        [Header("Auto-blink")]
        [SerializeField] private float minBlinkInterval = 2.2f;
        [SerializeField] private float maxBlinkInterval = 5.2f;
        [SerializeField] private float blinkDuration = 0.12f;

        [Header("Gaze smoothing")]
        [SerializeField] private float gazeLerpSpeed = 10f;

        private static readonly int BaseMapId = Shader.PropertyToID("_BaseMap");
        private static readonly int SkinColorId = Shader.PropertyToID("_SkinColor");
        private static readonly int EyeRectId = Shader.PropertyToID("_EyeRect");
        private static readonly int BrowRectId = Shader.PropertyToID("_BrowRect");
        private static readonly int MouthRectId = Shader.PropertyToID("_MouthRect");
        private static readonly int GazeOffsetId = Shader.PropertyToID("_GazeOffset");

        private MaterialPropertyBlock _mpb;
        private FaceExpression _currentExpression = FaceExpression.Neutral;
        private float _blinkTimer;
        private float _blinkRemaining;
        private float _winkRemaining;
        private float _targetGaze;
        private float _currentGaze;
        private bool _dirty = true;

        private void Awake()
        {
            _mpb = new MaterialPropertyBlock();
            ScheduleNextBlink();
            ApplyFaceProperties(false);
        }

        public void Initialize(Renderer targetRenderer, FaceSet set, Color skin)
        {
            faceRenderer = targetRenderer;
            faceSet = set;
            skinColor = skin;
            if (_mpb == null) _mpb = new MaterialPropertyBlock();
            _dirty = true;
            ApplyFaceProperties(false);
        }

        public void ApplyFaceSet(FaceSet set, Color skin)
        {
            faceSet = set;
            skinColor = skin;
            _dirty = true;
            ApplyFaceProperties(false);
        }

        public void SetExpression(FaceExpression expression)
        {
            if (_currentExpression == expression && _winkRemaining <= 0f) return;
            _currentExpression = expression;
            _dirty = true;
        }

        public void TriggerWink(float duration = 0.25f)
        {
            _winkRemaining = Mathf.Max(0.08f, duration);
            _dirty = true;
        }

        public void LookAt(Lane lane)
        {
            float maxShift = faceSet != null ? faceSet.maxGazeShift : 0.045f;
            _targetGaze = (int)lane * maxShift;
        }

        private void Update()
        {
            float dt = Time.deltaTime;

            // 1. Clignement automatique aléatoire (suspendu en CrashKO)
            if (_currentExpression != FaceExpression.CrashKO && _winkRemaining <= 0f)
            {
                if (_blinkRemaining > 0f)
                {
                    _blinkRemaining -= dt;
                    if (_blinkRemaining <= 0f)
                    {
                        _dirty = true;
                        ScheduleNextBlink();
                    }
                }
                else
                {
                    _blinkTimer -= dt;
                    if (_blinkTimer <= 0f)
                    {
                        _blinkRemaining = blinkDuration;
                        _dirty = true;
                    }
                }
            }

            if (_winkRemaining > 0f)
            {
                _winkRemaining -= dt;
                if (_winkRemaining <= 0f) _dirty = true;
            }

            // 2. Regard fluide vers la voie cible
            if (Mathf.Abs(_targetGaze - _currentGaze) > 0.0005f)
            {
                _currentGaze = Mathf.Lerp(_currentGaze, _targetGaze, dt * gazeLerpSpeed);
                _dirty = true;
            }

            if (_dirty)
            {
                ApplyFaceProperties(_blinkRemaining > 0f);
                _dirty = false;
            }
        }

        private void ScheduleNextBlink()
        {
            _blinkTimer = Random.Range(minBlinkInterval, maxBlinkInterval);
        }

        private void ApplyFaceProperties(bool blinking)
        {
            if (faceRenderer == null || faceSet == null) return;

            FaceExpression expr = _winkRemaining > 0f ? FaceExpression.Wink : _currentExpression;
            FaceExpressionPreset preset = faceSet.GetPreset(expr);
            Vector2Int eyeCell = blinking ? faceSet.blinkEyeCell : preset.eyeCell;

            faceRenderer.GetPropertyBlock(_mpb);
            if (faceSet.atlasTexture != null)
            {
                _mpb.SetTexture(BaseMapId, faceSet.atlasTexture);
            }
            _mpb.SetColor(SkinColorId, skinColor);
            _mpb.SetVector(EyeRectId, faceSet.GetCellRect(eyeCell));
            _mpb.SetVector(BrowRectId, faceSet.GetCellRect(preset.browCell));
            _mpb.SetVector(MouthRectId, faceSet.GetCellRect(preset.mouthCell));
            _mpb.SetFloat(GazeOffsetId, _currentGaze);
            faceRenderer.SetPropertyBlock(_mpb);
        }
    }
}
