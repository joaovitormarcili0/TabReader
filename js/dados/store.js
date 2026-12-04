// TabReader · biblioteca, progresso e preferências
/* Onde fica: na CONTA do usuário (Firestore, via attachCloud) depois do login;
   antes do login, ou no "modo local de desenvolvimento", no localStorage deste navegador.
   Modelo
   item (tab):  {id, title, text, inst:'guitarra'|'baixo'|'bateria', strings (baixo: 4|5),
                 tuning:[MIDI por corda, de cima para baixo], capo, key:{pc,minor}, notes, phrases, createdAt, openedAt, practicedAt,
                 done:[frases dominadas], best:BPM, target:BPM, speed:%, sec:{pa,pb}|null}
   ex[assinatura]: {best, practicedAt}            (exercícios: assinatura = parâmetros)
   routine:        {date:'AAAA-MM-DD', id, done:[passos], streak, lastFull}
   settings:       preferências (tema, timbre, som...)
   study:          ['AAAA-MM-DD', ...] dias (no fuso local) em que tocou ≥ 5 notas após apertar Tocar; guarda os últimos 120 */
const KEY='tabreader.v1';
const DEFAULT_SETTINGS={theme:'auto',timbre:'sd1',sd1:'Drive-III',baixo:'limpo',sound:true,metro:false,countIn:true,
  rest:1,spacing:'prop',range:'fit',ghost:true,loop:true,vol:{count:70,metro:70,som:70}};
let data=blank(),saveT=0;
let remote=null,uid=null;                         // nuvem: adaptador (js/nuvem.js) e usuário
const dirty={items:new Set(),removed:new Set(),meta:false};

function blank(){return {items:[],ex:{},routine:null,study:[],settings:{...DEFAULT_SETTINGS}};}
function readLocal(){
  try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);return {...blank(),...d,settings:{...DEFAULT_SETTINGS,...(d.settings||{})}};}}catch(e){}
  return null;
}
function writeLocal(d){try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}}

/* Modo local (antes do login e no modo de desenvolvimento). */
export function load(){
  remote=null;uid=null;data=readLocal()||blank();
  try{                                           // "última tab" da versão 1 vira item
    const old=localStorage.getItem('lastTab');
    if(old&&!data.items.length)addItem({title:'Última tab (versão anterior)',text:old});
    if(old)localStorage.removeItem('lastTab');
  }catch(e){}
  return data;
}

/* Conta: carrega tabs e preferências do Firestore. As preferências locais (tema etc.)
   valem até a conta ter as suas. */
export async function attachCloud(userId,adapter){
  const local=readLocal();
  const {meta,items}=await adapter.load(userId);
  remote=adapter;uid=userId;
  dirty.items.clear();dirty.removed.clear();dirty.meta=false;
  data={...blank(),ex:(meta&&meta.ex)||{},routine:(meta&&meta.routine)||null,study:(meta&&meta.study)||[],
    settings:{...DEFAULT_SETTINGS,...(local&&local.settings||{}),...(meta&&meta.settings||{})},
    items:items.map(normItem).sort((a,b)=>b.openedAt-a.openedAt)};
  return data;
}
export function detachCloud(){flushNow();load();}
export const isCloud=()=>!!remote;

function normItem(it){return {key:null,notes:0,phrases:0,practicedAt:0,done:[],best:0,target:90,speed:100,sec:null,...it};}
const touchItem=id=>{dirty.items.add(id);dirty.removed.delete(id);};
const touchMeta=()=>{dirty.meta=true;};

export function save(now){
  clearTimeout(saveT);
  if(now)flushNow();else saveT=setTimeout(flushNow,remote?800:250);   // nuvem: agrupa as gravações
}
let flushing=Promise.resolve();
function flushNow(){
  clearTimeout(saveT);
  if(!remote){writeLocal(data);return flushing;}
  const ids=[...dirty.items],rm=[...dirty.removed],meta=dirty.meta;
  dirty.items.clear();dirty.removed.clear();dirty.meta=false;
  const r=remote,u=uid,ops=[];
  ids.forEach(id=>{const it=getItem(id);if(it)ops.push(r.saveItem(u,it));});
  rm.forEach(id=>ops.push(r.deleteItem(u,id)));
  if(meta)ops.push(r.saveMeta(u,{settings:data.settings,ex:data.ex,routine:data.routine,study:data.study||[]}));
  flushing=Promise.all(ops).catch(e=>{                // falhou: marca de novo para a próxima vez
    ids.forEach(id=>dirty.items.add(id));rm.forEach(id=>dirty.removed.add(id));if(meta)dirty.meta=true;
    if(typeof console!=='undefined')console.warn('TabReader: não salvou na conta',e);
  });
  return flushing;
}
export const flush=()=>flushNow();
if(typeof window!=='undefined')window.addEventListener('pagehide',()=>flushNow());

export const settings=()=>data.settings;
export function setSetting(k,v){data.settings[k]=v;touchMeta();save();if(remote)writeLocal({...(readLocal()||blank()),settings:data.settings});}

/* ---------- tabs ---------- */
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
export const items=()=>data.items;
export const getItem=id=>data.items.find(x=>x.id===id)||null;
export function addItem({title,text,id,inst,tuning,capo}){
  const now=Date.now();
  const it=normItem({id:id||newId(),title:title||'Tab sem nome',text,createdAt:now,openedAt:now,...(inst?{inst}:{}),...(tuning?{tuning,capo:capo||0}:{})});
  data.items.unshift(it);touchItem(it.id);save(true);return it;
}
export function updateItem(id,patch){const it=getItem(id);if(it){Object.assign(it,patch);touchItem(id);save();}return it;}
export function removeItem(id){data.items=data.items.filter(x=>x.id!==id);dirty.items.delete(id);dirty.removed.add(id);save(true);}
export function statusOf(it){
  if(it.phrases&&it.done.length>=it.phrases)return 'dom';
  if(it.practicedAt||it.done.length)return 'and';
  return 'nov';
}
export const lastOpened=()=>data.items.slice().sort((a,b)=>b.openedAt-a.openedAt)[0]||null;

/* ---------- tabs que estavam só neste navegador → conta ---------- */
export function localOnly(){
  if(!remote)return [];
  const l=readLocal();if(!l||!l.items.length)return [];
  const done=new Set(l.migratedTo||[]);if(done.has(uid))return [];
  const have=new Set(data.items.map(x=>x.id));
  return l.items.filter(x=>!have.has(x.id));
}
export function migrateLocal(){
  const list=localOnly();
  list.forEach(it=>{data.items.push(normItem(it));touchItem(it.id);});
  data.items.sort((a,b)=>b.openedAt-a.openedAt);
  const l=readLocal();if(l){l.migratedTo=[...new Set([...(l.migratedTo||[]),uid])];writeLocal(l);}
  save(true);return list.length;
}
export function dismissLocal(){const l=readLocal();if(l){l.migratedTo=[...new Set([...(l.migratedTo||[]),uid])];writeLocal(l);}}

/* ---------- exercícios ---------- */
export const exSig=p=>p.i==='baixo'?['baixo',p.root,p.kind,p.npb].join('-'):p.i==='bateria'?'bateria-'+p.k:[p.root,p.scale,p.pos,p.pattern,p.npb].join('-');
export const exProgress=sig=>data.ex[sig]||{best:0,practicedAt:0};
export function setExProgress(sig,patch){data.ex[sig]={...exProgress(sig),...patch};touchMeta();save();}

/* ---------- dias de estudo (semana no menu da conta) ---------- */
const pad=n=>String(n).padStart(2,'0');
export const localDay=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const studyDays=()=>data.study||[];
/* Marca hoje como dia de estudo (uma vez por dia). Devolve true se marcou agora. */
export function markStudy(now=new Date()){
  const t=localDay(now),s=data.study||[];if(s.includes(t))return false;
  data.study=[...s,t].sort().slice(-120);touchMeta();save(true);return true;
}
/* Semana de domingo a sábado em volta de `now`: {days:[{date,on,today,future}], count, streak}.
   streak: dias seguidos até hoje (ou até ontem, se hoje ainda não conta). */
export function weekOf(days,now=new Date()){
  const set=new Set(days),t=localDay(now),d0=new Date(now.getFullYear(),now.getMonth(),now.getDate()-now.getDay());
  const week=[...Array(7).keys()].map(i=>{const d=localDay(new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i));
    return {date:d,on:set.has(d),today:d===t,future:d>t};});
  let streak=0,c=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(!set.has(t))c.setDate(c.getDate()-1);
  while(set.has(localDay(c))){streak++;c.setDate(c.getDate()-1);}
  return {days:week,count:week.filter(x=>x.on).length,streak};
}

/* ---------- rotina de hoje ---------- */
export const today=()=>new Date().toISOString().slice(0,10);
/* Uma rotina por instrumento no mesmo dia: data.routine = {date, ids:{[id]:[passos]}, streak, lastFull}
   (o formato antigo {date,id,done} é convertido). Devolve {date,id,done,streak,lastFull}. */
export function routineState(id){
  const t=today();let r=data.routine;
  if(r&&r.id&&!r.ids)r={date:r.date,ids:{[r.id]:r.done||[]},streak:r.streak||0,lastFull:r.lastFull||''};
  if(!r||r.date!==t)r={date:t,ids:{},streak:r?r.streak||0:0,lastFull:r?r.lastFull||'':''};
  data.routine=r;
  if(!r.ids[id]){r.ids[id]=[];touchMeta();save();}
  return {date:r.date,id,done:r.ids[id],streak:r.streak,lastFull:r.lastFull};
}
export function routineMark(id,stepIdx,total){
  const r=routineState(id),R=data.routine;
  if(!r.done.includes(stepIdx))r.done.push(stepIdx);
  if(r.done.length>=total&&R.lastFull!==R.date){   // rotina completa hoje: conta a sequência de dias
    const y=new Date(Date.now()-864e5).toISOString().slice(0,10);
    R.streak=R.lastFull===y?(R.streak||0)+1:1;R.lastFull=R.date;
  }
  touchMeta();save(true);return routineState(id);
}
