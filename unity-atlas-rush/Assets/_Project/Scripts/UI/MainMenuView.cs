using System;
using UnityEngine;
using UnityEngine.UI;

namespace AtlasRush.UI
{
    /// <summary>
    /// Vue pure du menu principal (aucune logique métier : relaie uniquement les événements C#).
    /// </summary>
    public class MainMenuView : UIScreen
    {
        [Header("Boutons principaux")]
        [SerializeField] private Button playButton;
        [SerializeField] private Button charactersButton;
        [SerializeField] private Button missionsButton;
        [SerializeField] private Button shopButton;
        [SerializeField] private Button settingsButton;

        [Header("Animation subtile du bouton JOUER")]
        [SerializeField] private float pulseAmplitude = 0.045f;
        [SerializeField] private float pulseSpeed = 3.2f;

        public event Action OnPlayClicked;
        public event Action OnCharactersClicked;
        public event Action OnMissionsClicked;
        public event Action OnShopClicked;
        public event Action OnSettingsClicked;

        private Vector3 _playBaseScale = Vector3.one;

        protected override void Awake()
        {
            base.Awake();
            if (playButton != null)
            {
                _playBaseScale = playButton.transform.localScale;
                playButton.onClick.AddListener(() => OnPlayClicked?.Invoke());
            }
            if (charactersButton != null) charactersButton.onClick.AddListener(() => OnCharactersClicked?.Invoke());
            if (missionsButton != null) missionsButton.onClick.AddListener(() => OnMissionsClicked?.Invoke());
            if (shopButton != null) shopButton.onClick.AddListener(() => OnShopClicked?.Invoke());
            if (settingsButton != null) settingsButton.onClick.AddListener(() => OnSettingsClicked?.Invoke());
        }

        private void Update()
        {
            if (playButton != null)
            {
                float s = 1f + Mathf.Sin(Time.unscaledTime * pulseSpeed) * pulseAmplitude;
                playButton.transform.localScale = _playBaseScale * s;
            }
        }
    }
}
