// Rebuild from hugolpz/audio-cmn f759a0f18f27690742957619e1248ed91e9b3f2c.
// Each clip remains an unmodified MP3. See public/voice/CREDITS.txt.
import {readFileSync, readdirSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

const src=process.argv[2]||'.local/audio-cmn', out='public/voice';
mkdirSync(out,{recursive:true});
const words=[1,2,3,4,5,6].flatMap(i=>JSON.parse(readFileSync('public/data/hsk-'+i+'.json','utf8')));
const starter=Array.from(readFileSync('src/data/starterHsk1.ts','utf8').matchAll(/id: 'hsk1-([^']+)'/g),m=>m[1]);
const sites={'词语殿':'ci2 yu3 dian4','书法园':'shu1 fa3 yuan2','声调峰':'sheng1 diao4 feng1','藏书阁':'cang2 shu1 ge2','夜市':'ye4 shi4'};
const tones=Array.from(readFileSync('src/components/TonesTrainerView.tsx','utf8').matchAll(/base: '(\w+)'|tone: (\d), pinyin: '[^']+', char: '(.)'/g));
const exact=new Set(readdirSync(src+'/24k-abr/hsk').map(f=>f.slice(4,-4)));
const syllables=new Set(readdirSync(src+'/24k-abr/syllabs').map(f=>f.slice(4,-4)));
const clips={}, phrases={}, packs=[];
let current=[], size=0, total=0, initial=true;
function flush(){
  if(!size)return;
  const bytes=Buffer.concat(current);
  const name=(initial?'starter-':'words-')+createHash('sha256').update(bytes).digest('hex').slice(0,14)+'.pack';
  writeFileSync(out+'/'+name,bytes);
  packs.push(name);total+=size;current=[];size=0;
}
function add(key){
  if(clips[key])return;
  const sub=key.startsWith('@')?'syllabs':'hsk';
  const file=src+'/'+(initial?'64k':'24k-abr')+'/'+sub+'/cmn-'+key.replace(/^@/,'')+'.mp3';
  const data=readFileSync(file);
  if(size+data.length>700000)flush();
  clips[key]=[packs.length,size,data.length];
  size+=data.length;
  current.push(data);
}
function phrase(text,numeric='',preferSyllable=false){
  if(phrases[text]||clips[text])return;
  if(!preferSyllable && exact.has(text)){add(text);return;}
  const parts=numeric.toLowerCase().replaceAll('ü','v').replaceAll('u:','v').split(/\s+/);
  const ids=parts.map((p,i)=>syllables.has(p)?'@'+p:exact.has(text[i])?text[i]:null);
  if(ids.includes(null))return;
  for(const id of ids)add(id);
  if(ids[0]!==text)phrases[text]=ids;
}
let base='';
for(const [,s,t,c] of tones){
  if(s)base=s;
  else phrase(c,base+t,true);
}
for(const [w,p] of Object.entries(sites))phrase(w,p);
for(const id of starter)phrase(id,words.find(x=>x.s===id)?.n);
flush();initial=false;
for(const {s,n} of words)phrase(s,n);
const missing=words.filter(x=>!clips[x.s]&&!phrases[x.s]);
flush();
writeFileSync(out+'/catalog.json',JSON.stringify({packs,clips,phrases})+'\n');
console.log({recordings:Object.keys(clips).length,words:words.length,whole:words.filter(w=>clips[w.s]).length,
  missing:missing.length,example:missing.slice(0,8).map(w=>w.s),starterMissing:starter.filter(s=>!clips[s]&&!phrases[s]),packs:packs.length,total});
