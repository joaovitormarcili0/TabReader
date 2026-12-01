# Leitor de Tablatura — documentação ponta a ponta

Nov 30, 2026 · @João Vitor

## Resumo

O Leitor de Tablatura é uma página HTML única que lê uma tab de guitarra em ASCII e anima cada nota no braço, corda por corda e casa por casa. A v1 está pronta e publicada (a versão publicada ainda tem o áudio antigo); o parser e a renderização foram testados, e o novo áudio de corda física foi verificado por renderização offline, mas ainda precisa ser ouvido no celular e no Safari/iOS.

| Item | Detalhe |
| --- | --- |
| Arquivo | `leitor-tab.html` (vira o `index.html` do artefato), um único arquivo com HTML, CSS e JS |
| Página publicada | [Leitor de Tablatura](https://claude.ai/artifact/SgczSG3sY3GbBTgBq2YeFE) (privada, só o dono vê) |
| Stack | HTML, CSS e JavaScript puros; SVG para o braço; Web Audio API para o som; zero dependências e zero build |
| Origem | Conversa de 30/11/2026 no app do Claude (celular); projeto "TabReader" no claude.ai |
| Estado | v1 funcional com tab de exemplo própria; falta testar com a tab real de "Time" (Pink Floyd) |
| Onde está o código | Seção "Código completo" deste documento e doc `leitor-tab.html` no projeto TabReader |

## Ideação

A ideia partiu de querer ver um solo de guitarra como animação em vez de números e linhas: subir uma tablatura numa página HTML e receber de volta uma animação. A referência que fechou o conceito foi uma gravação de tela de uma aula da fretLIVE (escala C menor pentatônica, padrão 1).

**O que a referência mostra**

- Braço horizontal fixo na tela, com as casas numeradas de 1 a 17 e marcadores nas casas usuais.
- Notas como círculos com o grau da escala dentro (1, b3, 4, 5, b7); a nota tocada é destacada com uma cor (amarelo, laranja, verde, vermelho).
- Uma mão desenhada sobre o braço, com cada dedo de uma cor, indicando a digitação.

**Como a conversa evoluiu**

1. Primeira versão do pedido: o usuário passaria as linhas de solo para o Claude e receberia a animação de volta. Ficou claro que não precisa de IA em tempo de execução: um parser em JavaScript no próprio navegador lê a tab, e o Claude entra só para construir e ajustar o projeto.
2. Primeiro desenho proposto: parser, tempo, visual e áudio, com perguntas sobre o formato de entrada (ASCII ou Guitar Pro) e o estilo visual (braço animado ou notas caindo).
3. Correção do usuário, com o vídeo: não é para ser igual ao Guitar Hero, e sim animado de corda/casa em corda/casa. Isso descartou as notas caindo.
4. Pedido de teste com a tab de "Time", do Pink Floyd. A tab não foi copiada, porque é uma transcrição protegida por direitos autorais; foi criado um exemplo próprio, e o usuário cola a tab real na página.

**Decisões tomadas**

| Decisão | Escolha | Motivo |
| --- | --- | --- |
| Quem interpreta a tab | Parser JS no navegador | Funciona offline, sem custo por uso e sem esperar resposta |
| Formato de entrada da v1 | Tab ASCII (texto) | É o que sites de tab fornecem; Guitar Pro fica para depois |
| Estilo visual | Braço fixo animado, estilo fretLIVE | Escolha explícita do usuário |
| Notas caindo (Guitar Hero) | Descartado | Escolha explícita do usuário |
| Mão com dedos coloridos | Fora da v1 | Exige decidir qual dedo toca cada nota |
| Áudio | Incluído, desligado por padrão | Barato de fazer com Web Audio e útil para estudar |
| Tab de teste | Exemplo próprio | Direitos autorais; a tab real é colada pelo usuário |

## Escopo da v1

A v1 cobre o caminho completo de "colar tab" a "ver e ouvir a nota", em afinação padrão e com 6 cordas. O que depende de ritmo exato ou de dedilhado ficou para as próximas versões.

**Entrou**

- Parser de tab ASCII com 6 linhas por trecho, vários trechos em sequência, casas de dois dígitos e rótulos de corda opcionais.
- Técnicas: hammer-on (h), pull-off (p), slide (/, \\ e s), bend (b, com alvo opcional), release (r) e vibrato (\~).
- Braço em SVG com a nota atual destacada, anel tracejado na próxima nota, rastro das três anteriores e linha ligando a nota anterior à atual.
- Animação por técnica: linha que cresce entre casas (H, P, /, ), seta de bend com o valor (½, 1, 1½, 2), ondinha de vibrato.
- Controles: tocar/pausar, nota anterior e próxima, voltar ao início, barra de posição, BPM de 30 a 240, espaçamento proporcional ou uniforme, colunas por tempo (2, 4 ou 8), repetir, braço ajustado ou completo, mostrar todas as notas.
- Áudio opcional com Web Audio, painel com nome da nota, corda, casa e técnica, atalhos de teclado (espaço e setas), upload de .txt e tab de exemplo embutida.
- Layout pensado para celular, que é onde o projeto foi criado.

**Ficou de fora**

- Mão com dedos coloridos (digitação).
- Arquivos Guitar Pro, que trariam duração real de cada nota.
- Ritmo exato: no ASCII o tempo vem só do espaçamento das colunas.
- Afinações alternativas (Drop D, meio tom abaixo) e capotraste.
- Baixo ou 7 cordas, palm mute, harmônicos e nomes de acordes.
- Exportar vídeo ou GIF e salvar tabs entre sessões.

## Arquitetura

&#91;embedded content: arquitetura · 7 blocos, 2 saídas\]

O parser transforma o texto em passos com tempo; a reprodução escolhe o passo atual pela posição e pelo BPM e entrega o mesmo passo ao desenho do braço e ao áudio. Tudo roda no navegador: sem servidor, sem biblioteca e sem build.

## Lógica do parser

O parser transforma o texto da tab numa lista de "passos", onde cada passo é um instante com uma ou mais notas. Ele vive entre os marcadores `//#PARSER-START` e `//#PARSER-END` no código, o que permite testá-lo isolado no Node.

1. **Detectar linhas de tab** (`isTabLine`): a linha precisa de pelo menos 4 hífens e só pode ter dígitos, `- | : h p b r s x / \ ~ ( ) < > . ^ * v V t T =` e espaços, com um rótulo opcional de corda no início (letra A–G com # ou b). Títulos e acordes como "Verse" ou "Em G D" não passam.
2. **Agrupar em trechos**: linhas de tab consecutivas formam um bloco, e cada 6 linhas formam um trecho. Linha em branco ou texto encerra o bloco. Sobras (baixo de 4 cordas, 7 cordas) são ignoradas.
3. **Limpar cada linha**: remove o rótulo e o primeiro `|`, e troca `|` e `:` por `-`. A coluna da barra de compasso continua existindo (conta como 1 coluna de tempo), e casas vizinhas como `5|7` não se fundem em "57".
4. **Tokenizar por corda** (`tokenize`): uma sequência de dígitos é uma nota só, posicionada na coluna do primeiro dígito (a casa 12 ocupa 2 colunas e vira uma nota). As técnicas vêm dos caracteres entre as notas (tabela abaixo).
5. **Posição global**: cada trecho recebe um deslocamento igual à soma das larguras dos anteriores mais 1, e a coluna global da nota é `gcol = deslocamento + col`. Assim o fim de uma linha da tab e o início da seguinte ficam com um espaçamento natural.
6. **Agrupar em passos**: notas com o mesmo `gcol` formam um passo (um acorde ou notas simultâneas), ordenadas da corda aguda para a grave.

**Caracteres entre as notas**

| Caractere | Significado | Efeito no modelo |
| --- | --- | --- |
| `h` | hammer-on | próxima nota na corda recebe `tech:'h'` e `from` = casa anterior |
| `p` | pull-off | igual, com `tech:'p'` |
| `/` `\` `s` | slide | `tech:'s'` e `from`; se não há nota anterior, `from` fica nulo e a animação parte 2 casas antes |
| `b` | bend | `bendTo` = número seguinte (`7b9` → 9), ou casa + 2 se não houver número |
| `r` | release | `relTo` = número seguinte |
| `~` | vibrato | `vib:true` na nota anterior |
| outros (`x`, `(`, `)`, `-`) | separadores | ignorados; nota morta (`x`) não vira nota |

**Modelo de dados**

```js
// Nota (uma por número lido)
{ col, gcol, string,      // string: 0 = e agudo ... 5 = E grave
  fret,                   // casa (0 = corda solta)
  tech,                   // null | 'h' | 'p' | 's'
  from,                   // casa de origem da técnica, ou null
  bendTo, relTo,          // casas-alvo do bend e do release, ou null
  vib }                   // boolean

// Passo (um instante)
{ gcol, notes: [Nota], t } // t = posição no tempo, em unidades de coluna (calculado em layout())
```

**Limitações conhecidas do parser**

- Acordes com colunas levemente deslocadas entre cordas viram passos separados.
- Um `h`, `p` ou `/` usa a nota anterior da mesma corda, mesmo que ela esteja longe na linha.
- Linhas de duração ou de palm mute acima da tab são ignoradas, e a informação se perde.
- Não há sinal de erro para uma linha de tab malformada: ela só gera menos notas.

## Tempo e reprodução

Tab em ASCII não traz duração de nota, então o ritmo é deduzido do espaçamento das colunas. Tudo é medido em "unidades de coluna" e só vira segundos na hora de tocar, o que deixa o BPM mudar em tempo real sem perder a posição.

**Cálculo do tempo** (`layout()`)

- Cada passo recebe um `t`, acumulado a partir do passo anterior.
- Modo proporcional: o intervalo é a diferença de colunas entre os dois passos, no mínimo 1 e no máximo 16, para que um trecho longo de hífens não vire uma pausa enorme.
- Modo uniforme: cada passo avança `cpb / 2` unidades, ou seja, toda nota tem a mesma duração.
- A última nota dura pelo menos `cpb` unidades (um tempo). O fim da animação, `endT`, é `t do último passo + cpb` arredondado para cima até um tempo inteiro, para que a repetição recomece em cima do tempo.
- Ao repetir, a sobra de posição (`pos − endT`) é mantida, então o laço não perde tempo na virada.
- Velocidade: unidades por segundo = BPM ÷ 60 × cpb, onde `cpb` (colunas por tempo) vale 2, 4 ou 8. Com o padrão 90 BPM e cpb = 4, uma coluna dura cerca de 0,17 s.

**Laço de animação** (`frame()`)

1. Usa `requestAnimationFrame` e soma `pos += dt × unidades por segundo`.
2. Avança o índice do passo enquanto o próximo passo tiver `t <= pos`.
3. Quando o índice muda: redesenha o braço, atualiza o contador e dispara o som (`trigger`).
4. Ao passar de `endT`: se "Repetir" está ligado, volta a `idx = -1, pos = 0`; senão, pausa.

**Navegação manual**

- `goTo(i)` coloca `pos = steps[i].t` e redesenha; os botões ‹ e › também tocam a nota; a barra de posição move em silêncio.
- A variável `lastPlucked` evita tocar a mesma nota duas vezes quando o usuário aperta "Tocar" logo depois de navegar.
- Mudar "Colunas por tempo" ou "Espaçamento" recalcula `layout()` e mantém o passo atual.

Se uma tab real soar rápida ou lenta demais, o primeiro ajuste é "Colunas por tempo"; se as pausas ficarem estranhas, troque para espaçamento uniforme.

**Metrônomo** (opção "Metrônomo", independe de "Som")

- Um clique por tempo, ou seja, a cada `cpb` unidades, no BPM escolhido. Compasso fixo de 4: o 1º tempo tem clique mais agudo (1760 Hz) e os outros 1100 Hz.
- Os cliques são agendados no relógio do áudio, 100 ms adiantados, a partir de uma âncora (`metroReset`: posição + `ac.currentTime`). Não dependem da cadência irregular do `requestAnimationFrame`.
- A âncora é refeita ao tocar, navegar, mudar o BPM, as colunas por tempo ou o espaçamento. Na volta da repetição ela continua de onde parou (`metroWrap`).
- Medido no navegador: intervalos de exatamente 0,25 s a 240 BPM, e notas no 1º tempo saindo junto com o clique (0 a 9 ms).
- O 1º tempo do compasso é contado a partir do início da tab; as barras de compasso do ASCII não são usadas. Se o número de tempos da tab não for múltiplo de 4, o último compasso antes da repetição fica incompleto.

## Loops de estudo (fase 1)

Para aprender um solo longo por partes: o app divide a tab em frases, deixa escolher uma frase ou um intervalo de frases e repete só aquele pedaço, com contagem antes e um respiro entre as voltas. Implementado em 30/11/2026, a partir do commit `aa45db6` (ponto de volta).

**Frases automáticas** (`findPhrases`, junto do parser, testável no Node)

- O parser agora devolve também `bars` (colunas globais das barras de compasso: `|` ou `:` na mesma coluna em 4 ou mais das 6 linhas) e `staveStarts` (onde começa cada trecho de 6 linhas).
- Cortes fortes: começo de uma nova linha da tab e pausas longas (distância entre notas ≥ max(6 colunas, 2,5 × a mediana das distâncias)).
- Frase com mais de 12 notas é dividida: o ponto preferido é uma barra de compasso perto do meio, depois a maior pausa. Frase com menos de 3 notas se junta à vizinha mais próxima.
- `measureOf(gcol, bars)` dá o número do compasso, usado nos rótulos ("c. 3–4").
- Testes: tab de exemplo → 2 frases (uma por linha); solo de 2 linhas com 8 compassos → 8 frases, uma por compasso; linha corrida sem barras com 25 notas → 3 frases (12, 6, 7).

**Trecho e loop** (`sec = {a, b, name}`, índices do primeiro e do último passo; `null` = solo inteiro)

- `secStartT()` = tempo da primeira nota; `secEndT()` = início da nota seguinte ao trecho (ou `endT`), arredondado para um tempo inteiro a partir do início do trecho.
- `loopStart()` = início − 1 compasso, se "Contagem" estiver ligada; `loopEnd()` = fim + respiro (0, 1, 2 ou 4 tempos).
- `frame()` toca só os passos `a..b`; ao passar de `loopEnd()`, volta para `loopStart()` mantendo a sobra de tempo (`metroWrap` continua a âncora do metrônomo). Durante a contagem, o painel mostra 4-3-2-1 e o braço marca com anel tracejado onde a mão vai entrar (`renderCount`).
- `play()`: parado no meio do trecho, continua dali; senão (inclusive na primeira nota), recomeça o trecho com a contagem.
- O metrônomo conta a partir do início do trecho (o 1º tempo do trecho é o acento). A contagem clica mesmo com o metrônomo desligado; por isso o contexto de áudio também é criado quando só a contagem está ligada.
- Tudo isso vale também para o solo inteiro (Tudo): contagem antes e respiro antes de repetir.
- Correção junto: o primeiro quadro de animação pode chegar com horário anterior ao do play; o tempo não anda mais para trás (`Math.max(0, ts − lastTs)`).

**Interface**

- Faixa de blocos acima da barra de posição: **Tudo**, **1, 2, 3…** (uma por frase; a dica mostra compassos e notas).
- **Seleção por intervalo** (pedido do usuário em 30/11/2026): **Tudo** acende todos os blocos (solo inteiro). Um clique num bloco seleciona só aquela frase, em loop. Com **uma** frase selecionada, clicar em outra seleciona o **intervalo** entre as duas (ex.: 1 e depois 8 → frases 1–8, todos os blocos do intervalo acesos, rótulo "Frases 1–8"). Depois de um intervalo, ou vindo do Tudo, o próximo clique recomeça com uma frase só. O trecho guarda as frases em `sec.pa`/`sec.pb`.
- Uma faixa vermelha sobre a barra de posição mostra onde está o trecho; o rótulo embaixo diz "Frase 2 · c. 2–2 · 7 notas" ou "Solo inteiro".
- Com um trecho escolhido: ‹ › e ⏮ ficam dentro do trecho; o braço se ajusta às casas do trecho e as notas fantasma mostram só as dele; o rastro das notas anteriores não sai do trecho e, na última nota, o anel tracejado aponta para a primeira (a volta do loop).
- Novos controles: **Contagem** (junto de Som, Metrônomo e Repetir, ligada por padrão) e **Respiro entre repetições** em Ajustes (padrão 1 tempo). No celular, os quatro botões ficam em 2×2.
- Teclado: `Esc` volta para o solo inteiro.
- *Removido*: o trecho livre A–B (botões A e B, teclas `[` e `]`) existiu na primeira versão da fase 1 e foi retirado a pedido do usuário em 30/11/2026; a seleção por intervalo de frases cobre o uso.

**Testado no navegador do app**: seleção por intervalo num solo de 8 frases (Tudo → 1 → 8 → 3 → 2 → Tudo → 5 → 4, com os blocos acesos certos em cada passo; o loop das frases 2–3 tocou exatamente as notas 6–16); frase 2 do exemplo a 240 BPM (contagem → notas 13–19 → respiro → contagem → notas 13–19, acentos `A...A...`); Esc; solo inteiro com Repetir desligado (conta, toca as 19 notas e para); celular de 375 px sem rolagem lateral; sem erros no console.

**Fases seguintes** (ver Roadmap): velocidade progressiva (fase 2); encadear frases (cumulativo / de trás para frente) e progresso salvo por frase (fase 3).

## Exercícios (gerador)

Aba **"Gerar exercício"** na tela inicial, ao lado de "Ler uma tab". O gerador escreve uma **tab ASCII** e entrega ao mesmo leitor: braço animado, som, metrônomo, contagem, frases e loop funcionam igual. O texto gerado fica na caixa da aba "Ler uma tab" (dá para copiar ou editar). Decidido com o usuário em 30/11/2026; ponto de volta antes dele: commit `09621ff`.

**Formulário**: Tom (12 notas), Escala, Posição (1–5 nas pentatônicas e no blues, 1–7 na maior e nos modos, ou "Todas, em sequência"), Padrão, Ritmo (colcheias, tercinas, semicolcheias) e Repetições (1, 2, 4). Abaixo, as notas da escala com os graus ("Lá pentatônica menor: A (1) · C (b3) · D (4) · E (5) · G (b7)").

**Escalas** (`EX_SCALES`)

| Escala | Intervalos | Posições | Notas por corda |
| --- | --- | --- | --- |
| Pentatônica menor | 1 b3 4 5 b7 | 5 | 2 |
| Pentatônica maior | 1 2 3 5 6 | 5 | 2 |
| Blues | 1 b3 4 b5 5 b7 | 5 (as da pentatônica menor) | 2, e 3 onde entra a b5 |
| Maior (jônio), dórico, frígio, lídio, mixolídio, menor natural (eólio), lócrio | rotações da escala maior | 7 | 3 |

**Como gera** (bloco `//#EXERCISE-START … //#EXERCISE-END`, sem DOM, testável no Node)

1. `exPosition(root, scale, p)`: a posição p começa no grau p da escala na corda E grave (casa = (tônica − Mi) mod 12 + intervalo; acima da casa 12, desce uma oitava; casa negativa, sobe uma) e sobe pela escala, `nps` notas por corda, corda a corda. Isso reproduz as 5 posições clássicas da pentatônica (com o deslocamento G–B) e as 7 posições de 3 notas por corda. No blues, a b5 entra logo depois do 4, na mesma corda.
2. `exPattern(lista, tipo)`: **subir e descer** (1…n…1); **sequência de 3/4** (1-2-3, 2-3-4… e de volta); **terças** (1-3, 2-4… e de volta); **ligados** (em cada corda, a 1ª nota palhetada e as outras em hammer-on subindo; descendo, pull-off).
3. `exWriteTab(seqs, npb)`: cada repetição (ou posição) vira um trecho de 6 linhas (= uma frase separada); cada nota ocupa 3 colunas; barra `|` a cada 4 tempos, escrita na última coluna da nota (não muda o tempo; não entra antes de um ligado). O exercício define **colunas por tempo = 3 × notas por tempo** (6, 9 ou 12), então o ritmo sai exato.
4. `makeExercise(o)` junta tudo e devolve `{text, cpb, root, scale, pcs, title, notes}`.

**Teste exaustivo** (Node): 12 tons × 10 escalas × todas as posições × 5 padrões × 3 ritmos = **11.520 combinações, 0 falhas**. Confere: todas as notas na escala, casas entre 0 e 22 (máxima usada: 18), o parser lê de volta as mesmas notas e técnicas (h/p), espaçamento exatamente regular e barras detectadas. Shapes conferidos: Lá pentatônica menor pos. 1 = E5-8, A5-7, D5-7, G5-7, B5-8, e5-8; Lá blues acrescenta A6 e G8; Sol maior pos. 1 começa em E3-5-7; Mi pentatônica menor cai na posição aberta.

**No braço, com um exercício**

- Dentro das notas aparece o **grau** (1, b3, 4, 5, b7; `#4` no lídio); dá para trocar em Ajustes.
- **Tônicas** com anel vermelho (notas fantasma) e anel preto extra (nota atual).
- **Escala em volta**: as outras notas da escala aparecem tracejadas, mais fracas que as da posição; a janela do braço mostra 3 casas de folga de cada lado.
- O painel mostra o grau da nota atual ("A · corda 6 · casa 5 · grau 2 · hammer-on de 3") e, parado, as notas da escala. A barra do topo: "Exercício: Lá pentatônica menor · posição 1 · sequência de 3 · colcheias · A C D E G".
- "Trocar" volta à tela inicial já na aba do exercício. Exercícios não substituem a "última tab" guardada para "Retomar".

**Graus e nomes também nas tabs coladas** (Ajustes → "Dentro das notas": Casa / Grau / Nome da nota)

- Tab colada começa em **Casa**; exercício começa em **Grau**.
- Para mostrar graus numa tab, o app **detecta o tom** (`detectKey`: perfis de Krumhansl, notas pesadas pela duração) e mostra "Tom (para os graus)" com a opção marcada "· detectado"; dá para trocar. A tab de exemplo é detectada em Ré.

**Testado no navegador do app** (`localhost`): gerar Lá pentatônica menor seq. 3 (14 frases, 120 notas, toca e repete), Sol maior com ligados em tercinas (cpb 9, hammer-on lido), alternar Casa/Grau/Nome, voltar para uma tab colada (rótulo e cpb voltam ao normal), tom detectado; celular de 375 px sem nada passando da borda (os selects agora encolhem na grade).

**Próximos passos dos exercícios**: bends até nota da escala, conectar posições deslizando, notas-alvo, bordão da tônica, treino de velocidade progressivo e digitação (dedos).

## Visualização do braço

O braço imita uma **Telecaster com escala de maple** (madeira clara). É um SVG redesenhado por JavaScript: uma camada estática (madeira, trastes, cordas, números) montada em `buildBoard()` e uma camada dinâmica (`G.dyn`) limpa e redesenhada a cada passo em `render(i)`. A largura lógica é fixa em 720 unidades.

*Histórico*: até 30/11/2026 o braço era um retângulo cinza-escuro com notas âmbar; foi trocado pelo visual de maple junto com o novo tema da página.

**Geometria** (`buildBoard()`)

- Corda aguda (e) no topo e grave (E) embaixo, como na tab e como na referência.
- Janela de trastes: no modo "Ajustado", `lo` = casa 0 se houver corda solta, senão a menor casa menos 1; `hi` = a maior casa, com no mínimo 9 trastes visíveis. No modo "Completo", de 0 até `max(12, maior casa)`.
- Margens e espaçamentos: `left = 80`, `right = 706`, `top = 84` (espaço para a seta do bend), `sp = 54` entre cordas; a madeira vai de `top − 24` a `top + 5 × sp + 24`; altura total = `top + 5 × sp + 60`.
- Largura de cada traste `fw = (right − left) / número de trastes`; x da casa f = `left + (f − início + 0,5) × fw`; casa 0 (corda solta) fica em `left − 32`, fora da madeira, sobre o fundo preto; y da corda s = `top + s × sp`.
- Raio das notas `r = min(26, fw × 0,4, sp × 0,46)`.
- **Legibilidade no celular**: `k = 720 / largura real do SVG`; os textos do braço usam no mínimo `12 × k` unidades, o que dá cerca de 12 px reais em qualquer tela. O braço é redesenhado quando a largura muda.

**Materiais**

| Peça | Desenho |
| --- | --- |
| Escala de maple | gradiente vertical `#f4ddad` → `#dbb06e`, 28 veios finos gerados com semente fixa (iguais a cada redesenho), bordas levemente sombreadas |
| Trastes | barras de 5 unidades com gradiente de níquel e uma sombra fina à direita |
| Pestana | osso (`#f1e9d4`), desenhada quando a janela começa na casa 1 |
| Marcações | pontos pretos nas casas 3, 5, 7, 9, 15, 17, 19, 21 e duplos nas 12 e 24, como no maple da Tele |
| Cordas | sombra deslocada sobre a madeira; e, B e G lisas e prateadas; D, A e E encapadas, com textura tracejada; espessura de 1,2 a 3,9 |
| Notas "fantasma" ("Mostrar todas as notas") | círculo marrom translúcido com o número em marrom escuro; sobre o fundo preto (corda solta), versão clara |

**Cores e desenho por técnica** (`colorOf`, prioridade: bend, depois slide, depois h/p)

As cores são escuras e saturadas para contrastar com o maple claro; o número dentro da nota é branco e a borda é branca. Rótulos (H, P, /, valor do bend) e traços que podem cair fora da madeira (seta do bend, vibrato) têm contorno claro, para ficarem legíveis tanto sobre o maple quanto sobre o fundo preto.

| Técnica | Cor | Desenho |
| --- | --- | --- |
| Nota normal | vermelho `#c8102e` | círculo com a casa dentro e borda branca |
| Hammer-on / pull-off | azul `#1f4fd1` | linha que cresce da casa de origem até a atual, com a letra H ou P |
| Slide | verde `#0b7a3b` | mesma linha, com `/` (sobe) ou `\` (desce); sem origem, parte 2 casas antes |
| Bend | preto `#111111` | seta vermelha para cima com o valor: ½, 1, 1½, 2 (ou `Nst`), mais ↘ se houver release |
| Vibrato | cor da nota | ondinha abaixo do círculo |

**O que aparece a cada passo** (`render(i)`)

- Anel tracejado escuro na próxima nota (claro se for corda solta), para o olho ir na frente.
- Rastro das 3 notas anteriores, com opacidade 0,30, 0,17 e 0,09, e uma linha fina escura ligando a nota anterior à atual.
- Nota atual com animação CSS: `pop` (escala 1,6 para 1), `draw` (a linha da técnica se desenha via `stroke-dashoffset`, usando a variável `--len`) e `rise` (rótulos sobem). Com "reduzir movimento" ligado no sistema, as animações são desligadas.
- Painel acima do braço: nome da nota em destaque (`NN[(afinação da corda + casa) % 12]`) e, abaixo, corda, casa e técnica; em acordes, uma linha por nota.

## Áudio

O som é sintetizado na hora com a Web Audio API, sem arquivos de áudio, por **síntese de corda física (Karplus-Strong estendido)**. Fica desligado por padrão e o `AudioContext` só é criado quando o usuário liga "Som" ou aperta um botão, porque os navegadores (iOS em especial) bloqueiam áudio sem um gesto. O código fica entre `//#AUDIO-START` e `//#AUDIO-END`.

*Histórico*: a v1 usava um oscilador dente de serra com filtro; soava caricato e foi trocada em 30/11/2026.

**A corda** (`stringBuffer(s, fret, variante)`)

*Histórico*: a primeira versão da corda física usava ruído branco como palhetada, um só plano de vibração e nenhum captador; o usuário achou que soava "falso" e ela foi refeita em 30/11/2026 com os itens abaixo.

- **Palhetada**: a corda é solta num "triângulo" com o pico onde a palheta tocou (perto da ponte, ~15% da corda; 22% no Jazz), como a física de uma corda pinçada. No laço de ida e volta da onda isso vira meia forma positiva e meia espelhada negativa. Soma-se um pouco de ruído (a raspada da palheta), e tudo passa duas vezes por um passa-baixa de um polo (dureza da palheta). Posição e dureza variam ±10% a cada palhetada.
- **Laço da corda** (`stringLoop`): linha de atraso de N amostras → filtro de perda de agudos de um zero, `(1 − S)·x[n] + S·x[n−1]` → passa-tudo de primeira ordem para o atraso fracionário → ganho de perda `rho`. Os agudos morrem antes dos graves, como numa corda real.
- **Afinação exata**: o atraso de fase do filtro de perda e do passa-tudo é calculado na frequência da nota (`lossDelay`, `apDelay`), e o coeficiente do passa-tudo é achado por bisseção (`apCoef`). Medido: no máximo 0,1 cent de erro, da corda E solta até a casa 22.
- **Dois planos de vibração**: dois laços somados, o segundo ~0,6 cent acima, com mais perda de agudos, sustentação de 60% e volume de 45%. Isso dá o leve batimento e o decaimento em duas etapas de uma corda de verdade.
- **Captador magnético**: a saída é a *velocidade* da corda (derivada), passada por um filtro pente na posição do captador (ponte ≈ 10% da corda, humbucker 12%, braço 27%). O violão não tem captador: usa o deslocamento, sem pente. A **ressonância do captador** (bobina + cabo) é um passa-baixa ressonante no começo da cadeia do timbre: single-coil 4,5–5 kHz (Q ≈ 2,2), humbucker 3 kHz, braço 3,4 kHz.
- `rho` vem do tempo de sustentação (T60) da corda: mais longo nas graves, mais curto nas casas altas. Medido: −23,7 dB em 1,45 s na corda A, casa 5.
- **Variações**: há 3 variantes por nota no cache e cada palhetada sorteia uma, além de força ±12% (`human()`). Notas repetidas não soam idênticas.
- O volume de cada buffer é normalizado pelo RMS dos primeiros 60 ms. O resultado é um buffer de 3 s por timbre/corda/casa/variante, com cache de até 160 buffers. Gerar uma nota leva ~2 ms no computador.

**Vozes e técnicas** (`pluckStep(i)`)

- Cada corda tem no máximo uma voz (`voices[0..5]`). Nota nova na mesma corda abafa a anterior em ~12 ms, como no instrumento.
- **Hammer-on, pull-off e slide são legato**: se a corda ainda está soando, a altura da mesma voz muda, sem nova palhetada. Hammer e pull mudam em ~4 ms; slide é uma rampa de até 0,14 s. Sem voz soando, palheta da casa de origem (ou 2 casas antes) e desliza.
- **Bend**: rampa de até 0,3 s até a casa-alvo. **Release** (`r`): volta para a casa indicada a partir de 60% da duração da nota.
- **Vibrato**: ±30 cents a 5,5 Hz, entrando aos poucos.
- Cordas que não tocam no passo atual são abafadas suavemente (constante de 0,1 s), como os dedos que saem da corda.
- Volume: 0,5 dividido pela raiz do número de notas do passo; um compressor/limitador no fim da cadeia segura os picos.

**Timbres** (`buildChain()`, seletor "Timbre")

**Caixa por IR.** Os timbres com amplificador usam uma resposta ao impulso (IR) de caixa real: **Vox AC30 2x12 Greenback**, do pacote "Presets PM" de Diego Soares (arquivo original `IR_AC30 212Green.wav`, 48 kHz, 24 bits, 100 ms). Ela está embutida no HTML em base64 (16 bits, ~12,8 mil caracteres, constante `CAB_IR_B64`), é decodificada e reamostrada para a taxa do contexto em `cabIR()` e aplicada por um `ConvolverNode` (`cab()`). Antes de publicar o app, confirmar que a licença da IR permite redistribuí-la.

**Timbres Vox (a partir dos presets do Pocket Master).** Os arquivos `.prst` (P36 a P39, pasta `Vox` do mesmo pacote) foram decodificados: são 10 módulos de 8 parâmetros `float32`, e o módulo 4 é a IR (seu volume bate com as instruções do pacote: Clean 60, Crunch 100, DRV 100, Jazz 80). Eles guardam só posições de botões; o som do amplificador mora no firmware do pedal. Por isso, os timbres Vox são uma **aproximação**: amp estilo AC30 Top Boost feito com filtros e distorção, mais a IR real, com o que o preset diz com segurança.

| Timbre | Do preset | Cadeia (`VOX` / `voxChain()`) |
| --- | --- | --- |
| Vox Clean | delay 25% · 350 ms · repetição 50%; reverb 30% | ganho baixo, distorção bem suave, graves +2, médios −2, agudos +4 |
| Vox Crunch | boost antes do amp; delay 10% · 350 ms · 20%; reverb 25% | boost em 1 kHz, amp com mais ganho, agudos +3 |
| Vox Drive | boost mais forte; delay 8% · 330 ms · 20%; reverb 25% | boost em 900 Hz, dois estágios de distorção, graves −1, médios +2 |
| Vox Jazz | delay 10% · 200 ms · 20%; reverb 35% | captador do braço (palhetada mais escura), quase limpo, agudos −4, corte em 5 kHz |

**Boss SD-1 (captura NAM)** (timbre padrão desde 30/11/2026) — timbre "Boss SD-1 (captura NAM)" + seletor "Modo do SD-1"

Usa capturas **NAM (Neural Amp Modeler)** de um pedal Boss SD-1 Super Overdrive (pacote do TONE3000, autor "ampspedalspickups"; zip original em `Captura NAM/`). São 9 modos: Boost I–III e Drive I–VI. Cadeia: corda → ressonância do captador → **rede neural do SD-1** → amp estilo Vox limpo, com folga (`SD1_AMP`) → IR da caixa AC30 → delay/reverb.

- **Formato**: as capturas são NAM 0.7.0, arquitetura `SlimmableContainer` com dois submodelos WaveNet (3 canais / 1.871 pesos e 8 canais / 12.146 pesos). O app usa o **leve** (3 canais), que roda ~5x mais rápido que o tempo real no computador. O completo fica no limite (~1x) e daria praticamente o mesmo som (correlação 0,9995 entre os dois). Os pesos dos 9 modos estão embutidos em base64 (`SD1_MODES`, ~90 KB), com a configuração comum em `SD1_CFG`.
- **Rede** (`namEngine()` → `NamNet`): WaveNet causal amostra a amostra, com 23 camadas dilatadas (kernel 6 ou 15), ativação LeakyReLU (0,01), `layer1x1` com resíduo, acumulador das ativações e "cabeça" convolucional de 16 taps, multiplicada por `head_scale`. Ordem dos pesos: por bloco `rechannel`; por camada conv (+bias), `input_mixer`, `layer1x1` (+bias); conv da cabeça (+bias); `head_scale` por último. Também lê o formato antigo 0.5 (Tanh, `head_size`), como as capturas do Diego Soares.
- **Validação**: comparado com a biblioteca oficial `neural-amp-modeler` 0.13 (PyTorch) nos modos Boost I, Drive III e Drive VI: erro máximo ~7e-7 (limite do float32). O formato 0.5 foi validado contra uma referência numpy (erro ~1e-5 após o aquecimento).
- **Onde roda**: num **AudioWorklet** (thread de áudio) quando a página está em contexto seguro (arquivo local aberto no navegador, `localhost` ou https). Fora disso, por exemplo no celular via `http://IP-do-PC:8000`, o navegador não oferece AudioWorklet e a mesma rede roda num `ScriptProcessorNode` (thread principal, blocos de 1.024 amostras). Enquanto carrega, toca um drive provisório (Vox Crunch); se algo falhar, a página avisa e mantém o provisório, nunca fica muda.
- **Detalhes**: o contexto de áudio é criado a 48 kHz (taxa de treino das capturas); a rede é "aquecida" com silêncio e o nível DC de repouso é subtraído; com silêncio na entrada a rede deixa de calcular (economia de CPU). Entrada da rede: guitarra × 0,35 (`NAM_IN`, picos perto de −10 dBFS, já que as capturas foram feitas com 0 dBFS = +13 dBu). O volume dos modos é igualado pela `loudness` de cada arquivo e calibrado por `SD1_OUT` (RMS 0,09–0,11 na tab de exemplo). Fator de crista: 6,1 no Boost I e 4,1 no Drive VI (o Drive comprime mais).

**Demais timbres**

| Timbre | Cadeia |
| --- | --- |
| Guitarra com drive | passa-alta, realce de médios (750 Hz) antes da distorção, distorção suave `tanh` com sobreamostragem 4x, IR da caixa, delay de 0,42 s e reverb leve |
| Rock alto ganho | hard rock: palhetada mais quente e corda que sustenta mais (humbucker); passa-alta em 110 Hz, realce de 900 Hz, **dois estágios de distorção em série**, +2 dB em 100 Hz, −3 dB em 400 Hz, +4 dB em 2,8 kHz, IR da caixa; delay de 0,33 s e pouco reverb |
| Guitarra limpa | passa-alta, leve presença em 2,5 kHz, passa-baixa em 6 kHz e reverb (sem caixa) |
| Violão | palhetada mais brilhante, ressonâncias de corpo em 105 e 220 Hz, brilho em 3,2 kHz e reverb |

O reverb usa uma resposta ao impulso sintética (ruído com decaimento de 1,8 s). Os ganhos de saída foram calibrados para os oito timbres terem volume parecido (RMS de 0,099 a 0,119 na tab de exemplo).

**Pendente**: o usuário vai ouvir os timbres Vox; se aprovados, os timbres antigos (drive, rock, limpa, violão) podem ser removidos.

**Capturas de amplificador**: o pacote do Diego Soares também tem `.nam` de amplificadores (BC30, Matchless; formato 0.5, ~14 mil multiplicações por amostra). O motor já lê esse formato, mas ele roda só ~1,3x o tempo real no computador, apertado demais para o celular.

**Limites atuais**: não há palm mute, harmônicos nem escolha de captador; a duração de cada nota ainda vem do espaçamento até a próxima. Não foi ouvido em Safari/iOS nem em celular.

## Interface e controles

Identidade inspirada na linguagem visual da Fender: muito preto, detalhes em vermelho, títulos em fonte condensada e caixa alta. **Não usa o nome, o logotipo nem a headstock da marca** (são marcas registradas). Todos os cantos são retos (sem `border-radius`), a pedido do usuário; só as notas no braço são redondas, porque representam os pontos no braço.

*Histórico*: até 30/11/2026 o tema era cinza-azulado com destaque âmbar e cantos arredondados, com todas as opções abertas.

**Paleta** (tokens em `:root`)

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` / `--panel` / `--panel2` | `#0a0a0a` / `#141414` / `#1d1d1d` | fundo, cartões, botões |
| `--text` / `--dim` | `#f5f5f5` / `#b5b5b5` | texto principal e secundário (contraste ≥ 9:1 sobre o fundo) |
| `--red` | `#d0021b` | botão principal, barra do topo, opções ligadas (texto branco sobre ele: ~5,4:1) |
| `--red-hi` | `#ff4053` | vermelho para texto/realce sobre preto e contorno de foco |

**Dois estados da página** (desde 30/11/2026, pedido do usuário: "a primeira coisa que precisa aparecer é o lugar onde colamos as tablaturas")

- **Sem tab (entrada)**: a página abre só com o topo e o cartão **"Cole sua tablatura"**: área de texto grande (240 px, com um exemplo de formato no placeholder), alça de altura, **Carregar** (ou Ctrl+Enter), **Abrir .txt**, **Usar exemplo**, **Retomar última tab** (quando houver uma salva neste aparelho e nenhuma carregada) e **Voltar ao estudo** (quando já há uma tab carregada). Colar **não** carrega sozinho: a caixa fica aberta para conferir ou editar, e só fecha ao clicar em **Carregar** (ou Ctrl+Enter). *Histórico*: a primeira versão carregava ao colar; o usuário pediu para tirar em 30/11/2026. Texto sem notas mostra o erro e fica na entrada, sem perder a tab anterior. No computador, a caixa já vem com o cursor.
- **Com tab (estudo)**: a entrada some e aparece o leitor (`#study`), na ordem abaixo, com uma barra no topo: "**Tablatura** · N notas · N frases" e o botão **Trocar**, que volta à entrada com o texto atual. Os atalhos de teclado do leitor só valem neste estado.
- A última tab carregada fica no `localStorage` (`lastTab`), só neste aparelho; se o armazenamento não estiver disponível, o botão "Retomar" simplesmente não aparece.
- `load(text)` devolve `false` sem mudar nada quando não acha notas; quando acha, mostra o estudo **antes** de desenhar o braço (o braço mede a largura real para dimensionar os textos). Funções: `showEntry()`, `showStudy()`, `lastTab()`.

**Ordem da página no estudo** (do mais para o menos importante)

1. **Topo**: barra preta com filete vermelho e a **logo TabReader** (palheta com tab + "TabReader" em script + headstock), no lugar do título em texto desde 30/11/2026. Original do usuário em `Logo/Logo retrô TabReader com guitarra.png` (2172×724, fora do git por ser PNG); no HTML vai recortada da margem transparente e reduzida para 458×120 em WebP (~25 KB, base64), exibida com 52 px de altura (44 px em telas até 420 px). `alt="TabReader"` dentro do `<h1>`; o `<title>` da página também passou a ser "TabReader".
2. **Barra da tablatura**: resumo e "Trocar".
3. **Braço**: nome da nota atual em destaque, detalhes da nota, o braço e a legenda de cores.
4. **Reprodução**: ⏮, ‹, TOCAR, ›; blocos de trechos (Tudo e frases); faixa do trecho e barra de posição com rótulo do trecho e contador "n / total"; BPM (número grande + barra) e os botões Som, Metrônomo, Repetir e Contagem.
5. **Ajustes** (recolhido por padrão): Timbre, Modo do SD-1, Respiro, Espaçamento, Colunas por tempo, Braço e Mostrar todas as notas.

**Alça de altura da caixa da tablatura**: A alça (barra larga com dois traços) muda a altura da caixa arrastando com mouse ou dedo (funciona também no iPhone, onde o redimensionamento nativo não existe); com o teclado, as setas ↑ ↓ mudam 40 px; o duplo clique ajusta a altura para caber a tab inteira. Mínimo de 160 px; a altura escolhida fica guardada no aparelho (`localStorage`, se disponível).

Removidos por serem desnecessários: subtítulo, texto "anel tracejado = próxima nota" na legenda e a frase longa do estado "Pronto" (agora "Aperte Tocar ou use ‹ ›"). Os atalhos aparecem como dica (title) nos botões ‹ e ›.

| Controle | Onde | Valores | Padrão |
| --- | --- | --- | --- |
| BPM | Reprodução | 30 a 240 | 90 |
| Som | Reprodução | liga/desliga | Desligado |
| Metrônomo | Reprodução | liga/desliga | Desligado |
| Repetir | Reprodução | liga/desliga | Ligado |
| Contagem | Reprodução | liga/desliga (1 compasso de clique antes de cada volta) | Ligado |
| Trecho | Reprodução (blocos) | Tudo, uma frase ou intervalo de frases | Tudo |
| Respiro entre repetições | Ajustes | Nenhum, 1 tempo, 2 tempos, 1 compasso | 1 tempo |
| Timbre | Ajustes | Boss SD-1 (captura NAM), Guitarra com drive, Rock alto ganho, Vox Clean, Vox Crunch, Vox Drive, Vox Jazz, Guitarra limpa, Violão | Boss SD-1 (captura NAM) |
| Modo do SD-1 | Ajustes (só com o timbre SD-1) | Boost I–III, Drive I–VI | Drive III |
| Espaçamento | Ajustes | Proporcional à tab, Uniforme | Proporcional |
| Colunas por tempo | Ajustes | 2, 4, 8 | 4 |
| Braço | Ajustes | Ajustado ao trecho, Completo | Ajustado |
| Mostrar todas as notas | Ajustes | liga/desliga | Ligado |
| Dentro das notas | Ajustes | Casa, Grau, Nome da nota | Casa (tab) / Grau (exercício) |
| Tom (para os graus) | Ajustes (só com Grau numa tab colada) | 12 notas | detectado pela tab |

**Acessibilidade**: botões e opções com pelo menos 44 px de altura; contorno de foco vermelho visível no teclado; o painel da nota é `aria-live`; as opções ligadas mudam de borda e fundo além da marca de seleção.

**Atalhos de teclado** (fora de campos de texto): Espaço toca ou pausa, seta direita avança uma nota, seta esquerda volta uma nota.

**Mensagens**: se nenhuma nota for encontrada, a página pede a tab em ASCII com as 6 linhas (e B G D A E) por trecho, com um exemplo de formato.

## Testes feitos

O parser foi testado isolado no Node e a renderização foi conferida em screenshots do Chrome headless com largura de celular (390 px). O que depende de áudio, tempo real e arquivos foi escrito mas não foi exercitado.

| Teste | Resultado |
| --- | --- |
| Sintaxe do script (`node --check`) | OK |
| Parser com o exemplo embutido | 2 trechos, 19 passos; bend 10b12, pull-off 9p7, slide 7/9, vibrato e bend com release 12b14r12 lidos como esperado |
| Tab "suja" com título, texto solto, barras de compasso, trecho sem rótulos, casas 12 e 15, slide descendente 14\\12, acorde de 3 notas na mesma coluna, 5h7 e corda solta | Todas as notas lidas, com técnica e origem corretas |
| Texto comum e 4 linhas de baixo | 0 passos (ignorados, como previsto) |
| Render dos passos de bend, pull-off, slide, vibrato e passo intermediário | Corretos: cores, linhas de técnica, anel da próxima nota e rastro |
| Áudio por corda física, renderizado offline (`OfflineAudioContext`) nos três timbres | Afinação com 0 cent de erro (corda E solta até casa 22); hammer-on, bend, release e slide chegam na nota certa; sem NaN; pico < 1 |
| Página real no navegador do app: ligar som, trocar timbre, ‹ ›, tocar | Sem erros no console; reprodução avança no ritmo esperado |
| Metrônomo no navegador do app (120 e 240 BPM, com repetição e troca de colunas por tempo tocando) | Intervalos exatos, acento a cada 4 tempos, notas sincronizadas com o clique, sem erros |
| Visual novo (maple, tema preto/vermelho, cantos retos) no navegador do app, desktop e celular de 375 px | Sem rolagem horizontal; textos do braço entre 11 e 12 px reais no celular; bend, pull-off e slide legíveis; tocar com som e metrônomo sem erros |
| Motor NAM (JS) contra a biblioteca oficial `neural-amp-modeler` 0.13 | Erro máximo ~7e-7 nos modos Boost I, Drive III e Drive VI |
| SD-1 na página: AudioWorklet em `localhost` (48 kHz) e ScriptProcessor fora de contexto seguro | Os dois caminhos tocam, trocam de modo e não geram erros |
| Dois estados (entrada / estudo) em `localhost`: abrir, texto inválido, Usar exemplo, Trocar, Voltar ao estudo, Ctrl+Enter, recarregar e Retomar última tab; celular de 375 px | Todos os passos no estado certo, sem erros; no celular, textos do braço ≥ 11 px e sem rolagem lateral |
| Upload de .txt, atalhos de teclado; ouvir o áudio de fato | Não testados |
| Tela de computador, celular na horizontal, outros navegadores, Safari/iOS | Não testados |
| Tab real longa (desempenho) e casas acima de 24 | Não testados |

**Defeitos achados e corrigidos durante os testes**

- O rótulo do bend na corda aguda ficava cortado no topo do SVG: a margem superior passou de 62 para 84 unidades.
- O rótulo "Velocidade: 90 BPM" quebrava em três linhas: o texto foi envolvido em um `span`.

## Código completo

O arquivo único `index.html`, em três partes na ordem em que aparecem: (1) HTML e CSS, (2) JavaScript: parser, estado e desenho do braço, (3) JavaScript: desenho de cada passo, áudio (corda física e timbres), metrônomo, reprodução e controles. Junte as três na ordem para reconstituir o arquivo. A cópia exata, pronta para baixar, está no doc `leitor-tab.html` do projeto TabReader.

**Parte 1 de 3: HTML e CSS**

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TabReader</title>
<style>
:root{
  --bg:#0a0a0a;--panel:#141414;--panel2:#1d1d1d;--line:#2e2e2e;
  --text:#f5f5f5;--dim:#b5b5b5;
  --red:#d0021b;--red-hi:#ff4053;--red-deep:#2a070c;
  --n:#c8102e;--hp:#1f4fd1;--sl:#0b7a3b;--bd:#111111;
  --cond:"Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif-condensed,system-ui,sans-serif;
}
*{box-sizing:border-box}
[hidden]{display:none!important}
html,body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.top{background:#000;border-bottom:3px solid var(--red)}
.top div{max-width:980px;margin:0 auto;padding:12px 16px;display:flex;align-items:center;gap:10px}
.top h1{line-height:0}
.top .logo{height:52px;width:auto;display:block}
@media (max-width:420px){.top .logo{height:44px}}
h1,h2,summary,.cond{font-family:var(--cond);font-stretch:condensed;text-transform:uppercase;letter-spacing:.06em}
h1{font-size:20px;font-weight:800;margin:0}
h2{font-size:15px;font-weight:700;margin:0 0 10px;color:var(--dim)}
main{max-width:980px;margin:0 auto;padding:12px 12px 48px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:0;padding:12px;margin-bottom:12px}
.stage{padding:10px 8px 8px;background:#0f0f0f}
#now{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;min-height:58px;padding:2px 6px 8px}
#now b{font-family:var(--cond);font-size:34px;font-weight:800;line-height:1;color:#fff}
#now span{color:var(--dim);font-size:15px}
#now .more{flex-basis:100%;margin-top:2px}
svg{width:100%;height:auto;display:block}
.legend{display:flex;gap:6px 16px;flex-wrap:wrap;font-size:13px;color:#cfcfcf;padding:8px 6px 0}
.legend i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1.5px solid #fff}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
button,.filebtn{font:inherit;font-size:15px;font-weight:600;min-height:44px;padding:0 16px;border-radius:0;border:1px solid var(--line);background:var(--panel2);color:var(--text);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
button:hover,.filebtn:hover{border-color:#555}
button:active,.filebtn:active{background:#2a2a2a}
button:focus-visible,.filebtn:focus-within,.toggle:focus-within,select:focus-visible,summary:focus-visible,textarea:focus-visible,input[type=range]:focus-visible{outline:2px solid var(--red-hi);outline-offset:2px}
button.primary{background:var(--red);border-color:var(--red);color:#fff}
button.primary:hover{background:#e3061f}
button.icon{font-size:22px;min-width:52px;padding:0 12px}
.filebtn input{display:none}
input[type=range]{width:100%;accent-color:var(--red);margin:10px 0 4px}
.phr{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.phr button{min-width:44px;padding:0 12px;font-size:15px}
.phr button.on{background:var(--red);border-color:var(--red);color:#fff}
.secband{position:relative;height:6px;background:#262626;margin-top:12px}
.secband span{position:absolute;top:0;bottom:0;left:0;width:100%;background:var(--red)}
#scrub{margin-top:6px}
.transport .row.main{justify-content:center}
#bPlay{min-width:140px;font-size:17px;font-family:var(--cond);text-transform:uppercase;letter-spacing:.06em;font-weight:800}
.meta{display:flex;justify-content:space-between;color:var(--dim);font-size:13px}
.quick{display:grid;grid-template-columns:1fr;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
.bpm{display:flex;align-items:center;gap:12px}
.bpm .cond{font-size:14px;color:var(--dim);font-weight:700}
.bpm output{font-family:var(--cond);font-size:26px;font-weight:800;min-width:48px;text-align:right}
.bpm input{margin:0}
.toggle{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:0;border:1px solid var(--line);background:var(--panel2);cursor:pointer;font-size:15px;font-weight:600;user-select:none}
.quick .toggle{flex:1 1 auto;justify-content:center;padding:0 10px}
.toggle input{accent-color:var(--red);width:18px;height:18px;margin:0}
.toggle:has(input:checked){border-color:var(--red);background:var(--red-deep)}
details.card{padding:0}
summary{cursor:pointer;list-style:none;padding:14px 12px;font-size:15px;font-weight:700;color:var(--dim);display:flex;justify-content:space-between;align-items:center;min-height:48px}
summary::-webkit-details-marker{display:none}
summary::after{content:"+";font-size:22px;color:var(--red-hi)}
details[open] summary::after{content:"–"}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px;padding:0 12px 14px}
.opts label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--dim)}
.opts .toggle{grid-column:1/-1;justify-self:start;color:var(--text)}
select{font:inherit;font-size:15px;min-height:44px;border-radius:0;border:1px solid var(--line);background:var(--panel2);color:var(--text);padding:0 8px}
textarea{width:100%;min-height:240px;resize:vertical;background:#050505;color:#e8e8e8;border:1px solid var(--line);border-radius:0;padding:10px;font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;overflow:auto;margin:0;display:block}
.modes{display:flex;gap:0;margin:-2px 0 12px;border-bottom:1px solid var(--line)}
.modes button{background:none;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;font-family:var(--cond);font-stretch:condensed;text-transform:uppercase;letter-spacing:.06em;font-size:15px;font-weight:700;color:var(--dim);padding:0 14px}
.modes button[aria-selected=true]{color:var(--text);border-bottom-color:var(--red)}
.exform{display:grid;grid-template-columns:1fr 1fr;gap:12px 14px}
.exform label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--dim);min-width:0}
.exform select,.opts select{width:100%;min-width:0}
.opts label{min-width:0}
.exnotes{margin:12px 2px;font-size:15px;color:var(--text)}
.exnotes b{font-family:var(--cond);letter-spacing:.06em}
@media (min-width:700px){.exform{grid-template-columns:repeat(3,1fr)}}
.tabbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 8px 8px 12px}
.tabbar b{font-size:15px;font-weight:700;color:var(--text)}
#tabInfo{color:var(--dim);font-size:14px}
.grip{height:28px;display:flex;align-items:center;justify-content:center;background:var(--panel2);border:1px solid var(--line);border-top:0;margin-bottom:10px;cursor:ns-resize;touch-action:none;user-select:none}
.grip span{width:56px;height:4px;background:#6b6b6b;box-shadow:0 -6px 0 #6b6b6b}
.grip:hover span,.grip.drag span{background:var(--red-hi);box-shadow:0 -6px 0 var(--red-hi)}
.grip:focus-visible{outline:2px solid var(--red-hi);outline-offset:2px}
#msg{margin:10px 2px 0;font-size:14px;color:var(--dim)}
#msg.err{color:#ff7a85}
.pop{animation:pop .22s ease-out;transform-box:fill-box;transform-origin:center}
@keyframes pop{from{transform:scale(1.6);opacity:.4}to{transform:scale(1);opacity:1}}
.draw{stroke-dasharray:var(--len);animation:draw .28s ease-out forwards}
@keyframes draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
.rise{animation:rise .3s ease-out}
@keyframes rise{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
.halo{paint-order:stroke;stroke:#fff6e6;stroke-width:5px;stroke-linejoin:round}
@media (max-width:699px){.quick .row{display:grid;grid-template-columns:1fr 1fr}}
@media (min-width:700px){
  .quick{grid-template-columns:1fr auto;align-items:center}
  .opts{grid-template-columns:repeat(4,1fr)}
  .opts .toggle{grid-column:auto;align-self:end}
}
@media (prefers-reduced-motion:reduce){.pop,.draw,.rise{animation:none}}
</style>
</head>
<body>
<header class="top"><div><h1><img class="logo" src="data:image/webp;base64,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" alt="TabReader" width="229" height="60"></h1></div></header>
<main>
  <section class="card entry" id="entry" aria-label="Tablatura">
    <div class="modes" role="tablist" aria-label="O que fazer">
      <button role="tab" id="mTab" aria-selected="true" aria-controls="paneTab">Ler uma tab</button>
      <button role="tab" id="mEx" aria-selected="false" aria-controls="paneEx">Gerar exercício</button>
    </div>
    <div id="paneTab" role="tabpanel" aria-labelledby="mTab">
    <textarea id="tab" spellcheck="false" wrap="off" placeholder="Cole aqui a tab em ASCII (6 linhas: e B G D A E)&#10;&#10;e|-------5-7-----&#10;B|---5-8-----8---&#10;G|-5-----------7-&#10;D|---------------&#10;A|---------------&#10;E|---------------"></textarea>
    <div class="grip" id="tabGrip" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Altura da caixa da tablatura" title="Arraste para aumentar ou diminuir"><span></span></div>
    <div class="row">
      <button id="bLoad" class="primary" title="Ctrl+Enter">Carregar</button>
      <label class="filebtn">Abrir .txt<input type="file" id="file" accept=".txt,text/plain"></label>
      <button id="bDemo">Usar exemplo</button>
      <button id="bResume" hidden>Retomar última tab</button>
      <button id="bCancel" hidden>Voltar ao estudo</button>
    </div>
    <p id="msg"></p>
    </div>
    <div id="paneEx" role="tabpanel" aria-labelledby="mEx" hidden>
      <div class="exform">
        <label>Tom<select id="exRoot"></select></label>
        <label>Escala
          <select id="exScale">
            <optgroup label="Pentatônicas">
              <option value="pentmin" selected>Pentatônica menor</option><option value="pentmaj">Pentatônica maior</option><option value="blues">Blues</option>
            </optgroup>
            <optgroup label="Maior e modos">
              <option value="ionian">Maior (jônio)</option><option value="dorian">Dórico</option><option value="phrygian">Frígio</option><option value="lydian">Lídio</option>
              <option value="mixolydian">Mixolídio</option><option value="aeolian">Menor natural (eólio)</option><option value="locrian">Lócrio</option>
            </optgroup>
          </select>
        </label>
        <label>Posição<select id="exPos"></select></label>
        <label>Padrão
          <select id="exPat"><option value="updown">Subir e descer</option><option value="seq3">Sequência de 3</option><option value="seq4">Sequência de 4</option><option value="thirds">Terças</option><option value="legato">Ligados (hammer/pull)</option></select>
        </label>
        <label>Ritmo
          <select id="exRhy"><option value="2">Colcheias</option><option value="3">Tercinas</option><option value="4">Semicolcheias</option></select>
        </label>
        <label>Repetições
          <select id="exReps"><option value="1">1</option><option value="2" selected>2</option><option value="4">4</option></select>
        </label>
      </div>
      <p class="exnotes" id="exNotes"></p>
      <div class="row"><button id="bGen" class="primary">Gerar exercício</button><button id="bCancel2" hidden>Voltar ao estudo</button></div>
    </div>
  </section>

  <div id="study" hidden>
  <div class="card tabbar">
    <span><b class="cond">Tablatura</b> <span id="tabInfo"></span></span>
    <button id="bSwap">Trocar</button>
  </div>

  <section class="card stage" aria-label="Braço">
    <div id="now" aria-live="polite"></div>
    <svg id="board" viewBox="0 0 720 414" role="img" aria-label="Braço da guitarra"></svg>
    <div class="legend">
      <span><i style="background:var(--n)"></i>Nota</span>
      <span><i style="background:var(--hp)"></i>Hammer-on / pull-off</span>
      <span><i style="background:var(--sl)"></i>Slide</span>
      <span><i style="background:var(--bd)"></i>Bend</span>
    </div>
  </section>

  <section class="card transport" aria-label="Reprodução">
    <div class="row main">
      <button id="bRestart" class="icon" title="Voltar ao início" aria-label="Voltar ao início">⏮</button>
      <button id="bPrev" class="icon" title="Nota anterior (←)" aria-label="Nota anterior">‹</button>
      <button id="bPlay" class="primary">▶ Tocar</button>
      <button id="bNext" class="icon" title="Próxima nota (→)" aria-label="Próxima nota">›</button>
    </div>
    <div class="phr" id="phr" role="group" aria-label="Trechos de estudo"></div>
    <div class="secband" aria-hidden="true"><span id="secSpan"></span></div>
    <input type="range" id="scrub" min="0" max="0" value="0" aria-label="Posição na música">
    <div class="meta"><span id="secLbl">Solo inteiro</span><span id="counter">–</span></div>
    <div class="quick">
      <label class="bpm"><span class="cond">BPM</span><output id="bpmv">90</output>
        <input type="range" id="bpm" min="30" max="240" value="90" aria-label="Velocidade em BPM">
      </label>
      <div class="row">
        <label class="toggle"><input type="checkbox" id="sound"> Som</label>
        <label class="toggle"><input type="checkbox" id="metro"> Metrônomo</label>
        <label class="toggle"><input type="checkbox" id="loop" checked> Repetir</label>
        <label class="toggle" title="1 compasso de clique antes de cada volta"><input type="checkbox" id="countin" checked> Contagem</label>
      </div>
    </div>
  </section>

  <details class="card">
    <summary>Ajustes</summary>
    <div class="opts">
      <label>Timbre
        <select id="timbre">
          <option value="sd1" selected>Boss SD-1 (captura NAM)</option>
          <option value="drive">Guitarra com drive</option>
          <option value="rock">Rock alto ganho</option>
          <option value="voxclean">Vox Clean</option>
          <option value="voxcrunch">Vox Crunch</option>
          <option value="voxdrive">Vox Drive</option>
          <option value="voxjazz">Vox Jazz</option>
          <option value="clean">Guitarra limpa</option>
          <option value="acoustic">Violão</option>
        </select>
      </label>
      <label id="sd1box">Modo do SD-1
        <select id="sd1mode">
          <option value="Boost-I">Boost I</option><option value="Boost-II">Boost II</option><option value="Boost-III">Boost III</option>
          <option value="Drive-I">Drive I</option><option value="Drive-II">Drive II</option><option value="Drive-III" selected>Drive III</option>
          <option value="Drive-IV">Drive IV</option><option value="Drive-V">Drive V</option><option value="Drive-VI">Drive VI</option>
        </select>
      </label>
      <label>Dentro das notas
        <select id="labelMode"><option value="fret">Casa</option><option value="degree">Grau (1, b3, 5…)</option><option value="name">Nome da nota</option></select>
      </label>
      <label id="keyBox" hidden>Tom (para os graus)<select id="keySel"></select></label>
      <label>Respiro entre repetições
        <select id="rest"><option value="0">Nenhum</option><option value="1" selected>1 tempo</option><option value="2">2 tempos</option><option value="4">1 compasso</option></select>
      </label>
      <label>Espaçamento
        <select id="spacing">
          <option value="prop">Proporcional à tab</option>
          <option value="uni">Uniforme</option>
        </select>
      </label>
      <label>Colunas por tempo
        <select id="cpb"><option value="2">2</option><option value="4" selected>4</option><option value="8">8</option></select>
      </label>
      <label>Braço
        <select id="range"><option value="fit">Ajustado ao trecho</option><option value="full">Completo</option></select>
      </label>
      <label class="toggle"><input type="checkbox" id="ghost" checked> Mostrar todas as notas</label>
    </div>
  </details>
  </div>
</main>

<script type="text/plain" id="demoTab">e|10b12-10--------------------------------|
B|---------10-7---------------------------|
G|--------------9p7-----------------------|
D|------------------7/9-------------------|
A|----------------------7------9~---------|
E|------------------------10-7------------|

e|12b14r12--10----------------------------|
B|-------------10-7-----------------------|
G|------------------9---------------------|
D|--------------------7-------------------|
A|------------------------7~--------------|
E|----------------------------------------|</script>
```

**Parte 2 de 3: JavaScript, parser, estado e desenho do braço**

```javascript
<script>
(function(){
'use strict';
const TUNING=[64,59,55,50,45,40];            // e B G D A E (MIDI), de cima para baixo
const SNAME=['e','B','G','D','A','E'];
const NN=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const COL={n:'#c8102e',hp:'#1f4fd1',sl:'#0b7a3b',bd:'#111111',arrow:'#c8102e'}; // escuras: contraste sobre o maple
const $=id=>document.getElementById(id);
const NS='http://www.w3.org/2000/svg';
function el(name,attrs,parent){const e=document.createElementNS(NS,name);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e;}

//#PARSER-START
function isTabLine(l){
  if(((l.match(/-/g)||[]).length)<4)return false;
  return /^\s*(?:[A-Ga-g][#b]?)?\s*[|:]?[-\d|:hpbrsx\/\\~()<>.^*vVtT=\s]*$/.test(l);
}
function tokenize(t,s){
  const out=[];let last=null,link=null;
  const num=i=>{let j=i;while(j<t.length&&t.charCodeAt(j)>=48&&t.charCodeAt(j)<=57)j++;return j;};
  for(let i=0;i<t.length;){
    const ch=t[i];
    if(ch>='0'&&ch<='9'){
      const j=num(i);
      const n={col:i,string:s,fret:parseInt(t.slice(i,j),10),tech:null,from:null,bendTo:null,relTo:null,vib:false};
      if(link){n.tech=link.tech;n.from=link.from;link=null;}
      out.push(n);last=n;i=j;continue;
    }
    if(ch==='h'||ch==='p'||ch==='/'||ch==='\\'||ch==='s'){
      link={tech:(ch==='h'||ch==='p')?ch:'s',from:last?last.fret:null};i++;continue;
    }
    if(ch==='b'&&last){
      i++;const j=num(i);
      last.bendTo=j>i?parseInt(t.slice(i,j),10):last.fret+2;i=j;continue;
    }
    if(ch==='r'&&last){
      i++;const j=num(i);
      if(j>i)last.relTo=parseInt(t.slice(i,j),10);
      i=j;continue;
    }
    if(ch==='~'&&last)last.vib=true;
    i++;
  }
  return out;
}
function parseTab(text){
  const lines=text.replace(/\r/g,'').split('\n');
  const groups=[];let cur=[];
  const flush=()=>{while(cur.length>=6)groups.push(cur.splice(0,6));cur=[];};
  for(const l of lines){if(isTabLine(l))cur.push(l);else flush();}
  flush();
  const map=new Map(),bars=[],staveStarts=[];let offset=0;
  groups.forEach(g=>{
    const raw=g.map(l=>l.replace(/^\s*(?:[A-Ga-g][#b]?)?\s*[|:]?/,'').replace(/\s+$/,''));
    const rows=raw.map(r=>r.replace(/[|:]/g,'-'));
    const w=Math.max(...rows.map(r=>r.length));
    staveStarts.push(offset);
    for(let c=0;c<w;c++){                         // barra de compasso: '|' na mesma coluna em 4+ das 6 linhas
      let k=0;for(const r of raw)if(r[c]==='|'||r[c]===':')k++;
      if(k>=4)bars.push(offset+c);
    }
    rows.forEach((row,s)=>tokenize(row,s).forEach(n=>{
      const key=offset+n.col;n.gcol=key;
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(n);
    }));
    offset+=w+1;
  });
  const steps=[...map.keys()].sort((a,b)=>a-b).map(k=>({gcol:k,notes:map.get(k).sort((a,b)=>a.string-b.string)}));
  return {steps,staves:groups.length,bars,staveStarts};
}
/* Frases automáticas para estudo: corta nas linhas da tab e nas pausas longas;
   frase longa demais é dividida (de preferência numa barra de compasso, perto do meio);
   frase curta demais se junta à vizinha mais próxima. Devolve [{a,b}] (índices de passos). */
const PHRASE_MIN=3,PHRASE_MAX=12;
function findPhrases(steps,bars,staveStarts){
  const n=steps.length;if(!n)return [];
  const gap=i=>steps[i].gcol-steps[i-1].gcol;
  const gs=[];for(let i=1;i<n;i++)gs.push(gap(i));
  const med=gs.length?gs.slice().sort((x,y)=>x-y)[gs.length>>1]:1;
  const newStave=i=>staveStarts.some(s=>steps[i-1].gcol<s&&steps[i].gcol>=s);
  const barBetween=i=>bars.some(b=>b>steps[i-1].gcol&&b<steps[i].gcol);
  const cuts=[0];
  for(let i=1;i<n;i++)if(newStave(i)||gap(i)>=Math.max(6,2.5*med))cuts.push(i);
  let segs=cuts.map((a,k)=>({a,b:(k+1<cuts.length?cuts[k+1]:n)-1}));
  const split=s=>{                                // divide recursivamente o que passar do máximo
    if(s.b-s.a+1<=PHRASE_MAX)return [s];
    const mid=(s.a+s.b+1)/2;let best=-1,score=-1e9;
    for(let i=s.a+PHRASE_MIN;i<=s.b-PHRASE_MIN+1;i++){
      const sc=(barBetween(i)?100:0)+gap(i)*2-Math.abs(i-mid)*3;
      if(sc>score){score=sc;best=i;}
    }
    if(best<0)best=Math.round(mid);
    return split({a:s.a,b:best-1}).concat(split({a:best,b:s.b}));
  };
  segs=segs.flatMap(split);
  for(let k=0;k<segs.length&&segs.length>1;){    // junta frases curtas à vizinha mais próxima
    const s=segs[k];
    if(s.b-s.a+1>=PHRASE_MIN){k++;continue;}
    const prevGap=k>0?gap(s.a):Infinity,nextGap=k+1<segs.length?gap(segs[k+1].a):Infinity;
    if(prevGap<=nextGap){segs[k-1].b=s.b;segs.splice(k,1);}
    else{segs[k+1].a=s.a;segs.splice(k,1);}
  }
  return segs;
}
function measureOf(gcol,bars){let m=1;for(const b of bars)if(b<gcol)m++;return m;}
//#PARSER-END
//#EXERCISE-START
/* Gerador de exercícios: escala + posição + padrão + ritmo -> texto de tab ASCII,
   que o leitor toca como qualquer tab. Sem DOM: testável no Node. */
const EX_OPEN=[64,59,55,50,45,40];               // e B G D A E (MIDI)
const EX_NOTE=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const EX_NOTE_PT=['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
const EX_MAJOR=[0,2,4,5,7,9,11];
const exMode=k=>EX_MAJOR.slice(k).concat(EX_MAJOR.slice(0,k).map(x=>x+12)).map(x=>x-EX_MAJOR[k]);
const EX_SCALES={
  pentmin:{name:'pentatônica menor',iv:[0,3,5,7,10],nps:2},
  pentmaj:{name:'pentatônica maior',iv:[0,2,4,7,9],nps:2},
  blues:{name:'blues',iv:[0,3,5,6,7,10],nps:2,base:'pentmin'},   // pentatônica menor + b5 na mesma corda do 4
  ionian:{name:'maior (jônio)',iv:exMode(0),nps:3},
  dorian:{name:'dórico',iv:exMode(1),nps:3},
  phrygian:{name:'frígio',iv:exMode(2),nps:3},
  lydian:{name:'lídio',iv:exMode(3),nps:3},
  mixolydian:{name:'mixolídio',iv:exMode(4),nps:3},
  aeolian:{name:'menor natural (eólio)',iv:exMode(5),nps:3},
  locrian:{name:'lócrio',iv:exMode(6),nps:3}
};
const EX_PATTERNS={updown:'subir e descer',seq3:'sequência de 3',seq4:'sequência de 4',thirds:'terças',legato:'ligados'};
const EX_RHYTHMS={2:'colcheias',3:'tercinas',4:'semicolcheias'};  // notas por tempo
const EX_DEG=['1','b2','2','b3','3','4','b5','5','b6','6','b7','7'];
function exPositions(scale){const s=EX_SCALES[scale];return EX_SCALES[s.base||scale].iv.length;}
function exDegree(pc,root,scale){                 // grau da nota em relação à tônica
  const semi=((pc-root)%12+12)%12;
  if(semi===6&&scale==='lydian')return '#4';
  return EX_DEG[semi];
}
/* Uma posição: começa no grau p da escala na corda E grave e sobe pela escala,
   nps notas por corda (2 nas pentatônicas, 3 na maior e nos modos). */
function exPosition(root,scale,p){
  const sc=EX_SCALES[scale],base=EX_SCALES[sc.base||scale],iv=base.iv,nps=base.nps;
  const pcs=new Set(iv.map(x=>(x+root)%12));
  const build=f0=>{
    let m=40+f0;const out=[];
    for(let s=5;s>=0;s--)for(let k=0;k<nps;k++){
      if(s<5||k>0){do m++;while(!pcs.has(m%12));}
      out.push({string:s,fret:m-EX_OPEN[s],pc:m%12});
    }
    return out;
  };
  let f0=((root-4)%12+12)%12+iv[p];              // casa da nota inicial na corda E grave
  if(f0>12)f0-=12;
  let L=build(f0);
  if(Math.min(...L.map(n=>n.fret))<0)L=build(f0+12);
  if(sc.base){                                   // blues: b5 logo depois do 4, na mesma corda
    const b5=(root+6)%12,o=[];
    L.forEach(n=>{o.push(n);if(n.pc===(root+5)%12)o.push({string:n.string,fret:n.fret+1,pc:b5});});
    L=o;
  }
  return L;
}
/* Padrões sobre a lista da posição (ordenada do grave ao agudo). */
function exPattern(L,kind){
  const n=L.length,out=[],cp=(x,tech)=>({string:x.string,fret:x.fret,pc:x.pc,tech:tech||null});
  if(kind==='updown')return L.concat(L.slice(0,-1).reverse()).map(x=>cp(x));
  if(kind==='seq3'||kind==='seq4'){
    const g=kind==='seq3'?3:4;
    for(let i=0;i+g<=n;i++)for(let j=0;j<g;j++)out.push(cp(L[i+j]));
    for(let i=n-1;i-g+1>=0;i--)for(let j=0;j<g;j++)out.push(cp(L[i-j]));
    return out;
  }
  if(kind==='thirds'){
    for(let i=0;i+2<n;i++)out.push(cp(L[i]),cp(L[i+2]));
    for(let i=n-1;i-2>=0;i--)out.push(cp(L[i]),cp(L[i-2]));
    return out;
  }
  if(kind==='legato'){                           // hammer-on subindo, pull-off descendo, corda a corda
    const by=[];L.forEach(x=>{const g=by.find(b=>b.s===x.string);if(g)g.n.push(x);else by.push({s:x.string,n:[x]});});
    by.forEach(b=>b.n.forEach((x,k)=>out.push(cp(x,k?'h':null))));
    by.slice().reverse().forEach(b=>b.n.slice().reverse().forEach((x,k)=>out.push(cp(x,k?'p':null))));
    return out;
  }
  throw new Error('padrão desconhecido: '+kind);
}
/* Escreve as sequências como tab ASCII: cada sequência vira um trecho de 6 linhas,
   cada nota ocupa W colunas (ritmo exato) e há barra de compasso a cada 4 tempos
   (na última coluna da nota, sem mexer no tempo). */
const EX_W=3;
function exWriteTab(seqs,npb){
  const perBar=npb*4;
  return seqs.map(seq=>{
    const rows=Array.from({length:6},()=>[]);let col=0;
    const barCols=[];
    seq.forEach((n,i)=>{
      if(n.tech)rows[n.string][col-1]=n.tech;
      const t=String(n.fret);for(let k=0;k<t.length;k++)rows[n.string][col+k]=t[k];
      col+=EX_W;
      const nx=seq[i+1];
      if((i+1)%perBar===0&&nx&&!nx.tech)barCols.push(col-1);
    });
    const w=col+2;
    for(const c of barCols)for(let s=0;s<6;s++)rows[s][c]='|';
    return rows.map((r,s)=>'eBGDAE'[s]+'|'+Array.from({length:w},(_,c)=>r[c]||'-').join('')+'|').join('\n');
  });
}
/* o: {root:0-11, scale, pos:0..N-1 ou 'all', pattern, npb:2|3|4, reps} */
function makeExercise(o){
  const sc=EX_SCALES[o.scale],N=exPositions(o.scale);
  const ps=o.pos==='all'?[...Array(N).keys()]:[o.pos];
  const seqs=[];
  for(let r=0;r<o.reps;r++)for(const p of ps)seqs.push(exPattern(exPosition(o.root,o.scale,p),o.pattern));
  const pcs=sc.iv.map(x=>(x+o.root)%12);
  return {
    text:exWriteTab(seqs,o.npb).join('\n\n'),
    cpb:EX_W*o.npb,root:o.root,scale:o.scale,pcs,
    title:EX_NOTE_PT[o.root]+' '+sc.name+' · '+(o.pos==='all'?'todas as posições':'posição '+(o.pos+1))+' · '+EX_PATTERNS[o.pattern]+' · '+EX_RHYTHMS[o.npb],
    notes:pcs.map(pc=>EX_NOTE[pc]).join(' ')
  };
}
//#EXERCISE-END

const S={bpm:90,cpb:4,spacing:'prop',range:'fit',loop:true,sound:false,ghost:true,timbre:'sd1',metro:false,sd1:'Drive-III',countIn:true,rest:1,label:'fret',key:9};
let EX=null;                                     // contexto do exercício gerado (null = tab colada)
let steps=[],endT=0,idx=-1,pos=0,playing=false,lastTs=0,lastPlucked=-1,ac=null;
let G=null;
const board=$('board');

function upS(){return S.bpm/60*S.cpb;}
function layout(){
  let t=0;
  steps.forEach((st,i)=>{
    if(i>0){
      const gap=S.spacing==='uni'?S.cpb/2:Math.min(Math.max(st.gcol-steps[i-1].gcol,1),16);
      t+=gap;
    }
    st.t=t;
  });
  endT=Math.ceil((t+S.cpb)/S.cpb-1e-9)*S.cpb;   // fecha num tempo inteiro: a repetição cai no compasso
}
function msg(text,err){const m=$('msg');m.textContent=text;m.className=err?'err':'';}

/* ---------- braço: Telecaster com escala de maple ---------- */
function rng(seed){return()=>(seed=(seed*16807)%2147483647)/2147483647;} // veios iguais a cada redesenho
function grad(defs,id,horiz,stops){
  const g=el('linearGradient',{id,x1:0,y1:0,x2:horiz?1:0,y2:horiz?0:1},defs);
  stops.forEach(([o,c])=>el('stop',{offset:o,'stop-color':c},g));
}
function buildBoard(){
  board.innerHTML='';
  const all=(sec?steps.slice(sec.a,sec.b+1):steps).flatMap(s=>s.notes);  // com trecho: só as casas dele
  const fr=all.map(n=>n.fret);
  const maxF=fr.length?Math.max(...fr):12,minF=fr.length?Math.min(...fr):1;
  let lo,hi;
  if(S.range==='full'){lo=0;hi=Math.max(12,maxF);}
  else if(EX){lo=Math.max(0,minF-3);if(lo===1)lo=0;hi=Math.max(maxF+3,(lo||1)+8);}
  else{lo=minF===0?0:Math.max(1,minF-1);hi=Math.max(maxF,(lo||1)+8);}
  const start=Math.max(lo,1),nF=hi-start+1;
  const W=720,left=80,right=W-14,fw=(right-left)/nF;
  const sp=54,top=84,H=top+5*sp+60;
  const bt=top-24,bb=top+5*sp+24;                // bordas da escala
  board.setAttribute('viewBox','0 0 '+W+' '+H);
  const xF=f=>f===0?left-32:left+(f-start+0.5)*fw;
  const yS=s=>top+s*sp;
  const r=Math.min(26,fw*0.4,sp*0.46);
  const cl=f=>Math.min(hi,Math.max(lo,f));
  const off=f=>cl(f)===0;
  const k=Math.max(1,W/(board.clientWidth||W));   // tela estreita: textos crescem para ficar com ~12 px reais
  const fs=px=>Math.max(px,12*k);                         // corda solta: fica fora da madeira, sobre o fundo preto

  const defs=el('defs',{},board);
  grad(defs,'maple',false,[[0,'#f4ddad'],[0.5,'#e9c78c'],[1,'#dbb06e']]);
  grad(defs,'nickel',true,[[0,'#7a7a7a'],[0.45,'#f6f6f6'],[1,'#8a8a8a']]);

  el('rect',{x:left,y:bt,width:right-left,height:bb-bt,fill:'url(#maple)'},board);
  const R=rng(7),span=right-left;
  for(let k=0;k<28;k++){
    const y=bt+R()*(bb-bt),a=(R()-0.5)*8,b=(R()-0.5)*8;
    el('path',{d:'M'+left+' '+y+' C'+(left+span*0.33)+' '+(y+a)+','+(left+span*0.66)+' '+(y+b)+','+right+' '+(y+(a-b)/2),
      fill:'none',stroke:'#9a6526','stroke-width':0.6+R()*1.3,opacity:0.07+R()*0.1},board);
  }
  el('rect',{x:left,y:bt,width:span,height:4,fill:'#000',opacity:0.18},board);
  el('rect',{x:left,y:bb-4,width:span,height:4,fill:'#000',opacity:0.24},board);

  const inl=f=>f>=start&&f<=hi;                   // marcações pretas, como no maple da Tele
  [3,5,7,9,15,17,19,21].filter(inl).forEach(f=>el('circle',{cx:xF(f),cy:top+2.5*sp,r:9,fill:'#17130e'},board));
  [12,24].filter(inl).forEach(f=>{
    el('circle',{cx:xF(f),cy:top+1.5*sp,r:9,fill:'#17130e'},board);
    el('circle',{cx:xF(f),cy:top+3.5*sp,r:9,fill:'#17130e'},board);
  });

  for(let k=0;k<=nF;k++){
    const x=left+k*fw;
    if(k===0&&start===1){                         // pestana de osso
      el('rect',{x:left-10,y:bt-2,width:11,height:bb-bt+4,fill:'#f1e9d4',stroke:'#c2b48f','stroke-width':1},board);
      continue;
    }
    el('rect',{x:x+2,y:bt,width:2.5,height:bb-bt,fill:'#000',opacity:0.18},board);
    el('rect',{x:x-2.5,y:bt,width:5,height:bb-bt,fill:'url(#nickel)'},board);
  }

  const sw=[1.2,1.6,2.1,2.7,3.3,3.9];
  for(let s=0;s<6;s++){
    const x1=start===1?left-62:left,y=yS(s),wound=s>=3;
    el('line',{x1,y1:y+2.5,x2:right,y2:y+2.5,stroke:'#000',opacity:0.25,'stroke-width':sw[s]},board);
    el('line',{x1,y1:y,x2:right,y2:y,stroke:wound?'#d3cab4':'#eeeeee','stroke-width':sw[s]},board);
    if(wound)el('line',{x1,y1:y,x2:right,y2:y,stroke:'#80786455','stroke-width':sw[s]*0.7,'stroke-dasharray':'1.2 1.6'},board);
    const t=el('text',{x:18,y:y,fill:'#b5b5b5','font-size':Math.min(fs(18),30),'font-weight':600,'text-anchor':'middle','dominant-baseline':'central'},board);
    t.textContent=SNAME[s];
  }
  for(let f=start;f<=hi;f++){
    const mk=[3,5,7,9,12,15,17,19,21,24].includes(f);
    const t=el('text',{x:xF(f),y:bb+28,fill:mk?'#ffffff':'#8c8c8c','font-size':Math.min(fs(20),Math.max(20,fw*0.62)),'font-weight':mk?700:400,'text-anchor':'middle'},board);
    t.textContent=f;
  }
  if(S.ghost&&EX){                               // exercício: a escala inteira, mais fraca que a posição
    const used=new Set(all.map(n=>n.string+'|'+n.fret)),pcs=new Set(EX.pcs);
    for(let s=0;s<6;s++)for(let f=lo;f<=hi;f++){
      const pc=(TUNING[s]+f)%12;if(!pcs.has(pc)||used.has(s+'|'+f))continue;
      const o=off(f),x=xF(f),y=yS(s),ton=pc===S.key;
      el('circle',{cx:x,cy:y,r:r*0.62,fill:'none',stroke:ton?'#c8102e':o?'#5a5a5a':'rgba(45,28,8,.35)','stroke-width':ton?2:1.2,'stroke-dasharray':'3 3'},board);
      const t=el('text',{x,y,fill:o?'#9a9a9a':'rgba(58,40,16,.6)','font-size':Math.min(Math.max(r*0.62,10*k),r*0.9),'text-anchor':'middle','dominant-baseline':'central'},board);
      t.textContent=noteLabel({string:s,fret:f});
    }
  }
  if(S.ghost){
    const seen=new Set();
    all.forEach(n=>{
      const key=n.string+'|'+n.fret;if(seen.has(key))return;seen.add(key);
      const o=off(n.fret),x=xF(cl(n.fret)),y=yS(n.string);
      const ton=showTonic()&&pcOf(n)===S.key;
      el('circle',{cx:x,cy:y,r:r*0.78,fill:o?'rgba(255,255,255,.08)':'rgba(45,28,8,.14)',stroke:ton?'#c8102e':o?'#6b6b6b':'rgba(45,28,8,.5)','stroke-width':ton?2.5:1.5},board);
      const t=el('text',{x,y,fill:o?'#cfcfcf':'#3a2810','font-size':Math.min(Math.max(r*0.8,11*k),r*1.05),'font-weight':ton?800:600,'text-anchor':'middle','dominant-baseline':'central'},board);
      t.textContent=noteLabel(n);
    });
  }
  G={dyn:el('g',{},board),xF,yS,r,cl,lo,hi,fw,fs,ink:f=>off(f)?'#e6e6e6':'#1a1a1a'};
}
```

**Parte 3 de 3: JavaScript, desenho de cada passo, áudio, reprodução e controles**

```javascript
function colorOf(n){
  if(n.bendTo!=null)return COL.bd;
  if(n.tech==='s')return COL.sl;
  if(n.tech==='h'||n.tech==='p')return COL.hp;
  return COL.n;
}
function bendLabel(n){
  const d=n.bendTo-n.fret;
  return ({1:'½',2:'1',3:'1½',4:'2'})[d]||(d+'st');
}
function noteName(n){return NN[(TUNING[n.string]+n.fret)%12];}
const pcOf=n=>(TUNING[n.string]+n.fret)%12;
function noteLabel(n){                           // o que vai dentro do círculo: casa, grau ou nome
  if(S.label==='degree')return exDegree(pcOf(n),S.key,EX?EX.scale:null);
  if(S.label==='name')return NN[pcOf(n)];
  return String(n.fret);
}
const showTonic=()=>!!EX||S.label==='degree';    // tônica destacada quando o tom é conhecido
/* Tom provável de uma tab (perfis de Krumhansl, notas pesadas pela duração). */
function detectKey(st){
  const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const w=new Array(12).fill(0);
  st.forEach((s,i)=>{const d=i+1<st.length?Math.min(st[i+1].gcol-s.gcol,16):4;s.notes.forEach(n=>w[pcOf(n)]+=d);});
  const corr=(p,r)=>{let mx=0,mp=0;for(let i=0;i<12;i++){mx+=w[i];mp+=p[i];}mx/=12;mp/=12;
    let a=0,b=0,c=0;for(let i=0;i<12;i++){const x=w[(i+r)%12]-mx,y=p[i]-mp;a+=x*y;b+=x*x;c+=y*y;}return a/Math.sqrt(b*c||1);};
  let best={pc:0,minor:false,v:-2};
  for(let r=0;r<12;r++){const a=corr(MAJ,r),b=corr(MIN,r);if(a>best.v)best={pc:r,minor:false,v:a};if(b>best.v)best={pc:r,minor:true,v:b};}
  return best;
}

function render(i){
  shownCount=null;
  const g=G.dyn;g.innerHTML='';
  const now=$('now');
  if(i<0||!steps[i]){
    now.innerHTML='<b>Pronto</b><span>'+(EX?EX.notes.split(' ').join(' · '):'Aperte Tocar ou use ‹ ›')+'</span>';
    return;
  }
  const {xF,yS,r,cl,ink,fs}=G,st=steps[i],a0=secA();
  // dentro do trecho: rastro só de notas do trecho; na última, a próxima é a volta do loop
  const nx=i<secB()?steps[i+1]:(S.loop&&sec?steps[a0]:null),pv=i-1>=a0?steps[i-1]:null;
  // traço com contorno claro: legível tanto sobre o maple quanto sobre o fundo preto
  const halo=(d,c,w,cls)=>{el('path',{d,fill:'none',stroke:'#fff6e6','stroke-width':w+4,'stroke-linecap':'round','stroke-linejoin':'round',class:cls},g);
    el('path',{d,fill:'none',stroke:c,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round',class:cls},g);};
  if(nx)nx.notes.forEach(n=>el('circle',{cx:xF(cl(n.fret)),cy:yS(n.string),r:r+5,fill:'none',stroke:ink(n.fret),'stroke-width':2.5,'stroke-dasharray':'6 5'},g));
  [3,2,1].forEach(k=>{
    const p=i-k>=a0?steps[i-k]:null;if(!p)return;
    p.notes.forEach(n=>el('circle',{cx:xF(cl(n.fret)),cy:yS(n.string),r:r*0.9,fill:colorOf(n),opacity:[0,0.3,0.17,0.09][k]},g));
  });
  if(pv){
    const a=pv.notes[0],b=st.notes[0];
    if(a.string!==b.string||a.fret!==b.fret)
      el('line',{x1:xF(cl(a.fret)),y1:yS(a.string),x2:xF(cl(b.fret)),y2:yS(b.string),stroke:'#1a1a1a','stroke-width':3,opacity:0.3,'stroke-linecap':'round'},g);
  }
  st.notes.forEach(n=>{
    const x=xF(cl(n.fret)),y=yS(n.string),c=colorOf(n);
    if(n.tech){
      const ff=n.from!=null?n.from:n.fret-2,fx=xF(cl(ff)),len=Math.abs(x-fx);
      if(len>1){
        el('line',{x1:fx,y1:y,x2:x,y2:y,stroke:c,'stroke-width':7,'stroke-linecap':'round',opacity:0.55,class:'draw',style:'--len:'+len},g);
        const lb=el('text',{x:(x+fx)/2,y:y-r-8,fill:c,'font-size':fs(22),'font-weight':800,'text-anchor':'middle',class:'rise halo'},g);
        lb.textContent=n.tech==='h'?'H':n.tech==='p'?'P':(n.from!=null&&n.from>n.fret?'\\':'/');
      }
    }
    if(showTonic()&&pcOf(n)===S.key)el('circle',{cx:x,cy:y,r:r+5,fill:'none',stroke:'#111','stroke-width':3,class:'pop'},g);  // tônica
    el('circle',{cx:x,cy:y,r:r,fill:c,stroke:'#fff','stroke-width':3,class:'pop'},g);
    const lab=noteLabel(n);
    const t=el('text',{x:x,y:y,fill:'#fff','font-size':r*(lab.length>2?0.75:0.95),'font-weight':800,'text-anchor':'middle','dominant-baseline':'central',class:'pop'},g);
    t.textContent=lab;
    if(n.bendTo!=null){
      const y1=y-r-6,y2=y1-30;
      halo('M'+x+' '+y1+' L'+x+' '+y2+' M'+(x-9)+' '+(y2+11)+' L'+x+' '+y2+' L'+(x+9)+' '+(y2+11),COL.arrow,4,'rise');
      const bt=el('text',{x:x+r*0.5+8,y:y2+6,fill:COL.arrow,'font-size':fs(22),'font-weight':800,class:'rise halo'},g);
      bt.textContent=bendLabel(n)+(n.relTo!=null?' ↘':'');
    }
    if(n.vib){
      const yy=y+r+14;
      halo('M'+(x-22)+' '+yy+' q6 -9 11 0 t11 0 t11 0 t11 0',c,3,'rise');
    }
  });
  let h='<b>'+st.notes.map(noteName).join(' + ')+'</b>';
  st.notes.forEach(n=>{
    let d='corda '+(n.string+1)+' ('+SNAME[n.string]+') · casa '+n.fret;
    if(showTonic())d+=' · grau '+exDegree(pcOf(n),S.key,EX?EX.scale:null);
    if(n.tech==='h')d+=' · hammer-on'+(n.from!=null?' de '+n.from:'');
    if(n.tech==='p')d+=' · pull-off'+(n.from!=null?' de '+n.from:'');
    if(n.tech==='s')d+=' · slide'+(n.from!=null?' de '+n.from:'');
    if(n.bendTo!=null)d+=' · bend '+bendLabel(n)+(n.relTo!=null?' e solta':'');
    if(n.vib)d+=' · vibrato';
    h+='<span class="more">'+d+'</span>';
  });
  now.innerHTML=h;
}

function updateUI(){
  const sc=$('scrub');
  sc.max=Math.max(steps.length-1,0);sc.value=Math.max(idx,0);
  $('counter').textContent=steps.length?(Math.max(idx+1,0)+' / '+steps.length):'–';
  const n=Math.max(steps.length-1,1),sp=$('secSpan');
  sp.style.left=(sec?secA()/n*100:0)+'%';sp.style.width=(sec?(secB()-secA())/n*100:100)+'%';
  $('secLbl').textContent=steps.length?secName():'–';
}
function goTo(i){
  if(!steps.length)return;
  idx=Math.min(Math.max(i,0),steps.length-1);
  pos=steps[idx].t;
  metroReset();
  render(idx);updateUI();
}

/* ---------- áudio ---------- */
//#AUDIO-START
/* Corda física (Karplus-Strong estendido): um ruído de palhetada circula numa
   linha de atraso com perdas e vira uma corda vibrando. Cada corda (0..5) tem no
   máximo uma voz; h/p/s mudam a altura da voz que já soa (legato, sem nova palhetada). */
const TIMBRES={
  // exc: dureza da palheta (0..1, mais alto = mais brilho) · pick: onde a palheta toca (fração da corda, a partir da ponte)
  // noise: raspada da palheta · t60: sustentação (s) por corda, e..E · damp: perda de agudos por corda (0..1)
  // pu: posição do captador (fração da corda; 0 = sem captador magnético) · res: ressonância do captador [Hz, Q]
  acoustic:{exc:0.75,pick:0.16,noise:0.12,t60:[1.8,2.1,2.4,2.8,3.2,3.6],damp:[0.35,0.4,0.5,0.6,0.7,0.8],pu:0,res:null},
  clean:{exc:0.6,pick:0.15,noise:0.06,t60:[3,3.3,3.6,4,4.4,4.8],damp:[0.45,0.5,0.6,0.7,0.8,0.9],pu:0.1,res:[4800,2.2]},
  drive:{exc:0.55,pick:0.15,noise:0.06,t60:[3.4,3.7,4,4.4,4.8,5.2],damp:[0.5,0.55,0.65,0.75,0.85,0.95],pu:0.1,res:[4500,2]},
  // humbucker: captador "largo" (duas bobinas), ressonância mais baixa e corda que sustenta mais
  rock:{exc:0.5,pick:0.14,noise:0.05,t60:[4,4.4,4.8,5.2,5.6,6],damp:[0.55,0.6,0.7,0.8,0.9,1],pu:0.12,res:[3000,1.7]},
  // Vox: single-coil da ponte (clean/crunch/drive) e captador do braço, mais escuro (jazz)
  voxclean:{exc:0.62,pick:0.15,noise:0.06,t60:[3,3.3,3.6,4,4.4,4.8],damp:[0.45,0.5,0.6,0.7,0.8,0.9],pu:0.1,res:[5000,2.3]},
  voxcrunch:{exc:0.58,pick:0.15,noise:0.06,t60:[3.2,3.5,3.8,4.2,4.6,5],damp:[0.5,0.55,0.65,0.75,0.85,0.95],pu:0.1,res:[4800,2.2]},
  voxdrive:{exc:0.55,pick:0.15,noise:0.06,t60:[3.4,3.7,4,4.4,4.8,5.2],damp:[0.5,0.55,0.65,0.75,0.85,0.95],pu:0.1,res:[4500,2]},
  sd1:{exc:0.58,pick:0.15,noise:0.06,t60:[3.2,3.5,3.8,4.2,4.6,5],damp:[0.5,0.55,0.65,0.75,0.85,0.95],pu:0.1,res:[4800,2.2]},
  voxjazz:{exc:0.4,pick:0.22,noise:0.03,t60:[2.6,2.9,3.2,3.6,4,4.4],damp:[0.6,0.65,0.75,0.85,0.92,1],pu:0.27,res:[3400,1.5]}
};
const BUF_SEC=3,BUF_VARIANTS=3;                   // 3 variações por nota: repetições não soam idênticas
const hz=m=>440*Math.pow(2,(m-69)/12);
const BUF=new Map();
let chain=null,master=null,irBuf=null,metroOut=null;
const voices=[null,null,null,null,null,null];

/* Atraso de fase (em amostras) dos filtros do laço, na frequência da nota:
   permite afinar exatamente, inclusive nas casas altas. */
function lossDelay(S_,w){return Math.atan2(S_*Math.sin(w),(1-S_)+S_*Math.cos(w))/w;}
function apDelay(C,w){return (Math.atan2(Math.sin(w),C+Math.cos(w))-Math.atan2(C*Math.sin(w),1+C*Math.cos(w)))/w;}
function apCoef(target,w){                        // coeficiente do passa-tudo com o atraso pedido (bisseção)
  let lo=-0.95,hi=0.95;                           // atraso cai quando C sobe
  for(let k=0;k<40;k++){const m=(lo+hi)/2;if(apDelay(m,w)>target)lo=m;else hi=m;}
  return (lo+hi)/2;
}
/* Um plano de vibração da corda (Karplus-Strong estendido): linha de atraso N,
   filtro de perda de agudos (um zero), passa-tudo para o atraso fracionário. */
function stringLoop(exc,len,period,S_,rho){
  const w=2*Math.PI/period;
  const N=Math.max(2,Math.floor(period-lossDelay(S_,w)-0.5));
  const C=apCoef(period-N-lossDelay(S_,w),w);
  const d=new Float32Array(len);
  for(let i=0;i<N&&i<len;i++)d[i]=exc[Math.floor(i*exc.length/N)];
  let apx=0,apy=0;
  for(let n=N;n<len;n++){
    const x=(1-S_)*d[n-N]+S_*(n-N-1>=0?d[n-N-1]:0);
    const y=C*x+apx-C*apy;apx=x;apy=y;
    d[n]=rho*y;
  }
  return d;
}
function stringBuffer(s,fret,variant){
  const key=S.timbre+'|'+s+'|'+fret+'|'+variant;
  let e=BUF.get(key);
  if(e){BUF.delete(key);BUF.set(key,e);return e;}
  const P=TIMBRES[S.timbre],sr=ac.sampleRate,f=hz(TUNING[s]+fret),period=sr/f;
  const len=Math.floor(sr*BUF_SEC),M=Math.max(4,Math.round(period));
  // palhetada: a corda é solta num "triângulo" com o pico onde a palheta tocou
  // (ida e volta da onda no laço: metade positiva, metade espelhada negativa) + raspada da palheta
  const b=Math.min(0.45,Math.max(0.05,P.pick*(0.9+0.2*Math.random())));
  const tri=x=>x<b?x/b:(1-x)/(1-b),half=M>>1,exc=new Float32Array(M);
  for(let i=0;i<M;i++){
    exc[i]=i<half?tri(i/half):-tri(1-(i-half)/(M-half));
    exc[i]+=P.noise*(Math.random()*2-1);
  }
  const hard=Math.min(0.95,P.exc*(0.92+0.16*Math.random()));
  for(let pass=0;pass<2;pass++){let lp=exc[M-1];for(let i=0;i<M;i++){lp+=hard*(exc[i]-lp);exc[i]=lp;}}
  let mean=0;for(let i=0;i<M;i++)mean+=exc[i];mean/=M;for(let i=0;i<M;i++)exc[i]-=mean;
  // dois planos de vibração: afinações a ~0,6 cent de distância e decaimentos diferentes
  const t60=Math.max(0.6,P.t60[s]*(1-fret*0.025));   // casas altas sustentam menos
  const S_=P.damp[s]*0.5;
  const a=stringLoop(exc,len,period,S_,Math.pow(0.001,1/(t60*f)));
  const c=stringLoop(exc,len,period*(1+0.00035),Math.min(0.5,S_*1.15),Math.pow(0.001,1/(t60*0.6*f)));
  // o captador magnético mede a velocidade da corda num ponto: derivada + filtro pente da posição
  const out=new Float32Array(len),pu=P.pu?Math.max(1,Math.round(P.pu*period)):0;
  let prev=0;
  for(let n=0;n<len;n++){const v=a[n]+0.45*c[n];out[n]=P.pu?v-prev:v;prev=v;}
  if(pu)for(let n=len-1;n>=pu;n--)out[n]-=out[n-pu];
  // volume pelo RMS dos primeiros 60 ms: cordas e casas com intensidade parecida
  const W=Math.min(len,Math.floor(sr*0.06));let ss=0;
  for(let n=0;n<W;n++)ss+=out[n]*out[n];
  const g=0.3/Math.sqrt(ss/W||1);
  for(let n=0;n<len;n++)out[n]*=g;
  const buf=ac.createBuffer(1,len,sr);buf.getChannelData(0).set(out);
  e={buf,corr:1};                                 // afinação exata pelo passa-tudo
  BUF.set(key,e);
  if(BUF.size>160)BUF.delete(BUF.keys().next().value);
  return e;
}

function biq(type,freq,Q,gain){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=freq;if(Q!=null)b.Q.value=Q;if(gain!=null)b.gain.value=gain;return b;}
function series(nodes){for(let i=0;i<nodes.length-1;i++)nodes[i].connect(nodes[i+1]);return nodes[nodes.length-1];}
function reverbIR(){
  if(irBuf)return irBuf;
  const sr=ac.sampleRate,len=Math.floor(sr*1.8);
  irBuf=ac.createBuffer(2,len,sr);
  for(let c=0;c<2;c++){const d=irBuf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,4);}
  return irBuf;
}
function driveCurve(k){
  const n=2048,c=new Float32Array(n),nk=Math.tanh(k);
  for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(k*(x+0.1*x*x))/nk;}
  return c;
}
// IR de caixa: Vox AC30 2x12 Greenback (pacote "Presets PM", Diego Soares), mono, 48 kHz, 16 bits, 100 ms
const CAB_IR_SR=48000,CAB_IR_B64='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HwAZABoAIAApADEANgA4ADYAMQAuADAANgA9AEIAQQA9ADgANgA2ADQAMQAqACEAFAAHAPz/9v/5/wIADAAWAB4AIwAiABoADgACAPv//P8EABEAHAAgABoADQACAAAACQAaACwAOwBCAD0ALQAaAAwABAADAAUABwAJAAgABQACAAIABAAIABEAHQAnACYAHgAUAA0ACQAJAA8AGAAiACcAJwAhABgAEQAMAA0AEgAbACYALwAxACsAHwASAAYA/f/5//3/BwARABYAGQAbAB0AHwAkACwAMQAwACgAHAAOAAEA9v/u/+j/4//f/+D/5P/q//L/+f/8//v/9f/u/+b/4v/m//H//P8DAAUAAgD5/+//5//j/+T/5//t//X//f8AAPz/8//q/+P/3v/a/9n/3//q//X//f8CAAQAAwD9//T/6//k/+H/3v/b/9v/4P/r//r/BwAQABIADwAJAAIA+v/1//T/+P///wUACQANABYAIgAqACgAHgARAAYA/f/2//L/8v/2//z/BAAMABQAGQAcABsAGQAWABEACgAAAPb/8f/v/+//8P/x//P/9f/1//P/7f/l/+L/5//0/wIADAAOAAUA8//Z/7//rf+q/7f/zf/n//3/DAAWABsAHQAcABgAEgANAAoACAAFAAEA/f/9/wEACAANABMAGAAaABcAEgAMAAYAAwAFAAwAFQAcABwAFgANAAUAAAD8//X/7f/m/+D/4P/l/+z/8//0/+//5f/Y/8v/wf+9/8D/xv/L/83/z//R/9X/2//l/+//9f/2//H/6P/g/9z/4P/p//X//f/+//n/8f/p/+X/5P/n/+r/7v/w/+7/6//r/+7/8v/0//j//f8BAAAA+v/0//H/8//1//X/8f/r/+T/3//d/+H/5//v//b/+//+////AAAAAAIABAAEAAIA/f/5//X/8f/z//3/CgAUABoAGgAXABAABwAAAP3/AQAHAAsADgANAAcA/f/1//T/+P8AAAoAEgAZAB0AHAAXABAACQADAP///f/6//f/8P/o/+H/4P/n//X/AQAIAAcAAwD9//f/8//w//D/8//3//r/+v/5//z/AwALABIAFAAQAAkAAgD//wAABgANABMAFgAUAA8ACAABAPz/+//+/wYACwAMAAoABgADAAMABAAGAAgACAAHAAQAAQABAAAA/f/1/+7/6//t/+//8f/0//n//v8BAAEAAQABAPz/8//p/+H/4f/o//T/AAAJAA0ADgAOAAwACAACAPj/7v/k/93/2P/a/+b/+P8KABcAHQAZABAABQD6//X/+P8BAA0AGAAgACQAJQAkACIAHQASAAIA8P/k/+b/9P8IABkAIwAqACoAIQATAAYAAwAGAAcABAD6/+v/3v/W/9T/2v/j/+//+P/9//3/+P/z//T/+/8DAAkADQAQABEADQAJAAQA/v/4//L/7f/r/+z/7//2/wAABQAEAAAA+//4//b/8//w/+//7v/v//L/9//8//3/+P/o/9L/wf+8/8f/2//w//7/AQD3/+X/0//H/8X/yv/W/+b/9v///wEA///8//j/9P/0//r/AAABAP3/+f/5//3/AgAFAAUAAAD5//T/9f///xAAJQA2AEAAPAAsABcAAQDw/+j/6f/y//7/CQAQABMAEgAPAAsACAAGAAMA/f/0/+z/5f/j/+j/8v/9/wYACgAMAAsABwADAAMACgAXACMAJwAeAAgA6//S/8T/w//N/+D/9v8KABYAGgAZABYAEAAJAAMAAQAEAAwAFwAjAC8AOQA/AD4AOAArAB0AEgALAAkACgAOABYAIAAoAC0ALgArACMAGAAPAAoACQALABIAHgApAC8AMAArACMAHAAXABMADQADAPn/8f/s/+v/7P/v//L/9f/5//v/+//7//r/+P/z/+z/6v/s//T///8NABkAHwAaABAABQD7//T/7v/q/+f/4//a/9D/x//F/9D/6P8HACQANgA4ACwAFwABAPP/7v/w//X/+P/5//b/8v/w//H/9f/4//n/+P/1//D/7P/u//T/+f/7//v/+P/z/+v/5P/g/+L/6P/w//n//v/8//P/7P/p/+f/4//f/93/4f/n/+7/9v/+/wYADgAVABgAGAAWABIACwABAPn/9v/3//n/+f/5//n/+v/+/wUADQAVABsAHwAdABUACQD///r/+////wUACAAIAAMA/P/z/+v/5v/m/+j/6//t//D/9f/6//3/AQAIABEAGAAcAB8AJAApACkAIwAcABIACAACAAMADQAXAB0AHAAYABQAEgASABgAIgAtADUANwAvAB8ACgD4/+3/6f/o/+f/5v/l/+f/6P/m/+P/5P/s//n/BQAKAAYA+v/o/9n/0//V/9z/5f/w//z/CAASABgAGwAbABYADAABAPb/7f/p/+b/5f/j/+D/3v/f/+T/6//y//j//P/9//v/+f/5//z/AgAFAAcABQD///b/7f/n/+f/7v/2////CAAQABYAFgASAA0ADAAOABIAFAAVABQAEwAQAAcA+f/r/+P/5P/y/wkAJAA6AEoAUABJADYAGgAAAOz/4f/e/+b/9v8HABUAHgAgAB0AFgAPAA0ADgAQABQAGAAXABAABgD/////AwALABYAJgA1AD0APAAzACQAEgD+/+z/3//b/93/5P/u//n/AwAJAAoABQD9//T/7P/l/97/2//e/+X/7f/0//n//v8BAAIA///3//H/7f/v//f/AgANABUAFgAQAAQA9f/o/+D/3//j/+3//f8MABYAGwAaABYADwAKAAoACgAHAP//9v/w/+3/8P/4/wMACwAOAA4ACwAIAAMA/v/2/+z/4v/c/9r/2//g/+b/7v/4/wIACwAPAA0ACQAIAAcAAwD+//X/6//g/9X/zf/L/87/1//l//b/AgAKAA4ADgAJAAEA9v/v/+7/9f/9/wUABwAEAPv/7//f/9P/zf/L/8//2f/o//r/CAASABYAGQAZABUADQACAPf/7P/k/+H/5P/s//v/EAAkADIANgAwACYAHQAUAAoAAQD5//X/8P/n/9//3v/n//j/CwAbACcALQAsACcAHwATAAcA+//1//X/9v/2//H/5//b/9D/zf/U/+D/6f/t/+v/5//i/9//4f/r//v/DQAbACEAHgAUAAYA+v/0//T/+f/+//3/9v/s/+X/5v/w/wIAFgAjACMAGQAKAPz/7v/k/+T/8P8BABAAFQATAA0AAwD5//H/7v/v//P/+P8AAAoAEwAaABwAHQAcABoAGgAbACAAJgArAC8AMwA1ADMALQAlABoADAD6/+3/7f/6/w0AHgAlACUAHwAWAAwAAgD7//n/+v///wUADgAXABsAGQARAAUA9v/o/9//3//q//v/DgAeACgAJwAZAAYA8//n/+b/9P8NACYANgA5ADAAIgASAAUA+//3//n//v8BAAEA/v/6//f/9//8/wUAEAAZABoAFQAJAPr/8P/s/+//9f/7//3/+//1/+3/5v/k/+v//P8RACEAKQAnAB4AEwAKAAMAAAAAAAEAAAD9//b/7f/m/+b/6f/u//b//v8HABEAFwAaABgAEwAKAP//9P/o/93/1P/O/87/1P/c/+P/6P/t//P/+P/7//z//P/8//r/9//z//D/7//u/+//7//u/+7/8//8/wQACQAPABYAHAAhACMAIwAiAB0AFgASAA4ACwAFAAAA/f/9////AwAGAAcABAD+//j/9v/5/wMAEgAfACYAIwAXAAgA/P/2//j///8JABMAFwAUAAoA+v/m/9P/yv/K/9D/2//p//b///8AAPr/8f/n/+D/3v/k//H//f8AAPn/7v/i/9n/1v/Y/97/4v/i/9//3P/b/9z/5P/y/wAABQACAP3/+f/4//j/+P/5//z//v/+//v/9//0//X/+f/+//7/+//2//f//f8HAA8AEwASAA8ACAD///f/9P/6/wQAEAAdACgAMAAyAC8AKAAeABgAGAAhAC0ANQAzACkAFwAEAPX/8P/2/wIADQARAA0ABgADAAYAEAAeACwANAA0ACoAFwD//+f/1v/R/9n/6/8CABgAKAAwAC4AJAAYAA4ACAAEAAQACAANABMAFgAVAA4ABQD+//z/AQAIAAwACwAJAAgABwAGAAMA/f/4//f//P8BAAYACAALAA0ADQANAAsACgAJAAcABQAFAAYACQAOABEAEgARAA4ACgAGAAMAAQD+//z/AAALABoAJgArACsAJwAiABoAEQAJAAAA+v/4//3/CAATABoAGQAPAP7/7P/f/9v/3//s//3/DwAeACQAHwARAP//6//b/9L/zP/K/8v/0f/e//D/AgAOABMADwD//+n/1P/D/7j/tf+4/8L/0f/g/+n/6//m/+D/1v/N/8n/zv/W/93/4v/j/+L/3//Z/9L/0P/T/9f/2v/a/9n/2P/W/9b/2//j/+n/7//x/+3/5//h/9//4v/o/+3/7//s/+j/6P/t//T/+//9//z/+P/0//L/9P/6/wEABwAHAAQA///4//T/8v/0//r/AQAGAAYAAgD8//f/9v/7/wUAEAAbACQAKgAtACsAJQAdABgAFwAXABQADgAFAP3/+P/4//r/AgAPAB0AJwAqACYAHAANAP3/9P/1//z/BgAQABcAGgAWAA4ACAAGAAYAAwD///3//f/9//z/+//9/wAABAAKABEAFQAVABUAFQAXABoAHQAgACMAJQAlACQAIgAhACEAIgAgABsAFQAPAAwACAAEAAIAAgADAAMABgAMABMAFwAYABQADAAAAPP/6f/j/+P/6v/0//3/AwADAP//+v/3//X/9v/4//v//f/9//r/9v/z//H/8f/2/wAACgATABkAHQAgACEAIAAdABYACQD4/+f/2v/V/9n/4v/u//r/AgAFAAQAAwADAAgAEQAaACEAIwAbAAwA+f/o/9//4f/t//z/CQAOAAoABAD///3/AQAJABMAFgAPAAIA9P/s/+v/8v8BABQAJQAvAC4AJQAaAA8ACAAHAAoADgARABAADQAIAAMA///8//r/+P/2//T/9P/3//7/CQAWACMAKgAmABgAAgDt/+D/4P/r//v/CAAMAAcA/P/v/+P/3//k/+7/+/8HAA4ADwAMAAUA/f/3//P/8f/w/+7/6v/l/+T/6v/1/wEACQALAAYA/f/w/+T/3v/h/+z/+P8BAAcACQAIAAYAAwACAAIABQAHAAYAAQD3/+3/6v/u//b///8HAA4AEgAQAAgAAAD9////BAAJAAsACwAKAAsACwAIAAEA/P/4//T/6//j/+D/5v/w//3/BwAQABQAEwAQAAsABwADAAMABQAHAAYABAABAP7//P///wgAFgAjACkAKgAmAB4AEwAGAP7/+//9///////7//b/8v/w/+//7v/u//L/+/8HABAAFAAQAAQA9P/j/9X/zP/J/87/2v/q//f//P/5//H/7P/t//D/9P/3//j/9//0//H/7//y//z/CAATABgAFQAQAAsABwAFAAkADwAUABgAGQAWABEACwADAP7/+//3/+7/5f/i/+n/9P///wgADgATABUAEwAMAAQA/f/6//z/AgAIAA0AEAAPAAkAAgD+//3//P/7//f/8f/s/+r/6//s/+z/7f/0//3/BQAIAAUAAAD4/+z/4v/h/+v/+P8DAAgABwD///T/6P/g/97/4P/m/+7/8//z//D/8f/2//z/AgAFAAUAAgD8//f/9//7/wIACQAQABIADQAFAP7/+P/0/+3/5f/e/9v/2//f/+f/8v///wcACgAIAAMAAQAEAAsAEQAVABMACgD8/+//6P/p//D/+/8IABQAGQAYABUADwAHAP7/+f/6//3//v/8//v//P/+/wEABAAJAAwACgAFAAIABAAIAAkABwADAP3/9v/u/+j/5f/l/+j/8f8BABQAJQAyADcAMwAnABYABQD4//H/8v/6/wQADwAbACQAJwAhABUABwD7//L/7f/s/+//9f/9/wYADwAVABUAEgAOAAsACgAKAA8AFAAXABUADwAKAAYAAgAAAP3/+//4//f/+/8CAAoADwARABAADQAIAAYACAAPABgAHwAkACMAHQARAAIA9f/u/+7/8//4//n/9v/x/+z/6P/o/+7/9/8AAAsAFQAeACIAIgAgABwAFQALAAEA+//5//n//P8DAA0AFAAVAA8ABgD+//r/+v/9/wMACgAQABIAFAATAA0AAwD3/+//7//1//7/BQAHAAcAAwD+//n/9f/z//P/9P/2//f/9//1//X/+f8CAA4AFgAXABEABwABAAEACAARABYAFQAMAP3/6v/Z/9D/0P/a/+r/+v8DAAQA/v/y/+P/2P/U/9f/4P/s//n/BgAVACEAKAAnAB0ADgD9/+v/3v/Z/9v/5f/1/wYAEwAYABQADAAEAP7//f8AAAQABgAGAAMA/P/0/+v/4//i/+n/9/8JABgAIQAgABYACQD///r/9//3//f/+P/6////BwAPABUAFwAVABEADgALAAoACgAMAA8AEwAVABUAEQAIAPv/8v/u/+//9P/7/wMACQAMAAsADAAOABAADgAIAP7/8v/m/+D/5f/y/wEACQAKAAUA+v/q/9r/0f/U/+D/7f/4/wIACgANAAoAAQD2/+r/3v/U/8z/yP/J/8//2P/i/+v/8v/z/+//6f/l/+P/4//m/+v/9P/7/wEABgAIAAIA8v/e/8//yv/Q/9z/7P/9/wYABQD9//T/7P/k/+D/5f/x/wAADQAYACEAJgAoACgAJQAiAB0AFgANAAUAAAD+//7/AAADAAcADAARABUAGAAbAB0AIAAkACoALQArACUAHQAUAAsAAwD/////AgAGAAwAEgAWABQADgAHAAAA+//5//z/BAAOABgAIQAnACgAIwAbABEABwD9//P/7f/u//T/AAAPAB8ALAAzADEAJgAVAAIA8//s/+z/8f/4////BQAIAAoACgAIAAcACAAJAAkACgAKAAsACwAMAAwACwAJAAQA/P/0/+z/5//k/+f/8f/9/wkAEwAdACIAIAAWAAcA+f/u/+f/5f/p//P///8IAAsADQANAAkAAQD9//7/BgASABsAHQAXAAoA+v/r/+T/5//0/wcAGAAiACQAHQARAAQA+v/0//P/9v/6////AAD9//f/8f/t/+3/8P/3/wAABgAJAAoACwAMAAoABgABAP//AAD+//r/9//1//T/8v/w//D/8f/z//P/8//z//L/8P/s/+b/4v/i/+f/7v/3////AwACAPv/7//i/9f/zv/J/8n/zv/V/9z/4//n/+n/6v/r/+v/6P/k/+H/4P/h/+P/5//v//n/BAANABEADgAFAPv/9P/w/+3/7P/w//f/AgANABYAGgAWAAkA9//j/9P/yv/M/9r/8P8JACAALwAxACcAFgAHAPz/9f/z//P/8v/v/+3/7f/w//j/BAAPABgAGwAYAA8AAwD5//T/8f/v/+7/8f/1//n//v8FAAwAFAAZABsAGQAUAA4ACgAJAAoADQAOAAsABgD9//P/7f/v//j/BQATABwAHwAcABcAEwASABAACwADAPv/9//3//n/+v/9/wMADAAXAB0AHgAYAAsA/P/z//f/BgAcADEAQQBHAEEAMQAcAAkA+v/w/+v/6//u//D/9v8BAA8AHwAtADYAOQAzACUAEgABAPb/8//3/wAACgARABAABwD7//L/8P/2/wMAEwAlADUAPwBAADcAJgARAPz/7f/n/+f/7v/5/wkAGQAkACkAJwAiAB0AFwARAA0ADgASABIADgAFAPr/7f/j/9//4//t//n/BQAOABAADgAGAPv/8f/p/+H/2//Y/9n/3v/n//X/CAAaACUAKAAkABkACgD7//P/8f/1//j/+P/4//j/+P/4//n/+P/6////BQAGAAEA+v/6/wAACAANAA4ABwD4/+f/2f/Q/87/1P/i//X/BgAQABYAGAAXABIACQD///j/9v/4//n/+P/0//H/7//t/+3/8v/8/wYACwAHAPz/8P/l/9z/2P/X/9f/2P/Z/9f/0v/P/9H/2v/m//H/9v/1/+7/5P/c/9v/4f/q//D/8v/u/+X/2f/N/8b/yP/V/+z/CQAiADMAOQA0ACoAHgASAAcA///6//b/8v/u/+z/7//3/wEACQANAA0ABgD6/+z/4//g/+b/8v8AAAoACgACAPX/6f/i/+L/6v/5/wYADwAUABMAEAALAAoADgATABMAEQAQAA4ADQAKAAgACAAKAA0ADgAQABEAEgATABEADQAHAAIA///9//r/9//1//X/9//5//z//f/8//v/+f/3//T/8//x/+7/6//p/+r/7//2//3/AgAFAAYAAwD///n/8//t/+z/9P8CABMAIgAsADEAMAAsACYAHQAVAA4ADAANAAsABwABAPn/8f/s/+//+v8KABwAKQAsACgAHgARAAQA+v/2//r/BgAUABwAHAAWAA4ACQAJAAsAEAAUABYAEwALAAIA+//3//P/8v/0//r/BAAOABYAHgAjACUAIgAeABoAFwAVABIADQAIAAMA/v/6//f/9f/0//X/+v8AAAUACAAJAAsADQAOAAsABQAAAPz/+P/1//X/+f/9////AgAIABEAGwAjACkAKQAgABAAAgD6//n//v8FAAkACAADAPv/8//u/+z/6//t//D/9P/1//L/7v/q/+j/6f/s/+7/7v/t/+v/5//l/+j/7//5/wMACgAMAAgAAQD9////BQAMABEAEwAQAAkA/f/v/+X/4v/m//D//P8JABYAHQAZAAwA+//t/+X/5f/q//L/+v/9//r/9P/t/+P/2//W/9b/2//j/+7/+f8CAAQAAQD/////AAD+//f/8P/r/+n/6f/r/+7/7v/q/+X/4//l/+r/8f/4//7//v/4/+//5v/i/+T/7P/2/wAABQAFAAAA+v/0//L/8//3//3/AAD+//j/8v/w//T//P8EAAoADwATABQAFQAWABkAHAAbABgAFAATABIAEgATABUAFwAaACAAJwAuAC8ALAAnACEAGwAXABgAHQAgABwAEQACAPH/5P/d/97/5v/1/wgAGQAlACcAIAAVAAsAAwD//wAABAAEAAAA+v/1//P/8//3//z/AwALABAAEwAVABQADwAIAAIA/P/3//P/8f/x//L/8f/v/+7/6//p/+n/7v/0//r/AAAFAAcABQAEAAQAAwD///v/+v/8////AwAIAA4AEQATABQAFAASAA0ABAD8//X/8f/t/+7/9v8CAA0AEgAQAAoAAgD4/+3/5v/l/+r/8////wsAEwAVABQAEAANAAoABgADAAMAAgD9//X/7//t/+//9f/7/wMACQAMAAwADAALAAkACAAJAAsACgAIAAgACwANAAsABQAAAP3/+f/1//T/+f8CAAwAEwAVABEACQAAAPv/+P/6/wIADwAeACcAJwAiABoAEgAJAAAA+P/1//j//v8EAAcABwAHAAgACAAFAP//9//w/+r/5//o/+z/8v/7/wUACgAKAAUA/v/5//T/8f/w//H/9P/4//r/9//y/+7/7v/y//j/+v/4/+//4v/T/8r/yv/T/+P/9P8AAAcACgAJAAUAAQD5//D/5f/c/9f/2f/i/+///f8JAA0ACgD///H/4v/X/9X/3f/u/wAACgAMAAoABgACAP7//P/+/wQACgAOABIAFQAWABYAEwANAAgAAwD+//j/9P/2//3/CQAUAB0AIAAdABQABQDy/+H/2P/a/+b/9P/9/wMABwAJAAcABQAEAAUABwAIAAYAAAD4//H/7f/u//H/8f/x//L/8//0//b/+/8EAA4AFwAcABoAEgAHAPz/9P/0//r/AAAEAAUAAwD+//r/9v/1//n/AgANABUAGQAZABcAEwANAAkABAD///j/9P/1//r/AQAFAAgACwAPABQAGgAdABwAGQAVABEACwAEAP3/9//0//X/+f///wQABQAEAAMA///8//v//v8BAAIAAAD9//v/+//6//j/+P/8/wMABwAJAAsADQAQABQAGAAbAB0AGgATAAwABAD+//z//v8CAAUACAANABQAGQAcABoAFQAOAAkABQAEAAQAAgD8//L/5//e/9n/2v/e/+X/7P/y//b/+v/8////AgAHAAoACQAGAAIA/f/6//j/9//2//X/8//z//f///8KABYAIgAmACMAGgARAAkAAgD+//z/+v/4//f/9v/2//b/+v8CAAwAEwAXABgAFQARAAsABQABAP///P/4//P/7f/n/+D/3P/b/97/5f/v//v/BAAHAAIA9//q/97/1//Z/+H/6P/q/+r/6P/m/+H/2//Z/97/5//v//L/7/8=';
let cabBuf=null;
function cabIR(){                                // decodifica e reamostra para a taxa do contexto
  if(cabBuf)return cabBuf;
  const bin=atob(CAB_IR_B64),n=bin.length>>1,src=new Float32Array(n);
  for(let i=0;i<n;i++){let v=bin.charCodeAt(2*i)|(bin.charCodeAt(2*i+1)<<8);if(v>=32768)v-=65536;src[i]=v/32768;}
  const sr=ac.sampleRate,m=Math.max(1,Math.round(n*sr/CAB_IR_SR));
  cabBuf=ac.createBuffer(1,m,sr);
  const d=cabBuf.getChannelData(0);
  for(let j=0;j<m;j++){const x=j*CAB_IR_SR/sr,i=Math.floor(x),f=x-i;d[j]=(src[i]||0)*(1-f)+(src[i+1]||0)*f;}
  return cabBuf;
}
function cab(){const c=ac.createConvolver();c.buffer=cabIR();return c;}
function shaper(k){const s=ac.createWaveShaper();s.curve=driveCurve(k);s.oversample='4x';return s;}
function gainN(v){const g=ac.createGain();g.gain.value=v;return g;}
function delaySend(from,to,mix,time,fbk,lp){
  const dl=ac.createDelay(1),fb=gainN(fbk),dlp=biq('lowpass',lp||2600,0.7),dw=gainN(mix);
  dl.delayTime.value=time;
  from.connect(dl);dl.connect(dlp);dlp.connect(fb);fb.connect(dl);dlp.connect(dw);dw.connect(to);
}
/* Amplificadores estilo Vox AC30 (Top Boost: brilho, médios-agudos "cristalinos").
   Valores de delay e reverb e a ordem de ganho vêm dos presets do Pocket Master
   (P36-P39): delay = [mix, tempo, repetição], reverb = mix. */
const VOX={
  voxclean:{hp:80,pre:0.8,k:1.5,bass:2,mid:-2,treb:4,cut:9000,dly:[0.25,0.35,0.5],rev:0.30,out:13.5},
  voxcrunch:{hp:100,boost:[1000,0.8,4,1.6],pre:1.6,k:4,bass:0,mid:1,treb:3,cut:8000,dly:[0.10,0.35,0.2],rev:0.25,out:2.4},
  voxdrive:{hp:110,boost:[900,0.8,6,2.2],pre:2,k:6,k2:2.5,bass:-1,mid:2,treb:3,cut:7500,dly:[0.08,0.33,0.2],rev:0.25,out:1.2},
  // out: calibrado para volume parecido entre timbres (a IR normalizada baixa bastante o nível)
  voxjazz:{hp:70,pre:0.7,k:1.2,bass:3,mid:0,treb:-4,cut:5000,dly:[0.10,0.20,0.2],rev:0.35,out:12.5}
};
function voxChain(inp,out,c){
  const nodes=[inp,biq('highpass',c.hp,0.7)];
  if(c.boost)nodes.push(biq('peaking',c.boost[0],c.boost[1],c.boost[2]),gainN(c.boost[3])); // pedal de boost
  nodes.push(gainN(c.pre),shaper(c.k));
  if(c.k2)nodes.push(biq('highpass',100,0.7),gainN(1.3),shaper(c.k2));
  nodes.push(biq('lowshelf',150,null,c.bass),biq('peaking',700,0.8,c.mid),biq('highshelf',2800,null,c.treb),
    biq('lowpass',c.cut,0.7),cab(),gainN(0.5));
  const tone=series(nodes);
  delaySend(tone,out,c.dly[0]*0.9,c.dly[1],c.dly[2]*0.8);
  out.gain.value=c.out;
  return tone;
}
// Capturas NAM do pedal Boss SD-1 Super Overdrive (TONE3000, "ampspedalspickups"), submodelo leve
// do SlimmableContainer (3 canais, 1871 pesos, 48 kHz). Pesos em float32 base64; loud = loudness do arquivo.
const SD1_CFG={"head":null,"layers":[{"input_size":1,"condition_size":1,"channels":3,"bottleneck":3,"dilations":[1,3,7,17,41,101,239,1,3,7,17,41,101,239,1,13,1,3,7,17,41,101,239],"kernel_sizes":[6,6,6,6,6,6,6,6,6,6,6,6,6,6,15,15,6,6,6,6,6,6,6],"layer1x1":{"active":true,"groups":1},"head":{"bias":true,"kernel_size":16,"out_channels":1},"head1x1":{"active":false,"groups":1,"out_channels":1},"gating_mode":["none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none"],"activation":[{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"},{"negative_slope":0.01,"type":"LeakyReLU"}]}]};
const SD1_MODES={
  'Boost-I':{name:'Boost I',loud:-19.39,w:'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'},
  'Boost-II':{name:'Boost II',loud:-16.48,w:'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'},
  'Boost-III':{name:'Boost III',loud:-16.18,w:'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'},
  'Drive-I':{name:'Drive I',loud:-15.44,w:'KJmMPn2G1L9TXYq/cCINvn4fKz7aD289YhX0PWgA8j6fP1M9l1CGvqOYrL6B8Bg+QOW/vgOQL77891Q/BKWIvvPOKL6rz6c9Pl2TvRKYa77QAmc/w7QdvYijvLzcyye8PplCvWrTfLxSm+09wgRbPhztDz7Gi1Y9X5SVPn/iND1EISW/JWgZPv6Uwz1cFCc940RQPikWXz2UFO2+XXRkPEUamby3vHi9ZbkKvss8cL7qbpO9BWUlvoyzcz3tF3e+Hh69PflHgz7PXLG9Na4uvkEWa72Yf4G95s5VOqUUVTyAL1K+TeyuPgzeir4JoXQ+iMr6virr+j4JhMI+N8RXv8ofbD/MvnU+PekoPxGECr9F9qi+PJRYvnaZrz2JE7G+3nyJPv9w9b6ShOa9qh9yvowovbznXmw+vQxavZGh3T2qa8i8s0z+vZ8GUb4HiEi93Dq7vUjG9L3ZfiQ+dDjUvdxNFb4EiHy+6sfMvVcrBb42pWI+SSj0vY7OHD7qz9k95yIlvknWaT75GOi9t7efvUspK75u6mG+EurHPD1QDL4KEA8+jLaFvstnHj6a8gU+rjFZPjzFDL0d5dG9R9Jdvgpicz75bWS906oSPFGJFD74tMy8/UZrvmhKsT3aoGm+NIszPi3qbb6/tBC+Ui5LvtPlnL3Rnxy++bunvvia0jzzpeo9t5w+PiUYrj4d41Q+pPcOv2bcyT0wqRY/C8L5vmkmPD7CDxm+pvZ3PuhRuj6PoMu9X2T9vtdUIb+m2qi+Vl3qPmRE/b3tcJs+y54QPSwXK763q8S8FUWKPEotQD389x6+aCcFvVYtUL4eAuW9+H+KvpjOJL5oHv8+EpkMPR0JTr1YuYW7obIwvkUBuL7zouQ9g9CQvTOppj2DJj+8HA3dvQcpKj5e5eC9S6KrPS6xHT4obCu9ZkYYvbI9cL4GtsQ+jNPpvXSpubtWsiS+AIM9vqc8Jr7klkS9Cd4XPLjs17z1YgC+BxQLvU1q+b0eKQS+ESFgvcXjhbytlcI899aIPprxXT0Z2++9hrO+PGCT5jxF3GA+RH36PkcLNj5mTqK+6Ue+vAxmkb208tM7kjm4v5gDgL/KK52+9+pBv/opm75JhSc+xl7aPmSITj6jdJu9jS/4vkinOb0WyAw/Sp2KPpJzmL3OmO4+NcJ3vbm7M73JB0i9e74MvuCxAb5CyVK9ZnoBvvoZa74sdMS9Wew9vgxdFT34qnQ8zhCcvbWnrL5Xg5e+idB3vu0LCD4/wrM+DiYrvrMQBL5PDWa9G2gIvrZ+iL4e9ww8wCX2vWqF8r36t8i84LO4vf/FPT46WQM+2WrcPRwuLT3zpSw9AJzJPRvyiT7bAsw+IJ6GPSqssL38Kuw6K7DhOgGoSL3Ws/++2BBIPQNnqryQ+oS8gTGdPJvhdjzATsI+gGLgvOFNBT6IyBO9NbfePD49PzwcSZm+Yr2Vvgw8n74JVIm9JcZ/u2nwh7zbUHK+b+2SvEApMz6Boq0+l/BWvRzljDw0zYy+mOCHOyl0yD7Kz38+ElJbvoxMtr5tkAM/qfx0PVRUc709JTc9+VADvlyDgr3zshw+n+vAvXC4FbyEeN69zX3EvI8ulb3xjMg7eVeLvTpE/rvS4ui9S8QZvuuN7zrOZ5U9z1QtPKiUlTwyLDs6nJquvG0njL0FOuK8PSEbPD4XM72IekS8SffsvAINVD1NYHk99/ODPKO5gLyNMTQ7gz53va2tpjtWoKk9f3NIvczVJb6tGWK8mKbrvZzaLL3eGpy8FvzNvTWq4r1bCKa8NzUaPVkPx70Y2B++91qCPcu/Nz7pwBw+TQFgPk7gMj50PFO+U09SvuP3D76Kj9s+DPTiPJe6QrxFPKU9YoJxvcz6UT2nvwk9NPcLvnINwL3apCc+wUXZPfsbSD0pWJK+415cvnFwXL3Ko24+ZcXnPKRMjL1KD6S9mBpivAjwNT1rOwW/ickKPXKVcL3X+JS9OA4pvAlCDD19O588UqJtu5MINj2A6189iSZgPdxzlj2bfIk8wnEyPAVmn7xA8tq8RjrYvA4wCr3xN+Q+sfg0PCk6nbyaj/q8va0EvZyUI72BImm9qt2Tu0BWWDxi/lo89/vHuniYEz09JAg+lCM0vQE67b2YA5E9D5eWvR1P6zyUH0K9DqYuvcpdwb0ndu89DawGPkRgAz5xnNw8MO4yPDa4Cz3t/Wy7WG0tPhi25j7X5pG9PX4HvSb+hT7kSQo+C8gUPQs6Dz8/gfk9fnwuPf8uzj2pIDw83P1KPm12aL41/Jo9MeiuvcdMG76hpwG9lhjnvkB1sbwOfwa/6pCzvLmdeTxiC1I9hYKsPE10rLyrpK46D4l3vK6UIzw+xDg9XI0nPWLl7jtXQj09TupGPAgUTjwnmTy8JM5GO3PSGr7pfK28hvIDvYdRaLwzEfS8r0lEvR0Y4TpUKbM8KDrqvOhdNby88cS80QAbvf3m7jpNysK9TR4kPOKswzrXyam7F//AO14TVD0hI/+8NqGlO59iFjs6jx+8gTkxPGxIAL59tNo+0emUO6s96DkAS1C8duaDuo/a4L19sj++XxODudY7T7oiZhi6JZxcvCQPEDxmkh8+R1JMvejmezv2Fio+aQ5GO4JlyzxKya4+fNiIvU+hAbwcWpw9XobtvfXFc72ByhS+W47VPK80AL4/e9A9Qm2BPjGPVb4+BA+8RNLhvfh8wz0WSsC9OSBhPsL6Err06y6/gSpSvV2pX71Z9sq6iDaqvQpUkD4/JbQ+agpHvbnRc76gB4q9x2OkPRN3WjyKfii+RqNJvfF1MT7VJ7Y8TAysvDurXLz4/vy+LqG/PRB/QzvZnRO+aXehPVFrazw9lM8+33VavXgVvr2otiG+CNLDPbcDqzvhim29uUr7vRnGQz0Dtrs8B5EnvhIlAj4OBPM+5sPbvWJNvT0ROZ084aDEvA+hI704bpK+2cCjPMxuLT6L9by8pPGGPczacr1OwlY9hpBQPt8MSr3OCUi+eaNhv44vkb5C9qE+i4x3vT75rj5RpQC/Q02RPzIxUr8yYTO+vAcTPqT28j2Vws2+j8kZvpUWZr5ogx4+t3OMvNSE071YTsY8GDSGvhsONbzbbTY/lLZBPGALSjxpRy49oDEovfhiNjtp78y+VSyfPhq9ZD4tOqw+nKGTvHSPIb5DQF2+zH+qvPXlhjxxU4I9qMK6u6aVvT0o9KM9FLIpvGWRzDsMoxK+LlzzvQYcFz3tM9Q82O/rPZcJL74Kfgy+jUACPioVmj2H1K09Gk1fvs9Ga73AkRY+h9U2vv49Ij3MTF2+Su+LvdSLjjjIjdU9KSPHvdBwlj3EOGI+DSF8PmjKoj30y5E900q1vaZS172BGMu9s71GPm1I6r1UJHY+taNxP8TGmz0UXbY6RBzJPnuQSb5syKI+09WGv9yMQL04TIe+uk4SPtMgW76nB4I+Q9CmPVl9Oz58/0k9SAq6PVEKwTyR20c91gg4PUh/LT7TfkQ+wb6LPSDFgD0/hvw9HgiCPvnMh7ypiLM9RWGZPF9E1T285II+aSe5Pu1bpz2wtLU9atX4Pe2TsrwniVo6b87BvSb9z71JtX+9Vs8uPRT5SjuMOIY8j2UmvEdzBD0esCg+qX2wt077gzwYkRy8mq69PR9EDT5LQTw+xAq/PL21l76lCkc9vfdEPsI8ub2EbBA+gMbTuhb7tb3abgw99IHCPZaxk716qnG8IAI2PoVdGD4XcLI907A5vkc8TL6Wuq+9AiSdvnAvtb5FNbk+YasivdThzr4wPIQ+O/rXPcXEvL0DRJS8X/x6vjOgej6F12e+wQSJvN2RmD69vas8ee+wPWdJTj4om+o+xuZVvmDO6L1ipzG+sKNGvk8kc74kDIm+Sx+KvXePEL1D0oe9tvyevQH9tb1T5DC+Rm5NvAn0Cj2AZKS9aOREvaz8RDtq304+HRK0u5195b05hC2+dmskvanEID6tPCU/N2fNO74tMr2HTFa9WT1ZvLZzMz0roKW+mvGpu9VRKb1/Z4A91q3AvDT/IL1nvJ09YHUcvbRJhj7Fc1w+XBtvvI7gajzrOpC+agFDvA3JEj5Hwqg9iKEivcSch71twxK+hj5BPidrpD5eLiu8nkJ9PhTaJL4SIZa9s6MdPhddA7/tLIG9LTUNvwFq17054JG8SzPrvnICZb7SF/Q8ptfkPhiyLD/A1po9KwmDPs+e2Ts9Qmi8n+KIPkEFAz9euui+Ba5/PVDirD001gM+556cPT62iz0/mRk+SHNFPNkHVTxn/RM9J5ScPC/vnztrwmC+rTOQu448EzxUd6E88ddCPaiqgj1V+wO+JkjQu7/uzruh7bE81wNoPYDlSz1C1di9CWBAuuS/rTnQABw8NEKtPCrwnjzKGts+VKTmuzRZxLvL7Dq808uiu6QMgjuRAj++wkOzPIyEGz3WWfW7vwYNuhrVhT3i5oC+Ts4UPGHtcDxNFrs5FTAAO99WsDxiL9I++j55uxVXUjvi3Hk62nocPCUKZTuldY2+IcyqvtUeFj0I2ZU934r2PFK70jzi5sS+Jty1PuHCu72G+CU9MOQWv9zwtz6jwwg//Lv7vFydSz4tFjA+Z7e5vs8Uoz6Kg2e++GoBuyStjjxSYYi9fgNJPBlY8jtri8W+hbm9vDGPb7yrIHe95j7au+OekzzFuvA+j1usPbFNsT2cArs9fDKDvf5sGr7b6aa75i83vPDeP7uFMMm8pIsBvc0nGr3Yj609QBJuu5eAZbq3VPu7AYIRvLKqLLw899++09QKO9/gpTvy08A7aMoiPNpr9jvKmnA+34cXvBDY6bunYbG8pmKovaLKv72GK749iQAIu+uo3rrtTqe7zn7GvF4P5rx41ke/Vvg4Oyyy2zuTf0g8Lp25PINS6ztehLg+b8YWPROHAz+S1ts86koOPrShLj40y409jvaKPD6O4rv3wdm9cN0jvSWsVr/6/B8/we8bvrPmu73bReY8X26vvVW+8L6aOao+De8NPFp+cD3KsSw+3QRzPl8uyj10lY29g3AlvJJcKjwr0rI8LBUnPdGXIb2pk+M95wcDvT6k/jwcYEw+0jUaPh2GxD2ImjU+MKvzux1GJbzUC3S8Ys3fvDTKLL330Qw90mAbui+v1LqnbDW7FJ7Mu18a7btVIAC/fgEAumTfaLoArQG6OuL+Oj5Bozj/JH0+XVGVvgKMgL3stTa+WmbEvk0AWr6usDC+PYdyvSz7N7x/Vwq9f3WkvX9G7bynDd2+r6xsPGdHm70ZPx2+AkP/vSXWQL3KgrO+k/NbvTGbCT5Ywv+81k3CvEp1yj2dfU6+LBcAvRfk5DuPLAM9wGqzvWqF8L68Ys89QegUvhgRAr0LHRw+qfGVvTz5P77yd8S+ijFhvqXkDL72xRW+930DvYBCE77Qbi6+oyGqvBOPJr7AEPS7v5/OvX3jyL12D4e9bEdavhhTH76BXBK+kRkXvXrJqb3hJaE8twPTvaACVjwChps9kXXjvQhzljwr9nY8l5TavSNp3z34fDA8SbS0vb+OBT1yZ98+zRCBvQENQz1fxtw8zj8OveufhT3h/PO84iXlvUQLKr1FROK8d1NEPXfTOT0MKD89co3QPOrjdz5lTNI+G7UYvTM8OL1TZzM9GkpqPQ/Juj0Gpg69bWEpvE722D28gqy95TjtvdSnuz0Pnca9arXJPXq0ij3GGRi+l6ONOS4l1DuSFha7R1wAvehrMT1oB9U8VL9hvd6ITz3zd1m9MpRTvAWp67z0YyI+pehAvhIc1D0shwY/L+wOvXZ5eD0eoP+8b6+gu+RSrryGAWQ9cHcmvisn7b1/UMe8LS0uvqH07r0RByk+szEcvmwa7D2k3jI+G3aJvTjEm7x3cga9SXfIugLGmzwDHW695brRPfeg5r0r1VI949DDPXAdkD0PyFC9ZZKMPTdrKr2cT507GXSlPF9up7sC66m9o5i8PDvwvD3mzqe9vzyFPXeBWr1y/PM8vJlDvTidAj47k4i8uTimvTkjnD1o3AO/ayYiPhKD5D0z0Da+9zUWPXYh9z3Dhdq9zSpoPX9O/j0dQss8WNXhPQNN8Dymmr887xrcPSrK7b0zEXu+OMQXPdrshL59/yU+mj87vCEeA715YCI+04Tevn36zz1jZz4+VKZEPYj+AL9qAZe+VVYaPl6bbb5Gzys+qK3APPj3Tb2OMxI8ShVlvf5kEr12qB29s7sMvVXmQLzhIhS8IT9RvGEhRLwFVzg9q+MFvev5iLwgIjU97J8tvRMpoj2tPfs+++C9vISTabwzdW28ZBFwvAVDi7te2pO7Vz3ou1abs7tFKo88mCWRvNQqNbwfJ288B8WNvJ5StzyZftq+R40OvZSkyjuP0+C8ds1DvehDvrzCma68IuQivSlJJb1D6y28RFVhvbyXbr3bzBU8xwMUvfZcV73hfcg+EW1Dve9sGr6EJYm9himmvEPXg77RAYa98JY3vgXXDb0T2tm9dK+Pvd07HL5LBfm9mcS0vDLwXry7lRK+1p/jvTf4zr0QkNW9XPS9vYfIOb7zZ/m9iXIkvkvb9r1ByzS+y9o1vuzNQr5m4uq9h1EIvrxq3ryilYC+wxhbvmAbrT1uuWG8/l1lvlsryr3TesO9flGLvrVdHrzVKIK8oMf4vcAgPb5mtC2+kxkJvvX+HT5GHK4+ORxuvq6lg77ib16+aApLvoCgZb6Ps629N6QLvoe9Hr1tsx29vLksvkzoDL4phhO+knYMvhkKv73Q2ge+syNevbs8Rby11Js9VuXMPaRR6zyoEes9QHH+PdMOJj65rVM+xzMFPqVdIT7ZfYs98rDEPVhKa75dqby+SMFhPrtwSD5lVk89aefNPZrdiL1rV8Y9snzVPeIUZj0Z3tw9+SkauoJYyDvSuKK9PCiVvYpGKb65NLK+APK3vorj3D12Zi0+7mQ1vvU297233K499CHvvXWkdL6EVWU+J2N1Pk4fUT1Kmys+/5i/PCDFlT3kLso+b67avf5VDr1b3G49KurSvVSF9b0rdCO93sQWveCpm71PJJG9v7oqPXZj37ymvYM9PLTQvRa/ID2lz1A+fjlRPbaCIT733hG+bJgsPgPRJj652To+4JhKPVJrJr58AiU+qv/6valO/ruNqis9nSk9Pdsy8b2KpE4+EmafvTX0qr6S09S+wPWJPWt4Dz3yoKm9tFy+PR/7kz2NihE+ah61vRwkYz3D3P69GXKuPWVQpL2f3go+mPe5O7KzUr6MyjS+EcsKPj47Az4XS9S+QptJPcSjGz7R5Yi9cDN3vQZHCD0Z5dA9mrUnPjC2hz78WDw9jqgKvpYyMT6SOKs9e8Ieve5elD48Swq9O81TPks1377YpBk+FMHgvobJ5z03Y7S86IV+PvdCYT6ts/I+Il+dvZBZq76xN2m+piJavvSc1720r6Q9avmxvb1ZWj3QKAO9Hy8mvWA4yzwQrD0/K5q9PaWvar0jiIU+iYmAPu62NT5DOG89TGjtPf2oZL3ssEC7GAUQvas9uz0v2Fu9DWwnPdyvEr1Yt4w8OfFOvNF1H7sGS5g+5fuzvd9JUzx0hmg9SUZhPVD1Sb5MQhq9v7tIPvR1Xj54a7I+JXvqPU79QjzfH7w9pe8SPtTlw72DYQA+KkFgPAM5a75WJuS+Ax38vPa+6b20oA2+LXYavlqL/702mi++YnKuPhMjCr1d2G29dIofvVdmBz7ZaJI+pfBVvnnEHr1kwU++RhFVvV7siL4ehae+dZrQPlvtKb15y9a78+klPjXver4Mj/G845ePvSS8gL7OAFm+4E+Lvfqveb5WnU6+o4Y8vm/blb6CgKG+B88cvYHee76yvwU/ohqkPTC6a77pO3+9aWahvIK/BT0rZqM+BswPvpU+9rzvBHm9QTm9vRuUA77Gq1E9tUihvRTSSz2fGoQ9oAliPvBIqD7sGba9ttvuPTxyKz7/KOS9sCTgPeIsWz4M7Vg+axfIPRfmjbwDM4s9RXPVPUzqIT4wDte9YIB3PTIpi72kXHy8ZWRuvi5yZb5CuKs8IaD5vbk+WLxrJnm9D1IBvnBfyL3JjRm+TcRgPmNyBL7iXNO7c7cCPX8AJT6ge089Rnu4vVnNSj4q58C+XiILv/eJKD+M2H6+roZmvs/Fnj7gjzC+IHjUPhz3tL31vbQ9VjSUvLvr97u1HPW9mEDQPZ01rT0TYM2+cK5AvvVUab6yHzy+lay1PNMi/jqMfvc+KBsWPf/L8z3mEGw+Xda3vcNVnT2r6rk+rZ4KveMvzrsFx5q8Th2evChCGDu0Zru9crfavTIkDL4M/6C9IhyVvZrI2b1pFTO+l/6JPBifzT2e4uE9ZFo1PheL/TxX9RI90fLgPXYExL22nMG9kjcpvs0QBr50qxs+nkR/PgfINDzK1TC9srwnPRHLgr2LAb6+aSLWPWbeNz3kcjc+pR9VvnvbCT7Nc2M98l20PT+nPzxqbN09rGChvY+/bz3NPWo+gGPwPkqbtr2ylHe+bsxRvkQ3LL9wzr4+pw6XPbuNdT0RdZi9x3KKvrFNxr7nXry+f0d3vXOudb0QIS488COgvMVA1jxT17k9ZNf1vXVHGL6HwRG+/5knvpVgAb5l3Yk+bxQ4PrF1Vz5653S9SodnO8uPhrwUtsM8AJA0PMQ4rryDzAC9IUEFvTJEDLym2UY+AcPXvHwRg71U5pS9lFCSvZoI3b3yWTk+goMWvYBcLD26QY09xYecPf6CBz1ozmu9XFq9u//Ajb2Kl5i9JpDHvTsjEL4FYj69FkuxPXjSCz64fuA9iznCParKqT32vz2/Pm8yPqkQXT5/Kyg+GPrtPQF0cj7ndwA9NN1gvitXkT3UsNk9bXysvrjY+j0XMq0++AuEPVYPLj5Sy2o+dTQdv5T9FL9+Wv8+uvtlvpR/pz3/M5Y9Ht5ivpothL4ZGb6+vMesvALxwDvZ2xA76O32PJkxzzxN0i++qTfcvSJEY71VD/m9ZhwZvn45or3Jv5o+OSJMvPpFZ72hJqO9z7uqvdnULr6dhPY9p71EvUoRO72/4ka9310SPZzm3jxNTMg9416tvXqIhL32W9u9PJoSvqCnOL6Hury9cut+PVQBWT29xpg9ux/hvfbrE77FLRI9zS9gPM1HXDwO8Wa715smvWwbg7wE7hQ+t7H5PUTkxT1+Zxw+iVBUPucWEj7zpfW+oj4FvA6iCT33SIQ9vFWGPRxBHz5arBm9gcUPvprzYTw5NIw+wS9Qvn45oT1AABk+Dmv5vZhSsb5w3t6+BPqevp7oqr3IsbY+LlJGvADECD6QNk4+0C4mvpBJrz4Qiw8+uavevAtA8bzazja93xn7vBP3kL259Ze+w97FvJUYU70ybcC9HSvVvRxzG76ozQ4/DsotPWmUDD2qP/g8eKfqPBLsLDxpbgw+Kn7hvF5RFL3LN5K9irtuvdLBxr1AM1y9EPSTvOh+xr2Z+lG+f+tWvpbWjL4c/oK97aY4PWHaszyGMro8ZIoePSIAJbxoXOE9LgSavHNNlryyL6i8SW3FvJvH3by0rC8+NNe/vJ/B3LrODPA8nxj7PMfHFj23bK2+am8NPZ6DEj0gIgk9UDJEPXhBbD3xdwW9316aPo7eHj5qmu08phGmvH0Eyz2MUaa8dRnVPgq2DLzZZAg/J9HtPYTKPj6RIJm9ax2lvqajx779O72+XQOxvoFe/T4STba+qP9rvRoGgrwSN769H7JEvZ+g3L04XQm+AdMHvj8vZr4IdmG+bNyEvkmqvb7ixou+DQhxvf5xITynsSY8k5nFO5c/truy3S+9BXDrvF51b73DJD69i/IPvd57L73RUqg7SXuAO5hgIjzf56w9A9ZdPfIrT72ofmm9pMIDvWCFL7xEx6A9LXuTPR8OFT4bewQ+Uss9PvkfUj7VoFc+9uOIPnKufz7Jio0+PVCrPvvWhj7mY+492N6EPTfoEz0IfE48eWt/vTF8FTw='},
  'Drive-II':{name:'Drive II',loud:-13.93,w:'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'},
  'Drive-III':{name:'Drive III',loud:-13.63,w:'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'},
  'Drive-IV':{name:'Drive IV',loud:-13.53,w:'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'},
  'Drive-V':{name:'Drive V',loud:-13.51,w:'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'},
  'Drive-VI':{name:'Drive VI',loud:-13.46,w:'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'}
};
/* ---------- NAM (Neural Amp Modeler) ---------- */
// Lê o .nam (formatos 0.5 e 0.7) e devolve a estrutura usada pelo motor.
function namSpec(json,size){
  let m=json;
  if(json.architecture==='SlimmableContainer'){
    const subs=json.config.submodels,v=size==null?1:size;
    m=(subs.find(s=>v<s.max_value)||subs[subs.length-1]).model;
  }
  if(m.architecture!=='WaveNet')throw new Error('arquitetura não suportada: '+m.architecture);
  const c=m.config;
  if(c.head)throw new Error('head pós-pilha não suportado');
  const arrays=c.layers.map(L=>{
    const C=L.channels,B=L.bottleneck||C;
    const g=L.gating_mode?L.gating_mode.some(x=>x!=='none'):!!L.gated;
    if(g)throw new Error('camadas com gate não suportadas');
    for(const k of Object.keys(L))if(/film$/.test(k)&&L[k]&&L[k].active)throw new Error('FiLM não suportado');
    if((L.groups_input||1)!==1||(L.groups_input_mixin||1)!==1||(L.layer1x1&&L.layer1x1.groups!==1))throw new Error('grupos não suportados');
    if(L.head1x1&&L.head1x1.active)throw new Error('head1x1 não suportado');
    const acts=Array.isArray(L.activation)?L.activation:L.dilations.map(()=>L.activation);
    return {inSize:L.input_size,cond:L.condition_size,C,B,
      l1x1:L.layer1x1?!!L.layer1x1.active:true,
      layers:L.dilations.map((d,i)=>{
        const a=acts[i],t=typeof a==='string'?a:a.type;
        if(t!=='Tanh'&&t!=='LeakyReLU')throw new Error('ativação não suportada: '+t);
        return {d,K:L.kernel_sizes?L.kernel_sizes[i]:L.kernel_size,leaky:t==='LeakyReLU'?(a.negative_slope!=null?a.negative_slope:0.01):null};
      }),
      head:L.head?{K:L.head.kernel_size,out:L.head.out_channels,bias:!!L.head.bias}:{K:1,out:L.head_size,bias:!!L.head_bias}};
  });
  return {arrays,weights:Float32Array.from(m.weights)};
}
function b64f32(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer);}

/* Motor da rede. Roda na thread de áudio (AudioWorklet) ou, sem ela, num ScriptProcessor.
   Validado contra a biblioteca oficial neural-amp-modeler 0.13: erro máximo ~7e-7 (precisão de float32). */
function namEngine(){
  function namTanh(x){
    if(x>4.97)return 1;if(x<-4.97)return -1;
    const x2=x*x;
    return x*(135135+x2*(17325+x2*(378+x2)))/(135135+x2*(62370+x2*(3150+x2*28)));
  }
  function ringOf(span,C){let s=1;while(s<span+1)s<<=1;return {mask:s-1,ring:new Float32Array(s*C)};}
  class NamNet{
    constructor(spec){
      const w=spec.weights;let p=0;
      const take=n=>{const a=w.slice(p,p+n);p+=n;return a;};
      const convW=(O,I,K)=>{const raw=take(O*I*K),W=new Float32Array(K*O*I);   // [saída][entrada][tap] -> [tap][saída][entrada]
        for(let o=0;o<O;o++)for(let i=0;i<I;i++)for(let k=0;k<K;k++)W[(k*O+o)*I+i]=raw[(o*I+i)*K+k];return W;};
      this.rf=0;
      this.arrays=spec.arrays.map(S=>{
        const {C,B}=S,A={C,B,inSize:S.inSize,l1x1:S.l1x1,layers:[]};
        A.rech=take(C*S.inSize);
        for(const L of S.layers){
          const Ly={d:L.d,K:L.K,leaky:L.leaky};
          Ly.Wc=convW(B,C,L.K);Ly.bc=take(B);Ly.Wm=take(B*S.cond);
          if(S.l1x1){Ly.W1=take(C*B);Ly.b1=take(C);}
          Object.assign(Ly,ringOf((L.K-1)*L.d,C));
          A.layers.push(Ly);this.rf+=(L.K-1)*L.d;
        }
        A.hK=S.head.K;A.hOut=S.head.out;
        A.hW=convW(S.head.out,B,S.head.K);A.hb=S.head.bias?take(S.head.out):new Float32Array(S.head.out);
        A.h=ringOf(S.head.K-1,B);this.rf+=S.head.K-1;
        return A;
      });
      this.headScale=w[p++];
      if(p!==w.length)throw new Error('pesos: esperados '+p+', o arquivo tem '+w.length);
      const mx=Math.max(...this.arrays.map(a=>Math.max(a.C,a.B,a.hOut,a.inSize)));
      this.cur=new Float32Array(mx);this.nxt=new Float32Array(mx);this.z=new Float32Array(mx);
      this.acc=new Float32Array(mx);this.hout=new Float32Array(mx);this.xin=new Float32Array(mx);
      this.pos=0;
    }
    process(inp,out,n){
      const arrs=this.arrays,z=this.z,acc=this.acc,hout=this.hout,xin=this.xin;
      for(let t=0;t<n;t++){
        const x=inp[t],pos=this.pos;
        xin[0]=x;let inSize=1,prevHead=0;
        for(let ai=0;ai<arrs.length;ai++){
          const A=arrs[ai],C=A.C,B=A.B;
          let cur=this.cur,nxt=this.nxt;
          for(let o=0;o<C;o++){let s=0;const r=o*inSize;for(let i=0;i<inSize;i++)s+=A.rech[r+i]*xin[i];cur[o]=s;}
          for(let o=0;o<B;o++)acc[o]=ai>0&&o<prevHead?hout[o]:0;
          for(let li=0;li<A.layers.length;li++){
            const L=A.layers[li],ring=L.ring,mask=L.mask,K=L.K,d=L.d,Wc=L.Wc;
            const b0=(pos&mask)*C;
            for(let i=0;i<C;i++)ring[b0+i]=cur[i];
            for(let o=0;o<B;o++)z[o]=L.bc[o]+L.Wm[o]*x;
            for(let k=0;k<K;k++){                     // conv causal dilatada: tap K-1 = agora
              const bb=((pos-(K-1-k)*d)&mask)*C,base=k*B*C;
              for(let o=0;o<B;o++){let s=0;const r=base+o*C;for(let i=0;i<C;i++)s+=Wc[r+i]*ring[bb+i];z[o]+=s;}
            }
            if(L.leaky!==null){const sl=L.leaky;for(let o=0;o<B;o++){const v=z[o];z[o]=v>0?v:sl*v;}}
            else for(let o=0;o<B;o++)z[o]=namTanh(z[o]);
            for(let o=0;o<B;o++)acc[o]+=z[o];
            if(A.l1x1){
              const W1=L.W1;
              for(let o=0;o<C;o++){let s=cur[o]+L.b1[o];const r=o*B;for(let i=0;i<B;i++)s+=W1[r+i]*z[i];nxt[o]=s;}
              const tmp=cur;cur=nxt;nxt=tmp;
            }
          }
          const H=A.h,hb0=(pos&H.mask)*B;             // cabeça: conv causal sobre o acumulado
          for(let i=0;i<B;i++)H.ring[hb0+i]=acc[i];
          for(let o=0;o<A.hOut;o++)hout[o]=A.hb[o];
          for(let k=0;k<A.hK;k++){
            const bb=((pos-(A.hK-1-k))&H.mask)*B,base=k*A.hOut*B;
            for(let o=0;o<A.hOut;o++){let s=0;const r=base+o*B;for(let i=0;i<B;i++)s+=A.hW[r+i]*H.ring[bb+i];hout[o]+=s;}
          }
          prevHead=A.hOut;
          for(let i=0;i<C;i++)xin[i]=cur[i];inSize=C;
          this.cur=cur;this.nxt=nxt;
        }
        out[t]=this.headScale*hout[0];
        this.pos=(this.pos+1)|0;
      }
    }
  }
  // aquece a rede com silêncio, tira o DC de repouso e pula o cálculo quando a entrada está em silêncio
  class NamRunner{
    constructor(spec){
      this.net=new NamNet(spec);
      const zin=new Float32Array(128),zout=new Float32Array(128);
      for(let i=0;i<this.net.rf+128;i+=128)this.net.process(zin,zout,128);
      this.dc=zout[127];this.quiet=this.net.rf+1;this.zero=new Float32Array(128);
    }
    run(i,o){
      let silent=true;
      if(i)for(let k=0;k<i.length;k++)if(i[k]>1e-6||i[k]<-1e-6){silent=false;break;}
      if(silent&&this.quiet>this.net.rf){o.fill(0);return;}   // em silêncio a rede não muda: economiza CPU
      this.quiet=silent?this.quiet+o.length:0;
      if(!i){if(this.zero.length<o.length)this.zero=new Float32Array(o.length);i=this.zero;}
      this.net.process(i,o,o.length);
      for(let k=0;k<o.length;k++)o[k]-=this.dc;
    }
  }
  return {NamNet,NamRunner};
}
function namProcessorMain(E){
  registerProcessor('nam-amp',class extends AudioWorkletProcessor{
    constructor(opt){super();this.r=new E.NamRunner(opt.processorOptions.spec);}
    process(inputs,outputs){
      const o=outputs[0][0];if(o)this.r.run(inputs[0]&&inputs[0][0],o);
      return true;
    }
  });
}
let namReady=null,namMode=null,namMain=null;
function namLoad(){                               // uma vez por contexto: 'worklet' ou 'script'
  if(!namReady){
    if(ac.audioWorklet&&window.isSecureContext!==false){
      const url=URL.createObjectURL(new Blob(['('+namProcessorMain.toString()+')(('+namEngine.toString()+')());'],{type:'application/javascript'}));
      namReady=ac.audioWorklet.addModule(url).then(()=>{namMode='worklet';},()=>{namMode='script';});
    }else{namMode='script';namReady=Promise.resolve();}
  }
  return namReady;
}

const sd1Specs={};
let chainKeep=null;
function sd1Spec(mode){
  if(!sd1Specs[mode])sd1Specs[mode]=namSpec({architecture:'WaveNet',config:SD1_CFG,weights:b64f32(SD1_MODES[mode].w)});
  return sd1Specs[mode];
}
const NAM_IN=0.35,SD1_OUT=3.5;                                // nível da guitarra na entrada da captura (~ -10 dBFS de pico)
// amplificador limpo, com folga, depois do pedal (o SD-1 é quem distorce)
const SD1_AMP={hp:80,pre:0.9,k:1.8,bass:1,mid:0,treb:3,cut:8500,dly:[0.10,0.35,0.2],rev:0.25,out:1};
function sd1Chain(inp,out){
  const m=SD1_MODES[S.sd1],spec=sd1Spec(S.sd1);
  let node;
  if(namMode==='worklet')node=new AudioWorkletNode(ac,'nam-amp',{numberOfInputs:1,numberOfOutputs:1,
    outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{spec}});
  else{                                           // sem AudioWorklet (ex.: celular via http): thread principal
    if(!namMain)namMain=namEngine();
    const r=new namMain.NamRunner(spec);
    node=ac.createScriptProcessor(1024,1,1);
    node.onaudioprocess=e=>r.run(e.inputBuffer.getChannelData(0),e.outputBuffer.getChannelData(0));
    chainKeep=node;                               // evita que o coletor de lixo pare o processador
  }
  const makeup=Math.pow(10,(-16-m.loud)/20);     // iguala o volume dos 9 modos pela loudness do arquivo
  inp.connect(gainN(NAM_IN)).connect(node);
  const post=gainN(makeup/NAM_IN);node.connect(post);
  return voxChain(post,out,Object.assign({},SD1_AMP,{out:SD1_OUT}));
}
function chainKey(){return S.timbre==='sd1'?'sd1:'+S.sd1:S.timbre;}
function buildChain(){
  if(chain){try{chain.out.disconnect();}catch(e){}}
  const T=S.timbre,inp0=ac.createGain(),out=ac.createGain(),R=TIMBRES[T].res;
  let inp=inp0;
  if(R){inp=biq('lowpass',R[0],R[1]);inp0.connect(inp);}  // ressonância do captador (bobina + cabo)
  let tone,rev=0.18,temp=false;
  if(T==='sd1'){
    if(namMode){
      try{tone=sd1Chain(inp,out);rev=SD1_AMP.rev*0.6;}
      catch(e){                                   // nunca deixa o app mudo: avisa e usa o drive provisório
        if(typeof msg==='function')msg('Falha na captura NAM ('+e.message+'); usando drive provisório.',true);
        inp.disconnect();temp=true;tone=voxChain(inp,out,VOX.voxcrunch);rev=VOX.voxcrunch.rev*0.6;
      }
    }
    else{                                         // enquanto a captura carrega, um drive provisório
      temp=true;tone=voxChain(inp,out,VOX.voxcrunch);rev=VOX.voxcrunch.rev*0.6;
      try{namLoad().then(()=>{if(chain&&chain.temp&&S.timbre==='sd1'){stopAll();buildChain();}});}catch(e){namMode='script';}
    }
  }else if(VOX[T]){
    tone=voxChain(inp,out,VOX[T]);rev=VOX[T].rev*0.6;
  }else if(T==='acoustic'){
    tone=series([inp,biq('highpass',75,0.7),biq('peaking',105,2.5,6),biq('peaking',220,1.5,3),biq('peaking',3200,1,3),biq('lowpass',9000,0.7)]);
    out.gain.value=0.9;
  }else if(T==='clean'){
    tone=series([inp,biq('highpass',80,0.7),biq('peaking',2500,1,2),biq('lowpass',6000,0.8)]);
    out.gain.value=1.25;
  }else if(T==='rock'){
    // hard rock de alto ganho: humbucker em amplificador valvulado "turbinado",
    // dois estágios de distorção em série, médios na frente, caixa pela IR
    tone=series([inp,biq('highpass',110,0.7),biq('peaking',900,0.9,8),gainN(2.6),shaper(9),
      biq('highpass',120,0.7),biq('peaking',1000,1,3),gainN(1.4),shaper(4),
      biq('peaking',100,1.2,2),biq('peaking',400,1,-3),biq('peaking',2800,1.2,4),
      biq('lowpass',8000,0.7),cab(),gainN(0.3)]);
    delaySend(tone,out,0.12,0.33,0.2,2400);
    out.gain.value=2;rev=0.1;
  }else{
    tone=series([inp,biq('highpass',150,0.7),biq('peaking',750,0.8,7),gainN(1.6),shaper(6),
      biq('highpass',90,0.7),biq('peaking',120,1,3),biq('lowpass',8000,0.7),cab(),gainN(0.32)]);
    delaySend(tone,out,0.2,0.42,0.3);             // delay estilo solo: eco curto e escuro
    out.gain.value=3.6;rev=0.12;
  }
  tone.connect(out);
  const rv=ac.createConvolver(),rw=gainN(rev);
  rv.buffer=reverbIR();
  tone.connect(rv);rv.connect(rw);rw.connect(out);
  out.connect(master);
  chain={input:inp0,out,timbre:chainKey(),temp};
}
function ensureAudio(){
  if(!S.sound&&!S.metro&&!S.countIn)return;
  try{
    if(!ac){
      const AC=window.AudioContext||window.webkitAudioContext;
      try{ac=new AC({sampleRate:48000});}catch(e){ac=new AC();}  // 48 kHz: taxa em que as capturas NAM foram treinadas
      master=ac.createDynamicsCompressor();      // limitador: acordes e drive não estouram
      master.threshold.value=-8;master.knee.value=6;master.ratio.value=12;
      master.attack.value=0.003;master.release.value=0.2;
      master.connect(ac.destination);
      metroOut=ac.createGain();metroOut.gain.value=0.6; // metrônomo fora do limitador
      metroOut.connect(ac.destination);
    }
    if(!chain||chain.timbre!==chainKey())buildChain();
    if(ac.state==='suspended')ac.resume();
  }catch(e){ac=null;}
}

function rateFor(v,fret){return v.corr*Math.pow(2,(fret-v.base)/12);}
function holdRate(v,t){
  const rp=v.src.playbackRate;
  if(rp.cancelAndHoldAtTime)rp.cancelAndHoldAtTime(t);
  else{rp.cancelScheduledValues(t);rp.setValueAtTime(v.rate,t);}
}
function stopLfos(v,t){(v.lfos||[]).forEach(l=>{try{l.stop(t);}catch(e){}});v.lfos=[];}
function damp(v,t,tau){                          // abafa a corda (dedo solto ou mão abafando)
  if(!v||v.dead)return;
  v.dead=true;
  v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,tau);
  const te=t+tau*8;
  try{v.src.stop(te);}catch(e){}
  stopLfos(v,te);
}
function newVoice(s,fret,t,vol){
  const {buf,corr}=stringBuffer(s,fret,Math.floor(Math.random()*BUF_VARIANTS));
  const src=ac.createBufferSource(),g=ac.createGain();
  src.buffer=buf;src.playbackRate.setValueAtTime(corr,t);
  g.gain.setValueAtTime(vol,t);
  src.connect(g);g.connect(chain.input);src.start(t);
  const v={src,g,s,base:fret,corr,rate:corr,end:t+BUF_SEC,lfos:[],dead:false};
  src.onended=()=>{if(voices[s]===v)voices[s]=null;stopLfos(v,0);try{g.disconnect();}catch(e){}};
  return v;
}
function stopAll(){if(!ac)return;const t=ac.currentTime;voices.forEach((v,s)=>{damp(v,t,0.02);voices[s]=null;});}

function pluckStep(i){
  if(!S.sound||!ac||!chain)return;
  const st=steps[i],nx=steps[i+1];
  const dur=nx?Math.max(0.12,(nx.t-st.t)/upS()):0.9;
  const t=ac.currentTime+0.01;
  const vol=0.5/Math.sqrt(st.notes.length);
  const human=()=>0.88+0.24*Math.random();       // nenhuma palhetada sai com a mesma força
  const used=new Set();
  st.notes.forEach(n=>{
    const s=n.string;used.add(s);
    let v=voices[s],tEnd=t;
    if(n.tech&&v&&!v.dead&&t<v.end-0.1){        // legato: a corda continua soando
      holdRate(v,t);stopLfos(v,t);
      const rp=v.src.playbackRate,target=rateFor(v,n.fret);
      if(n.tech==='s'){tEnd=t+Math.min(0.14,dur*0.5);rp.exponentialRampToValueAtTime(target,tEnd);}
      else{rp.setTargetAtTime(target,t,0.004);tEnd=t+0.02;}
      v.rate=target;
      if(n.tech==='h')v.g.gain.setTargetAtTime(Math.min(vol,v.g.gain.value*1.15+0.02),t,0.01);
    }else{                                       // palhetada nova
      damp(v,t,0.012);
      v=newVoice(s,n.fret,t,vol*human());voices[s]=v;
      if(n.tech){
        const ff=n.from!=null?n.from:Math.max(0,n.fret-2),rp=v.src.playbackRate;
        rp.setValueAtTime(rateFor(v,ff),t);
        tEnd=t+(n.tech==='s'?Math.min(0.14,dur*0.5):0.03);
        rp.exponentialRampToValueAtTime(v.corr,tEnd);
      }
    }
    const rp=v.src.playbackRate;
    if(n.bendTo!=null){
      const t1=tEnd+0.03,up=Math.min(0.3,dur*0.45),bt=rateFor(v,n.bendTo);
      rp.setValueAtTime(v.rate,t1);rp.exponentialRampToValueAtTime(bt,t1+up);v.rate=bt;
      if(n.relTo!=null){
        const t2=Math.max(t1+up+0.05,t+dur*0.6),rt=rateFor(v,n.relTo);
        rp.setValueAtTime(bt,t2);rp.exponentialRampToValueAtTime(rt,t2+Math.min(0.25,dur*0.3));v.rate=rt;
      }
    }
    if(n.vib){                                   // vibrato de ±30 cents, entra aos poucos
      const lfo=ac.createOscillator(),lg=ac.createGain();
      lfo.frequency.value=5.5;
      lg.gain.setValueAtTime(0,t);
      lg.gain.linearRampToValueAtTime(v.rate*(Math.pow(2,30/1200)-1),t+Math.min(0.3,dur*0.5));
      lfo.connect(lg);lg.connect(rp);lfo.start(t);v.lfos.push(lfo);
    }
  });
  // dedos que saem das outras cordas abafam o que estava soando
  voices.forEach((v,s)=>{if(v&&!used.has(s))damp(v,t,0.1);});
}
function metroClick(t,accent){                   // clique curto; o 1º tempo do compasso é mais agudo
  if(!ac||!metroOut)return;
  const o=ac.createOscillator(),g=ac.createGain();
  o.type='triangle';o.frequency.value=accent?1760:1100;
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(accent?0.5:0.3,t+0.002);
  g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
  o.connect(g);g.connect(metroOut);o.start(t);o.stop(t+0.06);
}
//#AUDIO-END
function trigger(i){lastPlucked=i;pluckStep(i);}

/* ---------- metrônomo ---------- */
// Uma batida a cada S.cpb unidades (= 1 tempo no BPM escolhido), compasso de 4.
// Os cliques são agendados no relógio do áudio com 100 ms de antecedência,
// para não depender da cadência irregular do requestAnimationFrame.
const METRO_AHEAD=0.1,BEATS_PER_BAR=4;
let mNext=0,mAt=0,mPos=0;                         // próxima batida (unidades) e âncora no relógio do áudio
function metroReset(){                           // grade de tempos a partir do início do trecho
  const g0=secStartT();
  mNext=g0+Math.ceil((pos-g0)/S.cpb-1e-6)*S.cpb;
  mPos=pos;mAt=ac?ac.currentTime+0.01:0;        // +10 ms: mesma folga com que as notas são agendadas
}
function metroWrap(){mAt+=(loopEnd()-mPos)/upS();mPos=loopStart();mNext=loopStart();} // repetição sem perder o compasso
function metroTick(){
  if(!ac||!playing)return;
  const g0=secStartT(),L1=loopEnd();
  while(mNext<L1-1e-6){
    const at=mAt+(mNext-mPos)/upS();
    if(at-ac.currentTime>=METRO_AHEAD)break;
    const counting=S.countIn&&mNext<g0-1e-6;     // a contagem clica mesmo com o metrônomo desligado
    if(S.metro||counting){
      const k=Math.round((mNext-g0)/S.cpb);
      metroClick(Math.max(at,ac.currentTime),((k%BEATS_PER_BAR)+BEATS_PER_BAR)%BEATS_PER_BAR===0);
    }
    mNext+=S.cpb;
  }
}

/* ---------- trechos de estudo (frases) ---------- */
let phrases=[],bars=[],sec=null,shownCount=null; // sec: {a,b,name,pa,pb} = passos e frases do trecho
const secA=()=>sec?sec.a:0;
const secB=()=>sec?sec.b:steps.length-1;
function secStartT(){return steps.length?steps[secA()].t:0;}
function secEndT(){                              // fim do trecho, fechado num tempo inteiro
  const b=secB(),s=secStartT();
  const raw=sec&&b+1<steps.length?steps[b+1].t:endT;
  return s+Math.ceil((raw-s)/S.cpb-1e-9)*S.cpb;
}
function loopStart(){return secStartT()-(S.countIn?BEATS_PER_BAR*S.cpb:0);}  // inclui 1 compasso de contagem
function loopEnd(){return secEndT()+S.rest*S.cpb;}                           // inclui o respiro
function secName(){
  if(!sec)return 'Solo inteiro';
  const n=sec.b-sec.a+1,m=bars.length?' · c. '+measureOf(steps[sec.a].gcol,bars)+'–'+measureOf(steps[sec.b].gcol,bars):'';
  return sec.name+m+' · '+n+(n===1?' nota':' notas');
}
function renderCount(n){                         // contagem antes do trecho: mostra onde a mão vai entrar
  shownCount=n;
  const g=G.dyn;g.innerHTML='';
  const {xF,yS,r,cl,ink}=G;
  steps[secA()].notes.forEach(nt=>el('circle',{cx:xF(cl(nt.fret)),cy:yS(nt.string),r:r+5,fill:'none',stroke:ink(nt.fret),'stroke-width':2.5,'stroke-dasharray':'6 5'},g));
  $('now').innerHTML='<b>'+n+'</b><span>contagem · '+secName()+'</span>';
}
function setSection(s){
  sec=s;stopAll();
  buildBoard();                                  // braço focado nas casas do trecho
  if(playing){pos=loopStart();idx=secA()-1;lastPlucked=-1;metroReset();shownCount=null;}
  else if(steps.length){lastPlucked=-1;goTo(secA());}
  renderPhrases();updateUI();
}
function renderPhrases(){
  const box=$('phr');box.innerHTML='';
  if(!steps.length)return;
  const chip=(label,title,on,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.title=title;
    b.setAttribute('aria-pressed',on?'true':'false');if(on)b.className='on';b.onclick=fn;box.appendChild(b);
  };
  chip('Tudo','Solo inteiro (todas as frases)',!sec,()=>setSection(null));
  // um clique seleciona uma frase; com uma frase selecionada, clicar em outra seleciona o intervalo entre as duas
  const one=sec&&sec.pa===sec.pb;
  phrases.forEach((p,i)=>{
    const on=!sec||(i>=sec.pa&&i<=sec.pb);
    const m=bars.length?' · compassos '+measureOf(steps[p.a].gcol,bars)+'–'+measureOf(steps[p.b].gcol,bars):'';
    const tip='Frase '+(i+1)+m+' · notas '+(p.a+1)+'–'+(p.b+1)+(one&&sec.pa!==i?' · clique para estender o trecho até aqui':'');
    chip(String(i+1),tip,on,()=>{
      if(one&&sec.pa!==i){
        const lo=Math.min(sec.pa,i),hi=Math.max(sec.pa,i);
        setSection({a:phrases[lo].a,b:phrases[hi].b,name:'Frases '+(lo+1)+'–'+(hi+1),pa:lo,pb:hi});
      }else setSection({a:p.a,b:p.b,name:'Frase '+(i+1),pa:i,pb:i});
    });
  });
}

/* ---------- reprodução ---------- */
function setPlayLabel(){$('bPlay').textContent=playing?'❚❚ Pausar':'▶ Tocar';}
function play(){
  if(!steps.length)return;
  ensureAudio();
  const a=secA(),b=secB();
  const inside=idx>a&&idx<b;                     // parado no meio do trecho: continua dali
  playing=true;lastTs=performance.now();setPlayLabel();
  if(!inside){                                   // senão, recomeça o trecho (com contagem)
    pos=loopStart();idx=a-1;lastPlucked=-1;metroReset();
    if(pos<steps[a].t-1e-9)renderCount(Math.ceil((steps[a].t-pos)/S.cpb-1e-9));
    else{idx=a;render(a);updateUI();trigger(a);}
  }else{if(lastPlucked!==idx)trigger(idx);metroReset();}
  metroTick();
  requestAnimationFrame(frame);
}
function pause(){playing=false;setPlayLabel();}
function frame(ts){
  if(!playing)return;
  pos+=Math.max(0,ts-lastTs)/1000*upS();lastTs=Math.max(ts,lastTs);  // o 1º quadro pode vir com horário anterior ao play
  const L1=loopEnd();
  if(pos>=L1){
    if(S.loop){pos=loopStart()+(pos-L1);idx=secA()-1;lastPlucked=-1;metroWrap();}
    else{pause();return;}
  }
  metroTick();
  const a=secA(),b=secB(),s0=steps[a].t;
  if(pos<s0){const n=Math.ceil((s0-pos)/S.cpb-1e-9);if(n!==shownCount)renderCount(n);}
  else{
    let k=Math.max(idx,a-1);
    while(k+1<=b&&steps[k+1].t<=pos)k++;
    if(k!==idx&&k>=a){idx=k;render(k);updateUI();trigger(k);}
  }
  requestAnimationFrame(frame);
}

/* ---------- carregar ---------- */
function load(text,ex){
  const r=parseTab(text);
  if(!r.steps.length){                           // nada lido: fica na tela de colar (e mantém a tab anterior, se houver)
    msg('Não encontrei notas. Cole a tab em ASCII com as 6 linhas (e B G D A E) por trecho, por exemplo: e|--5-7--|',true);
    return false;
  }
  pause();stopAll();
  EX=ex||null;
  if(EX){                                        // exercício: ritmo exato e graus
    setCpb(EX.cpb);S.spacing='prop';$('spacing').value='prop';
    setLabel('degree');setKey(EX.root,false);
  }else{
    if(![2,4,8].includes(S.cpb))setCpb(4);
    setLabel('fret');
  }
  steps=r.steps;idx=-1;pos=0;lastPlucked=-1;
  if(!EX){const k=detectKey(r.steps);setKey(k.pc,true);}
  bars=r.bars;sec=null;phrases=findPhrases(r.steps,r.bars,r.staveStarts);
  msg('');
  const n=steps.reduce((a,s)=>a+s.notes.length,0);
  $('tabInfo').textContent=EX?'· Exercício: '+EX.title+' · '+EX.notes:
    '· '+n+(n===1?' nota':' notas')+' · '+phrases.length+(phrases.length===1?' frase':' frases');
  if(!EX)try{localStorage.setItem('lastTab',text);}catch(e){}   // "Retomar" guarda só tabs coladas (só neste aparelho)
  showStudy();                                   // primeiro mostra: o braço mede a largura real para os textos
  layout();buildBoard();render(-1);renderPhrases();updateUI();
  return true;
}
/* Dois estados: sem tab, só a área de colar; com tab, o leitor e uma barra "Trocar". */
function lastTab(){try{return localStorage.getItem('lastTab')||'';}catch(e){return '';}}
function setCpb(v){                              // colunas por tempo (exercícios usam 6, 9 ou 12)
  S.cpb=v;const sel=$('cpb');
  if(![...sel.options].some(o=>+o.value===v)){const o=document.createElement('option');o.value=v;o.textContent=v+' (exercício)';sel.appendChild(o);}
  sel.value=String(v);
}
function setLabel(m){S.label=m;$('labelMode').value=m;$('keyBox').hidden=m!=='degree'||!!EX;}
function setKey(pc,auto){
  S.key=pc;const sel=$('keySel');
  [...sel.options].forEach((o,i)=>o.textContent=EX_NOTE_PT[i]+' ('+EX_NOTE[i]+')'+(auto&&i===pc?' · detectado':''));
  sel.value=String(pc);
}
function setMode(m){                             // abas da tela inicial
  const ex=m==='ex';
  $('mTab').setAttribute('aria-selected',String(!ex));$('mEx').setAttribute('aria-selected',String(ex));
  $('paneTab').hidden=ex;$('paneEx').hidden=!ex;
}
function exRefresh(){                            // posições conforme a escala + notas da escala
  const sc=$('exScale').value,N=exPositions(sc),sel=$('exPos'),cur=sel.value;
  sel.innerHTML='';
  for(let i=0;i<N;i++){const o=document.createElement('option');o.value=i;o.textContent=String(i+1);sel.appendChild(o);}
  const o=document.createElement('option');o.value='all';o.textContent='Todas, em sequência';sel.appendChild(o);
  sel.value=[...sel.options].some(x=>x.value===cur)?cur:'0';
  const root=+$('exRoot').value;
  $('exNotes').innerHTML='<b>'+EX_NOTE_PT[root]+' '+EX_SCALES[sc].name+':</b> '+EX_SCALES[sc].iv.map(x=>EX_NOTE[(x+root)%12]+' ('+exDegree((x+root)%12,root,sc)+')').join(' · ');
}
function showEntry(){
  pause();
  $('study').hidden=true;$('entry').hidden=false;
  $('bCancel').hidden=!steps.length;$('bCancel2').hidden=!steps.length;
  $('bResume').hidden=!!steps.length||!lastTab();
  if(window.matchMedia&&matchMedia('(pointer:fine)').matches)$('tab').focus({preventScroll:true});
}
function showStudy(){$('entry').hidden=true;$('study').hidden=false;window.scrollTo(0,0);}

/* ---------- controles ---------- */
$('bPlay').onclick=()=>playing?pause():play();
$('bRestart').onclick=()=>{pause();lastPlucked=-1;if(steps.length){goTo(secA());}};
$('bNext').onclick=()=>{ensureAudio();if(!steps.length)return;const i=Math.min(Math.max(idx+1,secA()),secB());goTo(i);trigger(i);};
$('bPrev').onclick=()=>{ensureAudio();if(!steps.length)return;const i=Math.max(Math.min(idx-1,secB()),secA());goTo(i);trigger(i);};
$('scrub').oninput=e=>{lastPlucked=-1;goTo(+e.target.value);};
$('bpm').oninput=e=>{S.bpm=+e.target.value;$('bpmv').textContent=S.bpm;metroReset();};
$('cpb').onchange=e=>{S.cpb=+e.target.value;layout();if(idx>=0)pos=steps[idx].t;metroReset();};
$('spacing').onchange=e=>{S.spacing=e.target.value;layout();if(idx>=0)pos=steps[idx].t;metroReset();};
$('sd1mode').onchange=e=>{
  S.sd1=e.target.value;
  if(ac&&S.timbre==='sd1'){stopAll();ensureAudio();}
  if(!playing&&idx>=0&&S.sound&&S.timbre==='sd1')trigger(idx);
};
$('countin').onchange=e=>{S.countIn=e.target.checked;if(S.countIn)ensureAudio();metroReset();};
$('rest').onchange=e=>{S.rest=+e.target.value;};
$('metro').onchange=e=>{S.metro=e.target.checked;if(S.metro){ensureAudio();metroReset();}};
$('range').onchange=e=>{S.range=e.target.value;buildBoard();render(idx);};
$('ghost').onchange=e=>{S.ghost=e.target.checked;buildBoard();render(idx);};
$('loop').onchange=e=>{S.loop=e.target.checked;};
$('sound').onchange=e=>{S.sound=e.target.checked;if(S.sound)ensureAudio();else stopAll();};
$('timbre').onchange=e=>{
  S.timbre=e.target.value;
  $('sd1box').hidden=S.timbre!=='sd1';
  if(ac){stopAll();BUF.clear();ensureAudio();}
  if(!playing&&idx>=0&&S.sound)trigger(idx);   // toca a nota atual para comparar o timbre
};
$('bLoad').onclick=()=>load($('tab').value);

/* ---------- alça para mudar a altura da caixa da tablatura ---------- */
(function(){
  const ta=$('tab'),gr=$('tabGrip'),MIN=160,max=()=>Math.max(MIN,Math.round(window.innerHeight*2));
  const setH=px=>{
    const v=Math.min(max(),Math.max(MIN,Math.round(px)));
    ta.style.height=v+'px';gr.setAttribute('aria-valuenow',v);
    try{localStorage.setItem('tabHeight',v);}catch(e){}   // lembra a altura neste aparelho
  };
  try{const v=+localStorage.getItem('tabHeight');if(v)setH(v);}catch(e){}
  let y0=0,h0=0;
  gr.addEventListener('pointerdown',e=>{
    e.preventDefault();y0=e.clientY;h0=ta.getBoundingClientRect().height;
    gr.setPointerCapture(e.pointerId);gr.classList.add('drag');
  });
  gr.addEventListener('pointermove',e=>{if(gr.classList.contains('drag'))setH(h0+e.clientY-y0);});
  const end=e=>{if(gr.classList.contains('drag')&&e.type==='pointerup')setH(h0+e.clientY-y0);   // arraste rápido: vale a posição final
    gr.classList.remove('drag');try{gr.releasePointerCapture(e.pointerId);}catch(_){}};
  gr.addEventListener('pointerup',end);gr.addEventListener('pointercancel',end);
  gr.addEventListener('keydown',e=>{                   // teclado: setas mudam a altura
    const h=ta.getBoundingClientRect().height;
    if(e.key==='ArrowDown'){e.preventDefault();setH(h+40);}
    else if(e.key==='ArrowUp'){e.preventDefault();setH(h-40);}
  });
  gr.addEventListener('dblclick',()=>setH(ta.scrollHeight+4)); // duplo clique: cabe a tab inteira
})();
$('bDemo').onclick=()=>{const d=$('demoTab').textContent.trim();$('tab').value=d;load(d);};
$('bResume').onclick=()=>{const t=lastTab();$('tab').value=t;load(t);};
$('bCancel').onclick=showStudy;
$('bSwap').onclick=()=>{showEntry();setMode(EX?'ex':'tab');};
$('bCancel2').onclick=showStudy;
$('mTab').onclick=()=>setMode('tab');
$('mEx').onclick=()=>setMode('ex');
(function(){                                     // preenche os selects de tom
  const r=$('exRoot'),k=$('keySel');
  EX_NOTE_PT.forEach((nm,i)=>{
    const a=document.createElement('option');a.value=i;a.textContent=nm+' ('+EX_NOTE[i]+')';r.appendChild(a);
    const b=document.createElement('option');b.value=i;b.textContent=nm+' ('+EX_NOTE[i]+')';k.appendChild(b);
  });
  r.value='9';
})();
$('exRoot').onchange=exRefresh;$('exScale').onchange=exRefresh;
$('bGen').onclick=()=>{
  const p=$('exPos').value;
  const ex=makeExercise({root:+$('exRoot').value,scale:$('exScale').value,pos:p==='all'?'all':+p,
    pattern:$('exPat').value,npb:+$('exRhy').value,reps:+$('exReps').value});
  $('tab').value=ex.text;load(ex.text,ex);
};
$('labelMode').onchange=e=>{setLabel(e.target.value);buildBoard();render(idx);};
$('keySel').onchange=e=>{S.key=+e.target.value;buildBoard();render(idx);};
$('tab').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();load($('tab').value);}});
$('file').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{$('tab').value=String(rd.result);load($('tab').value);};
  rd.readAsText(f);
};
document.addEventListener('keydown',e=>{
  if($('study').hidden)return;                   // atalhos do leitor só com uma tab carregada
  const tg=(e.target.tagName||'').toLowerCase();
  if(tg==='textarea'||tg==='select'||(tg==='input'&&e.target.type!=='range'&&e.target.type!=='checkbox'))return;
  if(e.code==='Space'){e.preventDefault();$('bPlay').click();}
  else if(e.code==='ArrowRight'){$('bNext').click();}
  else if(e.code==='ArrowLeft'){$('bPrev').click();}
  else if(e.key==='Escape'&&sec){setSection(null);}
});

let rsz=0,lastW=0;
window.addEventListener('resize',()=>{clearTimeout(rsz);rsz=setTimeout(()=>{if(board.clientWidth!==lastW){lastW=board.clientWidth;buildBoard();render(idx);}},150);});
exRefresh();
showEntry();                                     // abre na tela de colar
})();
</script>
</body>
</html>
```

## Roadmap e próximos passos

A ordem abaixo vai do que reduz o risco da v1 ao que amplia o produto. Os três primeiros itens não exigem recurso novo.

1. **Testar com a tab real de "Time"** (Pink Floyd) e corrigir o que aparecer no parser e no tempo. É o teste que o usuário pediu e que ainda não foi feito.
2. **Testar áudio e reprodução contínua** em navegador real, no celular (inclusive Safari/iOS) e no computador.
3. **Loops de estudo**: fase 1 feita (frases automáticas, seleção por intervalo, contagem, respiro, braço focado). Falta a fase 2 (velocidade progressiva: começar em ~60% do BPM e subir 5% a cada N voltas) e a fase 3 (encadear frases cumulativo / de trás para frente, e progresso "aprendendo / quase / dominada" salvo por tab).
4. **Destacar a posição na tab de texto** enquanto toca, para ligar a animação à tablatura original.
5. **Afinação configurável e capotraste** (Drop D, meio tom abaixo), usada no áudio e nos nomes das notas.
6. **Graus da escala** dentro dos círculos: feito (Ajustes → Dentro das notas; tom detectado nas tabs; exercícios já vêm em grau).
7. **Mão com dedilhado**, como no vídeo da fretLIVE: atribuir um dedo a cada nota (heurística de um dedo por casa dentro de uma janela de 4 casas) e desenhar a mão sobre o braço.
8. **Ritmo real**: ler uma linha de durações acima da tab ASCII e, depois, aceitar Guitar Pro (.gp5/.gp7), que traz a duração de cada nota. A biblioteca alphaTab é a candidata.
9. **Salvar e compartilhar**: guardar tabs entre sessões, exportar vídeo ou GIF da animação.
10. **Organização do código**: separar parser, braço e áudio em módulos e criar testes automáticos do parser, assim que o arquivo único passar de umas 800 linhas.

**Perguntas em aberto**

- A tab real de "Time" está em ASCII ou em Guitar Pro? Isso decide se o item 8 sobe na fila.
- O uso principal será no celular ou no computador? Muda o peso dos itens 2 e 3.

## Como continuar no Claude Code

O projeto é um arquivo só, sem build, então dá para retomar em minutos: salve o código como `index.html`, abra no navegador e peça ao Claude Code o próximo item do roadmap.

1. Crie uma pasta (por exemplo `tabreader/`) e salve o código como `index.html`. A cópia exata está no doc `leitor-tab.html` do projeto TabReader no claude.ai; a seção "Código completo" deste documento traz o mesmo código.
2. Abra o arquivo direto no navegador. Para testar no celular, rode `python3 -m http.server 8000` na pasta e acesse pelo IP do computador.
3. Salve o bloco abaixo como `CLAUDE.md` na raiz, para o Claude Code já entrar com o contexto.
4. Use os dois comandos de teste mais abaixo antes de mexer no parser ou no visual.

**`CLAUDE.md` sugerido**

```markdown
# TabReader — leitor de tablatura animado

Página única (`index.html`, HTML + CSS + JS puros, sem build). Lê tab de guitarra em ASCII e anima a nota atual no braço (SVG), corda por corda, casa por casa, no estilo fretLIVE. Não é um "Guitar Hero": o braço é fixo.

## Regras
- Um arquivo só, sem dependências externas, até passar de ~800 linhas.
- O parser fica entre `//#PARSER-START` e `//#PARSER-END` e deve continuar testável no Node (sem DOM).
- Layout pensado para celular (viewBox do braço com largura 720). Botões com pelo menos 44 px.
- Textos da interface em português do Brasil.
- Não commitar tablaturas protegidas por direitos autorais; testar com tabs próprias ou coladas só localmente.

## Modelo de dados
Nota:  { col, gcol, string (0 = e agudo .. 5 = E grave), fret, tech (null|'h'|'p'|'s'), from, bendTo, relTo, vib }
Passo: { gcol, notes[], t }   // t em unidades de coluna; layout() calcula

## Como testar
- Parser: extrair o trecho entre os marcadores e rodar no Node.
- Visual: Chrome headless com --window-size=390,900 e screenshot.

## Estado
v1 funcional. Falta testar com a tab real de "Time" (Pink Floyd), o áudio e a reprodução contínua em navegador real.
```

**Mapa do código**

| Função | Papel |
| --- | --- |
| `isTabLine`, `tokenize`, `parseTab` | Parser: texto da tab para lista de passos |
| `layout()` | Calcula o `t` de cada passo e o `endT` |
| `buildBoard()` | Desenha a camada estática do braço e define a geometria em `G` |
| `render(i)` | Desenha a camada dinâmica do passo `i` e o painel de texto |
| `goTo(i)`, `updateUI()` | Navegação manual, barra de posição e contador |
| `play()`, `pause()`, `frame()` | Reprodução com `requestAnimationFrame` |
| `makeExercise()`, `exPosition()`, `exPattern()`, `exWriteTab()`, `exDegree()` | Gerador de exercícios (bloco `//#EXERCISE-START…END`) |
| `noteLabel()`, `detectKey()`, `setMode()`, `exRefresh()`, `setLabel()`, `setKey()`, `setCpb()` | Rótulos das notas, tom provável, abas da tela inicial e formulário |
| `findPhrases()`, `measureOf()` | Frases automáticas e número do compasso (no bloco do parser) |
| `secA/secB`, `loopStart()`, `loopEnd()`, `setSection()`, `renderPhrases()`, `renderCount()` | Trecho de estudo, contagem, respiro e interface dos blocos |
| `metroReset()`, `metroWrap()`, `metroTick()`, `metroClick()` | Metrônomo agendado no relógio do áudio |
| `stringBuffer()`, `buildChain()`, `ensureAudio()` | Áudio: corda Karplus-Strong, cadeia de timbre, contexto |
| `pluckStep(i)`, `newVoice()`, `damp()`, `trigger(i)` | Áudio: vozes por corda, legato, bend, vibrato, abafamento |
| `load(text)` | Parseia, calcula o tempo, monta o braço e mostra a mensagem de status |

**Comandos de teste**

```bash
# Parser no Node: extrai o trecho entre os marcadores e roda numa tab local
python3 - <<'EOF'
h = open('index.html', encoding='utf-8').read()
p = h.split('//#PARSER-START')[1].split('//#PARSER-END')[0]
open('/tmp/parser.js', 'w').write(p + '\nmodule.exports = {parseTab, isTabLine, tokenize};')
EOF
node -e "const {parseTab}=require('/tmp/parser.js'); const r=parseTab(require('fs').readFileSync('minha-tab.txt','utf8')); console.log(r.staves,'trechos',r.steps.length,'passos')"

# Visual: screenshot em tela de celular
google-chrome --headless=new --no-sandbox --window-size=390,900 --virtual-time-budget=3000 --screenshot=out.png file://$PWD/index.html
```

Para ver um passo específico no screenshot, injete antes do `</body>` um script que clique no botão `bNext` n vezes depois do evento `load`, como foi feito nos testes desta conversa.
