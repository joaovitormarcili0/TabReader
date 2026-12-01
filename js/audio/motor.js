// TabReader · motor de áudio: corda física, timbres (SD-1 e limpa), baixo, bateria, metrônomo
import {TUNING} from '../core/teoria.js';
import {drumSample} from './bateria.js';
import {CAB_IR_SR,CAB_IR_B64} from '../dados/ir-ac30.js';
import {SD1_CFG,SD1_MODES} from '../dados/sd1.js';
import {namSpec,b64f32,namEngine,namProcessorMain} from './nam.js';

/* Estado do módulo. configure() liga o motor às configurações e aos passos da música:
   settings: {timbre:'sd1'|'clean', sd1, sound, metro, countIn, vol:{count,metro,som} (0–100)}
   steps(): passos atuais · ups(): unidades de coluna por segundo (BPM efetivo) */
let ac=null,S={timbre:'sd1',sd1:'Drive-III',sound:true,metro:false,countIn:true};
let cfg={steps:()=>[],ups:()=>6};
export function configure(o){cfg=Object.assign({},cfg,o);if(o.settings){S=o.settings;applyVolumes();}}
export const getContext=()=>ac;
/* Volumes (0–100, padrão 70): ganho relativo em curva quadrática; 100 ≈ +6 dB, 0 = mudo. */
export const VOL_PADRAO=70;
export function volGain(v){const x=Math.max(0,Math.min(100,v==null?VOL_PADRAO:+v))/VOL_PADRAO;return x*x;}
const vol=k=>volGain(S.vol&&S.vol[k]);
export function applyVolumes(){if(ac&&somOut)somOut.gain.setTargetAtTime(vol('som'),ac.currentTime,0.02);}
export function changeTimbre(){if(ac){stopAll();BUF.clear();ensureAudio();}}   // ao trocar timbre ou modo do SD-1
/* Instrumento da música aberta: 'guitarra' | 'baixo' | 'bateria' (tuning: MIDI das cordas, de cima para baixo). */
let INS={inst:'guitarra',tuning:TUNING};
export function setInstrument(inst,tuning){
  inst=inst||'guitarra';
  if(INS.inst!==inst)stopAll();
  INS={inst,tuning:tuning||TUNING};
}
/* Corda física (Karplus-Strong estendido): um ruído de palhetada circula numa
   linha de atraso com perdas e vira uma corda vibrando. Cada corda (0..5) tem no
   máximo uma voz; h/p/s mudam a altura da voz que já soa (legato, sem nova palhetada). */
const TIMBRES={
  // exc: dureza da palheta (0..1, mais alto = mais brilho) · pick: onde a palheta toca (fração da corda, a partir da ponte)
  // noise: raspada da palheta · t60: sustentação (s) por corda, e..E · damp: perda de agudos por corda (0..1)
  // pu: posição do captador (fração da corda) · res: ressonância do captador [Hz, Q]
  clean:{exc:0.6,pick:0.15,noise:0.06,t60:[3,3.3,3.6,4,4.4,4.8],damp:[0.45,0.5,0.6,0.7,0.8,0.9],pu:0.1,res:[4800,2.2]},
  sd1:{exc:0.58,pick:0.15,noise:0.06,t60:[3.2,3.5,3.8,4.2,4.6,5],damp:[0.5,0.55,0.65,0.75,0.85,0.95],pu:0.1,res:[4800,2.2]},
  // baixo tocado com os dedos: ataque macio, perto do braço, sustentação longa (G D A E B)
  baixo:{exc:0.32,pick:0.24,noise:0.015,t60:[5,5.5,6,6.5,7],damp:[0.6,0.65,0.7,0.75,0.8],pu:0.14,res:[2600,1.1]}
};
const BUF_SEC=3,BUF_VARIANTS=3;                   // 3 variações por nota: repetições não soam idênticas
const hz=m=>440*Math.pow(2,(m-69)/12);
const BUF=new Map();
let chain=null,master=null,irBuf=null,metroOut=null,somOut=null;
const voices=[null,null,null,null,null,null];

/* Atraso de fase (em amostras) dos filtros do laço, na frequência da nota:
   permite afinar exatamente, inclusive nas casas altas. */
function lossDelay(S_,w){return Math.atan2(S_*Math.sin(w),(1-S_)+S_*Math.cos(w))/w;}
function apDelay(C,w){return (Math.atan2(Math.sin(w),C+Math.cos(w))-Math.atan2(C*Math.sin(w),1+C*Math.cos(w)))/w;}
function apCoef(target,w){                        // coeficiente do passa-tudo com o atraso pedido (bisseção)
  let lo=-0.95,hi=0.95;                           // atraso cai quando C sobe
  for(let k=0;k<40;k++){const m=(lo+hi)/2;if(apDelay(m,w)>target)lo=m;else hi=m;}
  return (lo+hi)/2;
}
/* Um plano de vibração da corda (Karplus-Strong estendido): linha de atraso N,
   filtro de perda de agudos (um zero), passa-tudo para o atraso fracionário. */
function stringLoop(exc,len,period,S_,rho){
  const w=2*Math.PI/period;
  const N=Math.max(2,Math.floor(period-lossDelay(S_,w)-0.5));
  const C=apCoef(period-N-lossDelay(S_,w),w);
  const d=new Float32Array(len);
  for(let i=0;i<N&&i<len;i++)d[i]=exc[Math.floor(i*exc.length/N)];
  let apx=0,apy=0;
  for(let n=N;n<len;n++){
    const x=(1-S_)*d[n-N]+S_*(n-N-1>=0?d[n-N-1]:0);
    const y=C*x+apx-C*apy;apx=x;apy=y;
    d[n]=rho*y;
  }
  return d;
}
function stringBuffer(s,fret,variant){
  const tim=INS.inst==='baixo'?'baixo':S.timbre,midi=INS.tuning[s]+fret;
  const key=tim+'|'+s+'|'+midi+'|'+variant;
  let e=BUF.get(key);
  if(e){BUF.delete(key);BUF.set(key,e);return e;}
  const P=TIMBRES[tim]||TIMBRES.clean,sr=ac.sampleRate,f=hz(midi),period=sr/f;
  const len=Math.floor(sr*BUF_SEC),M=Math.max(4,Math.round(period));
  // palhetada: a corda é solta num "triângulo" com o pico onde a palheta tocou
  // (ida e volta da onda no laço: metade positiva, metade espelhada negativa) + raspada da palheta
  const b=Math.min(0.45,Math.max(0.05,P.pick*(0.9+0.2*Math.random())));
  const tri=x=>x<b?x/b:(1-x)/(1-b),half=M>>1,exc=new Float32Array(M);
  for(let i=0;i<M;i++){
    exc[i]=i<half?tri(i/half):-tri(1-(i-half)/(M-half));
    exc[i]+=P.noise*(Math.random()*2-1);
  }
  const hard=Math.min(0.95,P.exc*(0.92+0.16*Math.random()));
  for(let pass=0;pass<2;pass++){let lp=exc[M-1];for(let i=0;i<M;i++){lp+=hard*(exc[i]-lp);exc[i]=lp;}}
  let mean=0;for(let i=0;i<M;i++)mean+=exc[i];mean/=M;for(let i=0;i<M;i++)exc[i]-=mean;
  // dois planos de vibração: afinações a ~0,6 cent de distância e decaimentos diferentes
  const t60=Math.max(0.6,P.t60[s]*(1-fret*0.025));   // casas altas sustentam menos
  const S_=P.damp[s]*0.5;
  const a=stringLoop(exc,len,period,S_,Math.pow(0.001,1/(t60*f)));
  const c=stringLoop(exc,len,period*(1+0.00035),Math.min(0.5,S_*1.15),Math.pow(0.001,1/(t60*0.6*f)));
  // o captador magnético mede a velocidade da corda num ponto: derivada + filtro pente da posição
  const out=new Float32Array(len),pu=P.pu?Math.max(1,Math.round(P.pu*period)):0;
  let prev=0;
  for(let n=0;n<len;n++){const v=a[n]+0.45*c[n];out[n]=P.pu?v-prev:v;prev=v;}
  if(pu)for(let n=len-1;n>=pu;n--)out[n]-=out[n-pu];
  // volume pelo RMS dos primeiros 60 ms: cordas e casas com intensidade parecida
  const W=Math.min(len,Math.floor(sr*0.06));let ss=0;
  for(let n=0;n<W;n++)ss+=out[n]*out[n];
  const g=0.3/Math.sqrt(ss/W||1);
  for(let n=0;n<len;n++)out[n]*=g;
  const buf=ac.createBuffer(1,len,sr);buf.getChannelData(0).set(out);
  e={buf,corr:1};                                 // afinação exata pelo passa-tudo
  BUF.set(key,e);
  if(BUF.size>160)BUF.delete(BUF.keys().next().value);
  return e;
}

function biq(type,freq,Q,gain){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=freq;if(Q!=null)b.Q.value=Q;if(gain!=null)b.gain.value=gain;return b;}
function series(nodes){for(let i=0;i<nodes.length-1;i++)nodes[i].connect(nodes[i+1]);return nodes[nodes.length-1];}
function reverbIR(){
  if(irBuf)return irBuf;
  const sr=ac.sampleRate,len=Math.floor(sr*1.8);
  irBuf=ac.createBuffer(2,len,sr);
  for(let c=0;c<2;c++){const d=irBuf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,4);}
  return irBuf;
}
function driveCurve(k){
  const n=2048,c=new Float32Array(n),nk=Math.tanh(k);
  for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(k*(x+0.1*x*x))/nk;}
  return c;
}
let cabBuf=null;
function cabIR(){                                // decodifica e reamostra para a taxa do contexto
  if(cabBuf)return cabBuf;
  const bin=atob(CAB_IR_B64),n=bin.length>>1,src=new Float32Array(n);
  for(let i=0;i<n;i++){let v=bin.charCodeAt(2*i)|(bin.charCodeAt(2*i+1)<<8);if(v>=32768)v-=65536;src[i]=v/32768;}
  const sr=ac.sampleRate,m=Math.max(1,Math.round(n*sr/CAB_IR_SR));
  cabBuf=ac.createBuffer(1,m,sr);
  const d=cabBuf.getChannelData(0);
  for(let j=0;j<m;j++){const x=j*CAB_IR_SR/sr,i=Math.floor(x),f=x-i;d[j]=(src[i]||0)*(1-f)+(src[i+1]||0)*f;}
  return cabBuf;
}
function cab(){const c=ac.createConvolver();c.buffer=cabIR();return c;}
function shaper(k){const s=ac.createWaveShaper();s.curve=driveCurve(k);s.oversample='4x';return s;}
function gainN(v){const g=ac.createGain();g.gain.value=v;return g;}
function delaySend(from,to,mix,time,fbk,lp){
  const dl=ac.createDelay(1),fb=gainN(fbk),dlp=biq('lowpass',lp||2600,0.7),dw=gainN(mix);
  dl.delayTime.value=time;
  from.connect(dl);dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(dw);dw.connect(to);
}
/* Amplificadores estilo Vox AC30 (Top Boost: brilho, médios-agudos "cristalinos").
   Valores de delay e reverb e a ordem de ganho vêm dos presets do Pocket Master
   (P36-P39): delay = [mix, tempo, repetição], reverb = mix. */
/* Amp estilo Vox AC30 usado por dentro do SD-1 (SD1_AMP) e como drive provisório
   enquanto a captura NAM carrega (voxcrunch). */
const VOX={
  voxcrunch:{hp:100,boost:[1000,0.8,4,1.6],pre:1.6,k:4,bass:0,mid:1,treb:3,cut:8000,dly:[0.10,0.35,0.2],rev:0.25,out:2.4}
};
function voxChain(inp,out,c){
  const nodes=[inp,biq('highpass',c.hp,0.7)];
  if(c.boost)nodes.push(biq('peaking',c.boost[0],c.boost[1],c.boost[2]),gainN(c.boost[3])); // pedal de boost
  nodes.push(gainN(c.pre),shaper(c.k));
  if(c.k2)nodes.push(biq('highpass',100,0.7),gainN(1.3),shaper(c.k2));
  nodes.push(biq('lowshelf',150,null,c.bass),biq('peaking',700,0.8,c.mid),biq('highshelf',2800,null,c.treb),
    biq('lowpass',c.cut,0.7),cab(),gainN(0.5));
  const tone=series(nodes);
  delaySend(tone,out,c.dly[0]*0.9,c.dly[1],c.dly[2]*0.8);
  out.gain.value=c.out;
  return tone;
}
let namReady=null,namMode=null,namMain=null;
function namLoad(){                               // uma vez por contexto: 'worklet' ou 'script'
  if(!namReady){
    if(ac.audioWorklet&&window.isSecureContext!==false){
      const url=URL.createObjectURL(new Blob(['('+namProcessorMain.toString()+')(('+namEngine.toString()+')());'],{type:'application/javascript'}));
      namReady=ac.audioWorklet.addModule(url).then(()=>{namMode='worklet';},()=>{namMode='script';});
    }else{namMode='script';namReady=Promise.resolve();}
  }
  return namReady;
}

const sd1Specs={};
let chainKeep=null;
function sd1Spec(mode){
  if(!sd1Specs[mode])sd1Specs[mode]=namSpec({architecture:'WaveNet',config:SD1_CFG,weights:b64f32(SD1_MODES[mode].w)});
  return sd1Specs[mode];
}
const NAM_IN=0.35,SD1_OUT=3.5;                                // nível da guitarra na entrada da captura (~ -10 dBFS de pico)
// amplificador limpo, com folga, depois do pedal (o SD-1 é quem distorce)
const SD1_AMP={hp:80,pre:0.9,k:1.8,bass:1,mid:0,treb:3,cut:8500,dly:[0.10,0.35,0.2],rev:0.25,out:1};
function sd1Chain(inp,out){
  const m=SD1_MODES[S.sd1],spec=sd1Spec(S.sd1);
  let node;
  if(namMode==='worklet')node=new (cfg.AudioWorkletNode||AudioWorkletNode)(ac,'nam-amp',{numberOfInputs:1,numberOfOutputs:1,
    outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{spec}});
  else{                                           // sem AudioWorklet (ex.: celular via http): thread principal
    if(!namMain)namMain=namEngine();
    const r=new namMain.NamRunner(spec);
    node=ac.createScriptProcessor(1024,1,1);
    node.onaudioprocess=e=>r.run(e.inputBuffer.getChannelData(0),e.outputBuffer.getChannelData(0));
    chainKeep=node;                               // evita que o coletor de lixo pare o processador
  }
  const makeup=Math.pow(10,(-16-m.loud)/20);     // iguala o volume dos 9 modos pela loudness do arquivo
  inp.connect(gainN(NAM_IN)).connect(node);
  const post=gainN(makeup/NAM_IN);node.connect(post);
  return voxChain(post,out,Object.assign({},SD1_AMP,{out:SD1_OUT}));
}
function chainKey(){
  if(INS.inst==='bateria')return 'bateria';
  if(INS.inst==='baixo')return 'baixo:'+(S.baixo||'limpo');
  return S.timbre==='sd1'?'sd1:'+S.sd1:S.timbre;
}
/* Baixo: equalização de amplificador de baixo e compressor; "drive" distorce só os médios
   (o grave segue limpo, como num pedal de baixo com mistura). */
function bassChain(inp){
  const pre=series([inp,biq('highpass',35,0.7),biq('lowshelf',100,null,3),biq('peaking',650,0.9,-3),biq('highshelf',2500,null,-1)]);
  const comp=ac.createDynamicsCompressor();
  comp.threshold.value=-24;comp.ratio.value=4;comp.attack.value=0.005;comp.release.value=0.15;
  pre.connect(comp);
  if(S.baixo!=='drive')return series([comp,biq('lowpass',5000,0.7),gainN(BASS_OUT)]);
  const sum=gainN(BASS_DRIVE_OUT);
  series([comp,biq('lowpass',220,0.7)]).connect(sum);
  series([comp,biq('highpass',200,0.7),gainN(3),shaper(3),biq('peaking',1100,0.9,4),biq('lowpass',3200,0.7),gainN(0.45)]).connect(sum);
  return sum;
}
const BASS_OUT=0.65,BASS_DRIVE_OUT=0.32,DRUM_OUT=0.5;   // volumes: RMS ~0,1 como a guitarra
/* Bateria: amostras sintetizadas uma vez por contexto (3 variações por peça). */
const DRUMBUF=new Map();
function drumBuf(piece){
  let l=DRUMBUF.get(piece);
  if(!l){
    l=[0,1,2].map(()=>{const d=drumSample(piece,ac.sampleRate),b=ac.createBuffer(1,d.length,ac.sampleRate);b.getChannelData(0).set(d);return b;});
    DRUMBUF.set(piece,l);
  }
  return l[Math.floor(Math.random()*l.length)];
}
function drumChain(inp){
  const comp=ac.createDynamicsCompressor();
  comp.threshold.value=-14;comp.ratio.value=3;comp.attack.value=0.004;comp.release.value=0.12;
  ['BD','SD','HH','CC'].forEach(drumBuf);         // as mais usadas ficam prontas antes do 1º toque
  return series([inp,biq('highpass',30,0.7),comp,gainN(DRUM_OUT)]);
}
function buildChain(){
  if(chain){try{chain.out.disconnect();}catch(e){}}
  const T=INS.inst==='baixo'?'baixo':TIMBRES[S.timbre]?S.timbre:'clean',inp0=ac.createGain(),out=ac.createGain();
  const R=INS.inst==='bateria'?null:TIMBRES[T].res;
  let inp=inp0;
  if(R){inp=biq('lowpass',R[0],R[1]);inp0.connect(inp);}  // ressonância do captador (bobina + cabo)
  let tone,rev=0.18,temp=false;
  if(INS.inst==='bateria'){tone=drumChain(inp);rev=0.1;}
  else if(INS.inst==='baixo'){tone=bassChain(inp);rev=0.04;}
  else if(T==='sd1'){
    if(namMode){
      try{tone=sd1Chain(inp,out);rev=SD1_AMP.rev*0.6;}
      catch(e){                                   // nunca deixa o app mudo: avisa e usa o drive provisório
        if(cfg.onError)cfg.onError('Falha na captura NAM ('+e.message+'); usando drive provisório.');
        inp.disconnect();temp=true;tone=voxChain(inp,out,VOX.voxcrunch);rev=VOX.voxcrunch.rev*0.6;
      }
    }
    else{                                         // enquanto a captura carrega, um drive provisório
      temp=true;tone=voxChain(inp,out,VOX.voxcrunch);rev=VOX.voxcrunch.rev*0.6;
      try{namLoad().then(()=>{if(chain&&chain.temp&&S.timbre==='sd1'){stopAll();buildChain();}});}catch(e){namMode='script';}
    }
  }else{                                         // guitarra limpa
    tone=series([inp,biq('highpass',80,0.7),biq('peaking',2500,1,2),biq('lowpass',6000,0.8)]);
    out.gain.value=1.25;
  }
  tone.connect(out);
  const rv=ac.createConvolver(),rw=gainN(rev);
  rv.buffer=reverbIR();
  tone.connect(rv);rv.connect(rw);rw.connect(out);
  out.connect(master);
  chain={input:inp0,out,timbre:chainKey(),temp};
}
function ensureAudio(force){                     // force: o afinador toca mesmo com o som desligado
  if(!force&&!S.sound&&!S.metro&&!S.countIn)return;
  try{
    if(!ac){
      if(cfg.makeContext)ac=cfg.makeContext();    // testes: contexto offline
      else{
        const AC=window.AudioContext||window.webkitAudioContext;
        try{ac=new AC({sampleRate:48000});}catch(e){ac=new AC();}
      }  // 48 kHz: taxa em que as capturas NAM foram treinadas
      master=ac.createDynamicsCompressor();      // limitador: acordes e drive não estouram
      master.threshold.value=-8;master.knee.value=6;master.ratio.value=12;
      master.attack.value=0.003;master.release.value=0.2;
      somOut=ac.createGain();somOut.gain.value=vol('som'); // volume do som, depois do limitador
      master.connect(somOut);somOut.connect(ac.destination);
      metroOut=ac.createGain();metroOut.gain.value=0.6; // metrônomo fora do limitador
      metroOut.connect(ac.destination);
    }
    if(!chain||chain.timbre!==chainKey())buildChain();
    if(ac.state==='suspended')ac.resume();
  }catch(e){ac=null;}
}

function rateFor(v,fret){return v.corr*Math.pow(2,(fret-v.base)/12);}
function holdRate(v,t){
  const rp=v.src.playbackRate;
  if(rp.cancelAndHoldAtTime)rp.cancelAndHoldAtTime(t);
  else{rp.cancelScheduledValues(t);rp.setValueAtTime(v.rate,t);}
}
function stopLfos(v,t){(v.lfos||[]).forEach(l=>{try{l.stop(t);}catch(e){}});v.lfos=[];}
function damp(v,t,tau){                          // abafa a corda (dedo solto ou mão abafando)
  if(!v||v.dead)return;
  v.dead=true;
  v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,tau);
  const te=t+tau*8;
  try{v.src.stop(te);}catch(e){}
  stopLfos(v,te);
}
function newVoice(s,fret,t,vol){
  const {buf,corr}=stringBuffer(s,fret,Math.floor(Math.random()*BUF_VARIANTS));
  const src=ac.createBufferSource(),g=ac.createGain();
  src.buffer=buf;src.playbackRate.setValueAtTime(corr,t);
  g.gain.setValueAtTime(vol,t);
  src.connect(g);g.connect(chain.input);src.start(t);
  const v={src,g,s,base:fret,corr,rate:corr,end:t+BUF_SEC,lfos:[],dead:false};
  src.onended=()=>{if(voices[s]===v)voices[s]=null;stopLfos(v,0);try{g.disconnect();}catch(e){}};
  return v;
}
function stopAll(){
  if(!ac)return;const t=ac.currentTime;voices.forEach((v,s)=>{damp(v,t,0.02);voices[s]=null;});
  drumSrc.forEach(v=>{v.g.gain.setTargetAtTime(0,t,0.02);try{v.src.stop(t+0.2);}catch(e){}});drumSrc.clear();hat=null;
}
/* Bateria: cada batida é uma amostra; o chimbal novo corta o anterior (aberto → fechado). */
const drumSrc=new Set();let hat=null;
function hit(key,t,vol){
  const src=ac.createBufferSource(),g=ac.createGain();
  src.buffer=drumBuf(key);src.playbackRate.value=0.98+0.04*Math.random();
  g.gain.value=vol;src.connect(g);g.connect(chain.input);src.start(t);
  const v={src,g};drumSrc.add(v);src.onended=()=>{drumSrc.delete(v);try{g.disconnect();}catch(e){}};
  return v;
}
function drumStep(st){
  const t=ac.currentTime+0.01;
  st.notes.forEach(n=>{
    const key=n.piece==='HH'&&n.type==='o'?'HO':n.piece;
    const vol=(n.type==='g'?0.25:n.accent?1:0.75)*(0.9+0.2*Math.random());
    if(key==='HH'||key==='HO'||key==='HF'){if(hat)hat.g.gain.setTargetAtTime(0,t,0.008);}
    if(n.flam)hit(key,t,vol*0.35);
    const v=hit(key,t+(n.flam?0.03:0),vol);
    if(key==='HH'||key==='HO'||key==='HF')hat=v;
  });
}

function pluckStep(i){
  if(!S.sound||!ac||!chain)return;
  const steps=cfg.steps(),st=steps[i],nx=steps[i+1];
  if(INS.inst==='bateria'){drumStep(st);return;}
  const dur=nx?Math.max(0.12,(nx.t-st.t)/cfg.ups()):0.9;
  const t=ac.currentTime+0.01;
  const vol=0.5/Math.sqrt(st.notes.length);
  const human=()=>0.88+0.24*Math.random();       // nenhuma palhetada sai com a mesma força
  const used=new Set();
  st.notes.forEach(n=>{
    const s=n.string;used.add(s);
    let v=voices[s],tEnd=t;
    if(n.tech&&v&&!v.dead&&t<v.end-0.1){        // legato: a corda continua soando
      holdRate(v,t);stopLfos(v,t);
      const rp=v.src.playbackRate,target=rateFor(v,n.fret);
      if(n.tech==='s'){tEnd=t+Math.min(0.14,dur*0.5);rp.exponentialRampToValueAtTime(target,tEnd);}
      else{rp.setTargetAtTime(target,t,0.004);tEnd=t+0.02;}
      v.rate=target;
      if(n.tech==='h')v.g.gain.setTargetAtTime(Math.min(vol,v.g.gain.value*1.15+0.02),t,0.01);
    }else{                                       // palhetada nova
      damp(v,t,0.012);
      v=newVoice(s,n.fret,t,vol*human());voices[s]=v;
      if(n.tech){
        const ff=n.from!=null?n.from:Math.max(0,n.fret-2),rp=v.src.playbackRate;
        rp.setValueAtTime(rateFor(v,ff),t);
        tEnd=t+(n.tech==='s'?Math.min(0.14,dur*0.5):0.03);
        rp.exponentialRampToValueAtTime(v.corr,tEnd);
      }
    }
    const rp=v.src.playbackRate;
    if(n.bendTo!=null){
      const t1=tEnd+0.03,up=Math.min(0.3,dur*0.45),bt=rateFor(v,n.bendTo);
      rp.setValueAtTime(v.rate,t1);rp.exponentialRampToValueAtTime(bt,t1+up);v.rate=bt;
      if(n.relTo!=null){
        const t2=Math.max(t1+up+0.05,t+dur*0.6),rt=rateFor(v,n.relTo);
        rp.setValueAtTime(bt,t2);rp.exponentialRampToValueAtTime(rt,t2+Math.min(0.25,dur*0.3));v.rate=rt;
      }
    }
    if(n.vib){                                   // vibrato de ±30 cents, entra aos poucos
      const lfo=ac.createOscillator(),lg=ac.createGain();
      lfo.frequency.value=5.5;
      lg.gain.setValueAtTime(0,t);
      lg.gain.linearRampToValueAtTime(v.rate*(Math.pow(2,30/1200)-1),t+Math.min(0.3,dur*0.5));
      lfo.connect(lg);lg.connect(rp);lfo.start(t);v.lfos.push(lfo);
    }
  });
  // dedos que saem das outras cordas abafam o que estava soando
  voices.forEach((v,s)=>{if(v&&!used.has(s))damp(v,t,0.1);});
}
/* Afinador: nota de referência que soa sem parar até toneStop() (ondas simples, timbre suave). */
let held=null;
function toneStart(midi){
  ensureAudio(true);if(!ac||!master)return;
  toneStop();
  const t=ac.currentTime,f=hz(midi),lp=biq('lowpass',Math.min(4000,f*6),0.7),v=ac.createGain();
  const o=ac.createOscillator(),o2=ac.createOscillator();
  o.type='sawtooth';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*1.001;
  v.gain.setValueAtTime(0.0001,t);v.gain.exponentialRampToValueAtTime(0.22,t+0.03);v.gain.setTargetAtTime(0.14,t+0.03,0.4);
  o.connect(lp);o2.connect(lp);lp.connect(v);v.connect(ac.destination);o.start(t);o2.start(t);   // fora do volume do som
  held={o,o2,v};
}
function toneStop(){
  if(!held||!ac)return;
  const t=ac.currentTime,h=held;held=null;
  h.v.gain.cancelScheduledValues(t);h.v.gain.setTargetAtTime(0.0001,t,0.04);
  try{h.o.stop(t+0.3);h.o2.stop(t+0.3);}catch(e){}
}
function metroClick(t,accent,counting){          // clique curto; o 1º tempo do compasso é mais agudo
  if(!ac||!metroOut)return;
  const k=vol(counting?'count':'metro');if(k<0.002)return;   // contagem e metrônomo têm volumes próprios
  const o=ac.createOscillator(),g=ac.createGain();
  o.type='triangle';o.frequency.value=accent?1760:1100;
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime((accent?0.5:0.3)*k,t+0.002);
  g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
  o.connect(g);g.connect(metroOut);o.start(t);o.stop(t+0.06);
}

export {ensureAudio,pluckStep,stopAll,metroClick,namLoad,stringBuffer,TIMBRES,drumBuf,toneStart,toneStop};
