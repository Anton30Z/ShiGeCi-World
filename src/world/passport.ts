import {useState} from 'react';
import {getLocalDateString} from '../services/storage';
import type {Quality} from './city';

export interface Passport{
  coins:number;collected:Record<string,string>;outfit:number;unlocked:number[];plant:boolean;
  quality:Quality;introduced:boolean;target:number;
}
const empty:Passport={coins:0,collected:{},outfit:0,unlocked:[0],plant:false,quality:'auto',introduced:false,target:15};
export function earn(book:Passport,venue:number,day:string){
  const target=venue===18?15:venue+1;
  if(book.collected[venue]===day)return {...book,target};
  return {...book,collected:{...book.collected,[venue]:day},coins:book.coins+10,target,introduced:true};
}
export function purchase(book:Passport,id:number){
  if(id===3)return book.coins>=10&&!book.plant?{...book,plant:true,coins:book.coins-10}:book;
  if(book.unlocked.includes(id))return {...book,outfit:id};
  if(book.coins<10)return book;
  return {...book,coins:book.coins-10,outfit:id,unlocked:[...book.unlocked,id]};
}
export function usePassport(owner:string){
  const key='city_passport_1_'+owner;
  const [book,set]=useState<Passport>(()=>{try{return {...empty,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{return empty;}});
  const [failed,warn]=useState(false);
  function save(next:Passport){
    set(next);
    try{localStorage.setItem(key,JSON.stringify(next));warn(false);}catch{warn(true);}
  }
  return {book,failed,patch:(change:Partial<Passport>)=>save({...book,...change}),
    buy:(id:number)=>save(purchase(book,id)),
    win:(venue:number)=>{const next=earn(book,venue,getLocalDateString());save(next);return next.coins-book.coins;}};
}
