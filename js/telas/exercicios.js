// TabReader · exercícios (#/exercicios) — guitarra, baixo e bateria
import {$,esc,shapeSvg,segHtml,bindSeg,instGlyph,INST_NOME} from '../ui/dom.js';
import {createNeck} from '../ui/braco.js';
import {EX_SCALES,EX_NOTE,EX_NOTE_PT,exPositions,exPosition,exDegree,makeExercise} from '../core/gerador.js';
import {BX_KINDS,BX_RHYTHMS,bxNotes,makeBassExercise} from '../core/baixo.js';
import {DR_EX,DR_GROUPS} from '../core/bateria.js';
import {BASS_SNAME,BASS_TUNING} from '../core/teoria.js';
import {rotinaDoDia,objetivosDe} from '../dados/rotinas.js';
import * as store from '../dados/store.js';
import {exQuery} from '../sessao.js';

const PAT={updown:'Subir e descer',seq3:'Sequência de 3',seq4:'Sequência de 4',thirds:'Terças',legato:'Ligados'};
const RHY={2:'colcheias',3:'tercinas',4:'semicolcheias'};
const posName=p=>p==='all'?'todas as posições':'posição '+(p+1);
const cap=s=>s[0].toUpperCase()+s.slice(1);
let B={root:9,scale:'pentmin',pos:0,pattern:'seq3',npb:3,reps:2};   // "monte o seu" (guitarra)
let BB={root:9,kind:'raizquinta',npb:1,reps:2};                      // "monte o seu" (baixo)

/* Nome e detalhe de um passo da rotina, por instrumento. */
function stepText(p){
  if(p.i==='baixo')return [cap(BX_KINDS[p.kind].name),EX_NOTE_PT[p.root]+' · '+BX_RHYTHMS[p.npb]];
  if(p.i==='bateria'){const e=DR_EX[p.k];return [e.name,DR_GROUPS[e.group].toLowerCase()];}
  return [PAT[p.pattern],posName(p.pos)+' · '+RHY[p.npb]];
}

export function render(view){
  const S=store.settings(),inst=S.exInst||'guitarra';
  const rot=rotinaDoDia(inst),rs=store.routineState(rot.id);
  const curStep=rot.steps.findIndex((_,i)=>!rs.done.includes(i));
  const SUB={guitarra:'Escalas, técnica e velocidade, gerados no tom que você quiser.',
    baixo:'Linhas, arpejos e escalas no baixo de 4 cordas, no tom que você quiser.',
    bateria:'Rudimentos, grooves e viradas, com as mãos indicadas.'}[inst];
  view.innerHTML=`
  <div class="wrap page exs">
    <p class="kicker">Prática guiada</p>
    <h1 class="display-l">Exercícios</h1>
    <div class="seg inst-seg" role="group" aria-label="Instrumento" data-seg="inst">${['guitarra','baixo','bateria'].map(k=>
      `<button type="button" data-v="${k}" aria-pressed="${inst===k}">${instGlyph(k,18)}${INST_NOME[k]}</button>`).join('')}</div>
    <p class="muted" style="margin-top:12px">${SUB}</p>

    <section class="routine inverse" aria-label="Rotina de hoje">
      <div class="r-head"><span class="kicker">Rotina de hoje · ${rot.steps.reduce((s,x)=>s+x.min,0)} min</span>
        <h2 class="title">${esc(rot.title)}</h2>
        <p class="meta small">${rot.steps.length} exercícios · ${rs.done.length} de ${rot.steps.length} feitos${rs.streak?` · sequência de ${rs.streak} ${rs.streak===1?'dia':'dias'}`:''}</p></div>
      <ol class="r-steps">${rot.steps.map((s,i)=>{const [t,d]=stepText(s.p);return `<li class="${rs.done.includes(i)?'done':i===curStep?'cur':''}">
        <span class="n">${String(i+1).padStart(2,'0')} · ${s.min} MIN</span><b>${esc(t)}</b>
        <small>${esc(d)}</small><span class="t">${rs.done.includes(i)?'✓ feito':'meta '+s.target+' BPM'}</span></li>`;}).join('')}</ol>
      ${curStep>=0?`<a class="btn primary big" href="#/${exQuery(rot.steps[curStep].p,{rot:curStep})}">▶ ${rs.done.length?'Continuar':'Começar'} rotina</a>`
        :'<span class="r-ok">✓ Rotina de hoje completa</span>'}
    </section>

    <div class="sec-h"><h2 class="title">Por objetivo</h2><span>Seu melhor tempo aparece em verde</span></div>
    <div class="goals">${objetivosDe(inst).map(g=>`<div class="goal">
      ${shapeSvg(g.shape,56,g.color)}<h3 class="heading">${g.title}</h3><p class="small muted">${g.text}</p>
      <ul>${g.items.map(it=>{
        if(it.soon)return `<li class="soon"><span>${it.t}</span><em>em breve</em></li>`;
        const best=store.exProgress(store.exSig(it.p)).best;
        return `<li><a href="#/${exQuery(it.p,it.prog?{prog:1}:{})}"><span>${it.t}</span><em class="${best?'best':''}">${best?best+' BPM':'—'}</em></a></li>`;
      }).join('')}</ul></div>`).join('')}</div>
    <div id="builder"></div>
  </div>`;
  bindSeg(view,'inst',v=>{store.setSetting('exInst',v);render(view);});
  if(inst==='guitarra')guitarBuilder($('#builder',view));
  else if(inst==='baixo')bassBuilder($('#builder',view));
}

function guitarBuilder(box){
  const MODES=['ionian','dorian','phrygian','lydian','mixolydian','aeolian','locrian'];
  box.innerHTML=`
    <div class="sec-h"><h2 class="title">Monte o seu</h2><span>Gera uma tab e abre na sala de prática</span></div>
    <div class="builder">
      <div class="b-form">
        <div class="field"><span class="label">Tom</span>${segHtml('root',EX_NOTE.map((n,i)=>[i,n]),B.root,'Tom').replace('class="seg"','class="seg keys"')}</div>
        <div class="field"><span class="label">Escala</span>
          <div class="row">${segHtml('scale',[['pentmin','Pentatônica menor'],['pentmaj','Pent. maior'],['blues','Blues']],MODES.includes(B.scale)?'':B.scale,'Escala')}
          <label class="sr-only" for="mode">Maior e modos</label>
          <select class="select" id="mode"><option value="">Maior / modos…</option>${MODES.map(m=>`<option value="${m}" ${B.scale===m?'selected':''}>${cap(EX_SCALES[m].name)}</option>`).join('')}</select></div></div>
        <div class="field"><span class="label">Padrão</span>${segHtml('pattern',Object.entries(PAT),B.pattern,'Padrão')}</div>
        <div class="row b-two">
          <div class="field"><span class="label">Ritmo</span>${segHtml('npb',[['2','Colcheias'],['3','Tercinas'],['4','Semicolcheias']],B.npb,'Ritmo')}</div>
          <div class="field"><span class="label">Repetições</span>${segHtml('reps',[['1','1'],['2','2'],['4','4']],B.reps,'Repetições')}</div>
        </div>
      </div>
      <div class="b-prev">
        <p class="heading" id="pvT"></p>
        <p class="small" id="pvN"></p>
        <div class="field"><span class="label">Posição</span><div id="posSeg"></div></div>
        <svg class="neck mini" id="pvNeck" role="img" aria-label="Prévia da posição no braço"></svg>
        <p class="small muted" id="pvS"></p>
        <a class="btn primary big wide" id="gen" href="#">Gerar e praticar →</a>
      </div>
    </div>`;
  const neck=createNeck($('#pvNeck',box));
  function draw(){
    const sc=EX_SCALES[B.scale],N=exPositions(B.scale);
    if(B.pos!=='all'&&B.pos>=N)B.pos=0;
    $('#pvT',box).textContent=EX_NOTE_PT[B.root]+' '+sc.name;
    $('#pvN',box).innerHTML=sc.iv.map((x,i)=>{const pc=(x+B.root)%12;return `<span class="${i?'':'ton'}">${EX_NOTE[pc]} (${exDegree(pc,B.root,B.scale)})</span>`;}).join(' · ');
    $('#posSeg',box).innerHTML=segHtml('pos',[...Array(N).keys()].map(i=>[i,String(i+1)]).concat([['all','Todas']]),B.pos,'Posição');
    bindSeg($('#posSeg',box),'pos',v=>{B.pos=v==='all'?'all':+v;draw();});
    const notes=(B.pos==='all'?[...Array(N).keys()]:[B.pos]).flatMap(p=>exPosition(B.root,B.scale,p));
    neck.build({notes,label:'degree',key:B.root,scale:B.scale,showTonic:true,scalePcs:null,range:B.pos==='all'?'full':'fit',ghost:true,exercise:B.pos!=='all'});
    const ex=makeExercise(B),count=ex.text.split('\n\n').length;
    const total=ex.text.split('\n\n').reduce((s,b)=>s+(b.match(/\d+/g)||[]).length,0);
    const secs=Math.round(total/B.npb*60/80);
    $('#pvS',box).textContent=`Tônica em vermelho · ${total} notas · ${count} ${count===1?'trecho':'trechos'} · ~${secs<90?secs+' s':Math.round(secs/60)+' min'} a 80 BPM`;
    $('#gen',box).href='#/'+exQuery(B);
  }
  bindSeg(box,'root',v=>{B.root=+v;draw();});
  bindSeg(box,'scale',v=>{B.scale=v;$('#mode',box).value='';draw();});
  $('#mode',box).onchange=e=>{if(!e.target.value)return;B.scale=e.target.value;box.querySelectorAll('[data-seg="scale"] button').forEach(b=>b.setAttribute('aria-pressed','false'));draw();};
  bindSeg(box,'pattern',v=>{B.pattern=v;draw();});
  bindSeg(box,'npb',v=>{B.npb=+v;draw();});
  bindSeg(box,'reps',v=>{B.reps=+v;draw();});
  draw();
}

function bassBuilder(box){
  box.innerHTML=`
    <div class="sec-h"><h2 class="title">Monte o seu</h2><span>Gera uma tab de baixo e abre na sala de prática</span></div>
    <div class="builder">
      <div class="b-form">
        <div class="field"><span class="label">Tom</span>${segHtml('root',EX_NOTE.map((n,i)=>[i,n]),BB.root,'Tom').replace('class="seg"','class="seg keys"')}</div>
        <div class="field"><span class="label">Exercício</span>${segHtml('kind',Object.entries(BX_KINDS).map(([k,v])=>[k,cap(v.name)]),BB.kind,'Exercício')}</div>
        <div class="row b-two">
          <div class="field"><span class="label">Ritmo</span>${segHtml('npb',[['1','Semínimas'],['2','Colcheias']],BB.npb,'Ritmo')}</div>
          <div class="field"><span class="label">Repetições</span>${segHtml('reps',[['1','1'],['2','2'],['4','4']],BB.reps,'Repetições')}</div>
        </div>
      </div>
      <div class="b-prev">
        <p class="heading" id="pvT"></p>
        <p class="small" id="pvN"></p>
        <svg class="neck mini" id="pvNeck" role="img" aria-label="Prévia no braço do baixo"></svg>
        <p class="small muted" id="pvS"></p>
        <a class="btn primary big wide" id="gen" href="#">Gerar e praticar →</a>
      </div>
    </div>`;
  const neck=createNeck($('#pvNeck',box));
  function draw(){
    const K=BX_KINDS[BB.kind],notes=bxNotes(BB.root,BB.kind),ex=makeBassExercise(BB);
    $('#pvT',box).textContent=EX_NOTE_PT[BB.root]+' · '+K.name;
    $('#pvN',box).innerHTML=K.prog?'I – IV – V – I · um compasso por acorde':ex.notes.split(' ').map((n,i)=>`<span class="${i?'':'ton'}">${n}</span>`).join(' · ');
    neck.build({notes,label:'degree',key:BB.root,scale:null,showTonic:true,scalePcs:null,range:'fit',ghost:true,exercise:true,
      snames:BASS_SNAME[4],tuning:BASS_TUNING[4]});
    const total=ex.seq.length,secs=Math.round(total/BB.npb*60/80);
    $('#pvS',box).textContent=`Tônica em vermelho · ${total} notas · ~${secs<90?secs+' s':Math.round(secs/60)+' min'} a 80 BPM`;
    $('#gen',box).href='#/'+exQuery({i:'baixo',...BB});
  }
  bindSeg(box,'root',v=>{BB.root=+v;draw();});
  bindSeg(box,'kind',v=>{BB.kind=v;draw();});
  bindSeg(box,'npb',v=>{BB.npb=+v;draw();});
  bindSeg(box,'reps',v=>{BB.reps=+v;draw();});
  draw();
}
