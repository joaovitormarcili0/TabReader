// TabReader · Palco (#/palco/tocar/<id> e #/palco/exercicio?...): celular deitado na estante
/* Pouquíssimos controles, todos grandes; legível de longe. Tela cheia + tela sempre acesa
   (Wake Lock) quando o navegador permite. Usa a mesma sessão da sala de prática. */
import {$,esc,toast} from '../ui/dom.js';
import {createNeck} from '../ui/braco.js';
import {createDrums,lanesOf,PIECE_NAME} from '../ui/bateria.js';
import {limbsOf} from '../core/parser.js';
import {SNAME} from '../core/teoria.js';
import * as store from '../dados/store.js';
import * as player from '../player.js';
import * as sess from '../sessao.js';

const PLAY='<svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><path d="M3 2 L28 17 L3 32 Z" fill="currentColor"/></svg>';
const PAUSE='<svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><rect x="2" y="2" width="9" height="30" fill="currentColor"/><rect x="19" y="2" width="9" height="30" fill="currentColor"/></svg>';

export function render(view,sub){
  const ctx=sess.open(sub);
  if(!ctx){location.hash='#/tabs';return;}
  const S=store.settings(),P=player.P,drum=ctx.inst==='bateria',SN=ctx.snames||SNAME;
  view.innerHTML=`
  <div class="palco">
    <div class="p-top">
      <a class="icon-btn" href="#/${esc(sub)}" aria-label="Sair do Palco">✕</a>
      <span class="p-phr" id="pPhr"></span>
      <div class="beats" id="beats" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    </div>
    <div class="p-main">
      <div class="p-neck"><svg id="pNeck" class="${drum?'dgrid':'neck'}" role="img" aria-label="${drum?'Grade da bateria':ctx.inst==='baixo'?'Braço do baixo':'Braço da guitarra'}"></svg><div class="p-count" id="pCount" hidden></div></div>
      <aside class="p-side">
        <div class="p-bpm"><b id="pBpm"></b><span id="pBpmS"></span></div>
        <div class="p-pm"><button class="icon-btn" id="pMinus" aria-label="Mais devagar (−5%)">−</button><button class="icon-btn" id="pPlus" aria-label="Mais rápido (+5%)">+</button></div>
        <button class="play-btn huge" id="pPlay" aria-label="Tocar">${PLAY}</button>
      </aside>
    </div>
    <div class="p-foot"><div class="p-next" id="pNext"></div><button class="btn" id="pFs">Tela cheia</button></div>
    <p class="p-rotate">Gire o celular para deitar a tela.</p>
  </div>`;
  const neckSvg=$('#pNeck',view),neck=drum?null:createNeck(neckSvg),drums=drum?createDrums(neckSvg,null):null,cnt=$('#pCount',view),bPlay=$('#pPlay',view);
  function build(){
    if(drum)drums.build({steps:P.steps,lanes:lanesOf(P.steps),cpb:P.cpb,len:P.endT,pos:()=>P.pos,playing:()=>P.playing});
    else{
      const notes=(P.sec?P.steps.slice(P.sec.a,P.sec.b+1):P.steps).flatMap(s=>s.notes);
      neck.build({notes,label:ctx.label,key:ctx.key,scale:ctx.scale,showTonic:ctx.kind==='ex'||ctx.label==='degree',
        scalePcs:null,range:S.range,ghost:S.ghost,exercise:ctx.kind==='ex',snames:ctx.snames,tuning:ctx.tuning,changed:ctx.changed,capo:ctx.capo});
    }
    if(P.idx>=0&&!player.counting())step(P.idx);
  }
  function step(i){
    cnt.hidden=true;
    if(drum)drums.render(i);else neck.render(i,{steps:P.steps,a:player.secA(),b:player.secB(),loop:S.loop&&!!P.sec});
    const out=[];for(let k=i+1;k<=player.secB()&&out.length<4;k++)out.push(P.steps[k]);
    const lab=s=>{if(drum){const L=limbsOf(s.notes);return s.notes.map((n,k)=>n.piece+' '+L[k]).join(' + ');}
      return s.notes.map(n=>SN[n.string]+n.fret+' · '+esc(neck.label(n))).join(' + ');};
    $('#pNext',view).innerHTML='<em>A SEGUIR</em>'+out.map((s,j)=>`<span class="${j?'':'n1'}">${lab(s)}</span>`).join('');
  }
  function count(n){if(drum)drums.renderCount();else neck.renderCount(P.steps[player.secA()].notes);cnt.textContent=n;cnt.hidden=false;}
  function phr(){
    const sec=P.sec;
    const u=drum?['Compasso','Compassos']:['Frase','Frases'];
    $('#pPhr',view).innerHTML=(sec?`<b>${sec.pa===sec.pb?u[0]+' '+(sec.pa+1):u[1]+' '+(sec.pa+1)+'–'+(sec.pb+1)}</b>`:`<b>${ctx.inst==='guitarra'?'Solo inteiro':'Tab inteira'}</b>`)+` ${ctx.speed}%`;
  }
  const speed=()=>{$('#pBpm',view).textContent=sess.bpm();$('#pBpmS',view).textContent=`BPM · meta ${ctx.target}`;phr();};
  const icon=()=>{bPlay.innerHTML=P.playing?PAUSE:PLAY;bPlay.setAttribute('aria-label',P.playing?'Pausar':'Tocar');};
  bPlay.onclick=player.toggle;
  $('#pMinus',view).onclick=()=>{sess.setSpeed(ctx.speed-5);speed();};
  $('#pPlus',view).onclick=()=>{sess.setSpeed(ctx.speed+5);speed();};
  const fs=()=>{try{const p=document.documentElement.requestFullscreen();p&&p.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>toast('O navegador não deixou entrar em tela cheia'));}catch(e){}};
  $('#pFs',view).onclick=fs;
  if(document.fullscreenElement)try{screen.orientation.lock('landscape').catch(()=>{});}catch(e){}

  /* tela sempre acesa */
  let lock=null;
  const wake=async()=>{try{if('wakeLock' in navigator&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen');}catch(e){}};
  const onVis=()=>{if(document.visibilityState==='visible')wake();};
  wake();document.addEventListener('visibilitychange',onVis);

  /* bolinhas de tempo */
  const dots=[...$('#beats',view).children];let raf=0,lastB=-1;
  const tick=()=>{
    const b=P.playing?player.beat():-1;
    if(b!==lastB){dots.forEach((d,k)=>{d.classList.toggle('on',k===b);d.classList.toggle('a',k===0);});lastB=b;}
    raf=requestAnimationFrame(tick);
  };
  tick();

  const off=player.on((type,data)=>{
    if(type==='step')step(data);
    else if(type==='count')count(data);
    else if(type==='play'||type==='pause')icon();
    else if(type==='section'){build();phr();}
    else if(type==='loop'){sess.onLoopDone();speed();}
  });
  const onKey=e=>{if(e.code==='Space'){e.preventDefault();player.toggle();}else if(e.key==='Escape'&&!document.fullscreenElement)location.hash='#/'+sub;};
  document.addEventListener('keydown',onKey);
  let rz=0;const onResize=()=>{clearTimeout(rz);rz=setTimeout(build,150);};
  window.addEventListener('resize',onResize);

  build();speed();icon();
  if(P.idx>=0)step(P.idx);
  return ()=>{
    off();cancelAnimationFrame(raf);if(drums)drums.destroy();document.removeEventListener('keydown',onKey);window.removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',onVis);if(lock)lock.release().catch(()=>{});
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  };
}
