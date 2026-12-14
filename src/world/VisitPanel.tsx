import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,Lightbulb,Volume2,X} from 'lucide-react';
import {another,missions,phraseId,type Line} from './missions';
import type {Flight,Venue} from './city';
import {stopSpeaking} from '../services/tts';

interface Props{
  venue:Venue;lang:number;flight:Flight;plant:boolean;fallback:boolean;
  speak:(text:string)=>void;close:()=>void;next:()=>void;
  complete:(results:{wordId:string;hadMistake:boolean;attempts:number;usedHint:boolean}[])=>number;
}
export function VisitPanel({venue,lang,flight,plant,fallback,speak,close,next,complete}:Props){
  const deck=missions[venue.id],l=(ru:string,en:string)=>lang?en:ru;
  const [index,setIndex]=useState(0),[count,serve]=useState(0);
  const [answer,select]=useState<number|null>(null),[hint,reveal]=useState(false);
  const [extra,correctOrder]=useState(false),[prize,reward]=useState<number|null>(null);
  const [listen,listenOnly]=useState(false);
  const [talking,talk]=useState(false);
  const timer=useRef<number|undefined>(undefined);
  const results=useRef(deck.map((_,i)=>({wordId:phraseId(venue.id,i),hadMistake:false,attempts:0,usedHint:false})));
  const original=deck[index];
  const beat=extra?{
    task:[l('На столе одна чашка. Попросите ещё одну.','Only one cup. Ask for another.')],
    question:deck[1].question,answers:[deck[1].answers[1],another,deck[1].answers[2]],correct:1,counts:[1,2,1]
  }:original;
  const correct=answer===beat.correct,done=prize!==null;
  const current=results.current[index];
  useEffect(()=>{flight.visit={id:venue.id,count,talking,happy:done||correct,plant};
    return ()=>{flight.visit=undefined;};
  },[venue,count,talking,done,correct,plant,flight]);
  useEffect(()=>()=>{clearTimeout(timer.current);stopSpeaking();},[]);
  function say(line:Line){
    clearTimeout(timer.current);talk(true);speak(line[0]);timer.current=window.setTimeout(()=>talk(false),1250);
  }
  function pick(i:number){
    if(answer!==null||done)return;
    select(i);serve(beat.counts[i]);say(beat.answers[i]);
    current.attempts++;
    if(i!==beat.correct)current.hadMistake=true;
  }
  function advance(){
    if(!correct){
      const extraCup=venue.id===15&&index===0&&count===1;
      if(extraCup)correctOrder(true);
      if(listen)say(extraCup?deck[1].question:beat.question);
      select(null);return;
    }
    if(index===deck.length-1){reward(complete(results.current));return;}
    if(listen)say(deck[index+1].question);
    setIndex(index+1);reveal(false);select(null);correctOrder(false);
  }
  const name=venue.name[lang],item=[l('Чашек','Cups'),l('Яблок','Apples'),l('Билетов','Tickets'),l('Книг','Books')][venue.id-15];
  return <section className="visit" aria-label={name}>
    <header><b>{venue.hanzi} · {name}</b><button onClick={close} aria-label={l('На улицу','Street')}><X/></button></header>
    <div className="visit-sheet">
      <div className="visit-line"><b>{venue.host}</b><span>{item} · {count}</span>{!done&&<button className="listen" aria-pressed={listen} onClick={()=>{listenOnly(!listen);if(!listen){reveal(false);say(beat.question);}}}>{l('На слух','Listen')}</button>}<span>{index+1} / {deck.length}</span></div>
      {fallback&&<div className="still-items">{[...Array(count)].map((_,i)=><span key={i}>{['茶','苹果','票','书'][venue.id-15]}</span>)}</div>}
      {done?<div className="visit-end">
        <h2>{[l('Чай на троих','Tea for three'),l('Два яблока за три юаня','Two apples for three yuan'),l('Билет в Пекин','Ticket to Beijing'),l('Книга на столе','Book on the table')][venue.id-15]}</h2>
        <p>{l('В расписании повторений','Scheduled for review')} · {deck.length} {prize?' · +'+prize+' 🪙':''}</p>
        {deck.map((b,i)=><button key={i} onClick={()=>say(b.answers[b.correct])}><Volume2/>{b.answers[b.correct][0]} <small>{results.current[i].hadMistake?l('Повторить','Review'):'✓'}</small></button>)}
        <button className="visit-next" onClick={next}>{l('Следующее место','Next stop')}<ArrowRight/></button>
      </div>:<>
        <div className="visit-dialog">
          <button onClick={()=>say(beat.question)}><Volume2/><b>{listen&&!hint&&answer===null?l("Слушать","Play"):beat.question[0]}</b></button>
          <button className="hint" aria-pressed={hint} onClick={()=>{current.usedHint=true;reveal(!hint);}}><Lightbulb/>{l('Подсказка','Hint')}</button>
        </div>
        {hint&&<p>{beat.question[1]} · {beat.question[lang+2]}</p>}
        <h3>{beat.task[lang]??beat.task[0]}</h3>
        {answer===null?<div className="visit-options">
          {beat.answers.map((line,i)=><button key={i} onClick={()=>pick(i)}>
            <b>{line[0]}</b><small>{line[1]}{hint?' · '+line[lang+2]:''}</small>
          </button>)}
        </div>:<div className="visit-feedback" aria-live="polite">
          <button onClick={()=>say(beat.answers[answer])}><Volume2/>{beat.answers[answer][0]} · {beat.answers[answer][lang+2]}</button>
          <p>{correct?l('Верно!','Correct!'):venue.id===15&&index===0&&count===1?l('Принесли одну чашку. У подруги ещё нет чая.','Your friend still needs tea.'):l('Попробуйте иначе. Послушайте вопрос ещё раз.','Try again. Listen to the question once more.')}</p>
          <button className="visit-next" onClick={advance}>{correct?<Check/>:<ArrowRight/>}{correct?(index===deck.length-1?l('Завершить','Finish'):l('Продолжить','Continue')):l('Исправить','Try again')}</button>
        </div>}
      </>}
    </div>
  </section>;
}
