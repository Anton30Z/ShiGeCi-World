import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import {atVenue,feet,nearest,destinations,sites,shops} from '../src/world/globe';
import {missions,phrases} from '../src/world/missions';
import {venues,walkDeck} from '../src/world/city';
import {earn,purchase,type Passport} from '../src/world/passport';

test('each arrival faces its venue within interaction radius',()=>{
  venues.forEach((v,i)=>{
    const q=atVenue(i),position=feet(q),local=destinations[i].clone().applyQuaternion(q);
    const {id,distance}=nearest(position,destinations);
    assert.equal(id,i);
    assert.ok(Math.abs(local.x)<1e-5&&local.z<0);
    assert.ok(distance<Math.min(i?6.65:5.42,nearest(position,shops).distance+1.55,nearest(position,sites).distance+1.3),v.key);
  });
});
test('all story choices have visuals, translations and offline audio',()=>{
  const catalog=JSON.parse(readFileSync('public/voice/dialog.json','utf8'));
  const size=statSync('public/voice/dialog.pack').size;
  assert.equal(new Set(phrases.map(w=>w.id)).size,12);
  for(const v of venues){
    assert.equal(missions[v.id].length,3);
    for(const b of missions[v.id]){
      assert.ok(b.answers[b.correct]);
      assert.equal(b.answers.length,b.counts.length);
      assert.ok(b.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=3));
      for(const line of [b.question,...b.answers]){
        assert.ok(line.every(Boolean));
        assert.ok(catalog.phrases[line[0]].length);
        for(const key of catalog.phrases[line[0]]){
          const [pack,start,length]=catalog.clips[key];
          assert.ok(pack===0&&start>=0&&length>0&&start+length<=size);
        }
      }
    }
  }
});
test('daily rewards, returning to a completed venue and reusing an outfit',()=>{
  const initial:Passport={coins:0,collected:{},outfit:0,unlocked:[0],plant:false,quality:'auto',introduced:false,target:15};
  const earned=earn(initial,15,'day1'),spent=purchase(earned,1);
  assert.equal(spent.outfit,1);
  assert.equal(purchase(spent,3).plant,false);
  const repeat=earn({...spent,target:15},15,'day1');
  assert.equal(repeat.target,16);
  assert.equal(repeat.coins,0);
  const tomorrow=earn(repeat,15,'day2');
  assert.equal(purchase(purchase(tomorrow,0),1).coins,10);
  assert.equal(purchase(tomorrow,3).plant,true);
});
test('due words take priority over current district theme',()=>{
  const food={...phrases[0],topic:'food' as const},other=phrases[1];
  assert.equal(walkDeck([other,food],{},15,100)[0],food);
  assert.equal(walkDeck([food,other],{[other.id]:{card:{due:new Date(0)}}} as any,15,100)[0],other);
});
