using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Contrôleur principal du joueur (Phase 1).
    /// Gère les 3 voies, les entrées bufferisées (saut, roulade, plongeon aérien),
    /// la cinématique de saut/gravité, le redimensionnement de capsule et la
    /// classification des collisions (surface praticable, trébuchement, crash fatal).
    /// Zéro allocation mémoire dans Tick() / OnControllerColliderHit().
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public sealed class PlayerController : MonoBehaviour
    {
        [Header("Références")]
        [SerializeField] private PlayerConfigSO _config;
        [SerializeField] private PlayerInputReader _inputReader;
        [SerializeField] private Transform _visualRoot;

        private CharacterController _controller;

        private Lane _currentLane = Lane.Center;
        private Lane _previousLane = Lane.Center;

        private float _currentSpeed;
        private float _verticalVelocity;
        private float _currentBankAngle;
        private float _distanceTraveled;

        private float _rollTimer;
        private float _coyoteTimer;
        private float _stumbleWindowTimer;
        private float _stumbleCooldownTimer;
        private float _visualScaleY = 1f;
        private float _crashTiltAngle;

        private bool _isRunning;
        private bool _isGrounded;
        private bool _isRolling;
        private bool _isDiving;
        private bool _divePendingRoll;
        private bool _isCrashed;
        private bool _isSwitchingLane;

        private int _stumbleCount;
        private Vector3 _moveDelta;
        private Vector3 _defaultVisualLocalPos;
        private Vector3 _defaultVisualLocalScale = Vector3.one;

        public Lane CurrentLane => _currentLane;
        public bool IsGrounded => _isGrounded;
        public bool IsRolling => _isRolling;
        public bool IsDiving => _isDiving;
        public bool IsCrashed => _isCrashed;
        public float CurrentSpeed => _currentSpeed;
        public float DistanceTraveled => _distanceTraveled;
        public int StumbleCount => _stumbleCount;
        public float LaneTargetX => (int)_currentLane * (_config != null ? _config.laneWidth : 2.6f);

        public float NormalizedSpeed
        {
            get
            {
                if (_config == null || _config.maxForwardSpeed <= _config.forwardSpeed)
                {
                    return 0f;
                }

                return Mathf.Clamp01((_currentSpeed - _config.forwardSpeed) / (_config.maxForwardSpeed - _config.forwardSpeed));
            }
        }

        private void Awake()
        {
            _controller = GetComponent<CharacterController>();
            if (_inputReader == null)
            {
                _inputReader = GetComponent<PlayerInputReader>();
            }

            if (_visualRoot != null)
            {
                _defaultVisualLocalPos = _visualRoot.localPosition;
                _defaultVisualLocalScale = _visualRoot.localScale;
            }
        }

        public void Initialize(PlayerConfigSO config, PlayerInputReader inputReader, Transform visualRoot = null)
        {
            _config = config;
            _inputReader = inputReader;
            if (visualRoot != null)
            {
                _visualRoot = visualRoot;
                _defaultVisualLocalPos = _visualRoot.localPosition;
                _defaultVisualLocalScale = _visualRoot.localScale;
            }
        }

        public void SetRunning(bool running)
        {
            _isRunning = running;
        }

        /// <summary>
        /// Réinitialise intégralement le joueur pour une nouvelle course.
        /// Désactive temporairement le CharacterController pour téléporter proprement.
        /// </summary>
        public void ResetPlayer(Vector3 startPosition)
        {
            if (_controller == null)
            {
                _controller = GetComponent<CharacterController>();
            }

            bool wasEnabled = _controller.enabled;
            _controller.enabled = false;
            transform.position = startPosition;
            transform.rotation = Quaternion.identity;

            _currentLane = Lane.Center;
            _previousLane = Lane.Center;
            _currentSpeed = _config != null ? _config.forwardSpeed : 14f;
            _verticalVelocity = 0f;
            _currentBankAngle = 0f;
            _distanceTraveled = 0f;

            _rollTimer = 0f;
            _coyoteTimer = 0f;
            _stumbleWindowTimer = 0f;
            _stumbleCooldownTimer = 0f;
            _stumbleCount = 0;
            _visualScaleY = 1f;
            _crashTiltAngle = 0f;

            _isGrounded = true;
            _isRolling = false;
            _isDiving = false;
            _divePendingRoll = false;
            _isCrashed = false;
            _isSwitchingLane = false;

            ApplyStandingCapsule();
            if (_visualRoot != null)
            {
                _visualRoot.localPosition = _defaultVisualLocalPos;
                _visualRoot.localRotation = Quaternion.identity;
                _visualRoot.localScale = _defaultVisualLocalScale;
            }

            _controller.enabled = wasEnabled || true;
            _inputReader?.ClearBuffers();
        }

        /// <summary>
        /// Mise à jour déterministe appelée uniquement depuis PlayingState.
        /// </summary>
        public void Tick(float deltaTime)
        {
            if (!_isRunning || _isCrashed || _config == null || deltaTime <= 0f)
            {
                return;
            }

            UpdateTimers(deltaTime);
            HandleBufferedInputs();
            UpdateRollState(deltaTime);
            ComputeMovement(deltaTime);

            float prevZ = transform.position.z;
            CollisionFlags flags = _controller.Move(_moveDelta);
            _distanceTraveled += Mathf.Max(0f, transform.position.z - prevZ);

            UpdateGroundedState(flags, deltaTime);
            UpdateVisualPose(deltaTime);
        }

        private void UpdateTimers(float deltaTime)
        {
            if (_stumbleCooldownTimer > 0f)
            {
                _stumbleCooldownTimer -= deltaTime;
            }

            if (_stumbleWindowTimer > 0f)
            {
                _stumbleWindowTimer -= deltaTime;
                if (_stumbleWindowTimer <= 0f)
                {
                    _stumbleCount = 0;
                }
            }
        }

        private void HandleBufferedInputs()
        {
            if (_inputReader == null)
            {
                return;
            }

            if (_inputReader.ConsumeLeft())
            {
                TryShiftLane(-1);
            }

            if (_inputReader.ConsumeRight())
            {
                TryShiftLane(1);
            }

            if (_inputReader.ConsumeUp())
            {
                TryJump();
            }

            if (_inputReader.ConsumeDown())
            {
                if (_isGrounded || _coyoteTimer > 0f)
                {
                    StartRoll(fromDive: false);
                }
                else
                {
                    StartDive();
                }
            }
        }

        private void TryShiftLane(int delta)
        {
            int nextIndex = Mathf.Clamp((int)_currentLane + delta, (int)Lane.Left, (int)Lane.Right);
            Lane nextLane = (Lane)nextIndex;
            if (nextLane == _currentLane)
            {
                return;
            }

            _previousLane = _currentLane;
            _currentLane = nextLane;
            _isSwitchingLane = true;

            EventBus.Publish(new LaneChangedEvent(_previousLane, _currentLane));
        }

        private void TryJump()
        {
            if (!_isGrounded && _coyoteTimer <= 0f)
            {
                return;
            }

            if (_isRolling)
            {
                if (HasCeilingOverhead())
                {
                    return;
                }

                EndRoll();
            }

            _isGrounded = false;
            _isDiving = false;
            _divePendingRoll = false;
            _coyoteTimer = 0f;
            _verticalVelocity = _config.JumpVelocity;

            EventBus.Publish(new PlayerJumpedEvent(transform.position));
        }

        private void StartDive()
        {
            if (_isDiving)
            {
                return;
            }

            _isDiving = true;
            _divePendingRoll = true;
            _verticalVelocity = -_config.diveSpeed;

            EventBus.Publish(new PlayerDivedEvent(transform.position));
        }

        private void StartRoll(bool fromDive)
        {
            _isRolling = true;
            _isDiving = false;
            _divePendingRoll = false;
            _rollTimer = _config.rollDuration;

            ApplyRollingCapsule();
            EventBus.Publish(new PlayerRolledEvent(transform.position, fromDive));
        }

        private void EndRoll()
        {
            _isRolling = false;
            _rollTimer = 0f;
            ApplyStandingCapsule();
        }

        private void UpdateRollState(float deltaTime)
        {
            if (!_isRolling)
            {
                return;
            }

            _rollTimer -= deltaTime;
            if (_rollTimer <= 0f && !HasCeilingOverhead())
            {
                EndRoll();
            }
        }

        private void ComputeMovement(float deltaTime)
        {
            float targetX = (int)_currentLane * _config.laneWidth;
            float diffX = targetX - transform.position.x;
            float maxStepX = _config.laneSwitchSpeed * deltaTime;
            float moveX;

            if (Mathf.Abs(diffX) <= maxStepX)
            {
                moveX = diffX;
                _isSwitchingLane = false;
            }
            else
            {
                moveX = Mathf.Sign(diffX) * maxStepX;
            }

            if (_isGrounded && _verticalVelocity < 0f)
            {
                _verticalVelocity = -2f;
            }
            else
            {
                _verticalVelocity += _config.Gravity * deltaTime;
            }

            _moveDelta.x = moveX;
            _moveDelta.y = _verticalVelocity * deltaTime;
            _moveDelta.z = _currentSpeed * deltaTime;
        }

        private void UpdateGroundedState(CollisionFlags flags, float deltaTime)
        {
            bool nowGrounded = (flags & CollisionFlags.Below) != 0 || _controller.isGrounded;

            if (nowGrounded)
            {
                _isGrounded = true;
                _coyoteTimer = _config.coyoteTime;

                if (_divePendingRoll)
                {
                    StartRoll(fromDive: true);
                }
                else
                {
                    _isDiving = false;
                }
            }
            else
            {
                _isGrounded = false;
                if (_coyoteTimer > 0f)
                {
                    _coyoteTimer -= deltaTime;
                }
            }
        }

        private void UpdateVisualPose(float deltaTime)
        {
            if (_visualRoot == null)
            {
                return;
            }

            float targetX = (int)_currentLane * _config.laneWidth;
            float remainingX = targetX - transform.position.x;
            float bankRatio = Mathf.Clamp(remainingX / Mathf.Max(0.1f, _config.laneWidth), -1f, 1f);
            float targetBank = -bankRatio * _config.bankAngle;
            _currentBankAngle = Mathf.Lerp(_currentBankAngle, targetBank, 1f - Mathf.Exp(-14f * deltaTime));

            float targetScaleY = _isRolling ? 0.52f : (_isDiving ? 0.85f : 1f);
            _visualScaleY = Mathf.Lerp(_visualScaleY, targetScaleY, 1f - Mathf.Exp(-18f * deltaTime));

            _visualRoot.localScale = new Vector3(
                _defaultVisualLocalScale.x * (1f + (1f - _visualScaleY) * 0.25f),
                _defaultVisualLocalScale.y * _visualScaleY,
                _defaultVisualLocalScale.z
            );

            float pitch = _isRolling ? 28f : (_isDiving ? 18f : _crashTiltAngle);
            _visualRoot.localRotation = Quaternion.Euler(pitch, 0f, _currentBankAngle);
            _visualRoot.localPosition = new Vector3(
                _defaultVisualLocalPos.x,
                _defaultVisualLocalPos.y * _visualScaleY,
                _defaultVisualLocalPos.z
            );
        }

        private void ApplyStandingCapsule()
        {
            float standH = _config != null ? _config.standHeight : 1.9f;
            _controller.height = standH;
            _controller.center = new Vector3(0f, standH * 0.5f, 0f);
        }

        private void ApplyRollingCapsule()
        {
            float rollH = _config != null ? _config.rollHeight : 0.9f;
            _controller.height = rollH;
            _controller.center = new Vector3(0f, rollH * 0.5f, 0f);
        }

        private bool HasCeilingOverhead()
        {
            float standH = _config.standHeight;
            float rollH = _config.rollHeight;
            float checkDistance = Mathf.Max(0.05f, standH - rollH);
            Vector3 origin = transform.position + new Vector3(0f, rollH + 0.05f, 0f);
            return Physics.Raycast(origin, Vector3.up, checkDistance, _config.ceilingMask, QueryTriggerInteraction.Ignore);
        }

        private void OnControllerColliderHit(ControllerColliderHit hit)
        {
            if (!_isRunning || _isCrashed || _config == null)
            {
                return;
            }

            if (!hit.collider.TryGetComponent(out ObstacleCollider obstacle))
            {
                return;
            }

            // Atterrissage sur le toit d'un bloc praticable (train / camion / plateforme).
            if (obstacle.Kind == ObstacleKind.SurfableTop)
            {
                float feetY = transform.position.y;
                if (hit.normal.y > 0.55f || feetY >= obstacle.TopY - 0.30f)
                {
                    return;
                }
            }

            // Passage sous une arche haute en roulade : aucune collision fatale.
            if (obstacle.Kind == ObstacleKind.HighGate && _isRolling)
            {
                return;
            }

            // Contact latéral pendant un changement de voie : trébuchement + rebond vers la voie précédente.
            bool isSideGraze = Mathf.Abs(hit.normal.x) > 0.65f && _isSwitchingLane;
            if (isSideGraze)
            {
                if (_stumbleCooldownTimer > 0f)
                {
                    return;
                }

                TriggerStumble(hit.point, obstacle.Kind);
                return;
            }

            // Impact frontal franc ou contact non esquivé.
            if (hit.normal.z < -0.45f || obstacle.Kind == ObstacleKind.LowBarrier || obstacle.Kind == ObstacleKind.HighGate)
            {
                TriggerCrash(hit.point, obstacle.Kind, fromDoubleStumble: false);
            }
        }

        private void TriggerStumble(Vector3 hitPoint, ObstacleKind kind)
        {
            _stumbleCount++;
            _stumbleWindowTimer = _config.stumbleWindowSeconds;
            _stumbleCooldownTimer = _config.stumbleCooldownSeconds;

            // Rebond vers la voie précédente pour éviter de rester bloqué dans le flanc de l'obstacle.
            Lane bounced = _currentLane;
            _currentLane = _previousLane;
            _previousLane = bounced;
            _isSwitchingLane = true;

            EventBus.Publish(new LaneChangedEvent(bounced, _currentLane));
            EventBus.Publish(new PlayerStumbledEvent(_stumbleCount, hitPoint, kind));

            if (_stumbleCount >= 2)
            {
                TriggerCrash(hitPoint, kind, fromDoubleStumble: true);
            }
        }

        private void TriggerCrash(Vector3 hitPoint, ObstacleKind kind, bool fromDoubleStumble)
        {
            if (_isCrashed)
            {
                return;
            }

            _isCrashed = true;
            _isRunning = false;
            _crashTiltAngle = -24f;

            if (_visualRoot != null)
            {
                _visualRoot.localRotation = Quaternion.Euler(_crashTiltAngle, 0f, _currentBankAngle);
            }

            EventBus.Publish(new PlayerCrashedEvent(hitPoint, kind, fromDoubleStumble));
        }
    }
}
