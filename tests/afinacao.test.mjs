import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseFor} from '../js/core/parser.js';
import {detectTuning,tuningName,tuningDiff,stringNames,isStandard,AFINACOES,presetOf} from '../js/core/afinacao.js';
import {detectKey} from '../js/core/teoria.js';
import {DEMO_TAB} from '../js/dados/demo.js';

const six=(labels,rows)=>labels.map((l,i)=>l+'|'+rows[i]+'|').join('\n');
const E='----------------';
const det=t=>{const p=parseFor(t);return {p,d:detectTuning(t,p.inst,p.strings,p.labels)};};

test('padrão quando a tab não diz nada', ()=>{
  const {p,d}=det(DEMO_TAB);
  assert.ok(isStandard('guitarra',d.tuning));assert.equal(d.capo,0);
  assert.equal(parseFor(DEMO_TAB,'guitarra',d).steps[0].notes[0].midi,p.steps[0].notes[0].midi);
});

test('Drop D pelos nomes das linhas: só a 6ª muda e as notas soam um tom abaixo nela', ()=>{
  const t=six(['e','B','G','D','A','D'],[E,E,E,E,E,'0-3-5-----------']);
  const {d}=det(t);
  assert.equal(tuningName('guitarra',d.tuning),'Drop D');
  assert.deepEqual(tuningDiff('guitarra',d.tuning,0),['6ª corda E → D']);
  assert.match(d.src,/nomes das linhas/);
  const r=parseFor(t,'guitarra',d);
  assert.deepEqual(r.steps.map(s=>s.notes[0].midi),[38,41,43]);
  assert.deepEqual(stringNames('guitarra',d.tuning),['e','B','G','D','A','D']);
});

test('texto: "Tuning: Eb Ab Db Gb Bb Eb", "Drop C", "meio tom abaixo", DADGAD', ()=>{
  const body=six(['e','B','G','D','A','E'],['5-------'+E.slice(8),E,E,E,E,E]);
  assert.equal(tuningName('guitarra',det('Tuning: Eb Ab Db Gb Bb Eb\n'+body).d.tuning),'Meio tom abaixo');
  assert.equal(tuningName('guitarra',det('Afinação: meio tom abaixo\n'+body).d.tuning),'Meio tom abaixo');
  assert.equal(tuningName('guitarra',det('Drop C\n'+body).d.tuning),'Drop C');
  assert.equal(tuningName('guitarra',det('Afinação: DADGAD\n'+body).d.tuning),'DADGAD');
  assert.deepEqual(tuningDiff('guitarra',det('Half step down\n'+body).d.tuning,0),['todas as cordas meio tom abaixo']);
});

test('capotraste: casas da tab contam a partir dele', ()=>{
  const t='Capo 2\n'+six(['e','B','G','D','A','E'],['0'+E.slice(1),E,E,E,E,E]);
  const {d}=det(t);
  assert.equal(d.capo,2);
  assert.equal(parseFor(t,'guitarra',d).steps[0].notes[0].midi,66);   // E4 + 2 = F#4
  assert.ok(tuningDiff('guitarra',d.tuning,2).includes('capotraste na casa 2'));
});

test('baixo: Drop D pelo texto e 5 cordas padrão', ()=>{
  const b='Drop D\nG|'+E+'|\nD|'+E+'|\nA|'+E+'|\nD|0'+E.slice(1)+'|';
  const {d}=det(b);
  assert.equal(tuningName('baixo',d.tuning),'Drop D');
  assert.equal(parseFor(b,'baixo',d).steps[0].notes[0].midi,26);
  const b5='G|'+E+'|\nD|'+E+'|\nA|'+E+'|\nE|'+E+'|\nB|0'+E.slice(1)+'|';
  assert.ok(isStandard('baixo',det(b5).d.tuning));
});

test('afinação muda o tom provável, não as casas', ()=>{
  const riff=six(['e','B','G','D','A','E'],[E,E,E,E,'--3-5-3-0-------','0-------3-0-----']);
  const a=parseFor(riff,'guitarra'),b=parseFor(riff,'guitarra',{tuning:AFINACOES.guitarra.find(x=>x.id==='umtom').t,capo:0});
  assert.deepEqual(a.steps.map(s=>s.notes[0].fret),b.steps.map(s=>s.notes[0].fret));
  assert.equal((detectKey(a.steps).pc-detectKey(b.steps).pc+12)%12,2);
  assert.ok(AFINACOES.guitarra.every(x=>presetOf('guitarra',x.t)===x));
});
