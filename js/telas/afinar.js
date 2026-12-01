// TabReader · afinador (#/afinar): notas de referência para guitarra/violão e baixo
/* Escolhe o instrumento e a afinação; cada corda vira um botão grande que soa sem parar
   até ser tocado de novo, trocar de corda ou sair da tela. A escolha fica nas preferências. */
import {$,esc,instGlyph} from '../ui/dom.js';
import {tuningEditor} from '../ui/afinacao.js';
import {standardOf,noteOf,noteOct,tuningName} from '../core/afinacao.js';
import * as store from '../dados/store.js';
import * as motor from '../audio/motor.js';

const KINDS=[['guitarra',6,'Guitarra / violão'],['baixo',4,'Baixo 4 cordas'],['baixo',5,'Baixo 5 cordas']];
const PLAY='<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1 L17 10 L2 19 Z" fill="currentColor"/></svg>';
const STOP='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" fill="currentColor"/></svg>';

export function render(view){
  const saved=store.settings().afinador;
  const st={inst:'guitarra',tuning:standardOf('guitarra',6),capo:null,src:'',forced:false};
  if(saved&&saved.inst&&Array.isArray(saved.tuning)){st.inst=saved.inst;st.tuning=saved.tuning.slice();}
  let playing=-1;
  view.innerHTML=`
  <div class="wrap page afinar">
    <p class="kicker">Afinador</p>
    <h1 class="display-l">Afinar</h1>
    <p class="muted" style="margin-top:8px">Toque uma nota: ela fica soando até você parar. Toque a corda junto e gire a tarraxa até soarem iguais.</p>
    <div class="seg inst-seg af-kind" role="group" aria-label="Instrumento" data-seg="kind"></div>
    <div class="af-grid">
      <div class="af-pads" id="pads" role="group" aria-label="Cordas, da mais grave para a mais aguda"></div>
      <aside class="b-prev"><div class="tun-box" id="ed" style="border:0;padding:0"></div></aside>
    </div>
  </div>`;
  const stop=()=>{motor.toneStop();playing=-1;};
  function save(){store.setSetting('afinador',{inst:st.inst,tuning:st.tuning});}
  function drawKinds(){
    $('[data-seg="kind"]',view).innerHTML=KINDS.map(([i,n,t],k)=>
      `<button type="button" data-k="${k}" aria-pressed="${st.inst===i&&st.tuning.length===n}">${instGlyph(i,18)}${t}</button>`).join('');
  }
  function drawPads(){
    const t=st.tuning,n=t.length,std=standardOf(st.inst,n);
    $('#pads',view).innerHTML=[...Array(n).keys()].reverse().map(i=>{
      const on=playing===i;
      return `<button type="button" class="af-pad${on?' on':''}${t[i]!==std[i]?' chg':''}" data-i="${i}" aria-pressed="${on}"
        aria-label="${on?'Parar':'Tocar'} ${noteOf(t[i])}, ${i+1}ª corda">
        <span class="af-ic">${on?STOP:PLAY}</span><b>${noteOf(t[i])}</b><small>${noteOct(t[i])}</small><em>${i+1}ª corda${t[i]!==std[i]?' · era '+noteOf(std[i]):''}</em></button>`;
    }).join('');
  }
  function drawAll(){stop();drawKinds();drawPads();tuningEditor($('#ed',view),st,()=>{stop();save();drawPads();});}
  $('[data-seg="kind"]',view).addEventListener('click',e=>{
    const b=e.target.closest('[data-k]');if(!b)return;
    const [i,n]=KINDS[+b.dataset.k];
    st.inst=i;st.tuning=standardOf(i,n);st.forced=false;save();drawAll();
  });
  $('#pads',view).addEventListener('click',e=>{
    const b=e.target.closest('[data-i]');if(!b)return;
    const i=+b.dataset.i;
    if(playing===i)stop();
    else{motor.toneStart(st.tuning[i]);playing=i;}
    drawPads();
    const nb=$(`[data-i="${i}"]`,view);if(nb)nb.focus();
  });
  drawAll();
  document.title='Afinar · '+tuningName(st.inst,st.tuning)+' · TabReader';
  return stop;                                    // sair da tela para o som
}
