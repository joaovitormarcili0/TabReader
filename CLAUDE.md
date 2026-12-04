# TabReader — leitor de tablatura animado (v2)

Site estático em **módulos ES, sem build e sem dependências** (`index.html` + `css/` + `js/` + `assets/`). Lê tab de **guitarra, baixo (4/5 cordas) ou bateria** em ASCII e anima a nota atual num braço minimalista em SVG (bateria: grade de peças + mini kit com mão/pé), com som de corda física + captura NAM do Boss SD-1 (guitarra), baixo limpo/drive e bateria sintetizada; estudo por frases, exercícios gerados e modo Palco.

Documentação: `Leitor de Tablatura — documentação ponta a ponta.md` (v2). A v1 (arquivo único) e a evolução até ela: `docs/historico-v1.md`. Ao mudar comportamento relevante, atualize a doc.

## Regras
- Português do Brasil em toda a interface. Nada de texto explicativo desnecessário.
- **Design system** (`prototipos/design-system.html`, `css/tokens.css`): use sempre tokens (`var(--accent)` etc.), nunca cores diretas — o app tem tema **claro, escuro e automático**. **Cantos sempre retos** (a única curva é o círculo: nota/tocar). Vermelho (`--accent`) só para ação e "está tocando" (exceção: dias estudados na semana do menu da conta); no máximo um botão primário por tela. Fontes: Jost (títulos), Inter (UI), JetBrains Mono (tab/rótulos), hospedadas em `assets/fontes/`.
- **Braço só minimalista** (`js/ui/braco.js`): cores por classes `.nk-*`/`.n-*` em `css/telas.css`, nunca atributos de cor fixos. Largura lógica 440–720 conforme a tela; textos ≥ ~10–12 px reais no celular.
- **Timbres**: guitarra só Boss SD-1 (padrão) e Guitarra limpa; baixo: limpo (padrão) e com drive; bateria: acústica sintetizada. A IR AC30 e o amp estilo Vox (`VOX.voxcrunch`, `SD1_AMP`) ficam por dentro da cadeia do SD-1. Ao mexer no som, compare com renderização offline e mantenha RMS ~0,1 (tab de exemplo; baixo e bateria no mesmo nível).
- **Afinações**: o item guarda `tuning` (MIDI de cima para baixo) e `capo`; casas = as da tab, som/nomes/graus = afinação + capo. `js/core/afinacao.js` (presets, `detectTuning`, `tuningDiff`), `js/ui/afinacao.js` (editor, Afinar com nota contínua). Cordas alteradas no braço: negrito + sublinhado, nunca vermelho.
- **Instrumentos**: o item guarda `inst` ('guitarra'|'baixo'|'bateria'); `detectInstrument`/`parseFor` em `js/core/parser.js`. Vermelho continua só para ação/tocando; instrumentos se distinguem pelo símbolo (`instGlyph`) e pela etiqueta.
- `js/core/*`, `js/audio/nam.js` e `js/audio/bateria.js` **não podem usar DOM** (testados no Node). O gerador de exercícios deve continuar passando nas 11.520 combinações (guitarra) e nas 192 do baixo.
- NAM: AudioWorklet só em contexto seguro (https, localhost); senão ScriptProcessor; qualquer falha cai no drive provisório, nunca deixa o app mudo.
- Alvos de toque ≥ 44 px; foco visível; `aria-pressed` em escolhas; respeitar "reduzir movimento".
- Não commitar tablaturas protegidas (use `tabs-locais/`, fora do git). Capturas originais em `Captura NAM/` e o logo original em `Logo/` ficam fora do git.
- **Login obrigatório** (Firebase Auth: e-mail/senha + Google). Sem login só abrem `#/` e `#/entrar`. Dados na conta: Firestore `usuarios/{uid}` e `usuarios/{uid}/tabs/{id}`, protegidos por `firestore.rules` (cada um só o seu). Configuração em `js/firebase-config.js` (`null` = aviso + "modo local de desenvolvimento"). Guia para o usuário: `docs/firebase.md`. O SDK (10.12.2, `gstatic.com`) é a única dependência externa. Mudou campos de uma tab? Ajuste as regras se for preciso.
- **Publicação**: o site (GitHub Pages, branch `main`) só muda quando o usuário pedir. O trabalho do revamp está na branch `revamp`.

## Mapa do código
| Arquivo | Papel |
| --- | --- |
| `js/main.js` | Rotas (`#/`, `#/tabs` = home de quem entrou (logo), `#/nova`, `#/editar/<id>` (mesma tela da nova), `#/exercicios`, `#/afinar`, `#/tocar/<id>`, `#/exercicio?...`, `#/palco/...`), navegação, tema, inicialização |
| `js/sessao.js` | O que está aberto (tab/exercício), tempo-alvo × velocidade %, trecho, frases dominadas, melhor BPM, treino progressivo |
| `js/player.js` | Reprodução sem DOM: tempo, trecho, loop com contagem e respiro, metrônomo no relógio do áudio; eventos `load/step/count/section/play/pause/loop` |
| `js/core/parser.js` | Tab ASCII → passos; barras, frases (`findPhrases`), `blocks` (texto p/ cursor); baixo 4/5, bateria (`parseDrumTab`, `drumPhrases`, `limbsOf`), `detectInstrument`, `parseFor` |
| `js/core/afinacao.js` | Afinações prontas, detecção pela tab (texto, nomes das linhas), capotraste, diferenças para a padrão |
| `js/core/baixo.js`, `js/core/bateria.js` | Exercícios de baixo (linhas, arpejos, escalas) e de bateria (rudimentos, grooves, viradas) → tab ASCII |
| `js/core/gerador.js` | Exercícios → tab ASCII (escalas, posições, padrões, ritmo) |
| `js/core/teoria.js` | Afinação, nomes, grau, tom provável (`detectKey`) |
| `js/audio/motor.js` | Corda física, timbres, vozes, metrônomo (`configure`, `ensureAudio`, `pluckStep`, `changeTimbre`) |
| `js/audio/nam.js` | Leitura do .nam e motor da rede (worklet e thread principal) |
| `js/audio/bateria.js` | Síntese das peças da bateria (Float32Array) |
| `js/dados/store.js` | Biblioteca, progresso, rotina e preferências: na conta (`attachCloud`, grava só o que mudou) ou em `localStorage` (`tabreader.v1`); migração das tabs do navegador |
| `js/nuvem.js`, `js/firebase-config.js` | Firebase: login, erros em português, adaptador do Firestore |
| `js/telas/entrar.js` | Entrar / criar conta / Google / esqueci a senha |
| `js/dados/rotinas.js` | Rotinas do dia e exercícios por objetivo, por instrumento (`rotinaDoDia(inst)`, `objetivosDe(inst)`) |
| `js/ui/braco.js`, `js/ui/bateria.js`, `js/ui/dom.js` | Braço em SVG (6, 5 ou 4 cordas); grade + kit da bateria; utilitários (segmentado, alça, toast, formas, `instGlyph`) |
| `js/telas/*.js` | Uma tela por arquivo: `render(view, arg)` devolve a limpeza |

## Como rodar e testar (Windows)
- Servidor: `.claude/launch.json` ("tabreader", porta 8765) ou `npm run serve`; abrir `http://localhost:8765/`. Módulos ES não abrem por `file://`.
- Testes: `npm test` (parser, frases, tom, gerador exaustivo, NAM contra `tests/fixtures/nam-sd1.json`, armazenamento na conta com nuvem falsa, baixo e bateria).
- Testar telas no navegador sem login: página temporária com import map trocando `js/firebase-config.js` por `export const FIREBASE_CONFIG=null` (modo local); apague depois.
- Navegador do app: o Python serve com cache; depois de editar CSS/JS, force com `fetch(arquivo,{cache:'reload'})` antes de recarregar.
- Áudio sem ouvir: importe `js/audio/motor.js?i=N` (instância nova), `configure({settings, steps, ups, makeContext: () => Proxy de OfflineAudioContext com currentTime controlado, AudioWorkletNode: shim que cria no contexto offline real})`, `await namLoad()`, chame `pluckStep` e analise o buffer. Fixe `Math.random` com semente para comparar versões.
- Validar a rede NAM contra a biblioteca oficial: venv com `torch` (CPU) + `neural-amp-modeler` (`init_from_nam`).
- Celular: viewport "mobile" (375 px) e Palco 844×390 no navegador do app; confira `scrollWidth === innerWidth`.

## Estado
v2 publicada (`main`), com login Firebase e, desde 01/12/2026, baixo e bateria; afinações e capotraste prontos localmente. Falta: teste em celular real (iPhone/Android), ouvir baixo/bateria em fones reais, licenças de IR/NAM antes de divulgar.
