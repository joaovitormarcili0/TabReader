// TabReader · sala de prática (#/tocar/<id> e #/exercicio?...)
import {$,esc,segHtml,bindSeg,setSeg,toast,INST_NOME} from '../ui/dom.js';
import {createNeck} from '../ui/braco.js';
import {createDrums,lanesOf,PIECE_NAME,LIMB_NAME} from '../ui/bateria.js';
import {limbsOf} from '../core/parser.js';
import {tuningName,tuningDiff,presetOf,isStandard} from '../core/afinacao.js';
import {tuningEditor,openTuner} from '../ui/afinacao.js';
import {SNAME,NN,pcOf,noteName,degreeOf} from '../core/teoria.js';
import {measureOf} from '../core/parser.js';
import {EX_NOTE_PT,EX_NOTE} from '../core/gerador.js';
import {SD1_MODES} from '../dados/sd1.js';
import * as store from '../dados/store.js';
import * as player from '../player.js';
import * as motor from '../audio/motor.js';
import * as sess from '../sessao.js';
import {setTheme} from '../tema.js';

const PLAY='<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1 L17 10 L2 19 Z" fill="currentColor"/></svg>';
const SPEAKER='<svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M1 7 H5 L10 2.5 V17.5 L5 13 H1 Z" fill="currentColor"/><path d="M13.5 6.5 Q16 10 13.5 13.5 M16.5 3.5 Q21 10 16.5 16.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const VOLS=[['count','Contagem'],['metro','Metrônomo'],['som','Som']];
const PAUSE='<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><rect x="2" y="1" width="5" height="18" fill="currentColor"/><rect x="11" y="1" width="5" height="18" fill="currentColor"/></svg>';
let mode='praticar';

export function render(view,sub){
  const ctx=sess.open(sub);
  if(!ctx){view.innerHTML=`<div class="wrap page"><h1 class="display-l">Não encontrei essa tab</h1><p class="muted" style="margin:12px 0 24px">Ela pode ter sido excluída.</p><a class="btn primary" href="#/tabs">Ir para Minhas tabs</a></div>`;return;}
  const S=store.settings();
  const isTab=ctx.kind==='tab',drum=ctx.inst==='bateria',bass=ctx.inst==='baixo';
  const sn=i=>(ctx.snames||SNAME)[i],strs=!drum,unit=drum?['compasso','compassos','Compasso','Compassos']:['frase','frases','Frase','Frases'];
  const instTag=ctx.inst==='guitarra'?'':' · '+(bass?'BAIXO'+(isTab&&ctx.parsed.strings===5?' 5':''):'BATERIA');
  if(!isTab&&mode==='ouvir')mode='praticar';
  view.innerHTML=`
  <div class="sala">
    <header class="sala-top"><div class="wrap sala-top-in">
      <div class="sala-id">
        <a class="crumb" href="${ctx.back}">← ${esc(ctx.backLabel)}</a>
        <div class="ttl"><h1 class="title">${esc(ctx.title)}</h1><span class="tag" id="tag"></span></div>
        ${ctx.subtitle?`<p class="small muted">${esc(ctx.subtitle)} · ${esc(ctx.ex.notes)}</p>`:''}
      </div>
      <div class="row">
        ${segHtml('modo',[['ouvir','Ouvir'],['praticar','Praticar'],['palco','Palco']],mode,'Modo')}
        ${strs?'<button class="btn" id="bTune" aria-haspopup="dialog">Afinar</button>':''}
        ${strs&&isTab?'<button class="btn" id="bTunSet" aria-haspopup="dialog">Ajuste de afinação</button>':''}
        <button class="btn" id="bSet" aria-haspopup="dialog">Ajustes</button>
      </div>
    </div></header>
    <div class="tun-band" id="tunBand" hidden></div>
    ${ctx.rotina?`<div class="rot-band"><div class="wrap rot-in"><span><b>Rotina de hoje</b> · passo ${ctx.rot+1} de ${ctx.rotina.steps.length} · meta ${ctx.target} BPM</span>
      <button class="btn solid" id="bStep">Concluir passo →</button></div></div>`:''}
    <div class="wrap sala-main">
      <div class="now" id="now" aria-live="polite"></div>
      ${drum?`<div class="drum-wrap"><svg id="dgrid" class="dgrid" role="img" aria-label="Grade da bateria: uma linha por peça"></svg>
        <div class="kitrow"><svg id="kit" class="kit" role="img" aria-label="Kit visto de cima: peça e membro que toca"></svg>
        <p class="kit-leg small"><span class="label">Legenda</span><br>✕ prato ou chimbal · ● tambor · ○ nota fantasma<br><span class="lim">MD</span> mão direita · <span class="lim">ME</span> mão esquerda · <span class="lim">PD</span> pé direito</p></div></div>`
      :`<div class="neck-wrap"><svg id="neck" class="neck" role="img" aria-label="Braço ${bass?'do baixo':'da guitarra'}"></svg></div>`}
      ${isTab?`<div class="tabtext-h"><span class="label">Tablatura</span><a class="btn" id="bEdit" href="#/editar/${encodeURIComponent(ctx.item.id)}">Editar tab</a></div>`:''}
      <div class="tabtext" id="tabtext" aria-hidden="true"><pre></pre><span class="cur"></span></div>
      <section class="pratica" id="pratica" aria-label="Trechos">
        <div class="tl-h"><span id="secLbl"></span><span id="doneLbl"></span></div>
        <div class="tl" id="tl" role="group" aria-label="Frases (1 clique seleciona; com uma frase selecionada, outro clique seleciona o intervalo)"></div>
        <div class="row tl-acts">
          <button class="btn" id="bAll">Tudo</button>
          ${isTab?'<button class="btn" id="bDone">✓ Marcar trecho como dominado</button>':''}
          <span class="small muted" id="bestLbl"></span>
        </div>
      </section>
    </div>
    <footer class="transport"><div class="wrap transport-in">
      <div class="tp-main">
        <button class="icon-btn" id="bPrev" aria-label="Nota anterior (←)">‹</button>
        <button class="play-btn" id="bPlay" aria-label="Tocar (espaço)">${PLAY}</button>
        <button class="icon-btn" id="bNext" aria-label="Próxima nota (→)">›</button>
      </div>
      <div class="tempo">
        <span class="v"><b id="pct"></b><span id="bpmTxt"></span></span>
        <input type="range" id="speed" min="40" max="222" step="1" list="spdMarks" aria-label="Velocidade em porcentagem (100% = tempo original)">
        <datalist id="spdMarks"><option value="100"></option></datalist>
      </div>
      <div class="chips">
        <button class="chip" data-k="loop" aria-pressed="${S.loop}">Loop</button>
        <button class="chip" data-k="countIn" aria-pressed="${S.countIn}">Contagem</button>
        <button class="chip" data-k="metro" aria-pressed="${S.metro}">Metrônomo</button>
        <button class="chip" data-k="sound" aria-pressed="${S.sound}">Som</button>
        <button class="chip" id="bProg" aria-pressed="${!!ctx.prog}" title="Começa em 60% e sobe 5% a cada volta, até 100%">Progressivo</button>
      </div>
      <div class="vol">
        <button class="icon-btn" id="bVol" aria-expanded="false" aria-controls="volPop" aria-label="Volume da contagem, do metrônomo e do som" title="Volume">${SPEAKER}</button>
        <div class="vol-pop" id="volPop" role="group" aria-label="Volume" hidden>
          ${VOLS.map(([k,t])=>`<label class="vol-r"><span>${t}</span><input type="range" min="0" max="100" step="5" data-v="${k}" value="${(S.vol||{})[k]??motor.VOL_PADRAO}"><b>${(S.vol||{})[k]??motor.VOL_PADRAO}</b></label>`).join('')}
        </div>
      </div>
      <button class="tone" id="bTone" aria-haspopup="dialog"></button>
    </div></footer>
    <dialog class="sheet" id="dlg" aria-labelledby="dlgT"></dialog>
  </div>`;

  const neckSvg=$(drum?'#dgrid':'#neck',view),neck=drum?null:createNeck(neckSvg),drums=drum?createDrums(neckSvg,$('#kit',view)):null;
  const P=player.P;
  const nowEl=$('#now',view),tl=$('#tl',view),tabtext=$('#tabtext',view);

  /* ---------- braço ---------- */
  function buildNeck(){
    if(drum){drums.build({steps:P.steps,lanes:lanesOf(P.steps),cpb:P.cpb,len:P.endT,pos:()=>P.pos,playing:()=>P.playing});}
    else{
      const notes=(P.sec?P.steps.slice(P.sec.a,P.sec.b+1):P.steps).flatMap(s=>s.notes);
      neck.build({notes,label:ctx.label,key:ctx.key,scale:ctx.scale,showTonic:!isTab||ctx.label==='degree',
        scalePcs:isTab||!ctx.ex.pcs?null:ctx.ex.pcs,range:S.range,ghost:S.ghost,exercise:!isTab,snames:ctx.snames,tuning:ctx.tuning,
        changed:ctx.changed,capo:ctx.capo});
    }
    if(P.idx>=0&&!player.counting())drawStep(P.idx);
  }
  /* Bateria: tempo e subdivisão da batida dentro do compasso. */
  function beatOf(st){
    const bar=4*P.cpb,t=st.t,b=Math.floor(t/bar),q=t-b*bar,beat=Math.floor(q/P.cpb)+1,sub=q%P.cpb;
    return {bar:b+1,beat,sub:P.cpb===4?['','e','&','a'][sub]:''};
  }
  function drawStep(i){
    const st=P.steps[i];
    if(drum){
      drums.render(i);
      const L=limbsOf(st.notes),bt=beatOf(st);
      nowEl.innerHTML=`<span class="deg">${bt.beat}</span><b>${st.notes.map(n=>PIECE_NAME[n.piece]).join(' + ')}</b>`+
        `<span class="det">${st.notes.map((n,k)=>`<span class="lim on" title="${LIMB_NAME[L[k]]}">${L[k]}</span> ${PIECE_NAME[n.piece].toLowerCase()}${n.type==='g'?' (fantasma)':n.accent?' (acento)':''}`).join(' · ')} · compasso ${bt.bar}, tempo ${bt.beat}${bt.sub?' '+bt.sub:''}</span>`;
      drawCursor(i);markNow();return;
    }
    neck.render(i,{steps:P.steps,a:player.secA(),b:player.secB(),loop:S.loop&&!!P.sec});
    const deg=n=>degreeOf(n,ctx.key,ctx.scale);
    const tech=n=>n.tech==='h'?' · hammer-on':n.tech==='p'?' · pull-off':n.tech==='s'?' · slide':'';
    const extra=n=>(n.bendTo!=null?' · bend':'')+(n.vib?' · vibrato':'');
    const first=st.notes[0];
    nowEl.innerHTML=`<span class="deg">${esc(neck.label(first))}</span><b>${st.notes.map(noteName).join(' + ')}</b>`+
      `<span class="det">${st.notes.map(n=>`corda ${n.string+1} (${sn(n.string)}) · casa ${n.fret}${ctx.capo?' (casa '+(n.fret+ctx.capo)+' no braço)':''}${(!isTab||ctx.label==='degree')?' · grau '+deg(n):''}${tech(n)}${extra(n)}`).join(' / ')}</span>`;
    drawCursor(i);markNow();
  }
  function drawIdle(){
    if(drum)drums.clear();else neck.clear();
    nowEl.innerHTML=`<span class="deg idle">▶</span><b>Pronto</b><span class="det">${isTab||drum?'Aperte tocar ou use ‹ ›':'Notas: '+esc(ctx.ex.notes)}</span>`;
  }
  function drawCount(n){
    const f=P.steps[player.secA()];
    if(drum){drums.renderCount();nowEl.innerHTML=`<span class="deg count">${n}</span><b>Contagem</b><span class="det">começa no compasso ${beatOf(f).bar}</span>`;return;}
    neck.renderCount(f.notes);
    nowEl.innerHTML=`<span class="deg count">${n}</span><b>Contagem</b><span class="det">primeira nota: corda ${f.notes[0].string+1} (${sn(f.notes[0].string)}), casa ${f.notes[0].fret}</span>`;
  }

  /* ---------- tab em texto com cursor ---------- */
  const blocks=ctx.parsed.blocks;let curBlock=-1;
  function drawCursor(i){
    const st=P.steps[i],g=st.gcol;let bi=0;
    if(st.blk!=null)bi=st.blk;else for(let q=0;q<blocks.length;q++)if(blocks[q].offset<=g)bi=q;
    const b=blocks[bi],pre=$('pre',tabtext),c=$('.cur',tabtext);
    if(bi!==curBlock){pre.textContent=b.lines.join('\n');curBlock=bi;}
    const col=st.cc!=null?st.cc:g-b.offset+b.prefix[0];
    c.style.setProperty('--col',col);c.hidden=false;
    const cx=c.offsetLeft,w=tabtext.clientWidth;
    if(cx<tabtext.scrollLeft+40||cx>tabtext.scrollLeft+w-60)tabtext.scrollLeft=Math.max(0,cx-w/2);
  }
  $('pre',tabtext).textContent=blocks[0].lines.join('\n');curBlock=0;$('.cur',tabtext).hidden=true;

  /* ---------- linha do tempo das frases ---------- */
  function drawTimeline(){
    const done=sess.doneSet(),sec=P.sec;
    tl.innerHTML=ctx.phrases.map((p,i)=>{
      const inS=!sec||(i>=sec.pa&&i<=sec.pb);
      return `<button class="seg-ph${inS&&sec?' in':''}${done.has(i)?' done':''}" data-i="${i}" style="flex:${player.phraseSpan(p)}" aria-pressed="${!!sec&&inS}" title="${unit[2]} ${i+1} · ${drum?'batidas':'notas'} ${p.a+1}–${p.b+1}"><span>${i+1}</span></button>`;
    }).join('');
    const bars=ctx.parsed.bars,m=(p)=>bars.length?' · c. '+measureOf(P.steps[p.a].gcol,bars)+'–'+measureOf(P.steps[p.b].gcol,bars):'';
    $('#secLbl',view).innerHTML=sec?`<b>${sec.pa===sec.pb?unit[2]+' '+(sec.pa+1):unit[3]+' '+(sec.pa+1)+'–'+(sec.pb+1)}</b> em loop${drum?'':m({a:sec.a,b:sec.b})}`:`<b>${drum||bass?'Tab inteira':'Solo inteiro'}</b> · ${ctx.phrases.length} ${ctx.phrases.length===1?unit[0]:unit[1]}`;
    $('#doneLbl',view).textContent=isTab?`${done.size} de ${ctx.phrases.length} dominadas`:'';
    const best=sess.bestBpm();$('#bestLbl',view).textContent=best?`Melhor tempo: ${best} BPM`:'';
    markNow();
  }
  function markNow(){
    const i=P.idx;
    tl.querySelectorAll('.seg-ph').forEach(b=>{const p=ctx.phrases[+b.dataset.i];b.classList.toggle('now',i>=p.a&&i<=p.b);});
  }
  tl.addEventListener('click',e=>{
    const b=e.target.closest('.seg-ph');if(!b)return;
    const i=+b.dataset.i,sec=P.sec,one=sec&&sec.pa===sec.pb;
    if(one&&sec.pa!==i)sess.selectPhrases(sec.pa,i);else sess.selectPhrases(i,i);
  });
  $('#bAll',view).onclick=()=>sess.selectPhrases(null);
  const bDone=$('#bDone',view);
  if(bDone)bDone.onclick=()=>{const on=sess.toggleDone();toast(on?'Marcado como dominado':'Desmarcado');drawTimeline();};

  /* ---------- transporte ---------- */
  const bPlay=$('#bPlay',view),speed=$('#speed',view);
  const setPlayIcon=()=>{bPlay.innerHTML=P.playing?PAUSE:PLAY;bPlay.setAttribute('aria-label',P.playing?'Pausar (espaço)':'Tocar (espaço)');};
  function drawSpeed(){
    speed.max=sess.maxSpeed();speed.value=ctx.speed;   // até 200 BPM
    $('#pct',view).textContent=ctx.speed+'%';
    $('#bpmTxt',view).textContent=`${sess.bpm()} de ${ctx.target} BPM`;
  }
  bPlay.onclick=player.toggle;
  $('#bPrev',view).onclick=player.prev;
  $('#bNext',view).onclick=player.next;
  speed.oninput=()=>{sess.setSpeed(+speed.value);drawSpeed();};
  view.querySelectorAll('.chip[data-k]').forEach(c=>c.onclick=()=>{
    const k=c.dataset.k,v=!(c.getAttribute('aria-pressed')==='true');
    c.setAttribute('aria-pressed',String(v));store.setSetting(k,v);
    if(k==='sound'){if(v)motor.ensureAudio();else motor.stopAll();}
    if(k==='metro'||k==='countIn'){if(v)motor.ensureAudio();player.metroResync();}
    if(k==='loop')drawTimeline();
  });
  /* Volume: contagem, metrônomo e som; salvo nas preferências (vale também no Palco). */
  const vb=$('#bVol',view),vp=$('#volPop',view);
  const volOpen=o=>{vp.hidden=!o;vb.setAttribute('aria-expanded',String(o));};
  vb.onclick=()=>{volOpen(vp.hidden);if(!vp.hidden)vp.querySelector('input').focus();};
  const volOut=e=>{if(!vp.hidden&&!e.target.closest('.vol'))volOpen(false);};
  document.addEventListener('pointerdown',volOut);
  vp.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();volOpen(false);vb.focus();}});
  vp.querySelectorAll('input').forEach(r=>{
    const k=r.dataset.v;
    r.oninput=()=>{
      store.setSetting('vol',{...(store.settings().vol||{}),[k]:+r.value});
      r.nextElementSibling.textContent=r.value;
      if(k==='som')motor.applyVolumes();
    };
    r.onchange=()=>{                               // ouve o clique no volume novo
      if(k==='som')return;
      motor.ensureAudio(true);const ac=motor.getContext();
      if(ac)motor.metroClick(ac.currentTime+0.03,k==='count',k==='count');
    };
  });
  $('#bProg',view).onclick=e=>{
    ctx.prog=!ctx.prog;e.currentTarget.setAttribute('aria-pressed',String(ctx.prog));
    if(ctx.prog&&ctx.speed>60){sess.setSpeed(60);drawSpeed();}
    toast(ctx.prog?'Treino progressivo: +5% a cada volta, até 100%':'Treino progressivo desligado');
  };
  const drawTone=()=>{$('#bTone',view).innerHTML=drum?'<b>Bateria acústica</b><span>kit de 5 peças</span>'
    :bass?(S.baixo==='drive'?'<b>Baixo com drive</b><span>grave limpo + médios saturados</span>':'<b>Baixo limpo</b><span>amplificador de baixo</span>')
    :S.timbre==='sd1'?`<b>Boss SD-1</b><span>${esc(SD1_MODES[S.sd1].name)} · AC30</span>`:'<b>Guitarra limpa</b><span>sem pedal</span>';};

  /* ---------- modos ---------- */
  function applyMode(){
    $('#pratica',view).hidden=mode==='ouvir';
    if(mode==='ouvir'&&P.sec)sess.selectPhrases(null);
  }
  bindSeg(view,'modo',v=>{
    if(v==='palco'){
      try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});}catch(e){}
      location.hash='#/palco/'+sub;return;
    }
    mode=v;applyMode();
  });

  /* ---------- ajustes ---------- */
  const dlg=$('#dlg',view);
  function openSettings(){
    dlg.innerHTML=`<header><h2 class="heading" id="dlgT">Ajustes</h2><button class="icon-btn" id="dClose" aria-label="Fechar">✕</button></header>
    <div class="body">
      ${drum?'':bass?`<div class="field"><span class="label">Timbre</span>${segHtml('baixo',[['limpo','Baixo limpo'],['drive','Baixo com drive']],S.baixo||'limpo','Timbre')}</div>`
      :`<div class="field"><span class="label">Timbre</span>${segHtml('timbre',[['sd1','Boss SD-1'],['clean','Guitarra limpa']],S.timbre,'Timbre')}</div>
      <label class="field" ${S.timbre==='sd1'?'':'hidden'} id="fSd1"><span class="label">Modo do SD-1</span>
        <select class="select" id="dSd1">${Object.entries(SD1_MODES).map(([k,m])=>`<option value="${k}" ${k===S.sd1?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label>`}
      ${drum?'':`<div class="field"><span class="label">Dentro das notas</span>${segHtml('label',[['fret','Casa'],['degree','Grau'],['name','Nota']],ctx.label,'Dentro das notas')}</div>`}
      <label class="field" id="fKey" ${isTab&&!drum&&ctx.label==='degree'?'':'hidden'}><span class="label">Tom (para os graus)</span>
        <select class="select" id="dKey">${EX_NOTE_PT.map((n,i)=>`<option value="${i}" ${i===ctx.key?'selected':''}>${n} (${EX_NOTE[i]})</option>`).join('')}</select></label>
      <label class="field"><span class="label">Tempo original (BPM)</span><input class="input" type="number" id="dTarget" min="30" max="200" value="${ctx.target}"></label>
      <div class="field"><span class="label">Respiro entre repetições</span>${segHtml('rest',[['0','Nenhum'],['1','1 tempo'],['2','2 tempos'],['4','1 compasso']],S.rest,'Respiro')}</div>
      ${isTab?`<div class="field"><span class="label">${drum?'Colunas por tempo (4 = semicolcheias)':'Colunas por tempo'}</span>${segHtml('cpb',[['2','2'],['4','4'],['8','8']],P.cpb,'Colunas por tempo')}</div>
      ${drum?'':`<div class="field"><span class="label">Espaçamento</span>${segHtml('spacing',[['prop','Proporcional à tab'],['uni','Uniforme']],S.spacing,'Espaçamento')}</div>`}`:''}
      ${drum?'':`<div class="field"><span class="label">Braço</span>${segHtml('range',[['fit','Ajustado ao trecho'],['full','Completo']],S.range,'Braço')}</div>
      <div class="field"><span class="label">Notas do trecho</span>${segHtml('ghost',[['1','Mostrar'],['0','Esconder']],S.ghost?'1':'0','Notas do trecho')}</div>`}
      <div class="field full"><span class="label">Tema</span>${segHtml('theme',[['auto','Automático'],['light','Claro'],['dark','Escuro']],S.theme,'Tema')}</div>
    </div>`;
    $('#dClose',dlg).onclick=()=>dlg.close();
    bindSeg(dlg,'timbre',v=>{store.setSetting('timbre',v);$('#fSd1',dlg).hidden=v!=='sd1';motor.changeTimbre();drawTone();});
    bindSeg(dlg,'baixo',v=>{store.setSetting('baixo',v);motor.changeTimbre();drawTone();});
    const sd=$('#dSd1',dlg);if(sd)sd.onchange=e=>{store.setSetting('sd1',e.target.value);motor.changeTimbre();drawTone();};
    bindSeg(dlg,'label',v=>{ctx.label=v;$('#fKey',dlg).hidden=!(isTab&&v==='degree');buildNeck();});
    $('#dKey',dlg).onchange=e=>{ctx.key=+e.target.value;buildNeck();};
    $('#dTarget',dlg).onchange=e=>{sess.setTarget(+e.target.value);drawSpeed();};
    bindSeg(dlg,'rest',v=>store.setSetting('rest',+v));
    bindSeg(dlg,'cpb',v=>{player.setCpb(+v);if(drum)buildNeck();});
    bindSeg(dlg,'spacing',v=>{store.setSetting('spacing',v);player.relayout();drawTimeline();});
    bindSeg(dlg,'range',v=>{store.setSetting('range',v);buildNeck();});
    bindSeg(dlg,'ghost',v=>{store.setSetting('ghost',v==='1');buildNeck();});
    bindSeg(dlg,'theme',v=>setTheme(v));
    dlg.showModal();
  }
  $('#bSet',view).onclick=openSettings;

  /* ---------- afinação ---------- */
  function drawTuning(){
    const p=strs?presetOf(ctx.inst,ctx.tuning):null,std=strs&&isStandard(ctx.inst,ctx.tuning);
    const tt=strs&&!std?' · '+(p?p.name:'Personalizada').toUpperCase():'';
    $('#tag',view).textContent=(isTab?'TAB':'EXERCÍCIO')+instTag+tt+(ctx.capo?' · CAPO '+ctx.capo:'');
    const band=$('#tunBand',view),d=strs?tuningDiff(ctx.inst,ctx.tuning,ctx.capo):[];
    band.hidden=!d.length;
    band.innerHTML=d.length?`<div class="wrap"><div><b>${esc(tuningName(ctx.inst,ctx.tuning))}${ctx.capo?' · capo '+ctx.capo:''}</b><br><span>${esc(d.join(' · '))}</span></div>
      <button class="btn solid" id="bTune2" aria-haspopup="dialog">Afinar agora</button></div>`:'';
    const b2=$('#bTune2',view);if(b2)b2.onclick=tuner;
  }
  const tuner=()=>openTuner(dlg,{inst:ctx.inst,tuning:ctx.tuning,capo:ctx.capo});
  function tuneSettings(){
    const st={inst:ctx.inst,tuning:ctx.tuning.slice(),capo:ctx.capo,src:'',forced:false};
    dlg.innerHTML=`<header><h2 class="heading" id="dlgT">Ajuste de afinação</h2><button class="icon-btn" id="dClose" aria-label="Fechar">✕</button></header>
      <div class="body"><div class="full tun-box" id="tunEd" style="border:0;padding:0"></div>
      <p class="small muted full">As casas continuam as da tab. O som, os nomes das notas e o tom seguem a afinação.</p></div>`;
    $('#dClose',dlg).onclick=()=>dlg.close();
    tuningEditor($('#tunEd',dlg),st,()=>{sess.setTuning(st.tuning,st.capo);buildNeck();drawTuning();if(P.idx>=0)drawStep(P.idx);});
    dlg.showModal();
  }
  if($('#bTune',view))$('#bTune',view).onclick=tuner;
  if($('#bTunSet',view))$('#bTunSet',view).onclick=tuneSettings;
  drawTuning();
  $('#bTone',view).onclick=openSettings;

  /* ---------- rotina ---------- */
  const bStep=$('#bStep',view);
  if(bStep)bStep.onclick=()=>{
    const r=ctx.rotina,total=r.steps.length;
    store.routineMark(r.id,ctx.rot,total);
    const next=ctx.rot+1;
    if(next<total){location.hash='#/'+sess.exQuery(r.steps[next].p,{rot:next});}
    else{toast('Rotina de hoje completa!');location.hash='#/exercicios';}
  };

  /* ---------- eventos do player ---------- */
  const off=player.on((type,data)=>{
    if(type==='step')drawStep(data);
    else if(type==='count')drawCount(data);
    else if(type==='play'||type==='pause')setPlayIcon();
    else if(type==='section'){buildNeck();drawTimeline();if(P.idx>=0)drawStep(P.idx);}
    else if(type==='loop'){sess.onLoopDone();drawSpeed();drawTimeline();}
  });
  const onKey=e=>{
    if(dlg.open||e.target.closest&&e.target.closest('.vol-pop'))return;
    const tg=(e.target.tagName||'').toLowerCase();
    if(tg==='input'&&e.target.type!=='range'||tg==='select'||tg==='textarea')return;
    if(e.code==='Space'){e.preventDefault();player.toggle();}
    else if(e.code==='ArrowRight'){e.preventDefault();player.next();}
    else if(e.code==='ArrowLeft'){e.preventDefault();player.prev();}
    else if(e.key==='Escape'&&P.sec)sess.selectPhrases(null);
  };
  document.addEventListener('keydown',onKey);
  let rz=0,lastW=neckSvg.clientWidth;
  const onResize=()=>{clearTimeout(rz);rz=setTimeout(()=>{if(neckSvg.clientWidth!==lastW){lastW=neckSvg.clientWidth;buildNeck();}},150);};
  window.addEventListener('resize',onResize);

  applyMode();buildNeck();drawTimeline();drawSpeed();drawTone();setPlayIcon();
  if(P.idx>=0)drawStep(P.idx);else drawIdle();

  return ()=>{off();motor.toneStop();if(drums)drums.destroy();document.removeEventListener('keydown',onKey);document.removeEventListener('pointerdown',volOut);window.removeEventListener('resize',onResize);};
}
