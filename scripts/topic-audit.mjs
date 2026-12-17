import { readFileSync, writeFileSync } from 'node:fs';
import topics from '../src/data/curriculum.json' with { type: 'json' };

const words = new Map();
for (let level = 1; level <= 6; level++) {
  for (const w of JSON.parse(readFileSync('public/data/hsk-' + level + '.json', 'utf8'))) {
    words.set(w.s, { level, ...w, links: [] });
  }
}
const rows = [];
const summary = [];
for (const [i, topic] of topics.entries()) {
  const start = rows.length;
  for (const group of topic.sections) {
    const cards = group.words.split(' ').map(name => words.get(name));
    for (const w of cards.sort((a,b) => a.level - b.level)) {
      rows.push([w.s, w.p, w.ru.join(', '), w.m.join(', '), w.level, topic.ru, group.ru, w.links, w.t]);
    }
  }
  const links = topic.related.split(' ');
  for (const name of links) words.get(name).links.push(topic.ru);
  summary.push([i+1, topic.ru, rows.length-start, links.length, topic.sections.map(g=>g.ru).join(' · ')].join(' | '));
}
const counts = [rows.length+' слова', topics.length+' темы', topics.flatMap(t=>t.sections).length+' подтем',
  rows.filter(r=>r[7].length).length+' слова с дополнительными темами', rows.reduce((n,r)=>n+r[7].length,0)+' дополнительных связей'].join(' · ');
console.log(counts);
writeFileSync('docs/curriculum.md', `# Учебный словарь ShiGeCi World

${counts}

В Доме свитков открой «Темы», выбери тему, затем подтему или «Связанные слова». Фильтры HSK и доступа сохраняются. Номер темы задаёт рекомендуемый порядок. Это методическая оценка полезности для новичка, корпусную частотность не измеряли.

- **1–6. Первая реплика.** Возьми несколько местоимений, глаголов и чисел. Попробуй 我是学生 («Я студент») и 我要一杯茶 («Я хочу чашку чая»). Не нужно проходить всю грамматику до первого разговора.
- **7–13. Выйти в город.** Заказать напиток, узнать цену, найти остановку.
- **14–22. Рассказать о себе.** Семья, дом, состояние, поездки.
- **23–29. Разговор на знакомую тему.** Учёба, работа, увлечения и окружающий мир.
- **30–32. Обсуждать идеи.** Культура, общество и абстрактные понятия.

Внутри темы сначала идут младшие уровни HSK, затем учитывается порядок подтем и слов. В основной зачёт каждая запись входит один раз. Например, 苹果 относится к еде и доступно при изучении покупок. При повторении используется та же карточка.

№ | Тема | Основные | Связанные | Подтемы
---|---|---:|---:|---
${summary.join('\n')}

## Границы проверки

Проверены состав и тематические связи шести файлов HSK. Ключ разметки — упрощённое написание. Старая метка t сохранена для механик города. Подтемы и связи задаются в [curriculum.json](../src/data/curriculum.json). Личный словарь показывается отдельно. Сочетания вроде 你好 и 多少钱 можно собирать в диалогах из отдельных слов.

Переводы, пиньинь и озвучка требуют отдельной редакторской проверки. В частности, для указанных значений стоит сверить 要 «хотеть» yào, 吗 как вопросительную частицу ma, 看 «смотреть» kàn, 号 в дате hào, 行 «идти» xíng, 着 как частицу zhe, 重 «тяжёлый» zhòng, 胖 «толстый» pàng, 假 «ложный» jiǎ и 打 «бить» dǎ. У многозначных слов чтение зависит от смысла.

Команда \`node scripts/topic-audit.mjs topics.html\` обновляет этот файл и создаёт автономную таблицу со всеми словами.
`);

if (process.argv[2]) writeFileSync(process.argv[2], `<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>ShiGeCi · Темы</title>
<style>body{margin:4%;background:#f7f5ed;color:#163938;font:16px system-ui}h1{letter-spacing:-1px}
select,input,button{padding:11px;background:white;border:1px solid #bacac1;border-radius:10px;margin:4px 0;font:inherit;max-width:100%}
table{border-collapse:collapse;width:100%;background:white;font-size:14px}td,th{padding:12px;text-align:left;border-bottom:1px solid #dce6e0;min-width:70px}th,button{background:#155959;color:white}td:first-child{font-size:23px}td:nth-child(3),td:nth-child(4){min-width:175px}tr:hover{background:#fff4cf}div{overflow:auto}button{cursor:pointer}</style>
<h1>ShiGeCi / Учебный словарь</h1><p>${counts}</p>
<input id="query" placeholder="Слово, перевод, пиньинь">
<select id="theme"><option value="">Все темы</option></select>
<select id="section"><option value="">Все подтемы</option></select>
<select id="level"><option value="">Все уровни</option></select>
<label><input type="checkbox" id="linked"> Включить связанные слова</label>
<p id="total"></p><div><table><thead><tr><th>Слово<th>Пиньинь<th>Перевод<th>English<th>HSK<th>Основная тема<th>Подтема<th>Другие темы<th>Старая метка</thead><tbody></tbody></table></div>
<button>Показать ещё</button>
<script>
const rows=${JSON.stringify(rows).replaceAll('<','\\u003c')};
const [theme,section,level]=document.querySelectorAll('select');
const [query,linked]=document.querySelectorAll('input');
const button=document.querySelector('button');
const fill=(el,values)=>{el.length=1;for(const v of new Set(values))el.add(new Option(v,v))};
fill(theme,rows.map(r=>r[5]));
fill(level,[1,2,3,4,5,6]);
function groups(){fill(section,rows.filter(r=>!theme.value||r[5]===theme.value).map(r=>r[6]))}
groups();
let limit=100;
function render(){
 const q=query.value.trim().toLowerCase();
 const found=rows.filter(r=>(!theme.value||theme.value===r[5]||(linked.checked&&r[7].includes(theme.value)))&&
 (!section.value||r[6]===section.value)&&(!level.value||r[4]==level.value)&&r.slice(0,4).join(' ').toLowerCase().includes(q));
 document.querySelector('#total').textContent='Найдено '+found.length+' · показано '+Math.min(limit,found.length);
 const body=document.querySelector('tbody');body.replaceChildren();
 for(const r of found.slice(0,limit)){
   const tr=body.insertRow();
   for(const v of r)tr.insertCell().textContent=Array.isArray(v)?v.join(', '):v;
 }
 button.hidden=found.length<=limit;
}
document.oninput=e=>{if(e.target===theme)groups();limit=100;render()};
button.onclick=()=>{limit+=100;render()};
render();
</script></html>`);
