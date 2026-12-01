// TabReader · exercícios de baixo (sem DOM)
/* Gera tab de baixo de 4 cordas (G D A E): linhas de fundamental e quinta, oitavas,
   arpejos, escalas e walking, numa "caixa" de 5 casas em volta da tônica.
   Mesmo formato de ritmo dos exercícios de guitarra: cada nota ocupa W colunas. Testes: tests/baixo.test.mjs */
import {EX_NOTE,EX_NOTE_PT,EX_W} from './gerador.js';

export const BX_OPEN=[43,38,33,28];               // G D A E (MIDI), de cima para baixo
const PROG=[0,5,7,0];                             // I – IV – V – I (um compasso cada)
export const BX_KINDS={
  raizquinta:{name:'fundamental e quinta',prog:true,tones:[0,7,12,7]},
  oitavas:{name:'oitavas',prog:true,tones:[0,12,0,12]},
  walking:{name:'walking I–IV–V',prog:true,tones:[0,4,7,9]},
  arpmen:{name:'arpejo menor',iv:[0,3,7,12]},
  arpmai:{name:'arpejo maior',iv:[0,4,7,12]},
  pentmin:{name:'pentatônica menor',iv:[0,3,5,7,10,12]},
  pentmaj:{name:'pentatônica maior',iv:[0,2,4,7,9,12]},
  maior:{name:'escala maior',iv:[0,2,4,5,7,9,11,12]}
};
export const BX_RHYTHMS={1:'semínimas',2:'colcheias'};

/* Casa da tônica: na corda E se cair entre 3 e 8, senão na corda A. */
function rootSpot(root){
  const fe=((root-4)%12+12)%12;
  return fe>=3&&fe<=8?{string:3,fret:fe}:{string:2,fret:((root-9)%12+12)%12};
}
/* Coloca uma nota MIDI na caixa [lo, hi]: a corda mais grave em que ela cabe. */
function place(midi,lo,hi){
  for(let s=3;s>=0;s--){const f=midi-BX_OPEN[s];if(f>=lo&&f<=hi&&f>=0)return {string:s,fret:f,midi};}
  for(let s=3;s>=0;s--){const f=midi-BX_OPEN[s];if(f>=0&&f<=20)return {string:s,fret:f,midi};}
  throw new Error('nota fora do baixo: '+midi);
}
const box=(spot)=>[Math.max(0,spot.fret-1),spot.fret+4];

/* Sequência de notas do exercício (uma volta). */
export function bxNotes(root,kind){
  const K=BX_KINDS[kind],r=rootSpot(root),rm=BX_OPEN[r.string]+r.fret;
  if(K.prog){
    const out=[];
    const [lo0,hi0]=box(r);
    for(const d of PROG){
      // fundamental do acorde nas cordas graves (E ou A), o mais perto da tônica; pode descer uma oitava
      let c=null;
      for(const m of [rm+d,rm+d-12])for(const s of [2,3]){
        const f=m-BX_OPEN[s];
        if(f>=Math.max(0,lo0-1)&&f<=hi0+1&&(!c||Math.abs(f-r.fret)<Math.abs(c.fret-r.fret)))c={string:s,fret:f,midi:m};
      }
      if(!c)c=place(rm+d,lo0,hi0);
      const [lo,hi]=box(c);
      K.tones.forEach(t=>out.push(t===0?c:place(c.midi+t,lo,hi)));
    }
    return out;
  }
  const [lo,hi]=box(r),up=K.iv.map(x=>place(rm+x,lo,hi));
  return up.concat(up.slice(0,-1).reverse());
}
/* Escreve como tab de 4 linhas, barra a cada compasso. */
export function bxWriteTab(seq,npb){
  const perBar=npb*4,rows=Array.from({length:4},()=>[]),barCols=[];let col=0;
  seq.forEach((n,i)=>{
    const t=String(n.fret);for(let k=0;k<t.length;k++)rows[n.string][col+k]=t[k];
    col+=EX_W;
    if((i+1)%perBar===0&&i+1<seq.length)barCols.push(col-1);
  });
  const w=col+2;
  for(const c of barCols)for(let s=0;s<4;s++)rows[s][c]='|';
  return rows.map((r,s)=>'GDAE'[s]+'|'+Array.from({length:w},(_,c)=>r[c]||'-').join('')+'|').join('\n');
}
/* o: {root:0-11, kind, npb:1|2, reps} */
export function makeBassExercise(o){
  const K=BX_KINDS[o.kind],one=bxNotes(o.root,o.kind),seq=[];
  for(let r=0;r<(o.reps||1);r++)seq.push(...one);
  const npb=o.npb||1;
  return {text:bxWriteTab(seq,npb),cpb:EX_W*npb,root:o.root,inst:'baixo',seq,
    title:EX_NOTE_PT[o.root]+' · '+K.name+' · '+BX_RHYTHMS[npb],
    notes:[...new Set(one.map(n=>EX_NOTE[n.midi%12]))].join(' ')};
}
