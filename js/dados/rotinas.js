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
export function rotinaDoDia(inst='guitarra'){
  const L=inst==='baixo'?ROTINAS_BAIXO:inst==='bateria'?ROTINAS_BATERIA:ROTINAS,d=Math.floor(Date.now()/864e5);
  return L[d%L.length];
}
export const objetivosDe=inst=>inst==='baixo'?OBJETIVOS_BAIXO:inst==='bateria'?OBJETIVOS_BATERIA:OBJETIVOS;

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

/* ---------- baixo ---------- */
/* Parâmetros: {i:'baixo', root, kind (js/core/baixo.js), npb:1|2, reps} */
const bx=(root,kind,npb=1,reps=2)=>({i:'baixo',root,kind,npb,reps});
export const ROTINAS_BAIXO=[
  {id:'bx-la',title:'Linhas em Lá',steps:[
    {p:bx(9,'raizquinta'),min:3,target:90},{p:bx(9,'arpmen'),min:4,target:80},{p:bx(9,'pentmin',2),min:3,target:70}]},
  {id:'bx-mi',title:'Groove em Mi',steps:[
    {p:bx(4,'oitavas',2),min:3,target:90},{p:bx(4,'raizquinta',2),min:4,target:80},{p:bx(4,'walking'),min:3,target:100}]},
  {id:'bx-sol',title:'Sol maior',steps:[
    {p:bx(7,'arpmai'),min:3,target:90},{p:bx(7,'maior'),min:4,target:80},{p:bx(7,'walking'),min:3,target:100}]}
];
export const OBJETIVOS_BAIXO=[
  {id:'linhas',shape:'circle',color:'var(--accent)',title:'Linhas',text:'A base do baixo: fundamental, quinta e oitava acompanhando os acordes.',items:[
    {t:'Fundamental e quinta',p:bx(9,'raizquinta')},{t:'Oitavas',p:bx(4,'oitavas',2)},{t:'Walking I–IV–V',p:bx(7,'walking')}]},
  {id:'arpejos',shape:'square',color:'var(--blue)',title:'Arpejos e escalas',text:'As notas de cada acorde e o caminho entre elas.',items:[
    {t:'Arpejo menor',p:bx(9,'arpmen')},{t:'Arpejo maior',p:bx(7,'arpmai')},{t:'Pentatônica menor',p:bx(9,'pentmin')},{t:'Escala maior',p:bx(7,'maior')}]},
  {id:'velocidade',shape:'triangle',color:'var(--text)',title:'Velocidade',text:'Treino progressivo: começa a 60% e sobe 5% a cada volta, até 100%.',items:[
    {t:'Oitavas em colcheias',p:bx(9,'oitavas',2),prog:true},{t:'Pentatônica em colcheias',p:bx(9,'pentmin',2),prog:true},{t:'Slap',soon:true}]}
];

/* ---------- bateria ---------- */
/* Parâmetros: {i:'bateria', k (js/core/bateria.js), reps} */
const dr=(k,reps=2)=>({i:'bateria',k,reps});
export const ROTINAS_BATERIA=[
  {id:'dr-rud',title:'Rudimentos e groove',steps:[
    {p:dr('simples'),min:3,target:90},{p:dr('paradiddle'),min:4,target:70},{p:dr('rock'),min:3,target:100}]},
  {id:'dr-groove',title:'Grooves e viradas',steps:[
    {p:dr('duplo'),min:3,target:80},{p:dr('funk'),min:4,target:90},{p:dr('virada1',1),min:3,target:100}]},
  {id:'dr-tons',title:'Pelos tons',steps:[
    {p:dr('acentos'),min:3,target:90},{p:dr('pelostons'),min:4,target:80},{p:dr('virada2',1),min:3,target:90}]}
];
export const OBJETIVOS_BATERIA=[
  {id:'rudimentos',shape:'circle',color:'var(--accent)',title:'Rudimentos',text:'Controle das baquetas: mãos iguais, acentos e toques duplos.',items:[
    {t:'Toque simples',p:dr('simples')},{t:'Toque duplo',p:dr('duplo')},{t:'Paradiddle',p:dr('paradiddle')},{t:'Acentos no tempo',p:dr('acentos')}]},
  {id:'grooves',shape:'square',color:'var(--blue)',title:'Grooves',text:'Mãos e pés juntos: os ritmos que seguram a música.',items:[
    {t:'Rock',p:dr('rock')},{t:'Rock em semicolcheias',p:dr('rock16')},{t:'Funk',p:dr('funk')},{t:'Disco',p:dr('disco')},{t:'Bossa nova',p:dr('bossa')}]},
  {id:'viradas',shape:'triangle',color:'var(--text)',title:'Viradas',text:'Sair do groove, fazer a virada e voltar no prato.',items:[
    {t:'Virada de 1 tempo',p:dr('virada1',1)},{t:'Virada de 2 tempos',p:dr('virada2',1)},{t:'Pelos tons',p:dr('pelostons',1)},{t:'Shuffle',soon:true}]}
];
