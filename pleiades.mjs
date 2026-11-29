// Right ascension in seconds after 03h; declination in arcminutes north of +24°.
export const stars = [
  {name:"Alcyone", id:"Eta Tauri · 25 Tauri", ra:2849.1, dec:6.30, mag:"2.87", type:"B7 IIIe", z:1.2, size:1.35, fact:"The brightest star in the Pleiades. Its spectrum shows emission associated with gas around the star.", myth:"Alcyone was one of the daughters of Atlas and Pleione. In one tradition, she bore children to Poseidon."},
  {name:"Maia", id:"20 Tauri", ra:2749.6, dec:22.07, mag:"3.87", type:"B8 III", z:-2.3, size:1.03, fact:"A blue-white giant and one of the cluster’s brightest members.", myth:"Maia was the mother of Hermes by Zeus. The Homeric Hymn to Hermes places his birth in a cave on Mount Cyllene."},
  {name:"Electra", id:"17 Tauri", ra:2692.5, dec:6.80, mag:"3.70", type:"B6 IIIe", z:2.5, size:1.12, fact:"Its apparent brightness makes it one of the easier Pleiades stars to pick out from Earth.", myth:"In Greek tradition, Electra was the mother of Dardanus, an ancestor of the Trojan royal family."},
  {name:"Taygeta", id:"19 Tauri", ra:2712.5, dec:28.03, mag:"4.30", z:1.0, size:.85, fact:"In the Earth-facing view, Taygeta sits just north of Maia.", myth:"Taygeta was the mother of Lacedaemon in a tradition connecting her to the ancestry of Sparta."},
  {name:"Celaeno", id:"16 Tauri", ra:2688.2, dec:17.37, mag:"5.45", type:"B7 IV", z:-1.4, size:.66, fact:"This fainter sister is easier to pick out with binoculars under a bright sky.", myth:"One tradition names Celaeno and Poseidon as the parents of Lycus."},
  {name:"Sterope", id:"Asterope · 21 Tauri", ra:2754.5, dec:33.27, mag:"5.76", z:.4, size:.61, fact:"Shown here as 21 Tauri, Sterope has a close neighbor on the sky, 22 Tauri. Binoculars can help separate the pair.", myth:"Also called Asterope, she appears in different traditions as the mother or wife of Oenomaus."},
  {name:"Merope", id:"23 Tauri", ra:2779.6, dec:-3.10, mag:"4.18", z:-.8, size:.91, fact:"Dust near Merope reflects its starlight. Hubble photographed a nearby knot in that reflection nebula.", myth:"Merope married the mortal Sisyphus. One version of the story uses this marriage to explain a faint sister among the Pleiades."}
];

export function projectStar({ra, dec}) {
  return [(2770 - ra) * .25 * Math.cos(24 * Math.PI / 180) * .26, (dec - 15) * .26];
}

if (typeof document !== "undefined") initialize();

function initialize() {
  const get = id => document.getElementById(id);
  const view = get("cluster-view");
  const status = get("cluster-status");
  const enable = get("enable-cluster");
  const reset = get("reset-cluster");
  const tour = get("tour");
  const skip = get("skip-motion");
  const panel = get("star-panel");
  const close = get("close-star");
  const astronomy = get("astronomy");
  const mythology = get("mythology");
  const buttons = Array.from(document.querySelectorAll("[data-sister]"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = 0;
  let mode = "astronomy";
  let stage;
  let timer;
  let manualOnly = false;

  for (const star of stars) {
    const [x,y] = projectStar(star);
    const point = document.createElement("span");
    point.className = "map-star";
    point.style.left = 50 + x * 6 + "%";
    point.style.top = 50 - y * 7 + "%";
    point.style.scale = star.size;
    view.append(point);
  }

  function showStar() {
    const star = stars[selected];
    get("star-title").textContent = star.name;
    get("star-designation").textContent = star.id;
    const content = get("star-content");
    const summary = document.createElement("p");
    summary.textContent = mode === "astronomy" ? star.fact : star.myth;
    content.replaceChildren(summary);

    if (mode === "astronomy") {
      const facts = document.createElement("dl");
      const rows = [["Visual magnitude", star.mag]];
      if (star.type) rows.push(["Spectral class", star.type]);
      for (const [label, value] of rows) {
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = label;
        detail.textContent = value;
        facts.append(term, detail);
      }
      content.append(facts);
    }
  }

  function select(index) {
    selected = index;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    panel.hidden = false;
    showStar();
    stage?.focus(index);
  }

  function stopTour() {
    clearInterval(timer);
    timer = undefined;
    tour.textContent = "Start guided tour";
  }

  function selectManually(index) {
    stopTour();
    select(index);
  }

  buttons.forEach((button, i) => button.addEventListener("click", () => selectManually(i)));
  for (const button of [astronomy, mythology]) {
    button.addEventListener("click", () => {
      mode = button.id;
      astronomy.setAttribute("aria-pressed", String(mode === "astronomy"));
      mythology.setAttribute("aria-pressed", String(mode === "mythology"));
      if (panel.hidden) select(selected);
      else showStar();
    });
  }
  close.addEventListener("click", () => {
    stopTour();
    panel.hidden = true;
    buttons[selected].focus();
  });

  reset.addEventListener("click", () => {
    stopTour();
    stage?.reset();
  });
  tour.addEventListener("click", () => {
    if (timer) {
      stopTour();
      return;
    }
    let index = 0;
    select(index);
    tour.textContent = "Stop guided tour";
    timer = setInterval(() => {
      index++;
      if (index === stars.length) stopTour();
      else select(index);
    }, 4500);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopTour();
  });

  function fallback(message) {
    stage = undefined;
    stopTour();
    view.classList.remove("is-rendered");
    status.textContent = message;
    for (const control of [reset, tour, get("skip-control")]) control.hidden = true;
    enable.hidden = false;
    enable.disabled = false;
    manualOnly = true;
  }

  async function load3D() {
    if (stage || enable.disabled) return;
    const activated = document.activeElement === enable;
    enable.disabled = true;
    status.textContent = "Loading the 3D cluster…";
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", {antialias:true, powerPreference:"low-power"});
      if (!context) {
        fallback("3D is unavailable. The sky map and star details are still available.");
        enable.hidden = true;
        return;
      }
      const {createStage} = await import("./cluster.mjs");
      stage = createStage({
        view, canvas, context, stars, projectStar,
        onSelect:selectManually,
        onInteract:stopTour,
        skipMotion:() => skip.checked || reduced.matches,
        onLoss:() => fallback("The 3D view paused after losing graphics access. You can retry or select a star below.")
      });
      view.classList.add("is-rendered");
      if (requestedIndex >= 0 || selected !== 0) stage.focus(selected);
      status.textContent = "Drag to orbit. Scroll or pinch to zoom. Select a star in the view or below.";
      const restoreFocus = activated && [enable, document.body].includes(document.activeElement);
      enable.hidden = true;
      for (const control of [reset, tour, get("skip-control")]) control.hidden = false;
      if (restoreFocus) reset.focus();
    } catch {
      fallback("The 3D view could not load. You can retry or explore the stars below.");
    }
  }

  close.hidden = false;
  enable.hidden = false;
  const requested = new URLSearchParams(location.search).get("star");
  const requestedIndex = stars.findIndex(star => star.name.toLowerCase() === requested);
  if (requestedIndex >= 0) select(requestedIndex);
  else showStar();
  enable.addEventListener("click", load3D);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        if (!manualOnly) load3D();
      }
    }, {rootMargin:"100px"});
    observer.observe(view);
  }
}
