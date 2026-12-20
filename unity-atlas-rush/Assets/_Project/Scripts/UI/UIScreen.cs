using System.Collections;
using UnityEngine;

namespace AtlasRush.UI
{
    /// <summary>
    /// Écran de base avec transition native fade + slide (zéro plugin payant requis).
    /// </summary>
    [RequireComponent(typeof(CanvasGroup))]
    public abstract class UIScreen : MonoBehaviour
    {
        [SerializeField] private float transitionDuration = 0.24f;
        [SerializeField] private float slideOffsetY = 48f;

        private CanvasGroup _group;
        private RectTransform _rect;
        private Coroutine _animRoutine;
        private Vector2 _restPos;

        protected virtual void Awake()
        {
            _group = GetComponent<CanvasGroup>();
            _rect = GetComponent<RectTransform>();
            _restPos = _rect.anchoredPosition;
        }

        public virtual void Show(bool instant = false)
        {
            gameObject.SetActive(true);
            if (_group == null) _group = GetComponent<CanvasGroup>();
            if (_rect == null) _rect = GetComponent<RectTransform>();

            if (_animRoutine != null) StopCoroutine(_animRoutine);
            if (instant)
            {
                _group.alpha = 1f;
                _group.interactable = true;
                _group.blocksRaycasts = true;
                _rect.anchoredPosition = _restPos;
                return;
            }
            _animRoutine = StartCoroutine(AnimateRoutine(true));
        }

        public virtual void Hide(bool instant = false)
        {
            if (_group == null) _group = GetComponent<CanvasGroup>();
            if (_rect == null) _rect = GetComponent<RectTransform>();

            if (_animRoutine != null) StopCoroutine(_animRoutine);
            if (instant || !gameObject.activeInHierarchy)
            {
                _group.alpha = 0f;
                _group.interactable = false;
                _group.blocksRaycasts = false;
                gameObject.SetActive(false);
                return;
            }
            _animRoutine = StartCoroutine(AnimateRoutine(false));
        }

        private IEnumerator AnimateRoutine(bool showing)
        {
            _group.interactable = false;
            _group.blocksRaycasts = false;
            float elapsed = 0f;
            float startAlpha = showing ? 0f : _group.alpha;
            float endAlpha = showing ? 1f : 0f;
            Vector2 startPos = showing ? _restPos + Vector2.down * slideOffsetY : _rect.anchoredPosition;
            Vector2 endPos = showing ? _restPos : _restPos + Vector2.down * (slideOffsetY * 0.6f);

            while (elapsed < transitionDuration)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / transitionDuration);
                float eased = 1f - Mathf.Pow(1f - t, 3f); // Ease-out cubic
                _group.alpha = Mathf.Lerp(startAlpha, endAlpha, eased);
                _rect.anchoredPosition = Vector2.Lerp(startPos, endPos, eased);
                yield return null;
            }

            _group.alpha = endAlpha;
            _rect.anchoredPosition = showing ? _restPos : _restPos;
            _group.interactable = showing;
            _group.blocksRaycasts = showing;
            if (!showing) gameObject.SetActive(false);
            _animRoutine = null;
        }
    }
}
