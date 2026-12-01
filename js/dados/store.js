// TabReader · biblioteca, progresso e preferências (salvos neste navegador, em localStorage)
/* Modelo
   item (tab colada): {id, title, text, key:{pc,minor}, notes, phrases, createdAt, openedAt, practicedAt,
                       done:[índices de frases dominadas], best:BPM, target:BPM, speed:%, sec:{pa,pb}|null}
   ex[assinatura]:     {best, practicedAt}             (exercícios: assinatura = parâmetros)
   routine:            {date:'AAAA-MM-DD', id, done:[passos], streak, lastFull:'AAAA-MM-DD'}
   settings:           preferências do usuário (tema, timbre, som...) */
const KEY='tabreader.v1';
const DEFAULT_SETTINGS={theme:'auto',timbre:'sd1',sd1:'Drive-III',sound:true,metro:false,countIn:true,
  rest:1,spacing:'prop',range:'fit',ghost:true,loop:true};
let data=null,saveT=0;

function blank(){return {items:[],ex:{},routine:null,settings:{...DEFAULT_SETTINGS}};}
function read(){
  try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);return {...blank(),...d,settings:{...DEFAULT_SETTINGS,...(d.settings||{})}};}}catch(e){}
  return null;
}
export function load(){
  data=read()||blank();
  try{                                           // migração: "última tab" da versão antiga vira item da biblioteca
    const old=localStorage.getItem('lastTab');
    if(old&&!data.items.length){addItem({title:'Última tab (versão anterior)',text:old});}
    if(old)localStorage.removeItem('lastTab');
  }catch(e){}
  return data;
}
export function save(now){
  clearTimeout(saveT);
  const w=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}};
  if(now)w();else saveT=setTimeout(w,250);
}
export const settings=()=>data.settings;
export function setSetting(k,v){data.settings[k]=v;save();}

/* ---------- tabs ---------- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const items=()=>data.items;
export const getItem=id=>data.items.find(x=>x.id===id)||null;
export function addItem({title,text}){
  const now=Date.now();
  const it={id:uid(),title:title||'Tab sem nome',text,key:null,notes:0,phrases:0,createdAt:now,openedAt:now,
    practicedAt:0,done:[],best:0,target:90,speed:100,sec:null};
  data.items.unshift(it);save(true);return it;
}
export function updateItem(id,patch){const it=getItem(id);if(it){Object.assign(it,patch);save();}return it;}
export function removeItem(id){data.items=data.items.filter(x=>x.id!==id);save(true);}
export function statusOf(it){
  if(it.phrases&&it.done.length>=it.phrases)return 'dom';
  if(it.practicedAt||it.done.length)return 'and';
  return 'nov';
}
export const lastOpened=()=>data.items.slice().sort((a,b)=>b.openedAt-a.openedAt)[0]||null;

/* ---------- exercícios ---------- */
export const exSig=p=>[p.root,p.scale,p.pos,p.pattern,p.npb].join('-');
export const exProgress=sig=>data.ex[sig]||{best:0,practicedAt:0};
export function setExProgress(sig,patch){data.ex[sig]={...exProgress(sig),...patch};save();}

/* ---------- rotina de hoje ---------- */
export const today=()=>new Date().toISOString().slice(0,10);
export function routineState(id){
  const t=today();
  if(!data.routine||data.routine.date!==t||data.routine.id!==id){
    const prev=data.routine||{streak:0,lastFull:''};
    data.routine={date:t,id,done:[],streak:prev.streak||0,lastFull:prev.lastFull||''};
    save();
  }
  return data.routine;
}
export function routineMark(id,stepIdx,total){
  const r=routineState(id);
  if(!r.done.includes(stepIdx))r.done.push(stepIdx);
  if(r.done.length>=total&&r.lastFull!==r.date){   // rotina completa hoje: conta a sequência de dias
    const y=new Date(Date.now()-864e5).toISOString().slice(0,10);
    r.streak=r.lastFull===y?(r.streak||0)+1:1;r.lastFull=r.date;
  }
  save(true);return r;
}
