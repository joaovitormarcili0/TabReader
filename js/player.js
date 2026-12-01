// TabReader · reprodução: tempo, trechos (frases), loop com contagem e respiro, metrônomo
/* Tudo é medido em "unidades de coluna" da tab e só vira segundos na hora de tocar:
   unidades por segundo = BPM ÷ 60 × colunas por tempo (cpb). Sem DOM: as telas assinam eventos.
   Eventos: load · step(i) · count(n) · section · play · pause · loop({bpm}) */
import * as motor from './audio/motor.js';

const BEATS=4,METRO_AHEAD=0.1;
let S={countIn:true,rest:1,loop:true,metro:false,spacing:'prop'};  // preferências (store.settings)
export const P={steps:[],endT:0,idx:-1,pos:0,playing:false,lastTs:0,lastPlucked:-1,
  phrases:[],bars:[],sec:null,bpm:90,cpb:4,shownCount:null};
const subs=new Set();
export const on=fn=>{subs.add(fn);return()=>subs.delete(fn);};
const emit=(type,data)=>subs.forEach(f=>f(type,data));
export const ups=()=>P.bpm/60*P.cpb;

export function configure(settings){S=settings;motor.configure({settings,steps:()=>P.steps,ups});}

/* ---------- tempo ---------- */
function layout(){
  let t=0;
  P.steps.forEach((st,i)=>{
    if(i>0)t+=S.spacing==='uni'?P.cpb/2:Math.min(Math.max(st.gcol-P.steps[i-1].gcol,1),16);
    st.t=t;
  });
  P.endT=Math.ceil((t+P.cpb)/P.cpb-1e-9)*P.cpb;   // fecha num tempo inteiro: a repetição cai no compasso
}
export function load({steps,bars,phrases},{bpm=90,cpb=4}={}){
  pause();motor.stopAll();
  Object.assign(P,{steps,bars,phrases,sec:null,idx:-1,pos:0,lastPlucked:-1,bpm,cpb,shownCount:null});
  layout();emit('load');
}
export function relayout(){layout();if(P.idx>=0)P.pos=P.steps[P.idx].t;metroReset();}
export function setBpm(b){P.bpm=Math.max(20,Math.min(300,b));metroReset();}
export function setCpb(v){P.cpb=v;relayout();}

/* ---------- trecho (frase ou intervalo de frases) ---------- */
export const secA=()=>P.sec?P.sec.a:0;
export const secB=()=>P.sec?P.sec.b:P.steps.length-1;
export function secStartT(){return P.steps.length?P.steps[secA()].t:0;}
function secEndT(){                              // fim do trecho, fechado num tempo inteiro
  const b=secB(),s=secStartT();
  const raw=P.sec&&b+1<P.steps.length?P.steps[b+1].t:P.endT;
  return s+Math.ceil((raw-s)/P.cpb-1e-9)*P.cpb;
}
export const loopStart=()=>secStartT()-(S.countIn?BEATS*P.cpb:0);   // inclui 1 compasso de contagem
export const loopEnd=()=>secEndT()+S.rest*P.cpb;                    // inclui o respiro
export function setSection(sec){
  P.sec=sec;motor.stopAll();
  if(P.playing){P.pos=loopStart();P.idx=secA()-1;P.lastPlucked=-1;P.shownCount=null;metroReset();}
  else if(P.steps.length){P.lastPlucked=-1;goTo(secA());}
  emit('section');
}
/* Tempo de cada frase (para a linha do tempo proporcional). */
export function phraseSpan(p){const a=P.steps[p.a].t,b=p.b+1<P.steps.length?P.steps[p.b+1].t:P.endT;return Math.max(b-a,1);}

/* ---------- metrônomo: cliques no relógio do áudio, a partir de uma âncora ---------- */
let mNext=0,mAt=0,mPos=0;
function metroReset(){
  const g0=secStartT(),ac=motor.getContext();
  mNext=g0+Math.ceil((P.pos-g0)/P.cpb-1e-6)*P.cpb;
  mPos=P.pos;mAt=ac?ac.currentTime+0.01:0;      // +10 ms: mesma folga das notas
}
function metroWrap(){mAt+=(loopEnd()-mPos)/ups();mPos=loopStart();mNext=loopStart();}
function metroTick(){
  const ac=motor.getContext();if(!ac||!P.playing)return;
  const g0=secStartT(),L1=loopEnd();
  while(mNext<L1-1e-6){
    const at=mAt+(mNext-mPos)/ups();
    if(at-ac.currentTime>=METRO_AHEAD)break;
    const counting=S.countIn&&mNext<g0-1e-6;     // a contagem clica mesmo com o metrônomo desligado
    if(S.metro||counting){const k=Math.round((mNext-g0)/P.cpb);motor.metroClick(Math.max(at,ac.currentTime),((k%BEATS)+BEATS)%BEATS===0);}
    mNext+=P.cpb;
  }
}
export function metroResync(){metroReset();}
/* Tempo (0..3) dentro do compasso do trecho — para as bolinhas do Palco. */
export function beat(){const g0=secStartT();const b=Math.floor((P.pos-g0)/P.cpb+1e-6);return ((b%BEATS)+BEATS)%BEATS;}
export const counting=()=>P.steps.length&&P.pos<P.steps[secA()].t-1e-9;

/* ---------- reprodução ---------- */
function trigger(i){P.lastPlucked=i;motor.pluckStep(i);}
export function goTo(i){
  if(!P.steps.length)return;
  P.idx=Math.min(Math.max(i,0),P.steps.length-1);
  P.pos=P.steps[P.idx].t;metroReset();emit('step',P.idx);
}
export function play(){
  if(!P.steps.length)return;
  motor.ensureAudio();
  const a=secA(),b=secB();
  const inside=P.idx>a&&P.idx<b;                 // parado no meio do trecho: continua dali
  P.playing=true;P.lastTs=performance.now();emit('play');
  if(!inside){                                   // senão recomeça o trecho (com contagem)
    P.pos=loopStart();P.idx=a-1;P.lastPlucked=-1;metroReset();
    if(P.pos<P.steps[a].t-1e-9){P.shownCount=Math.ceil((P.steps[a].t-P.pos)/P.cpb-1e-9);emit('count',P.shownCount);}
    else{P.idx=a;emit('step',a);trigger(a);}
  }else{if(P.lastPlucked!==P.idx)trigger(P.idx);metroReset();}
  metroTick();
  requestAnimationFrame(frame);
}
export function pause(){if(P.playing){P.playing=false;emit('pause');}}
export const toggle=()=>P.playing?pause():play();
function frame(ts){
  if(!P.playing)return;
  P.pos+=Math.max(0,ts-P.lastTs)/1000*ups();P.lastTs=Math.max(ts,P.lastTs);  // 1º quadro pode vir "no passado"
  const L1=loopEnd();
  if(P.pos>=L1){
    emit('loop',{bpm:P.bpm});
    if(S.loop){P.pos=loopStart()+(P.pos-L1);P.idx=secA()-1;P.lastPlucked=-1;metroWrap();}
    else{pause();return;}
  }
  metroTick();
  const a=secA(),b=secB(),s0=P.steps[a].t;
  if(P.pos<s0){const n=Math.ceil((s0-P.pos)/P.cpb-1e-9);if(n!==P.shownCount){P.shownCount=n;emit('count',n);}}
  else{
    let k=Math.max(P.idx,a-1);
    while(k+1<=b&&P.steps[k+1].t<=P.pos)k++;
    if(k!==P.idx&&k>=a){P.idx=k;P.shownCount=null;emit('step',k);trigger(k);}
  }
  requestAnimationFrame(frame);
}
export function next(){motor.ensureAudio();if(!P.steps.length)return;const i=Math.min(Math.max(P.idx+1,secA()),secB());goTo(i);trigger(i);}
export function prev(){motor.ensureAudio();if(!P.steps.length)return;const i=Math.max(Math.min(P.idx-1,secB()),secA());goTo(i);trigger(i);}
export function restart(){pause();P.lastPlucked=-1;if(P.steps.length)goTo(secA());}
export function stopAll(){pause();motor.stopAll();}
