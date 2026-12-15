import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingName,fitName,signPhase} from '../src/world/FlipSign';
import {buildings} from '../src/world/globe';
import {gameAt} from '../src/world/city';

test('all buildings have Han, Russian and English titles and the shop games match',()=>{
  const measure=(line:string)=>Array.from(line).reduce((w,c)=>w+(/\p{Script=Han}/u.test(c)?100:63),0);
  for(const {id} of buildings){
    const {hanzi,name}=buildingName(id);
    assert.match(hanzi,/^\p{Script=Han}+$/u);
    assert.match(name[0],/[А-Яа-я]/);
    assert.match(name[1],/[a-z]/i);
    if(id>=5&&id<15)assert.deepEqual(name,gameAt(id).title);
    for(const text of [hanzi,...name]){
      const {lines,size}=fitName(text,512,126,measure);
      assert.equal(lines.join(' '),text);
      assert.ok(size>=40&&lines.length<=2);
      for(const line of lines)assert.ok(measure(line)*size/100<=512*.91);
    }
  }
  assert.equal(fitName('Нефритовые блоки',512,150,measure).lines.length,2);
});

test('calendar holds each language for six seconds between downward turns',()=>{
  for(const start of [0,13600,27200]){
    for(const page of [0,1]){
      const t=start+page*6800;
      assert.deepEqual(signPhase(t,false),{page,angle:0});
      assert.deepEqual(signPhase(t+6000,false),{page,angle:0});
      assert.equal(signPhase(t+6400,false).angle,Math.PI/2);
      assert.ok(signPhase(t+6799,false).angle>3.14);
    }
  }
  for(let t=0;t<24000;t+=125)assert.deepEqual(signPhase(t,true),{page:Math.floor(t/6000)%2,angle:0});
});
