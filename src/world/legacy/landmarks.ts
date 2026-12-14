import { Model, type Point } from '../mesh';

const gold = '#ffc25b', pale = '#fff2ac', red = '#ed4228', timber = '#6c242e', lacquer = '#ab2431';
const slate = ['#344561','#414567','#475478','#525783','#69587d'];
const moss = ['#58a566','#779c53','#87b957','#326c60','#438075'];
const flowers = ['#fa649a','#ff90ba','#ffa7bf','#ff7599','#ffb0bc'];
const {PI, sin, cos, abs} = Math;

export function lantern(m: Model, x:number,y:number,z:number,r=.2) {
  m.at(x,y,z,0,r,()=>{
    m.post(0,-.89,0,.59,1.78,'#ff5121',.59,10,true);
    m.post(0,-.85,0,.65,.45,'#ff7722',.98,10,true);
    m.post(0,-.4,0,.98,.84,'#ffae30',.98,10,true);
    m.post(0,.44,0,.98,.41,'#ff7722',.65,10,true);
    for(const h of [-1,.87]) m.post(0,h,0,.54,.15,gold);
    m.post(0,-1.9,0,.13,.91,red,.065);
    m.glow(0,0,0,7.5);
  });
}

export function roof(m:Model,y:number,r:number,h:number,lamps=true) {
  m.box(0,y-.08,0,r*1.67,.2,r*1.67,timber);
  for(let f=0;f<4;f++) m.at(0,y,0,f*PI/2,1,()=>{
    const p=(u:number,t:number):Point => [r*t*u,h*(1-t)**2.25+r*.183*abs(u)**3*t**2,r*t];
    const cols=lamps?18:10;
    for(let i=0;i<cols;i++){
      const a=i*2/cols-1,b=(i+1)*2/cols-1;
      const c = m.pick(['#236580','#2e7385','#1d4b6d','#24567a']);
      for(let j=0;j<6;j++){
        const t=j/6,v=t+1/6;
        m.quad(p(a,t),p(b,t),p(b,v),p(a,v),c,.7+j*.1);
        if(lamps||i===0)m.pole(p(a,t),p(a,v),i===0?.046:.015,i===0?gold:'#67abbb',i===0?.046:.018,4);
      }
      const q=p(a,1),w=p(b,1);
      m.pole(q,w,.07,timber,.07,6);
      const lower=(v:Point):Point=>[v[0],v[1]-.075,v[2]];
      m.pole(lower(q),lower(w),.027,gold,.027,5,true);
      if(lamps&&i%2===0) m.rock(...q,.057,.057,.057,gold);
    }
    const tip=p(1,1);
    m.pole(tip,[r*1.08,tip[1]+.3,r*1.08],.08,gold,.013);
    m.rock(...tip,.095,.12,.095,gold);
    if(lamps){
      const l=r*.87;
      m.post(l,-.28,l,.018,.53,timber);
      lantern(m,l,-.34,l,.19);
    }
  });
}

export function pavilion(m:Model,floors:number) {
  let base=0;
  for(let i=0;i<floors;i++){
    const s=.8**i;
    m.at(0,base,0,0,s,()=>{
      m.box(0,.15,0,4.52,.31,4.52,i?timber:'#a99b91');
      m.box(0,.31,0,4.62,.075,4.62,i?gold:'#ffe1bc');
      m.box(0,1.2,0,3.36,1.7,3.36,timber);
      for(let j=0;j<4;j++)m.at(0,0,0,j*PI/2,1,()=>{
        m.box(0,1.25,1.69,3.2,1.47,.04,'#ffac43',0,true);
        m.box(0,1.38,1.72,3.2,.82,.04,'#ffe790',0,true);
        for(let k=-12;k<=12;k++)m.box(k*.133,1.26,1.75,.019,1.5,.03,timber);
        for(const dy of [.68,.8,1.54,1.79,1.97])m.box(0,dy,1.765,3.3,.044,.04,timber);
        for(let k=-2;k<=2;k++){
          const x=k*1.02;
          if(k || i) {
            m.post(x,.35,2.04,.092,1.76,red);
            for(const a of [.35,.55,1.88]) m.post(x,a,2.04,.118,.078,gold);
            m.box(x,1.96,2.04,.42,.19,.3,lacquer);
            m.box(x,2.08,2.04,.68,.095,.5,gold);
          }
          if(abs(k)===1) m.glow(x,1.24,1.92,2.1,'#ff9828');
        }
        if(!i){
          m.box(0,1.05,1.81,1.22,1.5,.13,lacquer);
          for(const sign of [-1,1]){
            m.box(.54*sign,1.07,1.89,.045,1.4,.05,gold);
            for(let k=0;k<5;k++)m.rock(.1*sign,.68+k*.19,1.9,.043,.044,.04,gold);
          }
          m.box(0,1.96,2.22,1.2,.46,.12,gold);
          m.box(0,1.96,2.3,1.12,.39,.08,'#102c48');
          for(const a of [-.27,0,.27])m.box(a,1.96,2.36,.135,.135,.04,gold,0,true);
        }else{
          for(let k=-7;k<=7;k++)m.box(k*.31,.64,2.25,.064,.62,.07,red);
          for(const a of [.54,.88])m.box(0,a,2.25,4.54,.084,.09,a>.6?gold:red);
        }
        m.box(0,2.19,2.21,4.7,.16,.32,lacquer);
      });
      roof(m,2.36,2.98,i===floors-1?1.64:1.15);
    });
    base+=(i===floors-1?4:2.65)*s;
  }
  m.post(0,base-.18,0,.13,1.27,gold,.009);
  for(let i=0;i<4;i++)m.rock(0,base+i*.185,0,.23-i*.038,.1,.23-i*.038,gold,true);
  m.glow(0,base+.64,0,1.6);
}

export function tree(m:Model,x:number,y:number,z:number,s:number,pink=true,detail=11) {
  m.at(x,y,z,m.rand()*6,s,()=>{
    const bark='#592f45';
    m.pole([0,0,0],[.23,1.1,.17],.29,bark,.17);
    m.pole([.23,1.1,.17],[-.12,1.89,0],.17,bark,.127);
    for(let i=0;i<11;i++){
      const a=i*2.4,d=(i<7?1.45:.7)*(.72+.4*m.rand()), h=1.6+i*.125+m.rand()*.25;
      const u=cos(a)*d,w=sin(a)*d;
      const elbow:Point=[u*.68,h-.63,w*.64];
      m.pole(i<5?[.23,1.1,.17]:[-.12,1.89,0],elbow,.11,bark,.064);
      m.pole(elbow,[u,h,w],.072,bark,.027);
      for(let k=0;k<10;k++){
        const r=.24+m.rand()*.32;
        const xx=u+(m.rand()-.5)*1.1, yy=h+(m.rand()-.5)*.6, zz=w+(m.rand()-.5)*1.1;
        m.rock(xx,yy,zz,r,r*(pink?.73:.5),r,pink?m.pick(flowers):m.pick(moss));
        if(k%2===0) m.rock(xx,yy+.22,zz,.22,.18,.26,pink?'#ffbacd':'#8bc578');
        for(let petal=0;petal<detail;petal++){
          const a=m.rand()*PI*2,v=m.rand()*1.7-.7,ring=Math.sqrt(1-v*v)*r;
          const size=.036+m.rand()*.112;
          m.rock(xx+cos(a)*ring,yy+v*r*.73,zz+sin(a)*ring,size,size*.82,size,
            pink?(v>.5?'#ffcfdb':m.pick(flowers)):m.pick(moss));
        }
      }
    }
  });
}

function ground(m:Model,index:number) {
  m.post(0,-4,0,1.6,3.75,'#36405f',6.09,24);
  m.post(0,-.37,0,6.2,.46,'#497757',6.11,36);
  for(let i=0;i<53;i++){
    const a=2*PI*i/53,x=cos(a),z=sin(a),r=5.23+m.rand()*.6;
    const d=1.76+m.rand()*1.92;
    m.pole([x*(r-2),-d,z*(r-2)],[x*r,-.39,z*r],.14,m.pick(slate),1.05,5);
    m.rock(x*r,-.8,z*r,1,.87,1,m.pick(slate));
    m.rock(x*r,-.23,z*r,.88,.42,.85,m.pick(moss));
    if(i%2){
      let y=0;
      for(let k=0;k<5+m.rand()*8;k++){
        const j=r+.75-k*.045;
        m.rock(x*j,y,z*j,.13,.21,.16,m.pick(moss)); y-=.18;
      }
    }
    const t=r*.62;
    m.rock(t*x,-2.29,t*z,1.32,m.rand()*2.13+1.15,1.3,m.pick(slate));
    if(z<.2 && abs(x)>.5) {
      const h=.4+m.rand()*(index===2?4.1:1.28);
      m.rock(x*r,h*.28,z*r,.9,h*.75,.8,m.pick(slate));
    }
  }
  for(let i=0;i<145;i++){
    const a=m.rand()*2*PI,r=3.74+m.rand()*2.32,x=cos(a)*r,z=sin(a)*r;
    if((abs(x)<1.35 && z>0) || (x>2.3 && x<4.65 && z>2))continue;
    const s=.15+m.rand()*.44;
    m.rock(x,.16,z,s,s*.75,s,m.pick(moss));
    for(let k=0;k<3;k++) m.rock(x+m.rand()*.4,s*.81+.17,z+m.rand()*.33,.065,.076,.065,m.pick([pale,'#ff95c1','#fffcea']),false,true);
  }
  // The stepping stones follow the curve of the rim.
  for(let i=0;i<8;i++){
    const x=sin(i*.79)*.35,z=2.5+i*.47;
    m.box(x,.19-.01*i,z,1.76,.23,.43,'#d9b999',cos(i*.79)*.12);
    if(i%3===1)for(const j of [-1,1]) {
      m.at(x+j*1.15,.21,z,0,.8,()=>{
        m.box(0,.29,0,.22,.65,.22,'#686079');
        m.box(0,.61,0,.56,.09,.56,'#af9a8d');
        m.box(0,.88,0,.4,.47,.4,'#ffde77',0,true);
        m.post(0,1.12,0,.54,.35,'#36476a',.1,4);
        m.glow(0,.87,0,2.6);
      });
    }
  }
  const water = index===1?0:3.47, edge=water===0?6.13:5.02;
  m.rock(water,.15,edge-1.54,1.29,.14,1.73,'#289fae',true,true);
  for(let i=0;i<28;i++){
    const a=i*2*PI/28;
    if(sin(a)>.68)continue;
    const size=.10+m.rand()*.27;
    m.rock(water+cos(a)*1.24,.29,edge-1.54+sin(a)*1.54,size,size*.78,size,m.pick(slate));
  }
  for(let i=0;i<32;i++){
    const x=water+(m.rand()-.5)*1.73,z=edge-2.72+m.rand()*2.68;
    m.box(x,.293,z,.09+m.rand()*.29,.012,.04,'#94f7ff',0,true);
  }
}

export function garden(m:Model) {
  tree(m,-2.15,.1,-1.45,1.93,true,3);
  tree(m,4,.11,1,1,true,2);
  m.at(2.58,.09,-2.1,-.33,.61,()=>pavilion(m,1));
  m.box(0,.19,1.24,2.7,.11,6.4,'#42c5cf');
  const arc=(x:number)=>1.31-.095*x*x;
  m.at(0,0,2.4,.08,1,()=>{
    for(let i=-14;i<14;i++){
      const x=i*.25,h=arc(x);
      m.box(x,h,0,.26,.23,1.54,'#cc6d40');
      for(const z of [-.78,.78]){
        for(const k of [-.16,.35,.64])m.pole([x,h+k,z],[x+.25,arc(x+.25)+k,z],.072,red);
        if(i%2===0){
          m.post(x,h-.34,z,.081,1.21,lacquer);
          m.rock(x,h+.88,z,.108,.14,.108,gold);
        }
      }
    }
  });
}

export function bell(m:Model){
  for(const a of [-2.3,2.3]){
    for(const z of [-.68,.68]){
      m.post(a,0,z,.27,5.44,red,.22);
      for(const h of [.14,.69,4.48,4.86])m.post(a,h,z,.33,.156,gold);
    }
    m.box(a,.31,0,1,.6,2.4,'#70758d');
  }
  m.box(0,5,0,5.88,.41,1.87,timber);
  roof(m,5.38,3.28,1.23);
  m.post(0,4.18,0,.24,.89,gold);
  const rings=[1.78,1.81,1.6,1.5,1.43,1.32,1.23,1.17,1.12,1.02,.76,.37];
  for(let i=0;i<rings.length-1;i++) {
    const y=.99+.294*i;
    m.post(0,y,0,rings[i],.294,i%3===0?'#d89335':'#5e795e',rings[i+1],32);
    if(i%3===0) m.post(0,y,0,rings[i]+.054,.071,gold,rings[i]+.054,32,true);
    if(i%3===2)for(let j=0;j<20;j++)m.rock(cos(j*PI/10)*rings[i],y,sin(j*PI/10)*rings[i],.089,.09,.09,gold);
  }
  m.rock(0,.91,0,.41,.42,.41,gold,true);
  m.glow(0,.83,0,4,'#45ffff');
  for(const x of [-1,1])tree(m,x*4.29,.1,-.71,.85,false,1);
}

export function archive(m:Model){
  for(const s of [-1,1])m.at(3.4*s,.18,-.91,-s*.73,.84,()=>{
    m.box(0,2.11,0,2.9,4.22,.54,timber);
    for(let i=0;i<5;i++){
      for(let j=0;j<10;j++){
        const h=.46+m.rand()*.29;
        m.box(-1.22+j*.27,i*.8+h/2,.33,.23,h,.42,m.pick([red,'#2c887e','#305694','#f6b960']));
        m.box(-1.22+j*.27,i*.8+.2,.55,.21,.054,.04,gold);
      }
      m.box(0,i*.8,.31,3,.109,.66,'#b3452c');
    }
    roof(m,4.21,1.92,1.17,false);
  });
  m.box(0,2.95,0,3.67,4.96,.15,'#e37f38');
  m.box(0,2.95,.12,3.41,4.66,.14,'#ffe4aa',0,true);
  for(const y of [.5,5.38]){
    m.pole([-2.25,y,.03],[2.25,y,.03],.19,timber,.19,12);
    m.pole([-1.87,y,.03],[1.87,y,.03],.255,gold,.255,16);
  }
  m.pole([.44,1,1.8],[3.66,6.64,1.8],.179,'#ac4330',.23,12);
  m.pole([.44,1,1.8],[.95,1.9,1.8],.25,gold,.25);
  m.pole([-.11,.18,1.8],[.5,1.06,1.8],.026,'#201737',.28,12);
  tree(m,-4.1,.1,1.8,.84,true,2);
}

export function festival(m:Model){
  for(const s of [-1,1]){
    m.at(3.7*s,.14,.28,-s*.94,.62,()=>pavilion(m,2));
    m.post(2*s,.09,-1,.24,5.3,red);
    m.post(2*s,.1,-1,.39,.7,gold);
  }
  m.box(0,5.39,-1,5.54,.5,.9,timber);
  m.at(0,0,-1,0,1,()=>roof(m,5.76,3.05,.97,false));
  lantern(m,0,3.22,.26,1.67);
  for(let k=0;k<12;k++)m.post(0,1.99+k*.224,.26,1.66-Math.pow((k-5.5)/5.5,2)*.45,.033,red,undefined,20);
  for(let row=0;row<3;row++) {
    const p=(x:number):Point=>[x,5+row*.87+.048*x*x+(row===1?.16:-.16)*x,2.6-row*3.1];
    for(let j=-7;j<7;j++){
      m.pole(p(j),p(j+1),.025,timber);
      if(j%2===0){ const [x,y,z]=p(j); lantern(m,x,y-.24,z,.23); }
    }
  }
}

export function island(index:number) {
  const m = new Model(8554+index);
  ground(m,index);
  switch(index){
    case 0:
      m.at(0,.11,-.68,0,1,()=>pavilion(m,3));
      tree(m,-4.32,.08,1.02,1.3);
      tree(m,4.35,.08,-.61,1.01);
      tree(m,-2,.16,-4,.82,false);
      break;
    case 1: garden(m); break;
    case 2: bell(m); break;
    case 3: archive(m); break;
    case 4: festival(m); break;
  }
  return m;
}
