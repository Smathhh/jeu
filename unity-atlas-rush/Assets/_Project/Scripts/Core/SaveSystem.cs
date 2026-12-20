using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace AtlasRush.Core
{
    [Serializable]
    public class SettingsData
    {
        public bool soundEnabled = true;
        public bool musicEnabled = true;
        public bool vibrationEnabled = true;
        public QualityPreset quality = QualityPreset.Medium;
        public AppLanguage language = AppLanguage.FR;
    }

    [Serializable]
    public class SaveData
    {
        public string selectedCharacterId = "char_00_kimo";
        public List<string> unlockedCharacterIds = new List<string> { "char_00_kimo", "char_01_nora" };
        public int coins = 500;
        public int keys = 3;
        public int bestScore = 0;
        public int playerLevel = 1;
        public SettingsData settings = new SettingsData();
        public MissionSeriesState missions = new MissionSeriesState();
    }

    /// <summary>
    /// Sauvegarde JSON atomique dans Application.persistentDataPath (sans dépendance payante).
    /// </summary>
    [DefaultExecutionOrder(-100)]
    public class SaveSystem : MonoBehaviour
    {
        public static SaveSystem Instance { get; private set; }

        [SerializeField] private string fileName = "atlas_rush_save.json";

        private string _savePath;
        private string _tempPath;
        private SaveData _data;

        public SaveData Data
        {
            get
            {
                if (_data == null) Load();
                return _data;
            }
        }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
            _savePath = Path.Combine(Application.persistentDataPath, fileName);
            _tempPath = _savePath + ".tmp";
            Load();
            ApplyQualityPreset(_data.settings.quality);
        }

        public void Load()
        {
            if (string.IsNullOrEmpty(_savePath))
            {
                _savePath = Path.Combine(Application.persistentDataPath, fileName);
                _tempPath = _savePath + ".tmp";
            }

            if (File.Exists(_savePath))
            {
                try
                {
                    string json = File.ReadAllText(_savePath);
                    _data = JsonUtility.FromJson<SaveData>(json);
                }
                catch (Exception e)
                {
                    Debug.LogWarning($"[SaveSystem] Erreur lecture JSON, réinitialisation : {e.Message}");
                    _data = new SaveData();
                }
            }
            else
            {
                _data = new SaveData();
            }

            if (_data.unlockedCharacterIds == null) _data.unlockedCharacterIds = new List<string>();
            if (_data.unlockedCharacterIds.Count == 0) _data.unlockedCharacterIds.Add("char_00_kimo");
            if (_data.settings == null) _data.settings = new SettingsData();
            if (_data.missions == null) _data.missions = new MissionSeriesState();
            _data.missions.EnsureInitialized();

            GameEvents.RaiseSaveLoaded(_data);
            GameEvents.RaiseCurrencyChanged(_data.coins, _data.keys);
            GameEvents.RaiseMissionsChanged(_data.missions);
            GameEvents.RaiseSettingsChanged(_data.settings);
        }

        public void Save()
        {
            if (_data == null) return;
            try
            {
                string json = JsonUtility.ToJson(_data, true);
                File.WriteAllText(_tempPath, json);
                if (File.Exists(_savePath)) File.Delete(_savePath);
                File.Move(_tempPath, _savePath);
            }
            catch (Exception e)
            {
                Debug.LogError($"[SaveSystem] Erreur écriture JSON : {e.Message}");
            }
        }

        public bool IsCharacterUnlocked(string id)
        {
            return !string.IsNullOrEmpty(id) && Data.unlockedCharacterIds.Contains(id);
        }

        public bool SelectCharacter(string id)
        {
            if (!IsCharacterUnlocked(id)) return false;
            Data.selectedCharacterId = id;
            Save();
            GameEvents.RaiseCharacterSelected(id);
            return true;
        }

        public bool TryUnlockCharacter(string id, int price)
        {
            if (IsCharacterUnlocked(id)) return SelectCharacter(id);
            if (Data.coins < price) return false;
            Data.coins -= price;
            Data.unlockedCharacterIds.Add(id);
            Data.selectedCharacterId = id;
            Save();
            GameEvents.RaiseCurrencyChanged(Data.coins, Data.keys);
            GameEvents.RaiseCharacterUnlocked(id);
            GameEvents.RaiseCharacterSelected(id);
            return true;
        }

        public void AddCoins(int amount)
        {
            if (amount <= 0) return;
            Data.coins += amount;
            Save();
            GameEvents.RaiseCurrencyChanged(Data.coins, Data.keys);
        }

        public void AddKeys(int amount)
        {
            if (amount <= 0) return;
            Data.keys += amount;
            Save();
            GameEvents.RaiseCurrencyChanged(Data.coins, Data.keys);
        }

        public void RecordBestScore(int score)
        {
            if (score > Data.bestScore)
            {
                Data.bestScore = score;
                Data.playerLevel = Mathf.Max(1, 1 + Data.bestScore / 2500);
                Save();
            }
        }

        public void UpdateSettings(Action<SettingsData> mutator)
        {
            mutator?.Invoke(Data.settings);
            ApplyQualityPreset(Data.settings.quality);
            Save();
            GameEvents.RaiseSettingsChanged(Data.settings);
        }

        private static void ApplyQualityPreset(QualityPreset preset)
        {
            int targetLevel = Mathf.Clamp((int)preset, 0, Mathf.Max(0, QualitySettings.names.Length - 1));
            QualitySettings.SetQualityLevel(targetLevel, true);
            Application.targetFrameRate = 60;
        }
    }
}
