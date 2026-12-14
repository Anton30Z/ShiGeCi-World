import {riverWalk,type Walk} from './riverWalk';
import * as T from 'three';
import { island, lantern } from './landmarks';
import {festivalLights} from '../lanterns';
import type {LanternState} from '../rounds';
import { lastPlace, places } from '../places';
import { Model, randomStream, type Glow } from '../mesh';

const { sin, cos, PI, abs, min, max, round } = Math;
const { lerp, damp } = T.MathUtils;
const now = { value: 0 }, viewport = { value: 1 }, bloom = { value: 1 };

// Each luminous window is one point, regardless of the size of its halo.
function lightField(lights: Glow[], motes=false) {
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(l=>l.position.toArray()),3));
  g.setAttribute('color',new T.Float32BufferAttribute(lights.flatMap(l=>new T.Color(l.color).toArray()),3));
  g.setAttribute('radius',new T.Float32BufferAttribute(lights.map(l=>l.size),1));
  const mat = new T.ShaderMaterial({
    uniforms: {now,viewport,bloom}, transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      uniform float viewport, now;
      attribute float radius;
      attribute vec3 color;
      varying vec3 tint;
      void main() {
        vec3 p = position;
        float phase=position.x*4.0+position.y*7.0;
        ${motes?'p.x+=sin(now*.56+phase)*.6; p.y=mod(p.y+now*.39,14.0)-5.0;':''}
        vec4 mv = modelViewMatrix*vec4(p,1.);
        tint=color*(.82+.18*sin(phase+now*2.3));
        gl_PointSize = max(1.0,viewport*radius/-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float bloom;
      varying vec3 tint;
      void main(){
        float d=length(gl_PointCoord-vec2(.5))*2.;
        gl_FragColor=vec4(tint,bloom*pow(max(0.,1.-d),${motes?'1.2':'2.8'})*${motes?'1.0':'.54'});
      }`
  });
  return new T.Points(g,mat);
}

function falls(x:number,z:number,w:number,h:number) {
  const geo=new T.PlaneGeometry(w,h,8,24);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const v=1-geo.attributes.uv.getY(i);
    p.setXYZ(i,p.getX(i)*(1-.48*v),p.getY(i)-h/2,.85*Math.sqrt(v));
  }
  const mat=new T.ShaderMaterial({
    uniforms:{now}, side:T.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;
    uniform float now;
    void main(){
      float u=vUv.x, v=vUv.y;
      float stream=sin(83.*u+sin(45.*u)+.6*sin(6.*v+now*2.));
      float foam=smoothstep(.25,.96,stream+sin(12.*v+now*4.+u*12.)*.45);
      vec3 deep=mix(vec3(.23,.54,.94),vec3(.28,.98,.91),v);
      gl_FragColor=vec4(mix(deep,vec3(.91,1.,1.),foam),smoothstep(.06,.94,v+.09*stream)*.89);
    }`
  });
  const river = new T.Mesh(geo,mat);
  river.position.set(x,.24,z);
  return river;
}

function calligraphy() {
  const canvas = document.createElement('canvas');
  canvas.width=512; canvas.height=768;
  const ctx=canvas.getContext('2d')!;
  ctx.textAlign='center';
  ctx.fillStyle='#30233c';
  ctx.font='bold 146px "KaiTi","Noto Serif SC",serif';
  [...'学无止境'].forEach((c,i)=>ctx.fillText(c,274,157+i*166));
  ctx.fillStyle='#ba2820'; ctx.fillRect(105,574,56,88);
  ctx.fillStyle='#fff4dc'; ctx.font='36px serif';
  ctx.fillText('读',133,610); ctx.fillText('书',133,649);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const sheet=new T.Mesh(new T.PlaneGeometry(3.2,4.45),new T.MeshBasicMaterial({map,transparent:true}));
  sheet.position.set(0,2.96,.201);
  return sheet;
}

function createPlace(index:number) {
  const pos=places[index];
  const group=new T.Group();
  group.position.set(pos.x,pos.y,pos.z);
  const model=island(index);
  const mist=lightField(model.lights);
  const rnd=model.rand;
  group.add(model.finish(),mist);
  const garden=index===1;
  group.add(falls(garden?0:3.47,garden?6.12:5.01,1.32,6.4),falls(garden?1:4.38,garden?6:4.42,.36,4.86));
  const dust=Array.from({length:205},()=>({
    position:new T.Vector3((rnd()-.5)*17,rnd()*14,(rnd()-.5)*14),
    size:.059+rnd()*.112,color:rnd()<.4?pos.tint:'#fff1aa'
  }));
  group.add(lightField(dust,true));
  if(index===3)group.add(calligraphy());
  const rings:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
  if(index===2)for(let i=0;i<4;i++){
    const ring=new T.Mesh(new T.RingGeometry(.989,1,96),new T.MeshBasicMaterial({
      transparent:true,color:'#5ffff8',side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
    }));
    ring.position.y=1.02;
    ring.rotation.x=-PI/2;
    group.add(ring); rings.push(ring);
  }
  // Floating lights occupy real space, so the near lights cross the roof as the camera turns.
  const balloons=new T.Group(), lamps=new Model(246+index);
  for(let i=0;i<(index===4?32:11);i++){
    const a=i*2.4,d=7+rnd()*3.3;
    const x=d*cos(a),z=d*sin(a);
    if(z>0 && abs(x)<5)continue;
    lantern(lamps,x,rnd()*8.7-1,z,rnd()*.19+.082);
  }
  balloons.add(lamps.finish(),lightField(lamps.lights));
  group.add(balloons);
  const target = new T.Mesh(new T.SphereGeometry(4.62,12,8), new T.MeshBasicMaterial({visible:false}));
  target.position.y=1.34;
  group.add(target);
  return {group,target,animate(t:number){
    group.position.y=pos.y+sin(t*.71+index)*.084;
    balloons.position.y=sin(t*.54)*.55;
    balloons.rotation.y=sin(t*.16)*.11;
    rings.forEach((r,i)=>{
      const a=(t*.37+i/4)%1;
      r.scale.setScalar(1.1+5*a);
      r.material.opacity=sin(PI*a)*.76;
      r.position.y=1.05+a*.66;
    });
  }};
}

function passage(){
  const m=new Model(173);
  for(let i=0;i<lastPlace;i++){
    const a=places[i], b=places[i+1];
    for(let j=0;j<12;j++){
      const t=(j+5)/21;
      const x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t)+sin(PI*t)*2.3,z=lerp(a.z,b.z,t)+cos(3*PI*t)*2;
      m.rock(x,y-1.66,z,.64,.7+m.rand(),.95,m.pick(['#3a4762','#565578','#42546d']));
      m.rock(x,y-.86,z,.72,.22,1.08,'#73b06b');
      if(j%3===1)lantern(m,x,y+.46,z,.18);
    }
  }
  const g=new T.Group();
  g.add(m.finish(),lightField(m.lights));
  return g;
}

export interface Flight {
  progress:number;
  pause:boolean;
  inspect:boolean;
  still:boolean;
  game?:LanternState;
  walk?:Walk;
  onSelect:(i:number)=>void;
}

export function startFlight(canvas:HTMLCanvasElement,surface:HTMLDivElement,flight:Flight,report:HTMLElement|null,ready:(ok:boolean)=>void) {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(36,1,.25,88);
  let lanterns:ReturnType<typeof festivalLights>|undefined,previousGame:LanternState|undefined;
  scene.fog=new T.FogExp2('#8082bc',.008);
  const target=new T.Vector3(), mouse=new T.Vector2(), ray=new T.Raycaster();
  const islands = new Map<number,ReturnType<typeof createPlace>>();
  const town=flight.walk?riverWalk(scene,camera,surface,flight,now,lightField,calligraphy):null;
  const route=town?new T.Group():passage(); scene.add(route);
  const load=(i:number)=>{
    if(i<0 || i>lastPlace || islands.has(i))return;
    const site=createPlace(i);
    islands.set(i,site);
    scene.add(site.group);
  };
  let path=flight.progress, yaw=0, orbit=0, lookX=0, lookY=0, panX=0, panY=0, view=0;
  let time=0, w=0,h=0,ratio=0, cap=1.75, visible=true, first=true, dirty=true, hover=false;
  let last=0,frames=0,measure=0, gap=0, request=0;
  let drag:{x:number;y:number;origin:number;id:number;shift:boolean}|null=null;
  if(!town)load(round(path));
  const preload=town?0:window.setInterval(()=>{
    if(document.hidden || flight.pause || !visible)return;
    const next=places.map((_,i)=>i).sort((a,b)=>abs(a-path)-abs(b-path)).find(i=>!islands.has(i));
    if(next===undefined)window.clearInterval(preload);
    else {load(next);dirty=true;}
  },370);
  function hit(e:PointerEvent) {
    if(town)return town.hit(e);
    if(flight.pause || flight.inspect || abs(path-round(path))>.055 || abs(path-flight.progress)>.04)return false;
    mouse.set(e.clientX/w*2-1,1-e.clientY/h*2);
    ray.setFromCamera(mouse,camera);
    const site=islands.get(round(path));
    return !!site && ray.intersectObject(site.target,false).length>0;
  }
  function down(e:PointerEvent) {
    if(flight.pause || !e.isPrimary || e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,origin:orbit,id:e.pointerId,shift:false};
    surface.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent) {
    if(flight.pause || !e.isPrimary)return;
    const dx=e.clientX-(drag?.x??0);
    if(drag) {
      if(Math.hypot(dx,e.clientY-drag.y)>6)drag.shift=true;
      if(drag.shift){
        orbit=drag.origin-dx/max(90,w*.195);
        if(town)orbit=T.MathUtils.clamp(orbit,-.54,.54);
      }
      dirty=true; surface.style.cursor='grabbing';
    }else if(e.pointerType==='mouse'){
      hover=hit(e);
      surface.style.cursor=hover?'pointer':'grab';
      lookX=e.clientX/w-.5; lookY=e.clientY/h-.5;
    }
  }
  function up(e:PointerEvent){
    if(drag?.id===e.pointerId && !drag.shift){
      if(town)town.hit(e,true);
      else if(hit(e))flight.onSelect(round(path));
    }
    reset();
  }
  function reset(){drag=null;lookX=lookY=0;hover=false;surface.style.cursor='grab';}
  function lost(e:Event){e.preventDefault();visible=false;ready(false);}
  function recover(){visible=true;dirty=true;first=true;}
  surface.addEventListener('pointerdown',down);
  surface.addEventListener('pointermove',move);
  surface.addEventListener('pointerup',up);
  surface.addEventListener('pointercancel',reset);
  surface.addEventListener('pointerleave',reset);
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',recover);
  let lastStill=false;
  function frame(ms:number) {
    request=requestAnimationFrame(frame);
    if(!visible || document.hidden || flight.pause) {if(last)town?.clear();last=0; measure=gap=frames=0;return;}
    const width=surface.clientWidth,height=surface.clientHeight;
    if(!width || !height)return;
    const dt=last?min(.066,(ms-last)*.001):.016;
    last=ms;
    const portrait=width/height<=1.09;
    const nextRatio=min(window.devicePixelRatio,portrait?1.35:1.75,cap);
    if(width!==w || height!==h || nextRatio!==ratio){
      w=width;h=height;ratio=nextRatio;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      viewport.value=h*ratio*1.54;
      dirty=true;
    }
    const still=flight.still;
    if(still && !flight.walk?.mode && lastStill && !dirty && path===flight.progress && view===Number(flight.inspect) && previousGame===flight.game)return;
    previousGame=flight.game;
    lastStill=still; dirty=false;
    if(abs(path-flight.progress)>.13 && !drag)orbit=0;
    const ease=(a:number,b:number,k:number)=>still?b:damp(a,b,k,dt);
    path=abs(path-flight.progress)<.0005?flight.progress:ease(path,flight.progress,6.65);
    view=ease(view,Number(flight.inspect),6.4);
    panX=ease(panX,still?0:lookX,4); panY=ease(panY,still?0:lookY,4);
    yaw=ease(yaw,orbit,10);
    bloom.value=ease(bloom.value,hover?1.49:1,8);
    if(!still) time+=dt;
    now.value=time;
    if(town){
      viewport.value=h*ratio*1.12;
      town.frame(w,h,time,dt,path,yaw,panX);
    }else{
    const i=Math.floor(path),j=min(lastPlace,i+1), u=path-i, arc=sin(u*PI);
    load(i); if(u>.001)load(j);
    const a=places[i], b=places[j];
    const mix=(x:number,y:number)=>lerp(x,y,u);
    for(const [id,site] of islands){
      site.group.visible=abs(id-path)<(arc>.13?1.07:.89);
      if(site.group.visible)site.animate(time);
    }
    route.visible=arc>.03;
    const angle=mix(a.yaw,b.yaw)+yaw+panX*.1+(still?0:sin(time*.18)*.035);
    const tilt=mix(a.pitch,b.pitch)+panY*.044+arc*.133;
    const scale=portrait?max(2.3,1.1/camera.aspect):max(1.15,1.69/camera.aspect);
    const distance=(mix(a.distance,b.distance)*lerp(scale,max(.97,.98/camera.aspect),view)+arc*10);
    target.set(mix(a.x,b.x),mix(a.y+a.aim,b.y+b.aim)+arc*1.36,mix(a.z,b.z));
    if(flight.game)target.y+=9;
    camera.position.set(sin(angle)*cos(tilt),sin(tilt),cos(angle)*cos(tilt)).multiplyScalar(distance).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=(portrait?0:-.345)*(1-view);
    camera.projectionMatrix.elements[9]=(portrait?-.387:-.073)*(1-view);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.render(scene,camera);
    if(flight.game){
      lanterns??=festivalLights();
      lanterns.draw(renderer,flight.game,w,h,time,dt,still);
    }
    if(first){ready(true);first=false;}
    frames++;
    if(!measure)measure=ms;
    gap+=dt*1000;
    if(ms-measure>=1250){
      const fps=frames*1000/(ms-measure);
      if(report){
        const {calls,triangles}=renderer.info.render;
        const {geometries,textures}=renderer.info.memory;
        report.innerText=w+'×'+h+' · '+ratio.toFixed(2)+' DPR · '+round(fps)+' fps · '+round(gap/frames)+' ms · '+calls+' calls · '+triangles+' △ · '+geometries+' geo · '+textures+' tex';
      }
      if(!still && fps<32 && frames>5 && ratio>.78)cap=max(.75,ratio*.81);
      else if(!still && fps>54 && cap<1.75)cap=min(1.75,cap+.05);
      frames=gap=0; measure=ms;
    }
  }
  request=requestAnimationFrame(frame);
  return ()=>{
    town?.dispose();
    cancelAnimationFrame(request);window.clearInterval(preload);
    surface.removeEventListener('pointerdown',down);
    surface.removeEventListener('pointermove',move);
    surface.removeEventListener('pointerup',up);
    surface.removeEventListener('pointercancel',reset);
    surface.removeEventListener('pointerleave',reset);
    canvas.removeEventListener('webglcontextlost',lost);
    canvas.removeEventListener('webglcontextrestored',recover);
    for(const world of lanterns?[scene,lanterns.scene]:[scene])world.traverse(obj=>{
      if(obj instanceof T.Mesh || obj instanceof T.Points) {
        obj.geometry.dispose();
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    renderer.dispose();
  };
}
