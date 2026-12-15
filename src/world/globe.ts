import {venues} from './city';
import {Quaternion,Vector3} from 'three';
export const R=16;
export const up=new Vector3(0,1,0);
export const south=new Vector3(0,0,1);
export function frameAt(normal:Vector3){
  return new Quaternion().setFromUnitVectors(up,normal);
}
// Five districts along a great circle. Each plot is measured in surface metres.
const circuit=2*Math.PI*R;
const ring=(distance:number)=>new Vector3(0,Math.cos(distance/R),Math.sin(distance/R));
const district=(i:number)=>i*circuit/5;
export const sites=Array.from({length:5},(_,i)=>ring(district(i)));
function lateral(distance:number,x:number){
  return ring(distance).multiplyScalar(Math.cos(x/R)).setX(Math.sin(x/R));
}
export function offset(origin:Vector3,x:number,z:number){
  return new Vector3(x,R,z).normalize().applyQuaternion(frameAt(origin));
}
export const schools=sites.map((_,i)=>lateral(district(i),i%2?6.22:-6.22));
export const shops=sites.flatMap((_,i)=>[-1,1].map(d=>lateral(district(i)+6.7,d*6.22)));
export const doors=sites.map(site=>offset(site,0,7.4));
export function arrival(i:number){
  return new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.atan2(7.4,R)).multiply(frameAt(sites[i]).invert());
}
// The world rotates underneath the explorer. Travel is always in the camera's
// tangent plane, so walking over a pole never reverses the controls.
export function roll(q:Quaternion,x:number,z:number){
  const length=Math.hypot(x,z);
  if(length)q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(-z/length,0,x/length),length/R)).normalize();
  return q;
}
export function feet(q:Quaternion){
  return up.clone().applyQuaternion(q.clone().invert());
}
export function nearest(p:Vector3,targets:Vector3[]){
  let best=-2,id=0;
  targets.forEach((v,i)=>{const dot=v.dot(p);if(dot>best){best=dot;id=i;}});
  return {id,distance:R*Math.acos(Math.min(1,best))};
}

const branch=(i:number)=>district(i)-6.7;
export const destinations=venues.map(v=>v.key==='tea'?lateral(0,6.22):lateral(branch(v.district),v.side*18.6));
export const routes=[Array.from({length:241},(_,j)=>ring(circuit*j/240))];
for(const v of venues){
  if(v.key==='tea')continue;
  routes.push(Array.from({length:33},(_,j)=>lateral(branch(v.district),v.side*j*.4)));
}
export const roads=routes.flat();
export const ponds=[lateral(0,-15),lateral(43,16),lateral(74,-16)];

// Aim every doorway down the shortest arc to its own street.
export const buildings=[...schools,...shops,...destinations].map((p,id)=>{
  const street=roads[nearest(p,roads).id];
  const local=street.clone().applyQuaternion(frameAt(p).invert());
  const yaw=Math.atan2(local.x,local.z);
  const radius=id<5?3.05:id<15?2.7:3.1;
  return {p,id,yaw,radius,street};
});
export function atCentre(index:number){
  const {p,yaw}=buildings[index];
  const orientation=new Quaternion().setFromAxisAngle(up,-yaw-.19).multiply(frameAt(p).invert());
  return roll(orientation,0,6.12);
}
export function atVenue(index:number){
  const {p,yaw}=buildings[15+index];
  const rotation=new Quaternion().setFromAxisAngle(up,-yaw).multiply(frameAt(p).invert());
  return roll(rotation,0,index===0?4.35:6.18);
}

export function interactionAt(pos:Vector3){
  const venue=nearest(pos,destinations),shop=nearest(pos,shops);
  if(venue.distance<(venue.id===0?5.42:6.65)&&venue.distance<shop.distance)return venue.id+15;
  if(shop.distance<4.55)return shop.id+5;
  return nearest(pos,sites).id;
}
