using System;
using System.IO;
using UnityEngine;

namespace KinetixDash.Core
{
    /// <summary>
    /// Données persistantes minimales de la Phase 1 (extensibles en Phase 5).
    /// </summary>
    [Serializable]
    public sealed class Phase1SaveData
    {
        public float bestDistance;
        /// <summary>-1 = détection automatique, 0 = Low, 1 = Medium, 2 = High.</summary>
        public int qualityTierOverride = -1;
        public long lastSavedUtcTicks;
    }

    /// <summary>
    /// Contrat de sauvegarde locale mobile.
    /// Permet de sauvegarder proprement lors de OnApplicationPause / OnApplicationFocus / GameOver.
    /// </summary>
    public interface ISaveService
    {
        Phase1SaveData Data { get; }
        void Load();
        void Save();
        void RecordBestDistance(float distance);
        void SetQualityOverride(int tierOrAuto);
    }

    /// <summary>
    /// Implémentation JSON locale avec écriture atomique (*.tmp puis remplacement)
    /// pour éviter toute corruption si l'OS mobile tue l'application en arrière-plan.
    /// </summary>
    public sealed class LocalMobileSaveService : ISaveService
    {
        private const string FileName = "kinetix_phase1_save.json";

        private readonly string _filePath;
        private readonly string _tempPath;
        private Phase1SaveData _data = new Phase1SaveData();

        public Phase1SaveData Data => _data;

        public LocalMobileSaveService(string customDirectory = null)
        {
            string dir = string.IsNullOrEmpty(customDirectory) ? Application.persistentDataPath : customDirectory;
            _filePath = Path.Combine(dir, FileName);
            _tempPath = _filePath + ".tmp";
        }

        public void Load()
        {
            try
            {
                if (!File.Exists(_filePath))
                {
                    _data = new Phase1SaveData();
                    return;
                }

                string json = File.ReadAllText(_filePath);
                if (string.IsNullOrWhiteSpace(json))
                {
                    _data = new Phase1SaveData();
                    return;
                }

                Phase1SaveData loaded = JsonUtility.FromJson<Phase1SaveData>(json);
                _data = loaded ?? new Phase1SaveData();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[KinetixDash] Échec du chargement de sauvegarde locale : {ex.Message}");
                _data = new Phase1SaveData();
            }
        }

        public void Save()
        {
            try
            {
                string dir = Path.GetDirectoryName(_filePath);
                if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
                {
                    Directory.CreateDirectory(dir);
                }

                _data.lastSavedUtcTicks = DateTime.UtcNow.Ticks;
                string json = JsonUtility.ToJson(_data, prettyPrint: false);

                File.WriteAllText(_tempPath, json);
                if (File.Exists(_filePath))
                {
                    File.Delete(_filePath);
                }

                File.Move(_tempPath, _filePath);
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[KinetixDash] Échec de la sauvegarde locale : {ex.Message}");
            }
        }

        public void RecordBestDistance(float distance)
        {
            if (distance > _data.bestDistance)
            {
                _data.bestDistance = distance;
            }
        }

        public void SetQualityOverride(int tierOrAuto)
        {
            _data.qualityTierOverride = Mathf.Clamp(tierOrAuto, -1, (int)QualityTier.High);
        }
    }
}
