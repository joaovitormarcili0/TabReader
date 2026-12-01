// TabReader · entrar / criar conta (#/entrar)
/* Login obrigatório (decisão do usuário): e-mail e senha + Google, com "esqueci minha senha".
   Sem configuração do Firebase, mostra o aviso e o "modo local de desenvolvimento". */
import {$} from '../ui/dom.js';
import * as nuvem from '../nuvem.js';

let mode='entrar';

export function render(view,arg,{onLocal}={}){
  const back=new URLSearchParams((arg||'').split('?')[1]||'').get('volta');
  mode=arg&&arg.includes('criar')?'criar':'entrar';
  view.innerHTML=`
  <div class="wrap page auth">
    <section class="auth-card" aria-labelledby="authT">
      <p class="kicker">Sua conta TabReader</p>
      <h1 class="display-l" id="authT"></h1>
      <div class="tabs auth-tabs" role="group" aria-label="Entrar ou criar conta">
        <button type="button" data-m="entrar">Entrar</button><button type="button" data-m="criar">Criar conta</button>
      </div>
      ${nuvem.configured?'':`<div class="notice" role="note"><b>Firebase ainda não configurado.</b> O login só funciona depois de colar a configuração em <code>js/firebase-config.js</code> (passo a passo em <code>docs/firebase.md</code>). Enquanto isso, use o modo local para testar o app.</div>`}
      <form id="form" novalidate>
        <label class="field" id="fName"><span class="label">Nome</span><input class="input" id="name" autocomplete="name" maxlength="60"></label>
        <label class="field"><span class="label">E-mail</span><input class="input" id="email" type="email" autocomplete="email" inputmode="email" required></label>
        <label class="field"><span class="label">Senha</span>
          <span class="pw"><input class="input" id="pw" type="password" required minlength="6"><button type="button" class="btn ghost" id="eye" aria-pressed="false">Mostrar</button></span>
          <span class="small muted" id="pwHint">Mínimo de 6 caracteres.</span></label>
        <p class="form-msg" id="msg" role="alert"></p>
        <button class="btn primary big wide" type="submit" id="submit"></button>
        <button class="btn ghost" type="button" id="forgot">Esqueci minha senha</button>
      </form>
      <div class="or" aria-hidden="true"><span>ou</span></div>
      <button class="btn big wide" type="button" id="google"><span class="g-mark" aria-hidden="true">G</span>Entrar com Google</button>
      ${nuvem.configured?'':'<button class="btn ghost wide" type="button" id="local">Continuar no modo local (só neste navegador)</button>'}
      <p class="small muted auth-note">Suas tabs ficam privadas: só você vê o que salva.</p>
    </section>
    <aside class="auth-art" aria-hidden="true">
      <svg viewBox="0 0 360 360"><circle cx="230" cy="120" r="100" style="fill:var(--text)"/><rect x="30" y="170" width="140" height="140" style="fill:var(--accent)"/>
        <path d="M220 360 A120 120 0 0 1 340 240 L340 360 Z" style="fill:var(--yellow)"/>
        <g style="stroke:var(--neck-ink)" stroke-width="2"><rect x="60" y="110" width="250" height="120" style="fill:var(--neck-bg)"/>
        ${[130,150,170,190,210].map(y=>`<line x1="60" y1="${y}" x2="310" y2="${y}"/>`).join('')}${[122,184,246].map(x=>`<line x1="${x}" y1="110" x2="${x}" y2="230" stroke-width="3"/>`).join('')}</g>
        <circle cx="153" cy="170" r="13" style="fill:var(--accent)"/><circle cx="215" cy="150" r="13" style="fill:var(--cur-bg)"/></svg>
      <ul class="perks"><li><b>Suas tabs em qualquer aparelho.</b> Salve no computador, toque no celular.</li>
        <li><b>Progresso guardado.</b> Frases dominadas, melhor tempo e rotina do dia.</li>
        <li><b>Funciona sem internet.</b> Sincroniza quando voltar.</li></ul>
    </aside>
  </div>`;
  const msg=$('#msg',view),submit=$('#submit',view),email=$('#email',view),pw=$('#pw',view),name=$('#name',view);
  const say=(t,ok)=>{msg.textContent=t;msg.className='form-msg'+(ok?' ok':t?' err':'');};
  function apply(){
    const c=mode==='criar';
    $('#authT',view).textContent=c?'Criar conta':'Entrar';
    view.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===mode)));
    $('#fName',view).hidden=!c;$('#pwHint',view).hidden=!c;$('#forgot',view).hidden=c;
    pw.autocomplete=c?'new-password':'current-password';
    submit.textContent=c?'Criar conta →':'Entrar →';say('');
  }
  view.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;apply();});
  $('#eye',view).onclick=e=>{const s=pw.type==='password';pw.type=s?'text':'password';e.currentTarget.textContent=s?'Ocultar':'Mostrar';e.currentTarget.setAttribute('aria-pressed',String(s));};
  const busy=b=>{[submit,$('#google',view)].forEach(x=>x.disabled=b);submit.setAttribute('aria-busy',String(b));};
  const valid=()=>{
    if(!/^\S+@\S+\.\S+$/.test(email.value.trim())){say('Informe um e-mail válido.');email.focus();return false;}
    if(pw.value.length<6){say(mode==='criar'?'A senha precisa ter pelo menos 6 caracteres.':'Informe a senha.');pw.focus();return false;}
    return true;
  };
  const needCfg=()=>{if(!nuvem.configured){say('O login ainda não está ligado ao Firebase. Use o modo local por enquanto.');return true;}return false;};
  $('#form',view).onsubmit=async e=>{
    e.preventDefault();if(needCfg()||!valid())return;
    busy(true);say(mode==='criar'?'Criando sua conta…':'Entrando…',true);
    try{
      if(mode==='criar')await nuvem.signUp(email.value.trim(),pw.value,name.value.trim());
      else await nuvem.signIn(email.value.trim(),pw.value);
      say('');                                     // o main.js leva para a próxima tela ao detectar o login
    }catch(err){say(nuvem.errorText(err));busy(false);}
  };
  $('#forgot',view).onclick=async()=>{
    if(needCfg())return;
    if(!/^\S+@\S+\.\S+$/.test(email.value.trim())){say('Digite seu e-mail acima e clique de novo em "Esqueci minha senha".');email.focus();return;}
    try{await nuvem.resetPassword(email.value.trim());say('Enviamos um e-mail para criar uma senha nova. Confira também o spam.',true);}
    catch(err){say(nuvem.errorText(err));}
  };
  $('#google',view).onclick=async()=>{
    if(needCfg())return;
    busy(true);try{await nuvem.google();}catch(err){say(nuvem.errorText(err));busy(false);}
  };
  const loc=$('#local',view);if(loc)loc.onclick=()=>onLocal&&onLocal(back);
  apply();
  if(matchMedia('(pointer:fine)').matches)email.focus({preventScroll:true});
}
