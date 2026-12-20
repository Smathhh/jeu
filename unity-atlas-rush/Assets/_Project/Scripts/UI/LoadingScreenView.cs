using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace AtlasRush.UI
{
    public class LoadingScreenView : UIScreen
    {
        [SerializeField] private Slider progressBar;
        [SerializeField] private TMP_Text percentText;

        public void SetProgress(float normalized)
        {
            float clamped = Mathf.Clamp01(normalized);
            if (progressBar != null) progressBar.value = clamped;
            if (percentText != null) percentText.text = $"{Mathf.RoundToInt(clamped * 100f)}%";
        }
    }
}
