const menu = document.querySelector("#menu");
const nav = document.querySelector("nav");
const resume = document.querySelector("details");

const mobile = matchMedia("(max-width: 1000px)");
const menuLabel = menu.getAttribute("aria-label");
const behindMenu = document.querySelectorAll("#hero > :not(header), main > :not(#hero)");

function setMenu(open) {
  if (open === nav.classList.contains("open")) return;
  menu.setAttribute("aria-label", open ? menu.dataset.close : menuLabel);
  behindMenu.forEach((element) => {
    element.inert = open;
  });
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
  if (open && menu.matches(":focus-visible")) nav.querySelector("a").focus({ preventScroll: true });
}

mobile.addEventListener("change", () => {
  resume.open = false;
  setMenu(false);
});
window.addEventListener("pageshow", () => setMenu(false));
document.addEventListener("click", (event) => {
  if (nav.classList.contains("open") && !event.target.closest("button,a")) return;
  if (resume.contains(event.target) && !event.target.closest("a")) return;
  setMenu(menu.contains(event.target) && !nav.classList.contains("open"));
  if (!resume.contains(event.target)) resume.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Tab" && nav.classList.contains("open")) {
    const logo = document.querySelector(".logo");
    if (
      (event.shiftKey && document.activeElement === logo) ||
      (!event.shiftKey && document.activeElement === menu)
    ) {
      event.preventDefault();
      (event.shiftKey ? menu : logo).focus();
    }
  }
  if (event.key !== "Escape") return;
  if (resume.open) resume.querySelector("summary").focus();
  if (nav.classList.contains("open")) menu.focus();
  resume.open = false;
  setMenu(false);
});

const filters = document.querySelector(".product-filters");
filters.hidden = false;
filters.addEventListener("click", (event) => {
  const selected = event.target.closest("button");
  if (!selected) return;
  const kind = selected.dataset.filter;
  filters.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", button === selected);
  });
  cards.forEach((card) => {
    card.hidden = kind !== "all" && kind !== card.dataset.kind;
  });
  const visible = cards.filter((card) => !card.hidden);
  document.querySelector("#archive .total").textContent = String(visible.length).padStart(2, "0");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    visible.forEach((card, i) =>
      card.animate(
        [
          { opacity: 0, transform: "translateY(15px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 340, delay: i * 28, fill: "backwards", easing: "ease-out" },
      ),
    );
  }
});

const clock = document.querySelector("time");
const localTime = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  hour: "2-digit",
  minute: "2-digit",
});
function updateClock() {
  clock.textContent = localTime.format(new Date());
}
updateClock();
setInterval(updateClock, 10000);

const language = document.querySelector(".tools a");
function syncSection() {
  language.hash = location.hash;
}
syncSection();
window.addEventListener("hashchange", syncSection);

const gallery = document.querySelector(".details");
const lightbox = document.querySelector(".lightbox");
lightbox.addEventListener("click", () => lightbox.close());
const cards = [...document.querySelectorAll(".app-card")];
const compactViewer = matchMedia("(max-width:740px)");
const controls = gallery.querySelector(".controls");
function positionAction() {
  const link = gallery.querySelector("a.app-card__store");
  if (!link) return;
  if (compactViewer.matches && !controls.hidden) controls.querySelector(".next").before(link);
  else gallery.querySelector(".detail-copy").append(link);
}
compactViewer.addEventListener("change", positionAction);
let current = 0;

function showProject(index) {
  const visible = cards.filter((card) => !card.hidden);
  current = (index + visible.length) % visible.length;
  const project = visible[current];
  const article = gallery.querySelector("article");
  const heading = project.querySelector("h3 button");
  const name = heading.getAttribute("aria-label") || heading.textContent;
  const labels =
    document.documentElement.lang === "tr"
      ? ["Ekran görüntüsünü büyüt", "ekran görüntüsü"]
      : ["Enlarge screenshot", "screenshot"];
  const screen = project.dataset.screen || project.querySelector(".product-screen")?.getAttribute("src");
  const art = document.createElement(screen ? "button" : "div");
  art.className = "detail-art";
  art.style.setProperty("--art", getComputedStyle(project).getPropertyValue("--art"));
  const clone = (selector) => project.querySelector(selector).cloneNode(true);
  if (screen) {
    art.setAttribute("aria-label", labels[0]);
    art.setAttribute("aria-haspopup", "dialog");
    const image = new Image();
    image.className = "poster-image";
    image.alt = name + " " + labels[1];
    image.src = screen;
    art.append(image);
    art.onclick = () => {
      const full = lightbox.querySelector("img");
      full.src = image.src;
      full.alt = image.alt;
      lightbox.showModal();
      lightbox.scrollTop = 0;
    };
  } else {
    art.append(clone(".app-card__icon"));
  }

  const info = document.createElement("div");
  info.className = "detail-copy";
  const category = clone(".app-card__category");
  if (screen) category.prepend(clone(".app-card__icon"));
  const title = document.createElement("h3");
  title.id = "project-name";
  title.textContent = name;
  title.classList.toggle("long", name.length > 12);
  title.lang = heading.lang || document.documentElement.lang;
  info.append(
    category,
    title,
    clone(".app-card__subtitle"),
    clone(".app-card__desc"),
    clone(".app-card__tags"),
  );
  const store = project.querySelector(".app-card__store");
  if (store) info.append(store.cloneNode(true));
  if (article.contains(document.activeElement) || controls.querySelector("a:focus"))
    gallery.querySelector(".close").focus({ preventScroll: true });
  article.replaceChildren(art, info);

  controls.querySelector("a")?.remove();
  controls.hidden = visible.length < 2;
  controls.querySelector("span").textContent = [current + 1, visible.length]
    .map((n) => String(n).padStart(2, "0"))
    .join(" / ");
  controls.style.setProperty("--progress", (current + 1) / visible.length);
  positionAction();
  if (!gallery.open) gallery.showModal();
  article.scrollTop = 0;
}
cards.forEach((card) => {
  const title = card.querySelector("h3");
  const button = document.createElement("button");
  button.lang = title.lang;
  button.textContent = title.dataset.short || title.textContent;
  if (title.dataset.short) button.setAttribute("aria-label", title.textContent.trim());
  button.setAttribute("aria-haspopup", "dialog");
  button.onclick = () => showProject(cards.filter((c) => !c.hidden).indexOf(card));
  title.replaceChildren(button);
});
document.querySelector(".product-grid").classList.add("interactive");
gallery.querySelector(".previous").onclick = () => showProject(current - 1);
gallery.querySelector(".next").onclick = () => showProject(current + 1);
gallery.querySelector(".close").onclick = () => gallery.close();
gallery.addEventListener("click", (event) => {
  if (event.target === gallery) gallery.close();
});
gallery.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") showProject(current + 1);
  if (event.key === "ArrowLeft") showProject(current - 1);
});
let startTouch;
gallery.addEventListener("touchstart", (event) => (startTouch = event.touches[0]), { passive: true });
gallery.addEventListener("touchend", (event) => {
  if (!startTouch) return;
  const end = event.changedTouches[0];
  const dx = startTouch.clientX - end.clientX;
  if (Math.abs(dx) > Math.max(60, Math.abs(startTouch.clientY - end.clientY) * 1.5))
    showProject(current + Math.sign(dx));
  startTouch = null;
});
