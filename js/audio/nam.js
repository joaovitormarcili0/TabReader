// TabReader · Neural Amp Modeler: leitura do .nam e motor da rede (sem DOM)
/* ---------- NAM (Neural Amp Modeler) ---------- */
// Lê o .nam (formatos 0.5 e 0.7) e devolve a estrutura usada pelo motor.
function namSpec(json,size){
  let m=json;
  if(json.architecture==='SlimmableContainer'){
    const subs=json.config.submodels,v=size==null?1:size;
    m=(subs.find(s=>v<s.max_value)||subs[subs.length-1]).model;
  }
  if(m.architecture!=='WaveNet')throw new Error('arquitetura não suportada: '+m.architecture);
  const c=m.config;
  if(c.head)throw new Error('head pós-pilha não suportado');
  const arrays=c.layers.map(L=>{
    const C=L.channels,B=L.bottleneck||C;
    const g=L.gating_mode?L.gating_mode.some(x=>x!=='none'):!!L.gated;
    if(g)throw new Error('camadas com gate não suportadas');
    for(const k of Object.keys(L))if(/film$/.test(k)&&L[k]&&L[k].active)throw new Error('FiLM não suportado');
    if((L.groups_input||1)!==1||(L.groups_input_mixin||1)!==1||(L.layer1x1&&L.layer1x1.groups!==1))throw new Error('grupos não suportados');
    if(L.head1x1&&L.head1x1.active)throw new Error('head1x1 não suportado');
    const acts=Array.isArray(L.activation)?L.activation:L.dilations.map(()=>L.activation);
    return {inSize:L.input_size,cond:L.condition_size,C,B,
      l1x1:L.layer1x1?!!L.layer1x1.active:true,
      layers:L.dilations.map((d,i)=>{
        const a=acts[i],t=typeof a==='string'?a:a.type;
        if(t!=='Tanh'&&t!=='LeakyReLU')throw new Error('ativação não suportada: '+t);
        return {d,K:L.kernel_sizes?L.kernel_sizes[i]:L.kernel_size,leaky:t==='LeakyReLU'?(a.negative_slope!=null?a.negative_slope:0.01):null};
      }),
      head:L.head?{K:L.head.kernel_size,out:L.head.out_channels,bias:!!L.head.bias}:{K:1,out:L.head_size,bias:!!L.head_bias}};
  });
  return {arrays,weights:Float32Array.from(m.weights)};
}
function b64f32(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer);}

/* Motor da rede. Roda na thread de áudio (AudioWorklet) ou, sem ela, num ScriptProcessor.
   Validado contra a biblioteca oficial neural-amp-modeler 0.13: erro máximo ~7e-7 (precisão de float32). */
function namEngine(){
  function namTanh(x){
    if(x>4.97)return 1;if(x<-4.97)return -1;
    const x2=x*x;
    return x*(135135+x2*(17325+x2*(378+x2)))/(135135+x2*(62370+x2*(3150+x2*28)));
  }
  function ringOf(span,C){let s=1;while(s<span+1)s<<=1;return {mask:s-1,ring:new Float32Array(s*C)};}
  class NamNet{
    constructor(spec){
      const w=spec.weights;let p=0;
      const take=n=>{const a=w.slice(p,p+n);p+=n;return a;};
      const convW=(O,I,K)=>{const raw=take(O*I*K),W=new Float32Array(K*O*I);   // [saída][entrada][tap] -> [tap][saída][entrada]
        for(let o=0;o<O;o++)for(let i=0;i<I;i++)for(let k=0;k<K;k++)W[(k*O+o)*I+i]=raw[(o*I+i)*K+k];return W;};
      this.rf=0;
      this.arrays=spec.arrays.map(S=>{
        const {C,B}=S,A={C,B,inSize:S.inSize,l1x1:S.l1x1,layers:[]};
        A.rech=take(C*S.inSize);
        for(const L of S.layers){
          const Ly={d:L.d,K:L.K,leaky:L.leaky};
          Ly.Wc=convW(B,C,L.K);Ly.bc=take(B);Ly.Wm=take(B*S.cond);
          if(S.l1x1){Ly.W1=take(C*B);Ly.b1=take(C);}
          Object.assign(Ly,ringOf((L.K-1)*L.d,C));
          A.layers.push(Ly);this.rf+=(L.K-1)*L.d;
        }
        A.hK=S.head.K;A.hOut=S.head.out;
        A.hW=convW(S.head.out,B,S.head.K);A.hb=S.head.bias?take(S.head.out):new Float32Array(S.head.out);
        A.h=ringOf(S.head.K-1,B);this.rf+=S.head.K-1;
        return A;
      });
      this.headScale=w[p++];
      if(p!==w.length)throw new Error('pesos: esperados '+p+', o arquivo tem '+w.length);
      const mx=Math.max(...this.arrays.map(a=>Math.max(a.C,a.B,a.hOut,a.inSize)));
      this.cur=new Float32Array(mx);this.nxt=new Float32Array(mx);this.z=new Float32Array(mx);
      this.acc=new Float32Array(mx);this.hout=new Float32Array(mx);this.xin=new Float32Array(mx);
      this.pos=0;
    }
    process(inp,out,n){
      const arrs=this.arrays,z=this.z,acc=this.acc,hout=this.hout,xin=this.xin;
      for(let t=0;t<n;t++){
        const x=inp[t],pos=this.pos;
        xin[0]=x;let inSize=1,prevHead=0;
        for(let ai=0;ai<arrs.length;ai++){
          const A=arrs[ai],C=A.C,B=A.B;
          let cur=this.cur,nxt=this.nxt;
          for(let o=0;o<C;o++){let s=0;const r=o*inSize;for(let i=0;i<inSize;i++)s+=A.rech[r+i]*xin[i];cur[o]=s;}
          for(let o=0;o<B;o++)acc[o]=ai>0&&o<prevHead?hout[o]:0;
          for(let li=0;li<A.layers.length;li++){
            const L=A.layers[li],ring=L.ring,mask=L.mask,K=L.K,d=L.d,Wc=L.Wc;
            const b0=(pos&mask)*C;
            for(let i=0;i<C;i++)ring[b0+i]=cur[i];
            for(let o=0;o<B;o++)z[o]=L.bc[o]+L.Wm[o]*x;
            for(let k=0;k<K;k++){                     // conv causal dilatada: tap K-1 = agora
              const bb=((pos-(K-1-k)*d)&mask)*C,base=k*B*C;
              for(let o=0;o<B;o++){let s=0;const r=base+o*C;for(let i=0;i<C;i++)s+=Wc[r+i]*ring[bb+i];z[o]+=s;}
            }
            if(L.leaky!==null){const sl=L.leaky;for(let o=0;o<B;o++){const v=z[o];z[o]=v>0?v:sl*v;}}
            else for(let o=0;o<B;o++)z[o]=namTanh(z[o]);
            for(let o=0;o<B;o++)acc[o]+=z[o];
            if(A.l1x1){
              const W1=L.W1;
              for(let o=0;o<C;o++){let s=cur[o]+L.b1[o];const r=o*B;for(let i=0;i<B;i++)s+=W1[r+i]*z[i];nxt[o]=s;}
              const tmp=cur;cur=nxt;nxt=tmp;
            }
          }
          const H=A.h,hb0=(pos&H.mask)*B;             // cabeça: conv causal sobre o acumulado
          for(let i=0;i<B;i++)H.ring[hb0+i]=acc[i];
          for(let o=0;o<A.hOut;o++)hout[o]=A.hb[o];
          for(let k=0;k<A.hK;k++){
            const bb=((pos-(A.hK-1-k))&H.mask)*B,base=k*A.hOut*B;
            for(let o=0;o<A.hOut;o++){let s=0;const r=base+o*B;for(let i=0;i<B;i++)s+=A.hW[r+i]*H.ring[bb+i];hout[o]+=s;}
          }
          prevHead=A.hOut;
          for(let i=0;i<C;i++)xin[i]=cur[i];inSize=C;
          this.cur=cur;this.nxt=nxt;
        }
        out[t]=this.headScale*hout[0];
        this.pos=(this.pos+1)|0;
      }
    }
  }
  // aquece a rede com silêncio, tira o DC de repouso e pula o cálculo quando a entrada está em silêncio
  class NamRunner{
    constructor(spec){
      this.net=new NamNet(spec);
      const zin=new Float32Array(128),zout=new Float32Array(128);
      for(let i=0;i<this.net.rf+128;i+=128)this.net.process(zin,zout,128);
      this.dc=zout[127];this.quiet=this.net.rf+1;this.zero=new Float32Array(128);
    }
    run(i,o){
      let silent=true;
      if(i)for(let k=0;k<i.length;k++)if(i[k]>1e-6||i[k]<-1e-6){silent=false;break;}
      if(silent&&this.quiet>this.net.rf){o.fill(0);return;}   // em silêncio a rede não muda: economiza CPU
      this.quiet=silent?this.quiet+o.length:0;
      if(!i){if(this.zero.length<o.length)this.zero=new Float32Array(o.length);i=this.zero;}
      this.net.process(i,o,o.length);
      for(let k=0;k<o.length;k++)o[k]-=this.dc;
    }
  }
  return {NamNet,NamRunner};
}
function namProcessorMain(E){
  registerProcessor('nam-amp',class extends AudioWorkletProcessor{
    constructor(opt){super();this.r=new E.NamRunner(opt.processorOptions.spec);}
    process(inputs,outputs){
      const o=outputs[0][0];if(o)this.r.run(inputs[0]&&inputs[0][0],o);
      return true;
    }
  });
}
export {namSpec,b64f32,namEngine,namProcessorMain};
