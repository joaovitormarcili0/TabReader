// TabReader · bateria: grade de raias (uma por peça) + mini kit visto de cima
/* A grade mostra 2 compassos por vez (1 no celular): ✕ pratos e chimbal, ● tambores, ○ nota fantasma.
   A coluna que toca fica em vermelho e uma linha acompanha o tempo, inclusive nas pausas.
   O kit acende a peça e mostra o membro (MD/ME mãos, PD/PE pés). Cores: classes .dk-* e .kit (css/telas.css). */
import {limbsOf,DRUM_PIECES} from '../core/parser.js';
const NS='http://www.w3.org/2000/svg';
function el(name,attrs,parent){const e=document.createElementNS(NS,name);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function txt(parent,x,y,s,attrs){const t=el('text',{x,y,...attrs},parent);t.textContent=s;return t;}

export const PIECE_NAME={CC:'Prato',RD:'Condução',HH:'Chimbal',SD:'Caixa',T1:'Tom 1',T2:'Tom 2',FT:'Surdo',BD:'Bumbo',HF:'Chimbal (pé)'};
export const LIMB_NAME={MD:'mão direita',ME:'mão esquerda',PD:'pé direito',PE:'pé esquerdo'};
const KIT=[['CC',60,46,34],['HH',58,128,30],['SD',104,176,32],['T1',150,78,26],['T2',222,78,28],['FT',290,172,34],['BD',192,170,42],['RD',300,64,36]];

/* gridSvg: <svg> da grade · kitSvg: <svg> do kit (opcional, o Palco não usa) */
export function createDrums(gridSvg,kitSvg){
  let C=null,G=null,page=-1,raf=0,lastI=-1;
  /* c: {steps, lanes (peças da tab), cpb, len, pos: ()=>posição atual em colunas, playing: ()=>bool} */
  function build(c){C=c;page=-1;G=null;draw(0);place(-1);if(lastI>=0)mark(lastI);if(kitSvg)drawKit(lastI>=0&&C.steps[lastI]?C.steps[lastI].notes:[]);loop();}
  function perPage(){return (gridSvg.clientWidth&&gridSvg.clientWidth<560?4:8)*C.cpb;}
  function draw(pg){
    page=pg;gridSvg.innerHTML='';
    const lanes=C.lanes,per=perPage(),a=pg*per,steps=Math.max(0,Math.min(per,Math.max(C.len,1)-a));
    const W=Math.round(Math.min(720,Math.max(440,(gridSvg.clientWidth||720)*1.3)));
    const k=Math.max(1,W/(gridSvg.clientWidth||W)),fs=px=>Math.max(px,11*k);
    const L=Math.round(fs(12)*3.6),R=W-6,T=8,lh=Math.max(26,Math.min(36,220/lanes.length))*Math.max(1,k*0.8),cw=(R-L)/per;
    const hands=C.steps.some(s=>s.notes.some(n=>n.hand)),H=T+lanes.length*lh,foot=H+fs(12)*1.9+(hands?fs(12)*1.8:0);
    gridSvg.setAttribute('viewBox',`0 0 ${W} ${foot+4}`);
    el('rect',{x:L-4,y:T-4,width:steps*cw+8,height:lanes.length*lh+8,class:'dk-bg'},gridSvg);
    for(let q=0;q<=steps;q++){
      const t=a+q,bar=t%(4*C.cpb)===0,beat=t%C.cpb===0;
      el('line',{x1:L+q*cw,y1:T,x2:L+q*cw,y2:H,class:'dk-line'+(beat?'':' sub'),'stroke-width':bar?3:beat?1.4:0.6},gridSvg);
    }
    const yL=p=>T+lanes.indexOf(p)*lh+lh/2;
    lanes.forEach(p=>{
      el('line',{x1:L,y1:yL(p),x2:L+steps*cw,y2:yL(p),class:'dk-line sub','stroke-width':0.6},gridSvg);
      txt(gridSvg,L-8,yL(p),p,{class:'dk-lab','font-size':fs(12),'text-anchor':'end','dominant-baseline':'central'});
    });
    const ph=el('rect',{x:L,y:T-4,width:cw,height:lanes.length*lh+8,class:'dk-ph'},gridSvg);
    const phl=el('line',{x1:L,y1:T-6,x2:L,y2:H+6,class:'dk-phl'},gridSvg);
    const hits=el('g',{},gridSvg),cur=el('g',{},gridSvg);
    const r=Math.min(cw*0.36,lh*0.3);
    const drawHit=(g,n,t,on)=>{
      const x=L+(t-a+0.5)*cw,y=yL(n.piece);if(y==null||isNaN(y))return;
      const cls=on?' on':'';
      if(n.type==='g')el('circle',{cx:x,cy:y,r:r*0.62,class:'dk-g'+cls},g);
      else if(n.type==='x'){const d=r*(on?1.05:0.85);el('path',{d:`M${x-d} ${y-d} L${x+d} ${y+d} M${x+d} ${y-d} L${x-d} ${y+d}`,class:'dk-x'+cls},g);}
      else el('circle',{cx:x,cy:y,r:on?r*1.2:r,class:'dk-o'+cls+(n.piece==='HH'?' open':'')},g);
      if(n.accent&&!on)el('path',{d:`M${x-r*0.7} ${y-lh*0.42} L${x} ${y-lh*0.32} L${x-r*0.7} ${y-lh*0.22}`,class:'dk-acc'},g);
    };
    C.steps.forEach(s=>{if(s.t>=a&&s.t<a+per)s.notes.forEach(n=>drawHit(hits,n,s.t,false));});
    const cnt=['','e','&','a'];
    for(let q=0;q<steps;q++){
      const t=a+q,beat=t%C.cpb===0,x=L+(q+0.5)*cw;
      const lab=beat?String(Math.floor(t/C.cpb)%4+1):(C.cpb===4?cnt[t%4]:'');
      if(lab)txt(gridSvg,x,H+fs(12)*1.4,lab,{class:'dk-cnt'+(beat?' beat':''),'font-size':beat?fs(12):fs(10.5),'text-anchor':'middle'});
    }
    if(hands){
      txt(gridSvg,L-8,H+fs(12)*3.2,'MÃOS',{class:'dk-lab','font-size':fs(10),'text-anchor':'end'});
      C.steps.forEach(s=>{if(s.t<a||s.t>=a+per)return;const h=s.notes.find(n=>n.hand);if(h)txt(gridSvg,L+(s.t-a+0.5)*cw,H+fs(12)*3.2,h.hand,{class:'dk-hand','font-size':fs(11.5),'text-anchor':'middle'});});
    }
    G={a,per,L,cw,ph,phl,cur,drawHit};
  }
  function place(pos){                               // linha do tempo e coluna atual
    if(!G)return;
    const pg=Math.floor(Math.max(pos,0)/G.per);if(pg!==page){draw(pg);if(lastI>=0)mark(lastI);}
    const x=G.L+(pos-G.a)*G.cw,col=Math.floor(pos-G.a);
    G.phl.setAttribute('x1',x);G.phl.setAttribute('x2',x);
    G.ph.setAttribute('x',G.L+col*G.cw);
    const vis=pos>=G.a&&pos<G.a+G.per;
    G.ph.style.display=G.phl.style.display=vis?'':'none';
  }
  function mark(i){
    const st=C.steps[i];if(!st||!G)return;
    G.cur.innerHTML='';lastI=i;
    if(st.t>=G.a&&st.t<G.a+G.per)st.notes.forEach(n=>G.drawHit(G.cur,n,st.t,true));
  }
  function loop(){
    cancelAnimationFrame(raf);
    const f=()=>{if(C&&C.playing())place(C.pos());raf=requestAnimationFrame(f);};
    raf=requestAnimationFrame(f);
  }
  /* i: passo atual (tocando ou andando nota a nota) */
  function render(i){
    const st=C.steps[i];if(!st)return;
    if(!C.playing())place(st.t);
    else if(Math.floor(st.t/G.per)!==page)place(st.t);
    mark(i);
    if(kitSvg)drawKit(st.notes);
  }
  function renderCount(){lastI=-1;if(G)G.cur.innerHTML='';if(kitSvg)drawKit([]);}
  function clear(){renderCount();if(G)place(-1);}
  function drawKit(notes){
    const limbs=limbsOf(notes),on={};notes.forEach((n,k)=>{on[n.piece==='HF'?'HH':n.piece]=limbs[k];});
    kitSvg.setAttribute('viewBox','0 0 340 250');kitSvg.innerHTML='';
    KIT.slice().sort((x,y)=>y[3]-x[3]).forEach(([p,x,y,r])=>{
      const g=el('g',{class:'kp'+(on[p]?' on':'')},kitSvg);
      el('circle',{cx:x,cy:y,r},g);
      txt(g,x,y,p,{'font-size':12,'text-anchor':'middle','dominant-baseline':'central'});
      if(on[p]){const t=el('g',{class:'kl'},kitSvg);el('rect',{x:x-17,y:y+r+4,width:34,height:18},t);txt(t,x,y+r+13,on[p],{'font-size':10.5,'text-anchor':'middle','dominant-baseline':'central'});}
    });
  }
  function destroy(){cancelAnimationFrame(raf);}
  return {build,render,renderCount,clear,destroy};
}
/* Peças usadas na tab, na ordem do kit. */
export function lanesOf(steps){
  const u=new Set();steps.forEach(s=>s.notes.forEach(n=>u.add(n.piece)));
  return DRUM_PIECES.filter(p=>u.has(p));
}
