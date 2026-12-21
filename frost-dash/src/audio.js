// ==================== FROST DASH — PROCEDURAL AUDIO & HAPTICS ====================
(function () {
  "use strict";

  let ctx = null;
  let muted = false;
  let coinStreak = 0;
  let lastCoinAt = 0;
  let lastHapticAt = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function haptic(kind) {
    try {
      const now = Date.now();
      if ((kind === "light" || kind === "selection") && now - lastHapticAt < 45) return;
      lastHapticAt = now;
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nativeHaptics) {
        window.webkit.messageHandlers.nativeHaptics.postMessage(kind);
        return;
      }
      if (navigator.vibrate) {
        const p = kind === "error" ? [28, 30, 40] : kind === "success" ? [14, 24, 18] : kind === "medium" ? 18 : 8;
        navigator.vibrate(p);
      }
    } catch (_) {}
  }

  function tone(type, f0, f1, dur, gainPeak) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    g.gain.setValueAtTime(gainPeak, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  const AudioAPI = {
    setMuted(v) { muted = Boolean(v); },
    isMuted() { return muted; },
    unlock() { ensureCtx(); },
    haptic,
    play(sfx) {
      if (sfx === "coin") {
        haptic("light");
        const now = performance.now();
        if (now - lastCoinAt < 550) coinStreak = Math.min(8, coinStreak + 1);
        else coinStreak = 0;
        lastCoinAt = now;
        const mult = 1 + coinStreak * 0.06;
        tone("triangle", 880 * mult, 1380 * mult, 0.11, 0.07);
      } else if (sfx === "lane") {
        haptic("selection");
        tone("sine", 340, 480, 0.06, 0.035);
      } else if (sfx === "jump") {
        haptic("light");
        tone("sine", 260, 620, 0.14, 0.06);
      } else if (sfx === "roll") {
        haptic("light");
        tone("sawtooth", 210, 90, 0.12, 0.035);
      } else if (sfx === "near") {
        haptic("medium");
        tone("sine", 780, 1280, 0.13, 0.06);
      } else if (sfx === "power") {
        haptic("success");
        tone("triangle", 440, 1120, 0.22, 0.08);
      } else if (sfx === "stumble") {
        haptic("medium");
        tone("sawtooth", 190, 75, 0.18, 0.08);
      } else if (sfx === "crash") {
        haptic("error");
        tone("sawtooth", 160, 52, 0.28, 0.1);
      } else if (sfx === "win") {
        haptic("success");
        tone("triangle", 523, 784, 0.18, 0.08);
        setTimeout(() => tone("triangle", 784, 1046, 0.28, 0.09), 110);
      } else if (sfx === "spin") {
        haptic("selection");
        tone("sine", 420, 740, 0.12, 0.045);
      }
    }
  };

  window.FrostDashAudio = AudioAPI;
})();
