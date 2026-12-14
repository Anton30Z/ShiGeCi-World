import {venues} from './city';
import {Quaternion,Vector3} from 'three';
export const R=16;
export const up=new Vector3(0,1,0);
export const south=new Vector3(0,0,1);
export function frameAt(normal:Vector3){
  return new Quaternion().setFromUnitVectors(up,normal);
}
export const sites=[up.clone(),new Vector3(.92,.03,.4).normalize(),new Vector3(-.84,-.04,.54).normalize(),new Vector3(-.1,0,-1).normalize(),up.clone().negate()];
export function offset(origin:Vector3,x:number,z:number){
  return new Vector3(x,R,z).normalize().applyQuaternion(frameAt(origin));
}
export const schools=sites.map((site,i)=>offset(site,i%2?5.17:-5.17,.03));
export const shops=sites.flatMap(site=>[-1,1].map(d=>offset(site,d*5.6,6.7)));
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
export const ponds=[new Vector3(.54,.58,-.63).normalize(),new Vector3(-.59,-.69,-.42).normalize(),new Vector3(-.23,.31,.923).normalize()];
export const roads:Vector3[]=[];
export const routes:Vector3[][]=[];
for(const [i,j] of [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1],[1,4],[2,4],[3,4]]){
  const route:Vector3[]=[];routes.push(route);
  const a=sites[i],b=sites[j],side=a.clone().cross(b).normalize();
  for(let k=0;k<=48;k++){
    const u=k/48;
    route.push(a.clone().lerp(b,u).normalize().addScaledVector(side,.12*Math.sin(u*Math.PI*2)).normalize());
  }
}
for(const r of routes)roads.push(...r);
sites.forEach((a,i)=>{
  const r=Array.from({length:86},(_,k)=>offset(a,0,(k-42)*.44));routes.push(r);roads.push(...r);
  for(let j=0;j<2;j++)for(let k=0;k<18;k++)roads.push(doors[i].clone().lerp(shops[i*2+j],k/18).normalize());
});

export const destinations=venues.map(v=>new Vector3(...v.normal).normalize());
export function atVenue(index:number){
  const rotation=new Quaternion().setFromAxisAngle(up,-venues[index].yaw).multiply(frameAt(destinations[index]).invert());
  roll(rotation,0,index===0?4.35:6.18);
  return rotation;
}
