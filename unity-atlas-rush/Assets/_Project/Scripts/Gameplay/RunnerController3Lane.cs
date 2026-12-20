using System.Collections.Generic;
using UnityEngine;
using AtlasRush.Core;
using AtlasRush.Characters;

namespace AtlasRush.Gameplay
{
    /// <summary>
    /// Pool générique léger pour éviter les Instantiate/Destroy pendant la course (60 FPS mobile).
    /// </summary>
    public class SimpleObjectPool<T> where T : Component
    {
        private readonly T _prefab;
        private readonly Transform _root;
        private readonly Queue<T> _available = new Queue<T>();

        public SimpleObjectPool(T prefab, int preloadCount, Transform root)
        {
            _prefab = prefab;
            _root = root;
            for (int i = 0; i < preloadCount; i++)
            {
                T inst = Object.Instantiate(_prefab, _root);
                inst.gameObject.SetActive(false);
                _available.Enqueue(inst);
            }
        }

        public T Get(Vector3 pos, Quaternion rot)
        {
            T item = _available.Count > 0 ? _available.Dequeue() : Object.Instantiate(_prefab, _root);
            item.transform.SetPositionAndRotation(pos, rot);
            item.gameObject.SetActive(true);
            return item;
        }

        public void Release(T item)
        {
            if (item == null) return;
            item.gameObject.SetActive(false);
            _available.Enqueue(item);
        }
    }

    /// <summary>
    /// Contrôleur 3 voies sans allocation dans Update, connecté à FaceController,
    /// CharacterAnimatorBridge et MissionSeriesState.
    /// </summary>
    public class RunnerController3Lane : MonoBehaviour
    {
        [Header("Paramètres 3 voies")]
        [SerializeField] private float laneWidth = 2.55f;
        [SerializeField] private float laneLerpSpeed = 14f;
        [SerializeField] private float forwardSpeed = 20f;
        [SerializeField] private float jumpVelocity = 12f;
        [SerializeField] private float gravity = -34f;
        [SerializeField] private float rollDuration = 0.62f;

        private CharacterAnimatorBridge _animBridge;
        private FaceController _face;
        private CharacterData _charData;

        private Lane _currentLane = Lane.Center;
        private float _verticalVelocity;
        private float _rollTimer;
        private bool _isRunning;
        private Vector2 _touchStart;
        private bool _touchMoved;
        private float _distanceAccum;

        public void BindCharacter(CharacterAnimatorBridge animBridge, FaceController face, CharacterData data)
        {
            _animBridge = animBridge;
            _face = face;
            _charData = data;
            _isRunning = true;

            if (SaveSystem.Instance != null) SaveSystem.Instance.Data.missions.StartRun();
            if (_animBridge != null) _animBridge.SetRunning(1f, true);
            if (_face != null) _face.LookAt(Lane.Center);
        }

        private void Update()
        {
            if (!_isRunning) return;
            float dt = Time.deltaTime;

            ReadInput();

            // Déplacement avant et compteur distance
            float speedBonus = _charData != null ? (_charData.speedStat - 50f) * 0.06f : 0f;
            float stepZ = (forwardSpeed + speedBonus) * dt;
            Vector3 pos = transform.position;
            pos.z += stepZ;

            // Transition fluide de voie
            float targetX = (int)_currentLane * laneWidth;
            pos.x = Mathf.Lerp(pos.x, targetX, dt * laneLerpSpeed);

            // Gravité & saut
            bool grounded = pos.y <= 0.01f && _verticalVelocity <= 0f;
            if (!grounded || _verticalVelocity > 0f)
            {
                _verticalVelocity += gravity * dt;
                pos.y += _verticalVelocity * dt;
                if (pos.y <= 0f)
                {
                    pos.y = 0f;
                    _verticalVelocity = 0f;
                    grounded = true;
                }
            }
            transform.position = pos;

            if (_rollTimer > 0f) _rollTimer -= dt;

            // Progression missions distance
            _distanceAccum += stepZ * 0.5f;
            if (_distanceAccum >= 1f && SaveSystem.Instance != null)
            {
                int whole = Mathf.FloorToInt(_distanceAccum);
                _distanceAccum -= whole;
                SaveSystem.Instance.Data.missions.Record(MissionType.Distance, whole);
            }
        }

        private void ReadInput()
        {
            if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) ShiftLane(-1);
            else if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) ShiftLane(1);
            else if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W) || Input.GetKeyDown(KeyCode.Space)) Jump();
            else if (Input.GetKeyDown(KeyCode.DownArrow) || Input.GetKeyDown(KeyCode.S)) Roll();

            if (Input.touchCount > 0)
            {
                Touch touch = Input.GetTouch(0);
                if (touch.phase == TouchPhase.Began)
                {
                    _touchStart = touch.position;
                    _touchMoved = false;
                }
                else if (touch.phase == TouchPhase.Moved && !_touchMoved)
                {
                    Vector2 delta = touch.position - _touchStart;
                    if (delta.magnitude < 35f) return;
                    _touchMoved = true;
                    if (Mathf.Abs(delta.x) > Mathf.Abs(delta.y)) ShiftLane(delta.x > 0 ? 1 : -1);
                    else if (delta.y > 0) Jump();
                    else Roll();
                }
            }
        }

        public void ShiftLane(int delta)
        {
            int next = Mathf.Clamp((int)_currentLane + delta, -1, 1);
            if (next == (int)_currentLane) return;
            _currentLane = (Lane)next;
            if (_animBridge != null) _animBridge.TriggerStrafe(_currentLane, delta);
            if (_face != null) _face.LookAt(_currentLane);
            if (SaveSystem.Instance != null) SaveSystem.Instance.Data.missions.Record(MissionType.LaneChanges, 1);
        }

        public void Jump()
        {
            if (transform.position.y > 0.15f) return;
            _verticalVelocity = jumpVelocity;
            _rollTimer = 0f;
            if (_animBridge != null) _animBridge.TriggerJump();
            if (SaveSystem.Instance != null) SaveSystem.Instance.Data.missions.Record(MissionType.Jumps, 1);
        }

        public void Roll()
        {
            if (transform.position.y > 0.2f) _verticalVelocity = -22f;
            _rollTimer = rollDuration;
            if (_animBridge != null) _animBridge.TriggerRoll();
            if (SaveSystem.Instance != null) SaveSystem.Instance.Data.missions.Record(MissionType.Rolls, 1);
        }

        public void TriggerCrash(int finalScore)
        {
            _isRunning = false;
            if (_animBridge != null) _animBridge.TriggerCrash();
            if (_face != null) _face.SetExpression(FaceExpression.CrashKO);
            if (SaveSystem.Instance != null)
            {
                SaveSystem.Instance.RecordBestScore(finalScore);
                SaveSystem.Instance.Save();
            }
        }
    }
}
