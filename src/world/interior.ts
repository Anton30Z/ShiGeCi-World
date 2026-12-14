import * as T from 'three';
import {Model,randomStream} from './mesh';
import {ink} from './ink';
import {venues} from './city';

export interface Visit {id:number;count:number;talking:boolean;happy:boolean;plant:boolean}
const timber='#693c31',red='#c54832',gold='#fbb954',rice='#fff0cc',jade='#267468',black='#243344';
export function interior(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.08,28);
  const sun=new T.DirectionalLight(0xffe3b1,2.5);sun.position.set(-4,7,3);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xffc797,1));
  const m=new Model(42,true);
  m.box(0,1.55,-2.43,14,9,.25,'#f9ca86');
  m.box(0,0,0,14,.17,9,timber);
  m.box(0,3.56,0,14,.18,9,timber);
  for(let j=-5;j<=5;j++){
    m.box(j*1.27,3.44,0,.105,.21,9,'#512d25');
    m.box(j*1.23,1.6,-2.25,.12,3.6,.18,timber);
  }
  for(const s of [-1,1]){
    m.box(2.76*s,1.87,-2.19,2.63,2.21,.04,'#afe2cc');
    for(let j=-5;j<=5;j++)m.box(2.76*s+j*.25,1.88,-2.13,.031,2.18,.09,timber);
    for(let j=0;j<4;j++)m.box(2.76*s,1+j*.57,-2.12,2.64,.042,.089,timber);
    for(const z of [-1.76,-.29]){
      const x=(z< -1?1.25:1.63)*s;
      m.post(x,2.53,z,.018,.99,timber);
      m.oval(x,2.439,z,.26,.337,.26,red);
      for(let n=-2;n<=2;n++)m.post(x,2.432+.098*n,z,.269-.011*n*n,.014,gold);
      m.post(x,2.073,z,.124,.084,gold);m.post(x,1.87,z,.021,.21,red);
    }
    for(let j=0;j<4;j++){
      const y=.42+j*.456;
      m.box(s*2.66,y,-1.58,3.1,.08,.55,timber);
      for(let k=0;k<8;k++){
        const x=s*(1.32+k*.38),c=[jade,rice,red][(k+j)%3];
        m.post(x,y+.04,-1.58,.136,.267,c,.14,12);
        m.post(x,y+.311,-1.58,.143,.049,gold,.129,12);
        m.box(x,y+.184,-1.44,.098,.14,.019,rice);
      }
    }
  }
  m.box(0,1.86,-2.11,1.87,2.28,.12,'#ab5432');
  m.oval(0,1.92,-2.016,.86,.86,.066,'#ffe1a1');
  for(let j=0;j<7;j++)m.box(0,.706,.67+j*.226,11,.128,.223,j%2?'#b56c40':'#c87d50');
  m.box(0,.46,2.13,11,.55,.119,timber);
  m.box(0,.707,2.145,11,.053,.143,gold);
  m.box(0,.791,1.29,1.98,.034,.82,timber);
  m.box(0,.81,1.29,1.9,.012,.752,'#e7ad68');
  scene.add(ink(m));
  const head=new T.Group(),face=new Model(36,true);
  const skin='#ffcca8';
  face.oval(0,.03,-.016,.312,.337,.294,black);
  face.oval(0,-.023,.067,.268,.291,.252,skin);
  face.oval(-.11,.142,.236,.204,.086,.093,black,.36);
  face.oval(.148,.137,.233,.146,.081,.096,black,-.63);
  const eyes=new Model(31,true);
  for(const s of [-1,1]){
    face.oval(s*.26,-.05,.107,.055,.081,.044,skin);
    face.oval(s*.249,.028,.128,.041,.159,.073,black);
    face.oval(s*.268,-.145,.144,.023,.041,.024,gold);
    face.oval(s*.154,-.113,.269,.064,.027,.017,'#f3937f');
    face.oval(s*.112,.056,.306,.058,.012,.017,black,-s*.06);
    eyes.oval(s*.109,0,.307,.033,.056,.016,black);
    eyes.oval(s*.103,.019,.322,.01,.012,.009,rice);
  }
  const lids=ink(eyes);lids.position.y=-.023;
  const lips=new Model(10,true);lips.oval(0,0,0,.049,.024,.009,'#963c35');
  const mouth=ink(lips);mouth.position.set(0,-.174,.285);
  head.add(ink(face),lids,mouth);head.position.set(0,1.735,.16);scene.add(head);
  const variants=venues.map((venue,i)=>{
    const coat=new Model(i,true),c=venue.color;
    const style=new Model(87+i,true);
    if(i===0){
      style.oval(.148,.303,-.105,.167,.145,.155,black);
      style.pole([-.014,.252,-.03],[.37,.391,-.071],.016,gold);
      style.oval(.367,.389,-.076,.054,.05,.049,red);
    }else if(i===1){
      style.oval(0,.254,0,.365,.146,.319,'#806043');
      style.oval(0,.205,.205,.339,.025,.27,'#97633c');
      for(const s of [-1,1]){
        style.oval(.061*s,-.136,.305,.072,.029,.021,'#544034',-.23*s);
        style.oval(.261*s,.022,.161,.052,.126,.061,'#938477');
      }
    }else if(i===2){
      style.post(0,.17,0,.322,.176,c,.374,24);
      style.oval(0,.181,.242,.327,.024,.233,black);
      style.post(0,.193,0,.333,.025,gold,.339,24);
      style.oval(0,.271,.36,.049,.053,.025,gold);
    }else for(const s of [-1,1]){
      style.oval(.284*s,.185,-.072,.143,.148,.152,black);
      style.oval(.275*s,.223,.084,.056,.056,.037,red);
      style.oval(.275*s,.223,.121,.019,.019,.015,gold);
    }
    const hair=ink(style);head.add(hair);
    coat.post(0,.36,.11,.392,.968,c,.304,16);
    coat.oval(0,1.28,.122,.405,.125,.263,c);
    coat.post(0,1.31,.143,.133,.19,skin);
    coat.post(0,1.306,.133,.179,.099,c);
    coat.pole([-.174,1.358,.344],[.217,1.068,.409],.017,gold);
    for(let j=0;j<3;j++)coat.box(.173,1.081-.076*j,.421,.108,.014,.023,gold);
    for(const s of [-1,1]){
      coat.pole([s*.332,1.28,.14],[s*.502,.864,.401],.111,c,.143,12);
      coat.pole([s*.502,.864,.401],[s*.327,.85,.691],.135,c,.093,12);
      coat.oval(s*.29,.845,.712,.113,.069,.101,skin);
    }
    const items=[0,1,2].map(j=>{
      const obj=new Model(j,true);
      if(i===0){
        obj.post(0,0,0,.189,.023,rice,.194,24);
        obj.post(0,.024,0,.096,.172,rice,.141,24);
        obj.post(0,.146,0,.134,.019,jade,.138,24);
        obj.post(0,.196,0,.121,.006,'#b76a18',.121,24);
      }else if(i===1){
        obj.oval(0,.171,0,.161,.169,.165,red);
        obj.post(0,.306,0,.017,.083,timber);obj.oval(.053,.358,0,.069,.03,.031,jade,.38);
      }else if(i===2){
        obj.box(0,.034,0,.373,.04,.279,rice);obj.box(0,.06,.063,.366,.014,.046,c);
      }else{
        obj.box(0,.053,0,.34,.083,.32,c);obj.box(0,.057,.01,.31,.059,.326,rice);
      }
      const o=ink(obj);scene.add(o);return o;
    });
    const body=ink(coat);scene.add(body);return {body,items,hair};
  });
  const bamboo=new Model(32,true);bamboo.post(0,0,0,.133,.3,jade,.19,12);
  for(let i=-2;i<=2;i++)bamboo.oval(i*.058,.405,0,.049,.187,.058,'#589c58',-.32*i);
  const plant=ink(bamboo);plant.position.set(-1.036,.772,1.063);scene.add(plant);
  const motes=new T.InstancedMesh(new T.SphereGeometry(.014,5,3),new T.MeshBasicMaterial({color:'#fff4cc'}),32);
  const random=randomStream(11),dust=Array.from({length:32},()=>[random()*5-2.5,random()*3,random()*2-.5]);
  const mat=new T.Matrix4();motes.frustumCulled=false;scene.add(motes);
  return {scene,camera,draw(v:Visit,w:number,h:number,t:number){
    const mobile=w<h;
    camera.aspect=w/h;
    camera.fov=mobile?56:41;
    camera.position.set(.04*Math.sin(t*.56),2.06,mobile?4.77:3.94);
    camera.lookAt(0,1.26,.59);camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9]=mobile?-.354:-.33;
    head.rotation.set(.032*Math.cos(t*2)+(v.happy?.118:0),.08*Math.sin(t),v.happy?.09:.013*Math.sin(t));
    lids.scale.y=Math.max(.063,Math.min(1,Math.abs(t%3.4-1.41)*11));
    mouth.scale.set(v.happy?1.46:1,v.talking?.9+.7*Math.sin(t*17):.46,1);
    plant.visible=v.plant;
    variants.forEach(({body,items,hair},i)=>{
      hair.visible=body.visible=venues[i].id===v.id;
      items.forEach((o,j)=>{o.visible=body.visible&&v.count>j;o.position.set((j-(v.count-1)*.5)*.48,.823,1.33);});
    });
    dust.forEach(([x,y,z],j)=>motes.setMatrixAt(j,mat.makeTranslation(x+Math.sin(t*.7+j)*.1,(y+t*.09)%3,z)));
    motes.instanceMatrix.needsUpdate=true;
  }};
}
