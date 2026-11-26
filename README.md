# IEBI — Ecossistema de ministérios

Código da versão 3.97, preservado em repositório privado. Frontend mobile, Cloudflare Pages/Workers e D1, com Firebase Authentication.

## Privacidade

Esta é uma cópia sanitizada: não contém cadastros, backups, áudios, senhas, tokens ou credenciais de produção. E-mails, UID de acesso, configuração Firebase e escala histórica embutida foram substituídos ou removidos. Os vínculos atuais permanecem somente na infraestrutura existente.

## Estrutura

- app/: aplicação e Worker atualmente usados, com configurações substituídas por exemplos.
- app/vendor/: dependências já distribuídas com o aplicativo.

## Configuração e publicação

Não publique esta cópia diretamente: primeiro restaure as configurações em ambiente local seguro e revise permissões. Procure CONFIGURE_LOCALLY e example.invalid. Firebase usa configurações de cliente, mas elas também foram removidas por precaução.

No Cloudflare, mantenha LOUVOR_DB (D1), PUSH_STORE (KV) e os segredos necessários somente no painel/secret store: PUSH_VAPID e GEMINI_API_KEY quando usados. Nunca faça commit de .env, .dev.vars, exportações D1 ou chaves de serviço.

Este repositório não altera a produção e não ativa publicação automática nem recursos pagos. O banco de dados e os logins continuam fora do GitHub.

## Publicação automática

O workflow `.github/workflows/deploy.yml` publica alterações da main no projeto existente ministeriolouvor. DEPLOY_ENABLED está ativo. O orçamento do GitHub Actions foi conferido em US$ 0, com excedentes bloqueados.

GitHub Actions Secrets: CLOUDFLARE_API_TOKEN (Pages:Edit na conta) e IEBI_BUILD_CONFIG (configurações, sem banco ou cadastros). Variable: CLOUDFLARE_ACCOUNT_ID. Segredos do Worker continuam na Cloudflare. Não são exportados bancos ou artefatos de build. Runner Linux padrão, tempo máximo de 10 minutos. Cada commit renova a chave do cache do service worker.

A credencial Pages de deploy vence em 26/11/2027 e precisa ser renovada no cofre antes dessa data. Commits em main com mudanças em app/, scripts/ ou no workflow publicam automaticamente. Alterações apenas na documentação não disparam deploy.

Backup contínuo dos dados D1: veja [cobertura, retenção e recuperação](docs/backup-e-recuperacao.md).

