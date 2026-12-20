using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using AtlasRush.Core;

namespace AtlasRush.UI
{
    /// <summary>
    /// Écran MISSIONS : affiche les 3 missions actives avec barre de progression et multiplicateur de série.
    /// </summary>
    public class MissionsView : UIScreen
    {
        [Serializable]
        public class MissionRowUI
        {
            public TMP_Text titleText;
            public TMP_Text progressText;
            public Slider progressBar;
            public GameObject completedBadge;
        }

        [SerializeField] private Button backButton;
        [SerializeField] private TMP_Text seriesHeaderText;
        [SerializeField] private MissionRowUI[] rows = new MissionRowUI[3];

        public event Action OnBackClicked;

        protected override void Awake()
        {
            base.Awake();
            if (backButton != null) backButton.onClick.AddListener(() => OnBackClicked?.Invoke());
        }

        private void OnEnable()
        {
            GameEvents.OnMissionsChanged += BindState;
            Refresh();
        }

        private void OnDisable()
        {
            GameEvents.OnMissionsChanged -= BindState;
        }

        public void Refresh()
        {
            if (SaveSystem.Instance != null) BindState(SaveSystem.Instance.Data.missions);
        }

        private void BindState(MissionSeriesState state)
        {
            if (state == null) return;
            AppLanguage lang = SaveSystem.Instance != null ? SaveSystem.Instance.Data.settings.language : AppLanguage.FR;

            if (seriesHeaderText != null)
            {
                seriesHeaderText.text = $"SÉRIE #{state.setIndex}  ·  MULTIPLICATEUR x{state.multiplier}";
            }

            for (int i = 0; i < rows.Length && i < state.missions.Count; i++)
            {
                MissionEntry m = state.missions[i];
                MissionRowUI r = rows[i];
                if (r == null) continue;
                if (r.titleText != null) r.titleText.text = m.GetLocalizedLabel(lang);
                if (r.progressText != null) r.progressText.text = $"{m.progress}/{m.target}";
                if (r.progressBar != null) r.progressBar.value = m.NormalizedProgress;
                if (r.completedBadge != null) r.completedBadge.SetActive(m.completed);
            }
        }
    }
}
