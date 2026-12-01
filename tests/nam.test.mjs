import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {namSpec,b64f32,namEngine} from '../js/audio/nam.js';
import {SD1_CFG,SD1_MODES} from '../js/dados/sd1.js';

/* Saída esperada gerada com a biblioteca oficial neural-amp-modeler 0.13 (PyTorch)
   para o mesmo sinal; compara depois do aquecimento da rede (7000 amostras). */
const fx=JSON.parse(readFileSync(new URL('./fixtures/nam-sd1.json',import.meta.url),'utf8'));
const N=fx.start+fx.len;
const x=new Float32Array(N);
for(let n=0;n<N;n++)x[n]=Math.fround(0.3*Math.sin(2*Math.PI*110*n/48000)*Math.exp(-((n%12000)/48000)*3)+0.1*Math.sin(2*Math.PI*330*n/48000));

for(const mode of Object.keys(fx.expected)){
  test(`SD-1 ${mode}: igual à biblioteca oficial`, ()=>{
    const {NamNet}=namEngine();
    const net=new NamNet(namSpec({architecture:'WaveNet',config:SD1_CFG,weights:b64f32(SD1_MODES[mode].w)}));
    const y=new Float32Array(N);
    for(let i=0;i<N;i+=128)net.process(x.subarray(i,i+128),y.subarray(i,i+128),Math.min(128,N-i));
    const exp=new Float32Array(Buffer.from(fx.expected[mode],'base64').buffer.slice(0));
    let mx=0;for(let i=0;i<fx.len;i++)mx=Math.max(mx,Math.abs(y[fx.start+i]-exp[i]));
    assert.ok(mx<1e-5,'diferença máxima '+mx);
  });
}
