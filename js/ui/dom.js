// TabReader · utilitários de DOM e formatação
export const $=(sel,root=document)=>root.querySelector(sel);
export const $$=(sel,root=document)=>[...root.querySelectorAll(sel)];
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function html(str){const t=document.createElement('template');t.innerHTML=str.trim();return t.content;}

/* Formas Bauhaus: círculo, quadrado, quarto de círculo, triângulo, anel. */
export const SHAPES=['circle','square','quarter','triangle','ring'];
export function shapeSvg(kind,size=34,color){
  const s=size,c=color||'currentColor';
  const body={
    circle:`<circle cx="${s/2}" cy="${s/2}" r="${s/2-1}" fill="${c}"/>`,
    square:`<rect x="1" y="1" width="${s-2}" height="${s-2}" fill="${c}"/>`,
    quarter:`<path d="M1 ${s-1} A${s-2} ${s-2} 0 0 1 ${s-1} 1 L${s-1} ${s-1} Z" fill="${c}"/>`,
    triangle:`<path d="M${s/2} 1 L${s-1} ${s-1} L1 ${s-1} Z" fill="${c}"/>`,
    ring:`<circle cx="${s/2}" cy="${s/2}" r="${s/2-2}" fill="none" stroke="${c}" stroke-width="2.5"/>`
  }[kind];
  return `<svg class="shape" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true">${body}</svg>`;
}
/* Cor e forma estáveis para cada item (mesmo id = mesma "capa"). */
export function coverOf(id){
  let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;
  const k=Math.abs(h);
  return {shape:SHAPES[k%4],color:['var(--accent)','var(--blue)','var(--yellow)','var(--text)'][(k>>3)%4]};
}

export function ago(ts){
  if(!ts)return '—';
  const m=Math.round((Date.now()-ts)/60000);
  if(m<1)return 'agora';
  if(m<60)return 'há '+m+' min';
  const h=Math.round(m/60);if(h<24)return 'há '+h+' h';
  const d=Math.round(h/24);if(d===1)return 'ontem';if(d<7)return 'há '+d+' dias';
  const w=Math.round(d/7);return w===1?'há 1 semana':'há '+w+' semanas';
}

let toastT=0;
export function toast(msg){
  let el=$('.toast');
  if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.appendChild(el);}
  el.textContent=msg;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true;},2600);
}

/* Segmentado: <div class="seg" data-name="x"> com botões data-v. */
export function segHtml(name,opts,value,label){
  return `<div class="seg" role="group" aria-label="${esc(label||name)}" data-seg="${esc(name)}">`+
    opts.map(([v,t])=>`<button type="button" data-v="${esc(v)}" aria-pressed="${String(v)===String(value)}">${esc(t)}</button>`).join('')+'</div>';
}
export function bindSeg(root,name,fn){
  const g=root.querySelector(`[data-seg="${name}"]`);if(!g)return;
  g.addEventListener('click',e=>{
    const b=e.target.closest('button[data-v]');if(!b)return;
    g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    fn(b.dataset.v);
  });
}
export function setSeg(root,name,value){
  const g=root.querySelector(`[data-seg="${name}"]`);if(!g)return;
  g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===String(value))));
}

/* Alça que muda a altura de um textarea (mouse, dedo e teclado). */
export function attachGrip(ta,grip,storeKey){
  const MIN=160,max=()=>Math.max(MIN,Math.round(window.innerHeight*2));
  const setH=px=>{const v=Math.min(max(),Math.max(MIN,Math.round(px)));ta.style.height=v+'px';
    try{localStorage.setItem(storeKey,v);}catch(e){}};
  try{const v=+localStorage.getItem(storeKey);if(v)setH(v);}catch(e){}
  let y0=0,h0=0;
  grip.addEventListener('pointerdown',e=>{e.preventDefault();y0=e.clientY;h0=ta.getBoundingClientRect().height;grip.setPointerCapture(e.pointerId);grip.classList.add('drag');});
  grip.addEventListener('pointermove',e=>{if(grip.classList.contains('drag'))setH(h0+e.clientY-y0);});
  const end=e=>{if(grip.classList.contains('drag')&&e.type==='pointerup')setH(h0+e.clientY-y0);grip.classList.remove('drag');};
  grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end);
  grip.addEventListener('keydown',e=>{const h=ta.getBoundingClientRect().height;
    if(e.key==='ArrowDown'){e.preventDefault();setH(h+40);}else if(e.key==='ArrowUp'){e.preventDefault();setH(h-40);}});
  grip.addEventListener('dblclick',()=>setH(ta.scrollHeight+4));
}

/* Símbolo de cada instrumento: 6 linhas finas (guitarra), 4 grossas (baixo), kit visto de cima (bateria). */
export const INST_NOME={guitarra:'Guitarra',baixo:'Baixo',bateria:'Bateria'};
export function instGlyph(inst,s=26){
  const o=`<svg class="glyph" width="${s}" height="${s}" viewBox="0 0 26 26" aria-hidden="true">`;
  if(inst==='baixo')return o+[0,1,2,3].map(i=>`<line x1="2" y1="${5+i*5.3}" x2="24" y2="${5+i*5.3}" stroke="currentColor" stroke-width="${2+i*0.5}"/>`).join('')+'</svg>';
  if(inst==='bateria')return o+'<circle cx="13" cy="16" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="5" cy="7" r="4" fill="currentColor"/><circle cx="21" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  return o+[0,1,2,3,4,5].map(i=>`<line x1="2" y1="${4+i*3.6}" x2="24" y2="${4+i*3.6}" stroke="currentColor" stroke-width="1.2"/>`).join('')+'</svg>';
}
