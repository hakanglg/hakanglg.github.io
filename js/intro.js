// Only cover the first landing in each tab. Deep links go straight to their section.
(() => {
  const intro = document.getElementById("intro");
  if (location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    if (sessionStorage.getItem("hg-intro")) return;
    sessionStorage.setItem("hg-intro", "1");
  } catch {
    // Browsers with storage disabled can still show the transition.
  }

  intro.hidden = false;
  function reveal() {
    clearTimeout(deadline);
    intro.classList.add("done");
    setTimeout(() => intro.remove(), 650);
  }
  const deadline = setTimeout(reveal, 2200);
  const assets = [
    intro.querySelector("img").decode(),
    document.fonts.load("900 48px Display"),
    document.fonts.load("400 80px Anton", "HAKAN GÖLGE"),
    document.fonts.load("600 15px Manrope"),
  ];
  Promise.allSettled(assets).then(reveal);
})();
