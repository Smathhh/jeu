using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using TMPro;
using AtlasRush.Core;
using AtlasRush.Characters;

namespace AtlasRush.UI
{
    /// <summary>
    /// Écran PERSONNAGES : carrousel avec swipe tactile, nom, rareté, stats, bouton Acheter/Sélectionner
    /// et bascule aperçu visage en gros plan via CharacterPreviewStudio.
    /// </summary>
    public class CharactersView : UIScreen, IBeginDragHandler, IEndDragHandler
    {
        [Header("Navigation")]
        [SerializeField] private Button backButton;
        [SerializeField] private Button prevButton;
        [SerializeField] private Button nextButton;
        [SerializeField] private Button faceZoomButton;

        [Header("Fiche personnage")]
        [SerializeField] private TMP_Text nameText;
        [SerializeField] private TMP_Text rarityText;
        [SerializeField] private Slider speedSlider;
        [SerializeField] private Slider magnetSlider;
        [SerializeField] private TMP_Text bonusText;
        [SerializeField] private Button actionButton;
        [SerializeField] private TMP_Text actionButtonText;

        [SerializeField] private float swipeThresholdPx = 55f;

        public event Action OnBackClicked;

        private CharacterCatalog _catalog;
        private CharacterPreviewStudio _studio;
        private int _index;
        private bool _closeupEnabled;
        private float _dragStartX;

        protected override void Awake()
        {
            base.Awake();
            if (backButton != null) backButton.onClick.AddListener(() => OnBackClicked?.Invoke());
            if (prevButton != null) prevButton.onClick.AddListener(() => Step(-1));
            if (nextButton != null) nextButton.onClick.AddListener(() => Step(1));
            if (actionButton != null) actionButton.onClick.AddListener(HandlePrimaryAction);
            if (faceZoomButton != null) faceZoomButton.onClick.AddListener(ToggleFaceCloseup);
        }

        public void Bind(CharacterCatalog catalog, CharacterPreviewStudio studio)
        {
            _catalog = catalog;
            _studio = studio;
            _closeupEnabled = false;
            if (_catalog != null && _catalog.characters.Count > 0)
            {
                string selectedId = SaveSystem.Instance != null ? SaveSystem.Instance.Data.selectedCharacterId : "";
                _index = Mathf.Max(0, _catalog.characters.FindIndex(c => c != null && c.id == selectedId));
                DisplayCurrent();
            }
        }

        public void OnBeginDrag(PointerEventData eventData) => _dragStartX = eventData.position.x;

        public void OnEndDrag(PointerEventData eventData)
        {
            float dx = eventData.position.x - _dragStartX;
            if (Mathf.Abs(dx) < swipeThresholdPx) return;
            Step(dx < 0 ? 1 : -1);
        }

        private void Step(int delta)
        {
            if (_catalog == null || _catalog.characters.Count == 0) return;
            GameEvents.RaiseButtonClickSfx();
            int count = _catalog.characters.Count;
            _index = (_index + delta + count) % count;
            DisplayCurrent();
        }

        private void ToggleFaceCloseup()
        {
            GameEvents.RaiseButtonClickSfx();
            _closeupEnabled = !_closeupEnabled;
            if (_studio != null) _studio.SetFaceCloseup(_closeupEnabled);
        }

        private void HandlePrimaryAction()
        {
            if (_catalog == null || SaveSystem.Instance == null) return;
            CharacterData c = _catalog.characters[_index];
            if (c == null) return;
            GameEvents.RaiseButtonClickSfx();

            if (c.IsUnlocked()) SaveSystem.Instance.SelectCharacter(c.id);
            else SaveSystem.Instance.TryUnlockCharacter(c.id, c.price);

            DisplayCurrent();
        }

        private void DisplayCurrent()
        {
            if (_catalog == null || _catalog.characters.Count == 0) return;
            CharacterData c = _catalog.characters[_index];
            if (c == null) return;

            if (_studio != null)
            {
                _studio.ShowCharacter(c);
                _studio.SetFaceCloseup(_closeupEnabled);
            }

            if (nameText != null) nameText.text = c.displayName;
            if (rarityText != null) rarityText.text = c.rarity.ToString().ToUpperInvariant();
            if (speedSlider != null) speedSlider.value = c.speedStat / 100f;
            if (magnetSlider != null) magnetSlider.value = c.magnetStat / 100f;
            if (bonusText != null) bonusText.text = $"x{c.scoreMultiplierBonus:0.00}";

            bool unlocked = c.IsUnlocked();
            bool selected = SaveSystem.Instance != null && SaveSystem.Instance.Data.selectedCharacterId == c.id;
            if (actionButtonText != null)
            {
                actionButtonText.text = selected ? "SÉLECTIONNÉ" : unlocked ? "SÉLECTIONNER" : $"ACHETER · {c.price}";
            }
            if (actionButton != null)
            {
                actionButton.interactable = !selected && (unlocked || (SaveSystem.Instance != null && SaveSystem.Instance.Data.coins >= c.price));
            }
        }
    }
}
