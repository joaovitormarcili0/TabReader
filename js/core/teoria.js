// TabReader · afinação, nomes de notas e tom provável (sem DOM)
import {exDegree} from './gerador.js';
export const TUNING=[64,59,55,50,45,40];         // e B G D A E (MIDI), de cima para baixo
export const SNAME=['e','B','G','D','A','E'];
export const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const BASS_TUNING={4:[43,38,33,28],5:[43,38,33,28,23]};   // G D A E (B), de cima para baixo
export const BASS_SNAME={4:['G','D','A','E'],5:['G','D','A','E','B']};
export const pcOf=n=>((n.midi!=null?n.midi:TUNING[n.string]+n.fret)%12+12)%12;
export const noteName=n=>NN[pcOf(n)];
/* Grau da nota em relação a uma tônica (com a grafia da escala do exercício, se houver). */
export const degreeOf=(n,key,scale)=>exDegree(pcOf(n),key,scale||null);
/* Tom provável de uma tab (perfis de Krumhansl, notas pesadas pela duração). */
export function detectKey(st){
  const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const w=new Array(12).fill(0);
  st.forEach((s,i)=>{const d=i+1<st.length?Math.min(st[i+1].gcol-s.gcol,16):4;s.notes.forEach(n=>w[pcOf(n)]+=d);});
  const corr=(p,r)=>{let mx=0,mp=0;for(let i=0;i<12;i++){mx+=w[i];mp+=p[i];}mx/=12;mp/=12;
    let a=0,b=0,c=0;for(let i=0;i<12;i++){const x=w[(i+r)%12]-mx,y=p[i]-mp;a+=x*y;b+=x*x;c+=y*y;}return a/Math.sqrt(b*c||1);};
  let best={pc:0,minor:false,v:-2};
  for(let r=0;r<12;r++){const a=corr(MAJ,r),b=corr(MIN,r);if(a>best.v)best={pc:r,minor:false,v:a};if(b>best.v)best={pc:r,minor:true,v:b};}
  return best;
}

