import * as T from 'three';

export type Point = [number, number, number];
const box = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1,16,10);
const pebble = new T.IcosahedronGeometry(1);
const oval = new T.IcosahedronGeometry(1, 1);
const tubes = new Map<string, T.BufferGeometry>();
const up = new T.Vector3(0, 1, 0);
const colors = new Map<string, T.Color>();
const v = new T.Vector3(), n = new T.Vector3();
const rot = new T.Quaternion(), normal = new T.Matrix3();
const local = new T.Matrix4(), transform = new T.Matrix4();
function paint(hex: string) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
  return colors.get(hex)!;
}
export function randomStream(seed: number) {
  return () => { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; };
}

export type Glow = { position: T.Vector3; size: number; color: string };

// Bake the miniature's key, cool fill and rim into a single static vertex stream.
// A column, all its rings and hundreds of little roof tiles share one draw call.
export class Model {
  private xyz: number[] = [];
  private rgb: number[] = [];
  private frame = new T.Matrix4();
  readonly lights: Glow[] = [];
  readonly rand: () => number;
  constructor(seed: number,private ink=false) { this.rand = randomStream(seed); }
  pick(list: string[]) { return list[Math.floor(this.rand() * list.length)]; }
  at(x: number, y: number, z: number, yaw: number, scale: number, fn: () => void) {
    const saved = this.frame;
    this.frame = saved.clone().multiply(new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale, scale, scale)).setPosition(x, y, z));
    fn();
    this.frame = saved;
  }
  glow(x: number, y: number, z: number, size: number, color = '#ff7c20') {
    this.lights.push({position: new T.Vector3(x,y,z).applyMatrix4(this.frame),
      size: size * this.frame.getMaxScaleOnAxis(), color});
  }
  private vertex(p: T.Vector3, c: T.Color, light: number, rim: number) {
    this.xyz.push(p.x,p.y,p.z);
    if(this.ink){this.rgb.push(c.r,c.g,c.b);return;}
    this.rgb.push(c.r * (light + rim), c.g * light, c.b * (.17 + .87 * light) + rim * .035);
  }
  private put(g: T.BufferGeometry, color: string, x: number,y: number,z: number,
              w: number,h: number,d: number, q: T.Quaternion, luminous = false) {
    local.compose(v.set(x,y,z),q,n.set(w,h,d));
    transform.multiplyMatrices(this.frame,local);
    normal.getNormalMatrix(transform);
    const {position, normal: norms} = g.attributes;
    const c = paint(color), index = g.index;
    for (let i=0, len=index?.count ?? position.count; i<len; i++) {
      const j = index ? index.getX(i) : i;
      v.fromBufferAttribute(position,j).applyMatrix4(transform);
      n.fromBufferAttribute(norms,j).applyNormalMatrix(normal);
      const key = Math.max(0, .48*n.x + .84*n.y + .24*n.z);
      const rim = Math.max(0, -.82*n.z + .25*n.y + .52*n.x);
      this.vertex(v,c,luminous ? 1.18 : .46 + .64*key + .14*n.y, luminous ? 0 : .47*rim);
    }
  }
  box(x: number,y: number,z: number,w: number,h: number,d: number,c: string,angle=0,lit=false) {
    this.put(box,c,x,y,z,w,h,d,rot.setFromAxisAngle(up,angle),lit);
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:string,roll=0,pitch=0,lit=false){
    this.put(sphere,c,x,y,z,w,h,d,rot.setFromEuler(new T.Euler(pitch,0,roll)),lit);
  }
  rock(x: number,y: number,z: number,w: number,h: number,d: number,c: string,detail=false,lit=false) {
    const r = this.rand;
    this.put(detail ? oval : pebble,c,x,y,z,w,h,d,rot.setFromEuler(new T.Euler(r()*.23,r()*6,r()*.19)),lit);
  }
  pole(a: Point, b: Point, radius: number, color: string, top = radius, sides=6, lit=false) {
    const ratio = Math.round(top/radius * 100)/100;
    const key = sides + '/' + ratio;
    if (!tubes.has(key)) tubes.set(key, new T.CylinderGeometry(ratio,1,1,sides));
    v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const len = v.length();
    if (!len) return;
    this.put(tubes.get(key)!,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      radius,len,radius,rot.setFromUnitVectors(up,v.normalize()),lit);
  }
  post(x: number,y: number,z: number,r: number,h: number,c: string,top=r,sides=8,lit=false) {
    this.pole([x,y,z],[x,y+h,z],r,c,top,sides,lit);
  }
  quad(a: Point,b: Point,c: Point,d: Point,color: string, intensity=1) {
    const tint = paint(color);
    for (const p of [a,b,c,a,c,d]) this.vertex(v.set(...p).applyMatrix4(this.frame),tint,intensity,0);
  }
  finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    this.xyz = []; this.rgb = [];
    return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide}));
  }
}
