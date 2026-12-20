using System;
using System.Collections.Generic;
using UnityEngine;

namespace AtlasRush.Core
{
    [Serializable]
    public class MissionEntry
    {
        public string id;
        public MissionType type;
        public int target;
        public int progress;
        public bool completed;
        public bool singleRun;
        public string labelFr;
        public string labelEn;
        public string labelAr;

        public float NormalizedProgress => target > 0 ? Mathf.Clamp01((float)progress / target) : 0f;

        public string GetLocalizedLabel(AppLanguage lang)
        {
            return lang switch
            {
                AppLanguage.AR => labelAr,
                AppLanguage.EN => labelEn,
                _ => labelFr
            };
        }
    }

    [Serializable]
    public class MissionSeriesState
    {
        public int setIndex = 1;
        public int multiplier = 1;
        public int completedSets = 0;
        public List<MissionEntry> missions = new List<MissionEntry>(3);

        public const int MaxMultiplier = 30;

        public void EnsureInitialized()
        {
            if (setIndex < 1) setIndex = 1;
            if (multiplier < 1) multiplier = 1;
            if (missions == null || missions.Count != 3)
            {
                missions = MissionGenerator.GenerateSet(setIndex);
            }
        }

        public void StartRun()
        {
            EnsureInitialized();
            for (int i = 0; i < missions.Count; i++)
            {
                if (missions[i].singleRun && !missions[i].completed)
                {
                    missions[i].progress = 0;
                }
            }
            Record(MissionType.Runs, 1);
        }

        public bool Record(MissionType type, int amount)
        {
            if (amount <= 0) return false;
            EnsureInitialized();
            bool changed = false;
            bool anyCompleted = false;

            for (int i = 0; i < missions.Count; i++)
            {
                MissionEntry m = missions[i];
                if (m.completed || m.type != type) continue;
                int next = Mathf.Min(m.target, m.progress + amount);
                if (next != m.progress)
                {
                    m.progress = next;
                    changed = true;
                    if (m.progress >= m.target)
                    {
                        m.completed = true;
                        anyCompleted = true;
                        GameEvents.RaiseMissionCompleted(m);
                    }
                }
            }

            if (anyCompleted) CheckSetComplete();
            if (changed) GameEvents.RaiseMissionsChanged(this);
            return changed;
        }

        public bool RecordMax(MissionType type, int value)
        {
            EnsureInitialized();
            bool changed = false;
            bool anyCompleted = false;

            for (int i = 0; i < missions.Count; i++)
            {
                MissionEntry m = missions[i];
                if (m.completed || m.type != type) continue;
                if (value > m.progress)
                {
                    m.progress = Mathf.Min(m.target, value);
                    changed = true;
                    if (m.progress >= m.target)
                    {
                        m.completed = true;
                        anyCompleted = true;
                        GameEvents.RaiseMissionCompleted(m);
                    }
                }
            }

            if (anyCompleted) CheckSetComplete();
            if (changed) GameEvents.RaiseMissionsChanged(this);
            return changed;
        }

        private void CheckSetComplete()
        {
            for (int i = 0; i < missions.Count; i++)
            {
                if (!missions[i].completed) return;
            }
            completedSets++;
            setIndex++;
            multiplier = Mathf.Min(MaxMultiplier, multiplier + 1);
            missions = MissionGenerator.GenerateSet(setIndex);
            GameEvents.RaiseMissionSetCompleted(multiplier);
        }
    }

    public static class MissionGenerator
    {
        private static readonly MissionType[] AllTypes =
        {
            MissionType.Coins,
            MissionType.Distance,
            MissionType.Jumps,
            MissionType.Rolls,
            MissionType.LaneChanges,
            MissionType.PowerUps,
            MissionType.Score,
            MissionType.NearMiss,
            MissionType.Runs
        };

        public static List<MissionEntry> GenerateSet(int setIndex)
        {
            System.Random rng = new System.Random(setIndex * 7919 + Environment.TickCount);
            float scale = 1f + Mathf.Max(0, setIndex - 1) * 0.35f;

            // Mélanger les 9 types et en prendre 3 distincts
            List<MissionType> pool = new List<MissionType>(AllTypes);
            for (int i = pool.Count - 1; i > 0; i--)
            {
                int j = rng.Next(i + 1);
                MissionType tmp = pool[i];
                pool[i] = pool[j];
                pool[j] = tmp;
            }

            List<MissionEntry> result = new List<MissionEntry>(3);
            for (int i = 0; i < 3; i++)
            {
                MissionType t = pool[i];
                bool singleRun = t == MissionType.Score || (t != MissionType.Runs && t != MissionType.PowerUps && rng.NextDouble() < 0.45);
                int target = ComputeTarget(t, scale, singleRun);
                result.Add(CreateEntry($"m_{setIndex}_{i}_{t}", t, target, singleRun));
            }
            return result;
        }

        private static int ComputeTarget(MissionType type, float scale, bool singleRun)
        {
            float factor = singleRun ? 0.8f : 1f;
            return type switch
            {
                MissionType.Coins => Mathf.Max(10, Mathf.RoundToInt(40f * scale * factor / 5f) * 5),
                MissionType.Distance => Mathf.Max(150, Mathf.RoundToInt(350f * scale * factor / 50f) * 50),
                MissionType.Jumps => Mathf.Max(3, Mathf.RoundToInt(10f * scale * factor)),
                MissionType.Rolls => Mathf.Max(3, Mathf.RoundToInt(8f * scale * factor)),
                MissionType.LaneChanges => Mathf.Max(5, Mathf.RoundToInt(20f * scale * factor / 5f) * 5),
                MissionType.PowerUps => Mathf.Max(1, Mathf.RoundToInt(2f * scale)),
                MissionType.Score => Mathf.Max(500, Mathf.RoundToInt(1200f * scale / 250f) * 250),
                MissionType.NearMiss => Mathf.Max(2, Mathf.RoundToInt(4f * scale * factor)),
                MissionType.Runs => Mathf.Max(2, Mathf.RoundToInt(2f * scale)),
                _ => 10
            };
        }

        private static MissionEntry CreateEntry(string id, MissionType type, int target, bool singleRun)
        {
            string fr, en, ar;
            switch (type)
            {
                case MissionType.Coins:
                    fr = singleRun ? $"Ramasser {target} pièces en 1 course" : $"Ramasser {target} pièces au total";
                    en = singleRun ? $"Collect {target} coins in 1 run" : $"Collect {target} coins total";
                    ar = singleRun ? $"اجمع {target} عملة في جولة" : $"اجمع {target} عملة إجمالاً";
                    break;
                case MissionType.Distance:
                    fr = singleRun ? $"Parcourir {target}m en 1 course" : $"Parcourir {target}m au total";
                    en = singleRun ? $"Run {target}m in 1 run" : $"Run {target}m total";
                    ar = singleRun ? $"اقطع {target}م في جولة" : $"اقطع {target}م إجمالاً";
                    break;
                case MissionType.Jumps:
                    fr = singleRun ? $"Faire {target} sauts en 1 course" : $"Faire {target} sauts";
                    en = singleRun ? $"Jump {target} times in 1 run" : $"Jump {target} times";
                    ar = singleRun ? $"اقفز {target} مرة في جولة" : $"اقفز {target} مرة";
                    break;
                case MissionType.Rolls:
                    fr = singleRun ? $"Faire {target} roulades en 1 course" : $"Faire {target} roulades";
                    en = singleRun ? $"Roll {target} times in 1 run" : $"Roll {target} times";
                    ar = singleRun ? $"تدحرج {target} مرة في جولة" : $"تدحرج {target} مرة";
                    break;
                case MissionType.LaneChanges:
                    fr = singleRun ? $"Changer {target}× de voie (1 course)" : $"Changer {target}× de voie";
                    en = singleRun ? $"Switch lanes {target}× (1 run)" : $"Switch lanes {target}×";
                    ar = singleRun ? $"بدّل المسار {target}× في جولة" : $"بدّل المسار {target}×";
                    break;
                case MissionType.PowerUps:
                    fr = $"Attraper {target} bonus";
                    en = $"Pick up {target} power-ups";
                    ar = $"التقط {target} قوى خارقة";
                    break;
                case MissionType.Score:
                    fr = $"Atteindre {target} pts";
                    en = $"Reach {target} pts";
                    ar = $"حقق {target} نقطة";
                    break;
                case MissionType.NearMiss:
                    fr = singleRun ? $"{target} frôlements en 1 course" : $"{target} frôlements";
                    en = singleRun ? $"{target} near-misses in 1 run" : $"{target} near-misses";
                    ar = singleRun ? $"{target} تفادٍ قريب في جولة" : $"{target} تفادٍ قريب";
                    break;
                default:
                    fr = $"Jouer {target} courses";
                    en = $"Play {target} runs";
                    ar = $"العب {target} جولات";
                    break;
            }

            return new MissionEntry
            {
                id = id,
                type = type,
                target = target,
                progress = 0,
                completed = false,
                singleRun = singleRun,
                labelFr = fr,
                labelEn = en,
                labelAr = ar
            };
        }
    }
}
