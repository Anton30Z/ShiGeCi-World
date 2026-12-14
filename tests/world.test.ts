import {arrival,roll,feet,doors,R,sites,frameAt,up} from '../src/world/globe';
import {readFileSync,statSync} from 'node:fs';
import {stalls} from '../src/world/places';
import assert from 'node:assert/strict';
import test from 'node:test';
import {island} from '../src/world/legacy/landmarks';
import {places} from '../src/world/places';
import {makeRounds,meaning} from '../src/world/rounds';
import {STARTER_HSK1_WORDS as starters} from '../src/data/starterHsk1';
import {currentStats, getLocalDateString, getYesterdayDateString} from '../src/services/storage';

test('each landmark has finite coordinates, vertices and one colour per vertex',()=>{
  for(let id=0;id<places.length;id++){
    const model=island(id);
    const mesh=model.finish();
    const {position,color}=mesh.geometry.attributes;
    assert.equal(position.count,color.count);
    assert.ok(position.count>10000);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(color.array.every(Number.isFinite));
    mesh.geometry.computeBoundingBox();
    assert.ok(mesh.geometry.boundingBox!.max.y>4);
    assert.ok(model.lights.length>=5);
    mesh.geometry.dispose();mesh.material.dispose();
  }
});

test('lanterns are distinct, the answer matches the prompt in both languages and replay uses mistakes only',()=>{
  for (const language of ['ru','en'] as const){
    const pool=[...starters,...starters];
    const rounds=makeRounds(pool,language);
    assert.equal(rounds.length,10);
    assert.equal(new Set(rounds.map(r=>r.answer.id)).size,10);
    for(const round of rounds){
      assert.equal(round.options.length,3);
      assert.equal(round.options[round.correct],round.answer);
      assert.equal(new Set(round.options.map(w=>w.simplified)).size,3);
      assert.equal(new Set(round.options.map(w=>meaning(w,language))).size,3);
    }
    const replay=makeRounds(pool,language,[rounds[4].answer]);
    assert.equal(replay.length,1);
    assert.equal(replay[0].answer,rounds[4].answer);
    assert.equal(replay[0].options.length,3);
    assert.equal(makeRounds(pool.slice(0,2),language).length,0);
  }
});

test('yesterday’s server data resets the daily goal while preserving the streak',()=>{
  const yesterday=getYesterdayDateString();
  const stats=currentStats({date:yesterday,lastStudyDate:yesterday,newWordsToday:7,reviewsToday:4,streak:5});
  assert.equal(stats.date,getLocalDateString());
  assert.equal(stats.newWordsToday,0);
  assert.equal(stats.reviewsToday,0);
  assert.equal(stats.streak,5);
});

test('each street game has a unique stall',()=>{
  assert.equal(stalls.length,places.length);
  assert.deepEqual(stalls.flat().sort((a,b)=>a-b),Array.from({length:10},(_,i)=>i));
});

test('recordings stay inside packs and all starter words are available offline',()=>{
  const {packs,clips,phrases}=JSON.parse(readFileSync('public/voice/catalog.json','utf8'));
  const sizes=packs.map((name:string)=>statSync('public/voice/'+name).size);
  for(const [i,start,size] of Object.values(clips) as number[][]){
    assert.ok(start>=0 && size>0 && start+size<=sizes[i]);
  }
  for(const keys of Object.values(phrases) as string[][])assert.ok(keys.every(k=>clips[k]));
  for(const {simplified:w} of starters){
    const keys=clips[w]?[w]:phrases[w];
    assert.ok(keys?.length && keys.every((k:string)=>packs[clips[k][0]].startsWith('starter-')),w);
  }
});

test('spherical movement crosses poles and returns after one full turn on either axis',()=>{
  sites.forEach((site,i)=>{
    assert.ok(up.clone().applyQuaternion(frameAt(site)).distanceTo(site)<1e-8);
    const q=arrival(i);
    assert.ok(feet(q).distanceTo(doors[i])<1e-8);
    const original=q.clone();
    for(const [x,z] of [[1,0],[0,-1],[.6,.8]]){
      for(let j=1;j<=120;j++){
        roll(q,x*Math.PI*R/60,z*Math.PI*R/60);
        if(j===60)assert.ok(feet(q).dot(doors[i])<-.99999);
      }
      assert.ok(q.angleTo(original)<1e-6);
    }
  });
});
