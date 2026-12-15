import {challenges} from '../components/games/Arcade';
import {stalls} from './places';
import type {Visit} from './interior';
import type {LanternState} from './rounds';
import type {TopicId,VocabWord,WordProgress} from '../types/vocab';
export interface Flight {language:0|1;progress:number;pause:boolean;still:boolean;visit?:Visit;game?:LanternState}
export interface Venue {
  id:number;key:string;hanzi:string;name:[string,string];host:string;
  district:number;side:1|-1;color:string;topics:TopicId[];
}
export const venues:Venue[]=[
  {id:15,key:'tea',hanzi:'云茶馆',name:['Чайная','Tea house'],host:'林悦 · Lín Yuè',district:0,side:1,color:'#267165',topics:['food','people']},
  {id:16,key:'market',hanzi:'青果市',name:['Фруктовый рынок','Fruit market'],host:'陈伯 · Chén Bó',district:1,side:1,color:'#bf4a35',topics:['food','descriptions']},
  {id:17,key:'station',hanzi:'海湾站',name:['Вокзал','Station'],host:'小安 · Xiǎo Ān',district:2,side:-1,color:'#386487',topics:['places','time','travel']},
  {id:18,key:'home',hanzi:'小院',name:['Мой двор','My courtyard'],host:'小梅 · Xiǎo Méi',district:4,side:1,color:'#895277',topics:['home','people']}
];
export const gameAt=(id:number)=>challenges[stalls[Math.floor((id-5)/2)][(id-5)%2]];
export const venueById=(id:number)=>venues.find(v=>v.id===id);
export const region=(id:number)=>id<5?id:id<15?Math.floor((id-5)/2):venueById(id)?.district??0;
export type Quality='auto'|'eco'|'high';
export function walkDeck(words:VocabWord[],progress:Record<string,WordProgress>,area:number,now:number){
  const themes:TopicId[][]=[['basics','people'],['actions','home'],['communication','time'],['places','work'],['food','travel']];
  const topics=venueById(area)?.topics??themes[region(area)];
  const priority=(w:VocabWord)=>{
    const card=progress[w.id]?.card;
    return (card&&+card.due<=now?8:0)+(w.topic&&topics.includes(w.topic)?4:0)+(card?.lapses?2:0)+(!card?1:0);
  };
  return words.map(w=>({w,p:priority(w)})).sort((a,b)=>b.p-a.p).map(v=>v.w);
}
