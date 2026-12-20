using KinetixDash.Core;
using UnityEngine;
using UnityEngine.UI;

namespace KinetixDash.UI
{
    /// <summary>
    /// Vue mobile pure pour la Phase 1 (zéro dépendance directe vers Gameplay).
    /// Écoute uniquement EventBus et émet des demandes d'actions tactiles (Jouer, Pause, Reprendre, Rejouer).
    /// </summary>
    public sealed class MobilePrototypeHud : MonoBehaviour
    {
        [Header("Panneaux")]
        [SerializeField] private GameObject _menuPanel;
        [SerializeField] private GameObject _playingHudPanel;
        [SerializeField] private GameObject _pausedPanel;
        [SerializeField] private GameObject _gameOverPanel;

        [Header("Boutons tactiles")]
        [SerializeField] private Button _playButton;
        [SerializeField] private Button _pauseButton;
        [SerializeField] private Button _resumeButton;
        [SerializeField] private Button _pauseRestartButton;
        [SerializeField] private Button _gameOverRestartButton;

        [Header("Indicateur qualité")]
        [SerializeField] private Text _qualityBadgeText;

        public void Configure(
            GameObject menuPanel,
            GameObject playingHudPanel,
            GameObject pausedPanel,
            GameObject gameOverPanel,
            Button playButton,
            Button pauseButton,
            Button resumeButton,
            Button pauseRestartButton,
            Button gameOverRestartButton,
            Text qualityBadgeText)
        {
            _menuPanel = menuPanel;
            _playingHudPanel = playingHudPanel;
            _pausedPanel = pausedPanel;
            _gameOverPanel = gameOverPanel;
            _playButton = playButton;
            _pauseButton = pauseButton;
            _resumeButton = resumeButton;
            _pauseRestartButton = pauseRestartButton;
            _gameOverRestartButton = gameOverRestartButton;
            _qualityBadgeText = qualityBadgeText;
        }

        private void OnEnable()
        {
            EventBus.Subscribe<GameStateChangedEvent>(OnGameStateChanged);
            EventBus.Subscribe<QualityTierChangedEvent>(OnQualityTierChanged);

            if (_playButton != null) _playButton.onClick.AddListener(OnPlayClicked);
            if (_pauseButton != null) _pauseButton.onClick.AddListener(OnPauseClicked);
            if (_resumeButton != null) _resumeButton.onClick.AddListener(OnResumeClicked);
            if (_pauseRestartButton != null) _pauseRestartButton.onClick.AddListener(OnRestartClicked);
            if (_gameOverRestartButton != null) _gameOverRestartButton.onClick.AddListener(OnRestartClicked);
        }

        private void OnDisable()
        {
            EventBus.Unsubscribe<GameStateChangedEvent>(OnGameStateChanged);
            EventBus.Unsubscribe<QualityTierChangedEvent>(OnQualityTierChanged);

            if (_playButton != null) _playButton.onClick.RemoveListener(OnPlayClicked);
            if (_pauseButton != null) _pauseButton.onClick.RemoveListener(OnPauseClicked);
            if (_resumeButton != null) _resumeButton.onClick.RemoveListener(OnResumeClicked);
            if (_pauseRestartButton != null) _pauseRestartButton.onClick.RemoveListener(OnRestartClicked);
            if (_gameOverRestartButton != null) _gameOverRestartButton.onClick.RemoveListener(OnRestartClicked);
        }

        private void OnGameStateChanged(GameStateChangedEvent evt)
        {
            ApplyStatePanels(evt.NewState);
        }

        private void OnQualityTierChanged(QualityTierChangedEvent evt)
        {
            if (_qualityBadgeText == null)
            {
                return;
            }

            switch (evt.NewTier)
            {
                case QualityTier.Low:
                    _qualityBadgeText.text = evt.IsAutomatic ? "Q: LOW (AUTO)" : "Q: LOW";
                    break;
                case QualityTier.High:
                    _qualityBadgeText.text = evt.IsAutomatic ? "Q: HIGH (AUTO)" : "Q: HIGH";
                    break;
                default:
                    _qualityBadgeText.text = evt.IsAutomatic ? "Q: MED (AUTO)" : "Q: MED";
                    break;
            }
        }

        private void ApplyStatePanels(GameStateId state)
        {
            if (_menuPanel != null) _menuPanel.SetActive(state == GameStateId.Menu);
            if (_playingHudPanel != null) _playingHudPanel.SetActive(state == GameStateId.Playing);
            if (_pausedPanel != null) _pausedPanel.SetActive(state == GameStateId.Paused);
            if (_gameOverPanel != null) _gameOverPanel.SetActive(state == GameStateId.GameOver);
        }

        private static void OnPlayClicked() => EventBus.Publish(new StartRunRequestedEvent());
        private static void OnPauseClicked() => EventBus.Publish(new PauseRequestedEvent());
        private static void OnResumeClicked() => EventBus.Publish(new ResumeRequestedEvent());
        private static void OnRestartClicked() => EventBus.Publish(new RestartRequestedEvent());
    }
}
