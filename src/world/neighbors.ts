import {portrait} from './portrait';
import * as T from 'three';
import {ink} from './ink';
import {Model} from './mesh';
import {R,sites,offset,frameAt} from './globe';

const residents=[
  {style:'buns',hair:'#30283e',jacket:'#e44948',pants:'#3e324e',height:.92,face:'dimple'},
  {style:'crop',hair:'#282432',jacket:'#317b91',pants:'#253750',height:1.07,face:'calm'},
  {style:'bob',hair:'#873d30',jacket:'#f7b434',pants:'#225355',height:.97,face:'sunny'},
  {style:'waves',hair:'#64402e',jacket:'#52609c',pants:'#655044',height:1.02,face:'round'},
  {style:'tail',hair:'#232939',jacket:'#388f77',pants:'#2e3946',height:1,face:'almond'}
] as const;
type Resident=typeof residents[number];

function details(m:Model,{style,hair,jacket,pants}:Resident){
  const cream='#fff0ca',gold='#ffbf38',red='#dc3738';
  m.oval(0,1.52,-.058,.197,.203,.184,hair);
  m.oval(0,1.614,0,.2,.114,.19,hair);
  for(const s of [-1,1]){
    m.oval(s*.174,1.459,.002,.028,.047,.027,'#edb493');
    m.oval(s*.159,1.55,.083,.034,.085,.058,hair);
    m.oval(s*.243,.815,0,.075,.029,.074,cream);
  }
  switch(style){
    case 'buns':
      for(const s of [-1,1]){
        m.oval(s*.168,1.657,-.042,.082,.078,.092,red);
        m.oval(s*.212,1.684,-.058,.09,.095,.096,hair);
        m.oval(s*.178,1.655,.056,.028,.03,.026,gold);
        m.oval(s*.091,1.603,.136,.11,.049,.053,hair,-s*.38);
        m.pole([s*.202,1.644,.033],[s*.229,1.41,.046],.012,red,.018);
      }
      m.post(0,.57,0,.274,.24,pants,.221,16);
      m.post(0,.79,0,.225,.035,red,.219,16);
      m.post(0,.594,0,.271,.018,gold,.267,16);
      m.post(0,1.232,0,.133,.073,jacket,.107);
      for(const y of [1.16,1.06,.96])m.box(0,y,.2,.089,.017,.022,gold);
      break;
    case 'crop':
      for(let k=-2;k<=2;k++){
        const x=k*.069;
        m.pole([x,1.639,.045],[x+.055+k*.019,1.79-.018*Math.abs(k)-k*.009,-.026],.075,hair,.004);
        m.oval(x,1.61,.145-.012*k*k,.044,.078,.046,hair,-.61);
      }
      m.oval(0,1.225,-.115,.225,.113,.164,'#24475c');
      for(const s of [-1,1]){
        m.pole([s*.065,1.25,.108],[s*.054,1.184,.202],.011,cream);
        m.pole([s*.054,1.184,.202],[s*.054,1.068,.211],.011,cream);
      }
      m.box(0,.88,.186,.235,.123,.054,'#24475c');
      break;
    case 'bob':
      m.oval(0,1.472,-.093,.209,.246,.148,hair);
      for(const s of [-1,1])m.oval(.174*s,1.464,.047,.059,.185,.098,hair,.09*s);
      m.oval(-.047,1.61,.138,.155,.063,.066,hair,.25);
      for(const y of [1.575,1.614])m.box(.148,y,.146,.081,.016,.022,cream,.32);
      m.post(0,.54,0,.255,.32,pants,.219,16);
      m.post(0,.836,0,.225,.04,pants,.22,16);
      m.oval(0,1.253,0,.19,.067,.181,'#ae3d34');
      m.oval(.139,1.126,.174,.049,.162,.037,'#ae3d34',.27);
      break;
    case 'waves':
      for(let k=-3;k<=3;k++)m.oval(.058*k,1.676-.012*k*k,.1-.012*k*k,.082,.088,.094,hair);
      m.oval(.045,1.614,.146,.13,.059,.061,hair,-.28);
      m.box(0,1.02,-.208,.31,.392,.132,pants);
      m.box(0,.981,-.284,.232,.175,.042,'#d6be93');
      for(const s of [-1,1])m.pole([s*.15,1.246,.07],[s*.141,.944,.163],.025,pants);
      m.post(0,.98,0,.208,.074,cream,.205,10);
      break;
    case 'tail':
      m.oval(0,1.699,-.145,.088,.07,.083,red);
      m.oval(0,1.531,-.236,.101,.24,.094,hair,0,.42);
      m.oval(0,1.333,-.299,.076,.148,.064,hair,0,-.2);
      m.oval(.052,1.616,.14,.15,.055,.055,hair,-.3);
      for(const s of [-1,1]){
        m.oval(s*.152,1.505,.115,.028,.128,.037,hair);
        m.oval(s*.18,1.417,.048,.014,.027,.014,gold);
      }
      m.pole([-.159,1.231,.127],[-.055,1.113,.206],.024,cream);
      m.pole([-.055,1.113,.206],[.065,.976,.21],.024,cream);
      m.pole([.065,.976,.21],[.172,.854,.178],.024,cream);
      m.box(.159,.801,.175,.21,.164,.095,'#913d32',-.14);
      m.oval(.169,.811,.231,.024,.021,.012,gold);
      break;
  }
}

// Pedestrians follow a separate pavement lane. Each has a short, staggered
// route between storefronts, a pause to look around and a return journey.
export function neighbors(globe:T.Group){
  const people=sites.map((site,i)=>{
    const root=new T.Group(),rig=new T.Group(),m=new Model(i,true);
    const person=residents[i];
    const {pants,jacket,height}=person,skin='#edb493';
    rig.scale.set(height,height,height);
    m.post(0,.75,0,.21,.48,jacket,.194,10);
    m.oval(0,1.192,0,.226,.097,.145,jacket);
    for(const s of [-1,1]){
      m.pole([s*.19,1.206,0],[s*.247,.785,0],.081,jacket,.067);
      m.oval(s*.247,.749,0,.053,.073,.057,skin);
    }
    m.post(0,1.23,0,.085,.184,skin);
    const face=portrait(person.face);
    face.mesh.position.set(0,1.473,.012);
    face.mesh.scale.set(.178,.208,.179);
    rig.add(face.mesh);
    details(m,person);
    rig.add(ink(m));root.add(rig);
    const legs=[-1,1].map(side=>{
      const limb=new Model(side,true);
      limb.post(0,-.64,0,.079,.679,pants,.111);
      limb.oval(0,-.683,.031,.086,.071,.147,'#f2e7cb');
      const foot=ink(limb);
      foot.position.set(side*.098,.756,0);rig.add(foot);return foot;
    });
    globe.add(root);
    return (t:number,pos:T.Vector3)=>{
      const phase=t*(.235+i*.008)+i*1.67+.3,pace=Math.cos(phase);
      const p=offset(site,(i%2?-1:1)*1.87,Math.sin(phase)*6.1);
      root.visible=p.dot(pos)>.54&&p.distanceTo(pos)*R>1.13;
      if(!root.visible)return;
      face.blink(Math.min(1,Math.abs((t+i*.87)%(4+i*.12)-(2+i*.06))*14));
      root.position.copy(p).multiplyScalar(R+.055);root.quaternion.copy(frameAt(p));
      rig.rotation.y=(1-Math.tanh(pace*9))*Math.PI*.5;
      const step=Math.sin(Math.sin(phase)*32)*.49*pace;
      legs[0].rotation.x=step;legs[1].rotation.x=-step;
      rig.position.y=.038*Math.abs(step);
    };
  });
  return (time:number,pos:T.Vector3)=>{for(const update of people)update(time,pos);};
}
