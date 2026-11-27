# Melhorias de disposição (layout no celular)

Registro das mudanças de disposição feitas a partir de 27/11/2026, com o porquê de cada uma.
Quem for mexer nessas telas (pessoa ou IA): leia antes, para não desfazer sem querer.

## Como trabalhamos

1. Cada mudança é medida no celular (375×812), com uma conta real, **antes** de mexer.
2. Uma prévia é aplicada só na aba do navegador e mostrada ao responsável (Alex) com antes e depois.
3. Com aprovação, a mudança vai para um branch `ui/...`, os testes de `scripts/` rodam, e só então entra na `main`.
   Lembrete: **todo commit na `main` publica o site sozinho** (`.github/workflows/deploy.yml`).
4. Depois da publicação, a tela é conferida de novo no site.

Princípio: **melhorar o que existe, em passos pequenos**. Nada de redesenho completo e nenhuma função removida.
As mudanças de CSS ficam no fim de `app/experience.css`, cada bloco com o comentário `Etapa N (disposição)`,
e valem só abaixo de 700px de largura. No computador a aparência não muda.

## Regras que valem para o app todo (celular)

- **Topo:** `‹` para voltar, título com o contexto embaixo e ações só com ícone (assistente, conta, avisos).
  O título não pode ficar cortado.
- **Nada repetido logo abaixo do topo:** se o topo já mostra o nome ou a data, a página não repete.
- **O principal primeiro:** o que a pessoa veio fazer aparece sem rolar. Exemplos: a próxima escala e os
  ministérios; no culto, o repertório.
- **Listas compactas:** uma linha por item, com cerca de 60px. Botões de toque com no mínimo 38px.
- **Um botão cheio por tela** (etapa 5, em andamento). As demais ações ficam leves.

## Etapas publicadas

| Etapa | Commit | O que mudou | Antes → depois |
|---|---|---|---|
| 1. Topo enxuto | `64c6583` | IA e avisos viram botões quadrados só com ícone; o número de avisos vira uma bolinha no sino. No culto, o `‹` do topo volta para a Agenda (sai o logo e a linha "‹ Agenda"). `churchNavigation()` em `experience.js` marca o topo com `.in-service`. | Título com 69–93px e cortado ("IEB Int…", "Domin…") → 123–147px, inteiro em todas as telas |
| 2. Tela de Ministérios | `5fcbb9f` | Ordem: saudação → próxima escala → avisos → **ministérios** → devocional → instalar o app. Ministérios em lista de linhas (antes eram quadrados de 166px). O cartão de avisos perde a frase de explicação. | Ministérios começavam a 1.316px → 602px; cada um ocupava 166px → 66px |
| 3. Listas compactas | `dabb640` | Músicas e Agenda com linhas mais baixas. Topos dessas telas mais baixos; sai a frase "Seus próximos compromissos no louvor." | Música 80px → 59px (4 → 6 na primeira tela); culto 101px → 65px (3 → 4) |
| 4. Tela do culto | `50c143e` | Sai o cabeçalho que repetia nome e data. Ordem: tema pastoral → resumo → **repertório** → revisão → roupa → equipe. Cada música numa linha; "Remover do culto" vira `×` (continua pedindo confirmação). O cartão de revisão passa a se chamar "Revisão do repertório" (`team-flow.js`). | Repertório começava a 427px → 78px; música 132–174px → 58–102px (2 → 5 na primeira tela) |

## Em andamento

**Etapa 5. Botões com hierarquia.** Por enquanto só em prévia, não publicada.

- **Regra:** um botão cheio por tela. Os secundários largos e com borda passam a botões leves, com fundo lilás
  bem claro, sem borda e 40px de altura.
- **Exemplos:** "Ver meu desafio do dia", "Abrir central de avisos", "Ver culto da noite" e
  "Copiar texto para projeção".
- **Ministérios:** "Continuar leitura" deixa de competir com "Ver meu culto e cifras".
- **Culto:** "＋ Adicionar música" e "Baixar repertório" ficam lado a lado.
- **Escopo:** só dentro das telas (`.page`). Janelas de login e conta não mudam.

## Pendências registradas

- **Células:** cada data mostra um botão "Enviar PDFs" grande, visível só para quem envia as lições. Merece um
  ajuste à parte.
- **Cifra, o "ajuste 43" da cópia antiga:** existia só na pasta local antiga (v3.64) e não está neste repositório.
  - A busca no Cifra Club e no YouTube usava o nome e o artista digitados no editor.
  - Ao colar uma cifra, o app preenchia sozinho nome, artista, tom e capo.

  Precisa ser refeito aqui, se ainda for desejado.
- **Versão exibida:** o app mostra sempre "3.97". A publicação automática não troca esse número; o que identifica
  a versão é o commit, em `deployment.json` no site.
- **Arquivo sem uso:** `app/vendor/firebase-firestore-compat.js` (341 KB) não é carregado por nenhuma página.
- **Token de publicação:** a credencial do Cloudflare usada pelo GitHub vence em 26/11/2027.

## Decisões anteriores (contexto)

- **Confirmação de presença:** foi desligada durante a fase de teste (chave `PRESENCE_ON` em `index.html`).
  Confira o código atual antes de supor que continua assim.
- **Ministério Pastoral:** só os e-mails da lista de pastores alteram o tema do culto. A lista existe no app e no
  `_worker.js` e as duas precisam ser iguais. Neste repositório os e-mails reais são trocados por exemplos; os
  verdadeiros entram na publicação.
