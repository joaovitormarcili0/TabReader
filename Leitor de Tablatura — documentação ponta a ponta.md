# TabReader — documentação ponta a ponta (v2)

30/11/2026 · atualizado em 01/12/2026 (baixo, bateria e afinações) · @João Vitor

## Resumo

O TabReader lê uma tablatura em ASCII de **guitarra, baixo (4 ou 5 cordas) ou bateria** e mostra cada nota acendendo: num braço, corda por corda e casa por casa, ou, na bateria, numa grade de peças com um mini kit que mostra a mão ou o pé. Toca com som de corda física (guitarra com captura NAM de um Boss SD-1; baixo limpo ou com drive) ou bateria sintetizada. Ajuda a estudar por frases (loop, contagem, respiro, velocidade) e gera exercícios para os três instrumentos.

| Item | Detalhe |
| --- | --- |
| Versão | **v2** + baixo e bateria, publicada na `main` |
| Site | https://joaovitormarcili0.github.io/TabReader/ — só muda quando o usuário pedir |
| Código | https://github.com/joaovitormarcili0/TabReader |
| Stack | HTML, CSS e JavaScript puros em **módulos ES, sem build e sem dependências**; SVG para o braço; Web Audio + AudioWorklet para o som |
| Rodar localmente | `python -m http.server 8765 --bind 127.0.0.1` (ou `npm run serve`) e abrir `http://localhost:8765/` |
| Testes | `npm test` (Node 24, sem dependências) |
| História | A v1 (arquivo único) e toda a evolução até ela estão em [docs/historico-v1.md](docs/historico-v1.md) |

## O que mudou da v1 para a v2

- **Visual Bauhaus profissional**, com design system (tokens, tipografia, componentes) e **tema claro, escuro e automático**. Cantos retos; vermelho só para ação e "está tocando".
- **Braço minimalista** (linhas sobre papel / linhas claras sobre preto). O braço de madeira saiu.
- **Fluxo novo**: chegada → Minhas tabs / Exercícios → sala de prática → Palco.
- **Biblioteca**: várias tabs salvas, com progresso por frase, melhor tempo, busca e filtros.
- **Nova tab com prévia** que valida a tab antes de salvar.
- **Sala de prática** com modos Ouvir / Praticar / Palco, tab em texto com cursor, linha do tempo proporcional das frases, velocidade em %, treino progressivo e ajustes num diálogo.
- **Exercícios** com rotina do dia, exercícios por objetivo e "monte o seu".
- **Palco** para o celular deitado na estante.
- **Timbres**: só Boss SD-1 (padrão) e Guitarra limpa (os de drive genérico, rock, Vox e violão saíram).
- **Código em módulos** com testes automáticos.

Decisões do usuário que guiaram o revamp: módulos sem build; braço só minimalista; só SD-1 e limpa; manter tudo local até aprovar; publicar só quando pedir.

## Contas e nuvem (Firebase)

Decisões do usuário (30/11/2026): **login obrigatório**, com **e-mail/senha e Google**; as tabs ficam salvas **na conta**, privadas.

- **Firebase Authentication**: criar conta (nome opcional, e-mail, senha de 6+ caracteres), entrar, "esqueci minha senha" (e-mail no idioma do aparelho) e "Entrar com Google" (janela; se bloqueada, redirecionamento). Mensagens de erro traduzidas (`nuvem.errorText`).
- **Cloud Firestore**: `usuarios/{uid}` guarda preferências, progresso dos exercícios e rotina; `usuarios/{uid}/tabs/{id}` guarda cada tab (nome, texto, progresso). Cache offline ligado: funciona sem internet e sincroniza depois.
- **Regras** (`firestore.rules`): cada pessoa só lê e escreve a própria pasta; tabs nunca ficam públicas; nome até 120 caracteres e texto até 200 mil; qualquer outro caminho é negado.
- **Gravação**: só o que mudou, agrupado (~0,8 s); falhou, tenta de novo na próxima gravação; grava também ao sair da página.
- **Tabs de antes da conta**: se o navegador tinha tabs salvas localmente, Minhas tabs oferece "Levar para a minha conta" (uma vez por conta).
- **Rotas**: sem login só abrem a chegada (`#/`) e `#/entrar`; o resto leva a `#/entrar?volta=...` e volta depois. A navegação mostra "Entrar" ou as iniciais com o menu da conta (nome, e-mail, semana de estudo, Sair).
- **Semana de estudo** (menu da conta): 7 quadrados, de domingo a sábado (D S T Q Q S S). Um dia conta quando a pessoa aperta Tocar e pelo menos 5 notas ou batidas passam (tab, exercício ou Palco; `js/sessao.js` → `store.markStudy`). Dia estudado em vermelho (exceção combinada à regra do vermelho), hoje com contorno, dias futuros tracejados; total da semana e sequência de dias seguidos (`store.weekOf`). Dias no fuso local, salvos na conta (`study`).
- **Configuração**: `js/firebase-config.js` (hoje `null`). Enquanto for `null`, a tela de login mostra o aviso e o botão **"Continuar no modo local"** (dados só neste navegador), para desenvolver e testar.
- **Passo a passo para criar o projeto**: [docs/firebase.md](docs/firebase.md).
- O SDK do Firebase (10.12.2) vem do CDN do Google (`gstatic.com`), carregado só quando há configuração. É a única dependência externa do app.

## Instrumentos: guitarra, baixo e bateria

Um app só; o que muda é a **vista do instrumento**. Biblioteca, sala de prática, frases, loop, velocidade, Palco e progresso são os mesmos.

| | Guitarra | Baixo | Bateria |
| --- | --- | --- | --- |
| Tab | 6 linhas (e B G D A E) | 4 (G D A E) ou 5 (com B) | uma linha por peça: `CC RD HH SD T1 T2 FT BD` (aceita `C H S B K`...), `x`/`X` prato, `o`/`O` tambor, `g` fantasma, `f` flam; linha de mãos opcional sem nome (`  |DEDE|`, D/E ou R/L) |
| Vista | braço minimalista | o mesmo braço, cordas mais grossas | grade de raias + mini kit visto de cima |
| Som | Boss SD-1 ou limpa | Baixo limpo ou Baixo com drive | Bateria acústica (sintetizada) |
| Unidade de estudo | frase | frase | compasso |
| Exercícios | escalas, técnica, velocidade | linhas (fundamental e quinta, oitavas, walking), arpejos e escalas | rudimentos, grooves, viradas |

- **Qual instrumento**: `detectInstrument` olha as linhas da tab (peças de bateria; trechos de 6, 5 ou 4 linhas). Na nova tab a prévia mostra o detectado e deixa trocar; o item guarda `inst` (tabs antigas sem o campo são detectadas ao abrir).
- **Identidade**: o vermelho continua só para ação e "tocando". Cada instrumento tem um símbolo geométrico — 6 linhas finas, 4 linhas grossas, kit de círculos — usado em Minhas tabs (filtro Todos · Guitarra · Baixo · Bateria, quando há mais de um), em Exercícios (seletor no topo) e na nova tab. A etiqueta da sala diz `TAB · BAIXO 5`, `EXERCÍCIO · BATERIA`...
- **Bateria**: um caractere = uma semicolcheia (4 por tempo; ajustável em "Colunas por tempo") e as barras `|` não contam tempo, então o ritmo é exato, pausas inclusive; a repetição fecha no fim do compasso. A grade mostra 2 compassos (1 no celular), a contagem `1 e & a` e uma linha que acompanha o tempo. Membro: a linha de mãos manda; senão chimbal/pratos na mão direita, caixa na esquerda, tons na direita, bumbo no pé direito (`limbsOf`).
- Protótipos: `prototipos/instrumentos-sala.html`, `instrumentos-telas.html` e `instrumentos-navegavel.html` (navegável).

## Afinações e capotraste (`js/core/afinacao.js`, `js/ui/afinacao.js`)

- **Descoberta** (`detectTuning`, na nova tab e ao abrir uma tab antiga): texto da tab ("Tuning: Eb Ab Db Gb Bb Eb", "Afinação: DADGAD", "Drop D", "Half step down", "meio tom abaixo"...) > nomes das linhas (`D|` na corda grave, `c#|`...) > padrão. Capotraste por "Capo 2" / "capotraste na casa 2".
- **Prontas**: guitarra/violão — Padrão, Meio tom abaixo, Um tom abaixo, Drop D, Drop C#, Drop C, DADGAD, Open G, Open D; baixo — Padrão, Meio tom, Um tom, Drop D; 5 cordas — Padrão, Meio tom, Drop A. Ou personalizada (cada corda com − e +, até 7 semitons da padrão).
- **Modelo**: o item guarda `tuning` (MIDI por corda, de cima para baixo, como `TUNING`) e `capo`. As casas continuam as da tab (o que se toca); o som, os nomes das notas, os graus e o tom provável usam `tuning + capo`.
- **Nova tab**: a prévia mostra a afinação, de onde veio e o que muda ("6ª corda E → D", "todas as cordas meio tom abaixo"), com o editor.
- **Sala**: etiqueta (`TAB · DROP D · CAPO 2`), faixa com a afinação e "Afinar agora", botões **Afinar** e **Ajuste de afinação** (só tabs) além de Ajustes. No braço, cordas alteradas com o nome forte e sublinhado (sem vermelho) e barra "CAPO"; a nota diz "casa 0 (casa 2 no braço)".
- **Afinar**: cada corda com a nota de referência (`motor.toneStart/toneStop`), que **soa até parar** no mesmo botão ou fechar a janela (✕, Esc ou sair da sala); toca mesmo com "Som" desligado.
- **Tela Afinar** (`#/afinar`, `js/telas/afinar.js`; menu: Minhas tabs · Exercícios · Afinar): guitarra/violão, baixo 4 ou 5 cordas; afinação pronta ou personalizada; cada corda é um botão grande que soa até parar. A escolha fica nas preferências (`afinador`).
- Exercícios continuam na afinação padrão.
- O logo leva a Minhas tabs (a "home" de quem entrou); sem login, à chegada. A chegada (`#/`) só aparece para quem não tem nenhuma tab salva; com tabs, `#/` vai direto para Minhas tabs.

## Fluxo do usuário

1. **Chegada (`#/`)** — pública: sem login mostra "Criar conta grátis" e "Entrar"; com login, promessa ("Cole uma tablatura. Veja e ouça corda por corda."), duas ações (Abrir uma tab · Praticar escalas), "como funciona" em 3 passos e, se houver, "Continuar de onde parou".
2. **Entrar (`#/entrar`)**: abas Entrar / Criar conta, Google, esqueci minha senha.
3. **Nova tab (`#/nova`)**: colar, abrir .txt ou usar o exemplo. A prévia mostra trechos de 6 linhas, notas, frases, tom provável, barras de compasso e **linhas parecidas com tab que não foram entendidas**. O nome é sugerido pela primeira linha de texto (ou pelo nome do arquivo). "Salvar e abrir" (ou Ctrl+Enter).
   - **Editar tab (`#/editar/<id>`)**: a mesma tela, preenchida com texto, nome, instrumento e afinação salvos. Abre pelo botão "Editar tab" no canto do quadro da tablatura (sala) ou pelo menu ⋯ de Minhas tabs. Mudar o texto zera as frases dominadas e o trecho salvo (a prévia avisa); melhor tempo, meta e velocidade ficam. Cancelar volta para a sala; o rascunho da Nova tab não é afetado.
4. **Minhas tabs (`#/tabs`)**: "Continuar de onde parou", filtros (Todas, Em andamento, Dominadas, Novas), busca, ordenação (Recentes, Nome, Progresso) e lista com capa geométrica, progresso por frase, estado, melhor tempo e quando foi aberta; menu ⋯ com Editar tab, Renomear e Excluir.
5. **Sala de prática (`#/tocar/<id>`, `#/exercicio?...`)**: ouvir, praticar por frases e ir ao Palco.
6. **Exercícios (`#/exercicios`)**: rotina do dia, por objetivo, monte o seu.
7. **Palco (`#/palco/...`)**: tocar junto com o celular na estante.

## Arquitetura

```
index.html                 ← casca do app (navegação + <main id="view">), rotas por #
leitor-tab.html            ← redireciona o endereço antigo (v1) para o index.html
css/  tokens.css  base.css  componentes.css  telas.css
js/   main.js              ← login obrigatório, rotas, navegação, menu da conta, tema
      nuvem.js             ← Firebase: login e adaptador do Firestore
      firebase-config.js   ← configuração do app web do Firebase (null = modo local)
      sessao.js            ← o que está aberto (tab ou exercício), tempo-alvo, velocidade, progresso
      player.js            ← reprodução: tempo, trechos, loop, contagem, respiro, metrônomo (sem DOM)
      tema.js              ← claro / escuro / automático
      core/  parser.js (+ baixo, bateria, detecção) · gerador.js · baixo.js · bateria.js · afinacao.js · teoria.js  ← sem DOM, testados no Node
      audio/ motor.js (corda física, timbres, baixo, bateria, metrônomo) · nam.js (rede neural do pedal) · bateria.js (síntese das peças)
      dados/ store.js (biblioteca e preferências) · rotinas.js · demo.js · sd1.js · ir-ac30.js
      ui/    dom.js (utilitários, símbolos dos instrumentos) · braco.js (braço em SVG) · bateria.js (grade + kit) · afinacao.js (editor e Afinar)
      telas/ chegada.js · entrar.js · biblioteca.js · nova.js · sala.js · palco.js · exercicios.js
assets/ logo.webp · icone.svg · fontes/ (Jost, Inter, JetBrains Mono — SIL OFL)
tests/  parser · gerador · nam (+ fixtures/nam-sd1.json) · store (nuvem falsa) · instrumentos (baixo e bateria) · afinacao
firestore.rules            ← regras de segurança do Firestore
docs/firebase.md           ← passo a passo do Firebase
prototipos/                ← referências de design (HTML estático)
docs/historico-v1.md       ← documentação da v1 e da evolução até ela
```

- Cada tela exporta `render(view, arg)` e devolve uma função de limpeza (tira ouvintes de teclado, redimensionamento, eventos do player).
- O **player** não conhece o DOM: as telas assinam eventos (`load`, `step`, `count`, `section`, `play`, `pause`, `loop`).
- A **sessão** é compartilhada pela sala e pelo Palco; trocar entre eles não reinicia a música. Sair para outra tela para o som.
- O site é estático: funciona no GitHub Pages como está. Localmente precisa de servidor (módulos ES não abrem por `file://`).

## Design system

Referência visual completa: `prototipos/design-system.html` (abre com a chave Claro/Escuro). Implementação: `css/tokens.css` e `css/componentes.css`.

- **Princípios**: o braço é o protagonista; vermelho é ação; espaço em vez de caixas; legível de longe.
- **Cores (tokens)**: `--bg`, `--surface`, `--surface-2`, `--text`, `--text-2`, `--text-3`, `--line`, `--line-strong`, `--inverse-*`, `--accent` (#D52B1E), `--accent-text`, `--blue`, `--yellow`, `--success`, `--focus`, e os do braço (`--neck-*`, `--note-*`, `--cur-*`). Cada um tem valor no claro ("cartaz", papel #F3EBDD) e no escuro ("palco", #0E0E0E). Contraste conferido (AA).
- **Tipografia**: Jost (títulos, números, graus), Inter (interface), JetBrains Mono (tab, rótulos). Escala: 56 / 40 / 28 / 20 / 16 / 14 / 11 (rótulo mono, caixa alta).
- **Espaço**: 4, 8, 12, 16, 24, 32, 48, 64. Largura máxima 1200 px; margem 48 px (16 px no celular).
- **Cantos sempre retos**; a única curva é o círculo (nota, tocar).
- **Formas com significado**: círculo = escalas/nota; quadrado = técnica; triângulo = velocidade; quarto de círculo = em andamento. Também viram a "capa" de cada tab (`coverOf(id)`).
- **Componentes**: botões (primário, sólido, contorno, discreto), segmentado (no lugar de selects pequenos), chip liga/desliga, etiquetas e estados, abas sublinhadas, campos, alça de altura, barra de progresso, linha do tempo, bloco invertido, menu ⋯, diálogo, aviso (toast).
- **Tema**: `html[data-theme]`; a escolha (Automático / Claro / Escuro) fica nas preferências e o botão da navegação alterna. Um script no `<head>` aplica o tema antes de desenhar (sem piscar).

## O braço (`js/ui/braco.js`)

- Camada estática em `build()`: fundo, cordas (engrossam no grave), trastes, números das casas e notas "fantasma" do trecho; nos exercícios, também a escala inteira em volta (tracejada).
- Camada dinâmica em `render(i)`: nota atual (círculo cheio, maior, anel vermelho), próxima (anel tracejado fino e esmaecido, para não competir com a atual; forte só na contagem; na última nota de um trecho em loop, aponta para a primeira), rastro das 3 anteriores do trecho, ligação pontilhada, linha de ligado/slide com H, P, ↗, ↘, seta de bend com o valor (½, 1, 1½, 2) e vibrato.
- Dentro da nota: **casa**, **grau** ou **nome** (Ajustes). Tônica em vermelho quando o tom é conhecido (exercícios, ou graus ligados numa tab).
- Cores só por classes CSS (`.nk-*`, `.n-*`), então o braço segue o tema sem redesenhar.
- Janela: ajustada às notas do trecho (com 3 casas de folga nos exercícios) ou braço completo.
- Celular: largura lógica entre 440 e 720 conforme a tela (notas e números maiores em tela estreita); textos com no mínimo ~10–12 px reais.
- Baixo: `snames`/`tuning` com 4 ou 5 cordas; cordas mais grossas e um pouco mais espaçadas.

## Parser e frases (`js/core/parser.js`)

Mesmo parser da v1 (detalhes em `docs/historico-v1.md`): trechos de 6 linhas, casas de dois dígitos, técnicas `h p / \ s b r ~`, barras de compasso (`|` ou `:` na mesma coluna em 4+ linhas) e frases automáticas (`findPhrases`: corta em linhas da tab e pausas longas, divide frases com mais de 12 notas — de preferência numa barra —, junta as com menos de 3). **Novo na v2**: `parseTab` devolve também `blocks` (texto original e prefixo de cada linha), usado pelo cursor da tab em texto. **Baixo e bateria**: `parseTab(texto, {strings, tuning})` lê trechos de 4/5 linhas e dá `midi` a cada nota; `parseDrumTab` lê a bateria (passos com `cc`/`blk` para o cursor e `len` = duração total); `drumPhrases` faz um compasso por frase; `parseFor(texto, inst)` escolhe o caminho certo.

## Reprodução (`js/player.js` e `js/sessao.js`)

- Tempo em unidades de coluna; unidades por segundo = BPM ÷ 60 × colunas por tempo. Espaçamento proporcional (lacuna entre 1 e 16 colunas) ou uniforme.
- **Trecho** = frase ou intervalo de frases (`{a, b, pa, pb}`). Seleção na linha do tempo: 1 clique = uma frase; com uma frase selecionada, outro clique = intervalo; "Tudo" = solo inteiro.
- **Loop** de `loopStart()` (1 compasso de contagem, se ligada) a `loopEnd()` (fim do trecho fechado num tempo inteiro + respiro). Na volta a sobra de tempo é mantida.
- **Metrônomo** agendado no relógio do áudio a partir de uma âncora; acento no 1º tempo do trecho; a contagem clica mesmo com o metrônomo desligado.
- **Volume** (alto-falante no rodapé da sala): Contagem, Metrônomo e Som, de 0 a 100 (padrão 70; ganho em curva quadrática, 100 ≈ +6 dB). Salvo em `settings.vol` e vale também no Palco. O Som entra depois do limitador; a nota do afinador não depende dele. Soltar o controle da contagem ou do metrônomo toca um clique de amostra.
- **Velocidade**: tempo-alvo (BPM original da tab, padrão 90; meta da rotina nos exercícios, padrão 80) × porcentagem (de 40% até chegar a 200 BPM; com 90 BPM, até 222%). Tempo original vai até 200 BPM.
- **Treino progressivo**: começa em 60% e sobe 5% a cada volta completa, até 100%.
- **Progresso**: cada volta completa registra "praticada" e o **melhor BPM**; nas tabs, "Marcar trecho como dominado" marca/desmarca as frases do trecho. O trecho em que parou é lembrado.

## Áudio (`js/audio/`)

Detalhes de síntese e validação em `docs/historico-v1.md` (seções Áudio e NAM). Na v2:

- **Corda física** (Karplus-Strong estendido): palhetada triangular + raspada, dois planos de vibração, afinação exata (≤ 0,1 cent), captador magnético com posição e ressonância, 3 variações por nota, força ±12%.
- **Timbres**: **Boss SD-1** (padrão; captura NAM em AudioWorklet → amp estilo Vox limpo → IR AC30 2x12 Greenback → delay/reverb; 9 modos: Boost I–III, Drive I–VI) e **Guitarra limpa**.
- Sem AudioWorklet (contexto não seguro), a rede roda num ScriptProcessor; enquanto carrega, um drive provisório; nunca fica mudo.
- **Baixo**: a mesma corda física com dedos (ataque macio, perto do braço, sustentação longa), afinação G D A E (B = MIDI 23); **Baixo limpo** (equalização de amp de baixo + compressor) ou **Baixo com drive** (grave limpo + médios saturados, em paralelo).
- **Bateria** (`audio/bateria.js`, sem DOM): bumbo e tons = seno com queda de afinação + estalo; caixa = pele + esteira; chimbal (fechado, aberto, de pé), prato e condução = ondas quadradas "metálicas" + ruído. 3 variações por peça, fantasma a 25%, acento a 100%, flam, chimbal novo corta o anterior.
- Volumes conferidos em render offline: guitarra limpa, baixo limpo, baixo com drive e bateria com RMS ~0,12.
- **Equivalência com a v1**: a extração do motor foi conferida renderizando a tab de exemplo com o código antigo e o novo (mesma semente aleatória): diferença máxima < 1e-5 nos dois timbres.

## Exercícios (`js/core/gerador.js`, `js/telas/exercicios.js`, `js/dados/rotinas.js`)

- Gerador igual ao da v1: pentatônicas (5 posições, 2 notas por corda), blues, maior e 7 modos (7 posições, 3 notas por corda); padrões subir/descer, sequências de 3 e 4, terças, ligados; colcheias, tercinas, semicolcheias; o exercício vira tab ASCII com ritmo exato.
- **Rotina do dia** (`ROTINAS`, uma por dia em rodízio): 3 passos com duração e meta de BPM. "Concluir passo" avança; completar a rotina conta a **sequência de dias**.
- **Por objetivo** (`OBJETIVOS`): Escalas, Técnica (inclui "Todas as posições"), Velocidade (abre com treino progressivo). "Bends até a nota" e "Desafio do minuto" aparecem como "em breve".
- **Monte o seu**: tom (12 botões), escala (segmentado + menu de modos), padrão, ritmo, repetições e prévia com o mini-braço da posição (tônica em vermelho), notas com graus e duração estimada.
- Exercícios não entram em Minhas tabs; o progresso (melhor BPM) é guardado pela assinatura dos parâmetros.
- **Baixo** (`core/baixo.js`): 8 exercícios em qualquer tom — fundamental e quinta, oitavas e walking sobre I–IV–V–I (um compasso por acorde, fundamentais nas cordas E/A perto da tônica), arpejos menor e maior, pentatônicas menor e maior, escala maior —, numa caixa de 5 casas; semínimas ou colcheias. Rotinas `ROTINAS_BAIXO`, objetivos `OBJETIVOS_BAIXO`, "Monte o seu" com prévia no braço do baixo.
- **Bateria** (`core/bateria.js`): rudimentos (toque simples, duplo, paradiddle, acentos — com as mãos), grooves (rock, rock em semicolcheias, funk, disco, bossa) e viradas (1 e 2 tempos, pelos tons). Rotinas `ROTINAS_BATERIA`, objetivos `OBJETIVOS_BATERIA`.
- Rota: `#/exercicio?i=baixo&r=9&k=raizquinta&n=1&x=2` e `#/exercicio?i=bateria&k=paradiddle&x=2` (sem `i` = guitarra). O instrumento escolhido fica nas preferências (`exInst`).

## Palco (`js/telas/palco.js`)

Celular deitado: braço grande (na bateria, a grade; a fila "a seguir" mostra peça e membro); BPM grande com − / + (5%); pausar de 96 px; bolinhas de tempo (acento no 1º); trecho e velocidade no topo; fila "a seguir" com as próximas notas; número gigante na contagem. Entra em tela cheia ao vir da sala (gesto do usuário) ou pelo botão "Tela cheia"; tenta travar em paisagem; mantém a **tela acesa** (Wake Lock) enquanto aberto. Em pé, empilha os controles e mostra "Gire o celular".

## Dados (`js/dados/store.js`)

Depois do login, tudo na **conta** (Firestore, ver "Contas e nuvem"); no modo local de desenvolvimento, em `localStorage` (`tabreader.v1`). Mesmo modelo nos dois:

- `items`: tabs (`id, title, text, inst, strings, tuning, capo, key, notes, phrases, createdAt, openedAt, practicedAt, done[], best, target, speed, sec`). Estado: Nova (nunca praticada), Em andamento, Dominada (todas as frases).
- `ex`: progresso dos exercícios por assinatura (`raiz-escala-posição-padrão-ritmo`).
- `study`: dias de estudo (`AAAA-MM-DD`, fuso local; os últimos 120).
- `routine`: rotina do dia (data, passos feitos de cada rotina — uma por instrumento —, sequência).
- `settings`: tema, timbre, modo do SD-1, timbre do baixo, instrumento dos exercícios, som, metrônomo, contagem, volumes (`vol`), respiro, loop, espaçamento, braço, notas do trecho.
- Migração: a "última tab" da v1 (`lastTab`) vira um item "Última tab (versão anterior)".
- Na conta, as tabs e o progresso aparecem em qualquer aparelho.

## Acessibilidade

Botões e alvos com 44 px ou mais (96 px no Palco); contorno de foco visível; "pular para o conteúdo"; painel da nota com `aria-live`; estados com `aria-pressed`; atalhos (Espaço, ← →, Esc); animações desligadas com "reduzir movimento"; contraste AA nos dois temas.

## Testes

| Teste | Como | Resultado |
| --- | --- | --- |
| Parser, frases, tom | `tests/parser.test.mjs` | ok |
| Gerador: 12 tons × 10 escalas × posições × 5 padrões × 3 ritmos = 11.520 combinações | `tests/gerador.test.mjs` | 0 falhas |
| Rede NAM vs biblioteca oficial `neural-amp-modeler` 0.13 (Drive III e Boost I) | `tests/nam.test.mjs` + `tests/fixtures/nam-sd1.json` | diferença < 1e-5 |
| Som da v2 vs v1 (render offline, mesma semente) | navegador, `localhost` | < 1e-5 |
| Fluxo completo no navegador: nova tab → sala → tocar → frase → dominada → ajustes → palco → biblioteca; rotina; objetivo com progressivo (60 → 65 → 70%); monte o seu | navegador do app, `localhost` | sem erros |
| Baixo e bateria: detecção, baixo de 5 cordas, ritmo exato da bateria, mãos e membros, 192 exercícios de baixo relidos iguais, exercícios de bateria, sons finitos | `tests/instrumentos.test.mjs` | ok |
| Baixo e bateria no navegador (modo local): biblioteca com filtro, nova tab com detecção e troca, sala do baixo e da bateria tocando, exercícios dos 3 instrumentos, Palco 844×390, celular 375 px | navegador do app | sem erros |
| Afinações: padrão, Drop D pelas linhas, texto (Tuning:, Drop C, meio tom, DADGAD), capotraste, baixo Drop D e 5 cordas, tom muda e casas não | `tests/afinacao.test.mjs` | ok |
| Afinações no navegador (modo local): nova tab detecta Drop D, sala com faixa/etiqueta/capo, Ajuste de afinação (Drop C + capo 2 salvos no item), Afinar (soa até parar, troca, para ao fechar), celular 375 px | navegador do app | sem erros |
| Armazenamento na conta com nuvem falsa: carregar, gravar só o que mudou, excluir, tentar de novo após falha, migrar tabs do navegador uma vez | `tests/store.test.mjs` | ok |
| Login sem Firebase: chegada pública, rota protegida → login, abas, validação, mostrar senha, modo local, menu da conta, sair | navegador do app | sem erros |
| Celular 375 px (todas as telas) e Palco 844×390 | navegador do app | sem rolagem lateral; textos do braço ≥ 10 px |
| Não testado | — | login real no Firebase (aguarda a configuração do projeto), iPhone/Safari real (áudio NAM, Wake Lock, tela cheia), Android real, leitor de tela |

## Pendências e próximos passos

1. **Testar em celular real** (Android e iPhone): som do SD-1, tela acesa, tela cheia e desempenho.
2. Ouvir baixo e bateria em fones/caixas reais e ajustar timbres; bateria: shuffle (tercinas), mais grooves e viradas.
3. Exercícios: bends até a nota, desafio do minuto, digitação (dedos), bordão da tônica.
4. Testar com a tab real de "Time" (pedido original da v1).
5. Antes de qualquer divulgação ampla: confirmar as licenças da IR (Diego Soares) e das capturas NAM (TONE3000).
