import {boundaries} from "./constellation-bounds.mjs";
import * as T from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {planets,sun,moons,distant,skyStars,patterns,horizontal,orbitDistance} from "./universe-data.mjs";
import {stars,projectStar} from "./pleiades-catalog.mjs";

const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const tau = Math.PI*2;
const cameraPaths={
  observatory:[[0,3,21],[7,5,15],[0,3,-1]],
  solar:[[2,29,34],[-20,21,32],[0,0,0]],
  pleiades:[[0,1,24],[10,4,18],[0,0,0]],
  constellations:[[0,32,21],[12,34,15],[0,0,0]],
  beyond:[[0,10,29],[-8,4,23],[0,0,0]]
};

export function buildUniverse(host, onSelect, onLoss) {
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{antialias:true,powerPreference:"low-power"});
  if(!context) throw new Error("WebGL 2 unavailable");
  const renderer=new T.WebGLRenderer({canvas,context});
  host.append(canvas);
  const camera=new T.PerspectiveCamera(49,1,.1,260);
  const controls=new OrbitControls(camera,canvas);
  controls.enabled=false;
  controls.minDistance=1.5;
  controls.maxDistance=95;
  controls.enableDamping=false;
  const scene=new T.Scene();
  scene.background=new T.Color(0x080c16);
  scene.add(new T.HemisphereLight(0xc0d6ff,0x4c3950,2.2));
  const sphere=new T.SphereGeometry(1,32,20);
  const groups=new Map();
  const pointer=new T.Vector2();
  const ray=new T.Raycaster();
  const glow=texture();
  let state, current, frame=0, last=0, elapsed=0, transition, selected, down;
  let resolution, samples=[], metricsAt=0, autoScale=1, disposed=false;
  let skyUpdated=-Infinity;
  const random=generator(198);
  const field=points(1550,()=>{const a=random()*tau,y=random()*2-1,r=Math.sqrt(1-y*y)*122;return [Math.cos(a)*r,y*122,Math.sin(a)*r]},0xaecefb,.36);
  scene.add(field);

  function invalidate(){if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(draw)}
  function resolutionFor(quality) {
    return quality==="low"?.8:quality==="high"?Math.min(1.7,devicePixelRatio):Math.min(matchMedia("(pointer:coarse)").matches?1.1:1.4,devicePixelRatio)*autoScale;
  }
  function resize(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height)return;
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    resolution=resolutionFor(state?.quality);
    renderer.setPixelRatio(resolution);
    renderer.setSize(width,height,false);
    field.geometry.setDrawRange(0,state?.quality==="low"?460:matchMedia("(pointer:coarse)").matches?850:1550);
    invalidate();
  }
  function mesh(group,id,radius,color,lit=false){
    const material=lit?new T.MeshStandardMaterial({color,roughness:.83}):new T.MeshBasicMaterial({color});
    const object=new T.Mesh(sphere,material);
    object.scale.setScalar(radius);
    group.add(object);
    if(id)object.userData.name=id;
    return object;
  }
  function ring(group,r,color){
    const curve=Array.from({length:97},(_,i)=>V(Math.cos(i/96*tau)*r,0,Math.sin(i/96*tau)*r));
    const line=new T.Line(new T.BufferGeometry().setFromPoints(curve),new T.LineBasicMaterial({color,transparent:true,opacity:.52}));
    group.add(line);return line;
  }
  function halo(group,color,size,x,y,z,opacity=.65){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending}));
    sprite.scale.set(size,size,1);sprite.position.set(x,y,z);group.add(sprite);return sprite;
  }
  function shape(group,geo,color,x,y,z){
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:.4,roughness:.57,side:T.DoubleSide}));
    mesh.position.set(x,y,z);group.add(mesh);return mesh;
  }
  const builders={
    observatory(g){
      shape(g,new T.CylinderGeometry(13,13,.45,64),0x222e46,0,-4,-1);
      const dome=shape(g,new T.SphereGeometry(12,28,14,0,Math.PI*.86,0,Math.PI/2),0x283755,0,-3,-4);
      dome.rotation.y=-.9;dome.material.wireframe=true;
      for(const x of [-10,-6,6,10])shape(g,new T.BoxGeometry(.35,5,.5),0x576789,x,-1,-2);
      const telescope=new T.Group();g.add(telescope);telescope.position.set(3,-.7,-3);telescope.rotation.z=-.72;
      const barrel=shape(telescope,new T.CylinderGeometry(1.04,.85,6,24),0x7287aa,0,1,0);
      barrel.userData.name="Telescope";
      shape(telescope,new T.CylinderGeometry(1.12,1.12,.22,24),0xd0a777,0,4,0);
      shape(g,new T.CylinderGeometry(.7,1.6,3,20),0x556178,3,-2.35,-3);
      halo(g,0x82b2ff,17,8,6,-26);
    },
    solar(g){
      const center=mesh(g,sun.name,1.95,sun.color);
      halo(center,0xffad59,5.3,0,0,0,.9);
      const light=new T.PointLight(0xffce9a,220,100,2);
      g.add(light);
      const orbiters=planets.map((p,i)=>{
        const radius=orbitDistance(p.au);
        ring(g,radius,0x708bb2);
        const carrier=new T.Group();g.add(carrier);
        const body=mesh(carrier,p.name,.24+.36*Math.sqrt(p.radius),p.color,true);
        if(p.name==="Saturn"){
          for(const [j,color] of [[1.47,0xbca180],[1.75,0xe2c791],[2.04,0x7b7368]])ring(body,j,color).rotation.x=.29;
        }
        if(p.name==="Jupiter")for(const lat of [-.47,-.23,.2,.46]){
          const band=ring(body,Math.sqrt(1-lat*lat),0x805945);
          band.position.y=lat;
        }
        const satellites=moons.filter(m=>m.parent===p.name).map((m,j)=>{
          const r=body.scale.x*(1.65+j*.47);
          ring(carrier,r,0x5a6a88);
          return {r,body:mesh(carrier,m.name,.105+j*.025,0xc9c1b4,true),phase:j*1.8};
        });
        return {p,radius,carrier,body,satellites,initial:i*1.76};
      });
      g.add(points(850,()=>{const a=random()*tau,r=orbitDistance(2.2+random()*1.1);return [Math.cos(a)*r,(random()-.5)*.55,Math.sin(a)*r]},0xa28c79,.09));
      g.userData.update=()=>{
        for(const {p,radius,carrier,body,satellites,initial} of orbiters){
          const angle=initial+elapsed/p.period*tau;
          carrier.position.set(Math.cos(angle)*radius,0,Math.sin(angle)*radius);
          body.rotation.y=elapsed/p.spin*tau;
          for(const s of satellites){const a=s.phase+elapsed*.22;s.body.position.set(Math.cos(a)*s.r,0,Math.sin(a)*s.r)}
        }
      };
    },
    pleiades(g){
      for(const star of stars){
        const [x,y]=projectStar(star);
        const object=halo(g,0xb8d5ff,4*star.size,x,y,star.z,1);
        object.userData.name=star.name;
        const core=mesh(g,null,.09*star.size,0xeef6ff);core.position.copy(object.position);
      }
      for(let i=0;i<12;i++)halo(g,0x5575d8,9+random()*12,(random()-.5)*20,(random()-.5)*13,-3-random()*7,.12);
      g.add(points(520,()=>[(random()-.5)*25,(random()-.5)*15,-9+random()*8],0x91a8de,.11));
    },
    constellations(g){
      ring(g,17,0xd0b27b);
      for(const [name,x,z] of [["N",0,19],["E",19,0],["S",0,-19],["W",-19,0]]){
        const label=new T.Sprite(new T.SpriteMaterial({map:labelTexture(name),transparent:true}));
        label.position.set(x,0,z);label.scale.set(2.2,2.2,1);g.add(label);
      }
      const markers=skyStars.map(s=>halo(g,0xc1d3ff,1.35,0,0,0,.95));
      markers.forEach((m,i)=>{m.userData.name=skyStars[i].name});
      const outline=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xc19154,transparent:true,opacity:.43}));
      g.add(outline);
      const lines=patterns.map(()=>new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9caed4})));
      lines.forEach(l=>g.add(l));
      g.userData.update=()=>{
        outline.visible=state.sky.boundaries;
        if(outline.visible){
          const vertices=[];
          for(const path of boundaries){
            let previous;
            for(const [ra,dec] of path){
              const p=horizontal(ra,dec,state.sky.lat,state.sky.lon,state.sky.time);
              if(previous&&previous.y>=0&&p.y>=0)vertices.push(previous.x*17,previous.y*17,previous.z*17,p.x*17,p.y*17,p.z*17);
              previous=p;
            }
          }
          outline.geometry.dispose();outline.geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(vertices,3));
        }
        const pos=skyStars.map(s=>horizontal(s.ra,s.dec,state.sky.lat,state.sky.lon,state.sky.time));
        markers.forEach((m,i)=>{const p=pos[i];m.visible=p.y>=0;m.position.set(p.x*17,p.y*17,p.z*17)});
        patterns.forEach(([,indices],j)=>{
          const result=[];
          for(let i=1;i<indices.length;i++){
            const a=pos[indices[i-1]],b=pos[indices[i]];
            if(a.y>=0&&b.y>=0)result.push(a.x*17,a.y*17,a.z*17,b.x*17,b.y*17,b.z*17);
          }
          lines[j].visible=state.sky.lines;
          lines[j].geometry.dispose();
          lines[j].geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(result,3));
        });
      };
    },
    beyond(g){
      distant.forEach((item,i)=>{
        const node=new T.Group();
        node.position.set((i%4-1.5)*7,(1-Math.floor(i/4))*5-2,-i%3*4);
        g.add(node);
        if(i===3){
          mesh(node,item.name,.75,0x000000);
          halo(node,0xff7a37,4.2,0,0,0,.72);
          for(let j=0;j<7;j++)ring(node,1.0+j*.135,0xff943e).rotation.x=.24;
        }else if(i>=4){
          const galaxy=points(i===6?380:620,()=>{
            const r=Math.sqrt(random())*2.15,a=(i===6?Math.floor(random()*5)*tau/5:Math.floor(random()*3)*tau/3+r*1.65)+(random()-.5)*.43;
            return [Math.cos(a)*r,(random()-.5)*.43,Math.sin(a)*r];
          },item.color,.09);
          galaxy.rotation.x=.6;node.add(galaxy);
          const hit=halo(node,item.color,4.6,0,0,0,.56);hit.userData.name=item.name;
        }else{
          const object=i===2?halo(node,item.color,5,0,0,0,.9):mesh(node,item.name,i===0?1.05:.65,item.color,true);
          object.userData.name=item.name;
          if(i!==1)halo(node,item.color,4,0,0,0,.48);
        }
      });
    }
  };

  function configure(next){
    const previous=state;
    state=next;
    if(next.scene!==current){
      if(groups.has(current))groups.get(current).visible=false;
      current=next.scene;
      if(!groups.has(current)){
        const g=new T.Group();builders[current](g);scene.add(g);groups.set(current,g);
      }
      groups.get(current).visible=true;
      selected=undefined;
      skyUpdated=-Infinity;
      transition={from:camera.position.clone(),target:controls.target.clone(),start:performance.now()};
      if(!previous)transition=undefined;
    }
    if(current==="constellations"&&previous?.sky!==next.sky)skyUpdated=-Infinity;
    const qualityChanged=previous?.quality!==next.quality;
    if(qualityChanged)resize();
    controls.enabled=next.mode!=="cinematic";
    canvas.style.touchAction=controls.enabled?"none":"pan-y";
    controls.rotateSpeed=next.speed;controls.zoomSpeed=next.speed;controls.panSpeed=next.speed;
    if(next.selection!==previous?.selection||next.scene!==previous?.scene){
      selected=undefined;
      groups.get(current).traverse(o=>{if(o.userData.name===next.selection)selected=o});
      if(selected&&controls.enabled&&next.track){
        groups.get(current).updateMatrixWorld(true);
        const target=selected.getWorldPosition(V());
        controls.target.copy(target);
        camera.position.copy(target).add(V(2,2,current==="solar"?5:8));
        controls.update();
      }
    }
    if((previous?.mode!==next.mode||previous?.scene!==next.scene)&&controls.enabled&&!selected)reset();
    invalidate();
  }
  function reset(){
    const [a,,target]=cameraPaths[current??"observatory"];
    camera.position.set(...a);controls.target.set(...target);controls.update();invalidate();
  }
  function draw(now){
    frame=0;
    if(document.hidden||!state)return;
    const dt=last?Math.min(.075,(now-last)/1000):0;
    last=now;
    const g=groups.get(current);
    if(current==="solar"){elapsed+=dt*state.orbit;g.userData.update()}
    if(current==="constellations"&&now-skyUpdated>160){g.userData.update();skyUpdated=now}
    if(!controls.enabled){
      const [a,b,t]=cameraPaths[current];
      const progress=state.reduce?0:state.progress;
      const position=V(...a).lerp(V(...b),progress);
      const target=V(...t);
      if(transition&& !state.reduce){
        const p=Math.min(1,(now-transition.start)/650);
        const ease=p*p*(3-2*p);
        position.lerp(transition.from,1-ease);
        target.lerp(transition.target,1-ease);
        if(p===1)transition=undefined;
      }else transition=undefined;
      camera.position.copy(position);controls.target.copy(target);controls.update();
    }else if(selected&&state.track&&current==="solar"&&state.orbit){
      const target=selected.getWorldPosition(V());
      camera.position.add(target.clone().sub(controls.target));
      controls.target.copy(target);controls.update();
    }
    renderer.render(scene,camera);
    if(dt&&now-metricsAt>1500){samples=[];metricsAt=now}
    if(dt&&dt<.074)samples.push(dt*1000);
    if(samples.length===40){
      const ms=samples.reduce((a,b)=>a+b,0)/samples.length;
      host.dataset.frameMs=ms.toFixed(1);
      if(state.quality==="auto"&&ms>29&&autoScale>.63){autoScale*=.85;resize()}
    }
    if(transition&&!controls.enabled||current==="solar"&&state.orbit>0)invalidate();
  }
  controls.addEventListener("change",invalidate);
  canvas.addEventListener("pointerdown",e=>{down={x:e.clientX,y:e.clientY,id:e.pointerId}});
  canvas.addEventListener("pointerup",e=>{
    if(!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(pointer,camera);
    const available=[];
    groups.get(current)?.traverse(o=>{if(o.visible&&o.userData.name)available.push(o)});
    const hit=ray.intersectObjects(available,false)[0];
    if(hit)onSelect(hit.object.userData.name);
  });
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  const visibility=()=>{last=0;invalidate()};
  document.addEventListener("visibilitychange",visibility);
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();disposed=true;cancelAnimationFrame(frame);observer.disconnect();
    document.removeEventListener("visibilitychange",visibility);controls.dispose();
    scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
    renderer.dispose();canvas.remove();onLoss();
  },{once:true});
  resize();
  return {configure,reset};
}

function points(count,sample,color,size){
  const xyz=Array.from({length:count},sample).flat();
  const geometry=new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  return new T.Points(geometry,new T.PointsMaterial({color,size,sizeAttenuation:true,transparent:true,opacity:.8}));
}
function generator(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647);
}
function texture(){
  const c=document.createElement("canvas");c.width=c.height=128;
  const ctx=c.getContext("2d"),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,"white");g.addColorStop(.13,"#fff");g.addColorStop(.25,"#afcfff90");g.addColorStop(1,"#6297ff00");
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}
function labelTexture(text){
  const c=document.createElement("canvas");c.width=c.height=64;
  const ctx=c.getContext("2d");ctx.font="bold 36px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#eacc94";ctx.fillText(text,32,32);
  return new T.CanvasTexture(c);
}
