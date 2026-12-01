// TabReader · sessão de prática: o que está aberto (tab ou exercício), tempo-alvo, velocidade e progresso
/* Compartilhada pela sala de prática e pelo Palco: trocar entre eles não reinicia a música.
   Rotas: #/tocar/<id>  ·  #/exercicio?r=9&s=pentmin&p=0&t=seq3&n=2&x=2[&rot=1][&prog=1]
          #/palco/tocar/<id>  ·  #/palco/exercicio?... */
import {parseTab,findPhrases} from './core/parser.js';
import {makeExercise} from './core/gerador.js';
import {detectKey} from './core/teoria.js';
import * as store from './dados/store.js';
import * as player from './player.js';
import {rotinaDoDia} from './dados/rotinas.js';

export let cur=null;
const EX_TARGET=80;

export function exQuery(p,extra={}){
  const q=new URLSearchParams({r:p.root,s:p.scale,p:p.pos,t:p.pattern,n:p.npb,x:p.reps||2,...extra});
  return 'exercicio?'+q.toString();
}
function parseExQuery(qs){
  const q=new URLSearchParams(qs);
  const pos=q.get('p')==='all'?'all':+q.get('p');
  return {params:{root:+q.get('r'),scale:q.get('s'),pos,pattern:q.get('t'),npb:+q.get('n'),reps:+(q.get('x')||2)},
    rot:q.has('rot')?+q.get('rot'):null,prog:q.get('prog')==='1'};
}

/* sub: 'tocar/<id>' ou 'exercicio?...' */
export function open(sub){
  if(cur&&cur.sub===sub)return cur;
  let ctx;
  if(sub.startsWith('tocar/')){
    const it=store.getItem(decodeURIComponent(sub.slice(6)));
    if(!it)return null;
    const parsed=parseTab(it.text);
    if(!parsed.steps.length)return null;
    const phrases=findPhrases(parsed.steps,parsed.bars,parsed.staveStarts);
    const k=it.key||detectKey(parsed.steps);
    store.updateItem(it.id,{openedAt:Date.now(),notes:parsed.steps.reduce((s,x)=>s+x.notes.length,0),phrases:phrases.length,key:k});
    ctx={sub,kind:'tab',item:it,title:it.title,text:it.text,parsed,phrases,key:k.pc,minor:k.minor,scale:null,
      target:it.target||90,speed:it.speed||100,label:'fret',back:'#/tabs',backLabel:'Minhas tabs'};
  }else if(sub.startsWith('exercicio')){
    const {params,rot,prog}=parseExQuery(sub.split('?')[1]||'');
    const ex=makeExercise(params);
    const parsed=parseTab(ex.text);
    const phrases=findPhrases(parsed.steps,parsed.bars,parsed.staveStarts);
    const rotina=rot!=null?rotinaDoDia():null;
    const step=rotina?rotina.steps[rot]:null;
    const parts=ex.title.split(' · ');            // "Lá pentatônica menor · posição 1 · sequência de 3 · colcheias"
    ctx={sub,kind:'ex',ex,params,sig:store.exSig(params),title:parts.slice(0,2).join(' · '),subtitle:parts.slice(2).join(' · '),
      fullTitle:ex.title,text:ex.text,parsed,phrases,key:params.root,scale:params.scale,minor:null,
      target:step?step.target:EX_TARGET,speed:prog?60:100,prog,label:'degree',
      rotina,rot,back:'#/exercicios',backLabel:'Exercícios'};
  }else return null;
  cur=ctx;
  player.load({steps:ctx.parsed.steps,bars:ctx.parsed.bars,phrases:ctx.phrases},
    {bpm:Math.round(ctx.target*ctx.speed/100),cpb:ctx.kind==='ex'?ctx.ex.cpb:4});
  if(ctx.kind==='tab'&&ctx.item.sec&&ctx.phrases[ctx.item.sec.pb]){   // volta no trecho em que parou
    const s=ctx.item.sec;player.setSection({a:ctx.phrases[s.pa].a,b:ctx.phrases[s.pb].b,pa:s.pa,pb:s.pb});
  }
  return ctx;
}
export function close(){if(cur){player.stopAll();cur=null;}}

/* ---------- velocidade ---------- */
export const bpm=()=>Math.round(cur.target*cur.speed/100);
export function setSpeed(pct){
  cur.speed=Math.max(40,Math.min(130,Math.round(pct)));player.setBpm(bpm());
  if(cur.kind==='tab')store.updateItem(cur.item.id,{speed:cur.speed});
}
export function setTarget(b){
  cur.target=Math.max(30,Math.min(300,Math.round(b)));player.setBpm(bpm());
  if(cur.kind==='tab')store.updateItem(cur.item.id,{target:cur.target});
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
