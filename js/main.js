// TabReader · inicialização, login e rotas (#/...)
/* Login obrigatório: sem conta, só a chegada (#/) e o login (#/entrar) abrem; o resto
   leva ao login e volta depois. Com Firebase configurado, os dados ficam na conta;
   sem configuração, o "modo local de desenvolvimento" usa este navegador. */
import {$,$$,esc,toast} from './ui/dom.js';
import * as store from './dados/store.js';
import * as player from './player.js';
import * as motor from './audio/motor.js';
import * as sess from './sessao.js';
import * as nuvem from './nuvem.js';
import {applyTheme,cycleTheme} from './tema.js';
import * as chegada from './telas/chegada.js';
import * as entrar from './telas/entrar.js';
import * as biblioteca from './telas/biblioteca.js';
import * as nova from './telas/nova.js';
import * as sala from './telas/sala.js';
import * as palco from './telas/palco.js';
import * as exercicios from './telas/exercicios.js';
import * as afinar from './telas/afinar.js';

const LOCAL_FLAG='tabreader.modoLocal';
const auth={status:'loading',user:null};          // loading · out · in · local
const authed=()=>auth.status==='in'||auth.status==='local';

store.load();applyTheme();
player.configure(store.settings());
motor.configure({onError:msg=>toast(msg)});

const view=$('#view');
let cleanup=null;
const TITLES={chegada:'TabReader',entrar:'Entrar · TabReader',tabs:'Minhas tabs · TabReader',nova:'Nova tab · TabReader',editar:'Editar tab · TabReader',exercicios:'Exercícios · TabReader',afinar:'Afinar · TabReader'};

function drawNav(){
  document.body.dataset.auth=authed()?'in':auth.status;
  $('.nav .logo').setAttribute('href',authed()?'#/tabs':'#/');   // a "home" de quem entrou é Minhas tabs
  const acct=$('#acct');
  if(!authed()){acct.hidden=true;return;}
  acct.hidden=false;
  const u=auth.user,name=(u&&(u.displayName||u.email))||'Modo local';
  const ini=name==='Modo local'?'ML':name.replace(/@.*/,'').split(/[\s._-]+/).filter(Boolean).slice(0,2).map(s=>s[0].toUpperCase()).join('')||'?';
  $('#acctIni').textContent=ini;
  $('#acctWho').innerHTML=u?`<b>${esc(u.displayName||'Sua conta')}</b><span>${esc(u.email||'')}</span>`:'<b>Modo local</b><span>Tabs só neste navegador</span>';
}

function route(){
  const h=decodeURI(location.hash.replace(/^#\/?/,''));
  const path=h.split('?')[0];
  if(cleanup){try{cleanup();}catch(e){}cleanup=null;}
  if(auth.status==='loading'){view.innerHTML='<div class="wrap page"><p class="muted">Carregando…</p></div>';return;}
  const isPublic=path===''||path==='entrar';
  if(!authed()&&!isPublic){location.replace('#/entrar?volta='+encodeURIComponent(h));return;}
  if(authed()&&path===''&&store.items().length){location.replace('#/tabs');return;}   // com tabs salvas, a home é Minhas tabs
  if(authed()&&path==='entrar'){
    const back=new URLSearchParams(h.split('?')[1]||'').get('volta');
    location.replace('#/'+(back||'tabs'));return;
  }
  let name='chegada',screen=chegada,arg=null;
  if(path==='entrar'){name='entrar';screen=entrar;arg=h;}
  else if(path==='tabs'){name='tabs';screen=biblioteca;}
  else if(path==='nova'){name='nova';screen=nova;}
  else if(h.startsWith('editar/')){name='editar';screen=nova;arg=decodeURIComponent(h.slice(7));}
  else if(path==='exercicios'){name='exercicios';screen=exercicios;}
  else if(path==='afinar'){name='afinar';screen=afinar;}
  else if(h.startsWith('palco/')){name='palco';screen=palco;arg=h.slice(6);}
  else if(h.startsWith('tocar/')||h.startsWith('exercicio?')){name='sala';screen=sala;arg=h;}
  const inSession=name==='sala'||name==='palco';
  if(!inSession)sess.close();                      // saiu da prática: para o som
  document.body.classList.toggle('focus',inSession);
  document.body.dataset.route=name;
  $$('.nav .links a').forEach(a=>{if(a.dataset.r===name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  drawNav();
  view.innerHTML='';
  cleanup=screen.render(view,arg,{authed:authed(),onLocal:enterLocal})||null;
  document.title=inSession&&sess.cur?sess.cur.title+' · TabReader':(TITLES[name]||'TabReader');
  if(!inSession)window.scrollTo(0,0);
  view.focus({preventScroll:true});
}

/* ---------- conta ---------- */
function afterLogin(){applyTheme();player.configure(store.settings());route();}
function enterLocal(back){
  try{localStorage.setItem(LOCAL_FLAG,'1');}catch(e){}
  auth.status='local';auth.user=null;store.load();
  location.hash='#/'+(back||'tabs');afterLogin();
}
async function signOut(){
  sess.close();await store.flush();
  if(auth.status==='local'){try{localStorage.removeItem(LOCAL_FLAG);}catch(e){}auth.status='out';store.load();}
  else await nuvem.signOut();                    // onUser(null) cuida do resto
  location.hash='#/';route();toast('Você saiu da conta');
}
$('#acct').addEventListener('click',e=>{if(e.target.closest('[data-act="sair"]'))signOut();});
/* Semana de estudo: desenhada ao abrir o menu da conta (dia estudado = quadrado vermelho). */
const DIA=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],LETRA='DSTQQSS';
function drawWeek(){
  const w=store.weekOf(store.studyDays());
  $('#acctWk').innerHTML=`<div class="wk-h"><span>Esta semana</span><b>${w.count} ${w.count===1?'dia':'dias'}</b></div>
    <ul class="wk-d">${w.days.map((d,i)=>`<li class="${d.on?'on':''}${d.future?' fut':''}${d.today?' hoje':''}" title="${DIA[i]}${d.on?': estudou':''}">
      <i></i><small aria-hidden="true">${LETRA[i]}</small><span class="sr-only">${DIA[i]}${d.today?' (hoje)':''}: ${d.on?'estudou':d.future?'ainda não chegou':'sem estudo'}</span></li>`).join('')}</ul>
    <p class="wk-f">${w.streak?`Sequência: ${w.streak} ${w.streak===1?'dia':'dias'}`:'Toque 5 notas hoje para marcar o dia.'}</p>`;
}
$('#acct').addEventListener('toggle',()=>{if($('#acct').open)drawWeek();});

if(nuvem.configured){
  nuvem.onUser(async user=>{
    if(user){
      auth.status='loading';auth.user=user;route();
      try{await store.attachCloud(user.uid,nuvem.cloudAdapter);auth.status='in';}
      catch(e){auth.status='in';toast('Não foi possível carregar suas tabs. Verifique a conexão.');}
      afterLogin();
    }else{
      if(store.isCloud())store.detachCloud();
      auth.status='out';auth.user=null;afterLogin();
    }
  }).catch(()=>{auth.status='out';route();toast('Não foi possível iniciar o login.');});
}else{
  let local=false;try{local=localStorage.getItem(LOCAL_FLAG)==='1';}catch(e){}
  auth.status=local?'local':'out';
}

window.addEventListener('hashchange',route);
$('#themeBtn').addEventListener('click',cycleTheme);
document.addEventListener('click',e=>{                // fecha menus ⋯ ao clicar fora
  $$('details.menu[open]').forEach(d=>{if(!d.contains(e.target))d.removeAttribute('open');});
});
route();
