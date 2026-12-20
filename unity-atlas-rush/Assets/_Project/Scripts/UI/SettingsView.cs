using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using AtlasRush.Core;

namespace AtlasRush.UI
{
    /// <summary>
    /// Écran PARAMÈTRES : son, musique, vibrations, qualité graphique, langue (FR/EN/AR).
    /// </summary>
    public class SettingsView : UIScreen
    {
        [SerializeField] private Button backButton;
        [SerializeField] private Toggle soundToggle;
        [SerializeField] private Toggle musicToggle;
        [SerializeField] private Toggle vibrationToggle;
        [SerializeField] private TMP_Dropdown qualityDropdown;
        [SerializeField] private TMP_Dropdown languageDropdown;

        public event Action OnBackClicked;

        private bool _suppressEvents;

        protected override void Awake()
        {
            base.Awake();
            if (backButton != null) backButton.onClick.AddListener(() => OnBackClicked?.Invoke());
            if (soundToggle != null) soundToggle.onValueChanged.AddListener(v => UpdateFlag(s => s.soundEnabled = v));
            if (musicToggle != null) musicToggle.onValueChanged.AddListener(v => UpdateFlag(s => s.musicEnabled = v));
            if (vibrationToggle != null) vibrationToggle.onValueChanged.AddListener(v => UpdateFlag(s => s.vibrationEnabled = v));
            if (qualityDropdown != null) qualityDropdown.onValueChanged.AddListener(i => UpdateFlag(s => s.quality = (QualityPreset)i));
            if (languageDropdown != null) languageDropdown.onValueChanged.AddListener(i => UpdateFlag(s => s.language = (AppLanguage)i));
        }

        private void OnEnable()
        {
            if (SaveSystem.Instance == null) return;
            _suppressEvents = true;
            SettingsData s = SaveSystem.Instance.Data.settings;
            if (soundToggle != null) soundToggle.isOn = s.soundEnabled;
            if (musicToggle != null) musicToggle.isOn = s.musicEnabled;
            if (vibrationToggle != null) vibrationToggle.isOn = s.vibrationEnabled;
            if (qualityDropdown != null) qualityDropdown.value = (int)s.quality;
            if (languageDropdown != null) languageDropdown.value = (int)s.language;
            _suppressEvents = false;
        }

        private void UpdateFlag(Action<SettingsData> mutator)
        {
            if (_suppressEvents || SaveSystem.Instance == null) return;
            GameEvents.RaiseButtonClickSfx();
            SaveSystem.Instance.UpdateSettings(mutator);
        }
    }
}
