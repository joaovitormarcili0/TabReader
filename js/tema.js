// TabReader · tema claro / escuro / automático
import {settings,setSetting} from './dados/store.js';
const mq=matchMedia('(prefers-color-scheme: dark)');
const NAMES={auto:'Automático',light:'Claro',dark:'Escuro'};
export function applyTheme(){
  const t=settings().theme;
  const eff=t==='auto'?(mq.matches?'dark':'light'):t;
  document.documentElement.dataset.theme=eff;
  const b=document.getElementById('themeBtn');
  if(b){b.setAttribute('aria-label','Tema: '+NAMES[t]+' (clique para trocar)');b.title='Tema: '+NAMES[t];b.textContent=t==='auto'?'◐':t==='dark'?'●':'○';}
}
export function setTheme(t){setSetting('theme',t);applyTheme();}
export function cycleTheme(){const o=['auto','light','dark'];setTheme(o[(o.indexOf(settings().theme)+1)%3]);}
mq.addEventListener('change',()=>{if(settings().theme==='auto')applyTheme();});
export const THEME_NAMES=NAMES;
