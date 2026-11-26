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
