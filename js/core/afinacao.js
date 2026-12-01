// TabReader · afinações e capotraste (sem DOM)
/* Afinação = MIDI de cada corda, na ordem das linhas da tab (de cima para baixo: aguda → grave),
   igual a TUNING. Descobre a afinação pelo texto da tab ("Tuning: Eb Ab...", "Drop D",
   "meio tom abaixo", "Capo 2") ou pelos nomes das linhas (D| na corda grave). Testes: tests/afinacao.test.mjs */
import {TUNING,SNAME,BASS_TUNING,BASS_SNAME,NN} from './teoria.js';

const P=(id,name,lowToHigh)=>({id,name,t:lowToHigh.slice().reverse()});   // escritas da grave para a aguda
export const AFINACOES={
  guitarra:[
    P('padrao','Padrão',[40,45,50,55,59,64]),
    P('meio','Meio tom abaixo',[39,44,49,54,58,63]),
    P('umtom','Um tom abaixo',[38,43,48,53,57,62]),
    P('dropd','Drop D',[38,45,50,55,59,64]),
    P('dropcs','Drop C#',[37,44,49,54,58,63]),
    P('dropc','Drop C',[36,43,48,53,57,62]),
    P('dadgad','DADGAD',[38,45,50,55,57,62]),
    P('openg','Open G',[38,43,50,55,59,62]),
    P('opend','Open D',[38,45,50,54,57,62])],
  baixo:[
    P('padrao','Padrão',[28,33,38,43]),
    P('meio','Meio tom abaixo',[27,32,37,42]),
    P('umtom','Um tom abaixo',[26,31,36,41]),
    P('dropd','Drop D',[26,33,38,43]),
    P('padrao5','Padrão',[23,28,33,38,43]),
    P('meio5','Meio tom abaixo',[22,27,32,37,42]),
    P('dropa5','Drop A',[21,28,33,38,43])]
};
export const noteOf=m=>NN[((m%12)+12)%12];
export const noteOct=m=>noteOf(m)+(Math.floor(m/12)-1);
export function standardOf(inst,n){
  if(inst==='baixo')return BASS_TUNING[n===5?5:4].slice();
  return TUNING.slice();
}
export const presetsFor=(inst,n)=>(AFINACOES[inst]||[]).filter(p=>p.t.length===n);
export const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export const isStandard=(inst,t)=>same(t,standardOf(inst,t.length));
export function presetOf(inst,t){return presetsFor(inst,t.length).find(p=>same(p.t,t))||null;}
export function tuningName(inst,t){const p=presetOf(inst,t);return p?p.name:'Personalizada ('+t.slice().reverse().map(noteOf).join(' ')+')';}
/* Nomes das cordas para o braço: os de sempre na afinação padrão, senão as notas da afinação. */
export function stringNames(inst,t){
  if(isStandard(inst,t))return inst==='baixo'?BASS_SNAME[t.length].slice():SNAME.slice();
  const names=t.map(noteOf);
  if(inst==='guitarra')names[0]=names[0].toLowerCase();   // corda aguda em minúscula, como nas tabs
  return names;
}
const PC={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
export function pcOfName(s){
  const m=String(s).trim().match(/^([A-Ga-g])([#b♭]?)$/);if(!m)return null;
  let p=PC[m[1].toLowerCase()];if(m[2]==='#')p++;else if(m[2])p--;
  return (p+12)%12;
}
/* Notas (pc, de cima para baixo) → afinação: a pronta com essas notas, senão cada corda
   na oitava mais perto da padrão. */
export function fromPcs(inst,pcs){
  const n=pcs.length,std=standardOf(inst,n);
  if(std.length!==n)return null;
  const p=presetsFor(inst,n).find(x=>x.t.every((v,i)=>((v%12)+12)%12===pcs[i]));
  if(p)return p.t.slice();
  return pcs.map((pc,i)=>{let best=null;for(let m=std[i]-6;m<=std[i]+6;m++)if(((m%12)+12)%12===pc&&(best==null||Math.abs(m-std[i])<Math.abs(best-std[i])))best=m;return best;});
}
const KEYWORDS=[[/drop\s*c#|drop\s*d[b♭]/i,'dropcs'],[/drop\s*c\b/i,'dropc'],[/drop\s*d\b/i,'dropd'],[/drop\s*a\b/i,'dropa5'],
  [/dadgad/i,'dadgad'],[/open\s*g\b/i,'openg'],[/open\s*d\b/i,'opend'],
  [/half\s*step\s*down|meio\s*tom\s*abaixo|\be[b♭]\s*(?:standard|tuning)|mi\s*bemol/i,'meio'],
  [/(?:whole|full)\s*step\s*down|um\s*tom\s*abaixo|\bd\s*standard/i,'umtom']];
/* text: a tab · inst: 'guitarra'|'baixo' · n: cordas · labels: nomes das linhas (de cima para baixo) ou null.
   Devolve {tuning, capo, src} — src explica de onde veio ("pelo texto ...", "pelos nomes das linhas ..."). */
export function detectTuning(text,inst,n,labels){
  const r={tuning:standardOf(inst,n),capo:0,src:'',capoSrc:''};
  if(inst!=='guitarra'&&inst!=='baixo')return r;
  const cap=text.match(/\b(?:capo|capotraste)\s*(?:na\s*casa\s*|no\s*|:\s*)?(\d{1,2})\b/i);
  if(cap&&+cap[1]>0&&+cap[1]<=12){r.capo=+cap[1];r.capoSrc=cap[0].trim();}
  const list=text.match(/(?:tuning|afina[çc][ãa]o)\s*[:\-]\s*((?:[A-Ga-g][#b♭]?[ \t,]*){4,7})/i);
  if(list){
    const pcs=list[1].trim().split(/[\s,]+/).map(pcOfName).reverse();
    if(pcs.length===n&&pcs.every(x=>x!=null)){const t=fromPcs(inst,pcs);if(t){r.tuning=t;r.src=`pelo texto "${list[0].trim()}"`;return r;}}
  }
  for(const [re,id] of KEYWORDS){
    const m=text.match(re),p=m&&presetsFor(inst,n).find(x=>x.id===id||x.id===id+'5');
    if(p){r.tuning=p.t.slice();r.src=`pelo texto "${m[0].trim()}"`;return r;}
  }
  if(labels&&labels.length===n&&labels.every(l=>pcOfName(l)!=null)){
    const pcs=labels.map(pcOfName),std=standardOf(inst,n);
    if(!pcs.every((pc,i)=>pc===std[i]%12)){const t=fromPcs(inst,pcs);if(t){r.tuning=t;r.src=`pelos nomes das linhas (${labels.slice().reverse().join(' ')})`;return r;}}
  }
  return r;
}
/* O que muda em relação à afinação padrão, em frases curtas. */
export function tuningDiff(inst,t,capo){
  const n=t.length,std=standardOf(inst,n),out=[];
  const d=t.map((v,i)=>v-std[i]);
  const amt=x=>(Math.abs(x)===1?'meio tom':Math.abs(x)===2?'um tom':Math.abs(x)/2+' tons')+(x<0?' abaixo':' acima');
  const cnt={};d.forEach(x=>{cnt[x]=(cnt[x]||0)+1;});
  const mode=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  if(mode!==0&&cnt[mode]>=n-1){
    out.push('todas as cordas '+amt(mode));
    d.forEach((x,i)=>{if(x!==mode)out.push(`${i+1}ª corda em ${noteOf(t[i])}`);});
  }else d.forEach((x,i)=>{if(x)out.push(`${i+1}ª corda ${noteOf(std[i])} → ${noteOf(t[i])}`);});
  if(capo)out.push('capotraste na casa '+capo);
  return out;
}
