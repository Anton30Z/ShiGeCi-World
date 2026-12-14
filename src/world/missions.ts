import type {VocabWord} from '../types/vocab';
export type Line=[string,string,string,string];
export interface Beat{
  task:[string,string];question:Line;answers:Line[];correct:number;counts:number[];
}
const ask=(task:[string,string],question:Line,answers:Line[],correct:number,counts:number[]):Beat=>({task,question,answers,correct,counts});
const one:Line=['一杯茶','yì bēi chá','Одна чашка чая','One cup of tea'];
const two:Line=['两杯茶','liǎng bēi chá','Две чашки чая','Two cups of tea'];
const three:Line=['三杯茶','sān bēi chá','Три чашки чая','Three cups of tea'];
const thanks:Line=['谢谢','xièxie','Спасибо','Thank you'];
export const another:Line=['再来一杯，谢谢','zài lái yì bēi, xièxie','Ещё одну чашку, спасибо','One more cup, please'];
export const missions:Record<number,Beat[]>={
  15:[
    ask(['Вы с подругой в чайной. Закажите чай на двоих.','Order tea for yourself and your friend.'],['您要几杯茶？','nín yào jǐ bēi chá','Сколько чашек чая вам нужно?','How many cups of tea?'],[one,two,three],1,[1,2,3]),
    ask(['К вам присоединился друг. Попросите ещё одну чашку.','A friend joins you. Ask for one more cup.'],['还要茶吗？','hái yào chá ma','Хотите ещё чая?','More tea?'],[another,['不要了','bú yào le','Больше не надо','No more'],['我要水','wǒ yào shuǐ','Я хочу воды','I want water']],0,[3,2,2]),
    ask(['Поблагодарите хозяйку.','Thank the host.'],['请喝茶。','qǐng hē chá','Угощайтесь чаем.','Enjoy your tea.'],[two,['多少钱？','duōshao qián','Сколько стоит?','How much?'],thanks],2,[3,3,3])
  ],
  16:[
    ask(['Купите два яблока.','Buy two apples.'],['您要几个苹果？','nín yào jǐ ge píngguǒ','Сколько яблок вам нужно?','How many apples?'],[['三个','sān ge','Три','Three'],['一个','yí ge','Одно','One'],['两个','liǎng ge','Два','Two']],2,[3,1,2]),
    ask(['Узнайте стоимость покупки.','Ask the price.'],['还要吗？','hái yào ma','Хотите ещё?','Anything else?'],[thanks,['多少钱？','duōshao qián','Сколько стоит?','How much?'],one],1,[2,2,2]),
    ask(['У вас только три юаня. Попросите скидку.','You have three yuan. Ask for a discount.'],['五块钱。','wǔ kuài qián','Пять юаней.','Five yuan.'],[['便宜一点吧','piányi yìdiǎn ba','Немного дешевле, пожалуйста','A little cheaper, please'],thanks,['我要三个','wǒ yào sān ge','Хочу три','I want three']],0,[2,2,3])
  ],
  17:[
    ask(['Вам нужно в Пекин. Назовите пункт назначения.','Tell the clerk you are going to Beijing.'],['您去哪里？','nín qù nǎlǐ','Куда вы едете?','Where are you going?'],[['我回家','wǒ huí jiā','Я возвращаюсь домой','I am going home'],['我去北京','wǒ qù Běijīng','Я еду в Пекин','I am going to Beijing'],thanks],1,[0,0,0]),
    ask(['Попросите один билет.','Ask for one ticket.'],['您买几张票？','nín mǎi jǐ zhāng piào','Сколько билетов берёте?','How many tickets?'],[['两张票','liǎng zhāng piào','Два билета','Two tickets'],one,['一张票','yì zhāng piào','Один билет','One ticket']],2,[2,0,1]),
    ask(['Повторите, куда идти к поезду.','Repeat the direction to the train.'],['往左走。','wǎng zuǒ zǒu','Идите налево.','Go left.'],[['往右走','wǎng yòu zǒu','Направо','Go right'],['往左走','wǎng zuǒ zǒu','Налево','Go left'],['往前走','wǎng qián zǒu','Вперёд','Go straight']],1,[1,1,1])
  ],
  18:[
    ask(['Попросите книгу для чтения.','Ask for a book to read.'],['你要什么？','nǐ yào shénme','Чего ты хочешь?','What do you want?'],[['我要书','wǒ yào shū','Хочу книгу','I want a book'],one,['我要苹果','wǒ yào píngguǒ','Хочу яблоки','I want apples']],0,[1,0,0]),
    ask(['Ответьте, где лежит книга.','Say where the book is.'],['书在哪里？','shū zài nǎlǐ','Где книга?','Where is the book?'],[['在车站','zài chēzhàn','На вокзале','At the station'],['在桌子上','zài zhuōzi shang','На столе','On the table'],['在学校','zài xuéxiào','В школе','At school']],1,[1,1,1]),
    ask(['Спросите, чья это книга.','Ask whose book it is.'],['请看。','qǐng kàn','Посмотри, пожалуйста.','Take a look.'],[thanks,another,['这是谁的书？','zhè shì shéi de shū','Чья это книга?','Whose book is this?']],2,[1,1,1])
  ]
};
export const phraseId=(venue:number,index:number)=>'scene-'+venue+'-'+index;
export const phrases:VocabWord[]=Object.entries(missions).flatMap(([id,beats])=>beats.map((b,i)=>{
  const [simplified,pinyin,ru,en]=b.answers[b.correct];
  return {id:phraseId(Number(id),i),simplified,pinyin,plainPinyin:pinyin,numericPinyin:'',radical:'',meaningsRu:[ru],meanings:[en],level:0 as const,topic:'communication' as const};
}));
export const isPhrase=(id:string)=>phrases.some(p=>p.id===id);
