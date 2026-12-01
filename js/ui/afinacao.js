// TabReader · editor de afinação (nova tab e "Ajuste de afinação") e janela "Afinar"
import {esc} from './dom.js';
import {presetsFor,presetOf,tuningName,standardOf,noteOf,noteOct} from '../core/afinacao.js';
import * as motor from '../audio/motor.js';

/* Editor: menu de afinações prontas, cada corda com − e + (da grave para a aguda) e capotraste.
   st: {inst, tuning (MIDI, de cima para baixo), capo (null = sem capotraste), src, forced} — onChange() a cada mudança. */
export function tuningEditor(box,st,onChange){
  let pv=0;
  const preview=m=>{motor.toneStart(m);clearTimeout(pv);pv=setTimeout(motor.toneStop,700);};
  function draw(){
    const t=st.tuning,n=t.length,std=standardOf(st.inst,n),p=presetOf(st.inst,t);
    const order=[...Array(n).keys()].reverse();      // grave → aguda
    box.innerHTML=`<div><span class="label">Afinação</span><b class="tun-name">${esc(tuningName(st.inst,t))}</b>
      ${st.src||st.forced?`<span class="tun-src">${st.forced?'escolhida por você':esc(st.src)}</span>`:''}</div>
      <label class="sr-only" for="tunSel">Afinações prontas</label>
      <select class="select" id="tunSel">${presetsFor(st.inst,n).map(x=>`<option value="${x.id}" ${p&&p.id===x.id?'selected':''}>${esc(x.name)} · ${x.t.slice().reverse().map(noteOf).join(' ')}</option>`).join('')}
        <option value="" ${p?'':'selected'}>Personalizada</option></select>
      <div class="strs" role="group" aria-label="Cordas, da mais grave para a mais aguda">${order.map(i=>`<div class="str${t[i]!==std[i]?' chg':''}">
        <button type="button" data-i="${i}" data-d="1" aria-label="Subir a ${i+1}ª corda meio tom">+</button><b>${noteOf(t[i])}</b><small>${i+1}ª</small>
        <button type="button" data-i="${i}" data-d="-1" aria-label="Descer a ${i+1}ª corda meio tom">−</button></div>`).join('')}</div>
      ${st.capo==null?'':`<div class="tun-capo"><span class="label">Capotraste</span><button type="button" class="icon-btn" data-c="-1" aria-label="Capotraste uma casa abaixo">−</button>
        <b>${st.capo?'casa '+st.capo:'sem'}</b><button type="button" class="icon-btn" data-c="1" aria-label="Capotraste uma casa acima">+</button></div>`}`;
    box.querySelector('#tunSel').onchange=e=>{const x=presetsFor(st.inst,n).find(q=>q.id===e.target.value);if(x){st.tuning=x.t.slice();st.forced=true;draw();onChange();}};
    box.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{
      const i=+b.dataset.i,v=st.tuning[i]+ +b.dataset.d;if(Math.abs(v-std[i])>7)return;
      st.tuning=st.tuning.slice();st.tuning[i]=v;st.forced=true;preview(v);draw();onChange();
    });
    box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{st.capo=Math.max(0,Math.min(12,st.capo+ +b.dataset.c));st.forced=true;draw();onChange();});
  }
  draw();
  return {redraw:draw};
}

/* Janela "Afinar": cada corda com a nota de referência; ela soa até parar (mesmo botão) ou fechar. */
const PLAY='<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M2 1 L13 8 L2 15 Z" fill="currentColor"/></svg>';
const STOP='<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" fill="currentColor"/></svg>';
export function openTuner(dlg,{inst,tuning,capo}){
  const n=tuning.length,std=standardOf(inst,n);
  dlg.innerHTML=`<header><h2 class="heading" id="dlgT">Afinar · ${esc(tuningName(inst,tuning))}</h2><button class="icon-btn" id="tClose" aria-label="Fechar">✕</button></header>
  <div class="body tuner">
    <p class="small muted full">Toque uma nota: ela fica soando até você parar ou fechar. Toque a corda junto e gire a tarraxa até soarem iguais.${capo?` Coloque o capotraste na casa ${capo} depois de afinar.`:''}</p>
    <div class="full">${[...Array(n).keys()].map(i=>`<div class="tn"><button type="button" class="tn-b" data-i="${i}" aria-pressed="false" aria-label="Tocar ${noteOf(tuning[i])} sem parar">${PLAY}</button>
      <div><b>${noteOf(tuning[i])}</b> <small>${noteOct(tuning[i])} · ${i+1}ª corda</small></div><em>${tuning[i]!==std[i]?'era '+noteOf(std[i]):''}</em></div>`).join('')}</div>
  </div>`;
  const btns=[...dlg.querySelectorAll('.tn-b')];
  const reset=()=>btns.forEach(x=>{x.classList.remove('on');x.innerHTML=PLAY;x.setAttribute('aria-pressed','false');x.setAttribute('aria-label','Tocar '+noteOf(tuning[+x.dataset.i])+' sem parar');});
  btns.forEach(b=>b.onclick=()=>{
    const on=b.classList.contains('on');reset();
    if(on){motor.toneStop();return;}                  // de novo na mesma corda: para
    motor.toneStart(tuning[+b.dataset.i]);
    b.classList.add('on');b.innerHTML=STOP;b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Parar '+noteOf(tuning[+b.dataset.i]));
  });
  // fechar para o som: no ✕, no Esc (cancel) e em qualquer outro fechamento (close)
  const end=()=>{motor.toneStop();reset();};
  dlg.querySelector('#tClose').onclick=()=>{end();dlg.close();};
  dlg.addEventListener('cancel',end,{once:true});
  dlg.addEventListener('close',end,{once:true});
  dlg.showModal();
}
