# TabReader — leitor de tablatura animado

Página única (`leitor-tab.html`, HTML + CSS + JS puros, sem build). Lê tab de guitarra em ASCII e anima a nota atual no braço (SVG), corda por corda, casa por casa, no estilo fretLIVE. Não é um "Guitar Hero": o braço é fixo.

A documentação completa (ideação, decisões, arquitetura, roadmap) está em `Leitor de Tablatura — documentação ponta a ponta.md`. Ao mudar comportamento relevante, atualize a doc também — inclusive a seção "Código completo", que hoje é cópia exata do HTML.

## Regras
- Um arquivo só, sem dependências externas, até passar de ~800 linhas.
- O parser fica entre `//#PARSER-START` e `//#PARSER-END` e deve continuar testável no Node (sem DOM).
- Exercícios geram tab ASCII e reaproveitam o leitor; o gerador deve continuar sem DOM. Ao mexer nele, rode o teste exaustivo (todas as combinações; notas na escala, casas 0–22, o parser relê igual, espaçamento regular).
- Caixa dos timbres com amp: IR Vox AC30 2x12 Greenback embutida em base64 (`CAB_IR_B64`), do pacote "Presets PM" de Diego Soares (`C:\Users\jvmar\Downloads\Presets PM. Diego A Soares\Presets PM\`). Confirmar a licença antes de publicar. Timbres Vox (`VOX`) aproximam os presets `.prst` do Pocket Master; formato decodificado na doc. Ao mudar um timbre, recalibre `out` para RMS ~0,1 na tab de exemplo.
- NAM: timbre "Boss SD-1 (captura NAM)" usa capturas do pedal (zip em `Captura NAM/`, fora do git; pesos do submodelo leve embutidos em `SD1_MODES`). Motor em `namEngine()` (formatos 0.5 e 0.7, sem gate/FiLM/grupos/head1x1), validado contra `neural-amp-modeler` 0.13 (erro ~7e-7). Roda em AudioWorklet só em contexto seguro (file://, localhost, https); senão cai para `ScriptProcessorNode`. Qualquer falha deve cair no drive provisório, nunca deixar o app mudo.
- O áudio fica entre `//#AUDIO-START` e `//#AUDIO-END` (corda física Karplus-Strong estendido com palhetada triangular, dois planos de vibração e captador; cadeia por timbre). Ele só depende de `ac`, `S`, `steps`, `upS` e `TUNING`, o que permite testá-lo isolado.
- Layout pensado para celular (viewBox do braço com largura 720). Botões com pelo menos 44 px. Textos do SVG usam `G.fs(px)` para ficarem com ≥ ~12 px reais em tela estreita.
- Marca: logo TabReader no topo (WebP base64 em `.top .logo`; original em `Logo/`). Para trocar, recorte a margem transparente e gere ~120 px de altura.
- Visual: braço de Telecaster em maple; tema inspirado na Fender (preto, detalhes em vermelho, títulos condensados em caixa alta), sem nome, logotipo ou headstock da marca. **Cantos sempre retos** (nenhum `border-radius`), exceto as notas redondas no braço. Cores das notas são escuras (contraste com o maple); cores ficam nos tokens de `:root` e em `COL`.
- Dois estados: sem tab, a página mostra só "Cole sua tablatura" (`#entry`); com tab, o leitor (`#study`): barra "Tablatura · N notas · N frases · Trocar" → braço → reprodução (frases, BPM, Som, Metrônomo, Repetir, Contagem) → Ajustes (recolhido). Colar não carrega sozinho (só o botão Carregar ou Ctrl+Enter); a última tab fica em `localStorage.lastTab`. Nada de texto explicativo que não seja necessário.
- Textos da interface em português do Brasil.
- Não commitar tablaturas protegidas por direitos autorais; testar com tabs próprias ou coladas só localmente (ex.: arquivos em `tabs-locais/`, que está no `.gitignore`).

## Modelo de dados
Nota:  { col, gcol, string (0 = e agudo .. 5 = E grave), fret, tech (null|'h'|'p'|'s'), from, bendTo, relTo, vib }
Passo: { gcol, notes[], t }   // t em unidades de coluna; layout() calcula

## Mapa do código
| Função | Papel |
| --- | --- |
| `isTabLine`, `tokenize`, `parseTab` | Parser: texto da tab para lista de passos |
| `layout()` | Calcula o `t` de cada passo e o `endT` |
| `buildBoard()` | Camada estática do braço e geometria em `G` |
| `render(i)` | Camada dinâmica do passo `i` e painel de texto |
| `goTo(i)`, `updateUI()` | Navegação manual, barra de posição e contador |
| `play()`, `pause()`, `frame()` | Reprodução com `requestAnimationFrame`; toca só os passos `secA()..secB()` e repete entre `loopStart()` (contagem) e `loopEnd()` (respiro) |
| `makeExercise()` e `ex*` (bloco `//#EXERCISE-START…END`, testável no Node) | Gerador de exercícios: escala + posição + padrão + ritmo → tab ASCII; `load(text, ex)` carrega com contexto `EX` |
| `noteLabel()`, `detectKey()` | Casa / grau / nome dentro das notas; tom provável de uma tab |
| `findPhrases()`, `measureOf()` | Frases automáticas (no bloco do parser; `parseTab` devolve também `bars` e `staveStarts`) |
| `setSection()`, `renderPhrases()`, `renderCount()` | Trecho de estudo (`sec = {a,b,name,pa,pb}` ou `null` = solo inteiro): 1 clique = 1 frase; com 1 frase selecionada, outro clique = intervalo |
| `metroReset()`, `metroWrap()`, `metroTick()`, `metroClick()` | Metrônomo: cliques agendados no relógio do áudio a partir de uma âncora; refaça a âncora (`metroReset`) sempre que `pos`, BPM ou `cpb` mudarem fora do fluxo normal |
| `stringBuffer()`, `buildChain()`, `ensureAudio()` | Áudio: corda Karplus-Strong, cadeia de timbre, contexto |
| `namSpec()`, `namEngine()` (`NamNet`, `NamRunner`), `namLoad()`, `sd1Chain()` | NAM: lê a captura, rede em fluxo, carrega o AudioWorklet (ou ScriptProcessor), cadeia do SD-1 |
| `pluckStep(i)`, `newVoice()`, `damp()`, `trigger(i)` | Áudio: uma voz por corda, legato (h/p/s), bend/release, vibrato, abafamento |
| `load(text)` | Parseia, calcula tempo, monta o braço e mostra status |

## Como testar (Windows)
Ambiente: Node 24, Python 3.12 (`python`, não `python3`), Chrome e Edge instalados.

Parser no Node (sem DOM). Com o exemplo embutido deve dar `2 trechos 19 passos`; troque `demo` por `fs.readFileSync('arquivo.txt','utf8')` para outra tab:
```bash
node -e "const fs=require('fs');const h=fs.readFileSync('leitor-tab.html','utf8');const src=h.split('//#PARSER-START')[1].split('//#PARSER-END')[0];const {parseTab}=new Function(src+';return {parseTab,isTabLine,tokenize};')();const demo=h.split('id=\"demoTab\">')[1].split('</script>')[0];const r=parseTab(demo);console.log(r.staves,'trechos',r.steps.length,'passos')"
```

Visual em largura de celular (screenshot, Git Bash; `pwd -W` dá o caminho `C:/...` que o Chrome precisa). Os erros `external_registry_loader_win` no stderr são inofensivos:
```bash
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --window-size=390,900 --virtual-time-budget=3000 --screenshot="$(pwd -W)/out.png" "file:///$(pwd -W)/leitor-tab.html"
```
Atenção: no Windows o Chrome headless impõe largura mínima de janela (~500 px), então em `--window-size=390` o screenshot sai cortado à direita sem ser bug da página. Para conferir o layout de celular de verdade, use o navegador do app com viewport "mobile" (375 px) e confira `document.documentElement.scrollWidth === innerWidth`.
O navegador do app abre o arquivo como uma cópia (URL `data:`): depois de editar, use `navigate` de novo; `location.reload()` mostra a versão antiga.
Para ver um passo específico, injete numa cópia temporária um script que clique `bNext` n vezes após o `load`.

Áudio sem ouvir: no navegador do app, com a página aberta, extraia o trecho `//#AUDIO-START..END` de `document.scripts`, rode-o com `new Function` passando `ac` = um `Proxy` de `OfflineAudioContext` cujo `currentTime` é controlado pelo teste, chame `pluckStep` para cada passo e analise o buffer renderizado (pico, RMS, NaN e altura por autocorrelação com interpolação parabólica). Meça a altura no timbre "clean": distorção e delay confundem o medidor.

NAM/AudioWorklet: a prévia `data:` do navegador do app não é contexto seguro (sem `audioWorklet`, testa só o ScriptProcessor). Para o caminho do AudioWorklet, suba `.claude/launch.json` ("tabreader", porta 8765) e abra `http://localhost:8765/leitor-tab.html`. No teste offline, sombreie `AudioWorkletNode` dentro do `new Function` para criar o nó no `OfflineAudioContext` real (o `Proxy` não passa na checagem de tipo) e faça `await namLoad()` antes de tocar. Para validar a rede contra a biblioteca oficial: venv com `torch` (CPU) + `neural-amp-modeler`, `init_from_nam(submodelo)`.

Celular na rede local: `python -m http.server 8000` na pasta e abrir `http://<IP-do-PC>:8000/leitor-tab.html`.

## Estado
v1 funcional e publicada como artefato privado no claude.ai (a publicação ainda tem o áudio antigo; não republicar sem o usuário pedir). Áudio de corda física feito localmente e verificado offline. Falta testar com a tab real de "Time" (Pink Floyd) e ouvir o áudio no celular, inclusive Safari/iOS. Próximos passos: ver "Roadmap" na documentação.
