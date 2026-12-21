// ==================== FROST DASH — TOUCH SWIPE + 120ms BUFFER + KEYBOARD ====================
(function () {
  "use strict";

  const CFG = window.FrostDashConfig;

  function createInput(callbacks) {
    let bufferedAction = null;
    let bufferExpireAt = 0;

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let swipeFired = false;

    const MIN_SWIPE_PX = 24;

    function queue(action) {
      const handled = callbacks.onAction && callbacks.onAction(action);
      if (!handled) {
        bufferedAction = action;
        bufferExpireAt = performance.now() + CFG.INPUT_BUFFER_MS;
      } else {
        bufferedAction = null;
      }
    }

    function flushBuffer() {
      if (!bufferedAction) return;
      if (performance.now() > bufferExpireAt) {
        bufferedAction = null;
        return;
      }
      const handled = callbacks.onAction && callbacks.onAction(bufferedAction);
      if (handled) bufferedAction = null;
    }

    function onTouchStart(e) {
      if (e.target.closest("button, a, .fd-interactive")) return;
      if (!e.touches || !e.touches.length) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartTime = performance.now();
      swipeFired = false;
    }

    function onTouchMove(e) {
      if (e.target.closest("button, a, .fd-interactive")) return;
      if (!e.touches || !e.touches.length || swipeFired) return;
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (Math.max(absX, absY) < MIN_SWIPE_PX) return;
      swipeFired = true;
      if (absX > absY) {
        queue(dx < 0 ? "left" : "right");
      } else {
        queue(dy < 0 ? "up" : "down");
      }
    }

    function onTouchEnd(e) {
      if (e.target.closest("button, a, .fd-interactive")) return;
      if (!swipeFired && performance.now() - touchStartTime < 260) {
        if (callbacks.onTap) callbacks.onTap();
      }
      swipeFired = false;
    }

    function onKeyDown(e) {
      if (e.repeat) return;
      const k = e.key;
      if (k === "ArrowLeft" || k === "a" || k === "A") { e.preventDefault(); queue("left"); }
      else if (k === "ArrowRight" || k === "d" || k === "D") { e.preventDefault(); queue("right"); }
      else if (k === "ArrowUp" || k === "w" || k === "W" || k === " ") { e.preventDefault(); queue("up"); }
      else if (k === "ArrowDown" || k === "s" || k === "S") { e.preventDefault(); queue("down"); }
      else if (k === "Escape" || k === "p" || k === "P") { e.preventDefault(); if (callbacks.onPause) callbacks.onPause(); }
    }

    function bind(el) {
      el.addEventListener("touchstart", onTouchStart, { passive: true });
      el.addEventListener("touchmove", onTouchMove, { passive: false });
      el.addEventListener("touchend", onTouchEnd, { passive: true });
      el.addEventListener("click", (e) => {
        if (e.target.closest("button, a, .fd-interactive")) return;
        if (callbacks.onTap) callbacks.onTap();
      });
      window.addEventListener("keydown", onKeyDown, { passive: false });
    }

    return {
      bind,
      flushBuffer,
      clearBuffer() { bufferedAction = null; }
    };
  }

  window.FrostDashInput = { createInput };
})();
