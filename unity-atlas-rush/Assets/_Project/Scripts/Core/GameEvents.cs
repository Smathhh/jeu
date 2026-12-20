using System;

namespace AtlasRush.Core
{
    /// <summary>
    /// Bus d'événements C# découplant la logique, la sauvegarde et les vues UI (aucune logique dans les vues).
    /// </summary>
    public static class GameEvents
    {
        public static event Action<SaveData> OnSaveLoaded;
        public static event Action<int, int> OnCurrencyChanged; // coins, keys
        public static event Action<string> OnCharacterSelected;
        public static event Action<string> OnCharacterUnlocked;
        public static event Action<MissionSeriesState> OnMissionsChanged;
        public static event Action<MissionEntry> OnMissionCompleted;
        public static event Action<int> OnMissionSetCompleted; // newMultiplier
        public static event Action<SettingsData> OnSettingsChanged;
        public static event Action OnButtonClickSfx;
        public static event Action OnPlayRequested;

        public static void RaiseSaveLoaded(SaveData data) => OnSaveLoaded?.Invoke(data);
        public static void RaiseCurrencyChanged(int coins, int keys) => OnCurrencyChanged?.Invoke(coins, keys);
        public static void RaiseCharacterSelected(string id) => OnCharacterSelected?.Invoke(id);
        public static void RaiseCharacterUnlocked(string id) => OnCharacterUnlocked?.Invoke(id);
        public static void RaiseMissionsChanged(MissionSeriesState state) => OnMissionsChanged?.Invoke(state);
        public static void RaiseMissionCompleted(MissionEntry entry) => OnMissionCompleted?.Invoke(entry);
        public static void RaiseMissionSetCompleted(int mult) => OnMissionSetCompleted?.Invoke(mult);
        public static void RaiseSettingsChanged(SettingsData settings) => OnSettingsChanged?.Invoke(settings);
        public static void RaiseButtonClickSfx() => OnButtonClickSfx?.Invoke();
        public static void RaisePlayRequested() => OnPlayRequested?.Invoke();
    }
}
