import type {VocabWord,LanguageCode} from '../types/vocab';

export function meaning(word:VocabWord,lang:LanguageCode){
  const full=(lang==='ru' && word.meaningsRu?.[0] || word.meanings[0] || '').trim();
  const head=full.replace(/\([^()]*\)/g,'').split(/[;,，]/)[0].trim();
  if(full.length>23&&head.length>1)return head;
  if(!head&&full.startsWith('('))return full.slice(1).split(/[,，;)]/)[0].trim();
  return full;
}
function shuffle<T>(values:T[]){
  const a=values.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function makeRounds(words:VocabWord[],language:LanguageCode,review?:VocabWord[]){
  const chars=new Set<string>(), glosses=new Set<string>();
  const pool=shuffle(words).filter(w=>{
    const gloss=meaning(w,language).toLowerCase();
    if(!gloss || gloss.length>46 || !w.simplified || w.simplified.length>5 || chars.has(w.simplified) || glosses.has(gloss))return false;
    chars.add(w.simplified);glosses.add(gloss);
    return true;
  });
  if(pool.length<3)return [];
  return (review?shuffle(review):pool.slice(0,10)).map(answer=>{
    const others=pool.filter(w=>w.simplified!==answer.simplified && meaning(w,language).toLowerCase()!==meaning(answer,language).toLowerCase());
    const options=shuffle([answer,...shuffle(others).slice(0,2)]);
    return {options,answer,correct:options.indexOf(answer)};
  });
}
export interface LanternState {
  options:string[];
  selected:number|null;
  correct:number;
  hover:number;
  step:number;
}
