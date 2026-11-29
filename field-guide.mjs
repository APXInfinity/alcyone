import {stars} from "./pleiades.mjs?v=2";

const radians = Math.PI / 180;
const wrap = degrees => (degrees % 360 + 360) % 360;

function horizontal(ra, dec, latitude, sidereal) {
  const hour = (sidereal - ra) * radians;
  const phi = latitude * radians;
  const delta = dec * radians;
  const east = -Math.cos(delta) * Math.sin(hour);
  const north = Math.sin(delta) * Math.cos(phi) - Math.cos(delta) * Math.sin(phi) * Math.cos(hour);
  const up = Math.sin(delta) * Math.sin(phi) + Math.cos(delta) * Math.cos(phi) * Math.cos(hour);
  return {altitude:Math.asin(Math.max(-1,Math.min(1,up))) / radians,
    azimuth:wrap(Math.atan2(east,north) / radians)};
}

export function skyPosition(time, latitude, longitude) {
  const days = time / 86400000 - 10957.5;
  const centuries = days / 36525;
  const sidereal = wrap(280.46061837 + 360.98564736629 * days + .000387933 * centuries ** 2 + longitude);
  const anomaly = wrap(357.529 + .98560028 * days) * radians;
  const ecliptic = wrap(280.459 + .98564736 * days + 1.915 * Math.sin(anomaly) + .020 * Math.sin(2 * anomaly)) * radians;
  const tilt = (23.439 - .00000036 * days) * radians;
  const sunRa = Math.atan2(Math.cos(tilt) * Math.sin(ecliptic), Math.cos(ecliptic)) / radians;
  const sunDec = Math.asin(Math.sin(tilt) * Math.sin(ecliptic)) / radians;
  return {...horizontal(56.7167,24.1703,latitude,sidereal),
    sunAltitude:horizontal(sunRa,sunDec,latitude,sidereal).altitude};
}

if (typeof document !== "undefined") {
  const get = id => document.getElementById(id);
  setupJourney(get);
  setupLab(get);
  setupFinder(get);
  setupCards(get);
}

function setupJourney(get) {
  const waypoints = [
    [0,"Start at Earth. One light-year is the distance light travels in a year.",10,16],
    [4.24,"At this distance lies Proxima Centauri, the closest star to the Sun. This marker is a distance comparison.",28,8],
    [100,"A flash sent from here takes a century to reach Earth.",49,6],
    [300,"The light still has roughly 140 light-years to go before reaching Alcyone’s distance.",68,18],
    [440,"Arrive at Alcyone, the brightest apparent member of the Pleiades.",82,44]
  ];
  const back = get("journey-back");
  const next = get("journey-next");
  const play = get("journey-play");
  const view = get("journey-view");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let timer;

  function render() {
    const [distance,note,position,size] = waypoints[index];
    get("journey-distance").textContent = distance + " light-years from Earth";
    get("journey-note").textContent = note;
    view.style.setProperty("--journey-position",position + "%");
    view.style.setProperty("--journey-size",size + "px");
    back.disabled = index === 0;
    next.disabled = index === waypoints.length - 1;
  }

  function pause() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = "Play journey";
  }

  function go(to) {
    pause();
    index = to;
    render();
  }

  back.addEventListener("click", () => go(index-1));
  next.addEventListener("click", () => go(index+1));
  get("journey-skip").addEventListener("click", () => go(waypoints.length-1));
  play.addEventListener("click", () => {
    if (timer) { pause(); return; }
    if (index === waypoints.length-1) index = 0;
    if (reduce.matches) { go(waypoints.length-1); return; }
    render();
    play.textContent = "Pause journey";
    timer = setInterval(() => {
      index++;
      render();
      if (index === waypoints.length-1) pause();
    },2600);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
}

function setupLab(get) {
  const select = get("lab-metric");
  const metrics = {
    radius:[1,10.56," solar radii"],
    temperature:[5772,12258," K"],
    luminosity:[1,1750," solar luminosities"]
  };
  function render() {
    const [sun,alcyone,unit] = metrics[select.value];
    get("lab-result").replaceChildren(...[["Sun",sun],["Alcyone",alcyone]].map(([name,value]) => {
      const row = document.createElement("div");
      row.className = "lab-row";
      row.textContent = name + " · " + value.toLocaleString("en") + unit;
      const track = document.createElement("span");
      track.className = "lab-track";
      track.setAttribute("aria-hidden","true");
      const fill = document.createElement("i");
      fill.style.width = (100 * value / alcyone) + "%";
      track.append(fill);
      row.append(track);
      return row;
    }));
  }
  select.addEventListener("change",render);
  render();
}

function setupFinder(get) {
  const form = get("finder-form");
  const place = get("finder-place");
  const time = get("finder-time");
  const lat = get("finder-lat");
  const lon = get("finder-lon");
  const offset = get("finder-offset");
  const defaults = {catbalogan:[11.7753,124.8861],tacloban:[11.2448,125.0036],manila:[14.5995,120.9842]};

  function render() {
    const utc = Date.parse(time.value + "Z") - Number(offset.value) * 3600000;
    if (!Number.isFinite(utc)) return;
    const {altitude,azimuth,sunAltitude} = skyPosition(utc,Number(lat.value),Number(lon.value));
    const direction = ["N","NE","E","SE","S","SW","W","NW"][Math.round(azimuth / 45) % 8];
    const bearing = altitude > 89.9 ? "Look almost straight up." : "Bearing " + (Math.round(azimuth) % 360) + "° " + direction + ".";
    const sky = sunAltitude >= 0 ? "The Sun is above the horizon." :
      sunAltitude >= -18 ? "Twilight may reduce visibility." : "The Sun is below astronomical twilight.";
    get("finder-result").textContent = altitude < 0
      ? "The Pleiades are " + Math.abs(altitude).toFixed(1) + "° below the horizon. " + sky
      : altitude.toFixed(1) + "° above the horizon. " + bearing + " " + sky;
  }
  function applyPlace() {
    if (place.value === "custom") return;
    [lat.value,lon.value] = defaults[place.value];
    offset.value = 8;
    if (form.checkValidity()) render();
  }
  const now = new Date(Date.now()+8*3600000);
  time.value = now.toISOString().slice(0,10) + "T20:00";
  place.addEventListener("change",applyPlace);
  for (const input of [lat,lon,offset]) input.addEventListener("input",()=>{ place.value="custom"; });
  form.addEventListener("submit",event=>{event.preventDefault();render();});
  applyPlace();
}

function setupCards(get) {
  const select = get("card-star");
  const preview = get("card-preview");
  const status = get("card-status");
  const requested = new URLSearchParams(location.search).get("star");
  for (const star of stars) {
    const option = document.createElement("option");
    option.value = star.name.toLowerCase();
    option.textContent = star.name;
    select.append(option);
    if (option.value === requested) select.value = requested;
  }
  const current = () => stars[select.selectedIndex];
  function render() {
    const star = current();
    preview.querySelector("strong").textContent = star.name;
    preview.querySelector("small").textContent = star.id + " · Visual magnitude " + star.mag;
    status.textContent = "";
  }
  select.addEventListener("change",render);
  get("card-copy").addEventListener("click",async () => {
    const url = new URL(location.href);
    url.searchParams.set("star",select.value);
    url.hash = "sisters";
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = "Star link copied.";
    } catch {
      const link = document.createElement("a");
      link.href = url.href;
      link.textContent = "Open or copy the star link";
      status.replaceChildren(link);
    }
  });
  get("card-download").addEventListener("click",() => {
    const star = current();
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) { status.textContent = "Image export is unavailable in this browser."; return; }
    const gradient = ctx.createRadialGradient(915,295,10,915,295,600);
    gradient.addColorStop(0,"#354f82");
    gradient.addColorStop(1,"#090e20");
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1200,675);
    for (let i=0;i<132;i++) {
      ctx.fillStyle = i%7 ? "#a8bcdf" : "#ffffff";
      ctx.fillRect((i*i*2377)%1200,(i*1717)%675,i%4+1,i%4+1);
    }
    const glow = ctx.createRadialGradient(940,310,0,940,310,125);
    glow.addColorStop(0,"#ffffff");
    glow.addColorStop(.09,"#c1d6ff");
    glow.addColorStop(1,"#7ba4ff00");
    ctx.fillStyle = glow;
    ctx.fillRect(815,185,250,250);
    ctx.strokeStyle = "#d8bd8c";
    ctx.strokeRect(32,32,1136,611);
    ctx.fillStyle = "#d8bd8c";
    ctx.font = "24px sans-serif";
    ctx.fillText("THE PLEIADES  /  TAURUS",76,140);
    ctx.fillStyle = "#eee8de";
    ctx.font = "104px Georgia, serif";
    ctx.fillText(star.name,70,325);
    ctx.font = "29px sans-serif";
    ctx.fillText(star.id + "  ·  V " + star.mag,76,391);
    ctx.fillStyle = "#d8bd8c";
    ctx.font = "23px sans-serif";
    ctx.fillText(location.host + location.pathname,76,565);
    canvas.toBlob(blob => {
      if (!blob) { status.textContent = "The PNG could not be generated."; return; }
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = star.name.toLowerCase() + "-pleiades.png";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url),30000);
      status.textContent = "Star card exported.";
    },"image/png");
  });
  render();
}
