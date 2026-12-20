using UnityEngine;

namespace KinetixDash.UI
{
    /// <summary>
    /// Adapte automatiquement un RectTransform à Screen.safeArea (encoches, poinçons caméra,
    /// Dynamic Island, barre de navigation gestuelle Android/iOS).
    /// Recalcule uniquement lorsque la zone sûre ou la résolution change (zéro allocation).
    /// </summary>
    [RequireComponent(typeof(RectTransform))]
    [ExecuteAlways]
    public sealed class SafeAreaFitter : MonoBehaviour
    {
        [SerializeField] private bool _conformX = true;
        [SerializeField] private bool _conformY = true;

        private RectTransform _rectTransform;
        private Rect _lastSafeArea = Rect.zero;
        private int _lastScreenWidth;
        private int _lastScreenHeight;

        private void Awake()
        {
            _rectTransform = GetComponent<RectTransform>();
            ApplyIfChanged(force: true);
        }

        private void OnEnable()
        {
            if (_rectTransform == null)
            {
                _rectTransform = GetComponent<RectTransform>();
            }

            ApplyIfChanged(force: true);
        }

        private void Update()
        {
            ApplyIfChanged(force: false);
        }

        private void ApplyIfChanged(bool force)
        {
            Rect safeArea = Screen.safeArea;
            int width = Screen.width;
            int height = Screen.height;

            if (width <= 0 || height <= 0)
            {
                return;
            }

            if (!force &&
                safeArea == _lastSafeArea &&
                width == _lastScreenWidth &&
                height == _lastScreenHeight)
            {
                return;
            }

            _lastSafeArea = safeArea;
            _lastScreenWidth = width;
            _lastScreenHeight = height;

            Vector2 anchorMin = safeArea.position;
            Vector2 anchorMax = safeArea.position + safeArea.size;

            anchorMin.x /= width;
            anchorMin.y /= height;
            anchorMax.x /= width;
            anchorMax.y /= height;

            if (!_conformX)
            {
                anchorMin.x = 0f;
                anchorMax.x = 1f;
            }

            if (!_conformY)
            {
                anchorMin.y = 0f;
                anchorMax.y = 1f;
            }

            _rectTransform.anchorMin = new Vector2(Mathf.Clamp01(anchorMin.x), Mathf.Clamp01(anchorMin.y));
            _rectTransform.anchorMax = new Vector2(Mathf.Clamp01(anchorMax.x), Mathf.Clamp01(anchorMax.y));
            _rectTransform.offsetMin = Vector2.zero;
            _rectTransform.offsetMax = Vector2.zero;
        }
    }
}
