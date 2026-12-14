import * as T from 'three';
import {Model,randomStream,type Point} from './mesh';
import {ink} from './ink';
import {R,destinations,sites,schools,shops,routes,roads,ponds,frameAt,offset,nearest,doors,atVenue,feet} from './globe';
import {venues,type Venue} from './city';
import {places} from './places';
const {PI,sin,cos}=Math;
const cream='#f4efcf',brick='#cd5342',wood='#684747',dark='#34414c',teal='#327876',sun='#ffb949',glass='#749d9f';
const signs=['玉块','词雨','拼字','水墨','听音','声调','部首','接龙','配对','对话'];
function sign(text:string,w:number,h:number,x:number,y:number,z:number,color:string){
  const c=document.createElement('canvas');c.width=512;c.height=160;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle=color;ctx.fillRect(0,0,512,160);
  ctx.strokeStyle=cream;ctx.lineWidth=4;ctx.strokeRect(9,9,494,142);
  ctx.fillStyle=cream;ctx.font='bold 108px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,256,86,465);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);return mesh;
}
function lamp(m:Model,x:number,y:number,z:number){
  m.post(x,y-.42,z,.022,.86,sun);
  m.oval(x,y,z,.217,.28,.217,brick);
  for(const d of [-1,1])m.post(x,y+d*.24-.033,z,.112,.066,sun);
}
function house(id:number){
  const m=new Model(331+id,true),g=new T.Group(),main=id<5,shop=id>=5&&id<15;
  const paint=[brick,teal,'#40739a','#765170','#c05735'][id%5];
  const width=main?4.6:3.72,w=width/2;
  const height=main?[5.4,4.97,6.14,5.76,5.08][id]:shop?3.24:3.6+m.rand()*4.1;
  const wall=main?[cream,"#f8c8ac","#c8dcc4","#f7e3b0","#eb9868"][id]:m.pick(['#ffe5b7','#dfdec7','#e9e6d9','#a9c5b2','#ffcfaa']);
  m.box(0,height*.5-.21,0,width,height+.42,3.22,wall);
  m.box(0,.11,0,width+.17,.47,3.34,'#aba190');
  m.box(0,height,0,width+.2,.195,3.46,dark);
  m.box(0,1.17,1.63,1.19,2.32,.109,wood);
  m.box(.02,1.47,1.695,.93,1.41,.045,glass);
  m.box(.38,1.02,1.75,.064,.31,.08,cream);
  for(const s of [-1,1]){
    const x=s*(w+.59)/2;
    m.box(x,1.43,1.66,w-.89,1.53,.09,dark);
    m.box(x,1.43,1.72,w-.99,1.39,.05,glass);
    m.box(x,1.43,1.76,.045,1.39,.05,cream);
    m.box(x,.684,1.79,w-.78,.124,.21,paint);
    m.post(s*(w-.1),-.1,1.64,.096,height+.18,main?brick:wood);
    for(let level=3.72;level<height-.32;level+=1.9){
      for(let n=-1;n<=1;n++){
        m.box(s*(w*.53)+n*.443,level,1.638,.421,1.15,.061,dark);
        m.box(s*(w*.53)+n*.443,level,1.676,.346,1.062,.042,glass);
        m.box(s*(w+.01),level,n*.51,.06,1.06,.45,glass);
      }
      m.box(s*(w*.53),level-.63,1.77,1.52,.12,.42,cream);
    }
    m.box(s*(w+.08),1.91,.68,.199,.512,.81,'#cccab8');
    for(let k=0;k<4;k++)m.box(s*(w+.19),1.76+k*.096,.68,.03,.03,.62,dark);
  }
  if(main){
    for(const y of [2.99,height]){
      for(const s of [-1,1])for(let n=-6;n<6;n++){
        const p=(k:number,r:number):Point=>[(w+.45)*k/6,y+.75*(1-r)+.39*(k/6)**4*r,s*2.27*r];
        m.quad(p(n,0),p(n+1,0),p(n+1,1),p(n,1),dark);
        m.pole(p(n,1),p(n+1,1),.061,teal);
        m.pole(p(n,0),p(n,1),.04,'#53636a');
      }
      m.pole([-w-.6,y+.8,0],[w+.6,y+.8,0],.11,wood);
    }
    for(const d of [-1,1])lamp(m,d*1.87,2.49,2);
  }else{
    for(let i=0;i<10;i++){
      m.box((i-4.5)*width/10,2.48,1.92,width/10,.11,.73,i%2?paint:cream);
      m.box((i-4.5)*width/10,2.36,2.25,width/10,.22,.07,i%2?paint:cream);
    }
    m.box(.45,height+.29,-.27,1.22,.56,.9,'#99a6a0');
    m.post(-1,height,0,.026,1.47,dark);
    m.box(-1,height+1.33,0,.72,.03,.029,dark);
  }
  if(main||shop){
    m.box(0,2.758,1.77,2.51,.695,.26,wood);
    g.add(sign(main?places[id].hanzi:signs[id-5],2.42,.626,0,2.757,1.91,paint));
    for(const d of [-1,1]){
      m.post(d*(w-.2),0,2,.173,.41,'#ac6849',.239);
      for(let j=0;j<5;j++)m.rock(d*(w-.2)+m.rand()*.29-.145,.45+m.rand()*.36,2,.14,.245,.184,'#489461',true);
    }
  }
  if(main){
    // Corner shop curtains and weighted fabric flags.
    for(const s of [-1,1]){
      m.pole([s*1.82,3.9,1.69],[s*1.82,3.9,2.45],.038,wood);
      m.box(s*1.82,3.364,2.4,.52,1.09,.038,paint);
      for(let j=0;j<3;j++)m.box(s*1.82,2.9+.072*j,2.426,.45,.026,.02,sun);
      m.post(s*1.82,3.53,2.44,.125,.023,cream,.124,12);
      for(let j=0;j<3;j++){
        const x=s*(1.09+.227*j);
        m.box(x,1.27,1.78,.164,.3+j*.075,.061,[sun,cream,brick][j]);
      }
    }
    if(id===2){
      m.post(0,height+.37,0,.66,1.02,sun,.49,12);
      m.post(0,height+1.35,0,.529,.17,wood,.52,12);
      m.post(0,height+.34,0,.81,.16,wood,.68,12);
    }
    if(id===4)for(let j=-4;j<=4;j++)lamp(m,j*.49,4.36+j*j*.034,2.1);
  }
  g.add(ink(m));return g;
}
function streetProp(id:number){
  const m=new Model(id+40,true);
  if(id%4===0){
    m.post(0,-.17,0,.066,3.5,dark);
    for(let i=0;i<4;i++)m.post(0,i*.2,0,.076,.108,sun);
    m.box(.38,3.27,0,.86,.092,.088,dark);lamp(m,.714,2.89,0);
    m.box(0,1.67,0,.28,.526,.155,teal);
  }else if(id%4===1){
    m.box(0,.91,0,1.07,1.94,.66,teal);
    m.box(0,1.247,.34,.921,1.101,.066,cream);
    for(let j=0;j<3;j++)for(let i=0;i<5;i++)m.post((i-2)*.167,.79+j*.34,.399,.054,.222,[brick,glass,sun][(i+j)%3]);
    m.box(0,.314,.34,.691,.175,.053,dark);
  }else if(id%4===2){
    for(const d of [-1,1])m.box(d*.71,.223,0,.098,.54,.47,dark);
    for(let j=0;j<3;j++)m.box(0,.467,j*.18-.18,2,.081,.17,'#c58b5b');
    m.box(0,.794,-.21,2,.287,.074,'#c58b5b');
  }else{
    m.pole([0,-.21,0],[0,2.61,0],.14,wood,.071);
    for(let j=0;j<8;j++){
      const x=cos(j*2.4)*.779,z=sin(j*2.4)*.779,y=2.4+m.rand()*.99;
      m.pole([0,1.465,0],[x,y,z],.072,wood,.034);
      m.rock(x,y,z,.818,.741,.819,id%3?'#419369':'#ed9a91',true);
    }
  }
  return ink(m);
}
function storefront(venue:Venue){
  const m=new Model(867+venue.id,true),g=new T.Group();
  const tea=venue.key==='tea',market=venue.key==='market',station=venue.key==='station';
  const color=venue.color;
  m.box(0,1.85,0,4.32,4.24,3.46,tea?'#ffe7b0':'#ffe2bb');
  m.box(0,1.15,1.8,3.95,2.55,.1,wood);
  m.box(0,1.07,1.889,1.21,2.18,.085,'#3f534e');
  for(const s of [-1,1]){
    m.box(s*1.29,1.36,1.879,1.03,1.36,.075,tea?'#ffbc69':glass);
    for(let k=-2;k<=2;k++)m.box(s*1.29+k*.21,1.37,1.934,.038,1.39,.04,wood);
    m.box(s*1.29,1.63,1.946,1.07,.042,.07,wood);
    m.post(s*1.98,-.18,2,.093,3.25,brick);
    lamp(m,s*1.76,2.39,2.24);
    if(tea||market){
      m.box(s*1.37,.36,2.15,1.06,.78,.48,wood);
      for(let k=0;k<5;k++){
        if(market)m.oval(s*1.37+k*.19-.38,.84,2.19,.12,.12,.124,k%2?brick:sun);
        else m.post(s*1.37+k*.19-.38,.738,2.17,.065,.196,cream,.09);
      }
    }
  }
  for(let k=-6;k<=6;k++){
    const x=k*.37,h=3.16+.26*(k/6)**4;
    m.box(x,h,1.93,.375,.128,1.47,market&&k%2?cream:color);
    m.box(x,h-.18,2.61,.373,.32,.07,market&&k%2?cream:color);
    m.box(x,h-.3,2.655,.371,.037,.013,sun);
  }
  m.box(0,4,0,4.92,.23,3.96,dark);
  if(station){
    m.oval(0,4.36,1.89,.72,.72,.088,dark);
    m.oval(0,4.36,1.98,.636,.636,.036,cream);
    m.pole([0,4.36,2.024],[.23,4.66,2.024],.029,dark);
    m.pole([0,4.36,2.024],[-.38,4.53,2.024],.023,dark);
  }else{
    for(const s of [-1,1])for(let x=-12;x<=12;x++){
      const h=4.18+.43*(x/12)**4;
      m.pole([x*.2,5.22,0],[x*.2,h,s*2.06],.123,dark);
      m.oval(x*.2,h,s*2.06,.104,.105,.14,teal);
    }
    m.box(0,5.24,0,5.14,.174,.25,teal);
  }
  m.box(0,2.474,2.38,2.49,.65,.146,wood);
  g.add(sign(venue.hanzi,2.34,.547,0,2.476,2.461,color),ink(m));
  return g;
}
function cart(id:number){
  const m=new Model(id,true);
  const paint=[sun,teal,brick,'#f2986a',glass][id];
  m.box(0,.598,0,1.54,.64,2.75,paint);
  m.box(0,1.34,-.602,1.55,.91,1.52,cream);
  m.box(0,1.24,.75,1.43,.77,1.04,glass);
  m.box(0,1.67,.75,1.54,.109,1.25,paint);
  m.box(0,.41,1.43,1.6,.167,.167,dark);
  m.box(0,.57,1.39,.6,.181,.03,teal);
  for(const side of [-1,1]){
    m.box(side*.704,1.25,1.255,.091,.803,.084,paint);
    m.box(side*.808,1.245,.98,.254,.244,.132,dark);
    m.box(side*.81,1.31,-.6,.087,.121,1.52,paint);
    m.box(side*.81,1.441,-.6,.087,.036,1.52,paint);
    m.pole([side*.53,.696,1.374],[side*.53,.696,1.441],.168,cream,.16,12);
    for(const z of [-.89,.89]){
      m.pole([side*.629,.259,z],[side*.82,.259,z],.297,dark,.297,16);
      m.pole([side*.82,.259,z],[side*.841,.259,z],.139,cream,.139,10);
    }
  }
  return ink(m);
}
export function quarter(){
  const globe=new T.Group();
  const blocks:{p:T.Vector3;r:number;mesh:T.Object3D;id:number}[]=[];
  const terrain=new Model(40,true),rnd=randomStream(214);
  const surface=new T.Mesh(new T.SphereGeometry(R,160,100),new T.MeshLambertMaterial({color:'#88c27d'}));
  surface.receiveShadow=true;globe.add(surface);
  for(const [idx,line] of routes.entries()){
    const strip=(a:number,b:number,y:number,color:string,dashed=false)=>{
      let l:Point,r:Point;
      for(let j=0;j<line.length;j++){
        const p=line[j],dir=line[Math.min(line.length-1,j+1)].clone().sub(line[Math.max(0,j-1)]).normalize();
        const side=dir.cross(p).normalize();
        const point=(x:number)=>p.clone().multiplyScalar(R).addScaledVector(side,x).normalize().multiplyScalar(R+y+idx*.0011).toArray() as Point;
        const u=point(a),v=point(b);
        if(j&&(!dashed||j%5<3))terrain.quad(l!,r!,v,u,color);
        l=u;r=v;
      }
    };
    for(let j=0;j<12;j++)strip(-3+j*.5,-2.5+j*.5,.029,j<2||j>=10?'#d7d6bd':'#789799');
    for(const s of [-1,1])strip(1.76*s,1.839*s,.047,cream);
    strip(-.049,.049,.047,'#f8eabb',true);
  }
  for(const [i,p] of sites.entries()){
    for(let k=0;k<6;k++){
      const v=(x:number,z:number)=>offset(p,x,z).multiplyScalar(R+.063).toArray() as Point;
      const x=(k-2.8)*.53;
      terrain.quad(v(x,3.49),v(x+.29,3.49),v(x+.29,4.46),v(x,4.46),cream);
    }
    // Utility lines sag between upright poles on opposite sides of the street.
    const wire=(k:number,z:number):Point=>offset(p,(k-8)*.686,z).multiplyScalar(R+4.52+.015*(k-8)**2).toArray() as Point;
    for(const z of [-2.26,-2.54]){
      for(let k=0;k<16;k++)terrain.pole(wire(k,z),wire(k+1,z),.012,dark,.012,4);
      for(const k of [0,16])terrain.pole(offset(p,(k-8)*.686,z).multiplyScalar(R).toArray() as Point,wire(k,z),.042,dark);
    }
    if(i===0){
      for(let k=-4;k<=4;k++){
        const a=(k:number):Point=>offset(p,k*.975,2.08).multiplyScalar(R+4.36+k*k*.029).toArray() as Point;
        if(k<4)terrain.pole(a(k),a(k+1),.018,dark);
        const [x,y,z]=a(k);lamp(terrain,x,y-.31,z);
      }
    }
    const v=offset(p,2.51,4.8);
    place(v,streetProp(4*i),Math.PI,.21);
  }
  for(const p of ponds){
    for(let k=0;k<48;k++){
      const arc=(j:number,r:number)=>offset(p,r*cos(j*PI/24),r*sin(j*PI/24)).multiplyScalar(R+.015).toArray() as Point;
      for(let i=0;i<9;i++)terrain.quad(arc(k,i*.42),arc(k+1,i*.42),arc(k+1,(i+1)*.42),arc(k,(i+1)*.42),i===8?'#ffdb9a':'#49bfc4');
    }
  }

  function place(p:T.Vector3,mesh:T.Object3D,yaw:number,r:number,id=-1){
    mesh.position.copy(p).multiplyScalar(R);
    mesh.quaternion.copy(frameAt(p));mesh.rotateY(yaw);globe.add(mesh);
    blocks.push({p,mesh,r,id});
  }
  schools.forEach((p,i)=>place(p,house(i),i%2?-1.06:1.06,2.80,i));
  shops.forEach((p,i)=>place(p,house(i+5),i%2?-PI/2:PI/2,2.67,i+5));
  for(const [i,p] of sites.entries()){
    place(offset(p,i%2?3.91:-3.91,-6.52),cart(i),i%2?-.34:.34,1.85);
    for(const s of [-1,1]){
      if(i>0&&s===(i%2?-1:1))place(offset(p,s*5.5,1.18),house(20+i+(s+1)*3),-s*PI/2,2.43);
      place(offset(p,s*3.13,9.54),streetProp(s>0?1:3),-s*PI/2,.49);
    }
  }
  function clear(p:T.Vector3,r:number){
    return nearest(p,arrivals).distance>r+2&&blocks.every(b=>b.p.distanceTo(p)*R>b.r+r+.61)&&nearest(p,doors).distance>r+1.2&&nearest(p,ponds).distance>r+3.42;
  }
  const arrivals=destinations.map((_,i)=>feet(atVenue(i)));
  for(const [i,p] of destinations.entries()){
    const venue=venues[i];
    place(p,storefront(venue),venue.yaw,2.68,venue.id);
    if(!i)continue;
    // Tile the square in tangent coordinates, then project it onto the planet.
    const tile=(x:number,z:number)=>offset(p,x,z).multiplyScalar(R+.082).toArray() as Point;
    for(let x=-5;x<5;x++)for(let z=-2;z<10;z++){
      terrain.quad(tile(x,z),tile(x+1,z),tile(x+1,z+1),tile(x,z+1),
        Math.abs(x+.5)>3?'#a8b5ac':(x+z)%2?'#e2ceab':'#dbc7a6');
    }
  }
  for(const [i,p] of destinations.entries()){
    if(!i)continue;
    for(const side of [-1,1]){
      const sideHouse=offset(p,side*6.6,5);
      if(clear(sideHouse,2.46))place(sideHouse,house(23+i),-side*PI/2,2.46);
      const prop=offset(p,side*3.35,3.5);
      if(clear(prop,.45))place(prop,streetProp(i*4),0,.45);
    }
  }
  for(const line of routes.slice(0,9)){
    for(let j=4;j<line.length-3;j+=5){
      const p=line[j],side=line[j+1].clone().sub(p).cross(p).normalize();
      for(const s of [-1,1]){
        const v=p.clone().addScaledVector(side,s*.335).normalize();
        if(clear(v,2.1)&&nearest(v,roads).distance>3.63&&rnd()>.32){
          const dir=p.clone().applyQuaternion(frameAt(v).invert());
          place(v,house(16+Math.floor(rnd()*99)),Math.atan2(dir.x,dir.z),2.42);
        }else{
          const u=p.clone().addScaledVector(side,s*.192).normalize();
          if(clear(u,.51)&&nearest(u,roads).distance>2.45)place(u,streetProp(Math.floor(rnd()*16)),rnd()*6,.42);
        }
      }
    }
  }
  for(let j=0;j<125;j++){
    const v=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize();
    if(clear(v,.4)&&nearest(v,arrivals).distance>5&&nearest(v,roads).distance>3.3)place(v,streetProp(j*4+3),0,.31);
  }
  const ground=ink(terrain);ground.castShadow=false;globe.add(ground);
  return {globe,blocks};
}
