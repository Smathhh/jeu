using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;
using TMPro;
using AtlasRush.Core;
using AtlasRush.Characters;

namespace AtlasRush.UI
{
    /// <summary>
    /// Orchestrateur central de l'UI (pile d'écrans, HUD permanent, SFX boutons, chargement async).
    /// </summary>
    public class UIManager : MonoBehaviour
    {
        [Header("Écrans")]
        [SerializeField] private MainMenuView mainMenuView;
        [SerializeField] private CharactersView charactersView;
        [SerializeField] private MissionsView missionsView;
        [SerializeField] private UIScreen shopView;
        [SerializeField] private SettingsView settingsView;
        [SerializeField] private LoadingScreenView loadingView;

        [Header("HUD Permanent")]
        [SerializeField] private TMP_Text coinsText;
        [SerializeField] private TMP_Text keysText;
        [SerializeField] private TMP_Text bestScoreText;
        [SerializeField] private TMP_Text multiplierText;

        [Header("Données & Studio 3D")]
        [SerializeField] private CharacterCatalog catalog;
        [SerializeField] private CharacterPreviewStudio previewStudio;
        [SerializeField] private string gameplaySceneName = "Gameplay";

        [Header("Audio Feedback")]
        [SerializeField] private AudioSource sfxSource;
        [SerializeField] private AudioClip buttonClickClip;

        private readonly Stack<UIScreen> _stack = new Stack<UIScreen>();

        private void OnEnable()
        {
            GameEvents.OnCurrencyChanged += HandleCurrencyChanged;
            GameEvents.OnSaveLoaded += HandleSaveLoaded;
            GameEvents.OnMissionSetCompleted += HandleMultiplierChanged;
            GameEvents.OnButtonClickSfx += PlayClickSfx;
            GameEvents.OnPlayRequested += StartGameplay;

            if (mainMenuView != null)
            {
                mainMenuView.OnPlayClicked += StartGameplay;
                mainMenuView.OnCharactersClicked += OpenCharacters;
                mainMenuView.OnMissionsClicked += OpenMissions;
                mainMenuView.OnShopClicked += OpenShop;
                mainMenuView.OnSettingsClicked += OpenSettings;
            }
            if (charactersView != null) charactersView.OnBackClicked += Pop;
            if (missionsView != null) missionsView.OnBackClicked += Pop;
            if (settingsView != null) settingsView.OnBackClicked += Pop;
        }

        private void OnDisable()
        {
            GameEvents.OnCurrencyChanged -= HandleCurrencyChanged;
            GameEvents.OnSaveLoaded -= HandleSaveLoaded;
            GameEvents.OnMissionSetCompleted -= HandleMultiplierChanged;
            GameEvents.OnButtonClickSfx -= PlayClickSfx;
            GameEvents.OnPlayRequested -= StartGameplay;

            if (mainMenuView != null)
            {
                mainMenuView.OnPlayClicked -= StartGameplay;
                mainMenuView.OnCharactersClicked -= OpenCharacters;
                mainMenuView.OnMissionsClicked -= OpenMissions;
                mainMenuView.OnShopClicked -= OpenShop;
                mainMenuView.OnSettingsClicked -= OpenSettings;
            }
            if (charactersView != null) charactersView.OnBackClicked -= Pop;
            if (missionsView != null) missionsView.OnBackClicked -= Pop;
            if (settingsView != null) settingsView.OnBackClicked -= Pop;
        }

        private void Start()
        {
            HideAllInstant();
            ShowRoot(mainMenuView);
            if (SaveSystem.Instance != null) RefreshHud(SaveSystem.Instance.Data);
            if (previewStudio != null && catalog != null && SaveSystem.Instance != null)
            {
                previewStudio.ShowCharacter(catalog.GetById(SaveSystem.Instance.Data.selectedCharacterId));
            }
        }

        private void HideAllInstant()
        {
            if (mainMenuView != null) mainMenuView.Hide(true);
            if (charactersView != null) charactersView.Hide(true);
            if (missionsView != null) missionsView.Hide(true);
            if (shopView != null) shopView.Hide(true);
            if (settingsView != null) settingsView.Hide(true);
            if (loadingView != null) loadingView.Hide(true);
        }

        public void ShowRoot(UIScreen screen)
        {
            _stack.Clear();
            if (screen == null) return;
            _stack.Push(screen);
            screen.Show(false);
            if (previewStudio != null) previewStudio.SetFaceCloseup(false);
        }

        public void Push(UIScreen screen)
        {
            if (screen == null) return;
            PlayClickSfx();
            if (_stack.Count > 0) _stack.Peek().Hide(false);
            _stack.Push(screen);
            screen.Show(false);
        }

        public void Pop()
        {
            if (_stack.Count <= 1) return;
            PlayClickSfx();
            UIScreen current = _stack.Pop();
            current.Hide(false);
            _stack.Peek().Show(false);
            if (previewStudio != null && _stack.Peek() == mainMenuView)
            {
                previewStudio.SetFaceCloseup(false);
                if (catalog != null && SaveSystem.Instance != null)
                {
                    previewStudio.ShowCharacter(catalog.GetById(SaveSystem.Instance.Data.selectedCharacterId));
                }
            }
        }

        public void OpenCharacters()
        {
            if (charactersView != null)
            {
                charactersView.Bind(catalog, previewStudio);
                Push(charactersView);
            }
        }

        public void OpenMissions()
        {
            if (missionsView != null)
            {
                missionsView.Refresh();
                Push(missionsView);
            }
        }

        public void OpenShop() => Push(shopView);
        public void OpenSettings() => Push(settingsView);

        public void StartGameplay()
        {
            PlayClickSfx();
            StartCoroutine(LoadSceneAsyncRoutine(gameplaySceneName));
        }

        private IEnumerator LoadSceneAsyncRoutine(string sceneName)
        {
            if (loadingView != null)
            {
                loadingView.Show(false);
                loadingView.SetProgress(0f);
            }
            AsyncOperation op = SceneManager.LoadSceneAsync(sceneName);
            if (op == null) yield break;
            op.allowSceneActivation = false;

            while (op.progress < 0.9f)
            {
                if (loadingView != null) loadingView.SetProgress(op.progress / 0.9f);
                yield return null;
            }
            if (loadingView != null) loadingView.SetProgress(1f);
            yield return new WaitForSecondsRealtime(0.25f);
            op.allowSceneActivation = true;
        }

        private void HandleSaveLoaded(SaveData data) => RefreshHud(data);
        private void HandleCurrencyChanged(int coins, int keys)
        {
            if (coinsText != null) coinsText.text = coins.ToString("N0");
            if (keysText != null) keysText.text = keys.ToString();
        }
        private void HandleMultiplierChanged(int newMult)
        {
            if (multiplierText != null) multiplierText.text = $"x{newMult}";
        }

        private void RefreshHud(SaveData data)
        {
            if (coinsText != null) coinsText.text = data.coins.ToString("N0");
            if (keysText != null) keysText.text = data.keys.ToString();
            if (bestScoreText != null) bestScoreText.text = data.bestScore.ToString("N0");
            if (multiplierText != null && data.missions != null)
            {
                multiplierText.text = $"Nv.{data.playerLevel} · x{data.missions.multiplier}";
            }
        }

        public void PlayClickSfx()
        {
            if (SaveSystem.Instance != null && !SaveSystem.Instance.Data.settings.soundEnabled) return;
            if (sfxSource != null && buttonClickClip != null)
            {
                sfxSource.PlayOneShot(buttonClickClip);
            }
        }
    }
}
