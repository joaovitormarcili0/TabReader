import {test} from 'node:test';
import assert from 'node:assert/strict';

/* localStorage falso (o store usa no modo local e para a migração) */
const mem=new Map();
globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
const store=await import('../js/dados/store.js');

/* "Nuvem" falsa com o mesmo formato do adaptador de js/nuvem.js */
function fakeCloud(seed={}){
  const db={meta:seed.meta||null,tabs:new Map((seed.items||[]).map(i=>[i.id,i]))},log=[];
  let fail=false;
  return {db,log,setFail:v=>{fail=v;},
    async load(){return {meta:db.meta,items:[...db.tabs.values()].map(x=>({...x}))};},
    async saveItem(u,it){log.push('save:'+it.id);if(fail)throw new Error('offline');db.tabs.set(it.id,JSON.parse(JSON.stringify(it)));},
    async deleteItem(u,id){log.push('del:'+id);if(fail)throw new Error('offline');db.tabs.delete(id);},
    async saveMeta(u,m){log.push('meta');if(fail)throw new Error('offline');db.meta={...db.meta,...JSON.parse(JSON.stringify(m))};}};
}

test('modo local: salva no localStorage', ()=>{
  mem.clear();store.load();
  const it=store.addItem({title:'Local',text:'e|-5-|'});
  assert.equal(JSON.parse(mem.get('tabreader.v1')).items[0].id,it.id);
});

test('conta: carrega tabs e preferências, grava só o que mudou, exclui', async ()=>{
  mem.clear();
  const c=fakeCloud({meta:{settings:{theme:'dark'}},items:[{id:'a1',title:'Da nuvem',text:'x',openedAt:5}]});
  await store.attachCloud('u1',c);
  assert.equal(store.items().length,1);
  assert.equal(store.settings().theme,'dark');
  assert.equal(store.getItem('a1').target,90);            // campos que faltam ganham padrão
  const it=store.addItem({title:'Nova',text:'e|-7-|'});
  await store.flush();
  assert.ok(c.db.tabs.has(it.id));
  store.updateItem(it.id,{best:80});store.updateItem(it.id,{speed:90});
  await store.flush();
  assert.equal(c.db.tabs.get(it.id).best,80);
  assert.equal(c.log.filter(x=>x==='save:'+it.id).length,2);   // agrupou as duas mudanças numa gravação
  store.setSetting('metro',true);await store.flush();
  assert.equal(c.db.meta.settings.metro,true);
  store.removeItem('a1');await store.flush();
  assert.ok(!c.db.tabs.has('a1'));
});

test('falha de rede: tenta de novo na próxima gravação', async ()=>{
  mem.clear();
  const c=fakeCloud();await store.attachCloud('u2',c);
  c.setFail(true);
  const it=store.addItem({title:'Offline',text:'e|-3-|'});
  await store.flush();
  assert.ok(!c.db.tabs.has(it.id));
  c.setFail(false);await store.flush();
  assert.ok(c.db.tabs.has(it.id));
});

test('tabs só do navegador vão para a conta uma vez', async ()=>{
  mem.clear();store.load();
  store.addItem({title:'Antiga 1',text:'a'});store.addItem({title:'Antiga 2',text:'b'});
  await store.flush();
  const c=fakeCloud();await store.attachCloud('u3',c);
  assert.equal(store.localOnly().length,2);
  assert.equal(store.migrateLocal(),2);
  await store.flush();
  assert.equal(c.db.tabs.size,2);
  assert.equal(store.localOnly().length,0);                // não oferece de novo
  const c2=fakeCloud();await store.attachCloud('outra-conta',c2);
  assert.equal(store.localOnly().length,2);                // outra conta ainda pode receber
});

test('dias de estudo: marca uma vez por dia, semana de domingo a sábado, sequência e conta', async ()=>{
  mem.clear();store.load();
  const qui=new Date(2026,11,3,10);                      // quinta, 03/12/2026
  assert.equal(store.markStudy(new Date(2026,11,1,9)),true);   // terça
  assert.equal(store.markStudy(new Date(2026,11,2,23,50)),true);  // quarta, tarde da noite (fuso local)
  assert.equal(store.markStudy(new Date(2026,11,2,8)),false);     // mesmo dia de novo
  let w=store.weekOf(store.studyDays(),qui);
  assert.deepEqual(w.days.map(d=>d.date.slice(8)),['29','30','01','02','03','04','05']);
  assert.deepEqual(w.days.map(d=>d.on),[false,false,true,true,false,false,false]);
  assert.equal(w.days[4].today,true);assert.equal(w.days[5].future,true);
  assert.equal(w.count,2);assert.equal(w.streak,2);       // hoje ainda não conta: vale até ontem
  store.markStudy(qui);w=store.weekOf(store.studyDays(),qui);
  assert.equal(w.count,3);assert.equal(w.streak,3);
  assert.equal(store.weekOf(store.studyDays(),new Date(2026,11,6,10)).streak,0);   // domingo seguinte, pulou sexta e sábado
  const c=fakeCloud({meta:{study:['2026-12-01']}});
  await store.attachCloud('u9',c);
  assert.deepEqual(store.studyDays(),['2026-12-01']);
  store.markStudy(qui);await store.flush();
  assert.deepEqual(c.db.meta.study,['2026-12-01','2026-12-03']);
});
