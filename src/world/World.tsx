import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Footprints,Map,Cloud,ArrowRight, BookOpen, Box, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, Compass, Flame, Gamepad2, Layers, Maximize, Minimize, Music2, Play, RefreshCw, Rotate3D, Settings, Volume2, X, Zap} from 'lucide-react';
import {GamesSection, type ActiveGameId} from '../components/games/GamesSection';
import type {AppSettings, DailyStats, HskLevel, VocabWord} from '../types/vocab';
import {LanternQuest} from './LanternQuest';
import {challenges,artwork} from '../components/games/Arcade';
import type {Walk} from './riverWalk';
import {places,stalls,illustration,lastPlace,placeAtHash} from './places';
import {meaning} from './rounds';
import {Chimes} from './chimes';
import type {Flight} from './scene';

interface Props {
  hidden:boolean;
  busy:boolean;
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

const stars=Array.from({length:60},(_,i)=> <i key={i} style={{left:(i*73.3%100)+'%', top:(i*i*5.89%94)+'%',animationDelay:-i*.76+'s'}}/>);
export function World(p:Props){
  const lang=p.settings.language==='ru'?0:1;
  const l=(ru:string,en:string)=>lang===0?ru:en;
  const [index,choose]=useState(placeAtHash);
  const [panel,setPanel]=useState<'games'|'progress'|'levels'|null>(null);
  const [ready,setReady]=useState(false);
  const [fallback,setFallback]=useState(new URLSearchParams(location.search).has('still'));
  const [inspect,inspectScene]=useState(false);
  const [sound,setSound]=useState(false);
  const [playing,play]=useState(false);
  const [visible,setVisible]=useState(!document.hidden);
  const map=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null), stats=useRef<HTMLOutputElement>(null);
  const soundscape=useRef<Chimes|null>(null);
  const flight=useRef<Flight>({progress:index,pause:false,inspect:false,still:false,onSelect:()=>{}});
  const [city,setCity]=useState(()=>new URLSearchParams(location.search).get('view')!=='sky');
  const [step,nextStep]=useState(0);
  const word=p.words[step%p.words.length];
  const walker=useRef<Walk>({onStep:()=>nextStep(n=>n+1),mode:false,stick:[0,0],markers:[],onAddress:()=>{},onGame:()=>{}});
  const walking=inspect&&city;
  walker.current.mode=walking;
  walker.current.onAddress=choose;
  walker.current.onGame=i=>p.onGame(challenges[i].id);
  flight.current.walk=city?walker.current:undefined;
  const destination=useRef<number|null>(null);
  const blocked=!!panel || p.busy || p.hidden;
  const place=places[index];
  const {activeHskLevels:levels,dailyNewLimit:goal}=p.settings;
  const done=p.daily.newWordsToday;
  const go=(i:number)=>{
    if(i===lastPlace)setPanel('games');
    else p.onTravel(i);
  };
  flight.current.onSelect=go;
  flight.current.pause=blocked;
  flight.current.inspect=inspect;
  const fly=(id:number,instant=false)=>{
    const el=map.current!;
    if(city && inspect)inspectScene(false);
    const idx=Math.max(0,Math.min(lastPlace,id));
    destination.current=idx;
    choose(idx);
    el.scrollTo({top:idx*el.clientHeight,behavior:flight.current.still||instant?'instant':'smooth'});
    if(instant || flight.current.still) {
      flight.current.progress=idx;
      destination.current=null;
    }
  };
  useLayoutEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion=()=>{flight.current.still=media.matches;};
    motion();
    const div=map.current!;
    const jump=()=>fly(placeAtHash(),true);
    const resize=()=>{if(!walker.current.mode)fly(Math.round(flight.current.progress),true);};
    const visibility=()=>setVisible(!document.hidden);
    jump();
    const scroll=()=>{
      if(walker.current.mode)return;
      const f=Math.max(0,Math.min(lastPlace,div.scrollTop/(div.clientHeight||1)));
      flight.current.progress=f;
      if(destination.current!==null && Math.abs(destination.current-f)<.01)destination.current=null;
      if(destination.current===null)choose(Math.round(f));
      div.style.setProperty('--step',String(f));
    };
    const interrupt=()=>{destination.current=null;};
    const stop=()=>{interrupt();scroll();};
    div.addEventListener('scroll',scroll);
    div.addEventListener('scrollend',stop);
    div.addEventListener('wheel',interrupt);
    div.addEventListener('touchstart',interrupt);
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('resize',resize);
    window.addEventListener('hashchange',jump);
    media.addEventListener('change',motion);
    return ()=>{
      div.removeEventListener('scroll',scroll);
      div.removeEventListener('scrollend',stop);
      div.removeEventListener('wheel',interrupt);
      div.removeEventListener('touchstart',interrupt);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('resize',resize);
      window.removeEventListener('hashchange',jump);
      media.removeEventListener('change',motion);
    };
  },[]);
  useEffect(()=>{
    if(fallback)return;
    let disposed=false, clean:(()=>void)|undefined;
    import('./scene').then(({startFlight})=>{
      if(!disposed)clean=startFlight(canvas.current!,map.current!,flight.current,stats.current,setReady);
    }).catch(()=>{if(!disposed)setFallback(true);});
    return ()=>{disposed=true;clean?.();};
  },[fallback,city]);
  useEffect(()=>{
    if(blocked || playing || !visible || !sound || typeof AudioContext==='undefined')return;
    const chimes=new Chimes();
    soundscape.current=chimes;
    chimes.play(); chimes.visit(index);
    return ()=>{soundscape.current=null;chimes.stop();};
  },[sound,blocked,visible,playing]);
  useEffect(()=>{
    if(!p.hidden)history.replaceState(null,'','#'+place.id);
    soundscape.current?.visit(index);
  },[index,p.hidden]);
  useEffect(()=>{
    if(blocked || playing)return;
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){if(walking)fly(index,true);else inspectScene(false);return;}
      if(e.key==='Enter' && e.target===map.current && (!inspect||city)){go(index);return;}
      if(walking)return;
      const offset=['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:0;
      if(offset || e.key==='Home' || e.key==='End'){
        e.preventDefault();
        fly(offset?index+offset:e.key==='Home'?0:lastPlace);
      }
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  });
  const labels={games:l('Игры','Games'),progress:l('Прогресс','Progress'),levels:l('Уровни HSK','HSK levels')};
  const today=l('Новых слов сегодня','New words today');
  const nav=[
    [Compass,l('Мир','World'),()=>fly(0)],
    [BookOpen,l('Словарь','Dictionary'),p.onDictionary],
    [Gamepad2,labels.games,()=>setPanel('games')],
    [ChartNoAxesColumn,labels.progress,()=>setPanel('progress')]
  ] as const;
  return <div className={'sky-world'+(city?' river-town':'')+(walking?' strolling':inspect?' exploring':'')+(ready?' rendered':'')+(p.hidden?' away':'')}
    data-island={index} data-playing={playing} inert={p.hidden||p.busy} style={{'--tint':place.tint,'--hue':place.hue+'deg'} as React.CSSProperties}>
    <div className="sky-view" aria-hidden="true">
      <div className="twilight" style={city?{backgroundPosition:(40+index*12)+'% center'}:undefined}/><div className="sky-moon"/><div className="sky-stars">{stars}</div>
      <div className="painted-island" key={index} style={index?illustration(index):undefined}/>
      <canvas ref={canvas}/>
      {index===4 && <div className="sky-fireworks"><i/><i/><i/></div>}
      <div className="sky-shade"/>
    </div>
    <div className="sky-scroll" inert={playing} tabIndex={0} ref={map} role="region" aria-label={city?l('Набережная. Стрелки меняют район. Enter для входа','Riverfront. Arrows to travel, Enter to visit'):l('Карта островов. Стрелки для полёта, Enter для входа','Island map. Arrows to fly, Enter to visit')}>
      {places.map(pl=><div aria-hidden="true" key={pl.id}/>)}
    </div>
    {city&&!playing&&ready&&<div className="river-shops">
      {stalls.flatMap((pair,area)=>pair.map((i,k)=>{
        const g=challenges[i];
        return <button key={g.id} hidden ref={el=>{walker.current.markers[area*2+k]=el;}} style={artwork(g.id)} onClick={()=>p.onGame(g.id)}>
          <i/>{g.title[lang]}<Play fill="currentColor"/>
        </button>;
      }))}
    </div>}
    <div className="sky-ui" inert={(!city&&inspect)||playing}>
      <header className="sky-top">
        <button className="home-mark" onClick={()=>fly(0)} aria-label={l('К храму','Go to temple')}><Mark/></button>
        <nav aria-label={l('Главное меню','Main menu')}>{nav.map(([Icon,label,handler],i)=>
          <button key={label} aria-current={i===0?'page':undefined} onClick={handler}><Icon/><span>{label}</span></button>)}</nav>
        <div className="sky-actions">
          <button className="sky-streak" title={l('Дней подряд','Day streak')} onClick={()=>setPanel('progress')}><Flame/>{p.daily.streak}</button>
          <button aria-label={l('Музыка','Music')} title={l('Музыка','Music')} aria-pressed={sound} onClick={()=>setSound(!sound)}><Music2/>{!sound&&<i/>}</button>
          <button aria-label={l('Настройки','Settings')} title={l('Настройки','Settings')} onClick={p.onSettings}><Settings/></button>
          <button className="sky-avatar" style={illustration(5)} title={p.login||l('Личный кабинет','Account')} aria-label={p.login||l('Личный кабинет','Account')} onClick={p.onAccount}/>
        </div>
      </header>
      {city && !walking && <div className="river-matches">
        {stalls[index].map(i=><button key={i} style={artwork(challenges[i].id)}
          onClick={()=>p.onGame(challenges[i].id)}><i/>{challenges[i].title[lang]}</button>)}
      </div>}
      <section key={index} className="sky-copy" aria-live="polite">
        <div className="sky-chapter"><i/>{city?l('Цзяннань','Jiangnan'):l('Остров','Island')} 0{index+1}<span>/</span>05<i/></div>
        <h1>{place.name[lang]}</h1>
        <button className="say-place" onClick={()=>p.speak(place.hanzi)} title={l('Послушать','Listen')}><span lang="zh-Hans">{place.hanzi}</span><i/>{place.pinyin}<Volume2/></button>
        {index===0 ? <div className="sky-goal">
          <div>{today}<span><b>{done}</b> / {goal}</span></div>
          <div role="progressbar" aria-label={today} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(done,goal)}>
            {Array.from({length:goal},(_,i)=><i key={i} data-learnt={i<done}/>)}
          </div>
          {!!p.due&&<small>{l('К повторению','Due for review')} · {p.due}</small>}
        </div> : <p>{place.text[lang]}</p>}
        <div className="sky-launch">
          <button className="sky-primary" onClick={()=>go(index)}><Play fill="currentColor"/>{index===0 && done>=goal && !p.due?l('Ещё слова','More words'):place.action[lang]}<ArrowRight/></button>
          {index===0 && <button className="sky-test" onClick={p.onQuickTest}><Zap/>{l('Быстрый тест','Quick quiz')}</button>}
          {index===4 && <button className="sky-test" onClick={()=>play(true)}><Zap/>{l('Полёт фонарей','Lantern Flight')}</button>}
        </div>
      </section>
      <button className="sky-level" onClick={()=>setPanel('levels')}><Layers/> HSK {levels.length===6?l('Все','All'):levels.join(' · ')||'—'} <ChevronDown/></button>
      <nav className="sky-route" aria-label={city?l('Районы','Districts'):l('Перелёты','Destinations')}>
        <button aria-label={l('Назад','Previous')} onClick={()=>fly(index?index-1:lastPlace)}><ChevronLeft/></button>
        {places.map((pl,i)=><button key={pl.id} title={pl.name[lang]} className="sky-stop" onClick={()=>fly(i)} aria-current={index===i?'step':undefined}>
          <span style={illustration(i)}/><strong>{pl.short[lang]}</strong>
        </button>)}
        <button aria-label={l('Дальше','Next')} onClick={()=>fly((index+1)%places.length)}><ChevronRight/></button>
      </nav>
    </div>
    {!playing&&!inspect&&<button className="switch-map" onClick={()=>{
      const url=new URL(location.href);
      if(city)url.searchParams.set('view','sky');else url.searchParams.delete('view');
      history.replaceState(null,'',url);setReady(false);setCity(!city);
    }}>{city?<Cloud/>:<Map/>}{city?l('Острова','Islands'):l('Город','Town')}</button>}
    {city&&ready&&!playing&&<div className="walk-mode">
      <button onClick={()=>{if(walking)fly(index,true);else inspectScene(true);}}>
        {walking?<Map/>:<Footprints/>}{walking?l('Карта','Map'):l('Гулять','Walk')}
      </button>
      {walking && word && <div className="walk-word">
        <button onClick={()=>p.speak(word.simplified)} title={l('Послушать','Listen')}>
          <strong lang="zh-Hans">{word.simplified}</strong>
          <span>{word.pinyin}<b>{meaning(word,p.settings.language)}</b></span><Volume2/>
        </button>
        <button aria-label={l('Следующее слово','Next word')} onClick={walker.current.onStep}><ChevronRight/></button>
      </div>}
      {walking&&<WalkPad state={walker.current} ru={!lang}/>}
    </div>}
    {!city&&<div className="sky-orbit">{ready&&<span><Rotate3D/>{l('Тяните для вращения','Drag to rotate')}</span>}
      <button onClick={()=>inspectScene(!inspect)} aria-label={l('Осмотреть остров','Inspect island')} title={l('Осмотреть остров','Inspect island')} aria-pressed={inspect}>{inspect?<Minimize/>:<Maximize/>}</button>
    </div>}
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
          <div className="sky-levels">{([1,2,3,4,5,6] as const).map(level=><button key={level} aria-pressed={levels.includes(level)} disabled={levels.length===1 && levels.includes(level)} onClick={()=>p.onLevel(level)}>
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

function WalkPad({state,ru}:{state:Walk;ru:boolean}){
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
    <div className="walk-pad" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);set(e);}}
      onPointerMove={set} onPointerCancel={reset} onPointerUp={reset} onLostPointerCapture={reset}>
      <i/>
    </div>
    <p>{ru?'Двигайте джойстик или коснитесь дороги':'Drag the joystick or tap the path'}</p>
  </>;
}
