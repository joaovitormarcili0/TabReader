// TabReader · parser de tab ASCII e frases automáticas (sem DOM)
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
function parseTab(text){
  const lines=text.replace(/\r/g,'').split('\n');
  const groups=[];let cur=[];
  const flush=()=>{while(cur.length>=6)groups.push(cur.splice(0,6));cur=[];};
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
    for(let c=0;c<w;c++){                         // barra de compasso: '|' na mesma coluna em 4+ das 6 linhas
      let k=0;for(const r of raw)if(r[c]==='|'||r[c]===':')k++;
      if(k>=4)bars.push(offset+c);
    }
    rows.forEach((row,s)=>tokenize(row,s).forEach(n=>{
      const key=offset+n.col;n.gcol=key;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(n);
    }));
    offset+=w+1;
  });
  const steps=[...map.keys()].sort((a,b)=>a-b).map(k=>({gcol:k,notes:map.get(k).sort((a,b)=>a.string-b.string)}));
  return {steps,staves:groups.length,bars,staveStarts,blocks};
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
export {isTabLine,tokenize,parseTab,findPhrases,measureOf,PHRASE_MIN,PHRASE_MAX};
