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
- **Um botão cheio por tela.** As demais ações ficam leves (lilás claro, sem borda, 40px).

## Etapas publicadas

| Etapa | Commit | O que mudou | Antes → depois |
|---|---|---|---|
| 1. Topo enxuto | `64c6583` | IA e avisos viram botões quadrados só com ícone; o número de avisos vira uma bolinha no sino. No culto, o `‹` do topo volta para a Agenda (sai o logo e a linha "‹ Agenda"). `churchNavigation()` em `experience.js` marca o topo com `.in-service`. | Título com 69–93px e cortado ("IEB Int…", "Domin…") → 123–147px, inteiro em todas as telas |
| 2. Tela de Ministérios | `5fcbb9f` | Ordem: saudação → próxima escala → avisos → **ministérios** → devocional → instalar o app. Ministérios em lista de linhas (antes eram quadrados de 166px). O cartão de avisos perde a frase de explicação. | Ministérios começavam a 1.316px → 602px; cada um ocupava 166px → 66px |
| 3. Listas compactas | `dabb640` | Músicas e Agenda com linhas mais baixas. Topos dessas telas mais baixos; sai a frase "Seus próximos compromissos no louvor." | Música 80px → 59px (4 → 6 na primeira tela); culto 101px → 65px (3 → 4) |
| 4. Tela do culto | `50c143e` | Sai o cabeçalho que repetia nome e data. Ordem atual: tema pastoral → resumo → **roupa** → **repertório** → revisão → equipe. Cada música numa linha; "Remover do culto" vira `×` (continua pedindo confirmação). O cartão de revisão passa a se chamar "Revisão do repertório" (`team-flow.js`). | Repertório começava a 427px → 78px; música 132–174px → 58–102px (2 → 5 na primeira tela) |
| 5. Botões com hierarquia | `2149fc7` | Um botão cheio por tela; secundários largos viram botões leves (lilás claro, sem borda, 40px). "Continuar leitura" deixa de competir com "Ver meu culto e cifras". No culto, "＋ Adicionar música" e "Baixar repertório" lado a lado. Só dentro das telas (`.page`); janelas de login e conta não mudam. | Secundários: caixas de 48px com borda, mesmo peso dos cartões → 40px leves; Ministérios tinha 2 botões cheios → 1 |

## Em andamento

Nenhuma etapa em andamento. As 5 etapas do plano inicial foram publicadas em 27/11/2026.

## Pendências registradas

- **Versão exibida:** o app mostra sempre "3.97". A publicação automática não troca esse número; o que identifica
  a versão é o commit, em `deployment.json` no site.
- **Arquivo sem uso:** `app/vendor/firebase-firestore-compat.js` (341 KB) não é carregado por nenhuma página.
- **Token de publicação:** a credencial do Cloudflare usada pelo GitHub vence em 26/11/2027.

## Outras melhorias publicadas

- **Ajuste 43 (cifra), commit `ae6fa4f`:** refeito sobre o código atual em `app/cifra-import.js`.
  - "Abrir no Cifra Club" e "Buscar no YouTube ↗" usam o nome e o artista digitados.
  - Colar a cifra num campo vazio preenche nome, artista e tom vazios a partir do topo do Cifra Club.
  - **Cuidado:** a linha "Tom:" precisa continuar no texto, porque a checagem de tom (`cifra-tone.js`) depende
    dela. O capotraste é lido por `cifraSyncSource`.

- **Células, commit `ac7b141`:**
  - terça sem lição vira uma linha, com a data à esquerda e "Enviar PDFs" à direita: de 132px para 66px por terça,
    com 7 datas na primeira tela em vez de 3;
  - terças que já têm lição não mudam;
  - sai o "IEB Interlagos" repetido no topo.

  Só abaixo de 700px.

## Computador

- **Etapa 1, commit `637f87e`:** antes tudo se esticava a ~1.300px de largura (linhas, cartões e botões de ponta a
  ponta) e a barra de baixo atravessava a tela. Agora, a partir de 1000px:
  - o conteúdo fica numa coluna centralizada de até 760px;
  - o topo acompanha essa largura;
  - a barra de baixo é um bloco de 560px centralizado.

  O celular não muda.
- **Etapa 2, commit `7d560c0`:** culto em duas colunas, a partir de 1100px.
  - O repertório fica à esquerda; resumo, roupa, revisão, equipe e demais seções ficam à direita.
  - Cada música ocupa uma linha de 60px (antes 132px), com o "Remover do culto" virando ×. A remoção continua
    pedindo confirmação.
  - A barra "Entrar no Palco" fica centralizada.
  - A tela do culto caiu de ~2.160px para ~1.200px.

  Entre 1000 e 1100px o culto continua na coluna única.

## Decisões anteriores (contexto)

- **Confirmação de presença:** foi desligada durante a fase de teste (chave `PRESENCE_ON` em `index.html`).
  Confira o código atual antes de supor que continua assim.
- **Ministério Pastoral:** só os e-mails da lista de pastores alteram o tema do culto. A lista existe no app e no
  `_worker.js` e as duas precisam ser iguais. Neste repositório os e-mails reais são trocados por exemplos; os
  verdadeiros entram na publicação.

## Correções de integração — 27/11/2026

- O botão de colar usa `cifraApplyPaste` também na implementação final de `review.js`, preservando confirmação de substituição e campos já preenchidos. Coberto por `scripts/test-smart-paste.cjs`.
- No celular, a paleta de roupa fica imediatamente após o resumo e antes do repertório. O cartão foi compactado sem ocultar nomes das cores nem orientações. O layout do computador permanece em duas colunas.
