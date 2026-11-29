import {chapters,planets,sun,moons,distant,skyStars,patterns,horizontal} from "./universe-data.mjs";
import {stars} from "./pleiades-catalog.mjs";

const get=id=>document.getElementById(id);
const host=get("world");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const params=new URLSearchParams(location.search);
const catalogue={
  observatory:[{name:"Telescope",description:"The dome frames the sky. Follow the chapter below to leave Earth."}],
  solar:[sun,...planets,...moons],
  pleiades:stars.map(s=>({...s,description:s.fact,detail:s.id+" · visual magnitude "+s.mag+(s.type?" · "+s.type:""),
    source:"https://atlas.starparty.ca/asterisms/pleiades-seven-sisters"})),
  constellations:[...skyStars,...patterns.map(([name,,description])=>({name,description,source:"https://www.iau.org/public/themes/constellations/"}))],
  beyond:distant
};
const initialScene=chapters.includes(params.get("chapter"))?params.get("chapter"):"observatory";
const state={scene:initialScene,mode:"cinematic",progress:0,selection:"",quality:"auto",speed:1,track:true,orbit:0,reduce:reduced.matches,
  sky:{lat:11.78,lon:124.89,time:Date.now(),lines:true,boundaries:false,running:false}};
const sceneSelect=get("scene-select");
const objectSelect=get("object-select");
const search=get("object-search");
const consoleStatus=get("console-status");
const timeInput=get("sky-time");
let renderer, scrollFrame=0, timer, skyTimer, loading=false, skyTick=0;
get("full").disabled=true;
get("reset").disabled=true;

function mode(value, scroll=true){
  state.mode=value;
  document.body.dataset.mode=value;
  for(const b of document.querySelectorAll("[data-mode]")){
    if(b.tagName==="BUTTON")b.setAttribute("aria-pressed",String(b.dataset.mode===value));
  }
  if(value==="planetarium")setChapter("constellations");
  if(value!=="cinematic")pause();
  else if(scroll)history.replaceState(null,"","#"+state.scene);
  if(scroll) get(value==="cinematic"?state.scene:"controls").scrollIntoView({behavior:"instant"});
  showTools();
  render();
}
function showTools(){
  get("explorer-tools").hidden=state.mode==="cinematic";
  get("solar-tools").hidden=state.scene!=="solar";
  get("planet-tools").hidden=state.scene!=="constellations";
}
function render(){renderer?.configure({...state})}
function setChapter(name){
  if(!chapters.includes(name))return;
  if(state.scene!==name){
    state.scene=name;state.progress=0;state.selection="";
    search.value="";
  }
  sceneSelect.value=name;
  for(const link of document.querySelectorAll("header nav a")){
    if(link.hash==="#"+name)link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  }
  showTools();
  updateOptions();
  render();
}
function updateOptions(){
  const query=search.value.trim().toLowerCase();
  const found=catalogue[state.scene].filter(x=>x.name.toLowerCase().includes(query));
  const placeholder=new Option(found.length?"Select an object":"No matching objects","");
  objectSelect.replaceChildren(placeholder,...found.map(o=>new Option(o.name,o.name)));
  objectSelect.value=found.some(x=>x.name===state.selection)?state.selection:"";
  updateInfo();
}
function select(name){
  state.selection=name;
  if(name&&![...objectSelect.options].some(x=>x.value===name)){search.value="";updateOptions()}
  objectSelect.value=name;
  updateInfo();
  render();
}
function updateInfo(){
  const o=catalogue[state.scene].find(x=>x.name===state.selection);
  const box=get("object-info");
  const heading=document.createElement("h3"),body=document.createElement("p");
  heading.textContent=o?.name??"Object information";
  body.textContent=o?.description??"Select a celestial object from the list or directly in the scene.";
  box.replaceChildren(heading,body);
  if(!o)return;
  const detail=document.createElement("p");
  if(o.ra!==undefined){
    const p=horizontal(o.ra,o.dec,state.sky.lat,state.sky.lon,state.sky.time);
    detail.textContent="J2000 RA "+o.ra.toFixed(2)+"°, Dec "+o.dec.toFixed(2)+"° · elevation "+p.alt.toFixed(1)+"° · bearing "+p.az.toFixed(1)+"°";
  }else if(o.au!==undefined){
    detail.textContent=o.radius+" Earth radii · "+o.au+" AU from Sun"+(o.period?" · "+o.period+" day orbit":"");
  }else detail.textContent=o.detail??"";
  if(detail.textContent)box.append(detail);
  if(o.name==="Alcyone"&&state.scene==="pleiades"){const p=document.createElement("p");p.textContent="Approx. 440 light-years, 12,258 K and 1,750 solar luminosities. See the original exhibit for the source and size comparison.";box.append(p)}
  if(o.myth){const p=document.createElement("p");p.textContent="Greek mythology: "+o.myth;box.append(p)}
  if(o.name==="Telescope"){const a=document.createElement("a");a.href="#solar";a.textContent="Begin the Solar System chapter";box.append(a)}
  if(o.source){const source=document.createElement("a");source.href=o.source;source.textContent="Source";box.append(source)}
}
function comparison(){
  const key=get("compare").value;
  get("comparison").textContent=planets.map(p=>p.name+" "+p[key]).join(" · ")+" | Orbit shapes, positions, sizes and separation are illustrative. Orbital periods determine simulated angular speed.";
}
function setClock(){
  const lat=get("sky-lat"),lon=get("sky-lon");
  const utc=Date.parse(timeInput.value+"Z");
  if(!lat.value||!lon.value||!lat.checkValidity()||!lon.checkValidity()||!Number.isFinite(utc)){
    consoleStatus.textContent="Enter a valid location and UTC date.";
    return;
  }
  consoleStatus.textContent="";
  state.sky={lat:Number(lat.value),lon:Number(lon.value),time:utc,lines:get("sky-lines").checked,
    boundaries:get("sky-boundaries").checked,running:Boolean(Number(get("sky-rate").value))};
  updateInfo();render();
}
function clockText(time){return new Date(time).toISOString().slice(0,16)}
timeInput.value=clockText(Date.now());
for(const id of ["sky-lat","sky-lon","sky-time","sky-lines","sky-boundaries"])get(id).addEventListener("change",setClock);
get("sky-rate").addEventListener("change",()=>{
  clearInterval(skyTimer);
  setClock();
  const rate=Number(get("sky-rate").value);
  skyTick=performance.now();
  if(rate)skyTimer=setInterval(()=>{
    const now=performance.now();
    if(!document.hidden&&state.scene==="constellations"){
      state.sky={...state.sky,time:state.sky.time+(now-skyTick)*rate};
      timeInput.value=clockText(state.sky.time);updateInfo();render();
    }
    skyTick=now;
  },500);
});

function updateScroll(){
  scrollFrame=0;
  if(state.mode!=="cinematic"||location.hash==="#controls")return;
  const height=innerHeight;
  const active=chapters.map(name=>[name,get(name).getBoundingClientRect()]).find(([,r])=>r.bottom>height*.49);
  if(!active)return;
  const [name,rect]=active;
  if(name!==state.scene)setChapter(name);
  state.progress=Math.max(0,Math.min(1,(height*.25-rect.top)/rect.height));
  render();
}
function scheduleScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll)}
function pause(){
  clearInterval(timer);timer=undefined;get("auto").textContent="Play chapters";
}
get("auto").addEventListener("click",()=>{
  if(timer){pause();return}
  mode("cinematic",false);
  let chapter=chapters.indexOf(state.scene);
  if(chapter===chapters.length-1)chapter=0;
  get("auto").textContent="Pause chapters";
  go(chapters[chapter]);
  timer=setInterval(()=>{
    if(++chapter>=chapters.length){pause();return}
    go(chapters[chapter]);
  },5000);
});
function go(name){
  history.replaceState(null,"","#"+name);
  setChapter(name);
  get(name).scrollIntoView({behavior:reduced.matches?"instant":"smooth"});
}
document.querySelectorAll("header nav a:not(#console-link)").forEach(a=>a.addEventListener("click",event=>{
  event.preventDefault();
  pause();
  const name=a.hash.slice(1);
  if(state.mode!=="cinematic"&&name!=="constellations")mode("explorer",false);
  if(state.mode==="cinematic")go(name);
  else setChapter(name);
}));
document.querySelectorAll("[data-open]").forEach(a=>a.addEventListener("click",()=>{
  mode(a.dataset.open==="constellations"?"planetarium":"explorer",false);
  setChapter(a.dataset.open);
}));
document.querySelectorAll("button[data-mode]").forEach(b=>b.addEventListener("click",()=>mode(b.dataset.mode)));
sceneSelect.addEventListener("change",()=>{
  if(state.mode==="planetarium"&&sceneSelect.value!=="constellations"){const name=sceneSelect.value;mode("explorer",false);setChapter(name)}
  else if(state.mode==="cinematic")go(sceneSelect.value);
  else setChapter(sceneSelect.value);
});
search.addEventListener("input",updateOptions);
objectSelect.addEventListener("change",()=>select(objectSelect.value));
get("compare").addEventListener("change",comparison);
get("orbit-speed").addEventListener("change",event=>{state.orbit=Number(event.target.value);render()});
get("quality").addEventListener("change",event=>{state.quality=event.target.value;render()});
get("camera-speed").addEventListener("change",event=>{state.speed=Number(event.target.value);render()});
get("tracking").addEventListener("click",event=>{
  state.track=!state.track;event.target.setAttribute("aria-pressed",String(state.track));render();
});
get("reset").addEventListener("click",()=>renderer?.reset());
get("full").addEventListener("click",async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await host.requestFullscreen();
  }catch{consoleStatus.textContent="Fullscreen is unavailable in this browser."}
});
get("share-view").addEventListener("click",async()=>{
  const url=new URL(location.href);
  url.searchParams.set("chapter",state.scene);url.searchParams.set("object",state.selection);url.hash="controls";
  try{await navigator.clipboard.writeText(url.href);consoleStatus.textContent="Exploration link copied."}
  catch{const link=document.createElement("a");link.href=url.href;link.textContent="Open or copy this exploration link";consoleStatus.replaceChildren(link)}
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
window.addEventListener("scroll",scheduleScroll,{passive:true});
window.addEventListener("resize",scheduleScroll);
reduced.addEventListener("change",()=>{state.reduce=reduced.matches;render()});

async function load(){
  if(loading||renderer)return;
  loading=true;
  try{
    const {buildUniverse}=await import("./universe-render.mjs");
    renderer=buildUniverse(host,select,()=>{
      renderer=undefined;loading=false;
      get("full").disabled=true;get("reset").disabled=true;
      get("world-status").textContent="3D graphics were interrupted. The observation console still works.";
    });
    get("world-status").textContent="Scroll through the chapters or open Explorer mode for direct camera control.";
    get("full").disabled=!host.requestFullscreen;get("reset").disabled=false;
    render();
  }catch{
    get("world-status").textContent="3D is unavailable. Chapter navigation and the observation console still work.";
    consoleStatus.textContent="Text mode is active.";
  }
}
mode(params.has("chapter")?(initialScene==="constellations"?"planetarium":"explorer"):"cinematic",false);
setChapter(initialScene);
if(catalogue[initialScene].some(x=>x.name===params.get("object")))select(params.get("object"));
comparison();
if(!params.has("chapter"))scheduleScroll();
if("requestIdleCallback" in window)requestIdleCallback(load,{timeout:600});
else setTimeout(load,0);
