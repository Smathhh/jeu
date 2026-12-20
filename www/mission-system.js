// ==================== ATLAS RUSH 3D : MISSION SYSTEM COMPLET (SÉRIES DE 3 + MULTIPLICATEUR) ====================
(function (root) {
  "use strict";

  const STORAGE_KEY = "kalimaplay_atlas_missions_v1";
  const MAX_MULTIPLIER = 30;

  // 9 types de missions : pièces, distance, sauts, roulades, changements de voie, power-ups, score, near-miss, parties cumulées
  const MISSION_TEMPLATES = [
    {
      type: "coins", base: 35, singleRunChance: 0.45,
      fr: (n, s) => s ? `Ramasse ${n} pièces en 1 course` : `Ramasse ${n} pièces au total`,
      ar: (n, s) => s ? `اجمع ${n} عملة في جولة واحدة` : `اجمع ${n} عملة إجمالاً`,
      en: (n, s) => s ? `Collect ${n} coins in 1 run` : `Collect ${n} coins total`
    },
    {
      type: "distance", base: 320, singleRunChance: 0.4,
      fr: (n, s) => s ? `Parcours ${n}m en 1 course` : `Parcours ${n}m au total`,
      ar: (n, s) => s ? `اقطع ${n}م في جولة واحدة` : `اقطع ${n}م إجمالاً`,
      en: (n, s) => s ? `Run ${n}m in 1 run` : `Run ${n}m total`
    },
    {
      type: "jumps", base: 10, singleRunChance: 0.5,
      fr: (n, s) => s ? `Fais ${n} sauts en 1 course` : `Fais ${n} sauts au total`,
      ar: (n, s) => s ? `اقفز ${n} مرة في جولة واحدة` : `اقفز ${n} مرة إجمالاً`,
      en: (n, s) => s ? `Jump ${n} times in 1 run` : `Jump ${n} times total`
    },
    {
      type: "rolls", base: 8, singleRunChance: 0.5,
      fr: (n, s) => s ? `Fais ${n} roulades en 1 course` : `Fais ${n} roulades au total`,
      ar: (n, s) => s ? `تدحرج ${n} مرة في جولة واحدة` : `تدحرج ${n} مرة إجمالاً`,
      en: (n, s) => s ? `Roll ${n} times in 1 run` : `Roll ${n} times total`
    },
    {
      type: "lane_changes", base: 20, singleRunChance: 0.45,
      fr: (n, s) => s ? `Change ${n} fois de voie en 1 course` : `Change ${n} fois de voie`,
      ar: (n, s) => s ? `بدّل المسار ${n} مرة في جولة` : `بدّل المسار ${n} مرة`,
      en: (n, s) => s ? `Switch lanes ${n}× in 1 run` : `Switch lanes ${n}× total`
    },
    {
      type: "powerups", base: 2, singleRunChance: 0.0,
      fr: (n) => `Attrape ${n} power-ups`,
      ar: (n) => `التقط ${n} قوى خارقة`,
      en: (n) => `Pick up ${n} power-ups`
    },
    {
      type: "score", base: 1200, singleRunChance: 1.0,
      fr: (n) => `Atteins ${n} pts en 1 course`,
      ar: (n) => `حقق ${n} نقطة في جولة`,
      en: (n) => `Score ${n} pts in 1 run`
    },
    {
      type: "near_miss", base: 4, singleRunChance: 0.35,
      fr: (n, s) => s ? `Réussis ${n} frôlements en 1 course` : `Réussis ${n} frôlements (near-miss)`,
      ar: (n, s) => s ? `تفادَ عن قرب ${n} مرات في جولة` : `تفادَ عن قرب ${n} مرات`,
      en: (n, s) => s ? `Get ${n} near-misses in 1 run` : `Get ${n} near-misses total`
    },
    {
      type: "runs", base: 2, singleRunChance: 0.0,
      fr: (n) => `Joue ${n} courses`,
      ar: (n) => `العب ${n} جولات`,
      en: (n) => `Play ${n} runs`
    }
  ];

  function roundNice(val, type) {
    if (type === "score") return Math.max(500, Math.round(val / 250) * 250);
    if (type === "distance") return Math.max(150, Math.round(val / 50) * 50);
    if (type === "coins" || type === "lane_changes") return Math.max(5, Math.round(val / 5) * 5);
    return Math.max(1, Math.round(val));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function generateSet(setIndex) {
    const scale = 1 + (Math.max(1, setIndex) - 1) * 0.35;
    // Garantir 3 types DISTINCTS répartis sur des familles variées
    const pool = shuffle(MISSION_TEMPLATES).slice(0, 3);
    return pool.map((tpl, idx) => {
      const singleRun = tpl.singleRunChance >= 1
        ? true
        : tpl.singleRunChance <= 0
          ? false
          : Math.random() < tpl.singleRunChance;
      const raw = tpl.base * scale * (singleRun ? 0.8 : 1.0);
      const target = roundNice(raw, tpl.type);
      return {
        id: `m_${setIndex}_${idx}_${tpl.type}`,
        type: tpl.type,
        target,
        progress: 0,
        completed: false,
        singleRun,
        labelFr: tpl.fr(target, singleRun),
        labelAr: tpl.ar(target, singleRun),
        labelEn: tpl.en(target, singleRun)
      };
    });
  }

  class MissionSystem {
    constructor(options = {}) {
      this.onSave = options.onSave || null;
      this.onMissionComplete = options.onMissionComplete || null;
      this.onSetComplete = options.onSetComplete || null;
      this.state = {
        setIndex: 1,
        multiplier: 1,
        completedSets: 0,
        missions: generateSet(1)
      };
    }

    getState() {
      return this.state;
    }

    getMultiplier() {
      return this.state.multiplier || 1;
    }

    serialize() {
      return JSON.parse(JSON.stringify(this.state));
    }

    hydrate(raw) {
      if (!raw || typeof raw !== "object") return false;
      const validMissions = Array.isArray(raw.missions) && raw.missions.length === 3;
      this.state = {
        setIndex: Math.max(1, parseInt(raw.setIndex, 10) || 1),
        multiplier: Math.min(MAX_MULTIPLIER, Math.max(1, parseInt(raw.multiplier, 10) || 1)),
        completedSets: Math.max(0, parseInt(raw.completedSets, 10) || 0),
        missions: validMissions ? raw.missions.map((m) => ({ ...m })) : generateSet(1)
      };
      return true;
    }

    _persist() {
      if (typeof this.onSave === "function") {
        this.onSave(this.serialize());
      }
    }

    startRun() {
      // Réinitialiser uniquement les missions non validées de type "en 1 course"
      for (const m of this.state.missions) {
        if (m.singleRun && !m.completed) {
          m.progress = 0;
        }
      }
      this.record("runs", 1);
      this._persist();
    }

    _checkCompletion(newlyCompleted) {
      newlyCompleted.forEach((m) => {
        if (typeof this.onMissionComplete === "function") {
          this.onMissionComplete(m);
        }
      });

      if (this.state.missions.every((m) => m.completed)) {
        const completedSetIndex = this.state.setIndex;
        this.state.completedSets += 1;
        this.state.setIndex += 1;
        this.state.multiplier = Math.min(MAX_MULTIPLIER, this.state.multiplier + 1);
        this.state.missions = generateSet(this.state.setIndex);
        this._persist();
        if (typeof this.onSetComplete === "function") {
          this.onSetComplete({
            completedSetIndex,
            newMultiplier: this.state.multiplier,
            nextSetIndex: this.state.setIndex
          });
        }
        return true;
      }
      if (newlyCompleted.length > 0) this._persist();
      return false;
    }

    record(type, amount = 1) {
      if (amount <= 0) return false;
      const newlyCompleted = [];
      let changed = false;
      for (const m of this.state.missions) {
        if (m.completed || m.type !== type) continue;
        const prev = m.progress;
        m.progress = Math.min(m.target, m.progress + amount);
        if (m.progress !== prev) changed = true;
        if (m.progress >= m.target) {
          m.completed = true;
          newlyCompleted.push(m);
        }
      }
      if (newlyCompleted.length > 0) return this._checkCompletion(newlyCompleted);
      if (changed) this._persist();
      return false;
    }

    recordMax(type, value) {
      const newlyCompleted = [];
      let changed = false;
      for (const m of this.state.missions) {
        if (m.completed || m.type !== type) continue;
        if (value > m.progress) {
          m.progress = Math.min(m.target, Math.floor(value));
          changed = true;
          if (m.progress >= m.target) {
            m.completed = true;
            newlyCompleted.push(m);
          }
        }
      }
      if (newlyCompleted.length > 0) return this._checkCompletion(newlyCompleted);
      if (changed) this._persist();
      return false;
    }
  }

  // Export Node.js pour tests unitaires
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MissionSystem, generateSet, MISSION_TEMPLATES };
  }

  // Instance navigateur persistante (localStorage + Cloud Sync)
  if (typeof window !== "undefined") {
    const instance = new MissionSystem({
      onSave: (snapshot) => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
        } catch (_) {}
        if (window.KalimaCloud && window.KalimaCloud.updateProgress) {
          window.KalimaCloud.updateProgress((p) => {
            p.missionState = snapshot;
          });
        }
      }
    });

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) instance.hydrate(JSON.parse(raw));
    } catch (_) {}

    window.AtlasMissions = instance;
    window.MissionSystemClass = MissionSystem;
  }
})(typeof window !== "undefined" ? window : globalThis);
