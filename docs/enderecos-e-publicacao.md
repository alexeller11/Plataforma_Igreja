# Endereços da IEBI

- Principal: https://iebi.pages.dev/
- Devocional público: https://iebi.pages.dev/#/devocionais/juventude
- Compatibilidade: https://ministeriolouvor.pages.dev/ permanece ativo, com rotas, parâmetros e links antigos.

Os dois endereços compartilham o mesmo Firebase Authentication e a mesma base D1/KV existente. O projeto `iebi` serve os arquivos estáticos e encaminha apenas `/api/*` ao backend `ministeriolouvor`; não possui cópia dos dados nem de segredos. O proxy aceita gravações somente da própria origem, mantém a autenticação do backend e não segue redirecionamentos externos.

**Não excluir o projeto ministeriolouvor:** ele continua hospedando o backend, bindings, segredos, áudios, anexos e endpoints do backup na nuvem. Não há redirecionamento forçado dos usuários antigos: isso preserva suas sessões, instalação, caches e progresso local. O domínio antigo e o novo continuam na lista de domínios autorizados do Firebase. As contas e permissões são as mesmas; no novo domínio é necessário entrar uma vez.

Sessões e dados locais pertencem a cada origem. Para levar conclusões feitas sem login no endereço antigo, entre na conta pelo endereço antigo e aguarde a transferência ser confirmada antes de usar a conta no novo. Não apague os dados do navegador ou remova o atalho antigo antes de salvar o que precisa. Preparação offline e autorização de notificações precisam ser feitas no novo endereço se a pessoa decidir migrar o atalho.

O workflow `deploy.yml` publica os dois projetos sequencialmente, a partir do mesmo commit, e verifica frontend, backend, autenticação exigida e versão do cache em ambos. O pacote novo é gerado por `.github/scripts/build-iebi.mjs`; as regras estão em `hosting/iebi-proxy.js`. Pacotes e configurações não são guardados em artefatos nem no repositório. Nenhum plano pago foi ativado.

Os workflows manuais `setup-iebi.yml` e `publish-iebi.yml` existem para reserva/verificação inicial. A atualização normal é o push em `main`, pelo workflow `deploy.yml`. Restaurar uma versão exige publicar o commit anterior em ambos; os dados permanecem no backend compartilhado e não devem ser restaurados junto com o frontend.
