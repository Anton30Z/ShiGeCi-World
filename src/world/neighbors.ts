import {portrait} from './portrait';
import * as T from 'three';
import {ink} from './ink';
import {Model} from './mesh';
import {R,sites,offset,frameAt} from './globe';

// Pedestrians follow a separate pavement lane. Each has a short, staggered
// route between storefronts, a pause to look around and a return journey.
export function neighbors(globe:T.Group){
  const people=sites.map((site,i)=>{
    const root=new T.Group(),rig=new T.Group(),m=new Model(i,true);
    const pants='#28394a',skin='#edb493',jacket=['#e28043','#578493','#ebc451','#df8274','#56a584'][i];
    m.post(0,.75,0,.21,.48,jacket,.194,10);
    m.oval(0,1.192,0,.226,.097,.145,jacket);
    for(const s of [-1,1]){
      m.pole([s*.19,1.206,0],[s*.247,.785,0],.081,jacket,.067);
      m.oval(s*.247,.749,0,.053,.073,.057,skin);
    }
    m.post(0,1.23,0,.085,.184,skin);
    const face=portrait(i%2 ? 'open' : 'wide');
    face.mesh.position.set(0,1.473,.012);
    face.mesh.scale.set(.178,.208,.179);
    rig.add(face.mesh);
    m.oval(0,1.54,-.064,.189,.172,.182,pants);
    m.oval(0,1.614,0,.212,.139,.21,jacket);
    m.oval(0,1.574,.143,.195,.026,.157,jacket);
    for(const s of [-1,1])m.oval(.174*s,1.459,.002,.028,.047,.027,skin);
    m.box(0,1.02,-.208,.31,.392,.132,pants);
    m.box(0,.981,-.284,.232,.175,.042,'#d6be93');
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
      const phase=t*.246+i*1.67+.3,pace=Math.cos(phase);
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
