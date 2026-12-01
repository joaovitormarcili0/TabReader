// TabReader · chegada (#/)
import {esc,ago} from '../ui/dom.js';
import * as store from '../dados/store.js';

export function render(view,arg,{authed}={}){
  const last=authed?store.lastOpened():null;
  const ctas=authed
    ?'<a class="btn primary big" href="#/nova">Abrir uma tab →</a><a class="btn big" href="#/exercicios">Praticar escalas</a>'
    :'<a class="btn primary big" href="#/entrar?criar">Criar conta grátis →</a><a class="btn big" href="#/entrar">Entrar</a>';
  view.innerHTML=`
  <div class="wrap page land">
    <section class="hero">
      <div class="hero-txt">
        <p class="kicker">Leitor de tablatura animado</p>
        <h1 class="display-xl">Cole uma tablatura.<br>Veja e ouça <em>corda por corda.</em></h1>
        <p class="lead">O TabReader transforma tab em ASCII num braço que toca: frase por frase, no seu tempo, com som de pedal real.</p>
        <div class="row">${ctas}</div>
      </div>
      <svg class="hero-art" viewBox="0 0 360 330" aria-hidden="true">
        <circle cx="232" cy="112" r="96" style="fill:var(--text)"/>
        <rect x="18" y="168" width="128" height="128" style="fill:var(--accent)"/>
        <path d="M232 330 A110 110 0 0 1 342 220 L342 330 Z" style="fill:var(--yellow)"/>
        <rect x="48" y="96" width="272" height="132" style="fill:var(--neck-bg);stroke:var(--neck-ink)" stroke-width="2"/>
        <g style="stroke:var(--neck-ink)" stroke-width="1.6">${[114,134,154,174,194,214].map(y=>`<line x1="48" y1="${y}" x2="320" y2="${y}"/>`).join('')}</g>
        <g style="stroke:var(--neck-ink)" stroke-width="3">${[116,184,252].map(x=>`<line x1="${x}" y1="96" x2="${x}" y2="228"/>`).join('')}</g>
        <g font-family="Jost" font-weight="600" font-size="11" text-anchor="middle" dominant-baseline="central">
          <circle cx="82" cy="214" r="11" style="fill:var(--accent)"/><text x="82" y="214" fill="#fff">1</text>
          <circle cx="150" cy="174" r="11" style="fill:var(--blue)"/><text x="150" y="174" style="fill:var(--on-blue)">b7</text>
          <circle class="hero-cur" cx="218" cy="154" r="15" style="fill:var(--cur-bg)"/><text x="218" y="154" style="fill:var(--cur-ink)" font-size="13">4</text>
          <circle cx="286" cy="134" r="12" fill="none" style="stroke:var(--neck-ink)" stroke-width="2" stroke-dasharray="3 3"/>
          <circle cx="150" cy="114" r="11" style="fill:var(--accent)"/><text x="150" y="114" fill="#fff">1</text>
        </g>
      </svg>
    </section>
    ${last?`<a class="resume inverse" href="#/tocar/${encodeURIComponent(last.id)}">
      <span><span class="kicker">Continuar de onde parou</span><span class="title r-t">${esc(last.title)}</span>
      <span class="meta small">${last.notes} notas · ${last.phrases} frases · aberta ${ago(last.openedAt)}</span></span>
      <span class="btn primary big">▶ Continuar</span></a>`:''}
    <section class="how" aria-label="Como funciona">
      <div><span class="n">1</span><h2 class="heading">Cole a tab</h2><p>Texto ASCII ou arquivo .txt. A prévia mostra o que foi entendido antes de abrir.</p></div>
      <div><span class="n">2</span><h2 class="heading">Ouça e veja</h2><p>Cada nota acende no braço, com o grau da escala e a técnica, no som de um Boss SD-1 capturado.</p></div>
      <div><span class="n">3</span><h2 class="heading">Pratique por frases</h2><p>Loop, contagem e velocidade até a frase sair limpa. Depois, o Palco para tocar junto.</p></div>
    </section>
  </div>`;
}
