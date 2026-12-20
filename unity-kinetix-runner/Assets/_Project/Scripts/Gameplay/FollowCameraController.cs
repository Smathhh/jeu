using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Caméra suiveuse 3e personne optimisée pour le mode portrait mobile (1080x1920).
    /// Suit partiellement la voie active, ajuste le FOV selon la vitesse et applique
    /// une secousse amortie sur les événements de trébuchement / crash via l'EventBus.
    /// Zéro allocation dans LateUpdate().
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public sealed class FollowCameraController : MonoBehaviour
    {
        [SerializeField] private CameraConfigSO _config;
        [SerializeField] private PlayerController _target;

        private Camera _camera;
        private float _currentX;
        private float _currentY;
        private float _shakeTimer;
        private float _shakeDuration;
        private float _shakeIntensity;
        private float _shakeSeed;

        private void Awake()
        {
            _camera = GetComponent<Camera>();
            _shakeSeed = 13.7f;
        }

        private void OnEnable()
        {
            EventBus.Subscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Subscribe<PlayerCrashedEvent>(OnPlayerCrashed);
        }

        private void OnDisable()
        {
            EventBus.Unsubscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Unsubscribe<PlayerCrashedEvent>(OnPlayerCrashed);
        }

        public void Initialize(CameraConfigSO config, PlayerController target)
        {
            _config = config;
            _target = target;
            SnapToTarget();
        }

        public void SnapToTarget()
        {
            if (_target == null || _config == null)
            {
                return;
            }

            if (_camera == null)
            {
                _camera = GetComponent<Camera>();
            }

            Vector3 targetPos = _target.transform.position;
            _currentX = targetPos.x * _config.laneFollowRatio;
            _currentY = targetPos.y;
            _shakeTimer = 0f;

            Vector3 desiredPos = new Vector3(_currentX + _config.offset.x, _currentY + _config.offset.y, targetPos.z + _config.offset.z);
            transform.position = desiredPos;

            Vector3 lookTarget = new Vector3(
                targetPos.x * 0.45f + _config.lookAtOffset.x,
                _currentY + _config.lookAtOffset.y,
                targetPos.z + _config.lookAtOffset.z
            );
            transform.rotation = Quaternion.LookRotation(lookTarget - desiredPos, Vector3.up);
            _camera.fieldOfView = _config.baseFov;
        }

        private void LateUpdate()
        {
            if (_target == null || _config == null)
            {
                return;
            }

            float dt = Time.deltaTime;
            float unscaledDt = Time.unscaledDeltaTime;
            Vector3 targetPos = _target.transform.position;

            float desiredX = targetPos.x * _config.laneFollowRatio;
            float desiredY = targetPos.y;

            float lerpX = 1f - Mathf.Exp(-_config.followLerpX * dt);
            float lerpY = 1f - Mathf.Exp(-_config.followLerpY * dt);

            _currentX = Mathf.Lerp(_currentX, desiredX, lerpX);
            _currentY = Mathf.Lerp(_currentY, desiredY, lerpY);

            Vector3 basePos = new Vector3(
                _currentX + _config.offset.x,
                _currentY + _config.offset.y,
                targetPos.z + _config.offset.z
            );

            Vector3 shakeOffset = EvaluateShake(unscaledDt);
            transform.position = basePos + shakeOffset;

            Vector3 lookTarget = new Vector3(
                _currentX * 0.8f + _config.lookAtOffset.x,
                _currentY + _config.lookAtOffset.y,
                targetPos.z + _config.lookAtOffset.z
            );

            Quaternion targetRot = Quaternion.LookRotation(lookTarget - basePos, Vector3.up);
            float rotLerp = 1f - Mathf.Exp(-_config.rotationLerp * dt);
            transform.rotation = Quaternion.Slerp(transform.rotation, targetRot, rotLerp);

            float targetFov = Mathf.Lerp(_config.baseFov, _config.maxFov, _target.NormalizedSpeed);
            float fovLerp = 1f - Mathf.Exp(-_config.fovLerp * dt);
            _camera.fieldOfView = Mathf.Lerp(_camera.fieldOfView, targetFov, fovLerp);
        }

        private Vector3 EvaluateShake(float dt)
        {
            if (_shakeTimer <= 0f || _shakeDuration <= 0f)
            {
                return Vector3.zero;
            }

            _shakeTimer -= dt;
            if (_shakeTimer <= 0f)
            {
                _shakeTimer = 0f;
                return Vector3.zero;
            }

            float normalized = _shakeTimer / _shakeDuration;
            float strength = _shakeIntensity * normalized * normalized;
            float time = Time.unscaledTime * 38f;
            float sx = (Mathf.PerlinNoise(_shakeSeed, time) * 2f - 1f) * strength;
            float sy = (Mathf.PerlinNoise(_shakeSeed + 4.3f, time) * 2f - 1f) * strength;
            return new Vector3(sx, sy, 0f);
        }

        private void OnPlayerStumbled(PlayerStumbledEvent evt)
        {
            if (_config == null) return;
            TriggerShake(_config.stumbleShakeIntensity, _config.stumbleShakeDuration);
        }

        private void OnPlayerCrashed(PlayerCrashedEvent evt)
        {
            if (_config == null) return;
            TriggerShake(_config.crashShakeIntensity, _config.crashShakeDuration);
        }

        private void TriggerShake(float intensity, float duration)
        {
            if (duration <= 0f || intensity <= 0f)
            {
                return;
            }

            _shakeIntensity = Mathf.Max(_shakeIntensity, intensity);
            _shakeDuration = duration;
            _shakeTimer = duration;
            _shakeSeed += 3.17f;
        }
    }
}
