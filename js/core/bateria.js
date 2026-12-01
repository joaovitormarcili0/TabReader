// TabReader · exercícios de bateria (sem DOM)
/* Rudimentos, grooves e viradas como tab de bateria: uma linha por peça, 16 semicolcheias
   por compasso, linha de mãos (D/E) quando importa. Testes: tests/bateria.test.mjs */
const BAR=s=>s.length===16?s:(()=>{throw new Error('compasso com '+s.length+' colunas');})();

/* Cada exercício: compassos por peça (e mãos), repetidos 'reps' vezes. */
export const DR_EX={
  simples:{name:'Toque simples',group:'rud',bars:[{SD:'oooooooooooooooo',M:'DEDEDEDEDEDEDEDE'}]},
  duplo:{name:'Toque duplo',group:'rud',bars:[{SD:'oooooooooooooooo',M:'DDEEDDEEDDEEDDEE'}]},
  paradiddle:{name:'Paradiddle',group:'rud',bars:[{SD:'OoooOoooOoooOooo',M:'DEDDEDEEDEDDEDEE'}]},
  acentos:{name:'Acentos no tempo',group:'rud',bars:[{SD:'OoooOoooOoooOooo',M:'DEDEDEDEDEDEDEDE'}]},
  rock:{name:'Rock',group:'groove',bars:[{HH:'x-x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'}]},
  rock16:{name:'Rock em semicolcheias',group:'groove',bars:[{HH:'xxxxxxxxxxxxxxxx',SD:'----o-------o---',BD:'o-------o-o-----'}]},
  funk:{name:'Funk',group:'groove',bars:[{HH:'x-x-x-x-x-x-x-x-',SD:'----o--g-g--o--g',BD:'o-o-----o-o---o-'}]},
  disco:{name:'Disco',group:'groove',bars:[{HH:'x-o-x-o-x-o-x-o-',SD:'----o-------o---',BD:'o---o---o---o---'}]},
  bossa:{name:'Bossa nova',group:'groove',bars:[{RD:'x-x-x-x-x-x-x-x-',SD:'x--x--x---x--x--',BD:'o--oo--oo--oo--o'}]},
  virada1:{name:'Virada de 1 tempo',group:'fill',bars:[
    {HH:'x-x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'},
    {HH:'x-x-x-x-x-x-----',SD:'----o-------oooo',BD:'o-------o-o-----',M:'------------DEDE'},
    {CC:'x---------------',HH:'--x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'}]},
  virada2:{name:'Virada de 2 tempos',group:'fill',bars:[
    {HH:'x-x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'},
    {HH:'x-x-x-x---------',SD:'----o---oooo----',T1:'------------oo--',FT:'--------------oo',BD:'o-------o-------',M:'--------DEDEDEDE'},
    {CC:'x---------------',HH:'--x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'}]},
  pelostons:{name:'Pelos tons',group:'fill',bars:[
    {SD:'oooo------------',T1:'----oooo--------',T2:'--------oooo----',FT:'------------oooo',BD:'o---o---o---o---',M:'DEDEDEDEDEDEDEDE'},
    {CC:'x---------------',HH:'--x-x-x-x-x-x-x-',SD:'----o-------o---',BD:'o-------o-o-----'}]}
};
export const DR_GROUPS={rud:'Rudimentos',groove:'Grooves',fill:'Viradas'};
const ORDER=['CC','RD','HH','SD','T1','T2','FT','BD'];

/* Escreve os compassos como tab (todas as peças usadas em todas as linhas). */
export function drWriteTab(bars){
  bars.forEach(b=>Object.values(b).forEach(BAR));
  const pieces=ORDER.filter(p=>bars.some(b=>b[p]));
  const hands=bars.some(b=>b.M);
  const line=(lab,key)=>lab+'|'+bars.map(b=>b[key]||'-'.repeat(16)).join('|')+'|';
  return pieces.map(p=>line(p,p)).concat(hands?[line('  ','M')]:[]).join('\n');
}
/* o: {k: id do exercício, reps} */
export function makeDrumExercise(o){
  const E=DR_EX[o.k];if(!E)throw new Error('exercício desconhecido: '+o.k);
  const bars=[];for(let r=0;r<(o.reps||2);r++)bars.push(...E.bars);
  return {text:drWriteTab(bars),cpb:4,inst:'bateria',title:E.name,group:DR_GROUPS[E.group],
    notes:ORDER.filter(p=>E.bars.some(b=>b[p])).join(' · ')};
}
