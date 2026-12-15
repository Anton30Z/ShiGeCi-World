import {signPhase} from './FlipSign';
import {Chase} from './chase';
import {interior} from './interior';
import * as T from 'three';
import {atCentre,feet,interactionAt,R,roll,sites,shops,up,destinations,atVenue} from './globe';
import {explorer} from './explorer';
import {quarter} from './quarter';
import {neighbors} from './neighbors';
import {comic} from './ink';
import {festivalLights} from './lanterns';
import {venues,type Quality,type Flight} from './city';

export interface Controls {
  radar?:HTMLCanvasElement|null;quality:Quality;target:number;compass:HTMLButtonElement|null;outfit:number;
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
  const {globe,blocks,signs}=quarter(),hero=explorer(),fx=comic(renderer);
  const wander=neighbors(globe);
  hero.root.position.y=R+.06;scene.add(globe,hero.root);
  const spawn=(i:number)=>i>=15?atVenue(i-15):atCentre(i);
  let boardTime=0,boardLanguage=flight.language;
  let presenting=true,framing=1;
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
  let frames=0,measure=0,cap=1.65,lastDraw=0,velocity=new T.Vector2(),stride=0;
  let room:ReturnType<typeof interior>|undefined;
  let game:ReturnType<typeof festivalLights>|undefined;
  const chase=new Chase();
  const clear=()=>{chase.reset();velocity.set(0,0);stride=0;keys.clear();dest=null;drag=null;input.stick=[0,0];turn=0;};
  const key=(e:KeyboardEvent)=>{
    if(flight.pause||flight.visit||flight.game||e.ctrlKey||e.metaKey||e.altKey)return;
    if(['KeyA','KeyD','KeyS','KeyW','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space'].includes(e.code)){
      if(e.target instanceof HTMLButtonElement&&e.code==='Space')return;
      e.preventDefault();
      if(e.type==='keyup')keys.delete(e.code);else keys.add(e.code);
      if(e.code==='Space'&&e.type==='keydown'&&!e.repeat)input.jump=true;
    }
  };
  const down=(e:PointerEvent)=>{
    if(drag||flight.pause||flight.visit||flight.game||e.button!==0)return;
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
  let lastRadar=-Infinity;
  const markers=[...sites,...shops,...destinations];
  function drawRadar(ms:number){
    if(!input.radar||ms-lastRadar<100)return;
    lastRadar=ms;
    const ctx=input.radar.getContext('2d');
    if(!ctx)return;
    ctx.clearRect(0,0,128,128);
    for(const [id,p] of markers.entries()){
      local.copy(p).applyQuaternion(q);
      const range=R*Math.acos(clamp(local.y,-1,1)),goal=id===input.target;
      if(range>17&&!goal)continue;
      const scale=Math.min(53,range*3.1)/Math.max(.0001,hypot(local.x,local.z));
      ctx.fillStyle=goal?'#ffb139':id<5?'#fff8de':id<15?'#79e1ca':'#ff9174';
      ctx.beginPath();ctx.arc(64+local.x*scale,64+local.z*scale,goal?8:id<5?6:4,0,2*PI);ctx.fill();
    }
  }
  function frame(ms:number){
    raf=requestAnimationFrame(frame);
    if(stopped||document.hidden||flight.pause){if(last)clear();last=measure=frames=0;return;}
    const idle=!drag&&!keys.size&&!dest&&!targetQ&&!input.stick[0]&&!input.stick[1]&&!air&&!input.jump&&input.teleport===null&&!flight.game&&Math.abs(zoom-Number(input.overview))<.01&&walk<.015;
    const limit=input.quality==='eco'?30:60;
    if(ms-lastDraw<1000/(idle?(flight.still?8:24):limit)-1)return;
    lastDraw=ms;
    const elapsed=last?ms-last:0;
    const dt=last?clamp((ms-last)*.001,.0001,.05):.016;last=ms;
    if(!flight.still)t+=dt;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const mobile=width<height,ratio=Math.min(devicePixelRatio,input.quality==="eco"?1:input.quality==="high"?1.75:cap,mobile?1.5:1.75);
    if(w!==width||h!==height||ratio!==renderer.getPixelRatio()){
      w=width;h=height;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
      fx.resize(canvas.width,canvas.height);camera.aspect=w/h;
    }
    if(mapping!==input.overview){mapping=input.overview;clear();if(mapping)mapRotation.copy(q);}
    if(flight.visit){
      if(drag||keys.size||dest)clear();
      room??=interior();
      room.draw(flight.visit,w,h,t);
      renderer.info.reset();
      fx.draw(room.scene,room.camera,t,0);
      if(report)report.textContent=w+"×"+h+" • "+renderer.info.render.calls+" calls • "+renderer.info.render.triangles+" △";
      frames=measure=0;return;
    }
    if(input.teleport!==null){
      presenting=input.teleport<5;around=-1;targetQ=spawn(input.teleport);input.teleport=null;clear();pitch=0;facing=PI;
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
    if(!mapping&&(x||z||spin||drag?.moved||input.jump))presenting=false;
    if(mapping){roll(mapRotation,x*dt*16,z*dt*16);x=z=0;}
    if(flight.game){x=z=0;clear();}
    const manual=mapping||!!flight.game||!!targetQ||!!drag||Math.abs(spin)>.0001;
    const travel=chase.step(x,z,dt,manual,!!dest);
    if(travel.yaw){
      q.premultiply(new T.Quaternion().setFromAxisAngle(up,travel.yaw));
      // Rotate residual momentum into the new view before easing.
      const vx=velocity.x,vz=velocity.y;
      velocity.set(vx*cos(travel.yaw)+vz*sin(travel.yaw),vz*cos(travel.yaw)-vx*sin(travel.yaw));
      facing+=travel.yaw;pan+=travel.yaw;
    }
    x=travel.x;z=travel.z;
    const k=Math.max(1,hypot(x,z));x/=k;z/=k;
    if(mapping||flight.game||targetQ)velocity.set(0,0);
    else velocity.lerp(new T.Vector2(x,z),flight.still?1:1-Math.exp(-dt*(x||z?12:21)));
    if(velocity.lengthSq()<.0004)velocity.set(0,0);
    x=velocity.x;z=velocity.y;
    stride=(x||z)?stride+dt:0;
    const old=feet(q),speed=3.1+2.36*clamp((stride-.32)*1.48,0,1);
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
    walk=damp(walk,(x||z)?Math.min(1,moved/(5.46*dt)):0,14,dt);
    if(input.jump&&air===0)vy=5;
    input.jump=false;vy-=dt*13;air=Math.max(0,air+vy*dt);if(!air)vy=0;
    hero.animate(t,dt,walk,facing,air,input.outfit);
    wander(t,pos);
    const near=interactionAt(pos);
    drawRadar(ms);
    if(input.compass){
      const target=destinations[input.target-15]??sites[0];
      local.copy(target).applyQuaternion(q);
      const distance=R*Math.acos(clamp(local.y,-1,1));
      input.compass.style.setProperty('--bearing',Math.atan2(local.x,-local.z)+'rad');
      input.compass.dataset.meters=String(Math.round(distance));
    }
    if(near!==around){around=near;input.near(near);}
    ring.visible=!!dest;
    if(dest){
      ring.position.copy(dest).multiplyScalar(R+.1);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dest);
      ring.scale.setScalar(1+.15*sin(t*6));
    }
    zoom=flight.still?Number(input.overview):damp(zoom,Number(input.overview),6,dt);
    globe.quaternion.copy(q).slerp(mapRotation,zoom);
    framing=flight.still?Number(presenting):damp(framing,Number(presenting),5,dt);
    const angle=.265+pitch+(flight.still?0:.09*walk)+framing*.084;
    const dist=(mobile?4.38:3.99)+(flight.still?0:.86*walk)+framing*(mobile?2.84:3.85);
    const shift=lerp((mobile?.29:.79)*(1-.6*walk),mobile?.06:.35,framing);
    const aim=R+1.47+framing*2.32;
    const far=Math.max(48,42/camera.aspect);
    camera.position.set((shift+framing*1.48)*(1-zoom),lerp(aim+sin(angle)*dist,far,zoom),lerp(dist*cos(angle),.01,zoom));
    camera.lookAt((shift+framing*.64)*(1-zoom),lerp(aim,0,zoom),0);
    camera.fov=lerp(mobile?68:51,67,zoom);camera.updateProjectionMatrix();
    for(const b of blocks){
      local.copy(b.p).applyQuaternion(q).multiplyScalar(R);
      const cover=local.z>.3&&local.z<camera.position.z+b.r&&Math.abs(local.x-shift*local.z/dist)<b.r+.24;
      b.mesh.visible=zoom>.1||local.y>6&&!cover;
    }
    // Reading time only runs while the street is on screen.
    if(boardLanguage!==flight.language||targetQ){
      boardLanguage=flight.language;
      boardTime=0;
    }else if(!mapping&&!flight.game)boardTime+=Math.min(elapsed,250);
    const {page,angle:flip}=signPhase(boardTime,flight.still);
    for(const sign of signs)if(sign.parent?.visible)sign.show(boardLanguage,page,flip);
    birds.position.x=sin(t*.18)*8;birds.position.y=R-1.4+sin(t*.4)*.5;birds.visible=zoom<.1;
    birds.children.forEach((b,i)=>b.rotation.z=(i%2?1:-1)*(1.19+sin(t*5+Math.floor(i/2))*.4));
    hero.root.visible=zoom<.8;
    renderer.info.autoReset=false;renderer.info.reset();
    fx.draw(scene,camera,t,pan*.21);
    if(flight.game){game??=festivalLights();game.draw(renderer,flight.game,w,h,t,dt,flight.still);}
    if(!frames&&!measure)ready(true);
    frames++;
    if(!measure)measure=ms;
    if(ms-measure>1300){
      const fps=Math.round(1000*frames/(ms-measure));
      if(report)report.textContent=w+'×'+h+' • '+fps+' fps • '+ratio.toFixed(2)+' DPR • '+renderer.info.render.calls+' calls • '+renderer.info.render.triangles+' △';
      if(!idle&&input.quality==="auto"&&fps<28&&frames>4)cap=Math.max(.8,ratio*.84);
      else if(!idle&&fps>54)cap=Math.min(1.65,cap+.06);
      frames=0;measure=ms;
    }
  }
  raf=requestAnimationFrame(frame);
  return ()=>{
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',tap);
    canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restore);
    for(const world of [scene,room?.scene,game?.scene])world?.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
    });
    sun.shadow.dispose();fx.dispose();renderer.dispose();
  };
}
