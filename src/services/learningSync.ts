import type {DailyStats,WordProgress,VocabWord} from '../types/vocab';
import {api,RevisionConflict} from './socialAccess';
import {currentStats,hydrateCardDates} from './storage';

export interface Learning {
  progress:Record<string,WordProgress>;
  dailyStats:DailyStats;
  customWords:VocabWord[];
}
type Remote=Learning & {revision:number};
export function restoreLearning(data:Learning):Learning{
  const progress:Learning['progress']={};
  for(const [id,item] of Object.entries(data.progress)){
    if(item?.card)progress[id]={...item,card:hydrateCardDates(item.card)};
  }
  return {progress, dailyStats:currentStats(data.dailyStats),customWords:data.customWords};
}

// Explicit conflict resolution. Keep the newest grade for each card and
// the union of user words. Never sum overlapping daily counters.
export function mergeLearning(local:Learning,remote:Learning):Learning{
  const progress={...remote.progress};
  for(const [id,item] of Object.entries(local.progress)){
    if(!progress[id]||item.lastRatedAt>=progress[id].lastRatedAt)progress[id]=item;
  }
  const a=local.dailyStats,b=remote.dailyStats;
  const dailyStats=a.date!==b.date?(a.date>b.date?a:b):{
    date:a.date,newWordsToday:Math.max(a.newWordsToday,b.newWordsToday),
    reviewsToday:Math.max(a.reviewsToday,b.reviewsToday),streak:Math.max(a.streak,b.streak),
    lastStudyDate:[a.lastStudyDate,b.lastStudyDate].sort().filter(Boolean).pop()??null
  };
  return {progress,dailyStats,customWords:[...new Map([...remote.customWords,...local.customWords].map(w=>[w.id,w])).values()]};
}

export class LearningSync {
  private busy=false;
  private pending?:Learning;
  private last?:Learning;
  private revision=0;
  private key:string;
  private conflict=false;
  active=true;
  constructor(readonly owner:string,private report:(status:string)=>void){
    this.key='world_pending_'+owner;
  }
  resumeLocal(data:Learning){
    const raw=localStorage.getItem(this.key);
    const pending=raw?JSON.parse(raw) as Remote:null;
    this.revision=pending?.revision??Number(localStorage.getItem(this.key+'_rev')||0);
    this.last=pending?restoreLearning(pending):data;
    if(pending)this.pending=this.last;
    return this.last;
  }
  async start(fresh:Learning,importGuest:boolean){
    const saved=localStorage.getItem(this.key);
    const remote=await api<Remote|null>('/learning');
    if(!this.active)return null;
    if(saved){
      const data=JSON.parse(saved) as Remote;
      this.revision=data.revision;
      this.pending=restoreLearning(data);
      this.last=this.pending;
      return this.pending;
    }
    if(remote){
      this.revision=remote.revision;
      this.last=restoreLearning(remote);
    }else if(importGuest){
      const result=await api<{revision:number}>('/learning/import','POST',{...fresh,owner:this.owner});
      this.revision=result.revision;
      this.last=fresh;
    }else this.last={progress:{},customWords:[],dailyStats:currentStats({...fresh.dailyStats,date:'',newWordsToday:0,reviewsToday:0,streak:0,lastStudyDate:null})};
    localStorage.setItem(this.key+'_rev',String(this.revision));
    return this.last;
  }
  stage(data:Learning){
    if(!this.active)return;
    if(this.last?.progress!==data.progress||this.last.dailyStats!==data.dailyStats||this.last.customWords!==data.customWords){
      this.last=this.pending=data;
      this.persist();
    }
    void this.retry();
  }
  private persist(){
    try{
      localStorage.setItem(this.key+'_rev',String(this.revision));
      if(this.pending)localStorage.setItem(this.key,JSON.stringify({...this.pending,revision:this.revision}));
      else localStorage.removeItem(this.key);
    }catch{this.report('Не удалось записать очередь. Скачайте резервную копию.');}
  }
  async retry(){
    if(this.busy||!this.active||!this.pending||this.conflict)return;
    this.busy=true;
    try{
      while(this.pending&&this.active){
        const data:Learning=this.pending;
        const result=await api<{revision:number}>('/learning','PUT',{...data,owner:this.owner,revision:this.revision});
        if(!this.active)return;
        this.revision=result.revision;
        if(data===this.pending)this.pending=undefined;
        this.persist();
        this.report('');
      }
    }catch(error){
      if(!this.active)return;
      this.conflict=error instanceof RevisionConflict;
      this.report(this.conflict?'conflict':'Изменения ждут синхронизации');
    }finally{this.busy=false;}
  }
  async merge(){
    const remote=await api<Remote|null>('/learning');
    if(!remote||!this.active||!this.pending)return;
    this.revision=remote.revision;
    const combined=mergeLearning(this.pending,restoreLearning(remote));
    this.conflict=false;
    this.stage(combined);
    return combined;
  }
}
