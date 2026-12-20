using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Point de composition unique de la scène (Phase 1 — 100 % Mobile Android / iOS).
    /// Verrouille l'orientation portrait, initialise la qualité adaptative, la sauvegarde locale,
    /// le chargeur d'assets découplé (prêt pour Addressables) et gère OnApplicationPause / Focus.
    /// Zéro clavier, zéro singleton MonoBehaviour éparpillé.
    /// </summary>
    public sealed class GameBootstrap : MonoBehaviour
    {
        [Header("Configurations")]
        [SerializeField] private PlayerConfigSO _playerConfig;
        [SerializeField] private CameraConfigSO _cameraConfig;
        [SerializeField] private MobileQualityConfigSO _qualityConfig;

        [Header("Références de scène")]
        [SerializeField] private PlayerController _playerController;
        [SerializeField] private PlayerInputReader _inputReader;
        [SerializeField] private FollowCameraController _followCamera;
        [SerializeField] private Transform _spawnPoint;

        [Header("Options mobile")]
        [Tooltip("Démarre automatiquement la course au lancement pour tester rapidement la Phase 1.")]
        [SerializeField] private bool _autoStartRun = true;

        private GameStateMachine _stateMachine;
        private ISaveService _saveService;
        private AdaptiveQualityService _adaptiveQuality;
        private IAssetLoader _assetLoader;
        private Vector3 _spawnPosition;

        public GameStateMachine StateMachine => _stateMachine;

        public void Configure(
            PlayerConfigSO playerConfig,
            CameraConfigSO cameraConfig,
            MobileQualityConfigSO qualityConfig,
            PlayerController playerController,
            PlayerInputReader inputReader,
            FollowCameraController followCamera,
            Transform spawnPoint,
            bool autoStartRun = true)
        {
            _playerConfig = playerConfig;
            _cameraConfig = cameraConfig;
            _qualityConfig = qualityConfig;
            _playerController = playerController;
            _inputReader = inputReader;
            _followCamera = followCamera;
            _spawnPoint = spawnPoint;
            _autoStartRun = autoStartRun;
        }

        public void SetAssetLoader(IAssetLoader customLoader)
        {
            if (customLoader == null)
            {
                return;
            }

            _assetLoader = customLoader;
            ServiceLocator.Register(_assetLoader);
        }

        private void Awake()
        {
            ApplyMobileOrientationAndSleepSettings();
            Time.timeScale = 1f;

            _spawnPosition = _spawnPoint != null ? _spawnPoint.position : new Vector3(0f, 0.05f, 0f);

            // Sauvegarde locale atomique
            _saveService = new LocalMobileSaveService();
            _saveService.Load();

            // Chargeur d'assets (fallback Resources tant que Addressables n'est pas substitué)
            if (_assetLoader == null)
            {
                _assetLoader = new ResourcesFallbackAssetLoader();
            }

            // Qualité graphique adaptative selon l'appareil
            Camera mainCam = _followCamera != null ? _followCamera.GetComponent<Camera>() : Camera.main;
            _adaptiveQuality = new AdaptiveQualityService(_qualityConfig, mainCam, _saveService);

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

            // Enregistrement centralisé dans ServiceLocator
            ServiceLocator.Register(_stateMachine);
            ServiceLocator.Register(_saveService);
            ServiceLocator.Register(_adaptiveQuality);
            ServiceLocator.Register(_assetLoader);
            if (_playerController != null) ServiceLocator.Register(_playerController);
            if (_followCamera != null) ServiceLocator.Register(_followCamera);
            if (_inputReader != null) ServiceLocator.Register(_inputReader);

            // Abonnements EventBus (pilotage 100 % UI tactile & gameplay)
            EventBus.Subscribe<StartRunRequestedEvent>(OnStartRunRequested);
            EventBus.Subscribe<PauseRequestedEvent>(OnPauseRequested);
            EventBus.Subscribe<ResumeRequestedEvent>(OnResumeRequested);
            EventBus.Subscribe<RestartRequestedEvent>(OnRestartRequested);
            EventBus.Subscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Subscribe<PlayerCrashedEvent>(OnPlayerCrashed);

            // Applique le palier qualité et publie l'état initial
            _adaptiveQuality.Initialize();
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
            _adaptiveQuality?.Tick(Time.unscaledDeltaTime);
            _stateMachine.Tick(Time.deltaTime);
        }

        private void OnApplicationPause(bool pauseStatus)
        {
            EventBus.Publish(new AppPausedEvent(pauseStatus));

            if (pauseStatus)
            {
                PauseIfPlayingAndPersist();
            }
        }

        private void OnApplicationFocus(bool hasFocus)
        {
            EventBus.Publish(new AppFocusChangedEvent(hasFocus));

            if (!hasFocus)
            {
                PauseIfPlayingAndPersist();
            }
        }

        private void OnApplicationQuit()
        {
            PersistProgress();
        }

        private void OnDestroy()
        {
            EventBus.Unsubscribe<StartRunRequestedEvent>(OnStartRunRequested);
            EventBus.Unsubscribe<PauseRequestedEvent>(OnPauseRequested);
            EventBus.Unsubscribe<ResumeRequestedEvent>(OnResumeRequested);
            EventBus.Unsubscribe<RestartRequestedEvent>(OnRestartRequested);
            EventBus.Unsubscribe<PlayerStumbledEvent>(OnPlayerStumbled);
            EventBus.Unsubscribe<PlayerCrashedEvent>(OnPlayerCrashed);

            Time.timeScale = 1f;

            ServiceLocator.Unregister(_stateMachine);
            ServiceLocator.Unregister(_saveService);
            ServiceLocator.Unregister(_adaptiveQuality);
            ServiceLocator.Unregister(_assetLoader);
            if (_playerController != null) ServiceLocator.Unregister(_playerController);
            if (_followCamera != null) ServiceLocator.Unregister(_followCamera);
            if (_inputReader != null) ServiceLocator.Unregister(_inputReader);
        }

        public void StartRun()
        {
            ResetRunEntities();
            _stateMachine.ChangeState(GameStateId.Playing);
        }

        public void PauseRun()
        {
            if (_stateMachine.CurrentStateId == GameStateId.Playing)
            {
                _stateMachine.ChangeState(GameStateId.Paused);
                PersistProgress();
            }
        }

        public void ResumeRun()
        {
            if (_stateMachine.CurrentStateId == GameStateId.Paused)
            {
                _stateMachine.ChangeState(GameStateId.Playing);
            }
        }

        private void PauseIfPlayingAndPersist()
        {
            if (_stateMachine != null && _stateMachine.CurrentStateId == GameStateId.Playing)
            {
                _stateMachine.ChangeState(GameStateId.Paused);
            }

            PersistProgress();
        }

        private void PersistProgress()
        {
            if (_saveService == null)
            {
                return;
            }

            if (_playerController != null)
            {
                _saveService.RecordBestDistance(_playerController.DistanceTraveled);
            }

            _saveService.Save();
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

        private static void ApplyMobileOrientationAndSleepSettings()
        {
            Screen.orientation = ScreenOrientation.Portrait;
            Screen.autorotateToPortrait = true;
            Screen.autorotateToPortraitUpsideDown = false;
            Screen.autorotateToLandscapeLeft = false;
            Screen.autorotateToLandscapeRight = false;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
        }

        private void OnStartRunRequested(StartRunRequestedEvent evt) => StartRun();
        private void OnPauseRequested(PauseRequestedEvent evt) => PauseRun();
        private void OnResumeRequested(ResumeRequestedEvent evt) => ResumeRun();
        private void OnRestartRequested(RestartRequestedEvent evt) => StartRun();

        private void OnEnterMenu()
        {
            Time.timeScale = 1f;
            _playerController?.SetRunning(false);
            Debug.Log("[KinetixDash] État -> Menu.");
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
            Debug.Log("[KinetixDash] État -> Paused.");
        }

        private void OnExitPaused()
        {
            Time.timeScale = 1f;
        }

        private void OnEnterGameOver()
        {
            Time.timeScale = 1f;
            _playerController?.SetRunning(false);
            PersistProgress();
            float dist = _playerController != null ? _playerController.DistanceTraveled : 0f;
            float best = _saveService != null ? _saveService.Data.bestDistance : dist;
            Debug.Log($"[KinetixDash] État -> GameOver | Distance: {dist:F1}m | Record: {best:F1}m.");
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
    }
}
