import * as T from 'three';
import {arrival,feet,nearest,R,roll,sites,shops,up} from './globe';
import {explorer} from './explorer';
import {quarter} from './quarter';
import {neighbors} from './neighbors';
import {comic} from './ink';
import {festivalLights} from './lanterns';
import type {Flight} from './scene';

export interface Controls {
  stick:[number,number];teleport:number|null;overview:boolean;jump:boolean;
  onStep:()=>void;near:(id:number)=>void;enter:(id:number)=>void;
}
const {sin,cos,PI,hypot}=Math;
const {damp,clamp,lerp}=T.MathUtils;
export function startPlanet(canvas:HTMLCanvasElement,flight:Flight,input:Controls,report:HTMLElement|null,ready:(ok:boolean)=>void){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.14,240);
  const sun=new T.DirectionalLight('#fff6ed',2.4);
  sun.position.set(-7,R+15,6);sun.target.position.set(0,R,0);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,far:42});
  sun.shadow.normalBias=.022;sun.shadow.bias=-.00037;
  scene.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x8cbbb9,1.22));
  const {globe,blocks}=quarter(),hero=explorer(),fx=comic(renderer);
  const wander=neighbors(globe);
  hero.root.position.y=R+.06;scene.add(globe,hero.root);
  const spawn=(i:number)=>{
    const orientation=arrival(i);
    if(canvas.clientWidth<canvas.clientHeight){
      roll(orientation,0,1.31);
      orientation.premultiply(new T.Quaternion().setFromAxisAngle(up,i%2?.255:-.291));
    }
    return orientation;
  };
  const q=spawn(flight.progress),mapRotation=q.clone();
  let mapping=false;
  const ring=new T.Mesh(new T.RingGeometry(.17,.24,28),new T.MeshBasicMaterial({color:'#ffe38f',side:T.DoubleSide}));
  globe.add(ring);
  const birds=new T.Group();
  const wing=new T.ConeGeometry(.084,.59,3);
  const feather=new T.MeshBasicMaterial({color:'#334951'});
  for(let i=0;i<5;i++)for(const s of [-1,1]){
    const mesh=new T.Mesh(wing,feather);
    mesh.position.set((i-2)*1.25+s*.26,5+sin(i),-13+cos(i)*2);birds.add(mesh);
  }
  birds.position.y=R;scene.add(birds);
  const keys=new Set<string>(),ray=new T.Raycaster(),ground=new T.Sphere(new T.Vector3(),R+.05);
  let dest:T.Vector3|null=null,drag:{x:number;y:number;startX:number;startY:number;id:number;moved:boolean}|null=null;
  let targetQ:T.Quaternion|null=null,last=0,t=0,raf=0,w=0,h=0,walk=0,step=0,facing=PI,air=0,vy=0;
  let pitch=0,turn=0,pan=0,zoom=0,around=-1,stopped=false;
  let frames=0,measure=0,cap=1.65;
  let game:ReturnType<typeof festivalLights>|undefined;
  const clear=()=>{keys.clear();dest=null;drag=null;input.stick=[0,0];turn=0;};
  const key=(e:KeyboardEvent)=>{
    if(flight.pause||flight.game||e.ctrlKey||e.metaKey||e.altKey)return;
    if(['KeyA','KeyD','KeyS','KeyW','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'].includes(e.code)){
      if(e.target instanceof HTMLButtonElement&&e.code==='Space')return;
      e.preventDefault();
      if(e.type==='keyup')keys.delete(e.code);else keys.add(e.code);
      if(e.code==='Space'&&e.type==='keydown'&&!e.repeat)input.jump=true;
    }
  };
  const down=(e:PointerEvent)=>{
    if(drag||flight.pause||flight.game||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId,moved:false};
  };
  const move=(e:PointerEvent)=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
    if(drag.moved){
      if(input.overview)roll(mapRotation,-dx*.067,-dy*.067);
      else {turn+=dx*4.65/Math.max(420,w);pitch=clamp(pitch+dy/h*1.8,-.25,.87);}
      targetQ=null;dest=null;
    }
    drag.x=e.clientX;drag.y=e.clientY;
  };
  const tap=(e:PointerEvent)=>{
    if(drag?.id!==e.pointerId)return;
    const moved=drag.moved;drag=null;if(moved)return;
    ray.setFromCamera(new T.Vector2(e.clientX/w*2-1,1-e.clientY/h*2),camera);
    const pt=ray.ray.intersectSphere(ground,new T.Vector3());
    const hits=ray.intersectObjects(blocks.filter(b=>b.mesh.visible).map(b=>b.mesh));
    if(hits.length&&(!pt||hits[0].distance<pt.distanceTo(camera.position))){
      const item=blocks.find(b=>b.mesh===hits[0].object||b.mesh===hits[0].object.parent);
      if(item&&item.id>=0){input.enter(item.id);return;}
    }
    if(pt&&!input.overview)dest=pt.normalize().applyQuaternion(q.clone().invert());
  };
  const cancel=(e:PointerEvent)=>{if(e.pointerId===drag?.id)drag=null;};
  const lost=(e:Event)=>{e.preventDefault();stopped=true;ready(false);};
  const restore=()=>{stopped=false;ready(true);};
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',clear);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',tap);
  canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restore);
  const pressed=(a:string,b?:string)=>Number(keys.has(a)||!!b&&keys.has(b));
  const local=new T.Vector3();
  function frame(ms:number){
    raf=requestAnimationFrame(frame);
    if(stopped||document.hidden||flight.pause){if(last)clear();last=0;return;}
    const dt=last?clamp((ms-last)*.001,.0001,.05):.016;last=ms;
    if(!flight.still)t+=dt;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const mobile=width<height,ratio=Math.min(devicePixelRatio,cap,mobile?1.5:1.65);
    if(w!==width||h!==height||ratio!==renderer.getPixelRatio()){
      w=width;h=height;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      fx.resize(canvas.width,canvas.height);camera.aspect=w/h;
    }
    if(mapping!==input.overview){mapping=input.overview;clear();if(mapping)mapRotation.copy(q);}
    if(input.teleport!==null){
      targetQ=spawn(input.teleport);input.teleport=null;clear();pitch=0;facing=PI;
    }
    if(targetQ){
      q.slerp(targetQ,flight.still?1:1-Math.exp(-dt*7));
      if(q.angleTo(targetQ)<.001){q.copy(targetQ);targetQ=null;}
    }
    const yaw=turn*(1-Math.exp(-dt*23));turn-=yaw;
    const spin=yaw+(pressed('KeyE')-pressed('KeyQ'))*2.6*dt;
    (mapping?mapRotation:q).premultiply(new T.Quaternion().setFromAxisAngle(up,spin));pan+=spin;
    let x=input.stick[0]+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA');
    let z=input.stick[1]+pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW');
    if(x||z){dest=null;targetQ=null;}
    else if(dest){
      local.copy(dest).applyQuaternion(q);
      if(local.y>.99997)dest=null;
      else{x=local.x*R*3;z=local.z*R*3;}
    }
    if(mapping){roll(mapRotation,x*dt*16,z*dt*16);x=z=0;}
    if(flight.game){x=z=0;clear();}
    const k=Math.max(1,hypot(x,z));x/=k;z/=k;
    const old=feet(q),speed=5.1;
    if(x||z){
      facing=Math.atan2(x,z);
      roll(q,x*dt*speed,z*dt*speed);
      for(const block of blocks){
        local.copy(block.p).applyQuaternion(q);
        if(local.y<.96)continue;
        const d=hypot(local.x,local.z);
        if(d*R<block.r+.32&&d>0){
          const fix=(block.r+.32-d*R)/d;
          roll(q,-local.x*fix,-local.z*fix);
        }
      }
    }
    const pos=feet(q),moved=old.distanceTo(pos)*R;
    if(dest&&moved<.001)dest=null;
    if(!targetQ&&moved<.6&&!mapping){
      step+=moved;
      if(step>7){step=0;input.onStep();}
    }
    walk=damp(walk,(x||z)?Math.min(1,moved/(speed*dt)):0,14,dt);
    if(input.jump&&air===0)vy=5;
    input.jump=false;vy-=dt*13;air=Math.max(0,air+vy*dt);if(!air)vy=0;
    hero.animate(t,dt,walk,facing,air);
    wander(t,pos);
    const site=nearest(pos,sites),shop=nearest(pos,shops);
    const near=shop.distance<4.28&&shop.distance<site.distance?shop.id+5:site.id;
    if(near!==around){around=near;input.near(near);}
    ring.visible=!!dest;
    if(dest){
      ring.position.copy(dest).multiplyScalar(R+.1);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dest);
      ring.scale.setScalar(1+.15*sin(t*6));
    }
    zoom=flight.still?Number(input.overview):damp(zoom,Number(input.overview),6,dt);
    globe.quaternion.copy(q).slerp(mapRotation,zoom);
    const angle=.265+pitch;
    const dist=mobile?4.06:3.99;
    const shift=mobile?.29:.79;
    const far=Math.max(48,42/camera.aspect);
    camera.position.set(shift*(1-zoom),lerp(R+1.47+sin(angle)*dist,far,zoom),lerp(dist*cos(angle),.01,zoom));
    camera.lookAt(shift*(1-zoom),lerp(R+1.47,0,zoom),0);
    camera.fov=lerp(mobile?59:51,67,zoom);camera.updateProjectionMatrix();
    for(const b of blocks){
      local.copy(b.p).applyQuaternion(q).multiplyScalar(R);
      const cover=local.z>.3&&local.z<camera.position.z+b.r&&Math.abs(local.x-shift*local.z/dist)<b.r+.24;
      b.mesh.visible=zoom>.1||local.y>6&&!cover;
    }
    birds.position.x=sin(t*.18)*8;birds.position.y=R-1.4+sin(t*.4)*.5;birds.visible=zoom<.1;
    birds.children.forEach((b,i)=>b.rotation.z=(i%2?1:-1)*(1.19+sin(t*5+Math.floor(i/2))*.4));
    hero.root.visible=zoom<.8;
    fx.draw(scene,camera,t,pan*.21);
    if(flight.game){game??=festivalLights();game.draw(renderer,flight.game,w,h,t,dt,flight.still);}
    if(!frames&&!measure)ready(true);
    frames++;
    if(!measure)measure=ms;
    if(ms-measure>1300){
      const fps=Math.round(1000*frames/(ms-measure));
      if(report)report.textContent=w+'×'+h+' • '+fps+' fps • '+ratio.toFixed(2)+' DPR';
      if(fps<31&&frames>4)cap=Math.max(.8,ratio*.84);
      else if(fps>54)cap=Math.min(1.65,cap+.06);
      frames=0;measure=ms;
    }
  }
  raf=requestAnimationFrame(frame);
  return ()=>{
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',tap);
    canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restore);
    for(const world of game?[scene,game.scene]:[scene])world.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
    });
    sun.shadow.dispose();fx.dispose();renderer.dispose();
  };
}
