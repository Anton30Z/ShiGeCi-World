import * as T from 'three';
import {district,span,junk,river} from './districts';
import {traveler} from './traveler';
import {lastPlace,stalls} from '../places';
import {randomStream,type Glow} from '../mesh';
import type {Flight} from './scene';

const {sin,cos,PI,abs,min,max,round}=Math;
const {clamp,damp,lerp}=T.MathUtils;
export interface Walk {
  stick:[number,number];
  mode:boolean;
  onStep:()=>void;
  onAddress:(index:number)=>void;
  onGame:(id:number)=>void;
  markers:(HTMLButtonElement|null)[];

}
export function riverWalk(scene:T.Scene,camera:T.PerspectiveCamera,surface:HTMLDivElement,flight:Flight,
  clock:{value:number},shine:(lights:Glow[],motes?:boolean)=>T.Points,scroll:()=>T.Mesh){
  const walk=flight.walk!;
  const player=traveler(),boat=junk(),water=river(clock);
  const districts=new Map<number,T.Group>();
  const rnd=randomStream(456);
  const fog=new T.FogExp2('#ffcfaa',.016);
  scene.fog=fog;
  const particles=new T.Group();
  scene.add(player.root,boat,water,particles);
  const petals=new T.InstancedMesh(new T.SphereGeometry(1,4,3),new T.MeshBasicMaterial({color:'#ffbeb6'}),91);
  petals.frustumCulled=false;
  const leaves=Array.from({length:91},()=>[rnd()*20-10,rnd()*10,rnd()*7-1,rnd()*PI]);
  const leaf=new T.Object3D();
  particles.add(petals);
  const motes=shine(Array.from({length:104},()=>({
    position:new T.Vector3(rnd()*18-9,14*rnd(),rnd()*7),
    size:.065+rnd()*.116,color:'#fff4b8'
  })),true);
  particles.add(motes);
  const load=(i:number)=>{
    if(i<0||i>lastPlace||districts.has(i))return;
    const {root,lights}=district(i);
    root.add(shine(lights));
    if(i===3){const sheet=scroll();sheet.position.z-=.44;root.add(sheet);}
    scene.add(root);districts.set(i,root);
  };
  let x=flight.progress*span,z=5.43,cx=x,cz=z,heading=.18,speed=0,zoom=0,yaw=0;
  let goal:T.Vector3|null=null;
  let stepping=false,distance=0;
  const held=new Set<string>(),direction=new T.Vector3(),vec=new T.Vector3(),ray=new T.Raycaster();
  const floor=new T.Plane(new T.Vector3(0,1,0),0);
  const front=new T.Plane(new T.Vector3(0,0,1),-1.72);
  load(round(flight.progress));
  const warm=window.setInterval(()=>{
    if(document.hidden||flight.pause)return;
    const next=[0,1,2,3,4].filter(i=>!districts.has(i)).sort((a,b)=>abs(x-span*a)-abs(x-span*b))[0];
    if(next===undefined)window.clearInterval(warm);
    else load(next);
  },490);
  const key=(e:KeyboardEvent)=>{
    if(!walk.mode||flight.pause||flight.game||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['KeyA','KeyD','KeyW','KeyS','ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.code)){
      e.preventDefault();
      if(e.type==='keydown')held.add(e.code);else held.delete(e.code);
    }
  };
  const clear=()=>{held.clear();walk.stick=[0,0];goal=null;};
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',clear);
  function hit(e:PointerEvent,activate=false){
    if(flight.pause||flight.game)return false;
    ray.setFromCamera(new T.Vector2(e.clientX/surface.clientWidth*2-1,1-e.clientY/surface.clientHeight*2),camera);
    if(ray.ray.intersectPlane(front,vec) && vec.y>.13 && vec.y<8.1){
      const i=clamp(round(vec.x/span),0,lastPlace),dx=vec.x-i*span;
      if(abs(dx)<2.95 && abs(x-i*span)<8){
        if(activate)flight.onSelect(i);
        return true;
      }
      if(abs(abs(dx)-5.91)<1.99 && vec.y<4.3){
        if(activate)walk.onGame(stalls[i][Number(dx>0)]);
        return true;
      }
    }
    if(walk.mode && ray.ray.intersectPlane(floor,vec)){
      if(activate)goal=vec.clone().clamp(new T.Vector3(-7,0,3.18),new T.Vector3(lastPlace*span+7,0,6.5));
      return true;
    }
    return false;
  }
  const pressed=(a:string,b:string)=>Number(held.has(a)||held.has(b));
  function frame(w:number,h:number,t:number,dt:number,progress:number,orbit:number,pan:number){
    const mobile=w/h<=1.09;
    const still=flight.still;
    const ease=(a:number,b:number,k:number)=>still?b:damp(a,b,k,dt);
    const walking=walk.mode&&!flight.game;
    if(!walking){clear();stepping=false;}
    if(walking!==stepping){clear();stepping=walking;}
    const oldX=x,oldZ=z;
    if(walking){
      const ax=walk.stick[0]+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA');
      const az=walk.stick[1]+pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW');
      if(ax||az){goal=null;direction.set(ax,0,az).clampLength(0,1);}
      else if(goal){
        direction.set(goal.x-x,0,goal.z-z);
        if(direction.length()<.09){goal=null;direction.set(0,0,0);}
        else direction.multiplyScalar(3).clampLength(0,1);
      }else direction.set(0,0,0);
      x=clamp(x+direction.x*dt*6.85,-7,lastPlace*span+7);
      z=clamp(z+direction.z*dt*4,3.18,6.45);
      distance+=Math.hypot(x-oldX,z-oldZ);
      if(distance>7){distance=0;walk.onStep();}
      if(round(x/span)!==round(oldX/span))walk.onAddress(round(x/span));
    }else{
      x=ease(x,progress*span,10);z=ease(z,5.43,8);
    }
    const dx=x-oldX,dz=z-oldZ;
    const moving=Math.hypot(dx,dz)>.002;
    speed=ease(speed,moving?1:0,12);
    heading=moving?Math.atan2(dx,dz):.22;
    player.root.position.set(x,.004,z);
    player.root.scale.setScalar(lerp(mobile?1.35:1.16,1.16,zoom));
    player.animate(t,still?1:dt,still?0:speed,heading);
    zoom=ease(zoom,walking?1:0,5);
    cx=ease(cx,x,walking?6:16);cz=ease(cz,z,7);
    const districtId=clamp(round(cx/span),0,lastPlace);
    load(districtId);
    for(const [i,d] of districts)d.visible=abs(i*span-cx)<(mobile?17:29);
    const drift=still?0:sin(t*.19)*.016;
    yaw=ease(yaw,clamp(orbit,-.54,.54)+pan*.068+drift,8);
    const angle=yaw+lerp(mobile?.038:.156,.04,zoom)+sin(cx/span*PI)*.12;
    const fov=mobile?53:42;
    const dist=mobile?max(21.5,9/camera.aspect):17.9;
    const r=lerp(dist, mobile?8.66:7.81,zoom);
    const focusZ=lerp(1.18,cz-.58,zoom);
    const focusY=lerp(mobile?2.35:2.17,1.53,zoom)+(flight.game?8:0);
    const pitch=lerp(mobile?.12:.184,.204,zoom);
    camera.fov=fov;
    camera.position.set(cx+sin(angle)*r,focusY+sin(pitch)*r,focusZ+cos(angle)*r);
    camera.lookAt(cx,focusY,focusZ);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=(mobile?0:-.226)*(1-zoom);
    camera.projectionMatrix.elements[9]=mobile?lerp(-.205,-.056,zoom):-.045;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    particles.position.x=cx;
    leaves.forEach(([a,b,c,d],k)=>{
      leaf.position.set(a+sin(t*.87+d)+sin(t*.23+b)*1.2,((b-t*.68)%10+10)%10,c+cos(d+t*.48)*.55);
      leaf.scale.set(.063,.015,.039);
      leaf.rotation.set(t*1.5+d,d+t,t+c);
      leaf.updateMatrix();petals.setMatrixAt(k,leaf.matrix);
    });
    petals.instanceMatrix.needsUpdate=true;
    boat.position.set(cx+sin(t*.115)*6.1,-.57+sin(t*1.6)*.048,9.15);
    boat.rotation.set(.03*sin(t*2),.09,.023*cos(t*1.4));
    for(let i=0;i<walk.markers.length;i++){
      const el=walk.markers[i];if(!el)continue;
      const id=Math.floor(i/2);
      vec.set(id*span+(i%2?5.91:-5.91),2.86,1.76).project(camera);
      const show=vec.z<1&&vec.z>-1&&abs(vec.x)<1-124/w&&vec.y>-.33&&vec.y<.67 && (walking||id===districtId);
      el.hidden=!show;
      if(show)el.style.transform='translate(-50%,-100%) translate('+round(w*(1+vec.x)/2)+'px,'+round(h*(1-vec.y)/2)+'px)';
    }
  }
  return {hit,frame,clear,dispose(){
    window.clearInterval(warm);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',clear);
    petals.dispose();
  }};
}
