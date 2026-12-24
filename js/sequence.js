// Scroll moves one chrome body through the page: from the knot in the hero, through an object
// for every project, to the biography, the years of work and the address at the end.
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const showcase = $(".showcase"),
    stage = $(".stage"),
    copy = $(".feature-copy"),
    props = $(".props"),
    hero = $("#hero"),
    career = $(".career"),
    canvas = $("canvas.chrome");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const order =
    "bozkir consol earlyaccessempire setwise lumira tatarai pixivo duzenek xovapdf ciftligim stackhunter gecevardiyasi".split(
      " ",
    );
  // The years stick to the top of a phone on their own background, so their object is a picture there.
  const narrow = matchMedia("(max-width: 700px) and (max-aspect-ratio: 1/1), (max-aspect-ratio: 4/5)");
  const clamp = (n) => Math.min(1, Math.max(n, 0));
  const ease = (a, b, n) => ((n = clamp((n - a) / (b - a))), n * n * (3 - 2 * n));
  const mix = (a, b, n) => a + (b - a) * n;
  const rgb = (value) => {
    const hex = value.trim().match(/^#(..)(..)(..)$/);
    return (hex ? hex.slice(1).map((v) => parseInt(v, 16)) : value.match(/[\d.]+/g).slice(0, 3).map(Number)).map(
      (v) => v / 255,
    );
  };

  // The scenes share titles, links and screenshots with the project index.
  const scenes = order.map((name, i) => {
    const project = $(".project-" + name);
    const article = document.createElement("article");
    article.id = name;
    const heading = $("h3", project);
    const title = document.createElement("h3");
    title.lang = heading.lang;
    title.textContent = heading.dataset.short || heading.textContent.trim();
    const longest = Math.max(...title.textContent.split(" ").map((word) => word.length));
    title.style.setProperty("--letters", longest);
    title.style.setProperty("--lines", title.textContent.split(" ").length);
    const info = document.createElement("div");
    info.className = "app-label";
    info.append($(".app-card__icon", project).cloneNode(), $(".app-card__subtitle", project).textContent);
    article.append(info, title, $(".app-card__desc", project).cloneNode(true));
    const store = $(".app-card__store", project);
    if (store) article.append(store.cloneNode(true));
    copy.append(article);

    const prop = document.createElement("div");
    prop.className = "prop";
    const object = document.createElement("i");
    object.className = "object";
    const device = document.createElement("div");
    device.className = "device";
    if (["duzenek", "stackhunter"].includes(name)) prop.classList.add("wide", name);
    for (let k = 0; k < 6; k++) device.append(document.createElement("b"));
    const display = document.createElement("div");
    display.className = "display";
    const screen = new Image();
    screen.alt = "";
    screen.decoding = "async";
    display.append(screen);
    device.append(display);
    prop.append(object, device);
    props.append(prop);
    return {
      name,
      article,
      prop,
      object,
      device,
      screen,
      src: project.dataset.screen,
      shape: project.dataset.shape,
      tone: rgb(getComputedStyle(project).getPropertyValue("--tone")),
    };
  });
  const last = scenes.length - 1;
  showcase.style.setProperty("--steps", last);
  $(".feature-total").textContent = scenes.length;
  showcase.hidden = false;

  let selected = -1;
  function select(i) {
    if (selected === i) return;
    selected = i;
    $(".count", stage).textContent = i + 1;
    stage.style.setProperty("--progress", (i + 1) / scenes.length);
    scenes.forEach(({ article, prop }, j) => {
      article.inert = i !== j;
      article.classList.toggle("active", i === j);
      prop.classList.toggle("active", i === j);
    });
    load(i);
  }
  function load(i) {
    for (let j = Math.max(0, i - 1); j <= Math.min(last, i + 2); j++)
      if (!scenes[j].screen.src) {
        const { screen, src } = scenes[j];
        screen.onload = () => engine && engine.screen(screen);
        screen.src = src;
      }
  }
  // Without room for a pinned stage the arrows alone change the project.
  let travel = 0;
  const pinned = () => travel > 10;

  /* The chrome body */
  let engine = canvas && typeof Chrome === "function" ? Chrome(canvas) : null;
  const VIOLET = [0.35, 0.27, 0.85];
  const jobShapes = ["scooter", "truck", "knot"];
  const heroShapes = ["knot", "braid", "loop"];
  let heroShape = 0,
    job = 0,
    // The metal is soft by nature, so more pixels than this only cost time.
    finest = Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 1.5),
    scale = finest,
    coarsest = 0.7,
    beat = 16.7;

  // Pictures of the objects, for browsers and moments without WebGL
  function pictures() {
    for (const { object, shape } of scenes) object.style.backgroundImage = `url(assets/chrome/${shape}.webp)`;
  }
  if (!engine) pictures();

  // A body keeps its shape until it has melted, whatever the scroll position asks for.
  function body() {
    return { form: null, soft: 0 };
  }
  const bodies = { main: body(), about: body(), years: body(), contact: body() };
  function settle(state, form, melt, dt) {
    if (!state.form) state.form = form;
    if (state.form !== form) {
      if (!engine.ready(form)) {
        state.soft = Math.min(1, state.soft + dt * 4);
        return Math.max(melt, state.soft);
      }
      if (reduced.matches || Math.max(melt, state.soft) > 0.96) {
        state.form = form;
        state.soft = reduced.matches ? 0 : 1;
      } else state.soft = Math.min(1, state.soft + dt * 4.5);
    } else state.soft = Math.max(0, state.soft - dt * 2.6);
    return Math.max(melt, state.soft * state.soft * (3 - 2 * state.soft));
  }

  // While the page is still closed the shapes are compiled side by side, two more at every step; later one
  // at a time. The order is the one they will be needed in.
  let warming = false;
  const fresh = [];
  let warm = 0;
  const everything = [...new Set(["knot", ...scenes.map((s) => s.shape), "braid", ...jobShapes, "at", "loop"])];
  function prepareAll(from) {
    warming = true;
    warm = 0;
    const mine = engine;
    const wanted = [...new Set(["knot", ...[...scenes.slice(from), ...scenes.slice(0, from)].map((s) => s.shape), ...everything])];
    let started = 0;
    (function step() {
      if (engine !== mine) return;
      const limit = loading ? Math.min(wanted.length, (started += 2)) : 1;
      for (const name of wanted.slice(0, limit)) engine.prepare(name);
      for (let i = 0; i < Math.min(limit, wanted.length); )
        if (engine.ready(wanted[i])) {
          const [form] = wanted.splice(i, 1);
          fresh.push([form, 1], [form, 2]);
        } else i++;
      if (fresh.length) request();
      if (wanted.length) setTimeout(step, 30);
    })();
  }

  let spots = [],
    heroSpot,
    width = 0,
    height = 0;
  const box = (element, root) => {
    const a = element.getBoundingClientRect(),
      b = root.getBoundingClientRect();
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: a.width / 2 };
  };
  function measure() {
    travel = showcase.offsetHeight - stage.offsetHeight;
    spots = scenes.map(({ object }) => box(object, stage));
    heroSpot = box($(".scene"), hero);
    if (engine) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    request();
  }

  let pointer = [0, 0],
    aim = [0, 0],
    clock = 0,
    before = 0,
    frame = 0,
    busy = 0,
    slow = 0,
    from = scrollY,
    whirl = 0;

  function draw(now) {
    frame = 0;
    const gap = now - before;
    // Sixty pictures a second are plenty while nobody touches the page.
    if (!reduced.matches && now > busy && gap < 14) return request();
    const dt = Math.min(0.05, gap / 1000);
    before = now;
    if (!reduced.matches) clock += dt;
    pointer = pointer.map((v, i) => v + (aim[i] - v) * Math.min(1, dt * 5));
    whirl += (scrollY - from) / innerHeight;
    from = scrollY;

    const vh = innerHeight;
    const frameBox = showcase.getBoundingClientRect();
    const top = stage.getBoundingClientRect().top;
    // Everything is read before anything is changed, so the browser lays the page out once.
    const heroTop = hero.getBoundingClientRect().top;
    const years = career.getBoundingClientRect();
    const places = [
      [bodies.about, $(".portrait"), "braid", { yaw: whirl * 0.5 }],
      !narrow.matches && [bodies.years, $(".year .body"), null, {}],
      [bodies.contact, $(".final-art"), "at", {}],
    ]
      .filter(Boolean)
      .map(([state, element, form, options]) => [state, element.getBoundingClientRect(), form, options]);
    const step = pinned() ? clamp(-frameBox.top / travel) * last : selected;
    const index = Math.min(last - 1, Math.floor(step));
    const part = step - index;
    const turn = reduced.matches ? (part < 0.5 ? 0 : 1) : ease(0.24, 0.76, part);
    const near = turn < 0.5 ? index : index + 1;
    const showing = frameBox.top < vh && frameBox.bottom > 0;
    if (showing) {
      if (pinned()) select(near);
      const { device } = scenes[selected];
      const enter = reduced.matches ? 0 : clamp(top / vh);
      const leave = reduced.matches ? 0 : clamp(-top / vh);
      const flip = !pinned() || reduced.matches ? 0 : turn < 0.5 ? turn * 184 : (turn - 1) * 184;
      const sway = reduced.matches ? 0 : (near === index ? part : part - 1) * 14;
      device.style.transform = `rotateX(${5 + enter * 26 - leave * 18}deg) rotateY(${-15 + sway + flip - enter * 40}deg) rotateZ(${2.5 - sway * 0.16 + enter * 9}deg)`;
    } else if (frameBox.top < vh * 2.5) load(0);

    if (years.top < vh && years.bottom > 0) countYears(vh);

    if (!engine) return;
    // The first drawing with a new shape is the slow one, so it happens here at the size of a dot,
    // one of its two passes at a time.
    if (fresh.length) {
      const [form, pass] = fresh.shift();
      engine.body({ form, pass, x: 2, y: 2, r: 2, tone: VIOLET });
      if (pass === 2) warm++;
    }
    engine.clear();
    const k = scale;
    if (loading) {
      // The drop everything will be made of
      if (warm && !reduced.matches) {
        document.documentElement.classList.add("chrome-on");
        engine.body({
          form: "knot",
          melt: 1,
          x: heroSpot.x * k,
          y: vh * 0.47 * k,
          r: heroSpot.r * (0.5 + 0.22 * opening.shown) * k,
          time: clock * 0.7,
          tone: VIOLET,
          turn: [pointer[1], pointer[0] + clock * 0.2, 0],
          wobble: 0.02,
        });
      }
      return request();
    }
    // ...and unfolds into the first shape when the page opens
    const folded = reduced.matches ? 0 : 1 - ease(0, 1, (now - opened) / 1100);
    const put = (state, form, melt, spot, options) => {
      if (spot.y + spot.r * 1.25 < 0 || spot.y - spot.r * 1.25 > height) return false;
      melt = Math.max(settle(state, form, melt, dt), folded);
      if (!engine.ready(state.form)) return true;
      engine.body({
        form: state.form,
        melt,
        x: spot.x * k,
        y: spot.y * k,
        r: spot.r * k,
        time: clock,
        tone: VIOLET,
        ...options,
        turn: [
          pointer[1] + 0.1 * Math.sin(clock * 0.5) + (options?.tilt || 0),
          pointer[0] + 0.16 * Math.sin(clock * 0.37) + (options?.yaw || 0),
          options?.roll || 0,
        ],
      });
      document.documentElement.classList.add("chrome-on");
      return true;
    };
    let alive = false;

    // From the hero to the stage it is one and the same body.
    if (frameBox.bottom > 0 || top > -vh) {
      const drop = reduced.matches ? (top > vh * 0.5 ? 0 : 1) : ease(0.1, 0.94, 1 - clamp(top / vh));
      const a = spots[index],
        b = spots[index + 1];
      const spot = {
        x: mix(a.x, b.x, turn),
        y: mix(a.y, b.y, turn) + top,
        r: mix(a.r, b.r, turn) * (1 - 0.18 * Math.sin(turn * Math.PI)),
      };
      const tone = scenes[index].tone.map((v, i) => mix(v, scenes[index + 1].tone[i], turn));
      const light = showing ? ease(0.35, 1, 1 - clamp(top / vh)) : 0;
      if (heroTop > -vh)
        engine.glow({
          x: heroSpot.x * k,
          y: (heroSpot.y + heroTop) * k,
          w: width * 0.62 * k,
          h: vh * 0.62 * k,
          tone: VIOLET,
          k: 0,
          base: 1 - drop,
        });
      if (light > 0 && spot.y > -vh)
        engine.glow({
          x: mix(spot.x, width * 0.62, 0.5) * k,
          y: (spot.y + vh * 0.04) * k,
          w: Math.max(width * 0.52, vh * 0.5) * k,
          h: vh * 0.72 * k,
          tone,
          k: 0.44 * light,
        });
      if (folded) {
        spot.x = mix(spot.x, heroSpot.x, folded);
        spot.y = mix(spot.y, vh * 0.47, folded);
      }
      const wave = drop < 1 ? 1 - Math.abs(drop * 2 - 1) : 1 - Math.abs(turn * 2 - 1);
      const melt = reduced.matches ? 0 : ease(0.06, 0.86, wave);
      const form = drop < 0.5 ? heroShapes[heroShape] : scenes[near].shape;
      const { screen } = scenes[near];
      alive =
        put(
          bodies.main,
          form,
          melt,
          {
            x: mix(heroSpot.x, spot.x, drop),
            y: mix(heroSpot.y + heroTop, spot.y, drop),
            r: mix(heroSpot.r, spot.r, drop) * (1 - 0.28 * folded) * (drop < 1 ? 1 - 0.16 * Math.sin(drop * Math.PI) : 1),
          },
          {
            tone: tone.map((v, i) => mix(VIOLET[i], v, drop)),
            screen: drop > 0.5 ? screen : null,
            // letters stay readable where they cross the metal
            dim: width > height ? [mix(0.7, 0.5, drop), 0.7 * (1 - drop), 0] : [0, 0, 0.5 * (1 - drop)],
            yaw: drop < 0.5 ? drop * 2.4 : (near === index ? part : part - 1) * 1.1,
            roll: drop < 0.5 ? drop * 2 : 0,
          },
        ) || alive;
    }
    if (!warming) prepareAll(near);
    for (const [state, r, form, options] of places)
      if (r.width && r.bottom > -vh * 0.6 && r.top < vh * 1.6)
        alive =
          put(
            state,
            form || jobShapes[job],
            0,
            { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 },
            options,
          ) || alive;

    // Fewer pixels when the graphics chip cannot keep up; never fewer frames.
    if (now < busy && gap < 200) {
      slow = gap > beat * 1.6 ? slow + 1 : Math.max(0, slow - 0.35);
      if (slow > 10 && scale > coarsest) {
        scale = Math.max(coarsest, scale * 0.84);
        slow = 0;
        measure();
      }
    }
    if ((alive && !reduced.matches) || fresh.length) request();
  }

  /* Opening the page */
  let loading = document.documentElement.classList.contains("loading"),
    opened = -1e4;

  // One look at the speed of this graphics chip decides how finely the metal is drawn.
  function calibrate() {
    const r = Math.min(300, canvas.width / 2.4, canvas.height / 2.4);
    const sample = { form: "knot", x: canvas.width / 2, y: canvas.height / 2, r, tone: VIOLET };
    const cost = Math.min(...[2, 3, 4, 4].map((count) => engine.time(sample, count))) / (r * r);
    const largest = Math.max(heroSpot.r, ...spots.map((s) => s.r));
    const fit = Math.sqrt((beat * 0.6) / (cost * 1.3)) / largest;
    if (fit < 0.3) {
      // Not even a coarse picture would move smoothly here.
      engine = null;
      canvas.remove();
      controls.hidden = true;
      document.documentElement.classList.remove("chrome-on");
      return pictures();
    }
    scale = Math.max(0.7, Math.min(finest, fit));
    coarsest = fit > 1.3 ? 1 : 0.7;
    measure();
  }

  function begin() {
    const start = performance.now();
    const faces = ['400 80px Anton', '600 15px Manrope', '900 48px Display'];
    let letters = 0;
    for (const face of faces) document.fonts.load(face, "HAKAN GÖLGE").finally(() => letters++);
    if (engine) prepareAll(Math.max(0, order.indexOf(location.hash.slice(1))));
    // The shortest regular gap between two pictures is the rhythm of the screen.
    const gaps = [];
    let before = 0;
    requestAnimationFrame(function tick(now) {
      if (before && now - before > 5) gaps.push(now - before);
      before = now;
      if (gaps.length > 4) beat = Math.min(17, gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 5)]);
      if (loading) requestAnimationFrame(tick);
    });
    (function check() {
      if (!loading) return;
      const first = scenes.filter(({ screen }) => screen.src);
      const parts = [
        [letters, faces.length],
        [first.filter(({ screen }) => screen.complete).length, first.length],
        engine ? [warm, everything.length] : [1, 1],
      ];
      const share = parts.reduce((n, [a]) => n + a, 0) / parts.reduce((n, [, b]) => n + b, 0);
      opening.progress(share);
      // A slow connection or chip does not keep anyone waiting for long: the rest follows behind the open page.
      const patience = engine && warm < everything.length ? 6000 : 3000;
      if (share < 1 && performance.now() - start < patience) return setTimeout(check, 40);
      if (engine && warm) calibrate();
      opening.finish(open);
    })();
  }
  function open() {
    loading = false;
    opened = performance.now();
    busy = opened + 1800;
    measure();
    if (!navigator.connection?.saveData) setTimeout(fetchScreens, 1500);
  }
  async function fetchScreens() {
    for (const { screen, src } of scenes) {
      if (!screen.src) {
        screen.onload = () => engine && engine.screen(screen);
        screen.src = src;
      }
      await screen.decode().catch(() => {});
      await new Promise((next) => setTimeout(next, 120));
    }
  }
  function request() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function stir() {
    busy = performance.now() + 900;
    request();
  }

  const jobs = [...career.querySelectorAll(".exp-item")];
  const year = $(".year span", career);
  function countYears(vh) {
    const index = jobs.reduce((n, item, i) => (item.getBoundingClientRect().top < vh * 0.54 ? i : n), 0);
    const value = $(".exp-item__date", jobs[index]).textContent.match(/\d{4}/)[0];
    if (job !== index || !career.style.getPropertyValue("--progress")) {
      career.style.setProperty("--progress", (index + 1) / jobs.length);
      jobs.forEach((item, i) => item.classList.toggle("current", index === i));
    }
    job = index;
    const picture = narrow.matches || !engine ? `url(assets/chrome/${jobShapes[job]}.webp)` : "";
    const body = $(".year .body");
    if (body.style.backgroundImage.replaceAll('"', "") !== picture) body.style.backgroundImage = picture;
    if (year.textContent !== value) {
      year.textContent = value;
      busy = performance.now() + 1200;
      if (!reduced.matches)
        year.animate(
          [
            { transform: "translateY(15%)", opacity: 0.1 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 380 },
        );
    }
  }

  function go(next, smooth) {
    if (!pinned()) {
      select(next);
      return stir();
    }
    scrollTo({
      top:
        scrollY +
        showcase.getBoundingClientRect().top +
        ((showcase.offsetHeight - stage.offsetHeight) * next) / last,
      behavior: smooth ? "smooth" : "instant",
    });
  }
  stage.querySelectorAll(".stage-bottom button").forEach((button, i) => {
    button.onclick = () => {
      const next = (selected + (i ? 1 : -1) + scenes.length) % scenes.length;
      go(next, Math.abs(next - selected) === 1);
    };
  });
  // Every project has an address of its own.
  function visit() {
    const i = order.indexOf(location.hash.slice(1));
    if (i >= 0) go(i);
  }
  addEventListener("hashchange", visit);

  const controls = $(".forms");
  if (engine) {
    controls.hidden = false;
    controls.querySelectorAll("button").forEach((button, i) => {
      button.onclick = () => {
        heroShape = (heroShape + (i ? 1 : 2)) % 3;
        $("output", controls).textContent = "0" + (heroShape + 1);
        busy = performance.now() + 1500;
        request();
      };
    });
    // A phone may take the graphics away from a page in the background: pictures stand in until they return.
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      engine = null;
      pictures();
      fresh.length = 0;
      controls.hidden = true;
      document.documentElement.classList.remove("chrome-on");
      stir();
    });
    canvas.addEventListener("webglcontextrestored", () => {
      engine = Chrome(canvas);
      if (!engine) return;
      warming = false;
      for (const state of Object.values(bodies)) state.form = null;
      controls.hidden = false;
      measure();
    });
  }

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

  addEventListener("scroll", stir, { passive: true });
  addEventListener("pointermove", (event) => {
    if (reduced.matches || event.pointerType === "touch") return;
    aim = [(event.clientX / innerWidth - 0.5) * 0.8, (event.clientY / innerHeight - 0.5) * 0.6];
    stir();
  });
  document.addEventListener("visibilitychange", request);
  reduced.addEventListener("change", () => ((aim = [0, 0]), measure()));
  new ResizeObserver(measure).observe(stage);
  document.fonts.ready.then(measure);
  select(0);
  measure();
  if (order.includes(location.hash.slice(1))) requestAnimationFrame(visit);
  if (loading) begin();
})();
