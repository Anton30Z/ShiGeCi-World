import React, { memo } from 'react';

export const challenges = [
  {id:'tetris', category:'speed', record:'shigeci_tetris_best_v1', color:'#67ffdb',
    title:['Нефритовые блоки','Jade Blocks'],
    intro:['Успейте перевести падающий иероглиф. Пять верных ответов подряд убирают нижний ряд.',
      'Translate a falling character. Five right answers in a row clear the bottom row.']},
  {id:'rain-drop', category:'speed', record:'shigeci_raindrop_best_v1', color:'#7cdcff',
    title:['Дождь слов','Word Rain'],
    intro:['Поймайте одну из трёх капель, выбрав перевод иероглифа до её падения в воду.',
      'Catch one of three characters by choosing its meaning before it reaches the water.']},
  {id:'builder', category:'bricks', record:'shigeci_builder_best_v1', color:'#ffce82',
    title:['Мастер знаков','Character Forge'],
    intro:['Ловите нужные части в правильном порядке. Начните с иероглифов и дойдите до целых предложений.',
      'Catch pieces in order to build characters, words and whole sentences.']},
  {id:'audio-shooter', category:'audio', record:'shigeci_audio_best_v1', color:'#83f1ff',
    title:['Эхо флейты','Flute Echo'],
    intro:['Послушайте слово и коснитесь одной из четырёх движущихся табличек с верным написанием.',
      'Listen to a word and tap the matching moving tile.']},
  {id:'stroke-blitz', category:'bricks', record:'shigeci_stroke_best_v1', color:'#ecc0ff',
    title:['Тушь и время','Ink Rush'],
    intro:['Вспомните иероглиф по переводу. Напишите его за 20 секунд, соблюдая порядок черт.',
      'Recall a character from its meaning and write it in stroke order in 20 seconds.']},
  {id:'memory-pairs', category:'bricks', record:'shigeci_memory_best_v1', color:'#ff9a96',
    title:['Китайские пары','Memory Pairs'],
    intro:['Найдите восемь пар за минимум ходов. Соединяйте иероглиф и перевод, ключ и слово или звук и знак.',
      'Match eight pairs in as few moves as possible. Link symbols and meanings, radicals and words, or audio and characters.']},
  {id:'odd-radical', category:'bricks', record:'shigeci_odd_best_v1', color:'#b4ed87',
    title:['Лишний ключ','Hidden Radical'],
    intro:['Три иероглифа из четырёх содержат общий ключ. Найдите лишний за 10 секунд.',
      'Three characters share a radical. Find the odd one in ten seconds.']},
  {id:'word-chain', category:'speed', record:'shigeci_chain_best_v1', color:'#ffbd67',
    title:['Цепь дракона','Dragon Chain'],
    intro:['Выберите слово, которое начинается с последнего знака предыдущего. Например, 今天 → 天气.',
      'Choose a word starting with the last character of the previous word, as in 今天 → 天气.']},
  {id:'quick-dialogue', category:'speed', record:'shigeci_dialogue_best_v1', color:'#ffb384',
    title:['Чайная панды','Panda Tea House'],
    intro:['Слушайте реплику на китайском. Выберите подходящий ответ, пока не закончилось время.',
      'Listen to Mandarin and choose a natural response before time runs out.']},
  {id:'tone-coaster', category:'audio', record:'shigeci_tonecoaster_best_v1', color:'#cfacff',
    title:['Волна тонов','Tone Waves'],
    intro:['Проведите пальцем по карточке, повторяя мелодию тона, или выберите подходящую кривую.',
      'Trace the tone with your finger or select its contour below.']}
] as const;
export type ActiveGameId = typeof challenges[number]['id'];

export function artwork(game:ActiveGameId) {
  const i=challenges.findIndex(c=>c.id===game);
  return {'--accent':challenges[i].color, '--cover':(i%5)*25+'% '+Math.floor(i/5)*100+'%'} as React.CSSProperties;
}
export function Introduction({game,ru}:{game:ActiveGameId;ru:boolean}){
  const data=challenges.find(c=>c.id===game)!;
  return <div className="arcade-intro">
    <div className="arcade-painting" aria-hidden="true"><div/></div>
    <div className="sky-chapter"><i/>{ru?'Ночной рынок':'Night Market'}</div>
    <h1>{data.title[ru?0:1]}</h1>
    <p>{data.intro[ru?0:1]}</p>
  </div>;
}

const sparks=Array.from({length:24},(_,i)=><i key={i} style={{
  '--spin':(i*15)+'deg','--length':(76+i%5*32)+'px'
} as React.CSSProperties}/>);
const fireflies=Array.from({length:22},(_,i)=><i key={i} style={{
  left:(i*47%101)+'%',top:(i*29%102)+'%',animationDelay:-i*.63+'s'
}}/>);

export const ArcadeEffects=memo(function ArcadeEffects({score,finished}:{score:number;finished:boolean}){
  return <>
    <div className="arcade-air" aria-hidden="true">{fireflies}</div>
    {(score>0 || finished) && <div className={'arcade-hit'+(finished?' finale':'')} key={score+'-'+finished} aria-hidden="true">{sparks}</div>}
  </>;
});
