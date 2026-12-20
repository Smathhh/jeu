using UnityEngine;
using AtlasRush.Core;
using AtlasRush.Characters;

namespace AtlasRush.UI
{
    /// <summary>
    /// Studio 3D dédié (RenderTexture + éclairage chaud 3 points) pour la preview du menu principal
    /// et le zoom gros plan du visage dans l'écran Personnages.
    /// </summary>
    public class CharacterPreviewStudio : MonoBehaviour
    {
        [Header("Références studio")]
        [SerializeField] private Camera studioCamera;
        [SerializeField] private Transform turntablePivot;
        [SerializeField] private RenderTexture targetRenderTexture;
        [SerializeField] private Material fallbackBodyMat;
        [SerializeField] private Material fallbackFaceMat;

        [Header("Cadrages caméra")]
        [SerializeField] private Vector3 fullBodyCamPos = new Vector3(0f, 1.35f, 3.85f);
        [SerializeField] private Vector3 fullBodyLookAt = new Vector3(0f, 1.08f, 0f);
        [SerializeField] private Vector3 faceCloseupCamPos = new Vector3(0f, 1.92f, 1.45f);
        [SerializeField] private Vector3 faceCloseupLookAt = new Vector3(0f, 1.88f, 0f);

        [Header("Vie du personnage")]
        [SerializeField] private float swayAmplitudeDeg = 16f;
        [SerializeField] private float swaySpeed = 0.65f;
        [SerializeField] private float expressionInterval = 3.8f;

        private GameObject _currentInstance;
        private FaceController _currentFace;
        private CharacterAnimatorBridge _currentAnim;
        private bool _isFaceCloseup;
        private float _exprTimer;
        private Vector3 _targetPos;
        private Vector3 _targetLook;

        private void Awake()
        {
            if (studioCamera != null && targetRenderTexture != null)
            {
                studioCamera.targetTexture = targetRenderTexture;
            }
            _targetPos = fullBodyCamPos;
            _targetLook = fullBodyLookAt;
            _exprTimer = expressionInterval;
        }

        public void ShowCharacter(CharacterData data)
        {
            if (_currentInstance != null) Destroy(_currentInstance);
            if (data == null || turntablePivot == null) return;

            _currentInstance = CharacterFactory.SpawnCharacter(data, turntablePivot, fallbackBodyMat, fallbackFaceMat);
            _currentInstance.transform.localPosition = Vector3.zero;
            _currentInstance.transform.localRotation = Quaternion.identity;

            _currentFace = _currentInstance.GetComponentInChildren<FaceController>();
            _currentAnim = _currentInstance.GetComponentInChildren<CharacterAnimatorBridge>();
            if (_currentAnim != null) _currentAnim.PlayIdleMenu();
            if (_currentFace != null) _currentFace.SetExpression(FaceExpression.Happy);
            _exprTimer = expressionInterval;
        }

        public void SetFaceCloseup(bool enabled)
        {
            _isFaceCloseup = enabled;
            _targetPos = enabled ? faceCloseupCamPos : fullBodyCamPos;
            _targetLook = enabled ? faceCloseupLookAt : fullBodyLookAt;
        }

        private void Update()
        {
            float dt = Time.deltaTime;

            // Légère rotation studio (réduite en gros plan visage)
            if (turntablePivot != null)
            {
                float amp = _isFaceCloseup ? 5f : swayAmplitudeDeg;
                float angle = Mathf.Sin(Time.time * swaySpeed) * amp;
                turntablePivot.localRotation = Quaternion.Euler(0f, angle, 0f);
            }

            // Interpolation douce caméra plein pied <-> gros plan visage
            if (studioCamera != null)
            {
                studioCamera.transform.localPosition = Vector3.Lerp(studioCamera.transform.localPosition, _targetPos, dt * 7f);
                studioCamera.transform.LookAt(turntablePivot.position + _targetLook);
            }

            // Alternance sourire / clin d'œil spontanée
            if (_currentFace != null)
            {
                _exprTimer -= dt;
                if (_exprTimer <= 0f)
                {
                    _exprTimer = Random.Range(3.2f, 5.5f);
                    if (Random.value < 0.45f) _currentFace.TriggerWink(0.32f);
                    else _currentFace.SetExpression(Random.value < 0.7f ? FaceExpression.Happy : FaceExpression.Neutral);
                }
            }
        }
    }
}
