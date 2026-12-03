// TabReader · Minhas tabs (#/tabs)
import {$,esc,ago,shapeSvg,toast,instGlyph,INST_NOME} from '../ui/dom.js';
import {detectInstrument} from '../core/parser.js';
import {tuningName,isStandard} from '../core/afinacao.js';
import {EX_NOTE_PT} from '../core/gerador.js';
import * as store from '../dados/store.js';

const ST={dom:['dom','DOMINADA'],and:['and','EM ANDAMENTO'],nov:['nov','NOVA']};
let filter='all',sort='recent',query='',instF='all';
const IC=new WeakMap();                         // instrumento detectado das tabs antigas (sem o campo inst)
const instOf=it=>it.inst||(IC.has(it)?IC.get(it):(IC.set(it,detectInstrument(it.text||'').inst),IC.get(it)));

const keyName=k=>k?EX_NOTE_PT[k.pc]+(k.minor?' menor':' maior'):'';
function prog(it,cls){
  const n=it.phrases||0,done=new Set(it.done);
  if(!n)return `<div class="prog ${cls}"><i></i><i></i><i></i><i></i><i></i></div>`;
  const sec=it.sec;
  return `<div class="prog ${cls}">`+Array.from({length:n},(_,i)=>`<i class="${done.has(i)?'d':(sec&&i>=sec.pa&&i<=sec.pb)?'w':''}"></i>`).join('')+'</div>';
}

export function render(view){
  const all=store.items();
  view.innerHTML=`
  <div class="wrap page lib">
    <div class="lib-head">
      <div><p class="kicker">Biblioteca</p><h1 class="display-l">Minhas tabs</h1><p class="muted" id="summary"></p></div>
      <div class="row">
        <label class="sr-only" for="q">Buscar tab</label><input class="input" id="q" type="search" placeholder="Buscar tab" value="${esc(query)}">
        <label class="sr-only" for="sort">Ordenar</label>
        <select class="select" id="sort"><option value="recent">Recentes</option><option value="name">Nome</option><option value="progress">Progresso</option></select>
      </div>
    </div>
    <div id="migrate"></div>
    <div id="resume"></div>
    <div id="instF"></div>
    <div class="tabs" role="group" aria-label="Filtrar" id="filters"></div>
    <div id="list"></div>
  </div>`;
  $('#sort',view).value=sort;
  const draw=()=>{
    const pending=store.localOnly();               // tabs salvas só neste navegador (antes de ter conta)
    $('#migrate',view).innerHTML=pending.length?`<div class="notice migrate" role="note">
      <span><b>${pending.length} ${pending.length===1?'tab salva':'tabs salvas'} só neste navegador.</b> Leve para a sua conta para ter em qualquer aparelho.</span>
      <span class="row"><button class="btn primary" type="button" data-mig="sim">Levar para a minha conta</button><button class="btn ghost" type="button" data-mig="nao">Agora não</button></span></div>`:'';
    const every=store.items(),insts=new Set(every.map(instOf));
    if(insts.size<2)instF='all';
    $('#instF',view).innerHTML=insts.size<2?'':`<div class="seg inst-seg" role="group" aria-label="Instrumento" data-seg="instF">`+
      [['all','Todos'],...['guitarra','baixo','bateria'].filter(k=>insts.has(k)).map(k=>[k,INST_NOME[k]])].map(([k,t])=>
        `<button type="button" data-v="${k}" aria-pressed="${instF===k}">${k==='all'?'':instGlyph(k,18)}${t}<em>${k==='all'?every.length:every.filter(it=>instOf(it)===k).length}</em></button>`).join('')+'</div>';
    const items=every.filter(it=>instF==='all'||instOf(it)===instF);
    const c={all:items.length,and:0,dom:0,nov:0};items.forEach(it=>c[store.statusOf(it)]++);
    $('#summary',view).textContent=items.length?`${items.length} ${items.length===1?'tab':'tabs'} · ${c.and} em andamento · ${c.dom} ${c.dom===1?'dominada':'dominadas'}`:'Nenhuma tab ainda';
    $('#filters',view).innerHTML=[['all','Todas'],['and','Em andamento'],['dom','Dominadas'],['nov','Novas']]
      .map(([k,t])=>`<button type="button" data-f="${k}" aria-pressed="${filter===k}">${t}<em>${c[k]}</em></button>`).join('');
    const last=store.lastOpened();
    $('#resume',view).innerHTML=last&&last.notes?`<a class="resume inverse" href="#/tocar/${encodeURIComponent(last.id)}">
      <span class="r-art" aria-hidden="true"><i class="c"></i><i class="q"></i></span>
      <span class="r-body"><span class="kicker">Continuar de onde parou</span><span class="title r-t">${esc(last.title)}</span>
      <span class="meta small">${last.sec?`Frases ${last.sec.pa+1}–${last.sec.pb+1} · `:''}${last.best?`melhor ${last.best} BPM · `:''}aberta ${ago(last.openedAt)}</span>${prog(last,'')}</span>
      <span class="btn primary big">▶ Continuar</span></a>`:'';
    let list=items.filter(it=>filter==='all'||store.statusOf(it)===filter).filter(it=>!query||it.title.toLowerCase().includes(query.toLowerCase()));
    if(sort==='name')list.sort((a,b)=>a.title.localeCompare(b.title,'pt'));
    else if(sort==='progress')list.sort((a,b)=>(b.done.length/(b.phrases||1))-(a.done.length/(a.phrases||1)));
    else list.sort((a,b)=>b.openedAt-a.openedAt);
    $('#list',view).innerHTML=!items.length?`<div class="empty">${shapeSvg('ring',64)}<h2 class="title">Sua biblioteca está vazia</h2>
        <p class="muted">Cole uma tablatura em ASCII para começar. Ela fica salva neste navegador.</p><a class="btn primary big" href="#/nova">+ Nova tab</a></div>`
      :!list.length?'<p class="muted empty-s">Nada encontrado com esse filtro.</p>'
      :`<div class="lrow lrow-h" aria-hidden="true"><span>Tab</span><span>Progresso por frase</span><span>Estado</span><span>Melhor tempo</span><span>Aberta</span><span></span></div>`+
      list.map(it=>{
        const [cls,lab]=ST[store.statusOf(it)],ins=instOf(it),drum=ins==='bateria';
        const tun=!drum&&it.tuning&&!isStandard(ins,it.tuning)?tuningName(ins,it.tuning)+' · ':'';
        const what=(ins==='baixo'?`Baixo${it.strings?' '+it.strings+' cordas':''} · `:drum?'Bateria · ':'')+tun+(it.capo?'capo '+it.capo+' · ':'');
        return `<div class="lrow"><a class="l-name" href="#/tocar/${encodeURIComponent(it.id)}"><span class="l-ins" title="${INST_NOME[ins]}">${instGlyph(ins,30)}</span>
          <span><b>${esc(it.title)}</b><small>${what}${it.notes?it.notes+(drum?' batidas · '+it.phrases+' compassos':' notas · '+it.phrases+' frases'):'ainda não aberta'}${it.key&&!drum?' · '+keyName(it.key):''}</small></span></a>
          <span class="l-prog">${prog(it,'mini')}<small>${it.phrases?it.done.length+'/'+it.phrases:'—'}</small></span>
          <span><span class="st ${cls}">${lab}</span></span>
          <span class="l-bpm">${it.best?`<b>${it.best}</b> / ${it.target}`:'—'}</span>
          <span class="small muted">${ago(it.openedAt)}</span>
          <details class="menu"><summary aria-label="Mais ações para ${esc(it.title)}">⋯</summary><div class="pop">
            <a href="#/editar/${encodeURIComponent(it.id)}">Editar tab</a><button type="button" data-act="ren" data-id="${it.id}">Renomear</button><button type="button" class="danger" data-act="del" data-id="${it.id}">Excluir</button></div></details>
        </div>`;}).join('');
  };
  $('#migrate',view).addEventListener('click',e=>{
    const b=e.target.closest('[data-mig]');if(!b)return;
    if(b.dataset.mig==='sim'){const n=store.migrateLocal();toast(n+(n===1?' tab levada':' tabs levadas')+' para a sua conta');}
    else store.dismissLocal();
    draw();
  });
  $('#filters',view).addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filter=b.dataset.f;draw();}});
  $('#instF',view).addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){instF=b.dataset.v;draw();}});
  $('#q',view).addEventListener('input',e=>{query=e.target.value;draw();});
  $('#sort',view).addEventListener('change',e=>{sort=e.target.value;draw();});
  $('#list',view).addEventListener('click',e=>{
    const b=e.target.closest('[data-act]');if(!b)return;
    const it=store.getItem(b.dataset.id);if(!it)return;
    if(b.dataset.act==='ren'){const t=prompt('Novo nome da tab:',it.title);if(t&&t.trim()){store.updateItem(it.id,{title:t.trim().slice(0,80)});draw();}}
    else if(confirm(`Excluir "${it.title}"? O progresso dela também será apagado.`)){store.removeItem(it.id);toast('Tab excluída');draw();}
  });
  draw();
}
