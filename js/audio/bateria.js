// TabReader · bateria sintetizada (sem DOM: gera amostras em Float32Array)
/* Cada peça é sintetizada uma vez por contexto (3 variações, para repetições não soarem iguais):
   bumbo e tons = seno com queda de afinação + estalo; caixa = pele + esteira (ruído filtrado);
   chimbal e pratos = soma de ondas quadradas "metálicas" + ruído, filtrados no agudo. */

/* Biquad simples (RBJ) aplicado num vetor. */
function biquad(x,type,f,q,sr){
  const w=2*Math.PI*f/sr,c=Math.cos(w),a=Math.sin(w)/(2*q);
  let b0,b1,b2,a0=1+a,a1=-2*c,a2=1-a;
  if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=(1-c)/2;}
  else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2;}
  else{b0=a;b1=0;b2=-a;}                          // passa-banda
  const y=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;
  for(let i=0;i<x.length;i++){
    const v=(b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2)/a0;
    x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v;
  }
  return y;
}
const METAL=[205.3,304.4,369.6,522.7,540,800];   // razões "metálicas" (caixa de ritmos clássica)
function metal(n,sr,scale,rnd){
  const out=new Float32Array(n),ph=METAL.map(()=>rnd());
  for(let i=0;i<n;i++){let v=0;for(let k=0;k<6;k++){const p=(i*METAL[k]*scale/sr+ph[k])%1;v+=p<0.5?1:-1;}out[i]=v/6;}
  return out;
}
function noise(n,rnd){const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=rnd()*2-1;return o;}
function peakTo(x,p){let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const g=m?p/m:0;for(let i=0;i<x.length;i++)x[i]*=g;return x;}
const env=(t,dec)=>Math.exp(-t/dec);

/* Tambor afinado: frequência que cai de f0 até f1, decaimento dec, estalo e um pouco de ruído. */
function drum(sr,{f0,f1,fall,dec,click,nz,ndec},rnd){
  const n=Math.floor(sr*dec*6),o=new Float32Array(n);let ph=0;
  for(let i=0;i<n;i++){
    const t=i/sr,f=f1+(f0-f1)*Math.exp(-t/fall);ph+=2*Math.PI*f/sr;
    o[i]=Math.sin(ph)*env(t,dec);
  }
  const cl=biquad(noise(Math.floor(sr*0.01),rnd),'lp',3500,0.7,sr);
  for(let i=0;i<cl.length;i++)o[i]+=cl[i]*click*(1-i/cl.length);
  if(nz){const z=biquad(noise(n,rnd),'bp',f0*2.5,0.8,sr);for(let i=0;i<n;i++)o[i]+=z[i]*nz*env(i/sr,ndec);}
  return o;
}
const SPEC={
  BD:(sr,r)=>peakTo(drum(sr,{f0:150,f1:48,fall:0.035,dec:0.22,click:0.6,nz:0},r),0.95),
  T1:(sr,r)=>peakTo(drum(sr,{f0:230,f1:175,fall:0.08,dec:0.28,click:0.25,nz:0.25,ndec:0.05},r),0.75),
  T2:(sr,r)=>peakTo(drum(sr,{f0:185,f1:140,fall:0.09,dec:0.32,click:0.25,nz:0.25,ndec:0.05},r),0.75),
  FT:(sr,r)=>peakTo(drum(sr,{f0:130,f1:95,fall:0.1,dec:0.4,click:0.25,nz:0.25,ndec:0.06},r),0.8),
  SD:(sr,r)=>{
    const n=Math.floor(sr*0.5),o=new Float32Array(n);
    for(let i=0;i<n;i++){const t=i/sr;o[i]=(Math.sin(2*Math.PI*185*t)*0.7+Math.sin(2*Math.PI*330*t)*0.4)*env(t,0.06);}
    const z=biquad(biquad(noise(n,r),'hp',1500,0.7,sr),'lp',9000,0.7,sr);
    for(let i=0;i<n;i++)o[i]+=z[i]*1.4*env(i/sr,0.11);
    return peakTo(o,0.85);
  },
  HH:(sr,r)=>hat(sr,r,0.045,0.38),
  HO:(sr,r)=>hat(sr,r,0.35,0.36),               // chimbal aberto
  HF:(sr,r)=>hat(sr,r,0.03,0.25),               // chimbal de pé
  CC:(sr,r)=>cym(sr,r,1.4,4500,0.5),
  RD:(sr,r)=>{
    const o=cym(sr,r,1.1,6000,0.3),n=o.length;
    for(let i=0;i<n;i++){const t=i/sr;o[i]+=Math.sin(2*Math.PI*3400*t)*0.08*env(t,0.3);}   // "ping" da condução
    return peakTo(o,0.38);
  }
};
function hat(sr,r,dec,p){
  const n=Math.floor(sr*dec*5),m=metal(n,sr,1.9,r),z=noise(n,r),o=new Float32Array(n);
  for(let i=0;i<n;i++)o[i]=(m[i]*0.7+z[i]*0.4)*env(i/sr,dec);
  return peakTo(biquad(biquad(o,'hp',7000,0.7,sr),'bp',10000,0.6,sr),p);
}
function cym(sr,r,dec,hp,p){
  const n=Math.floor(sr*dec*3.5),m=metal(n,sr,1.4,r),z=noise(n,r),o=new Float32Array(n);
  for(let i=0;i<n;i++){const t=i/sr;o[i]=(m[i]*0.5+z[i]*0.7)*(env(t,dec)*0.85+0.15*env(t,0.05));}
  return peakTo(biquad(o,'hp',hp,0.7,sr),p);
}
export const DRUM_SOUNDS=Object.keys(SPEC);
/* Amostra de uma peça ('HO' = chimbal aberto). rnd: gerador aleatório (testes passam um com semente). */
export function drumSample(piece,sr,rnd=Math.random){
  const f=SPEC[piece]||SPEC.SD;
  return f(sr,rnd);
}
