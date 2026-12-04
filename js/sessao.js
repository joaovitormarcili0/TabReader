// TabReader · sessão de prática: o que está aberto (tab ou exercício), tempo-alvo, velocidade e progresso
/* Compartilhada pela sala de prática e pelo Palco: trocar entre eles não reinicia a música.
   Rotas: #/tocar/<id>  ·  #/exercicio?r=9&s=pentmin&p=0&t=seq3&n=2&x=2[&rot=1][&prog=1]
          #/palco/tocar/<id>  ·  #/palco/exercicio?... */
import {parseFor,detectInstrument} from './core/parser.js';
import {makeExercise} from './core/gerador.js';
import {makeBassExercise} from './core/baixo.js';
import {makeDrumExercise} from './core/bateria.js';
import {detectKey} from './core/teoria.js';
import {detectTuning,standardOf,stringNames} from './core/afinacao.js';
import * as motor from './audio/motor.js';
import * as store from './dados/store.js';
import * as player from './player.js';
import {rotinaDoDia} from './dados/rotinas.js';

/* Dia de estudo: apertou Tocar e pelo menos 5 notas (ou batidas) passaram. */
let studyN=0;
player.on(type=>{
  if(type==='play')studyN=0;
  else if(type==='step'&&player.P.playing&&++studyN===5)store.markStudy();
});

export let cur=null;
const EX_TARGET=80;

/* Guitarra: r s p t n x · baixo: i=baixo r k n x · bateria: i=bateria k x */
export function exQuery(p,extra={}){
  const base=p.i==='baixo'?{i:'baixo',r:p.root,k:p.kind,n:p.npb||1,x:p.reps||2}
    :p.i==='bateria'?{i:'bateria',k:p.k,x:p.reps||2}
    :{r:p.root,s:p.scale,p:p.pos,t:p.pattern,n:p.npb,x:p.reps||2};
  return 'exercicio?'+new URLSearchParams({...base,...extra}).toString();
}
function parseExQuery(qs){
  const q=new URLSearchParams(qs),i=q.get('i')||'guitarra',reps=+(q.get('x')||2);
  const params=i==='baixo'?{i,root:+q.get('r'),kind:q.get('k'),npb:+(q.get('n')||1),reps}
    :i==='bateria'?{i,k:q.get('k'),reps}
    :{root:+q.get('r'),scale:q.get('s'),pos:q.get('p')==='all'?'all':+q.get('p'),pattern:q.get('t'),npb:+q.get('n'),reps};
  return {params,inst:i,rot:q.has('rot')?+q.get('rot'):null,prog:q.get('prog')==='1'};
}

/* sub: 'tocar/<id>' ou 'exercicio?...' */
export function open(sub){
  if(cur&&cur.sub===sub)return cur;
  let ctx;
  if(sub.startsWith('tocar/')){
    const it=store.getItem(decodeURIComponent(sub.slice(6)));
    if(!it)return null;
    const inst=it.inst||detectInstrument(it.text).inst,drum=inst==='bateria';
    let tuning=it.tuning||null,capo=it.capo||0,fresh=false;
    if(!drum&&!tuning){                           // tab antiga: descobre a afinação uma vez
      const p0=parseFor(it.text,inst),d=detectTuning(it.text,inst,p0.strings,p0.labels);
      tuning=d.tuning;capo=d.capo;fresh=true;
    }
    const parsed=parseFor(it.text,inst,{tuning,capo});
    if(!parsed.steps.length)return null;
    const phrases=parsed.phrases;
    const k=drum?null:(!fresh&&it.key||detectKey(parsed.steps));
    store.updateItem(it.id,{openedAt:Date.now(),notes:parsed.steps.reduce((s,x)=>s+x.notes.length,0),phrases:phrases.length,key:k,inst,
      ...(inst==='baixo'?{strings:parsed.strings}:{}),...(drum?{}:{tuning:parsed.tuning,capo})});
    ctx={sub,kind:'tab',inst,item:it,title:it.title,text:it.text,parsed,phrases,key:k?k.pc:0,minor:k?k.minor:null,scale:null,
      target:Math.min(BPM_MAX,it.target||90),speed:it.speed||100,label:'fret',back:'#/tabs',backLabel:'Minhas tabs'};
  }else if(sub.startsWith('exercicio')){
    const {params,inst,rot,prog}=parseExQuery(sub.split('?')[1]||'');
    let ex;
    try{ex=inst==='baixo'?makeBassExercise(params):inst==='bateria'?makeDrumExercise(params):makeExercise(params);}catch(e){return null;}
    const parsed=parseFor(ex.text,inst);
    const phrases=parsed.phrases;
    const rotina=rot!=null?rotinaDoDia(inst):null;
    const step=rotina?rotina.steps[rot]:null;
    const parts=ex.title.split(' · ');            // "Lá pentatônica menor · posição 1 · sequência de 3 · colcheias"
    const cut=inst==='bateria'?1:2;
    ctx={sub,kind:'ex',inst,ex,params,sig:store.exSig(params),title:parts.slice(0,cut).join(' · '),subtitle:parts.slice(cut).join(' · '),
      fullTitle:ex.title,text:ex.text,parsed,phrases,key:params.root||0,scale:inst==='guitarra'?params.scale:null,minor:null,
      target:step?step.target:EX_TARGET,speed:prog?60:100,prog,label:'degree',
      rotina,rot,back:'#/exercicios',backLabel:'Exercícios'};
  }else return null;
  cur=ctx;
  tuneCtx(ctx);
  player.load({steps:ctx.parsed.steps,bars:ctx.parsed.bars,phrases:ctx.phrases,exact:ctx.inst==='bateria',len:ctx.parsed.len||0,
    inst:ctx.inst,tuning:ctx.sounding},
    {bpm:Math.round(ctx.target*ctx.speed/100),cpb:ctx.kind==='ex'?ctx.ex.cpb:4});
  if(ctx.kind==='tab'&&ctx.item.sec&&ctx.phrases[ctx.item.sec.pb]){   // volta no trecho em que parou
    const s=ctx.item.sec;player.setSection({a:ctx.phrases[s.pa].a,b:ctx.phrases[s.pb].b,pa:s.pa,pb:s.pb});
  }
  return ctx;
}
export function close(){if(cur){player.stopAll();cur=null;}}

/* ---------- afinação e capotraste ---------- */
function tuneCtx(ctx){
  ctx.capo=ctx.parsed.capo||0;ctx.tuning=ctx.parsed.tuning;
  if(ctx.inst==='bateria'){ctx.snames=null;ctx.changed=null;ctx.sounding=null;return;}
  const std=standardOf(ctx.inst,ctx.tuning.length);
  ctx.snames=stringNames(ctx.inst,ctx.tuning);
  ctx.changed=ctx.tuning.map((v,i)=>v!==std[i]);
  ctx.sounding=ctx.tuning.map(v=>v+ctx.capo);     // o que o motor toca (com o capotraste)
}
/* Troca a afinação da tab aberta: notas, tom, som e o item salvo. */
export function setTuning(tuning,capo){
  if(!cur||cur.kind!=='tab'||cur.inst==='bateria')return;
  cur.parsed.tuning=tuning.slice();cur.parsed.capo=capo;
  cur.parsed.steps.forEach(st=>st.notes.forEach(n=>{n.midi=tuning[n.string]+capo+n.fret;}));
  tuneCtx(cur);
  const k=detectKey(cur.parsed.steps);cur.key=k.pc;cur.minor=k.minor;
  motor.stopAll();motor.setInstrument(cur.inst,cur.sounding);
  store.updateItem(cur.item.id,{tuning:cur.tuning,capo,key:k});
}

/* ---------- velocidade ---------- */
/* 100% = tempo-alvo; dá para subir até BPM_MAX (200), seja qual for o tempo-alvo. */
export const BPM_MAX=200;
export const maxSpeed=()=>Math.max(100,Math.floor(BPM_MAX*100/cur.target));
export const bpm=()=>Math.min(BPM_MAX,Math.round(cur.target*cur.speed/100));
export function setSpeed(pct){
  cur.speed=Math.max(40,Math.min(maxSpeed(),Math.round(pct)));player.setBpm(bpm());
  if(cur.kind==='tab')store.updateItem(cur.item.id,{speed:cur.speed});
}
export function setTarget(b){
  cur.target=Math.max(30,Math.min(BPM_MAX,Math.round(b)));cur.speed=Math.min(cur.speed,maxSpeed());player.setBpm(bpm());
  if(cur.kind==='tab')store.updateItem(cur.item.id,{target:cur.target,speed:cur.speed});
}

/* ---------- trecho e progresso ---------- */
export function selectPhrases(pa,pb){
  if(pa==null){player.setSection(null);if(cur.kind==='tab')store.updateItem(cur.item.id,{sec:null});return;}
  const lo=Math.min(pa,pb),hi=Math.max(pa,pb);
  player.setSection({a:cur.phrases[lo].a,b:cur.phrases[hi].b,pa:lo,pb:hi});
  if(cur.kind==='tab')store.updateItem(cur.item.id,{sec:{pa:lo,pb:hi}});
}
export const doneSet=()=>new Set(cur&&cur.kind==='tab'?cur.item.done:[]);
export function toggleDone(){                    // marca/desmarca as frases do trecho como dominadas
  if(!cur||cur.kind!=='tab')return false;
  const sec=player.P.sec,done=doneSet();
  const idxs=sec?Array.from({length:sec.pb-sec.pa+1},(_,i)=>sec.pa+i):cur.phrases.map((_,i)=>i);
  const all=idxs.every(i=>done.has(i));
  idxs.forEach(i=>all?done.delete(i):done.add(i));
  store.updateItem(cur.item.id,{done:[...done].sort((a,b)=>a-b)});
  return !all;
}
/* Cada volta completa conta como prática: melhor tempo e treino progressivo (+5% até 100%). */
export function onLoopDone(){
  if(!cur)return;
  const b=player.P.bpm,now=Date.now();
  if(cur.kind==='tab'){const it=cur.item;store.updateItem(it.id,{practicedAt:now,best:Math.max(it.best||0,b)});}
  else{const p=store.exProgress(cur.sig);store.setExProgress(cur.sig,{practicedAt:now,best:Math.max(p.best||0,b)});}
  if(cur.prog&&cur.speed<100)setSpeed(Math.min(100,cur.speed+5));
}
export function bestBpm(){return cur.kind==='tab'?(cur.item.best||0):(store.exProgress(cur.sig).best||0);}
