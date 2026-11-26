# Backup e recuperação de dados

## Proteção automática vigente

O banco D1 de produção usa Time Travel, continuamente ativo na Cloudflare. No plano Free, a janela é móvel de 7 dias, com recuperação por minuto, sem custo adicional. Não há cron para ativar: a proteção é nativa. Nenhum dump é enviado ao GitHub ou ao GitHub Actions.

Cobertura: conteúdo das músicas/cifras, cultos, repertórios, grupos, escalas, perfis e vínculos gravados no D1, além das demais tabelas D1.

Fora desta cobertura: contas de autenticação e credenciais do Firebase Authentication; arquivos de áudio e anexos armazenados em KV; segredos de servidor. Perfis do D1 não substituem a recuperação das contas de login. Esta proteção não é uma cópia independente de longo prazo e não cobre a exclusão da conta Cloudflare ou histórico além de 7 dias.

## Procedimento de recuperação (manual, com autorização)

1. Identificar a data/hora UTC anterior ao problema e interromper temporariamente as gravações do app. Uma restauração do D1 afeta o banco inteiro, não apenas um registro.
2. Guardar uma exportação atual em armazenamento privado fora do GitHub; validar a cópia antes de continuar. Exportações podem suspender consultas por um período breve; planejar o horário.
3. Consultar os bookmarks com `wrangler d1 time-travel info ministeriolouvor` e `wrangler d1 time-travel info ministeriolouvor --timestamp DATA_HORA_UTC`.
4. Registrar o bookmark atual e o escolhido em local privado. Conferir quais mudanças posteriores precisam ser recuperadas da cópia antes de aprovar a operação.
5. Só após autorização explícita, executar `wrangler d1 time-travel restore ministeriolouvor --bookmark=BOOKMARK_ESCOLHIDO`.
6. Conferir integridade e funcionamento das telas, referências, perfis e permissões; reabrir as gravações. Guardar o bookmark anterior para eventual reversão da restauração.

A sessão de administração D1 fica fora do CI. O token de deploy do GitHub continua somente Pages:Edit, sem acesso D1 adicional.

## Validação em 26/11/2026

Confirmados bookmarks atual e de seis dias atrás. Uma exportação foi restaurada em SQLite somente em memória, com integrity_check OK e nenhuma violação de chave estrangeira. A produção não foi restaurada nem teve registros alterados pelo teste. Cópia SQL permaneceu local e fora do repositório.

Referência: https://developers.cloudflare.com/d1/reference/time-travel/
