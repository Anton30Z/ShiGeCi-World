import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,RotateCcw,Trophy,Volume2,X} from 'lucide-react';
import {ArcadeEffects} from '../components/games/Arcade';
import type {VocabWord, LanguageCode} from '../types/vocab';
import {makeRounds,meaning} from './rounds';
import type {Flight} from './scene';

const record='shigeci_lantern_best_v1';
interface QuestProps{
  language:LanguageCode;
  words:VocabWord[];
  ready:boolean;
  flight:Flight;
  speak:(word:string)=>void;
  close:()=>void;
}
export function LanternQuest({language,words,ready,flight,speak,close}:QuestProps){
  const [deck]=useState(words);
  const [rounds,setRounds]=useState(()=>makeRounds(deck,language));
  const [step,setStep]=useState(0);
  const [hover,point]=useState(-1);
  const [selected,setSelected]=useState<number|null>(null);
  const [missed,miss]=useState<VocabWord[]>([]);
  const [score,award]=useState(0);
  const [chain,combo]=useState(0);
  const [best,update]=useState(()=>{try{return Number(localStorage.getItem(record))||0;}catch{return 0;}});
  const lock=useRef(false);
  const round=rounds[step],ru=language==='ru',done=!round;
  const right=selected===round?.correct;
  const l=(r:string,en:string)=>ru?r:en;
  const pick=(id:number)=>{
    if(!round || lock.current || selected!==null)return;
    lock.current=true;
    setSelected(id);
    if(id===round.correct){
      const total=score+100+chain*20;
      award(total);
      combo(chain+1);
      if(total>best){
        update(total);
        try{localStorage.setItem(record,String(total));}catch{/* Session best remains visible. */}
      }
    }else{
      combo(0);
      miss(a=>[...a,round.answer]);
    }
    speak(round.answer.simplified);
  };
  const again=(errors?:VocabWord[])=>{
    setRounds(makeRounds(deck,language,errors));
    setStep(0);point(-1);miss([]);combo(0);award(0);
  };
  useLayoutEffect(()=>{
    if(round)flight.game={hover,correct:round.correct,step,selected,options:round.options.map(w=>w.simplified)};
    return ()=>{flight.game=undefined;};
  },[round,hover,step,selected,flight]);
  useEffect(()=>{
    if(selected===null)return;
    const next=setTimeout(()=>{
      setStep(n=>n+1);setSelected(null);lock.current=false;
    },right?1450:2650);
    return ()=>clearTimeout(next);
  },[selected,right]);
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key==='Escape')close();
      if(!e.repeat && /^[123]$/.test(e.key))pick(Number(e.key)-1);
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  return <section className={'lantern-quest'+(done?' done':'')} aria-label={l('Полёт фонарей','Lantern Flight')}>
    <ArcadeEffects score={score} finished={done && score>0}/>
    <header>
      <button onClick={close}><ArrowLeft/>{l('К играм','Games')}</button>
      <span><Trophy/>{best}</span>
    </header>
    {round?<>
      <div className="lantern-question" aria-live="polite">
        <div className="sky-chapter"><i/>{l('Полёт фонарей','Lantern Flight')} · {step+1}/{rounds.length}<i/></div>
        <h1 data-long={meaning(round.answer,language).length>18}>{meaning(round.answer,language)}</h1>
        <p>{l('Выберите фонарь с верным переводом','Pick the lantern with the correct translation')}</p>
      </div>
      <div className="lantern-choices">
        {round.options.map((word,i)=><button key={word.id} disabled={selected!==null}
          data-answer={selected===null?'':i===round.correct?'right':selected===i?'wrong':'other'}
          onPointerEnter={()=>point(i)} onPointerLeave={()=>point(-1)}
          onFocus={()=>point(i)} onBlur={()=>point(-1)}
          onClick={()=>pick(i)} aria-label={(i+1)+' · '+word.simplified}>
          {!ready&&<span lang="zh-Hans">{word.simplified}</span>}
          <kbd>{i+1}</kbd>
        </button>)}
      </div>
      <div className="lantern-answer" aria-live="polite">
        {selected!==null&&<div className={right?'right':'wrong'}>
          {right?<Check/>:<X/>} {round.answer.simplified} · {round.answer.pinyin}
          {right && <b>+{100+(chain-1)*20}</b>}
        </div>}
        <p>{l('Счёт','Score')} <b>{score}</b> <span/> {l('Подряд','Streak')} <b>×{chain}</b></p>
      </div>
    </>:<div className="lantern-results">
      <div className="sky-chapter"><i/>{l('Полёт фонарей','Lantern Flight')}<i/></div>
      {rounds.length?<><h2>{rounds.length-missed.length} / {rounds.length} · {score}</h2>
        <p>{missed.length?l('Стоит повторить','Review these words'):l('Все фонари пойманы!','Every lantern caught!')}</p>
        <div>{missed.map(w=><button key={w.id} onClick={()=>speak(w.simplified)}>{w.simplified} · {w.pinyin} · {meaning(w,language)} <Volume2/></button>)}</div>
        {!!missed.length&&<button className="sky-primary" onClick={()=>again(missed)}>{l('Повторить ошибки','Review mistakes')}</button>}
        <button onClick={()=>again()}><RotateCcw/>{l('Играть снова','Play again')}</button>
      </>:<p>{l('Выберите уровень HSK, в котором есть хотя бы три слова.','Choose an HSK level with at least three words.')}</p>}
    </div>}
  </section>;
}
