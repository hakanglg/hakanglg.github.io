// The page opens once its shapes, letters and first screens are ready, so nothing is prepared while someone scrolls.
// sequence.js reports the progress. If it never does, the page opens on its own.
window.opening = (() => {
  const root = document.documentElement;
  const intro = document.getElementById("intro");
  const count = intro.querySelector("b");
  let goal = 0,
    shown = 0,
    finish;

  root.classList.add("loading");
  intro.hidden = false;
  (function step() {
    if (!intro.isConnected) return;
    shown = goal - shown < 0.004 ? goal : shown + (goal - shown) * 0.14;
    const text = String(Math.round(shown * 100));
    if (count.textContent !== text) {
      count.textContent = text;
      intro.style.setProperty("--done", shown);
    }
    if (finish && shown === goal) return open();
    requestAnimationFrame(step);
  })();

  function open() {
    if (!root.classList.contains("loading")) return;
    clearTimeout(limit);
    window.removeEventListener("error", broken, true);
    root.classList.remove("loading");
    intro.classList.add("done");
    setTimeout(() => intro.remove(), 700);
    if (finish) finish();
  }
  const limit = setTimeout(open, 8000);
  // A script that did not arrive or stopped halfway will not report anything.
  function broken({ target }) {
    if (target === window || target.tagName === "SCRIPT") open();
  }
  window.addEventListener("error", broken, true);
  return {
    get shown() {
      return shown;
    },
    progress(share) {
      goal = Math.max(goal, Math.min(1, share));
    },
    // Counts up to a hundred, then opens the page and calls back.
    finish(callback) {
      if (!root.classList.contains("loading")) return callback();
      goal = 1;
      finish = callback;
      if (document.hidden) open();
    },
  };
})();
