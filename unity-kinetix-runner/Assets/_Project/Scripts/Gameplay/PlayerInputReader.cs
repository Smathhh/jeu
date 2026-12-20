using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.EnhancedTouch;
using Touch = UnityEngine.InputSystem.EnhancedTouch.Touch;
using TouchPhase = UnityEngine.InputSystem.TouchPhase;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Lecteur d'entrées 100 % tactile mobile basé sur Unity Input System (EnhancedTouch).
    /// Aucun clavier en production. Dans l'Éditeur uniquement, TouchSimulation permet de
    /// tester les swipes à la souris dans Game View ou Device Simulator.
    /// Zéro allocation mémoire dans Update().
    /// </summary>
    public sealed class PlayerInputReader : MonoBehaviour
    {
        [SerializeField] private PlayerConfigSO _config;

        private bool _hasActiveTouch;
        private bool _swipeConsumed;
        private int _activeTouchId = -1;
        private Vector2 _touchStartPosition;

        private float _leftBuffer;
        private float _rightBuffer;
        private float _upBuffer;
        private float _downBuffer;

        private float BufferDuration => _config != null ? _config.inputBufferSeconds : 0.14f;

        private float SwipeMinPixels => _config != null
            ? _config.ResolveSwipeMinPixels()
            : Mathf.Max(48f, Screen.width * 0.06f);

        public void Initialize(PlayerConfigSO config)
        {
            _config = config;
        }

        private void OnEnable()
        {
            EnhancedTouchSupport.Enable();
#if UNITY_EDITOR
            TouchSimulation.Enable();
#endif
        }

        private void OnDisable()
        {
#if UNITY_EDITOR
            TouchSimulation.Disable();
#endif
            EnhancedTouchSupport.Disable();
            ResetTouchTracking();
            ClearBuffers();
        }

        private void Update()
        {
            DecayBuffers(Time.unscaledDeltaTime);
            ReadActiveTouches();
        }

        public bool ConsumeLeft()
        {
            if (_leftBuffer <= 0f) return false;
            _leftBuffer = 0f;
            return true;
        }

        public bool ConsumeRight()
        {
            if (_rightBuffer <= 0f) return false;
            _rightBuffer = 0f;
            return true;
        }

        public bool ConsumeUp()
        {
            if (_upBuffer <= 0f) return false;
            _upBuffer = 0f;
            return true;
        }

        public bool ConsumeDown()
        {
            if (_downBuffer <= 0f) return false;
            _downBuffer = 0f;
            return true;
        }

        public void ClearBuffers()
        {
            _leftBuffer = 0f;
            _rightBuffer = 0f;
            _upBuffer = 0f;
            _downBuffer = 0f;
        }

        private void ResetTouchTracking()
        {
            _hasActiveTouch = false;
            _swipeConsumed = false;
            _activeTouchId = -1;
        }

        private void DecayBuffers(float dt)
        {
            if (_leftBuffer > 0f) _leftBuffer -= dt;
            if (_rightBuffer > 0f) _rightBuffer -= dt;
            if (_upBuffer > 0f) _upBuffer -= dt;
            if (_downBuffer > 0f) _downBuffer -= dt;
        }

        private void ReadActiveTouches()
        {
            var activeTouches = Touch.activeTouches;
            int count = activeTouches.Count;
            if (count == 0)
            {
                if (_hasActiveTouch)
                {
                    ResetTouchTracking();
                }

                return;
            }

            bool foundTracked = false;

            for (int i = 0; i < count; i++)
            {
                Touch touch = activeTouches[i];

                if (!_hasActiveTouch && touch.phase == TouchPhase.Began)
                {
                    // Ignore les touches débutant sur un bouton UI (Pause, Jouer, Rejouer, etc.).
                    if (EventSystem.current != null && EventSystem.current.IsPointerOverGameObject(touch.touchId))
                    {
                        continue;
                    }

                    _hasActiveTouch = true;
                    _swipeConsumed = false;
                    _activeTouchId = touch.touchId;
                    _touchStartPosition = touch.screenPosition;
                    foundTracked = true;
                    continue;
                }

                if (_hasActiveTouch && touch.touchId == _activeTouchId)
                {
                    foundTracked = true;

                    if (!_swipeConsumed &&
                        (touch.phase == TouchPhase.Moved || touch.phase == TouchPhase.Stationary))
                    {
                        TryEvaluateSwipe(touch.screenPosition - _touchStartPosition);
                    }
                    else if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                    {
                        if (!_swipeConsumed)
                        {
                            TryEvaluateSwipe(touch.screenPosition - _touchStartPosition);
                        }

                        ResetTouchTracking();
                    }
                }
            }

            if (_hasActiveTouch && !foundTracked)
            {
                ResetTouchTracking();
            }
        }

        private void TryEvaluateSwipe(Vector2 delta)
        {
            float minDist = SwipeMinPixels;
            if (delta.sqrMagnitude < minDist * minDist)
            {
                return;
            }

            float buffer = BufferDuration;
            if (Mathf.Abs(delta.x) > Mathf.Abs(delta.y))
            {
                if (delta.x > 0f)
                {
                    _rightBuffer = buffer;
                }
                else
                {
                    _leftBuffer = buffer;
                }
            }
            else
            {
                if (delta.y > 0f)
                {
                    _upBuffer = buffer;
                }
                else
                {
                    _downBuffer = buffer;
                }
            }

            _swipeConsumed = true;
        }
    }
}
