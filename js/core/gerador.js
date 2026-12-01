// TabReader · gerador de exercícios (sem DOM)
/* Gerador de exercícios: escala + posição + padrão + ritmo -> texto de tab ASCII,
   que o leitor toca como qualquer tab. Sem DOM: testável no Node. */
const EX_OPEN=[64,59,55,50,45,40];               // e B G D A E (MIDI)
const EX_NOTE=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const EX_NOTE_PT=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
const EX_MAJOR=[0,2,4,5,7,9,11];
const exMode=k=>EX_MAJOR.slice(k).concat(EX_MAJOR.slice(0,k).map(x=>x+12)).map(x=>x-EX_MAJOR[k]);
const EX_SCALES={
  pentmin:{name:'pentatônica menor',iv:[0,3,5,7,10],nps:2},
  pentmaj:{name:'pentatônica maior',iv:[0,2,4,7,9],nps:2},
  blues:{name:'blues',iv:[0,3,5,6,7,10],nps:2,base:'pentmin'},   // pentatônica menor + b5 na mesma corda do 4
  ionian:{name:'maior (jônio)',iv:exMode(0),nps:3},
  dorian:{name:'dórico',iv:exMode(1),nps:3},
  phrygian:{name:'frígio',iv:exMode(2),nps:3},
  lydian:{name:'lídio',iv:exMode(3),nps:3},
  mixolydian:{name:'mixolídio',iv:exMode(4),nps:3},
  aeolian:{name:'menor natural (eólio)',iv:exMode(5),nps:3},
  locrian:{name:'lócrio',iv:exMode(6),nps:3}
};
const EX_PATTERNS={updown:'subir e descer',seq3:'sequência de 3',seq4:'sequência de 4',thirds:'terças',legato:'ligados'};
const EX_RHYTHMS={2:'colcheias',3:'tercinas',4:'semicolcheias'};  // notas por tempo
const EX_DEG=['1','b2','2','b3','3','4','b5','5','b6','6','b7','7'];
function exPositions(scale){const s=EX_SCALES[scale];return EX_SCALES[s.base||scale].iv.length;}
function exDegree(pc,root,scale){                 // grau da nota em relação à tônica
  const semi=((pc-root)%12+12)%12;
  if(semi===6&&scale==='lydian')return '#4';
  return EX_DEG[semi];
}
/* Uma posição: começa no grau p da escala na corda E grave e sobe pela escala,
   nps notas por corda (2 nas pentatônicas, 3 na maior e nos modos). */
function exPosition(root,scale,p){
  const sc=EX_SCALES[scale],base=EX_SCALES[sc.base||scale],iv=base.iv,nps=base.nps;
  const pcs=new Set(iv.map(x=>(x+root)%12));
  const build=f0=>{
    let m=40+f0;const out=[];
    for(let s=5;s>=0;s--)for(let k=0;k<nps;k++){
      if(s<5||k>0){do m++;while(!pcs.has(m%12));}
      out.push({string:s,fret:m-EX_OPEN[s],pc:m%12});
    }
    return out;
  };
  let f0=((root-4)%12+12)%12+iv[p];              // casa da nota inicial na corda E grave
  if(f0>12)f0-=12;
  let L=build(f0);
  if(Math.min(...L.map(n=>n.fret))<0)L=build(f0+12);
  if(sc.base){                                   // blues: b5 logo depois do 4, na mesma corda
    const b5=(root+6)%12,o=[];
    L.forEach(n=>{o.push(n);if(n.pc===(root+5)%12)o.push({string:n.string,fret:n.fret+1,pc:b5});});
    L=o;
  }
  return L;
}
/* Padrões sobre a lista da posição (ordenada do grave ao agudo). */
function exPattern(L,kind){
  const n=L.length,out=[],cp=(x,tech)=>({string:x.string,fret:x.fret,pc:x.pc,tech:tech||null});
  if(kind==='updown')return L.concat(L.slice(0,-1).reverse()).map(x=>cp(x));
  if(kind==='seq3'||kind==='seq4'){
    const g=kind==='seq3'?3:4;
    for(let i=0;i+g<=n;i++)for(let j=0;j<g;j++)out.push(cp(L[i+j]));
    for(let i=n-1;i-g+1>=0;i--)for(let j=0;j<g;j++)out.push(cp(L[i-j]));
    return out;
  }
  if(kind==='thirds'){
    for(let i=0;i+2<n;i++)out.push(cp(L[i]),cp(L[i+2]));
    for(let i=n-1;i-2>=0;i--)out.push(cp(L[i]),cp(L[i-2]));
    return out;
  }
  if(kind==='legato'){                           // hammer-on subindo, pull-off descendo, corda a corda
    const by=[];L.forEach(x=>{const g=by.find(b=>b.s===x.string);if(g)g.n.push(x);else by.push({s:x.string,n:[x]});});
    by.forEach(b=>b.n.forEach((x,k)=>out.push(cp(x,k?'h':null))));
    by.slice().reverse().forEach(b=>b.n.slice().reverse().forEach((x,k)=>out.push(cp(x,k?'p':null))));
    return out;
  }
  throw new Error('padrão desconhecido: '+kind);
}
/* Escreve as sequências como tab ASCII: cada sequência vira um trecho de 6 linhas,
   cada nota ocupa W colunas (ritmo exato) e há barra de compasso a cada 4 tempos
   (na última coluna da nota, sem mexer no tempo). */
const EX_W=3;
function exWriteTab(seqs,npb){
  const perBar=npb*4;
  return seqs.map(seq=>{
    const rows=Array.from({length:6},()=>[]);let col=0;
    const barCols=[];
    seq.forEach((n,i)=>{
      if(n.tech)rows[n.string][col-1]=n.tech;
      const t=String(n.fret);for(let k=0;k<t.length;k++)rows[n.string][col+k]=t[k];
      col+=EX_W;
      const nx=seq[i+1];
      if((i+1)%perBar===0&&nx&&!nx.tech)barCols.push(col-1);
    });
    const w=col+2;
    for(const c of barCols)for(let s=0;s<6;s++)rows[s][c]='|';
    return rows.map((r,s)=>'eBGDAE'[s]+'|'+Array.from({length:w},(_,c)=>r[c]||'-').join('')+'|').join('\n');
  });
}
/* o: {root:0-11, scale, pos:0..N-1 ou 'all', pattern, npb:2|3|4, reps} */
function makeExercise(o){
  const sc=EX_SCALES[o.scale],N=exPositions(o.scale);
  const ps=o.pos==='all'?[...Array(N).keys()]:[o.pos];
  const seqs=[];
  for(let r=0;r<o.reps;r++)for(const p of ps)seqs.push(exPattern(exPosition(o.root,o.scale,p),o.pattern));
  const pcs=sc.iv.map(x=>(x+o.root)%12);
  return {
    text:exWriteTab(seqs,o.npb).join('\n\n'),
    cpb:EX_W*o.npb,root:o.root,scale:o.scale,pcs,
    title:EX_NOTE_PT[o.root]+' '+sc.name+' · '+(o.pos==='all'?'todas as posições':'posição '+(o.pos+1))+' · '+EX_PATTERNS[o.pattern]+' · '+EX_RHYTHMS[o.npb],
    notes:pcs.map(pc=>EX_NOTE[pc]).join(' ')
  };
}
export {EX_OPEN,EX_NOTE,EX_NOTE_PT,EX_SCALES,EX_PATTERNS,EX_RHYTHMS,EX_DEG,EX_W,
  exPositions,exDegree,exPosition,exPattern,exWriteTab,makeExercise};
