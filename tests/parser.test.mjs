import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTab,isTabLine,findPhrases,measureOf} from '../js/core/parser.js';
import {DEMO_TAB} from '../js/dados/demo.js';
import {detectKey} from '../js/core/teoria.js';

const tab=rows=>rows.join('\n');
const EMPTY='----------------';

test('tab de exemplo: 2 trechos, 19 passos', ()=>{
  const r=parseTab(DEMO_TAB);
  assert.equal(r.staves,2);
  assert.equal(r.steps.length,19);
  assert.equal(r.blocks.length,2);
  assert.equal(r.blocks[0].lines.length,6);
});

test('técnicas: bend, release, pull-off, slide e vibrato', ()=>{
  const n=parseTab(DEMO_TAB).steps.flatMap(s=>s.notes);
  const f=(s,fret)=>n.find(x=>x.string===s&&x.fret===fret);
  assert.equal(f(0,10).bendTo,12);                         // 10b12
  const rel=n.find(x=>x.fret===12&&x.relTo===12);          // 12b14r12
  assert.equal(rel.bendTo,14);
  assert.deepEqual([f(2,7).tech,f(2,7).from],['p',9]);     // 9p7
  assert.deepEqual([f(3,9).tech,f(3,9).from],['s',7]);     // 7/9
  assert.ok(n.some(x=>x.string===4&&x.fret===9&&x.vib));   // 9~
});

test('casas de dois dígitos, barra entre notas e acorde na mesma coluna', ()=>{
  const r=parseTab(tab(['e|--12--|-15--|','B|--12--|-----|','G|--13--|-----|','D|------|-----|','A|------|-----|','E|------|-----|']));
  assert.equal(r.steps.length,2);
  assert.deepEqual(r.steps[0].notes.map(x=>x.fret),[12,12,13]);
  assert.equal(r.steps[1].notes[0].fret,15);
  assert.equal(r.bars.length,2);
});

test('texto comum e baixo de 4 cordas são ignorados', ()=>{
  assert.equal(parseTab('Verse\nEm G D\nqualquer texto').steps.length,0);
  assert.equal(parseTab(tab(['G|--5--7----|','D|----------|','A|----------|','E|----------|'])).steps.length,0);
  assert.equal(isTabLine('e|--5-7-----|'),true);
  assert.equal(isTabLine('Em G D'),false);
});

test('blocos guardam o texto e o prefixo de cada linha (cursor na tab)', ()=>{
  const r=parseTab(tab(['e|--5--|','B|-----|','G|-----|','D|-----|','A|-----|','E|-----|']));
  assert.equal(r.blocks[0].prefix[0],2);                   // "e|"
  assert.equal(r.blocks[0].lines[0],'e|--5--|');
  const s=r.steps[0];
  assert.equal(r.blocks[0].lines[0][s.gcol-r.blocks[0].offset+r.blocks[0].prefix[0]],'5');
});

test('frases: uma por compasso num solo com pausas', ()=>{
  const st='e|--5-7-8-7-5-----|-8-10-12-10-8---|----------------|--5-7-8-10------|\nB|'+EMPTY+'|'+EMPTY+'|-8-6-5-6-8-5---|'+EMPTY+'|\nG|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|\nD|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|\nA|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|\nE|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|'+EMPTY+'|';
  const r=parseTab(st);
  const p=findPhrases(r.steps,r.bars,r.staveStarts);
  assert.equal(p.length,4);
  assert.deepEqual(p.map(s=>measureOf(r.steps[s.a].gcol,r.bars)),[1,2,3,4]);
});

test('frases: linha corrida sem barras é dividida em pedaços de até 12 notas', ()=>{
  const r=parseTab(tab(['e|-5-7-8-7-5-7-8-10-8-7-5-7-8-7-5-3-5-7-8-10-12-10-8-7-5-',...Array(5).fill('B|-------------------------------------------------------').map((l,i)=>'BGDAE'[i]+l.slice(1))]));
  const p=findPhrases(r.steps,r.bars,r.staveStarts);
  assert.ok(p.every(s=>s.b-s.a+1<=12&&s.b-s.a+1>=3));
  assert.equal(p[0].a,0);assert.equal(p.at(-1).b,r.steps.length-1);
});

test('tom provável da tab de exemplo: Ré', ()=>{
  assert.equal(detectKey(parseTab(DEMO_TAB).steps).pc,2);
});
