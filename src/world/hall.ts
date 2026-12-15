import {Model,type Point} from './mesh';
import {ink} from './ink';

const gold='#ffc76a',red='#bd3829',dark='#49252a',ivory='#fff0cf',jade='#22817b';
const {PI}=Math;

// A hip roof lofted from a short ridge to four rising corners. Each course
// has a concave slope, with continuous ridge caps along the diagonal seams.
function roof(m:Model,y:number,w:number,d:number,h:number,ridge:number,tile:string,edge:string){
  const turn=.215*w;
  for(let face=0;face<4;face++){
    const front=face%2===0,sign=face<2?1:-1;
    const point=(u:number,t:number,dy=0):Point=>{
      const a=ridge+(w-ridge)*t;
      return [sign*a*(front?u:1),y+h*(1-t)**1.53+turn*u**6*t**2+dy,sign*d*t*(front?1:-u)];
    };
    const n=front?22:14;
    for(let j=0;j<n;j++){
      const u=2*j/n-1,v=2*(j+1)/n-1;
      for(let k=0;k<5;k++){
        const a=k/5,b=(k+1)/5;
        m.quad(point(u,a),point(v,a),point(v,b),point(u,b),tile);
        // Narrow raised glazed tile ribs share the roof draw call.
        if(j)m.quad(point(u,a,.014),point(u+.014,a,.014),point(u+.014,b,.014),point(u,b,.014),edge);
      }
      m.quad(point(u,1),point(v,1),point(v,1,-.13),point(u,1,-.13),dark);
      m.quad(point(u,1,-.13),point(v,1,-.13),point(v,1,-.17),point(u,1,-.17),gold);
      m.quad(point(u,1,-.17),point(v,1,-.17),point(v,.52,-.34),point(u,.52,-.34),tile);
    }
    for(let k=0;k<5;k++)m.pole(point(1,k/5,.04),point(1,(k+1)/5,.04),.065,edge);
    const [x,cy,z]=point(1,1);
    m.pole([x,cy,z],[x*1.04,cy+.25,z*1.04],.089,gold,.012);
    m.post(x,cy-.37,z,.018,.29,dark);
    m.post(x,cy-.43,z,.082,.12,gold,.04);
  }
  if(ridge){
    m.box(0,y+h,0,2*ridge+.21,.17,.18,edge);
    for(const s of [-1,1]){
      m.pole([s*ridge,y+h,0],[s*(ridge+.2),y+h+.32,0],.15,edge,.045);
      m.post(s*(ridge+.2),y+h+.3,0,.06,.1,gold,.01);
    }
  }else{
    m.post(0,y+h,0,.16,.51,gold,.025);
    m.post(0,y+h+.16,0,.18,.08,gold);
  }
}

function lantern(m:Model,x:number,y:number,z:number,size:number,color='#ed3925'){
  m.at(x,y,z,0,size,()=>{
    m.post(0,.19,0,.022,.39,dark);
    m.post(0,-.24,0,.16,.13,color,.25,12);
    m.post(0,-.11,0,.25,.22,color,.25,12);
    m.post(0,.11,0,.25,.13,color,.16,12);
    for(const s of [-1,1])m.post(0,s*.24-.035,0,.147,.07,gold);
    m.post(0,-.51,0,.048,.25,red,.022);
    m.post(0,-.34,0,.06,.045,gold);
  });
}

function lattice(m:Model,x:number,y:number,z:number,w:number,h:number){
  m.box(x,y,z,w+.12,h+.12,.09,dark);
  m.box(x,y,z+.05,w,h,.04,'#ffda94');
  for(const s of [-1,1]){
    m.box(x+s*w*.31,y,z+.09,.045,h,.046,dark);
    m.box(x,y+s*h*.31,z+.09,w,.045,.046,dark);
  }
  m.box(x,y,z+.09,.045,h,.045,dark);
  m.box(x,y,z+.09,w,.045,.045,dark);
}

function medallion(m:Model,y:number,z:number,r:number,rim:string,fill:string){
  m.pole([0,y,z-.1],[0,y,z],r,rim,r,32);
  m.pole([0,y,z],[0,y,z+.02],r*.89,fill,r*.89,32);
}

export function hall(id:number){
  const m=new Model(712+id,true);
  const tile=['#d88725','#344d58','#245682','#136d66','#743840'][id];
  const edge=['#ffe38b','#779890','#63a6c6','#53b799','#d95734'][id];
  const timber=[red,'#5c3730','#9b3a2b','#82412b',red][id];
  const accent=[jade,'#467951','#2a7385','#227269','#d64b2e'][id];
  const wall=id===1?ivory:id===3?'#edd1a0':'#d85535';
  // Stone plinth, treads, twin doors with brass bosses.
  m.box(0,-.08,0,4.87,.74,3.83,'#9e9990');
  m.box(0,.27,0,4.98,.16,3.98,'#e8d5b0');
  for(let j=0;j<3;j++)m.box(0,.21-j*.115,2.1+.235*j,2.12+j*.14,.25,.26,'#d8c6a4');
  m.box(0,1.85,0,4.25,3.02,2.92,wall);
  m.box(0,1.44,1.52,1.89,2.25,.16,dark);
  for(const s of [-1,1]){
    m.box(.4*s,1.4,1.62,.776,2.11,.1,id===1?timber:'#a52320');
    for(let j=0;j<3;j++)for(const y of [.61,1.05,1.94,2.26])m.box(s*(.15+j*.24),y,1.686,.055,.054,.044,gold);
    m.post(s*.19,1.31,1.73,.062,.23,gold);
    lattice(m,s*1.51,1.55,1.48,.77,1.25);
    m.at(s*2.135,1.62,0,s*PI/2,1,()=>lattice(m,0,0,0,1.77,1.5));
    for(const z of [-1.53,1.8])for(const x of [1,2.15]){
      m.post(s*x,.32,z,.171,.24,'#e6d6b5');
      m.post(s*x,.56,z,.127,2.5,timber,.106,10);
      for(const y of [.57,2.63,2.93])m.post(s*x,y,z,.137,.075,gold);
      for(let j=0;j<3;j++){
        m.box(s*x,2.85+j*.15,z,.32+j*.26,.135,.36+j*.1,j===1?accent:timber);
        m.box(s*x,2.92+j*.15,z,.2,.085,.53+j*.25,j===1?gold:accent);
      }
    }
    lantern(m,s*1.66,2.49,2.15,1.07);
  }
  m.box(0,3.17,0,4.84,.29,3.96,timber);
  m.box(0,3.27,0,4.93,.053,4.07,gold);
  m.box(0,2.795,2.064,2.49,.765,.17,gold);
  roof(m,3.47,2.83,2.35,id===1?1.32:1.07,1.41,tile,edge);

  if(id===1){
    // White garden wall and a circular ink painting with bamboo and brush.
    m.box(0,4.71,0,3.48,1.86,2.32,ivory);
    medallion(m,4.92,1.29,.72,timber,'#fff3cd');
    for(let i=0;i<3;i++){
      const x=-.43+i*.14;
      m.pole([x,4.53,1.34],[x+.18,5.23+i*.08,1.34],.02,jade);
      for(let j=0;j<3;j++)m.pole([x+j*.05,4.7+j*.17,1.34],[x+j*.05+(j%2?.21:-.15),4.82+j*.17,1.34],.055,jade,.004);
    }
    m.pole([.15,4.76,1.37],[.48,5.48,1.37],.066,'#ac5d25');
    m.pole([.15,4.76,1.37],[.07,4.52,1.37],.091,dark,.012);
    roof(m,5.71,2.17,1.61,.83,1.31,tile,edge);
  }else{
    const top=[5.6,0,6.32,5.93,5.3][id];
    const w=id===2?1.29:1.68;
    m.box(0,3.94,0,2*w-.18,.87,1.98,timber);
    m.box(0,4.39,0,2*w+.31,.22,2.68,timber);
    for(const s of [-1,1])for(const side of [-1,1]){
      m.post(s*w,4.38,side*1.12,.114,top-4.35,timber);
      m.box(s*w,top-.2,side*1.12,.43,.16,.52,accent);
    }
    m.box(0,top-.1,0,2*w+.41,.22,2.76,timber);
    if(id===2){
      // Bronze bell suspended in an open tower.
      m.post(0,5.68,0,.075,.55,dark);
      m.post(0,4.72,0,.55,1.01,'#d19441',.39,16);
      m.post(0,4.61,0,.72,.22,gold,.55,16);
      for(const y of [4.92,5.42])m.post(0,y,0,.59-(y-4.92)*.16,.065,gold,undefined,16);
      m.post(0,4.42,0,.083,.32,dark);
    }else{
      m.box(0,4.4+(top-4.4)/2,0,2*w-.07,top-4.4,2.21,dark);
      for(let j=-1;j<=1;j++)lattice(m,j*1.05,(4.4+top)/2,1.14,.89,top-4.72);
      if(id===0){
        medallion(m,5,1.39,.57,gold,jade);
        for(const s of [-1,1]){
          m.box(s*.18,5,1.44,.33,.43,.055,ivory,s*.24);
          m.box(s*.18,4.8,1.46,.34,.055,.06,gold);
        }
      }
      if(id===3){
        m.box(0,4.41,1.46,3.87,.18,.85,'#79412f');
        for(let j=-6;j<=6;j++)m.box(j*.303,4.7,1.81,.069,.57,.071,timber);
        for(const y of [4.62,4.99])m.box(0,y,1.81,3.96,.07,.09,gold);
        for(const s of [-1,1]){
          m.box(s*1.48,5.25,1.38,.44,1.12,.05,ivory);
          for(const y of [4.7,5.8])m.pole([s*1.48-.28,y,1.4],[s*1.48+.28,y,1.4],.055,gold);
          for(let i=0;i<5;i++)m.box(s*1.48,4.93+i*.16,1.43,i%2?.13:.22,.058,.03,dark);
        }
      }
      if(id===4){
        for(let i=-4;i<=4;i++)lantern(m,i*.452,4.66+.016*i*i,1.77,.84,i%2?'#ffbe36':'#fd3924');
        for(const s of [-1,1])for(let i=0;i<3;i++)lantern(m,s*2.38,1.18+i*.68,1.99,.76);
      }
    }
    roof(m,top+.13,w+.64,1.91,id===2?1.53:1.26,id===2?0:.94,tile,edge);
    if(id===3){
      m.box(0,6.88,0,2.08,.91,1.47,timber);
      lattice(m,0,6.95,.74,1.71,.44);
      roof(m,7.35,1.58,1.26,.78,.74,tile,edge);
    }
  }
  return ink(m);
}
