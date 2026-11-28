# Aline Psicologia

Gestão de pagamentos dos pacientes: cadastro, agenda de cobrança de cada paciente (semanal, quinzenal ou mensal,
com valor próprio), vencimentos, cobrança pelo WhatsApp e aviso diário no celular de quem cobrar.

## Rodar no computador

```bash
npm install
npm run db:exemplo   # opcional: pacientes fictícios no banco local (local.db)
npm run dev          # http://localhost:3020  (senha de desenvolvimento: 1234)
```

## Publicar (Vercel + Turso)

1. Crie um banco no [Turso](https://turso.tech) (plano gratuito basta). As tabelas são criadas sozinhas no primeiro acesso.
2. Na Vercel, importe o projeto e defina as variáveis:

| Variável | Para quê |
| --- | --- |
| `TURSO_DATABASE_URL` | Endereço do banco (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Token do banco |
| `SENHA_ACESSO` | Senha de entrada no sistema |
| `SESSION_SECRET` | Texto aleatório com 32+ caracteres (assina a sessão) |
| `CRON_SECRET` | Texto aleatório; protege o aviso diário (a Vercel envia sozinha no cron) |
| `VAPID_SUBJECT` | Opcional: `mailto:seu@email` para as notificações |

3. O aviso diário roda às 8h de Brasília (`vercel.json`). No celular, abra o app, toque em Ajustes e
   **Ativar neste aparelho**. No iPhone, antes adicione o app à Tela de Início (Compartilhar > Adicionar à Tela de Início).
