// TabReader · nova tab com prévia (#/nova) e edição de uma tab salva (#/editar/<id>)
import {$,esc,attachGrip,instGlyph,INST_NOME,toast} from '../ui/dom.js';
import {parseFor,isTabLine,isDrumLine,detectInstrument} from '../core/parser.js';
import {detectKey} from '../core/teoria.js';
import {EX_NOTE_PT} from '../core/gerador.js';
import {DEMO_TAB} from '../dados/demo.js';
import * as store from '../dados/store.js';
import {detectTuning,tuningDiff} from '../core/afinacao.js';
import {tuningEditor} from '../ui/afinacao.js';

let draft='',forced=null,tun=null;   // tun: afinação da prévia {inst,tuning,capo,src,forced}   // forced: instrumento escolhido pela pessoa (senão, o detectado)

/* Linhas que parecem tab (têm hífens e barra) mas não foram entendidas. */
function suspicious(text){
  return text.replace(/\r/g,'').split('\n').filter(l=>(l.match(/-/g)||[]).length>=4&&/[|]/.test(l)&&!isTabLine(l)&&!isDrumLine(l));
}
function guessTitle(text){
  const l=text.replace(/\r/g,'').split('\n').map(s=>s.trim()).find(s=>s&&!isTabLine(s)&&!isDrumLine(s)&&!/^[-|:\s]+$/.test(s)&&!/^(tuning|afina|capo)/i.test(s)&&s.length<=60);
  return l||'Tab de '+new Date().toLocaleDateString('pt-BR');
}

export function render(view,id){
  const edit=id?store.getItem(id):null;
  if(id&&!edit){location.hash='#/tabs';return;}
  const keep={draft,forced,tun};                  // editar não mexe no rascunho da nova tab
  if(edit){
    const det=detectInstrument(edit.text).inst,inst=edit.inst||det;
    forced=inst===det?null:inst;
    tun=inst!=='bateria'&&edit.tuning?{inst,tuning:edit.tuning.slice(),capo:edit.capo||0,forced:false,src:'salva com a tab'}:null;
  }
  const back=edit?'#/tocar/'+encodeURIComponent(edit.id):'';
  view.innerHTML=`
  <div class="wrap page nova">
    ${edit?`<a class="crumb" href="${back}">← ${esc(edit.title)}</a>`:''}
    <p class="kicker">${edit?'Editar tab':'Nova tab'}</p>
    <h1 class="display-l">${edit?'Ajuste a tablatura':'Cole sua tablatura'}</h1>
    <div class="nova-grid">
      <div>
        <label class="sr-only" for="tab">Texto da tablatura</label>
        <textarea class="area" id="tab" spellcheck="false" wrap="off" placeholder="Cole aqui a tab em ASCII: guitarra (e B G D A E), baixo (G D A E, ou com B) ou bateria (HH, SD, BD...)&#10;&#10;e|-------5-7-----&#10;B|---5-8-----8---&#10;G|-5-----------7-&#10;D|---------------&#10;A|---------------&#10;E|---------------"></textarea>
        <div class="grip" id="grip" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Altura da caixa da tablatura" title="Arraste para aumentar ou diminuir"><span></span></div>
        <div class="row" style="margin-top:12px">
          <label class="btn">Abrir .txt<input type="file" id="file" accept=".txt,text/plain" hidden></label>
          ${edit?'':'<button class="btn" type="button" id="demo">Usar exemplo</button>'}
        </div>
      </div>
      <aside class="preview" aria-live="polite">
        <span class="label">Prévia</span>
        <div id="inst"></div>
        <div id="tun" class="tun-box" hidden></div>
        <ul class="checks" id="checks"></ul>
        <label class="field"><span class="label">Nome</span><input class="input" id="title" maxlength="80"></label>
        <button class="btn primary big wide" id="save" disabled>${edit?'Salvar alterações →':'Salvar e abrir →'}</button>
        ${edit?`<a class="btn wide" href="${back}">Cancelar</a>`:''}
        <p class="small muted" id="saveNote">${store.isCloud()?'A tab fica salva na sua conta.':'A tab fica salva só neste navegador.'}</p>
      </aside>
    </div>
  </div>`;
  const ta=$('#tab',view),title=$('#title',view),save=$('#save',view);
  let titleTouched=false,t=0;
  attachGrip(ta,$('#grip',view),'tabHeight');
  function check(keepTun){
    draft=ta.value;
    const det=detectInstrument(ta.value),inst=forced||det.inst;
    let r=parseFor(ta.value,inst);
    const strs=inst!=='bateria'&&r.steps.length>0;
    if(strs){                                     // afinação: descobre uma vez por texto/instrumento
      if(!tun||tun.inst!==inst||tun.tuning.length!==r.strings){
        const d=detectTuning(ta.value,inst,r.strings,r.labels);
        tun={inst,tuning:d.tuning,capo:d.capo,forced:false,
          src:(d.src?'detectada '+d.src:'a tab não indica outra')+(d.capoSrc?` · capo pelo texto "${d.capoSrc}"`:'')};
      }
      r=parseFor(ta.value,inst,{tuning:tun.tuning,capo:tun.capo});
    }
    const bad=inst==='bateria'?[]:suspicious(ta.value),empty=!ta.value.trim();
    const li=(ok,s)=>`<li class="${ok===true?'ok':ok===false?'bad':'info'}">${s}</li>`;
    const nome=inst==='baixo'?`Baixo de ${r.strings} cordas`:INST_NOME[inst];
    const quem=inst==='bateria'?(r.blocks[0]?r.blocks[0].pieces.filter(Boolean).join(' · '):''):'';                 // cordas: a afinação aparece logo abaixo
    $('#inst',view).innerHTML=empty?'':`<div class="inst-det">${instGlyph(inst,30)}<div><b>${nome}</b><span class="small muted">${forced?'escolhido por você':'detectado'}${quem?' · '+esc(quem):''}</span></div></div>
      <div class="seg inst-pick" role="group" aria-label="Instrumento" data-seg="instPick">${['guitarra','baixo','bateria'].map(k=>`<button type="button" data-v="${k}" aria-pressed="${inst===k}">${INST_NOME[k]}</button>`).join('')}</div>`;
    const pick=$('[data-seg="instPick"]',view);
    if(pick)pick.onclick=e=>{const b=e.target.closest('button[data-v]');if(!b)return;forced=b.dataset.v===det.inst?null:b.dataset.v;check();};
    const tb=$('#tun',view);tb.hidden=!strs;
    if(strs&&!keepTun)tuningEditor(tb,tun,()=>{check(true);});
    let h='';
    if(empty)h=li(null,'Cole uma tab em ASCII, abra um .txt ou use o exemplo.');
    else if(!r.steps.length)h=li(false,inst==='bateria'?'Não encontrei batidas. Use uma linha por peça, por exemplo <code>HH|x-x-x-x-|</code> e <code>SD|----o---|</code>.'
      :inst==='baixo'?'Não encontrei notas. Cada trecho precisa das 4 linhas (G D A E) ou 5 (com B), por exemplo <code>E|--5-7--|</code>.'
      :'Não encontrei notas. Cada trecho precisa das 6 linhas (e B G D A E), por exemplo <code>e|--5-7--|</code>.');
    else if(inst==='bateria'){
      const n=r.steps.reduce((s,x)=>s+x.notes.length,0),ph=r.phrases.length,hands=r.steps.some(s=>s.notes.some(x=>x.hand));
      h=li(true,`${r.staves} ${r.staves===1?'trecho':'trechos'} com ${r.blocks[0].pieces.filter(Boolean).length} peças`)+li(true,`${n} batidas em ${ph} ${ph===1?'compasso':'compassos'}`)+
        li(null,hands?'Mãos indicadas na tab (D/E)':'Mãos sugeridas pelo TabReader');
    }else{
      const n=r.steps.reduce((s,x)=>s+x.notes.length,0),ph=r.phrases,k=detectKey(r.steps);
      h=li(true,`${r.staves} ${r.staves===1?'trecho':'trechos'} de ${r.strings} linhas`)+li(true,`${n} notas em ${ph.length} ${ph.length===1?'frase':'frases'}`)+
        li(null,`Tom provável: ${EX_NOTE_PT[k.pc]} ${k.minor?'menor':'maior'}`)+(r.bars.length?li(null,`${r.bars.length} barras de compasso`):'');
      const d=tuningDiff(inst,tun.tuning,tun.capo);
      h+=d.length?d.map(x=>li(null,esc(x[0].toUpperCase()+x.slice(1)))).join(''):li(true,'Afinação padrão');
    }
    if(bad.length)h+=li(false,`${bad.length} ${bad.length===1?'linha parecida com tab não foi entendida':'linhas parecidas com tab não foram entendidas'}: <code>${esc(bad[0].slice(0,40))}</code>`);
    if(edit&&edit.done.length&&ta.value!==edit.text)h+=li(null,'Ao salvar, as frases marcadas como dominadas voltam a zero (o texto mudou).');
    $('#checks',view).innerHTML=h;
    save.disabled=!r.steps.length;
    if(!titleTouched)title.value=ta.value.trim()?guessTitle(ta.value):'';
  }
  ta.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>{if(!edit){forced=null;tun=null;}check();},120);});   // editar: mantém instrumento e afinação escolhidos
  title.addEventListener('input',()=>{titleTouched=true;});
  if(!edit)$('#demo',view).onclick=()=>{ta.value=DEMO_TAB;forced=null;tun=null;titleTouched=true;title.value='Exemplo do TabReader';check();};
  $('#file',view).onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const rd=new FileReader();rd.onload=()=>{ta.value=String(rd.result);forced=null;tun=null;titleTouched=true;title.value=f.name.replace(/\.txt$/i,'').slice(0,80);check();};rd.readAsText(f);
  };
  const submit=()=>{
    if(save.disabled)return;
    const inst=forced||detectInstrument(ta.value).inst,t=inst!=='bateria'&&tun&&tun.inst===inst?tun:null;
    const name=title.value.trim()||guessTitle(ta.value);
    if(edit){                                     // texto mudou: as frases podem ser outras, o progresso delas recomeça
      const changed=ta.value!==edit.text;
      store.updateItem(edit.id,{title:name.slice(0,80),text:ta.value,inst,key:null,tuning:t?t.tuning:null,capo:t?t.capo:0,
        ...(changed?{done:[],sec:null}:{})});
      store.save(true);location.hash=back;toast('Tab atualizada');return;
    }
    const it=store.addItem({title:name,text:ta.value,inst,...(t?{tuning:t.tuning,capo:t.capo}:{})});
    draft='';forced=null;tun=null;location.hash='#/tocar/'+encodeURIComponent(it.id);
  };
  save.onclick=submit;
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}});
  if(edit){ta.value=edit.text;titleTouched=true;title.value=edit.title;}else ta.value=draft;
  check();
  if(matchMedia('(pointer:fine)').matches)ta.focus({preventScroll:true});
  if(edit)return ()=>{({draft,forced,tun}=keep);};
}
