import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs';
const source='node_modules/hanzi-writer-data/';
const dir='public/strokes/';
mkdirSync(dir,{recursive:true});
copyFileSync(source+'ARPHICPL.TXT',dir+'ARPHICPL.TXT');
const byCode=new Map(),missing=[];
const words=[1,2,3,4,5,6].flatMap(n=>JSON.parse(readFileSync('public/data/hsk-'+n+'.json','utf8')).map(w=>w.s));
for(const char of new Set(words.join('')+'茶馆请再来一杯谢谢两我要苹果钱多少车站哪左右前后家')){
  if(!/\p{Script=Han}/u.test(char))continue;
  const file=source+char+'.json';
  if(!existsSync(file)){missing.push(char);continue;}
  const key=char.codePointAt(0)>>8;
  if(!byCode.has(key))byCode.set(key,{});
  byCode.get(key)[char]=JSON.parse(readFileSync(file,'utf8'));
}
for(const [k,pack] of byCode)writeFileSync(dir+k+'.json',JSON.stringify(pack));
console.log('Offline strokes:',byCode.size,'packs, missing:',missing.join('')||'none');
