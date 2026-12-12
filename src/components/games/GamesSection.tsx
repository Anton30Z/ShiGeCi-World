import { Play, Trophy } from 'lucide-react';
import { useState } from 'react';
import type { LanguageCode } from '../../types/vocab';
import { challenges, artwork, type ActiveGameId } from './Arcade';

export type { ActiveGameId };

type GameCategory = 'all' | 'speed' | 'bricks' | 'audio';

interface GamesSectionProps {
  language: LanguageCode;
  onStartGame: (gameId: ActiveGameId) => void;
  onLanterns?:()=>void;
}

function readBest(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function GamesSection({language,onStartGame,onLanterns}:GamesSectionProps) {
  const [filter,setFilter]=useState<GameCategory>('all');
  const lang=language==='ru'?0:1;
  const tabs=[
    ['all','Все игры','All games'],
    ['speed','Скорость','Speed'],
    ['bricks','Память и письмо','Memory & writing'],
    ['audio','Слух и тоны','Listening']
  ] as const;
  return <section className="arcade-library">
    <div className="sky-chapter"><i/>夜市 · Yèshì<i/></div>
    <h2>{lang?'Night Market':'Ночной рынок'}</h2>
    {onLanterns&&<button className="lantern-link" onClick={onLanterns}>
      <span/>{lang?'Lantern Flight':'Полёт фонарей'}<b>3D</b><Play fill="currentColor"/>
    </button>}
    <div className="arcade-tabs">
      {tabs.map(([id,ru,en])=><button key={id} aria-pressed={id===filter} onClick={()=>setFilter(id)}>{lang?en:ru}</button>)}
    </div>
    <div className="arcade-list">
      {challenges.filter(g=>filter==='all'||g.category===filter).map(g=>{
        const best=readBest(g.record);
        return <button key={g.id} aria-label={g.title[lang]} title={g.intro[lang]} onClick={()=>onStartGame(g.id)} style={artwork(g.id)}>
          <div className="cover-paint"/>
          {best>0&&<span className="arcade-record"><Trophy/>{best}</span>}
          <div className="cover-title">{g.title[lang]}<Play fill="currentColor"/></div>
        </button>;
      })}
    </div>
  </section>;
}
