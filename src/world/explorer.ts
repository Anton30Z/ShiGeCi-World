import * as T from 'three';
import {Model} from './mesh';
import {ink} from './ink';

export function explorer(){
  const root=new T.Group(),body=new T.Group(),head=new T.Group();
  root.add(body);body.add(head);
  const skin='#f6c6ab',hair='#222c38',coat='#ffefd1',jade='#31736c',red='#df4d38',gold='#ffbf42',black='#1e2834';
  const cloth=new Model(3,true);
  // Waist, loose short jacket, collar and scarf.
  cloth.oval(0,.836,0,.196,.145,.148,black);
  cloth.post(0,.842,0,.208,.419,coat,.17,12);
  cloth.oval(0,1.213,0,.222,.114,.151,coat);
  cloth.post(0,.853,0,.216,.062,jade,.214,12);
  cloth.post(0,1.22,0,.08,.19,skin);
  cloth.oval(0,1.295,0,.153,.071,.139,red);
  cloth.oval(.096,1.277,.107,.043,.033,.033,gold);
  cloth.pole([-.18,1.26,-.167],[-.18,1.26,.162],.037,hair);
  cloth.pole([-.18,1.26,.162],[-.046,1.106,.203],.03,hair);
  cloth.pole([-.046,1.106,.203],[.163,.898,.178],.03,hair);
  cloth.pole([-.18,1.26,-.167],[-.078,1.148,-.217],.037,hair);
  cloth.pole([-.078,1.148,-.217],[.115,.945,-.231],.037,hair);
  cloth.box(.105,.957,-.2,.346,.238,.152,'#923331');
  cloth.box(.105,.992,-.282,.35,.144,.03,red);
  cloth.box(.105,.936,-.302,.048,.072,.025,gold);
  cloth.box(.105,1.083,-.2,.284,.042,.1,coat);
  cloth.box(.105,1.091,-.203,.25,.03,.067,'#eed5a2');
  body.add(ink(cloth));
  head.position.y=1.502;
  const face=new Model(6,true);
  face.oval(0,.026,-.026,.207,.229,.193,hair);
  face.oval(0,-.012,.054,.168,.19,.156,skin);
  face.oval(0,.129,.045,.195,.121,.178,hair);
  face.oval(-.066,.09,.169,.128,.064,.041,hair,.35);
  face.oval(.112,.069,.145,.076,.056,.057,hair,-.8);
  face.oval(0,-.056,.212,.013,.014,.009,'#db957c');
  face.oval(0,-.105,.187,.025,.005,.006,'#9f534d');
  const eyes=new Model(1,true);
  for(const s of [-1,1]){
    face.oval(s*.16,-.024,.026,.038,.057,.03,skin);
    face.oval(s*.156,.026,.109,.033,.119,.048,hair,-.13*s);
    face.oval(s*.174,-.063,.045,.019,.027,.02,gold);
    face.oval(s*.082,-.059,.19,.034,.012,.009,'#ed9d85');
    face.oval(s*.074,.026,.197,.04,.006,.008,hair,-s*.08);
    eyes.oval(s*.071,0,.201,.019,.032,.012,black);
    eyes.oval(s*.070,.012,.213,.006,.008,.005,coat);
  }
  face.oval(.056,.19,-.159,.11,.092,.107,red);
  face.oval(.054,.224,-.17,.094,.073,.107,hair);
  face.pole([-.125,.166,-.197],[.229,.306,-.184],.009,gold);
  face.oval(.229,.306,-.184,.023,.023,.023,red);
  head.add(ink(face));
  const lids=ink(eyes);lids.position.y=-.017;head.add(lids);
  const pony=new Model(4,true);
  pony.oval(.03,-.099,-.086,.098,.196,.09,hair,.24,.46);
  pony.oval(.086,-.25,-.155,.067,.132,.064,hair,.41,.24);
  const braid=ink(pony);braid.position.set(.044,.18,-.169);head.add(braid);
  const limbs=[-1,1].map(side=>{
    const arm=new Model(0,true),leg=new Model(0,true),boot=new Model(0,true);
    arm.oval(0,-.114,0,.095,.201,.108,coat);
    arm.pole([0,-.19,0],[0,-.445,.06],.09,coat,.073,10);
    arm.post(0,-.474,.059,.07,.064,jade);
    arm.oval(0,-.506,.066,.051,.078,.054,skin);
    arm.box(0,-.149,-.087,.085,.04,.017,red);
    leg.pole([0,.034,0],[0,-.344,0],.117,'#293948',.12,10);
    boot.post(0,-.177,0,.111,.223,'#293948',.122,10);
    boot.post(0,-.26,0,.06,.12,skin,.065);
    boot.post(0,-.356,0,.069,.115,coat,.069);
    boot.oval(0,-.365,.035,.085,.082,.144,black);
    boot.oval(0,-.405,.04,.091,.041,.15,coat);
    boot.box(0,-.348,-.094,.046,.052,.014,red);
    const sleeve=ink(arm),thigh=ink(leg),shin=ink(boot);
    sleeve.position.set(side*.198,1.207,0);thigh.position.set(side*.106,.793,0);
    shin.position.y=-.345;thigh.add(shin);body.add(sleeve,thigh);
    return {sleeve,thigh,shin,side};
  });
  // Separately articulated scarf, satchel ornament and ribbon.
  const accents=['#df4d38','#38acab','#9655bc'].map((tone,i)=>{
    const m=new Model(20+i,true);
    m.oval(0,1.294,0,.163,.08,.15,tone);
    m.box(.105,.992,-.304,.34,.136,.018,tone);
    m.oval(.105,.988,-.322,.029,.031,.01,gold);
    const fabric=ink(m);body.add(fabric);
    const strip=new Model(i,true);
    strip.box(0,-.115,0,.07,.24,.019,tone);
    strip.box(0,-.203,0,.071,.024,.021,gold);
    const end=ink(strip);end.position.set(-.143,1.275,-.112);body.add(end);
    return {fabric,end};
  });
  let phase=0,fall=0,landing=0;
  return {root,animate(t:number,dt:number,speed:number,angle:number,air:number,outfit=0){
    phase+=dt*(5.2+speed*7);
    if(fall>0&&air===0)landing=1;
    fall=air;landing*=Math.exp(-dt*12);
    accents.forEach(({fabric,end},i)=>{
      fabric.visible=end.visible=i===outfit;
      end.rotation.x=.61+.79*speed+.13*Math.sin(t*4.2)+.17*air;
      end.rotation.z=-.53+.16*Math.sin(t*3);
    });
    const turn=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-15*dt));
    body.position.y=.006*Math.sin(t*3)+speed*.051*Math.abs(Math.sin(phase))+air-.094*landing;
    body.rotation.x=speed*.16+.135*landing;
    body.rotation.z=-.049*Math.sin(phase)*speed;
    head.rotation.y=.27*Math.sin(t*1.4)*(1-speed)+.26*Math.sin(turn);
    head.rotation.x=.034*Math.sin(phase)*speed-.035;
    lids.scale.y=Math.max(.06,Math.min(1,Math.abs(t%3.8-2)*14));
    braid.rotation.x=.17+speed*.63+.22*Math.sin(phase);
    for(const {sleeve,thigh,shin,side} of limbs){
      const step=side*Math.sin(phase)*speed;
      thigh.rotation.x=-step*.79-.26*air;
      shin.rotation.x= Math.max(0,side*Math.cos(phase))*.9*speed+.37*air+.36*landing;
      sleeve.rotation.x=step*.74-.11;
      sleeve.rotation.z=side*(.109+.045*Math.sin(t*2)+air*.91);
    }
  }};
}
