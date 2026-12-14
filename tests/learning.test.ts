import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Rating,gradeFromQuizOutcome,applyGrade,getOrCreateCard} from '../src/services/fsrsEngine';
import {mergeLearning, LearningSync} from '../src/services/learningSync';
import {meaning} from '../src/world/rounds';
import {DEFAULT_DAILY_STATS} from '../src/services/storage';

test('multiple successful activities are not failed attempts',()=>{
  for(const attempts of [1,2,3])assert.equal(gradeFromQuizOutcome({attempts,hadMistake:false,usedHint:false}),Rating.Good);
  assert.equal(gradeFromQuizOutcome({attempts:3,hadMistake:true,usedHint:false}),Rating.Again);
  assert.equal(gradeFromQuizOutcome({attempts:2,hadMistake:false,usedHint:true}),Rating.Hard);
});
const now=new Date();
const record=(wordId:string)=>({wordId,card:applyGrade(getOrCreateCard({},wordId),Rating.Good,now).card,lastRatedAt:now.toISOString()});
const data={progress:{a:record('a')},dailyStats:DEFAULT_DAILY_STATS,customWords:[]};
test('revision conflict keeps both devices and latest rating',()=>{
  const newer={...record('a'),lastRatedAt:new Date(+now+1000).toISOString()};
  const merged=mergeLearning(data,{...data,progress:{b:record('b'),a:newer}});
  assert.equal(merged.progress.a,newer);
  assert.ok(merged.progress.b);
});
test('a pending write survives reload and is retried for the same owner',async()=>{
  const cache=new Map();
  const original=globalThis.fetch;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>cache.get(k),setItem:(k:string,v:string)=>cache.set(k,v),removeItem:(k:string)=>cache.delete(k)}});
  try{
    globalThis.fetch=async()=>{throw Error('Offline')};
    const sync=new LearningSync('a',()=>{});
    sync.stage(data);
    await new Promise(r=>setImmediate(r));
    assert.ok(cache.has('world_pending_a'));
    globalThis.fetch=async(_,init)=>{
      if(init?.method==='PUT'){
        const body=JSON.parse(String(init.body));
        assert.equal(body.owner,'a');assert.equal(body.revision,0);
        return Response.json({revision:1});
      }
      return Response.json(null);
    };
    const next=new LearningSync('a',()=>{});
    const restored=await next.start({...data,progress:{}},false);
    assert.ok(restored?.progress.a.card.due instanceof Date);
    await next.retry();
    assert.ok(!cache.has('world_pending_a'));
  }finally{globalThis.fetch=original;Reflect.deleteProperty(globalThis,'localStorage');}
});
test('short translations stay balanced and HSK stroke data is available offline',()=>{
  const packs=new Map();
  for(let i=1;i<=6;i++)for(const w of JSON.parse(readFileSync('public/data/hsk-'+i+'.json','utf8'))){
    const gloss=meaning({meaningsRu:w.ru,meanings:w.m} as any,'ru');
    assert.ok(gloss&&!(/\([^)]*$/.test(gloss)),w.s+' '+gloss);
    for(const c of w.s){
      if(!/\p{Script=Han}/u.test(c))continue;
      const id=c.codePointAt(0)!>>8;
      if(!packs.has(id))packs.set(id,JSON.parse(readFileSync('public/strokes/'+id+'.json','utf8')));
      assert.ok(packs.get(id)[c]?.strokes.length,c);
    }
  }
});
