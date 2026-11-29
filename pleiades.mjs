import {stars,projectStar} from "./pleiades-catalog.mjs";
export {stars,projectStar};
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
