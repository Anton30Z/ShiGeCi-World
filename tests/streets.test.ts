import test from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Vector3} from 'three';
import {quarter} from '../src/world/quarter';
import {atCentre,feet,schools,buildings,interactionAt,nearest,R,roads} from '../src/world/globe';
import {Chase} from '../src/world/chase';

test('all 19 façades are active, accessible and clear of the street including roofs',()=>{
  // Stub the sign painter only. Use the same meshes and transformations as WebGL.
  const previous=globalThis.document;
  const painter={measureText:(text:string)=>({width:text.length*65}),fillRect(){},strokeRect(){},fillText(){}};
  globalThis.document={createElement:()=>({getContext:()=>painter})} as unknown as Document;
  try{
    const {blocks,signs}=quarter();
    assert.equal(signs.length,19);
    for(const sign of signs){
      sign.show(1,0,Math.PI/2);
      assert.equal(sign.geometry.drawRange.count,18);
      assert.ok(sign.geometry.attributes.position.getZ(10)>.3);
      sign.show(0,1,0);
      assert.equal(sign.geometry.drawRange.count,12);
      assert.equal(sign.geometry.attributes.uv.getY(2),.5);
    }
    const active=blocks.filter(b=>b.id>=0);
    assert.deepEqual(active.map(b=>b.id),Array.from({length:19},(_,i)=>i));
    for(const b of blocks){
      if(b.id<0){
        assert.ok(b.r<1.2&&nearest(b.p,roads).distance>3+b.r);
        continue;
      }
      const {street}=buildings[b.id];
      const approach=b.p.clone().lerp(street,.64).normalize();
      assert.equal(interactionAt(approach),b.id);
      for(const other of blocks)assert.ok(approach.distanceTo(other.p)*R>other.r+.32);
      b.mesh.updateMatrixWorld();
      const v=new Vector3();
      b.mesh.traverse(obj=>{
        if(!(obj instanceof Mesh))return;
        const positions=obj.geometry.attributes.position;
        for(let i=0;i<positions.count;i++){
          v.fromBufferAttribute(positions,i).applyMatrix4(obj.matrixWorld).normalize();
          // Half width 3 m plus half of the largest road sampling interval.
          assert.ok(nearest(v,roads).distance>3.22,'street overlap at '+b.id);
        }
      });
    }
  }finally{if(previous)globalThis.document=previous;else Reflect.deleteProperty(globalThis,'document');}
});

test('each centre arrival faces the correct entrance and opens the right activity',()=>{
  for(const [index,school] of schools.entries()){
    const rotation=atCentre(index);
    const facing=school.clone().applyQuaternion(rotation);
    assert.ok(facing.z<0&&Math.abs(facing.x)<.001);
    assert.equal(interactionAt(feet(rotation)),index);
  }
});

test('holding reverse, diagonal or side input turns the camera once without curving the path',()=>{
  for(const fps of [24,60])for(const [x,z] of [[0,1],[1,0],[-1,0],[-.6,.8],[.8,-.6],[0,-1]]){
    const chase=new Chase();
    let angle=0,rotation=0;
    for(let i=0;i<fps*3;i++){
      const step=chase.step(x,z,1/fps,false,false);
      angle+=step.yaw;
      rotation+=Math.abs(step.yaw);
      assert.ok(Math.abs(step.x*Math.cos(angle)-step.z*Math.sin(angle)-x)<1e-6);
      assert.ok(Math.abs(step.z*Math.cos(angle)+step.x*Math.sin(angle)-z)<1e-6);
      if(i>fps*1.5)assert.ok(step.z<-.99);
    }
    assert.ok(rotation<=Math.PI+.001);
    chase.step(0,0,.02,false,false);
    assert.equal(chase.step(0,-1,.02,false,false).z,-1);
  }
});
test('manual look overrides follow and tapping a destination uses its updated bearing',()=>{
  const chase=new Chase();
  let bearing=2.7;
  for(let i=0;i<120;i++){
    assert.equal(chase.step(0,1,1/60,true,false).yaw,0);
  }
  for(let i=0;i<120;i++)bearing-=chase.step(Math.sin(bearing),-Math.cos(bearing),1/60,false,true).yaw;
  assert.ok(Math.abs(bearing)<.001);
});

test('a brief reverse press finishes the turn after release, unless manually interrupted',()=>{
  const chase=new Chase();
  let yaw=chase.step(0,1,.03,false,false).yaw;
  for(let i=0;i<60;i++)yaw+=chase.step(0,0,.03,false,false).yaw;
  assert.ok(Math.abs(yaw-Math.PI)<.002);
  chase.step(1,0,.03,false,false);
  chase.step(0,0,.03,true,false);
  assert.equal(chase.step(0,0,.03,false,false).yaw,0);
});
