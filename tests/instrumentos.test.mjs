import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseFor,detectInstrument,limbsOf,parseTab} from '../js/core/parser.js';
import {DEMO_TAB} from '../js/dados/demo.js';
import {BX_KINDS,bxNotes,makeBassExercise} from '../js/core/baixo.js';
import {DR_EX,makeDrumExercise} from '../js/core/bateria.js';
import {drumSample,DRUM_SOUNDS} from '../js/audio/bateria.js';
import {detectKey} from '../js/core/teoria.js';

const BASS5=`G|----------------|----------7-----|
D|----------7-----|------7-------7-|
A|------7---5-----|----------------|
E|--5---------8---|--5-------------|
B|5---------------|----------------|`;
const GROOVE=`CC|x---------------|----------------|
HH|--x-x-x-x-x-x-x-|x-x-x-x---------|
SD|----o-----g-o---|----O---------oo|
BD|o-------o-o-----|o-------o-------|
  |----------------|--------------DE|`;

test('detecta o instrumento pelas linhas', ()=>{
  assert.deepEqual(detectInstrument(DEMO_TAB),{inst:'guitarra',strings:6});
  assert.deepEqual(detectInstrument(BASS5),{inst:'baixo',strings:5});
  assert.deepEqual(detectInstrument(BASS5.split('\n').slice(0,4).join('\n')),{inst:'baixo',strings:4});
  assert.equal(detectInstrument(GROOVE).inst,'bateria');
  assert.equal(detectInstrument('H |x-x-x-x-|\nS |----o---|\nB |o-------|').inst,'bateria');
  assert.equal(detectInstrument('texto qualquer').inst,'guitarra');
});

test('baixo de 5 cordas: notas, alturas (B grave = 23) e tom', ()=>{
  const r=parseFor(BASS5);
  assert.equal(r.strings,5);assert.deepEqual(r.snames,['G','D','A','E','B']);
  assert.equal(r.steps.length,9);
  assert.deepEqual(r.steps.map(s=>s.notes[0].midi),[28,33,40,45,36,33,45,50,45]);
  assert.equal(r.bars.length,2);
  assert.equal(detectKey(r.steps).pc,9);                      // Lá
  assert.equal(parseTab(DEMO_TAB).steps.length,19);           // guitarra continua igual
});

test('bateria: ritmo exato sem as barras, compassos, mãos e membros', ()=>{
  const r=parseFor(GROOVE);
  assert.equal(r.inst,'bateria');
  assert.equal(r.len,32);                                     // 2 compassos de 16 semicolcheias
  assert.deepEqual(r.steps.slice(0,4).map(s=>s.gcol),[0,2,4,6]);
  assert.deepEqual(r.steps[0].notes.map(n=>n.piece),['CC','BD']);
  assert.equal(r.phrases.length,2);
  const g=r.steps.find(s=>s.gcol===10).notes.find(n=>n.piece==='SD');
  assert.equal(g.type,'g');                                   // nota fantasma
  assert.ok(r.steps.find(s=>s.gcol===20).notes.find(n=>n.piece==='SD').accent);
  const last=r.steps.at(-1);
  assert.equal(last.notes[0].hand,'E');                       // linha de mãos
  assert.deepEqual(limbsOf(r.steps[2].notes),['MD','ME']);     // chimbal + caixa
  assert.deepEqual(limbsOf(r.steps[0].notes),['MD','PD']);     // prato + bumbo
  assert.equal(GROOVE.split('\n')[0][r.steps[0].cc],'x');     // cursor no caractere certo
});

test('exercícios de baixo: todas as combinações relidas iguais, casas no braço', ()=>{
  let n=0;
  for(let root=0;root<12;root++)for(const kind of Object.keys(BX_KINDS))for(const npb of [1,2]){
    n++;
    const tag=`${root}/${kind}/${npb}`;
    const ex=makeBassExercise({root,kind,npb,reps:1}),want=bxNotes(root,kind);
    const r=parseFor(ex.text,'baixo');
    assert.equal(r.strings,4,tag);
    assert.equal(r.steps.length,want.length,tag+' contagem');
    r.steps.forEach((s,i)=>{
      assert.equal(s.notes.length,1,tag);
      assert.equal(s.notes[0].midi,want[i].midi,tag+' nota '+i);
      assert.ok(want[i].fret>=0&&want[i].fret<=15,tag+' casa '+want[i].fret);
      if(i)assert.equal(s.gcol-r.steps[i-1].gcol,3,tag+' espaçamento');
    });
    assert.equal(want[0].midi%12,root,tag+' começa na tônica');
  }
  assert.equal(n,192);
});

test('exercícios de bateria: todos leem como bateria, com 16 colunas por compasso', ()=>{
  for(const k of Object.keys(DR_EX)){
    const ex=makeDrumExercise({k,reps:2}),r=parseFor(ex.text);
    assert.equal(r.inst,'bateria',k);
    assert.equal(r.len,16*DR_EX[k].bars.length*2,k);
    assert.ok(r.steps.length>0,k);
  }
  const p=parseFor(makeDrumExercise({k:'paradiddle',reps:1}).text);
  assert.equal(p.steps.map(s=>s.notes.find(n=>n.piece==='SD').hand).join(''),'DEDDEDEEDEDDEDEE');
});

test('sons da bateria: amostras finitas e sem estouro', ()=>{
  let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(const p of DRUM_SOUNDS){
    const d=drumSample(p,48000,rnd);let pk=0;
    for(const v of d){assert.ok(Number.isFinite(v),p);pk=Math.max(pk,Math.abs(v));}
    assert.ok(pk>0.2&&pk<=1,p+' pico '+pk);
  }
});
