// TabReader · rotinas e exercícios prontos
/* Parâmetros de exercício: {root:0-11, scale, pos:0..N-1|'all', pattern, npb:2|3|4, reps}
   Tons: 9 = Lá, 7 = Sol, 4 = Mi, 2 = Ré, 0 = Dó. */
export const ROTINAS=[
  {id:'pent-la',title:'Pentatônica em Lá',steps:[
    {p:{root:9,scale:'pentmin',pos:0,pattern:'updown',npb:2,reps:2},min:3,target:80},
    {p:{root:9,scale:'pentmin',pos:1,pattern:'seq3',npb:3,reps:2},min:4,target:70},
    {p:{root:9,scale:'pentmin',pos:0,pattern:'legato',npb:2,reps:2},min:3,target:60}]},
  {id:'blues-mi',title:'Blues em Mi',steps:[
    {p:{root:4,scale:'blues',pos:0,pattern:'updown',npb:2,reps:2},min:3,target:80},
    {p:{root:4,scale:'blues',pos:1,pattern:'thirds',npb:2,reps:2},min:4,target:70},
    {p:{root:4,scale:'pentmin',pos:0,pattern:'seq4',npb:4,reps:2},min:3,target:60}]},
  {id:'maior-sol',title:'Escala maior em Sol',steps:[
    {p:{root:7,scale:'ionian',pos:0,pattern:'updown',npb:2,reps:2},min:3,target:80},
    {p:{root:7,scale:'ionian',pos:1,pattern:'seq3',npb:3,reps:2},min:4,target:66},
    {p:{root:7,scale:'ionian',pos:0,pattern:'legato',npb:3,reps:2},min:3,target:60}]},
  {id:'pent-maior-re',title:'Pentatônica maior em Ré',steps:[
    {p:{root:2,scale:'pentmaj',pos:0,pattern:'updown',npb:2,reps:2},min:3,target:80},
    {p:{root:2,scale:'pentmaj',pos:2,pattern:'thirds',npb:2,reps:2},min:4,target:72},
    {p:{root:2,scale:'pentmaj',pos:0,pattern:'seq4',npb:4,reps:2},min:3,target:60}]}
];
export const rotinaDoDia=()=>{const d=Math.floor(Date.now()/864e5);return ROTINAS[d%ROTINAS.length];};

/* Por objetivo (abrem exercícios prontos; progressivo = treino de velocidade). */
export const OBJETIVOS=[
  {id:'escalas',shape:'circle',color:'var(--accent)',title:'Escalas',text:'Conhecer o braço: posições, graus e como elas se ligam.',items:[
    {t:'Pentatônica menor',p:{root:9,scale:'pentmin',pos:0,pattern:'updown',npb:2,reps:2}},
    {t:'Pentatônica maior',p:{root:7,scale:'pentmaj',pos:0,pattern:'updown',npb:2,reps:2}},
    {t:'Blues',p:{root:9,scale:'blues',pos:0,pattern:'updown',npb:2,reps:2}},
    {t:'Maior (jônio)',p:{root:7,scale:'ionian',pos:0,pattern:'updown',npb:2,reps:2}}]},
  {id:'tecnica',shape:'square',color:'var(--blue)',title:'Técnica',text:'A mão esquerda: ligados, saltos de corda e precisão.',items:[
    {t:'Ligados (hammer/pull)',p:{root:9,scale:'pentmin',pos:0,pattern:'legato',npb:2,reps:2}},
    {t:'Terças',p:{root:9,scale:'pentmin',pos:0,pattern:'thirds',npb:2,reps:2}},
    {t:'Todas as posições',p:{root:9,scale:'pentmin',pos:'all',pattern:'updown',npb:2,reps:1}},
    {t:'Bends até a nota',soon:true}]},
  {id:'velocidade',shape:'triangle',color:'var(--text)',title:'Velocidade',text:'Treino progressivo: começa a 60% e sobe 5% a cada volta, até 100%.',items:[
    {t:'Sequência de 3',p:{root:9,scale:'pentmin',pos:0,pattern:'seq3',npb:3,reps:2},prog:true},
    {t:'Sequência de 4',p:{root:9,scale:'pentmin',pos:0,pattern:'seq4',npb:4,reps:2},prog:true},
    {t:'Semicolcheias',p:{root:9,scale:'pentmin',pos:0,pattern:'updown',npb:4,reps:2},prog:true},
    {t:'Desafio do minuto',soon:true}]}
];
