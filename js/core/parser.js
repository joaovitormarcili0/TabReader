// TabReader · parser de tab ASCII e frases automáticas (sem DOM)
import {TUNING,SNAME,BASS_TUNING,BASS_SNAME} from './teoria.js';
/* Linha de tab, trechos de 6 linhas, notas, técnicas (h p / \ s b r ~), barras de compasso
   e divisão automática em frases. Testes: tests/parser.test.mjs */
function isTabLine(l){
  if(((l.match(/-/g)||[]).length)<4)return false;
  return /^\s*(?:[A-Ga-g][#b]?)?\s*[|:]?[-\d|:hpbrsx\/\\~()<>.^*vVtT=\s]*$/.test(l);
}
function tokenize(t,s){
  const out=[];let last=null,link=null;
  const num=i=>{let j=i;while(j<t.length&&t.charCodeAt(j)>=48&&t.charCodeAt(j)<=57)j++;return j;};
  for(let i=0;i<t.length;){
    const ch=t[i];
    if(ch>='0'&&ch<='9'){
      const j=num(i);
      const n={col:i,string:s,fret:parseInt(t.slice(i,j),10),tech:null,from:null,bendTo:null,relTo:null,vib:false};
      if(link){n.tech=link.tech;n.from=link.from;link=null;}
      out.push(n);last=n;i=j;continue;
    }
    if(ch==='h'||ch==='p'||ch==='/'||ch==='\\'||ch==='s'){
      link={tech:(ch==='h'||ch==='p')?ch:'s',from:last?last.fret:null};i++;continue;
    }
    if(ch==='b'&&last){
      i++;const j=num(i);
      last.bendTo=j>i?parseInt(t.slice(i,j),10):last.fret+2;i=j;continue;
    }
    if(ch==='r'&&last){
      i++;const j=num(i);
      if(j>i)last.relTo=parseInt(t.slice(i,j),10);
      i=j;continue;
    }
    if(ch==='~'&&last)last.vib=true;
    i++;
  }
  return out;
}
/* opts: {strings: linhas por trecho (6 guitarra, 4/5 baixo), tuning: MIDI das cordas (nota ganha .midi), capo: casa do capotraste} */
function parseTab(text,opts={}){
  const N=opts.strings||6,tun=opts.tuning||null,capo=opts.capo||0;
  const lines=text.replace(/\r/g,'').split('\n');
  const groups=[];let cur=[];
  const flush=()=>{while(cur.length>=N)groups.push(cur.splice(0,N));cur=[];};
  for(const l of lines){if(isTabLine(l))cur.push(l);else flush();}
  flush();
  const map=new Map(),bars=[],staveStarts=[],blocks=[];let offset=0;
  groups.forEach(g=>{
    const PRE=/^\s*(?:[A-Ga-g][#b]?)?\s*[|:]?/;
    const raw=g.map(l=>l.replace(PRE,'').replace(/\s+$/,''));
    blocks.push({offset,lines:g.map(l=>l.replace(/\s+$/,'')),prefix:g.map(l=>l.match(PRE)[0].length)}); // texto original (cursor na tab)
    const rows=raw.map(r=>r.replace(/[|:]/g,'-'));
    const w=Math.max(...rows.map(r=>r.length));
    staveStarts.push(offset);
    const need=Math.ceil(N*0.6);                 // barra de compasso: '|' na mesma coluna na maioria das linhas
    for(let c=0;c<w;c++){
      let k=0;for(const r of raw)if(r[c]==='|'||r[c]===':')k++;
      if(k>=need)bars.push(offset+c);
    }
    rows.forEach((row,s)=>tokenize(row,s).forEach(n=>{
      const key=offset+n.col;n.gcol=key;if(tun)n.midi=tun[s]+capo+n.fret;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(n);
    }));
    offset+=w+1;
  });
  const steps=[...map.keys()].sort((a,b)=>a-b).map(k=>({gcol:k,notes:map.get(k).sort((a,b)=>a.string-b.string)}));
  const LAB=/^\s*([A-Ga-g][#b]?)\s*[|:]/,labels=groups.length&&groups[0].every(l=>LAB.test(l))?groups[0].map(l=>l.match(LAB)[1]):null;
  return {steps,staves:groups.length,bars,staveStarts,blocks,labels};
}
/* Frases automáticas para estudo: corta nas linhas da tab e nas pausas longas;
   frase longa demais é dividida (de preferência numa barra de compasso, perto do meio);
   frase curta demais se junta à vizinha mais próxima. Devolve [{a,b}] (índices de passos). */
const PHRASE_MIN=3,PHRASE_MAX=12;
function findPhrases(steps,bars,staveStarts){
  const n=steps.length;if(!n)return [];
  const gap=i=>steps[i].gcol-steps[i-1].gcol;
  const gs=[];for(let i=1;i<n;i++)gs.push(gap(i));
  const med=gs.length?gs.slice().sort((x,y)=>x-y)[gs.length>>1]:1;
  const newStave=i=>staveStarts.some(s=>steps[i-1].gcol<s&&steps[i].gcol>=s);
  const barBetween=i=>bars.some(b=>b>steps[i-1].gcol&&b<steps[i].gcol);
  const cuts=[0];
  for(let i=1;i<n;i++)if(newStave(i)||gap(i)>=Math.max(6,2.5*med))cuts.push(i);
  let segs=cuts.map((a,k)=>({a,b:(k+1<cuts.length?cuts[k+1]:n)-1}));
  const split=s=>{                                // divide recursivamente o que passar do máximo
    if(s.b-s.a+1<=PHRASE_MAX)return [s];
    const mid=(s.a+s.b+1)/2;let best=-1,score=-1e9;
    for(let i=s.a+PHRASE_MIN;i<=s.b-PHRASE_MIN+1;i++){
      const sc=(barBetween(i)?100:0)+gap(i)*2-Math.abs(i-mid)*3;
      if(sc>score){score=sc;best=i;}
    }
    if(best<0)best=Math.round(mid);
    return split({a:s.a,b:best-1}).concat(split({a:best,b:s.b}));
  };
  segs=segs.flatMap(split);
  for(let k=0;k<segs.length&&segs.length>1;){    // junta frases curtas à vizinha mais próxima
    const s=segs[k];
    if(s.b-s.a+1>=PHRASE_MIN){k++;continue;}
    const prevGap=k>0?gap(s.a):Infinity,nextGap=k+1<segs.length?gap(segs[k+1].a):Infinity;
    if(prevGap<=nextGap){segs[k-1].b=s.b;segs.splice(k,1);}
    else{segs[k+1].a=s.a;segs.splice(k,1);}
  }
  return segs;
}
function measureOf(gcol,bars){let m=1;for(const b of bars)if(b<gcol)m++;return m;}

/* ---------- bateria ---------- */
/* Uma linha por peça (HH|x-x-x-x-|), um caractere = uma semicolcheia (4 por tempo);
   as barras '|' não contam tempo. Linha opcional de mãos sem nome ("  |DEDE|", D/E ou R/L). */
const DRUM_ALIAS={CC:'CC',CR:'CC',C:'CC',CY:'CC',RD:'RD',RC:'RD',R:'RD',RI:'RD',HH:'HH',H:'HH',HF:'HF',PH:'HF',
  SD:'SD',SN:'SD',S:'SD',T1:'T1',HT:'T1',T:'T1',T2:'T2',MT:'T2',T3:'FT',FT:'FT',LT:'FT',F:'FT',BD:'BD',B:'BD',K:'BD',KD:'BD',BK:'BD'};
const DRUM_PIECES=['CC','RD','HH','SD','T1','T2','FT','BD','HF'];
const DRUM_HIT=/[xXoOgG#fF@]/;
function drumLine(l){
  const m=l.match(/^\s*([A-Za-z]{1,2}\d?)\s*[|:]([-xXoOgG#fF@.|:\s]*)$/);
  if(!m)return null;
  const piece=DRUM_ALIAS[m[1].toUpperCase()];
  if(!piece||(m[2].match(/[-xXoOgG#fF@.]/g)||[]).length<4)return null;
  const single=m[1].length===1&&/[A-Ga-g]/.test(m[1]);   // "B|" e "C|" também são nomes de corda
  if(single&&!DRUM_HIT.test(m[2]))return null;
  return {piece,text:l.replace(/\s+$/,''),start:l.search(/[|:]/)+1};
}
function stickLine(l){
  const m=l.match(/^\s*(?:M[ãa]os|Sticking)?\s*[|:]([-DERLderl.|:\s]*)$/);
  if(!m||(m[1].match(/[DERLderl]/g)||[]).length<2)return null;
  return {stick:true,text:l.replace(/\s+$/,''),start:l.search(/[|:]/)+1};
}
const isDrumLine=l=>!!drumLine(l);
function parseDrumTab(text){
  const lines=text.replace(/\r/g,'').split('\n');
  const groups=[];let cur=[];
  const flush=()=>{if(cur.some(x=>x.piece))groups.push(cur);cur=[];};
  for(const l of lines){
    const d=drumLine(l);if(d){cur.push(d);continue;}
    const s=cur.length?stickLine(l):null;if(s){cur.push(s);continue;}
    flush();
  }
  flush();
  const steps=[],bars=[],staveStarts=[],blocks=[];let offset=0;
  groups.forEach((g,bi)=>{
    const pl=g.filter(x=>x.piece),st=g.find(x=>x.stick);
    const c0=Math.min(...g.map(x=>x.start)),c1=Math.max(...g.map(x=>x.text.length));
    staveStarts.push(offset);
    blocks.push({offset,lines:g.map(x=>x.text),prefix:g.map(x=>x.start),drum:true,pieces:g.map(x=>x.piece||null)});
    const need=Math.max(1,Math.ceil(pl.length*0.6));
    let t=0;
    for(let c=c0;c<c1;c++){
      let k=0;for(const x of pl){const ch=x.text[c];if(ch==='|'||ch===':')k++;}
      if(k>=need){if(t>0)bars.push(offset+t-0.5);continue;}   // barra: não ocupa tempo
      const hand=st?({D:'D',R:'D',E:'E',L:'E'})[(st.text[c]||'').toUpperCase()]||null:null;
      const notes=[];
      for(const x of pl){
        const ch=x.text[c];if(!ch||!DRUM_HIT.test(ch))continue;
        const type=/[gG]/.test(ch)?'g':/[oOfF]/.test(ch)?'o':'x';
        notes.push({piece:x.piece,type,accent:ch==='X'||ch==='O',flam:/[fF]/.test(ch),hand});
      }
      if(notes.length){
        notes.sort((a,b)=>DRUM_PIECES.indexOf(a.piece)-DRUM_PIECES.indexOf(b.piece));
        notes.forEach(n=>{n.gcol=offset+t;});
        steps.push({gcol:offset+t,notes,blk:bi,cc:c});
      }
      t++;
    }
    offset+=t;
  });
  return {steps,staves:groups.length,bars,staveStarts,blocks,len:offset};
}
/* Frases da bateria: um compasso por frase (sem barras, a cada 16 semicolcheias). */
function drumPhrases(steps,bars,staveStarts){
  if(!steps.length)return [];
  const cuts=[...bars,...staveStarts.slice(1)];
  const m=g=>bars.length?cuts.filter(b=>b<=g).length:Math.floor(g/16);
  const out=[];
  steps.forEach((s,i)=>{const k=m(s.gcol),l=out[out.length-1];if(!l||l.k!==k)out.push({a:i,b:i,k});else l.b=i;});
  return out.map(({a,b})=>({a,b}));
}
/* Membro que toca cada peça: a linha de mãos manda; senão, chimbal/pratos na mão direita,
   caixa na esquerda, tons na direita, bumbo no pé direito, chimbal de pé no esquerdo. */
const RIGHT_FIRST=['RD','HH','CC','FT','T2','T1','SD'];
function limbsOf(notes){
  const hands=notes.filter(n=>n.piece!=='BD'&&n.piece!=='HF').sort((a,b)=>RIGHT_FIRST.indexOf(a.piece)-RIGHT_FIRST.indexOf(b.piece));
  return notes.map(n=>{
    if(n.piece==='BD')return 'PD';
    if(n.piece==='HF')return 'PE';
    if(n.hand)return n.hand==='D'?'MD':'ME';
    if(hands.length>1)return hands.indexOf(n)===0?'MD':'ME';
    return n.piece==='SD'?'ME':'MD';
  });
}

/* ---------- qual instrumento é a tab ---------- */
/* {inst:'guitarra'|'baixo'|'bateria', strings:6|5|4|0} pelas linhas: peças de bateria (HH, SD, BD...)
   ou trechos de 6 linhas (guitarra), 5 ou 4 (baixo). */
function detectInstrument(text){
  const lines=text.replace(/\r/g,'').split('\n');
  let drum=0,strLines=0,n=0;const runs=[];
  for(const l of lines){
    const d=isDrumLine(l);if(d)drum++;
    if(isTabLine(l)&&!d){n++;strLines++;}else{if(n)runs.push(n);n=0;}
  }
  if(n)runs.push(n);
  if(drum&&(drum>=2||!strLines)&&drum>=strLines)return {inst:'bateria',strings:0};
  if(!runs.length||runs.some(r=>r>=6))return {inst:'guitarra',strings:6};
  if(runs.some(r=>r===5))return {inst:'baixo',strings:5};
  if(runs.some(r=>r===4))return {inst:'baixo',strings:4};
  return {inst:'guitarra',strings:6};
}
/* Lê a tab do jeito do instrumento (inst = escolhido pela pessoa, ou null para detectar).
   opts: {tuning (MIDI, de cima para baixo; sem = padrão), capo} — js/core/afinacao.js descobre os dois. */
function parseFor(text,inst,opts={}){
  const det=detectInstrument(text),I=inst||det.inst;
  if(I==='bateria'){const p=parseDrumTab(text);return {...p,inst:'bateria',strings:0,phrases:drumPhrases(p.steps,p.bars,p.staveStarts)};}
  const n=I==='baixo'?(det.inst==='baixo'?det.strings:4):6;
  const std=I==='baixo'?BASS_TUNING[n]:TUNING,snames=I==='baixo'?BASS_SNAME[n]:SNAME;
  const tuning=opts.tuning&&opts.tuning.length===n?opts.tuning:std,capo=opts.capo||0;
  const p=parseTab(text,{strings:n,tuning,capo});
  return {...p,inst:I,strings:n,tuning,capo,snames,phrases:findPhrases(p.steps,p.bars,p.staveStarts)};
}
export {isTabLine,tokenize,parseTab,findPhrases,measureOf,PHRASE_MIN,PHRASE_MAX,
  DRUM_ALIAS,DRUM_PIECES,isDrumLine,parseDrumTab,drumPhrases,limbsOf,detectInstrument,parseFor};

