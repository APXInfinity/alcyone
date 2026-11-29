import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";

export function createStage({view, canvas, context, stars, projectStar, onSelect, onInteract, skipMotion, onLoss}) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 160);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.maxDistance = 42;
  controls.minDistance = 11;
  let transition;
  let pending = 0;
  let visible = true;
  let homeDistance = 24;

  const glow = makeGlow();
  const markers = stars.map(star => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map:glow, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending
    }));
    sprite.position.set(...projectStar(star), star.z);
    sprite.scale.setScalar(star.size * 2);
    scene.add(sprite);
    return sprite;
  });

  const dust = new THREE.Sprite(new THREE.SpriteMaterial({
    map:glow, color:0x496fce, opacity:.16, transparent:true, depthWrite:false,
    blending:THREE.AdditiveBlending
  }));
  dust.position.set(-1,-2,-8);
  dust.scale.set(30,14,1);
  scene.add(dust);

  const field = new THREE.BufferGeometry();
  const points = [];
  let seed = 886;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const count = matchMedia("(pointer: coarse)").matches ? 450 : 1100;
  for (let i = 0; i < count; i++) {
    const azimuth = next() * 2 * Math.PI;
    const y = next() * 2 - 1;
    const ring = Math.sqrt(1 - y * y);
    points.push(65 * ring * Math.cos(azimuth), 65 * y, 65 * ring * Math.sin(azimuth));
  }
  field.setAttribute("position", new THREE.Float32BufferAttribute(points,3));
  const fieldMaterial = new THREE.PointsMaterial({color:0xaebfe2, size:.13, transparent:true, opacity:.72});
  scene.add(new THREE.Points(field, fieldMaterial));

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let press;
  const activePointers = new Set();
  canvas.addEventListener("pointerdown", event => {
    activePointers.add(event.pointerId);
    press = activePointers.size === 1 && event.button === 0
      ? {id:event.pointerId,x:event.clientX,y:event.clientY} : undefined;
  });
  canvas.addEventListener("pointercancel", event => {
    activePointers.delete(event.pointerId);
    press = undefined;
  });
  canvas.addEventListener("pointerup", event => {
    activePointers.delete(event.pointerId);
    const start = press;
    press = undefined;
    if (!start || start.id !== event.pointerId || Math.hypot(event.clientX-start.x,event.clientY-start.y)>7) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(2*(event.clientX-bounds.left)/bounds.width-1, 1-2*(event.clientY-bounds.top)/bounds.height);
    ray.setFromCamera(pointer,camera);
    const hit = ray.intersectObjects(markers,false)[0];
    if (hit) onSelect(markers.indexOf(hit.object));
  });

  function refresh() {
    if (!pending && visible && !document.hidden) pending = requestAnimationFrame(render);
  }

  function render(now) {
    pending = 0;
    if (transition) {
      const elapsed = skipMotion() ? 1 : Math.min(1, (now-transition.start)/550);
      const amount = elapsed * elapsed * (3-2*elapsed);
      camera.position.lerpVectors(transition.from,transition.to,amount);
      controls.target.lerpVectors(transition.origin,transition.target,amount);
      controls.update();
      if (elapsed === 1) transition = undefined;
    }
    renderer.render(scene,camera);
    if (transition) refresh();
  }

  controls.addEventListener("change", refresh);
  controls.addEventListener("start", () => {
    transition = undefined;
    onInteract();
  });

  function move(target,to) {
    transition = {target,to,start:performance.now(),from:camera.position.clone(),origin:controls.target.clone()};
    refresh();
  }

  function focus(index) {
    markers.forEach((marker,i) => {
      marker.material.color.setHex(i === index ? 0xffedba : 0xc8dcff);
      marker.scale.setScalar(stars[i].size * (i === index ? 2.5 : 2));
    });
    const target = markers[index].position.clone();
    const distance = Math.max(14, homeDistance * .67);
    const direction = camera.position.clone().sub(controls.target).setLength(distance);
    move(target,target.clone().add(direction));
  }

  function reset() {
    markers.forEach((marker,i) => {
      marker.material.color.setHex(0xc8dcff);
      marker.scale.setScalar(stars[i].size * 2);
    });
    move(new THREE.Vector3(),new THREE.Vector3(0,0,homeDistance));
  }

  function resize() {
    const {clientWidth:width,clientHeight:height} = view;
    if (!width || !height) return;
    camera.aspect = width/height;
    homeDistance = Math.min(40,Math.max(24, 18/camera.aspect));
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    refresh();
  }

  view.append(canvas);
  resize();
  camera.position.set(0,0,homeDistance);
  controls.update();
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(view);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
    else if (pending) {
      cancelAnimationFrame(pending);
      pending = 0;
    }
  });
  visibility.observe(view);
  document.addEventListener("visibilitychange", refresh);
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    visible = false;
    cancelAnimationFrame(pending);
    sizeObserver.disconnect();
    visibility.disconnect();
    document.removeEventListener("visibilitychange",refresh);
    controls.dispose();
    for (const marker of markers) marker.material.dispose();
    dust.material.dispose();
    field.dispose();
    fieldMaterial.dispose();
    glow.dispose();
    renderer.dispose();
    canvas.remove();
    onLoss();
  }, {once:true});
  refresh();
  return {focus,reset};
}

function makeGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"white");
  gradient.addColorStop(.12,"rgba(255,255,255,.98)");
  gradient.addColorStop(.21,"rgba(194,216,255,.65)");
  gradient.addColorStop(.37,"rgba(109,154,255,.28)");
  gradient.addColorStop(1,"rgba(109,154,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(canvas);
}
