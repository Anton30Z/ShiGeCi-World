import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Layers,RefreshCw,ArrowRight,ArrowUp, BookOpen, Box, Check, ChevronRight, Gamepad2, Globe2, Menu, Music2, Play, Settings, Volume2, X, Zap,User,ChartNoAxesColumn} from 'lucide-react';
import {GamesSection, type ActiveGameId} from '../components/games/GamesSection';
import type {AppSettings, DailyStats, HskLevel, VocabWord} from '../types/vocab';
import {LanternQuest} from './LanternQuest';
import {challenges} from '../components/games/Arcade';
import type {Controls} from './planet';
import {places,stalls,placeAtHash} from './places';
import {meaning} from './rounds';
import {Chimes} from './chimes';
import type {Flight} from './scene';

interface Props {
  hidden:boolean;
  busy:boolean;
  guest:boolean;
  login?:string;
  settings:AppSettings;
  daily:DailyStats;
  due:number;
  mastered:number;
  learned:number;
  count:number;
  words:VocabWord[];
  error:string|null;
  onTravel:(index:number)=>void;
  onQuickTest:()=>void;
  onAccount:()=>void;
  onSettings:()=>void;
  onDictionary:()=>void;
  onLab:()=>void;
  onGame:(game:ActiveGameId)=>void;
  onLevel:(level:HskLevel)=>void;
  onRefresh:()=>void;
  speak:(word:string)=>void;
}

export function Mark() {
  return <span className="jade-mark">
    <svg viewBox="0 0 58 52" fill="currentColor" aria-hidden="true">
      <path d="M2 31 11 20l7 2 8 9-14-8zm16-7L16 2l16 24-4 5zm11 8L55 7 41 31l-11 4zm-16-7 15 10 17-2-19 8zm14 18 9-4-18 12z"/>
      <path d="m8 11 2.3 1.4L13 11l-1.3 2.7L13 16l-2.7-1.2L8 16l1-2.3z"/>
    </svg><b>ShiGeCi</b><span lang="zh-Hans">十个词</span>
  </span>;
}

function Dialog({onClose,label,large,children}:{onClose:()=>void;label:string;large:boolean;children:React.ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog className={'jade-dialog'+(large?' is-wide':'')} aria-label={label} ref={ref}
    onCancel={onClose} onClick={e=>{if(e.target===ref.current)onClose();}}>
    <div className="jade-panel">
      <button type="button" className="jade-close" aria-label={document.documentElement.lang==='ru'?'Закрыть':'Close'} onClick={onClose}><X/></button>
      {children}
    </div>
  </dialog>;
}


export function World(p:Props){
  const lang=p.settings.language==='ru'?0:1;
  const l=(ru:string,en:string)=>lang===0?ru:en;
  const [index,choose]=useState(placeAtHash);
  const [near,update]=useState(index);
  const [panel,setPanel]=useState<'games'|'progress'|'levels'|null>(null);
  const [ready,setReady]=useState(false);
  const [fallback,setFallback]=useState(new URLSearchParams(location.search).has('still'));
  const [overview,showMap]=useState(false),[menu,open]=useState(false);
  const [sound,setSound]=useState(false),[playing,play]=useState(false);
  const [step,nextStep]=useState(0);
  const canvas=useRef<HTMLCanvasElement>(null),stats=useRef<HTMLOutputElement>(null);
  const [visible,setVisible]=useState(!document.hidden);
  const flight=useRef<Flight>({progress:index,pause:false,inspect:false,still:false,onSelect:()=>{}});
  const input=useRef<Controls>({stick:[0,0],teleport:null,overview:false,jump:false,onStep:()=>nextStep(n=>n+1),near:()=>{},enter:()=>{}});
  const {activeHskLevels:levels,dailyNewLimit:goal}=p.settings;
  const done=p.daily.newWordsToday;
  const word=p.words[step%p.words.length];
  const gameAt=(id:number)=>challenges[stalls[Math.floor((id-5)/2)][(id-5)%2]];
  const go=(id:number)=>{
    open(false);showMap(false);
    if(id>=5)p.onGame(gameAt(id).id);
    else if(id===4)setPanel('games');
    else p.onTravel(id);
  };
  const fly=(i:number)=>{
    input.current.teleport=i;update(i);choose(i);showMap(false);open(false);
  };
  const blocked=!!panel||p.hidden||p.busy||menu;
  flight.current.pause=blocked;
  input.current.overview=overview;
  input.current.near=id=>{update(id);choose(id<5?id:Math.floor((id-5)/2));};
  input.current.enter=go;
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const motion=()=>{flight.current.still=media.matches;};
    const jump=()=>fly(placeAtHash());
    const visibility=()=>setVisible(!document.hidden);
    motion();media.addEventListener('change',motion);
    window.addEventListener('hashchange',jump);document.addEventListener('visibilitychange',visibility);
    return ()=>{media.removeEventListener('change',motion);window.removeEventListener('hashchange',jump);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  useEffect(()=>{
    if(fallback)return;
    let disposed=false,clean:(()=>void)|undefined;
    import('./planet').then(({startPlanet})=>{
      if(!disposed)clean=startPlanet(canvas.current!,flight.current,input.current,stats.current,setReady);
    }).catch(err=>{console.error(err);if(!disposed)setFallback(true);});
    return ()=>{disposed=true;clean?.();};
  },[fallback]);
  useEffect(()=>{
    if(blocked||playing||!visible||!sound||typeof AudioContext==='undefined')return;
    const bells=new Chimes();bells.play();bells.visit(index);
    return ()=>bells.stop();
  },[sound,blocked,visible,playing,index]);
  useEffect(()=>{if(!p.hidden)history.replaceState(null,'','#'+places[index].id);},[index,p.hidden]);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(playing||p.busy||p.hidden||panel)return;
      if(e.key==='Escape'){open(false);showMap(false);}
      if(e.key==='Enter'&&!(e.target instanceof HTMLButtonElement)&&!menu)go(near);
    };
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
  });
  const labels={games:l('Игры','Games'),progress:l('Прогресс','Progress'),levels:l('Уровни HSK','HSK levels')};
  const today=l('Новых слов сегодня','New words today');
  const toggle=()=>{open(false);showMap(!overview);};
  return <div className={'sky-world planet'+(p.hidden?' away':'')+(ready?' live':'')} data-playing={playing} inert={p.hidden||p.busy}>
    <canvas className="planet-surface" ref={canvas} aria-label={l('Город. Ходьба стрелками, поворот мышью или Q и E, прыжок пробелом','City. Arrow keys to walk, mouse or Q and E to turn, space to jump')}/>
    {!playing&&<>
      <div className="paper-top">
        <button className="paper-word" onClick={()=>word&&p.speak(word.simplified)} title={l('Произношение','Pronunciation')}>
          <strong lang="zh-Hans">{word?.simplified}</strong>
          <span>{word?.pinyin}<b>{word&&meaning(word,p.settings.language)}</b></span><Volume2/>
        </button>
        <button aria-label={l('Следующее слово','Next word')} onClick={input.current.onStep}><ChevronRight/></button>
      </div>
      <button className="paper-menu" aria-label={l('Меню','Menu')} onClick={()=>open(!menu)}>{menu?<X/>:<Menu/>}</button>
      {!menu&&!overview&&!fallback&&ready&&<>
        <WalkPad state={input.current} ru={!lang}/>
        <nav className="paper-tools">
          <button onClick={toggle} title={l('Планета','Planet')}><Globe2/></button>
          <button onClick={()=>setPanel('games')} title={labels.games}><Gamepad2/></button>
          <button title={l('Прыжок','Jump')} onPointerDown={()=>input.current.jump=true} onClick={e=>{if(!e.detail)input.current.jump=true;}}><ArrowUp/></button>
        </nav>
      </>}
      {!menu&&!overview&&!fallback&&<button className="paper-go" onClick={()=>go(near)}>
        <Play fill="currentColor"/>{near>=5?gameAt(near).title[lang]:places[near].action[lang]}
      </button>}
      {(overview||fallback)&&!menu&&<div className="paper-map">
        {!fallback&&<button onClick={toggle}><X/>{l('На улицу','Street')}</button>}
        {places.map((pl,i)=><button key={pl.id} onClick={()=>fallback?go(i):fly(i)}><b>{pl.hanzi}</b>{pl.short[lang]}</button>)}
      </div>}
      {menu&&<div className="paper-sheet">
        <strong>十个词 · ShiGeCi</strong>
        <small>{today} · {done} / {goal}</small>
        <button onClick={()=>go(0)}><Play/>{places[0].action[lang]}</button>
        <button onClick={()=>{open(false);p.onQuickTest();}}><Zap/>{l('Быстрый тест','Quick quiz')}</button>
        <button onClick={toggle}><Globe2/>{l('Карта планеты','Planet map')}</button>
        <button onClick={()=>{open(false);p.onDictionary();}}><BookOpen/>{l('Словарь','Dictionary')}</button>
        <button onClick={()=>{open(false);setPanel('games');}}><Gamepad2/>{labels.games}</button>
        <button onClick={()=>{open(false);setPanel('progress');}}><ChartNoAxesColumn/>{labels.progress}</button>
        <button onClick={()=>{open(false);setPanel('levels');}}><Check/>HSK {levels.join(' · ')}</button>
        <button onClick={()=>setSound(!sound)} aria-pressed={sound}><Music2/>{l('Музыка','Music')} {sound?'✓':'–'}</button>
        <button onClick={()=>{open(false);p.onSettings();}}><Settings/>{l('Настройки','Settings')}</button>
        <button onClick={()=>{open(false);p.onAccount();}}><User/>{p.login||l('Личный кабинет','Account')}</button>
        <small>{l('Стрелки — идти · Q / E — повернуть · Пробел — прыгнуть. На телефоне ведите левым пальцем, правым вращайте камеру.','Arrows to walk · Q / E to turn · Space to jump. Move with your left thumb, look with your right.')}</small>
      </div>}
    </>}
    {new URLSearchParams(location.search).has('stats')&&<output className="sky-stats" ref={stats}>{fallback?'2D':'…'}</output>}
    {panel && !p.busy && !p.hidden && <Dialog label={labels[panel]} large={panel==='games'} onClose={()=>setPanel(null)}>
      {panel==='games'?<GamesSection language={p.settings.language} onStartGame={p.onGame} onLanterns={()=>{setPanel(null);play(true);}}/>:<>
        <div className="sky-chapter"><i/>ShiGeCi<i/></div>
        <h2>{labels[panel]}</h2>
        {panel==='progress'?<>
          <div className="sky-numbers">{[[p.daily.streak,l('Дней подряд','Day streak')],[done,today],[p.daily.reviewsToday,l('Повторено','Reviews')],[p.due,l('К повторению','Due')],[p.learned,l('В изучении','Studied')],[p.mastered,l('Освоено','Mastered')]].map(([v,k])=><div key={k}><b>{v}</b>{k}</div>)}</div>
          <button className="jade-option" onClick={()=>setPanel('levels')}><Layers/>{labels.levels}<ChevronRight/></button>
          <button className="jade-option" onClick={()=>{setPanel(null);p.onLab();}}><Box/>{l('3D-лаборатория','3D Lab')}<ChevronRight/></button>
        </>:<>
          {p.guest&&<button className="jade-option" onClick={()=>{setPanel(null);p.onAccount();}}>{l("Гостю доступны 30 слов HSK 1. Войти","30 HSK 1 words for guests. Sign in")}<ChevronRight/></button>}
          <div className="sky-levels">{([1,2,3,4,5,6] as const).map(level=><button key={level} aria-pressed={levels.includes(level)} disabled={p.guest||levels.length===1 && levels.includes(level)} onClick={()=>p.onLevel(level)}>
            HSK {level} {levels.includes(level)&&<Check/>}
          </button>)}</div>
          <button className="jade-option" onClick={p.onRefresh}><RefreshCw/>{l('Обновить словарь','Refresh dictionary')} · {p.count}</button>
          {p.error && <p role="alert">{p.error}</p>}
          <button className="sky-primary" onClick={()=>setPanel(null)}><Check/>{l('Готово','Done')}<ArrowRight/></button>
        </>}
      </>}
    </Dialog>}
    {playing&&<LanternQuest words={p.words} language={p.settings.language} speak={p.speak} ready={ready} flight={flight.current} close={()=>{play(false);setPanel('games');}}/>}
  </div>;
}

function WalkPad({state,ru}:{state:Controls;ru:boolean}){
  const set=(e:React.PointerEvent<HTMLDivElement>)=>{
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const len=Math.max(30,Math.hypot(x,y));
    state.stick=[x/len,y/len];
    e.currentTarget.style.setProperty('--pad-x',30*x/len+'px');
    e.currentTarget.style.setProperty('--pad-y',30*y/len+'px');
  };
  const reset=(e:React.PointerEvent<HTMLDivElement>)=>{
    state.stick=[0,0];e.currentTarget.style.removeProperty('--pad-x');e.currentTarget.style.removeProperty('--pad-y');
  };
  useEffect(()=>()=>{state.stick=[0,0];},[state]);
  return <>
    <div className="walk-pad" title={ru?'Движение':'Move'} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);set(e);}}
      onPointerMove={set} onPointerCancel={reset} onPointerUp={reset} onLostPointerCapture={reset}>
      <i/>
    </div>

  </>;
}
