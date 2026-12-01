// TabReader · inicialização e rotas (#/...)
import {$,$$,toast} from './ui/dom.js';
import * as store from './dados/store.js';
import * as player from './player.js';
import * as motor from './audio/motor.js';
import * as sess from './sessao.js';
import {applyTheme,cycleTheme} from './tema.js';
import * as chegada from './telas/chegada.js';
import * as biblioteca from './telas/biblioteca.js';
import * as nova from './telas/nova.js';
import * as sala from './telas/sala.js';
import * as palco from './telas/palco.js';
import * as exercicios from './telas/exercicios.js';

store.load();
applyTheme();
player.configure(store.settings());
motor.configure({onError:msg=>toast(msg)});

const view=$('#view');
let cleanup=null;
const TITLES={chegada:'TabReader',tabs:'Minhas tabs · TabReader',nova:'Nova tab · TabReader',exercicios:'Exercícios · TabReader'};

function route(){
  const h=decodeURI(location.hash.replace(/^#\/?/,''));
  if(cleanup){try{cleanup();}catch(e){}cleanup=null;}
  let name='chegada',screen=chegada,arg=null;
  if(h==='tabs'){name='tabs';screen=biblioteca;}
  else if(h==='nova'){name='nova';screen=nova;}
  else if(h==='exercicios'){name='exercicios';screen=exercicios;}
  else if(h.startsWith('palco/')){name='palco';screen=palco;arg=h.slice(6);}
  else if(h.startsWith('tocar/')||h.startsWith('exercicio?')){name='sala';screen=sala;arg=h;}
  const inSession=name==='sala'||name==='palco';
  if(!inSession)sess.close();                      // saiu da prática: para o som
  document.body.classList.toggle('focus',inSession);
  document.body.dataset.route=name;
  $$('.nav .links a').forEach(a=>{if(a.dataset.r===name)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  view.innerHTML='';
  cleanup=screen.render(view,arg)||null;
  if(!inSession)document.title=TITLES[name]||'TabReader';
  else if(sess.cur)document.title=sess.cur.title+' · TabReader';
  if(!inSession)window.scrollTo(0,0);
  view.focus({preventScroll:true});
}
window.addEventListener('hashchange',route);
$('#themeBtn').addEventListener('click',cycleTheme);
document.addEventListener('click',e=>{                // fecha menus ⋯ ao clicar fora
  $$('details.menu[open]').forEach(d=>{if(!d.contains(e.target))d.removeAttribute('open');});
});
route();
