using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Point de composition unique de la scène (Phase 1).
    /// Enregistre les services dans le ServiceLocator, initialise la GameStateMachine
    /// et orchestre les transitions sans aucun singleton MonoBehaviour éparpillé.
    /// </summary>
    public sealed class GameBootstrap : MonoBehaviour
    {
        [Header("Configurations")]
        [SerializeField] private PlayerConfigSO _playerConfig;
        [SerializeField] private CameraConfigSO _cameraConfig;

        [Header("Références de scène")]
        [SerializeField] private PlayerController _playerController;
        [SerializeField] private PlayerInputReader _inputReader;
        [SerializeField] private FollowCameraController _followCamera;
        [SerializeField] private Transform _spawnPoint;

        [Header("Options Phase 1")]
        [Tooltip("Démarre automatiquement la course dès le lancement du mode Play pour tester rapidement.")]
        [SerializeField] private bool _autoStartRun = true;

        [Tooltip("Fréquence cible sur mobile milieu de gamme.")]
        [SerializeField] private int _targetFrameRate = 60;

        private GameStateMachine _stateMachine;
        private Vector3 _spawnPosition;

        public GameStateMachine StateMachine => _stateMachine;

        public void Configure(
            PlayerConfigSO playerConfig,
            CameraConfigSO cameraConfig,
            PlayerController playerController,
            PlayerInputReader inputReader,
            FollowCameraController followCamera,
            Transform spawnPoint,
            bool autoStartRun = true)
        {
            _playerConfig = playerConfig;
            _cameraConfig = cameraConfig;
            _playerController = playerController;
            _inputReader = inputReader;
            _followCamera = followCamera;
            _spawnPoint = spawnPoint;
            _autoStartRun = autoStartRun;
        }

        private void Awake()
        {
            Application.targetFrameRate = _targetFrameRate;
            Time.timeScale = 1f;

            _spawnPosition = _spawnPoint != null ? _spawnPoint.position : new Vector3(0f, 0.05f, 0f);

            if (_inputReader != null && _playerConfig != null)
            {
                _inputReader.Initialize(_playerConfig);
            }

            if (_playerController != null && _playerConfig != null)
            {
                _playerController.Initialize(_playerConfig, _inputReader);
            }

            if (_followCamera != null && _cameraConfig != null)
            {
                _followCamera.Initialize(_cameraConfig, _playerController);
            }

            _stateMachine = new GameStateMachine();
            _stateMachine.RegisterState(new MenuState(OnEnterMenu));
            _stateMachine.RegisterState(new PlayingState(OnEnterPlaying, OnTickPlaying, OnExitPlaying));
            _stateMachine.RegisterState(new PausedState(OnEnterPaused, OnExitPaused));
            _stateMachine.RegisterState(new GameOverState(OnEnterGameOver));

            ServiceLocator.Register(_stateMachine);
            if (_playerController != null) ServiceLocator.Register(_playerController);
            if (_followCamera != null) ServiceLocator.Register(_followCamera);
            if (_inputReader != null) ServiceLocator.Register(_inputReader);

            EventBus.Subscribe<PlayerCrashedEvent>(OnPlayerCrashed);
            EventBus.Subscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Subscribe<RestartRequestedEvent>(OnRestartRequested);
        }

        private void Start()
        {
            ResetRunEntities();

            if (_autoStartRun)
            {
                _stateMachine.ChangeState(GameStateId.Playing);
            }
            else
            {
                _stateMachine.ChangeState(GameStateId.Menu);
            }
        }

        private void Update()
        {
            HandleMetaShortcuts();
            _stateMachine.Tick(Time.deltaTime);
        }

        private void OnDestroy()
        {
            EventBus.Unsubscribe<PlayerCrashedEvent>(OnPlayerCrashed);
            EventBus.Unsubscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Unsubscribe<RestartRequestedEvent>(OnRestartRequested);

            Time.timeScale = 1f;

            ServiceLocator.Unregister(_stateMachine);
            if (_playerController != null) ServiceLocator.Unregister(_playerController);
            if (_followCamera != null) ServiceLocator.Unregister(_followCamera);
            if (_inputReader != null) ServiceLocator.Unregister(_inputReader);
        }

        public void StartRun()
        {
            ResetRunEntities();
            _stateMachine.ChangeState(GameStateId.Playing);
        }

        public void TogglePause()
        {
            if (_stateMachine.CurrentStateId == GameStateId.Playing)
            {
                _stateMachine.ChangeState(GameStateId.Paused);
            }
            else if (_stateMachine.CurrentStateId == GameStateId.Paused)
            {
                _stateMachine.ChangeState(GameStateId.Playing);
            }
        }

        private void HandleMetaShortcuts()
        {
            if (_inputReader == null)
            {
                return;
            }

            if (_inputReader.ConsumeRestart())
            {
                EventBus.Publish(new RestartRequestedEvent());
                return;
            }

            if (_inputReader.ConsumePauseToggle())
            {
                TogglePause();
                return;
            }

            GameStateId current = _stateMachine.CurrentStateId;
            if ((current == GameStateId.Menu || current == GameStateId.GameOver) && _inputReader.ConsumeConfirm())
            {
                StartRun();
            }
        }

        private void ResetRunEntities()
        {
            Time.timeScale = 1f;
            if (_playerController != null)
            {
                _playerController.ResetPlayer(_spawnPosition);
            }

            if (_followCamera != null)
            {
                _followCamera.SnapToTarget();
            }
        }

        private void OnEnterMenu()
        {
            Time.timeScale = 1f;
            _playerController?.SetRunning(false);
            Debug.Log("[KinetixDash] État -> Menu (Appuyez sur Espace/Entrée ou R pour lancer).");
        }

        private void OnEnterPlaying()
        {
            Time.timeScale = 1f;
            _inputReader?.ClearBuffers();
            _playerController?.SetRunning(true);
            Debug.Log("[KinetixDash] État -> Playing.");
        }

        private void OnTickPlaying(float deltaTime)
        {
            _playerController?.Tick(deltaTime);
        }

        private void OnExitPlaying()
        {
            _playerController?.SetRunning(false);
        }

        private void OnEnterPaused()
        {
            Time.timeScale = 0f;
            Debug.Log("[KinetixDash] État -> Paused (P / Échap pour reprendre).");
        }

        private void OnExitPaused()
        {
            Time.timeScale = 1f;
        }

        private void OnEnterGameOver()
        {
            Time.timeScale = 1f;
            _playerController?.SetRunning(false);
            float dist = _playerController != null ? _playerController.DistanceTraveled : 0f;
            Debug.Log($"[KinetixDash] État -> GameOver | Distance: {dist:F1}m (R / Espace pour rejouer).");
        }

        private void OnPlayerStumbled(PlayerStumbledEvent evt)
        {
            Debug.Log($"[KinetixDash] Trébuchement #{evt.StumbleCount} sur {evt.ObstacleKind}.");
        }

        private void OnPlayerCrashed(PlayerCrashedEvent evt)
        {
            string reason = evt.FromDoubleStumble ? "double trébuchement" : $"impact {evt.ObstacleKind}";
            Debug.Log($"[KinetixDash] Crash fatal ({reason}).");
            _stateMachine.ChangeState(GameStateId.GameOver);
        }

        private void OnRestartRequested(RestartRequestedEvent evt)
        {
            StartRun();
        }
    }
}
