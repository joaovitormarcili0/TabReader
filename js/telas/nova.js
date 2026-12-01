// TabReader · nova tab com prévia (#/nova)
import {$,esc,attachGrip} from '../ui/dom.js';
import {parseTab,findPhrases,isTabLine} from '../core/parser.js';
import {detectKey} from '../core/teoria.js';
import {EX_NOTE_PT} from '../core/gerador.js';
import {DEMO_TAB} from '../dados/demo.js';
import * as store from '../dados/store.js';

let draft='';

/* Linhas que parecem tab (têm hífens e barra) mas não foram entendidas. */
function suspicious(text){
  return text.replace(/\r/g,'').split('\n').filter(l=>(l.match(/-/g)||[]).length>=4&&/[|]/.test(l)&&!isTabLine(l));
}
function guessTitle(text){
  const l=text.replace(/\r/g,'').split('\n').map(s=>s.trim()).find(s=>s&&!isTabLine(s)&&!/^[-|:\s]+$/.test(s)&&s.length<=60);
  return l||'Tab de '+new Date().toLocaleDateString('pt-BR');
}

export function render(view){
  view.innerHTML=`
  <div class="wrap page nova">
    <p class="kicker">Nova tab</p>
    <h1 class="display-l">Cole sua tablatura</h1>
    <div class="nova-grid">
      <div>
        <label class="sr-only" for="tab">Texto da tablatura</label>
        <textarea class="area" id="tab" spellcheck="false" wrap="off" placeholder="Cole aqui a tab em ASCII (6 linhas: e B G D A E)&#10;&#10;e|-------5-7-----&#10;B|---5-8-----8---&#10;G|-5-----------7-&#10;D|---------------&#10;A|---------------&#10;E|---------------"></textarea>
        <div class="grip" id="grip" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Altura da caixa da tablatura" title="Arraste para aumentar ou diminuir"><span></span></div>
        <div class="row" style="margin-top:12px">
          <label class="btn">Abrir .txt<input type="file" id="file" accept=".txt,text/plain" hidden></label>
          <button class="btn" type="button" id="demo">Usar exemplo</button>
        </div>
      </div>
      <aside class="preview" aria-live="polite">
        <span class="label">Prévia</span>
        <ul class="checks" id="checks"></ul>
        <label class="field"><span class="label">Nome</span><input class="input" id="title" maxlength="80"></label>
        <button class="btn primary big wide" id="save" disabled>Salvar e abrir →</button>
        <p class="small muted">A tab fica salva só neste navegador.</p>
      </aside>
    </div>
  </div>`;
  const ta=$('#tab',view),title=$('#title',view),save=$('#save',view);
  let titleTouched=false,t=0;
  attachGrip(ta,$('#grip',view),'tabHeight');
  function check(){
    draft=ta.value;
    const r=parseTab(ta.value),bad=suspicious(ta.value);
    const li=(ok,s)=>`<li class="${ok===true?'ok':ok===false?'bad':'info'}">${s}</li>`;
    let h='';
    if(!ta.value.trim())h=li(null,'Cole uma tab em ASCII, abra um .txt ou use o exemplo.');
    else if(!r.steps.length)h=li(false,'Não encontrei notas. Cada trecho precisa das 6 linhas (e B G D A E), por exemplo <code>e|--5-7--|</code>.');
    else{
      const n=r.steps.reduce((s,x)=>s+x.notes.length,0),ph=findPhrases(r.steps,r.bars,r.staveStarts),k=detectKey(r.steps);
      h=li(true,`${r.staves} ${r.staves===1?'trecho':'trechos'} de 6 linhas`)+li(true,`${n} notas em ${ph.length} ${ph.length===1?'frase':'frases'}`)+
        li(null,`Tom provável: ${EX_NOTE_PT[k.pc]} ${k.minor?'menor':'maior'}`)+(r.bars.length?li(null,`${r.bars.length} barras de compasso`):'');
    }
    if(bad.length)h+=li(false,`${bad.length} ${bad.length===1?'linha parecida com tab não foi entendida':'linhas parecidas com tab não foram entendidas'}: <code>${esc(bad[0].slice(0,40))}</code>`);
    $('#checks',view).innerHTML=h;
    save.disabled=!r.steps.length;
    if(!titleTouched)title.value=ta.value.trim()?guessTitle(ta.value):'';
  }
  ta.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(check,120);});
  title.addEventListener('input',()=>{titleTouched=true;});
  $('#demo',view).onclick=()=>{ta.value=DEMO_TAB;titleTouched=true;title.value='Exemplo do TabReader';check();};
  $('#file',view).onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const rd=new FileReader();rd.onload=()=>{ta.value=String(rd.result);titleTouched=true;title.value=f.name.replace(/\.txt$/i,'').slice(0,80);check();};rd.readAsText(f);
  };
  const submit=()=>{
    if(save.disabled)return;
    const it=store.addItem({title:title.value.trim()||guessTitle(ta.value),text:ta.value});
    draft='';location.hash='#/tocar/'+encodeURIComponent(it.id);
  };
  save.onclick=submit;
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();submit();}});
  ta.value=draft;check();
  if(matchMedia('(pointer:fine)').matches)ta.focus({preventScroll:true});
}
