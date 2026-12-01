import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTab} from '../js/core/parser.js';
import {EX_SCALES,exPositions,exPosition,exPattern,makeExercise} from '../js/core/gerador.js';

const shape=(root,sc,p)=>exPosition(root,sc,p).map(x=>'eBGDAE'[x.string]+x.fret).join(' ');

test('posições conferidas com os shapes clássicos', ()=>{
  assert.equal(shape(9,'pentmin',0),'E5 E8 A5 A7 D5 D7 G5 G7 B5 B8 e5 e8');
  assert.equal(shape(9,'pentmin',1),'E8 E10 A7 A10 D7 D10 G7 G9 B8 B10 e8 e10');
  assert.equal(shape(9,'blues',0),'E5 E8 A5 A6 A7 D5 D7 G5 G7 G8 B5 B8 e5 e8');
  assert.equal(shape(7,'ionian',0),'E3 E5 E7 A3 A5 A7 D4 D5 D7 G4 G5 G7 B5 B7 B8 e5 e7 e8');
  assert.equal(shape(4,'pentmin',0),'E0 E3 A0 A2 D0 D2 G0 G2 B0 B3 e0 e3');
});

test('todas as combinações: notas na escala, casas válidas, o parser relê igual e o ritmo é exato', ()=>{
  let n=0;
  for(let root=0;root<12;root++)for(const sc of Object.keys(EX_SCALES))for(let p=0;p<exPositions(sc);p++)
  for(const pat of ['updown','seq3','seq4','thirds','legato'])for(const npb of [2,3,4]){
    n++;
    const tag=`${root}/${sc}/p${p+1}/${pat}/${npb}`;
    const ex=makeExercise({root,scale:sc,pos:p,pattern:pat,npb,reps:1});
    const want=exPattern(exPosition(root,sc,p),pat);
    const ok=new Set(EX_SCALES[sc].iv.map(x=>(x+root)%12));
    for(const x of want){
      assert.ok(ok.has(x.pc),tag+' nota fora da escala');
      assert.ok(x.fret>=0&&x.fret<=22,tag+' casa '+x.fret);
    }
    const r=parseTab(ex.text);
    assert.equal(r.steps.length,want.length,tag+' contagem');
    r.steps.forEach((s,i)=>{
      assert.equal(s.notes.length,1,tag+' passo com 2 notas');
      const a=s.notes[0],b=want[i];
      assert.ok(a.string===b.string&&a.fret===b.fret&&(a.tech||null)===(b.tech||null),`${tag} nota ${i}`);
      if(i)assert.equal(s.gcol-r.steps[i-1].gcol,3,tag+' espaçamento');
    });
    if(want.length>npb*4)assert.ok(r.bars.length>0,tag+' sem barras');
  }
  assert.equal(n,11520);
});
