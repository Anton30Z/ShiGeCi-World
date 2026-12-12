import * as T from 'three';
import {Model} from './mesh';
import type {LanternState} from './rounds';

const gold='#ffc967';
function vessel(index:number) {
  const group=new T.Group();
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const ctx=canvas.getContext('2d')!;
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const shape=Array.from({length:41},(_,i)=>{
    const y=i/20-1;
    return new T.Vector2(Math.sqrt(1-.83*y*y),y*1.07);
  });
  const paper=new T.Mesh(new T.LatheGeometry(shape,64,-Math.PI),new T.MeshBasicMaterial({map:texture}));
  const m=new Model(951);
  for(const sign of [-1,1]){
    m.post(0,sign*1.095-.07,0,.47,.14,'#571729',.47,24);
    for(const h of [-.077,.056])m.post(0,sign*1.095+h,0,.48,.024,gold,.48,24,true);
    m.post(0,sign*1.172-.047,0,.26,.094,gold,.26,20);
  }
  m.post(0,1.18,0,.022,13,'#ffac51');
  m.post(0,-1.41,0,.031,.27,'#fa632d');
  m.rock(0,-1.34,0,.095,.104,.095,gold,true,true);
  for(const sign of [-1,1])for(const x of [-1,1])
    m.pole([0,-1.53+x*.151,0],[sign*.126,-1.53,0],.025,gold);
  m.rock(0,-1.53,0,.094,.095,.094,'#fa4b28',true,true);
  m.post(0,-2.15,0,.089,.47,'#f74423',.035,16,true);
  for(let i=0;i<12;i++){
    const a=i/6*Math.PI;
    m.pole([.052*Math.cos(a),-1.73,.052*Math.sin(a)],[.094*Math.cos(a),-2.14-m.rand()*.08,.094*Math.sin(a)],.0075,gold);
  }
  m.post(0,-1.79,0,.064,.058,gold);
  group.add(paper,m.finish());
  let text='';
  function paint(word:string){
    if(text===word)return;
    text=word;
    const g=ctx.createRadialGradient(1024,512,140,1024,512,583);
    g.addColorStop(0,'#fff8b2');g.addColorStop(.4,'#ffcc63');g.addColorStop(.64,'#ff6524');g.addColorStop(.9,'#de2714');g.addColorStop(1,'#98172b');
    ctx.fillStyle=g;ctx.fillRect(0,0,2048,1024);
    for(let i=0;i<32;i++){
      ctx.fillStyle='#5e191940';ctx.fillRect(0,i*32,2048,4);
      ctx.fillStyle='#fff4b042';ctx.fillRect(0,i*32+4,2048,2);
    }
    for(let i=0;i<16;i++){
      const x=i*128;
      ctx.fillStyle='#69102340';ctx.fillRect(x,0,5,1024);
      for(const y of [36,948]){
        ctx.fillStyle='#ffd06a';
        ctx.fillRect(x,y,128,7);ctx.fillRect(x,y+40,128,5);
        ctx.strokeStyle='#fdb449';
        ctx.lineWidth=5;
        for(let j=0;j<3;j++)ctx.strokeRect(x+j*43+5,y+14,31,19);
      }
    }
    ctx.fillStyle='#ffed9c';ctx.strokeStyle='#b03918';ctx.lineWidth=4;
    ctx.beginPath();ctx.ellipse(1024,512,250,337,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#f59638';ctx.lineWidth=8;
    ctx.beginPath();ctx.ellipse(1024,512,236,320,0,0,Math.PI*2);ctx.stroke();
    ctx.save();ctx.translate(1024,514);ctx.scale(1,1.48);
    ctx.fillStyle='#48102a';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold '+(word.length===1?280:word.length===2?175:120)+'px "KaiTi", "Microsoft Yahei", sans-serif';
    if(word.length<4)ctx.fillText(word,0,0,385);
    else {ctx.fillText(word.slice(0,2),0,-71,350);ctx.fillText(word.slice(2),0,74,350);}
    ctx.restore();
    texture.needsUpdate=true;
  }
  return {group,update(state:LanternState,t:number,width:number,height:number,enter:number,still:boolean,dt:number){
    paint(state.options[index]);
    const selected=state.selected!==null,correct=selected&&state.correct===index, hover=state.hover===index;
    const size=Math.min(width*.132,height*.147);
    const a=t*1.12+index*2.59;
    group.position.set((index-1)*Math.min(width*.314,height*.363),height*.003+size*(Math.sin(a)*.095+enter*2.3),0);
    group.rotation.z=.056*Math.sin(a+.9);group.rotation.y=.09*Math.cos(a);
    const scale=(correct?1.12:!selected&&hover?1.07:selected?.88:1);
    const k=still?1:1-Math.exp(-dt*10);
    group.scale.setScalar(size*T.MathUtils.lerp(group.scale.x/size,scale,k));
    const c=selected?(correct?0x99ffc2:state.selected===index?0xff645b:0x696685):0xffffff;
    paper.material.color.lerp(new T.Color(c),k);
  }};
}

export function festivalLights(){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,12000);
  camera.position.z=5000;
  const veil=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:'#08102d',transparent:true,opacity:.52,depthWrite:false
  }));
  veil.position.z=-2000;
  scene.add(veil);
  const lamps=[0,1,2].map(vessel);
  for(const v of lamps)scene.add(v.group);
  let prev=-1,elapsed=0;
  return {scene,draw(renderer:T.WebGLRenderer,state:LanternState,w:number,h:number,t:number,dt:number,still:boolean){
    if(prev!==state.step){prev=state.step;elapsed=0;}
    elapsed+=dt;
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
    veil.scale.set(w,h,1);
    for(const lamp of lamps)lamp.update(state,still?0:t,w,h,still?0:Math.exp(-elapsed*12),still,dt);
    renderer.autoClear=false;renderer.clearDepth();
    renderer.render(scene,camera);
    renderer.autoClear=true;
  }};
}
