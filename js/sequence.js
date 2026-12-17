// The phone shares titles, links and screenshots with the project index.
(() => {
  const showcase = document.querySelector(".showcase");
  const stage = showcase.querySelector(".stage");
  const copy = stage.querySelector(".feature-copy");
  const display = stage.querySelector(".display");
  const device = stage.querySelector(".device");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const names = [
    "bozkir",
    "consol",
    "earlyaccessempire",
    "lumira",
    "gecevardiyasi",
    "xovapdf",
    "setwise",
    "pixivo",
  ];
  showcase.style.setProperty("--steps", names.length - 1);
  stage.querySelector(".feature-total").textContent = String(names.length).padStart(2, "0");
  const items = names.map((name) => {
    const project = document.querySelector(".project-" + name);
    const article = document.createElement("article");
    const title = document.createElement("h3");
    const heading = project.querySelector("h3");
    title.lang = heading.lang;
    title.textContent = heading.dataset.short || heading.textContent.trim();
    if (title.textContent.length >= 9) title.className = "long";
    if (title.textContent.length > 15) title.className = "extended";
    const info = document.createElement("div");
    info.className = "app-label";
    info.append(
      project.querySelector(".app-card__icon").cloneNode(),
      project.querySelector(".app-card__subtitle").textContent,
    );
    const screen = new Image();
    screen.className = "product-screen";
    screen.alt = "";
    screen.loading = "lazy";
    screen.src = project.dataset.screen || project.querySelector(".product-screen").src;
    article.append(info, title, project.querySelector(".app-card__desc").cloneNode(true));
    const store = project.querySelector(".app-card__store");
    if (store) article.append(store.cloneNode(true));
    copy.append(article);
    display.append(screen);
    return { article, screen };
  });
  let selected = -1;
  function select(i) {
    if (selected === i) return;
    selected = i;
    stage.dataset.app = names[i];
    stage.querySelector(".count").textContent = "0" + (i + 1);
    stage.style.setProperty("--progress", (i + 1) / items.length);
    items.forEach(({ article, screen }, j) => {
      article.inert = i !== j;
      article.classList.toggle("active", i === j);
      screen.classList.toggle("active", i === j);
    });
  }
  select(0);
  showcase.hidden = false;
  const career = document.querySelector(".career");
  const jobs = [...career.querySelectorAll(".exp-item")];
  const year = career.querySelector(".year span");
  let frame;
  const clamp = (n) => Math.min(1, Math.max(n, 0));
  function paint() {
    frame = 0;
    const section = showcase.getBoundingClientRect();
    const vh = innerHeight;
    if (section.top < vh && section.bottom > 0) {
      const travel = section.height - stage.offsetHeight;
      const progress = travel > 0 ? clamp(-section.top / travel) : selected / (items.length - 1);
      const step = progress * (items.length - 1);
      if (travel > 0) select(Math.round(step));
      const wave = reduced.matches ? 0 : Math.sin(step * Math.PI);
      const entry = reduced.matches ? 0 : clamp(section.top / vh);
      const exit = reduced.matches ? 0 : clamp(1 - section.bottom / vh);
      device.style.transform =
        "rotateX(" +
        (entry * 35 - exit * 22 - 6) +
        "deg) rotateY(" +
        (-18 + wave * 62 + entry * 64 - exit * 65) +
        "deg) rotateZ(" +
        (9 * Math.cos(step * Math.PI) - entry * 20 - exit * 16) +
        "deg)";
      stage.style.setProperty("--spin", (reduced.matches ? 0 : progress * 130 - entry * 65) + "deg");
    }
    const work = career.getBoundingClientRect();
    if (work.top < vh && work.bottom > 0) {
      const index = jobs.reduce((n, job, i) => (job.getBoundingClientRect().top < vh * 0.54 ? i : n), 0);
      const value = jobs[index].querySelector(".exp-item__date").textContent.match(/\d{4}/)[0];
      if (year.textContent !== value) {
        year.textContent = value;
        if (!reduced.matches)
          year.animate(
            [
              { transform: "translateY(15%)", opacity: 0.1 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 380 },
          );
      }
      career.style.setProperty("--progress", (index + 1) / jobs.length);
      jobs.forEach((job, i) => job.classList.toggle("current", index === i));
    }
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  stage.querySelectorAll(".stage-bottom button").forEach((button, i) => {
    button.onclick = () => {
      const next = (selected + (i ? 1 : -1) + items.length) % items.length;
      const travel = showcase.offsetHeight - stage.offsetHeight;
      if (travel > 0)
        window.scrollBy({
          top: showcase.getBoundingClientRect().top + (travel * next) / (items.length - 1),
          behavior: Math.abs(next - selected) > 1 ? "instant" : "smooth",
        });
      else {
        select(next);
        paint();
      }
    };
  });
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          target.classList.add("entered");
          reveal.unobserve(target);
        }
    },
    { threshold: 0.08 },
  );
  document
    .querySelectorAll(".section__header,.about__text p,.skills-orbit,.exp-item,#contact h2,.app-card")
    .forEach((el) => reveal.observe(el));
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  reduced.addEventListener("change", request);
  paint();
})();
