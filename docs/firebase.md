# Firebase no TabReader — passo a passo

Este guia leva você do zero até o login funcionando: criar o projeto, ligar o login por **e-mail e senha** e por **Google**, criar o banco onde as tabs ficam salvas e proteger os dados. Leva uns **15 a 20 minutos**. Não precisa saber programar: é tudo clicando no site do Firebase.

> **Menu novo do console (2026):** a barra da esquerda tem "Visão geral do projeto", "Configurações", "Atalhos do projeto" e **Categorias dos produtos** ("Bancos de dados e armazenamento", "Segurança", "Hospedagem e sem servidor"...). Onde o guia diz **Criação / Build**, procure o produto nessas categorias.
>
> **Ignore o App Hosting** e qualquer botão "Fazer upgrade do projeto": eles pedem o plano pago (Blaze) e o TabReader não usa. O plano certo é o **Spark** (gratuito), que aparece no canto inferior esquerdo.

> Os nomes dos botões podem variar um pouco (o Firebase às vezes aparece em inglês ou muda o texto). Quando houver duas versões comuns, coloco as duas: **Português / English**.

## O que você vai precisar

- Uma **conta Google** (a mesma do Gmail serve). Ela vai ser a dona do projeto.
- O endereço do site: **`joaovitormarcili0.github.io`** (você vai usar na etapa 4).
- Este repositório aberto, porque na etapa 6 você copia o conteúdo do arquivo **`firestore.rules`**.

## Como as peças se encaixam

| Peça do Firebase | Para que serve no TabReader |
| --- | --- |
| **Authentication** | Guarda as contas: e-mail e senha, ou "Entrar com Google". Também manda o e-mail de "esqueci minha senha" |
| **Cloud Firestore** | O banco de dados. Cada pessoa tem a sua pasta `usuarios/{id da pessoa}` com as tabs, o progresso e as preferências |
| **Regras do Firestore** | A "fechadura": cada pessoa só abre a própria pasta. Sem elas, o banco fica fechado para todo mundo |
| **Configuração do app da Web** (`firebaseConfig`) | Um pequeno texto que diz ao TabReader qual é o seu projeto. **Não é secreto**: quem protege os dados são as regras |

---

## Etapa 1 — Criar o projeto

1. Abra **https://console.firebase.google.com** e entre com a sua conta Google.
2. Clique em **Criar um projeto** / **Create a project** (às vezes aparece como **Adicionar projeto** / **Add project**).
3. **Nome do projeto**: digite `TabReader`. O Firebase cria um identificador parecido com `tabreader-1a2b3` logo abaixo — tudo bem se vier com números no fim. Clique em **Continuar** / **Continue**.
4. Se aparecer uma tela sobre **Gemini no Firebase** ou termos de uso, leia, marque o que for obrigatório e continue.
5. **Google Analytics**: **desative** a chave (o TabReader não usa). Clique em **Criar projeto** / **Create project**.
6. Espere uns segundos até aparecer "Seu novo projeto está pronto" e clique em **Continuar** / **Continue**. Você cai na página inicial do projeto.

✅ Confira: no topo da página aparece o nome **TabReader**.

## Etapa 2 — Registrar o app da Web (e pegar a configuração)

1. No menu da esquerda, clique em **Visão geral do projeto**. Perto do topo, clique em **+ Adicionar app** (ou na frase "Comece adicionando o Firebase ao seu app") e escolha o ícone **`</>`** (**Web**).
   - Se não achar: clique na **engrenagem ⚙** ao lado de "Visão geral do projeto" → **Configurações do projeto** / **Project settings** → role até **Seus apps** / **Your apps** → ícone **`</>`**.
2. **Apelido do app**: `TabReader web`.
3. **NÃO** marque "Configurar também o Firebase Hosting". O site continua no GitHub Pages.
4. Clique em **Registrar app** / **Register app**.
5. Vai aparecer um bloco de código. Procure a parte que começa com `const firebaseConfig = {` e vai até o `};`. Ela tem esta cara (os valores serão os seus):

   ```js
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "tabreader-1a2b3.firebaseapp.com",
     projectId: "tabreader-1a2b3",
     storageBucket: "tabreader-1a2b3.firebasestorage.app",
     messagingSenderId: "123456789012",
     appId: "1:123456789012:web:abc123..."
   };
   ```

6. **Copie esse bloco** e guarde (num bloco de notas, por exemplo). Você vai me mandar na etapa 8.
7. Clique em **Continuar no console** / **Continue to console**. Não precisa instalar nada que a página sugerir (`npm install firebase` etc.): o TabReader já carrega o Firebase sozinho.

> Perdeu a configuração? Engrenagem ⚙ → **Configurações do projeto** → **Seus apps** → app `TabReader web` → em "Configuração e instalação do SDK" escolha **Config** e copie de novo.

## Etapa 3 — Ligar o login (e-mail/senha e Google)

1. No menu da esquerda, clique em **Authentication** (fica em **Atalhos do projeto** ou em **Segurança** → **Authentication**; no menu antigo, **Criação** / **Build** → **Authentication**).
2. Clique em **Vamos começar** / **Get started**.
3. Na aba **Método de login** / **Sign-in method**, em "Provedores nativos", clique em **E-mail/senha** / **Email/Password**.
   - Ative a **primeira** chave (**E-mail/senha**).
   - Deixe **desligada** a segunda ("Link do e-mail — login sem senha").
   - Clique em **Salvar** / **Save**.
4. Ainda em **Método de login**, clique em **Adicionar novo provedor** / **Add new provider** → **Google**.
   - Ative a chave **Ativar** / **Enable**.
   - **Nome público do projeto**: `TabReader` (é o que aparece na janela do Google).
   - **E-mail de suporte do projeto**: escolha o seu e-mail.
   - Clique em **Salvar** / **Save**.

✅ Confira: na lista de provedores aparecem **E-mail/senha** e **Google**, os dois como **Ativado** / **Enabled**.

## Etapa 4 — Autorizar os endereços do site

O Firebase só aceita login vindo de endereços que você autoriza.

1. Ainda em **Authentication**, abra a aba **Configurações** / **Settings** → **Domínios autorizados** / **Authorized domains**.
2. Confira que **`localhost`** já está na lista (é onde eu testo no seu computador). Se não estiver, adicione.
3. Clique em **Adicionar domínio** / **Add domain** e digite exatamente:

   ```
   joaovitormarcili0.github.io
   ```

   Só o domínio: **sem** `https://` e **sem** `/TabReader` no fim. Clique em **Adicionar** / **Add**.

✅ Confira: a lista tem `localhost`, `joaovitormarcili0.github.io` e dois endereços do próprio Firebase (`...firebaseapp.com` e `...web.app`).

## Etapa 5 — Criar o banco de dados (Cloud Firestore)

1. No menu da esquerda: **Bancos de dados e armazenamento** → **Firestore** (no menu antigo, **Criação** / **Build** → **Firestore Database**).
2. Clique em **Criar banco de dados** / **Create database**.
3. **ID do banco**: deixe **`(default)`**.
4. **Local** / **Location**: escolha **`southamerica-east1 (São Paulo)`**. ⚠️ Isso **não pode ser mudado depois**; São Paulo deixa o app mais rápido para quem está no Brasil.
5. Clique em **Avançar** / **Next**.
6. **Regras de segurança**: escolha **Iniciar no modo de produção** / **Start in production mode** (banco fechado para todo mundo; na próxima etapa abrimos só o necessário). Clique em **Criar** / **Create**.

✅ Confira: abre a aba **Dados** / **Data**, vazia.

> Se o Firebase pedir para escolher uma **edição** (Standard / Enterprise), escolha **Standard**.

## Etapa 6 — Publicar as regras de segurança

As regras dizem: "cada pessoa só lê e escreve a própria pasta; ninguém mais".

1. Ainda em **Firestore Database**, abra a aba **Regras** / **Rules**.
2. **Apague todo** o texto que está no editor.
3. Abra o arquivo **`firestore.rules`** deste repositório (na raiz do projeto), copie **todo** o conteúdo e cole no editor.
4. Clique em **Publicar** / **Publish**.

✅ Confira: aparece a data e hora da publicação no topo do editor, sem mensagens de erro em vermelho.

## Etapa 7 — (Opcional) E-mail de "esqueci minha senha" em português

1. **Authentication** → aba **Modelos** / **Templates**.
2. Clique em **Redefinição de senha** / **Password reset** → ícone de lápis.
3. No fim da página, em **Idioma do modelo** / **Template language**, escolha **Português (Brasil)**.
4. Em **Nome do remetente**, coloque `TabReader`. Clique em **Salvar**.

(O TabReader já pede ao Firebase para usar o idioma do aparelho da pessoa; este passo garante o português.)

## Etapa 8 — Ligar o TabReader ao seu projeto

Escolha **um** dos caminhos:

- **Mais fácil:** cole aqui no chat o bloco `firebaseConfig` que você copiou na etapa 2. Eu coloco no arquivo certo e testo tudo.
- **Você mesmo:** abra `js/firebase-config.js`, troque a linha

  ```js
  export const FIREBASE_CONFIG=null;
  ```

  por

  ```js
  export const FIREBASE_CONFIG={
    apiKey:"…",
    authDomain:"…",
    projectId:"…",
    storageBucket:"…",
    messagingSenderId:"…",
    appId:"…"
  };
  ```

  usando os seus valores, e salve.

> **É seguro deixar a configuração no código?** Sim. Esses valores só identificam o projeto (o próprio Firebase os coloca no código de todos os sites). Quem impede que alguém leia as tabs dos outros são as regras da etapa 6.

## Etapa 9 — Conferir se deu certo

1. Abra o TabReader (`http://localhost:8765/` no seu computador ou o site no GitHub Pages, depois de publicado).
2. A tela de entrar **não** deve mais mostrar o aviso amarelo "Firebase ainda não configurado".
3. Em **Criar conta**, crie uma conta com um e-mail seu e uma senha de 6+ caracteres.
4. No console do Firebase: **Authentication** → aba **Usuários** / **Users** → a conta nova aparece.
5. No TabReader, crie uma tab (**+ Nova tab** → colar → **Salvar e abrir**).
6. No console: **Firestore Database** → **Dados** → `usuarios` → (um código longo, que é o id da sua conta) → `tabs` → a tab aparece lá, com nome e texto.
7. Teste também **Entrar com Google** e **Esqueci minha senha** (o e-mail chega em alguns minutos; olhe o spam).
8. Abra o TabReader em outro aparelho, entre com a mesma conta e veja a tab aparecer.

## Problemas comuns

| Mensagem no TabReader | O que fazer |
| --- | --- |
| "Este endereço não está autorizado no Firebase" | Etapa 4: adicione o domínio que aparece na barra do navegador (sem `https://`) |
| "Este método de login não está ativado no Firebase" | Etapa 3: confira se **E-mail/senha** e **Google** estão **Ativado** |
| "Não foi possível carregar suas tabs" / nada salva | Etapa 6: as regras não foram publicadas ou foram coladas pela metade. Cole o arquivo inteiro de novo e publique |
| A janela do Google abre e fecha / é bloqueada | Libere pop-ups para o site no navegador; no celular, o TabReader tenta pelo redirecionamento |
| "Firebase ainda não configurado" | Etapa 8: a configuração ainda não foi colada em `js/firebase-config.js` |
| "Muitas tentativas" | O Firebase bloqueia por alguns minutos depois de várias senhas erradas. Espere ou use "Esqueci minha senha" |

## Custos e limites

O projeto fica no plano **Spark (gratuito)**, sem cartão de crédito. Para o tamanho do TabReader, sobra: o Firestore gratuito tem limites diários de leituras e gravações na casa das dezenas de milhares e cerca de 1 GB de armazenamento; uma tab tem poucos KB. Os números exatos estão em **https://firebase.google.com/pricing**. Se um dia chegar perto do limite, o Firebase avisa no console — nada é cobrado no plano Spark.

## Privacidade

- O **e-mail e o nome** das pessoas ficam no Firebase Authentication (Google). A senha não fica visível nem para você.
- As **tabs** ficam em `usuarios/{id}/tabs`, privadas: nem outro usuário nem o público consegue ler.
- Para apagar a conta de alguém: **Authentication → Usuários → ⋮ → Excluir conta**, e no Firestore apague a pasta `usuarios/{id}`.
