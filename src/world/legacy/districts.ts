import * as T from 'three';
import {Model, type Point} from '../mesh';
import {archive,bell,garden,lantern,pavilion,roof,tree} from './landmarks';
import {places} from '../places';

export const span=18;

const red='#bc342f',umber='#512034',gold='#ffcb65',ivory='#ffe8b5',pine='#1b605c';
const {sin,cos,PI}=Math;

// Hand-painted lacquer signs face the river. Matching HTML targets stay readable on small displays.
function inscription(text:string,x:number,y:number,z:number,w:number,h:number,vertical=false){
  const c=document.createElement('canvas');c.width=vertical?128:512;c.height=vertical?448:156;
  const g=c.getContext('2d')!;
  g.fillStyle=vertical?'#af2330':'#122f42';g.fillRect(0,0,c.width,c.height);
  g.lineWidth=4;g.strokeStyle='#ffcf79';g.strokeRect(6,6,c.width-12,c.height-12);
  g.fillStyle='#ffedb0';g.textBaseline='middle';g.textAlign='center';
  g.font='bold '+(vertical?85:104)+'px KaiTi,STKaiti,serif';
  if(vertical)[...text].forEach((char,i)=>g.fillText(char,64,448*(i+.5)/text.length));
  else g.fillText(text,256,83,465);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  board.position.set(x,y,z);return board;
}

function shop(m:Model,side:number,index:number){
  const hue=[['#13685d','#19629a'],['#da7042','#674070'],['#1e6572','#4f487b'],['#33936d','#be5423'],['#aa3249','#c44622']][index][side>0?1:0];
  m.box(0,1.68,-.9,3.65,3.52,2.7,ivory);
  m.box(0,1.49,.52,3.26,2.76,.24,umber);
  m.box(0,1.53,.68,3.01,2.47,.08,'#ffb253',0,true);
  for(let x=-7;x<=7;x++)m.box(x*.204,1.52,.748,.037,2.56,.05,umber);
  for(const y of [.52,.87,1.91,2.62])m.box(0,y,.756,3.25,.066,.09,umber);
  for(const x of [-1.68,1.68]){
    m.post(x,0,1.78,.085,2.99,red);
    m.post(x,0,1.78,.14,.33,'#777183');
    m.post(x,2.28,1.78,.114,.08,gold);
    m.box(x,1.6,.7,.17,3.4,.24,red);
    lantern(m,x,2.04,2.12,.254);
    m.post(x,2.28,2.12,.017,.45,umber);
  }
  for(let k=0;k<9;k++){
    const x=k*.415-1.66;
    const tone=k%2?hue:ivory;
    m.quad([x-.21,3.41,.62],[x+.21,3.41,.62],[x+.21,2.75,2.25],[x-.21,2.75,2.25],tone);
    m.box(x,2.605,2.25,.415,.29,.05,tone);
    m.box(x,2.466,2.25,.415,.043,.067,gold);
  }
  m.box(0,.43,1.6,3.16,.86,.73,hue);
  m.box(0,.882,1.6,3.32,.104,.89,'#b9703d');
  for(const x of [-1.43,-.55,.55,1.43])m.box(x,.423,1.973,.063,.815,.068,gold);
  for(let i=0;i<16;i++){
    const x=(i%8-3.5)*.346, z=i<8?1.72:1.42;
    const color=m.pick(['#ff4c24','#fab648','#9fc749','#ffb055']);
    if(side===1)m.post(x,.93,z,.107,.26,ivory,.137,9);
    else m.rock(x,1.07,z,.177,.151,.148,color,true);
  }
  m.at(0,0,-.62,0,1,()=>roof(m,3.59,2.31,1,false));
}

function street(m:Model,index:number){
  m.box(0,-.93,-1.66,18,1.72,17.05,'#514461');
  for(let j=0;j<9;j++)for(let k=-6;k<6;k++){
    const x=(k+.5)*1.5,z=j*.809-.026;
    m.box(x,-.055,z,1.49,.102,.795,m.pick(['#c4b2a7','#e6c7a6','#cfb4a1','#e4cdba','#d5b8a6']));
  }
  for(let k=-12;k<12;k++){
    const x=(k+.5)*.75;
    m.box(x,-.375,6.83,.735,.58,.683,m.pick(['#787285','#80788d','#656275']));
    m.box(x,.001,6.9,.739,.108,.69,'#e0bea0');
    if(Math.abs(x)>3.8){
      m.post(x,.045,6.92,.072,.64,red);
      m.post(x,.71,6.92,.089,.072,gold);
      for(const h of [.36,.65])m.box(x,h,6.92,.76,.065,.07,red);
    }
  }
  for(const side of [-1,1]){
    m.at(5.91*side,0,-.48,0,1,()=>shop(m,side,index));
    for(const pos of [3.33,8.42]){
      const x=side*pos;
      m.post(x,0,2.17,.306,.52,red,.434);
      for(let k=0;k<12;k++){
        const a=k*2.39,r=m.rand()*.41;
        m.rock(x+sin(a)*r,.63,2.17+cos(a)*r,.26,.32,.26,pine);
        m.rock(x+sin(a)*r,.9,2.17+cos(a)*r,.106,.138,.097,m.pick(['#ffae44','#f5655d','#ffc5ae']));
      }
    }
    const x=side*3.14;
    m.post(x,0,2.23,.076,3.41,umber);
    m.post(x,.01,2.23,.179,.42,'#514563');
    m.box(x,3.21,2.23,1.17,.116,.116,red);
    m.box(x,3.33,2.23,1.3,.05,.16,gold);
    lantern(m,x-side*.393,2.86,2.23,.249);
    m.post(x-side*.393,3.08,2.23,.02,.17,umber);
    for(let k=0;k<9;k++){
      const r=m.rand()*.27+.127;
      m.rock(side*(2.46+m.rand()*.73),.084,2.74+m.rand()*.97,r,r,r,m.pick(['#799941','#8ea849','#416758']));
    }
  }
  for(let n=0;n<110;n++){
    const x=m.rand()*18-9,z=m.rand()*4+2;
    m.rock(x,.006,z,.052,.012,.026,m.pick(['#fdf1ae','#de6650','#f29b52','#fff6dd']));
  }
  for(let i=0;i<5;i++){
    const x=-7+i*3.5;
    const h=2.5+m.rand()*2.32;
    m.box(x,h/2,-7.2,3.53,h,3,m.pick(['#ddb688','#ebcfa7','#eac695']));
    for(let j=-1;j<=1;j++){
      m.box(x+j*1.1,h-.9,-5.64,.83,1.05,.12,umber);
      m.box(x+j*1.1,h-.9,-5.56,.68,.89,.08,'#ffb952');
    }
    m.at(x,0,-7.1,0,1,()=>roof(m,h,1.99,1.1,false));
  }
}

export function district(index:number){
  const model=new Model(430+index);
  const root=new T.Group();root.position.x=index*span;
  street(model,index);
  if(index===0){
    model.at(0,.01,-.48,0,1,()=>pavilion(model,3));
    root.add(inscription(places[index].hanzi,0,1.976,1.92,1.46,.48));
  }
  if(index===1)model.at(0,0,-1.4,0,.87,()=>garden(model));
  if(index===2)model.at(0,0,-.64,0,1,()=>bell(model));
  if(index===3)model.at(0,0,-.44,0,1,()=>archive(model));
  if(index===4){
    model.at(0,0,-.4,0,.94,()=>pavilion(model,2));
    for(let k=0;k<2;k++){
      const pt=(u:number):Point=>[u,3.8+k*1.41+.046*u*u,2.6-k*1.13];
      for(let j=-8;j<8;j++){
        model.pole(pt(j),pt(j+1),.018,umber);
        const [x,y,z]=pt(j);lantern(model,x,y-.26,z,.236);
      }
    }
  }
  for(const s of [-1,1]){
    if(index!==1) tree(model,s*3.78,.02,-1.42,s<0?1.44:1.26,index!==2,2);
    root.add(inscription(['茶','墨','音','书','福'][index],s*5.9,3.43,1.095,1.07,.46));
    root.add(inscription(places[index].hanzi,s*3.51,2.217,2.27,.46,1.81,true));
    if(index!==1)for(let k=0;k<4;k++)model.box(.04*s,.041*(4-k),2.01+k*.25,3,.08,.27,k%2?'#eac49a':'#c99a88');
  }
  root.add(model.finish());
  return {root,lights:model.lights};
}

export function junk(){
  const m=new Model(73);
  for(let i=-8;i<=8;i++){
    const x=i*.261, w=1.12-.71*(i/8)**2;
    m.box(x,.061+.31*(i/8)**4,0,.27,.333,w,umber);
    m.box(x,.248+.31*(i/8)**4,0,.27,.06,w+.06,'#d89555');
  }
  for(const z of [-.4,.4])for(const x of [-.82,.44])m.post(x,.26,z,.058,1.04,red);
  for(let i=-6;i<6;i++){
    const a=i*.12,b=a+.12;
    const top=(x:number,z:number):Point=>[x,1.41-z*z*.67,z];
    m.quad(top(-1,a),top(.64,a),top(.64,b),top(-1,b),i%2?'#84422c':'#db8a41');
  }
  m.box(-.19,.738,0,1.112,.918,.8,'#ffc363',0,true);
  lantern(m,.977,.91,0,.171);
  return m.finish();
}

export function river(clock:{value:number}){
  const mat=new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`varying vec3 pos;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 pos;
    uniform float clock;
    void main(){
      vec2 q=pos.xz;
      float a=sin(q.y*36.+sin(q.x*2.+q.y*4.+clock)+sin(q.x*6.-clock*.9)*.4+clock*2.);
      float r=sin(q.x*2.+a*.62+sin(q.y*22.+clock+q.x)*.67);
      float k=exp(-.56*abs(q.y-7.1));
      vec3 col=mix(vec3(.048,.48,.57),vec3(.19,.78,.76),.42+.44*r+.14*a);
      col=mix(col,vec3(.06,.22,.35),k*.65);
      col+=vec3(.99,.69,.28)*smoothstep(.64,.97,r)*k*(.52+a*.44);
      col+=vec3(.61,.84,.89)*smoothstep(.86,.99,a)*smoothstep(.2,.88,r)*.61;
      gl_FragColor=vec4(col,1.);
    }`
  });
  const water=new T.Mesh(new T.PlaneGeometry(202,80),mat);
  water.rotation.x=-PI/2;water.position.set(36,-.58,46);return water;
}
