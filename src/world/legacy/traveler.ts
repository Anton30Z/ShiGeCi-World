import * as T from 'three';
import {Model} from '../mesh';

const coal='#392032',orange='#ed5525',cream='#fff4d4',jade='#148b92',gold='#ffbf54';
const sides=[-1,1];

export function traveler(){
  const root=new T.Group(),rig=new T.Group(),head=new T.Group();
  root.add(rig);
  rig.add(head);
  head.position.y=1.27;
  const face=new Model(71), body=new Model(2), eyes=new Model(9);
  face.oval(0,0,0,.61,.512,.49,orange);
  face.oval(0,-.11,.04,.649,.37,.47,orange);
  const limbs:{foot:T.Mesh;sleeve:T.Mesh;x:number}[]=[];
  for(const side of sides){
    const x=side;
    face.oval(.432*x,.336,0,.218,.292,.124,coal,-x*.63);
    face.oval(.434*x,.348,.036,.207,.284,.124,cream,-x*.63);
    face.oval(.443*x,.34,.087,.149,.195,.098,'#913438',-x*.63);
    face.oval(.375*x,-.136,.287,.247,.133,.114,cream,x*.17);
    face.oval(.342*x,.014,.338,.075,.207,.07,cream,-x*.49);
    face.oval(.307*x,-.12,.393,.115,.199,.064,'#95312a',-x*.42);
    face.oval(.197*x,.186,.423,.101,.047,.04,cream,x*.23);
    face.oval(.17*x,-.208,.4,.226,.122,.072,cream,x*.32);
    face.oval(.388*x,-.154,.402,.076,.036,.026,'#ff9873');
    eyes.oval(.225*x,.01,.458,.094,.119,.049,coal,-x*.1);
    eyes.oval(.225*x,-.022,.488,.069,.068,.021,'#924627');
    eyes.oval(.225*x,.015,.496,.059,.077,.016,'#2f1928');
    eyes.oval(.225*x-.023,.056,.51,.028,.032,.013,'#ffffff',0,0,true);
    eyes.oval(.225*x+.022,-.048,.509,.016,.014,.01,cream,0,0,true);
    // Ragged cheek tufts
    face.pole([.5*x,-.095,.12],[.697*x,-.056,.064],.113,orange,.008);
    face.pole([.49*x,-.165,.136],[.661*x,-.213,.102],.093,cream,.004);
    const leg=new Model(4),arm=new Model(2);
    leg.oval(0,-.105,0,.118,.196,.124,coal);
    leg.oval(0,-.208,.039,.13,.09,.167,'#281f32');
    arm.oval(0,-.146,0,.139,.203,.135,jade);
    arm.oval(0,-.253,0,.144,.083,.137,gold);
    arm.oval(0,-.321,.01,.106,.119,.12,coal);
    const sleeve=arm.finish(),foot=leg.finish();
    foot.position.set(x*.135,.291,0);
    sleeve.position.set(x*.268,.695,.013);
    sleeve.rotation.z=x*.29;
    rig.add(foot,sleeve);limbs.push({foot,sleeve,x});
  }
  face.oval(0,-.166,.464,.194,.143,.115,cream);
  face.oval(0,-.115,.566,.073,.047,.038,coal);
  face.oval(-.021,-.102,.6,.023,.012,.006,'#ffc2a4');
  face.oval(0,-.211,.565,.048,.04,.009,coal);
  face.oval(0,-.222,.572,.028,.022,.006,'#ff7973');
  // A pair of leaves pinned to the brow
  face.oval(-.092,.483,.055,.17,.063,.064,'#82c548',-.43);
  face.oval(.075,.52,.05,.142,.048,.062,'#b7de55',.68);
  const blink=eyes.finish();
  head.add(face.finish(),blink);
  body.oval(0,.521,0,.305,.364,.263,'#21506a');
  body.post(0,.205,0,.348,.53,jade,.227,18);
  body.post(0,.201,0,.35,.049,gold,.339,18);
  body.post(0,.438,0,.327,.088,'#6b2742',.32,18);
  body.pole([.186,.696,.152],[-.06,.464,.324],.033,gold);
  body.pole([-.158,.699,.163],[.04,.552,.289],.029,cream);
  body.oval(0,.776,0,.385,.119,.345,'#eb3428');
  body.oval(-.12,.755,.294,.085,.073,.066,gold);
  body.oval(0,.591,-.289,.254,.249,.113,'#914027');
  body.box(0,.577,-.382,.37,.181,.068,'#c87031');
  body.pole([-.337,.76,-.292],[.337,.76,-.292],.079,'#fff2c1');
  for(const x of [-.2,.2])body.post(x,.418,-.35,.03,.396,'#652b30');
  rig.add(body.finish());
  const tail=new Model(77);
  for(let k=0;k<10;k++){
    const u=k/9,r=.118+.078*Math.sin(u*Math.PI);
    tail.oval(.67*u,.07*u+.44*u*u,-.84*u,r,r,r,k===9?cream:k%3===1?'#8d302e':'#ff802b');
  }
  const plume=tail.finish();
  plume.position.set(0,.278,-.19);rig.add(plume);
  const shade=new T.Mesh(new T.CircleGeometry(.485,32),new T.MeshBasicMaterial({color:'#291927',opacity:.38,transparent:true,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.set(-.06,.022,0);shade.scale.y=.65;root.add(shade);
  let step=0;
  return {root,animate(time:number,dt:number,move:number,angle:number){
    step+=dt*11;
    const pace=Math.sin(step)*move;
    for(const {foot,sleeve,x} of limbs){
      foot.rotation.x=pace*x*.79;sleeve.rotation.x=-pace*x*.66-.12;
      sleeve.rotation.z=x*(.28+.12*move+.06*Math.cos(time*2.9));
    }
    rig.position.y=Math.abs(pace)*.081+(.5+.5*Math.sin(time*2.4))*.021;
    head.rotation.z=.051*Math.sin(time*1.76)+pace*.08;
    head.rotation.y=Math.sin(time*.83)*.19;
    head.rotation.x=-.095+.044*Math.sin(time*1.7);
    blink.scale.y=Math.max(.09,Math.min(1,Math.abs(time%3.65-2)*13));
    plume.rotation.x=.35*Math.sin(time*3.35);plume.rotation.y=-.22-.37*Math.sin(time*1.69);
    const delta=angle-rig.rotation.y;
    rig.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12));
  }};
}
