using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Lecteur d'entrées unifié : swipes tactiles mobile, glisser-souris en éditeur,
    /// et raccourcis clavier (A/D/←/→, W/↑/Space, S/↓, P/Esc, R).
    /// Maintient des tampons temporels (input buffering) sans aucune allocation dans Update().
    /// </summary>
    public sealed class PlayerInputReader : MonoBehaviour
    {
        [SerializeField] private PlayerConfigSO _config;

        private bool _pointerDown;
        private bool _swipeConsumed;
        private Vector2 _pointerStart;
        private int _activeTouchId = -1;

        private float _leftBuffer;
        private float _rightBuffer;
        private float _upBuffer;
        private float _downBuffer;

        private bool _pauseToggleRequested;
        private bool _restartRequested;
        private bool _confirmRequested;

        private float BufferDuration => _config != null ? _config.inputBufferSeconds : 0.14f;
        private float SwipeMinPixels => _config != null ? _config.swipeMinPixels : 48f;

        public void Initialize(PlayerConfigSO config)
        {
            _config = config;
        }

        private void Update()
        {
            float dt = Time.unscaledDeltaTime;
            DecayBuffers(dt);
            ReadKeyboard();
            ReadTouch();
#if UNITY_EDITOR || UNITY_STANDALONE
            if (Input.touchCount == 0)
            {
                ReadMouseDrag();
            }
#endif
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

        public bool ConsumePauseToggle()
        {
            if (!_pauseToggleRequested) return false;
            _pauseToggleRequested = false;
            return true;
        }

        public bool ConsumeRestart()
        {
            if (!_restartRequested) return false;
            _restartRequested = false;
            return true;
        }

        public bool ConsumeConfirm()
        {
            if (!_confirmRequested) return false;
            _confirmRequested = false;
            return true;
        }

        public void ClearBuffers()
        {
            _leftBuffer = 0f;
            _rightBuffer = 0f;
            _upBuffer = 0f;
            _downBuffer = 0f;
            _pauseToggleRequested = false;
            _restartRequested = false;
            _confirmRequested = false;
        }

        private void DecayBuffers(float dt)
        {
            if (_leftBuffer > 0f) _leftBuffer -= dt;
            if (_rightBuffer > 0f) _rightBuffer -= dt;
            if (_upBuffer > 0f) _upBuffer -= dt;
            if (_downBuffer > 0f) _downBuffer -= dt;
        }

        private void ReadKeyboard()
        {
            if (Input.GetKeyDown(KeyCode.A) || Input.GetKeyDown(KeyCode.LeftArrow))
            {
                _leftBuffer = BufferDuration;
            }

            if (Input.GetKeyDown(KeyCode.D) || Input.GetKeyDown(KeyCode.RightArrow))
            {
                _rightBuffer = BufferDuration;
            }

            if (Input.GetKeyDown(KeyCode.W) || Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.Space))
            {
                _upBuffer = BufferDuration;
                _confirmRequested = true;
            }

            if (Input.GetKeyDown(KeyCode.S) || Input.GetKeyDown(KeyCode.DownArrow))
            {
                _downBuffer = BufferDuration;
            }

            if (Input.GetKeyDown(KeyCode.P) || Input.GetKeyDown(KeyCode.Escape))
            {
                _pauseToggleRequested = true;
            }

            if (Input.GetKeyDown(KeyCode.R))
            {
                _restartRequested = true;
            }

            if (Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.KeypadEnter))
            {
                _confirmRequested = true;
            }
        }

        private void ReadTouch()
        {
            int count = Input.touchCount;
            if (count == 0)
            {
                _activeTouchId = -1;
                return;
            }

            for (int i = 0; i < count; i++)
            {
                Touch touch = Input.GetTouch(i);

                if (touch.phase == TouchPhase.Began && _activeTouchId == -1)
                {
                    _activeTouchId = touch.fingerId;
                    _pointerStart = touch.position;
                    _pointerDown = true;
                    _swipeConsumed = false;
                }
                else if (touch.fingerId == _activeTouchId)
                {
                    if ((touch.phase == TouchPhase.Moved || touch.phase == TouchPhase.Stationary) && !_swipeConsumed)
                    {
                        TryEvaluateSwipe(touch.position - _pointerStart);
                    }
                    else if (touch.phase == TouchPhase.Ended || touch.phase == TouchPhase.Canceled)
                    {
                        if (!_swipeConsumed)
                        {
                            TryEvaluateSwipe(touch.position - _pointerStart);
                        }

                        _activeTouchId = -1;
                        _pointerDown = false;
                        _swipeConsumed = false;
                    }
                }
            }
        }

#if UNITY_EDITOR || UNITY_STANDALONE
        private void ReadMouseDrag()
        {
            if (Input.GetMouseButtonDown(0))
            {
                _pointerStart = Input.mousePosition;
                _pointerDown = true;
                _swipeConsumed = false;
            }
            else if (Input.GetMouseButton(0) && _pointerDown && !_swipeConsumed)
            {
                Vector2 delta = (Vector2)Input.mousePosition - _pointerStart;
                TryEvaluateSwipe(delta);
            }
            else if (Input.GetMouseButtonUp(0))
            {
                _pointerDown = false;
                _swipeConsumed = false;
            }
        }
#endif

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
