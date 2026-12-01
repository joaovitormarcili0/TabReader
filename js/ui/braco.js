// TabReader · braço minimalista em SVG (linhas sobre papel no claro, linhas claras sobre preto no escuro)
/* Camada estática (cordas, trastes, números, notas "fantasma") em build(); camada dinâmica
   (nota atual, próxima, rastro, técnicas) em render(i). Cores vêm das classes .nk-* e .n-*
   (css/telas.css), então o braço segue o tema sem redesenhar. */
import {TUNING,SNAME,NN,pcOf,degreeOf} from '../core/teoria.js';
const NS='http://www.w3.org/2000/svg';
function el(name,attrs,parent){const e=document.createElementNS(NS,name);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}
function txt(parent,x,y,s,attrs){const t=el('text',{x,y,...attrs},parent);t.textContent=s;return t;}

export function createNeck(svg){
  let G=null,C={};
  const label=n=>C.label==='degree'?degreeOf(n,C.key,C.scale):C.label==='name'?NN[pcOf(n)]:String(n.fret);
  const isTonic=n=>C.showTonic&&pcOf(n)===C.key;

  /* c: {notes (as que definem a janela e as fantasmas), label:'fret'|'degree'|'name', key, scale,
         showTonic, scalePcs (exercício: escala inteira em volta), range:'fit'|'full', ghost, exercise,
         snames/tuning (baixo: 4 ou 5 cordas, mais grossas), changed (cordas fora da afinação padrão),
         capo (casa do capotraste: as casas da tab contam a partir dele)} */
  function build(c){
    C=c;svg.innerHTML='';
    const names=c.snames||SNAME,tun=c.tuning||TUNING,NS_=names.length,bass=NS_<6;
    const cp=c.capo||0,fr=c.notes.map(n=>n.fret+cp);
    const maxF=fr.length?Math.max(...fr):12,minF=fr.length?Math.min(...fr):1;
    let lo,hi;
    if(c.range==='full'){lo=0;hi=Math.max(12,maxF);}
    else if(c.exercise){lo=Math.max(0,minF-3);if(lo===1)lo=0;hi=Math.max(maxF+3,(lo||1)+8);}
    else{lo=minF===0?0:Math.max(1,minF-1);hi=Math.max(maxF,(lo||1)+8);}
    const start=Math.max(lo,1),nF=hi-start+1;
    // largura lógica menor em tela estreita: notas e números maiores no celular
    const W=Math.round(Math.min(720,Math.max(440,(svg.clientWidth||720)*1.3)));
    const left=lo===0?92:44,right=W-12,sp=bass?50:46,top=46,bottom=top+(NS_-1)*sp;
    const H=bottom+52,fw=(right-left)/nF;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const k=Math.max(1,W/(svg.clientWidth||W)),fs=px=>Math.max(px,12*k);   // ~12 px reais em tela estreita
    const xF=f=>f===0?left-34:left+(f-start+0.5)*fw;   // corda solta: antes da pestana, longe do nome
    const yS=s=>top+s*sp;
    const r=Math.min(17,fw*0.36,sp*0.38);
    const cl=f=>Math.min(hi,Math.max(lo,f+cp));    // casa da tab → casa no braço (capotraste)

    el('rect',{x:left-8,y:top-26,width:right-left+16,height:bottom-top+52,class:'nk-bg'},svg);
    for(let s=0;s<NS_;s++){
      el('line',{x1:lo===0?left-58:left,y1:yS(s),x2:right,y2:yS(s),class:'nk-ink','stroke-width':(bass?2.4+s*0.9:1+s*0.35).toFixed(2)},svg);
      const ch=c.changed&&c.changed[s];          // corda fora da padrão: nome forte e sublinhado
      txt(svg,16,yS(s),names[s],{class:'nk-lab'+(ch?' chg':''),'font-size':Math.min(fs(ch?16:15),26),'text-anchor':'middle','dominant-baseline':'central'});
      if(ch)el('line',{x1:5,y1:yS(s)+fs(11),x2:27,y2:yS(s)+fs(11),class:'nk-chg'},svg);
    }
    for(let q=0;q<=nF;q++){
      const x=left+q*fw,nut=q===0&&start===1;
      el('line',{x1:x,y1:top-26,x2:x,y2:bottom+26,class:'nk-ink','stroke-width':nut?7:3},svg);
    }
    if(cp>=start&&cp<=hi){                          // capotraste: barra logo antes do traste da casa dele
      const x=left+(cp-start+1)*fw-Math.min(10,fw*0.16);
      el('rect',{x:x-5,y:top-30,width:10,height:bottom-top+60,class:'nk-capo'},svg);
      txt(svg,x,top-36,'CAPO',{class:'nk-capolab','font-size':fs(11),'text-anchor':'middle'});
    }
    for(let f=start;f<=hi;f++){
      const mk=[3,5,7,9,12,15,17,19,21,24].includes(f);
      txt(svg,xF(f),bottom+46,f,{class:'nk-lab'+(mk?' on':''),'font-size':Math.min(fs(15),Math.max(15,fw*0.5)),'text-anchor':'middle'});
    }
    const lab=(g,x,y,s,size)=>txt(g,x,y,s,{'font-size':size*(String(s).length>2?0.8:1),'text-anchor':'middle','dominant-baseline':'central'});
    if(c.ghost&&c.scalePcs){                       // exercício: escala inteira em volta, tracejada
      const used=new Set(c.notes.map(n=>n.string+'|'+n.fret)),pcs=new Set(c.scalePcs);
      for(let s=0;s<NS_;s++)for(let f=lo;f<=hi;f++){
        const n={string:s,fret:f,midi:tun[s]+f};if(!pcs.has(pcOf(n))||used.has(s+'|'+f))continue;
        const g=el('g',{class:'n-scale'+(isTonic(n)?' ton':'')},svg);
        el('circle',{cx:xF(f),cy:yS(s),r:r*0.7},g);lab(g,xF(f),yS(s),label(n),Math.max(r*0.62,10*k));
      }
    }
    if(c.ghost){
      const seen=new Set();
      c.notes.forEach(n=>{
        const key=n.string+'|'+n.fret;if(seen.has(key))return;seen.add(key);
        const g=el('g',{class:isTonic(n)?'n-ton':'n-pos'},svg);
        el('circle',{cx:xF(cl(n.fret)),cy:yS(n.string),r},g);lab(g,xF(cl(n.fret)),yS(n.string),label(n),Math.min(Math.max(r*0.9,11*k),r*1.1));
      });
    }
    G={dyn:el('g',{},svg),xF,yS,r,cl,fs,k,lab};
  }

  /* i: passo atual; o: {steps, a, b, loop} */
  function render(i,o){
    if(!G)return;
    const g=G.dyn;g.innerHTML='';
    const {xF,yS,r,cl,fs,lab}=G,st=o.steps[i];if(!st)return;
    const a=o.a||0,b=o.b==null?o.steps.length-1:o.b;
    const nx=i<b?o.steps[i+1]:(o.loop?o.steps[a]:null);
    if(nx)nx.notes.forEach(n=>el('circle',{cx:xF(cl(n.fret)),cy:yS(n.string),r:r+7,class:'n-next'},g));
    [3,2,1].forEach(q=>{                           // rastro: só notas do trecho
      const p=i-q>=a?o.steps[i-q]:null;if(!p)return;
      p.notes.forEach(n=>el('circle',{cx:xF(cl(n.fret)),cy:yS(n.string),r,class:'n-trail',style:`opacity:${[0,.9,.6,.35][q]}`},g));
    });
    const pv=i-1>=a?o.steps[i-1]:null;
    if(pv){const p=pv.notes[0],c=st.notes[0];
      if(p.string!==c.string||p.fret!==c.fret)el('line',{x1:xF(cl(p.fret)),y1:yS(p.string),x2:xF(cl(c.fret)),y2:yS(c.string),class:'n-link'},g);}
    st.notes.forEach(n=>{
      const x=xF(cl(n.fret)),y=yS(n.string);
      if(n.tech){                                  // ligado ou slide: linha que cresce da casa de origem
        const ff=n.from!=null?n.from:n.fret-2,fx=xF(cl(ff)),len=Math.abs(x-fx);
        if(len>1){
          el('line',{x1:fx,y1:y,x2:x,y2:y,class:'n-tech draw',style:'--len:'+len},g);
          txt(g,(x+fx)/2,y-r-12,n.tech==='h'?'H':n.tech==='p'?'P':(n.from!=null&&n.from>n.fret?'↘':'↗'),{class:'n-techlab rise','font-size':fs(18),'text-anchor':'middle'});
        }
      }
      el('circle',{cx:x,cy:y,r:r+12,class:'n-curring pop'},g);
      el('circle',{cx:x,cy:y,r:r+5,class:'n-cur pop'},g);
      const t=lab(g,x,y,label(n),Math.min(r*1.25,24));t.setAttribute('class','n-curtxt pop');
      if(n.bendTo!=null){                          // bend: seta com o valor (½, 1, 1½, 2)
        const y1=y-r-14,y2=y1-26,d=n.bendTo-n.fret;
        el('path',{d:`M${x} ${y1} L${x} ${y2} M${x-8} ${y2+10} L${x} ${y2} L${x+8} ${y2+10}`,class:'n-bend rise'},g);
        txt(g,x+14,y2+6,(({1:'½',2:'1',3:'1½',4:'2'})[d]||d+'st')+(n.relTo!=null?' ↘':''),{class:'n-bendlab rise','font-size':fs(17)});
      }
      if(n.vib){const yy=y+r+16;el('path',{d:`M${x-22} ${yy} q6 -8 11 0 t11 0 t11 0 t11 0`,class:'n-vib rise'},g);}
    });
  }
  /* Contagem: anel onde a mão vai entrar. */
  function renderCount(notes){
    if(!G)return;const g=G.dyn;g.innerHTML='';
    notes.forEach(n=>el('circle',{cx:G.xF(G.cl(n.fret)),cy:G.yS(n.string),r:G.r+7,class:'n-next count'},g));
  }
  function clear(){if(G)G.dyn.innerHTML='';}
  return {build,render,renderCount,clear,label};
}
