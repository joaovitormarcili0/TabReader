// TabReader · exercícios (#/exercicios)
import {$,esc,shapeSvg,segHtml,bindSeg} from '../ui/dom.js';
import {createNeck} from '../ui/braco.js';
import {EX_SCALES,EX_NOTE,EX_NOTE_PT,exPositions,exPosition,exDegree,makeExercise} from '../core/gerador.js';
import {rotinaDoDia,OBJETIVOS} from '../dados/rotinas.js';
import * as store from '../dados/store.js';
import {exQuery} from '../sessao.js';

const PAT={updown:'Subir e descer',seq3:'Sequência de 3',seq4:'Sequência de 4',thirds:'Terças',legato:'Ligados'};
const RHY={2:'colcheias',3:'tercinas',4:'semicolcheias'};
const posName=p=>p==='all'?'todas as posições':'posição '+(p+1);
let B={root:9,scale:'pentmin',pos:0,pattern:'seq3',npb:3,reps:2};   // "monte o seu"

export function render(view){
  const rot=rotinaDoDia(),rs=store.routineState(rot.id);
  const curStep=rot.steps.findIndex((_,i)=>!rs.done.includes(i));
  const MODES=['ionian','dorian','phrygian','lydian','mixolydian','aeolian','locrian'];
  view.innerHTML=`
  <div class="wrap page exs">
    <p class="kicker">Prática guiada</p>
    <h1 class="display-l">Exercícios</h1>
    <p class="muted" style="margin-top:8px">Escalas, técnica e velocidade, gerados no tom que você quiser.</p>

    <section class="routine inverse" aria-label="Rotina de hoje">
      <div class="r-head"><span class="kicker">Rotina de hoje · ${rot.steps.reduce((s,x)=>s+x.min,0)} min</span>
        <h2 class="title">${esc(rot.title)}</h2>
        <p class="meta small">${rot.steps.length} exercícios · ${rs.done.length} de ${rot.steps.length} feitos${rs.streak?` · sequência de ${rs.streak} ${rs.streak===1?'dia':'dias'}`:''}</p></div>
      <ol class="r-steps">${rot.steps.map((s,i)=>`<li class="${rs.done.includes(i)?'done':i===curStep?'cur':''}">
        <span class="n">${String(i+1).padStart(2,'0')} · ${s.min} MIN</span><b>${PAT[s.p.pattern]}</b>
        <small>${posName(s.p.pos)} · ${RHY[s.p.npb]}</small><span class="t">${rs.done.includes(i)?'✓ feito':'meta '+s.target+' BPM'}</span></li>`).join('')}</ol>
      ${curStep>=0?`<a class="btn primary big" href="#/${exQuery(rot.steps[curStep].p,{rot:curStep})}">▶ ${rs.done.length?'Continuar':'Começar'} rotina</a>`
        :'<span class="r-ok">✓ Rotina de hoje completa</span>'}
    </section>

    <div class="sec-h"><h2 class="title">Por objetivo</h2><span>Seu melhor tempo aparece em verde</span></div>
    <div class="goals">${OBJETIVOS.map(g=>`<div class="goal">
      ${shapeSvg(g.shape,56,g.color)}<h3 class="heading">${g.title}</h3><p class="small muted">${g.text}</p>
      <ul>${g.items.map(it=>{
        if(it.soon)return `<li class="soon"><span>${it.t}</span><em>em breve</em></li>`;
        const best=store.exProgress(store.exSig(it.p)).best;
        return `<li><a href="#/${exQuery(it.p,it.prog?{prog:1}:{})}"><span>${it.t}</span><em class="${best?'best':''}">${best?best+' BPM':'—'}</em></a></li>`;
      }).join('')}</ul></div>`).join('')}</div>

    <div class="sec-h"><h2 class="title">Monte o seu</h2><span>Gera uma tab e abre na sala de prática</span></div>
    <div class="builder">
      <div class="b-form">
        <div class="field"><span class="label">Tom</span>${segHtml('root',EX_NOTE.map((n,i)=>[i,n]),B.root,'Tom').replace('class="seg"','class="seg keys"')}</div>
        <div class="field"><span class="label">Escala</span>
          <div class="row">${segHtml('scale',[['pentmin','Pentatônica menor'],['pentmaj','Pent. maior'],['blues','Blues']],MODES.includes(B.scale)?'':B.scale,'Escala')}
          <label class="sr-only" for="mode">Maior e modos</label>
          <select class="select" id="mode"><option value="">Maior / modos…</option>${MODES.map(m=>`<option value="${m}" ${B.scale===m?'selected':''}>${EX_SCALES[m].name[0].toUpperCase()+EX_SCALES[m].name.slice(1)}</option>`).join('')}</select></div></div>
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
    </div>
  </div>`;

  const neck=createNeck($('#pvNeck',view));
  function draw(){
    const sc=EX_SCALES[B.scale],N=exPositions(B.scale);
    if(B.pos!=='all'&&B.pos>=N)B.pos=0;
    $('#pvT',view).textContent=EX_NOTE_PT[B.root]+' '+sc.name;
    $('#pvN',view).innerHTML=sc.iv.map((x,i)=>{const pc=(x+B.root)%12;return `<span class="${i?'':'ton'}">${EX_NOTE[pc]} (${exDegree(pc,B.root,B.scale)})</span>`;}).join(' · ');
    $('#posSeg',view).innerHTML=segHtml('pos',[...Array(N).keys()].map(i=>[i,String(i+1)]).concat([['all','Todas']]),B.pos,'Posição');
    bindSeg($('#posSeg',view),'pos',v=>{B.pos=v==='all'?'all':+v;draw();});
    const notes=(B.pos==='all'?[...Array(N).keys()]:[B.pos]).flatMap(p=>exPosition(B.root,B.scale,p));
    neck.build({notes,label:'degree',key:B.root,scale:B.scale,showTonic:true,scalePcs:null,range:B.pos==='all'?'full':'fit',ghost:true,exercise:B.pos!=='all'});
    const ex=makeExercise(B),count=ex.text.split('\n\n').length;
    const total=ex.text.split('\n\n').reduce((s,b)=>s+(b.match(/\d+/g)||[]).length,0);
    const secs=Math.round(total/B.npb*60/80);
    $('#pvS',view).textContent=`Tônica em vermelho · ${total} notas · ${count} ${count===1?'trecho':'trechos'} · ~${secs<90?secs+' s':Math.round(secs/60)+' min'} a 80 BPM`;
    $('#gen',view).href='#/'+exQuery(B);
  }
  bindSeg(view,'root',v=>{B.root=+v;draw();});
  bindSeg(view,'scale',v=>{B.scale=v;$('#mode',view).value='';draw();});
  $('#mode',view).onchange=e=>{if(!e.target.value)return;B.scale=e.target.value;view.querySelectorAll('[data-seg="scale"] button').forEach(b=>b.setAttribute('aria-pressed','false'));draw();};
  bindSeg(view,'pattern',v=>{B.pattern=v;draw();});
  bindSeg(view,'npb',v=>{B.npb=+v;draw();});
  bindSeg(view,'reps',v=>{B.reps=+v;draw();});
  draw();
}
