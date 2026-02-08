# Personal Finance App Advanced

Aplicacao full-stack de financas pessoais com arquitetura em camadas, seguranca, jobs assinc, importacao de transacoes e dashboard com insights.

## Stack
- Frontend: Next.js 16 (App Router) + TypeScript
- UI: Tailwind CSS + componentes `src/components/ui` + lucide-react
- Charts: recharts
- Forms: react-hook-form + zod
- Data/state: TanStack Query
- Backend: Route Handlers `/api/v1` + camadas controllers/services/repositories
- Auth: NextAuth (Credentials + Google opcional)
- Banco: PostgreSQL + Prisma
- Cache/Jobs: Redis + BullMQ
- Email: Resend (opcional)
- Storage: S3 compativel ou local (`public/uploads`)
- Logs: pino
- Testes: Vitest (unit) + Playwright (e2e)
- Infra: Dockerfile + docker-compose (app + worker + postgres + redis)

## Estrutura
```text
.
|- prisma/
|  |- migrations/
|  |- schema.prisma
|  `- seed.ts
|- src/
|  |- app/
|  |  |- (auth)/
|  |  |- (app)/
|  |  `- api/v1/
|  |- components/
|  |- features/
|  |- lib/
|  |- server/
|  |  |- controllers/
|  |  |- services/
|  |  |- repositories/
|  |  `- schemas/
|  `- worker/
|- tests/
|  |- unit/
|  `- e2e/
|- .env.example
|- .env.web.example
|- docker-compose.yml
`- .github/workflows/worker-cron.yml
```

## Requisitos
- Node.js 20+ (recomendado 22)
- npm 10+
- Docker + Docker Compose
- Playwright browsers (para e2e)

## Ambiente local (rapido)
1. Instale dependencias:
```bash
npm i
```

2. Copie env:
```bash
cp .env.example .env
```
No PowerShell:
```powershell
Copy-Item .env.example .env
```

3. Suba postgres e redis:
```bash
docker compose up -d postgres redis
```

4. Rode migrations e seed:
```bash
npm run db:migrate
npm run db:seed
```

5. Suba app e worker:
Terminal 1:
```bash
npm run dev
```
Terminal 2:
```bash
npm run worker
```

App: `http://localhost:3000`

Credenciais demo (seed):
- Email: `demo@finance.app`
- Senha: `Password123`

## Deploy web gratis (recomendado)
Stack de deploy:
- App web: Vercel (Hobby)
- Banco: Neon (free tier) ou Supabase
- Redis: Upstash Redis (free tier)
- Worker: GitHub Actions agendado (`.github/workflows/worker-cron.yml`)

### 1) Crie os servicos
1. Vercel: `https://vercel.com`
2. Neon: `https://neon.tech`
3. Upstash: `https://upstash.com`
4. GitHub repo com este projeto

### 2) Monte o env de producao
1. Copie o template:
```bash
cp .env.web.example .env.web
```
No PowerShell:
```powershell
Copy-Item .env.web.example .env.web
```

2. Gere segredos fortes:
```bash
npm run env:secrets
```

3. Preencha `.env.web` com os valores dos provedores.

### 3) Onde pegar cada variavel (sites)
| Variavel | Onde pegar |
|---|---|
| `APP_URL` | URL final do projeto na Vercel (`https://<projeto>.vercel.app`) |
| `NEXTAUTH_URL` | Mesmo valor de `APP_URL` |
| `NEXTAUTH_SECRET` | Gerar com `npm run env:secrets` |
| `APP_ENCRYPTION_KEY` | Gerar com `npm run env:secrets` |
| `DATABASE_URL` | Neon > Project > Connection string pooled |
| `DIRECT_URL` | Neon > Project > Connection string direct (sem pooler) |
| `REDIS_URL` | Upstash > Redis DB > Details > Redis URL (`rediss://...`) |
| `RESEND_API_KEY` | Resend dashboard (`https://resend.com`) |
| `EMAIL_FROM` | Dominio/remetente validado no Resend |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Cloud Console > APIs & Services > Credentials (`https://console.cloud.google.com`) |

Observacao:
- Se nao usar Google OAuth, deixe `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` vazios.
- Se nao usar email real no inicio, deixe `RESEND_API_KEY` vazio (o app faz skip de envio).
- Para setup 100% gratis, mantenha `STORAGE_DRIVER=local` (arquivos nao persistem na Vercel).

### 4) Configurar Vercel
1. Importe o repo no painel da Vercel.
2. Em Project Settings > Environment Variables, copie as variaveis de `.env.web`.
3. Deploy.

### 5) Rodar migration em producao
Rode uma vez apontando para o banco de producao:
```bash
npm run db:migrate:deploy
```

Se preferir executar explicitamente com env de producao:
```bash
DATABASE_URL="..." DIRECT_URL="..." npm run db:migrate:deploy
```
No PowerShell:
```powershell
$env:DATABASE_URL="..."
$env:DIRECT_URL="..."
npm run db:migrate:deploy
```

### 6) Ativar worker gratis (GitHub Actions)
O workflow `.github/workflows/worker-cron.yml` executa `npm run worker:once` a cada 15 minutos para processar filas BullMQ.

Adicione estes GitHub Secrets no repo:
- `APP_URL`
- `DATABASE_URL`
- `DIRECT_URL` (opcional, se vazio usa `DATABASE_URL`)
- `NEXTAUTH_URL` (opcional, se vazio usa `APP_URL`)
- `NEXTAUTH_SECRET`
- `APP_ENCRYPTION_KEY`
- `REDIS_URL`
- `EMAIL_FROM`
- `RESEND_API_KEY` (opcional)

Depois:
1. Abra a aba Actions no GitHub.
2. Habilite workflows.
3. Execute manualmente `Worker Cron` uma vez para validar.

## Scripts npm
- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run format`
- `npm run test`
- `npm run test:e2e`
- `npm run db:migrate`
- `npm run db:migrate:deploy`
- `npm run db:seed`
- `npm run db:studio`
- `npm run worker`
- `npm run worker:once`
- `npm run env:secrets`

## Docker completo
```bash
docker compose up --build
```

Servicos:
- `postgres` (`5432`)
- `redis` (`6379`)
- `app` (`3000`)
- `worker` (BullMQ)

## Testes
Unit (Vitest):
```bash
npm run test
```
Requer PostgreSQL ativo e schema aplicado.

E2E (Playwright):
```bash
npx playwright install
npm run test:e2e
```
Requer app, banco e redis ativos.

## API
- Prefixo versionado: `/api/v1`
- Formato JSON REST
- Erros padronizados: `application/problem+json`
- Paginacao/filtros em endpoints de listagem
- Busca textual simples (`contains` case-insensitive)

## Seguranca implementada
- Hash de senha (`bcryptjs`)
- Validacao de entrada com Zod em rotas
- Sessao e RBAC por workspace (`OWNER`/`ADMIN`/`MEMBER`)
- Rate limit em endpoints sensiveis
- Headers de seguranca
- Auditoria (`AuditLog`) de acoes criticas
- Criptografia de tokens sensiveis (AES-256-GCM)
- Protecao contra SQL injection via Prisma

## Decisoes tecnicas e tradeoffs
- App Router + Route Handlers para reduzir overhead de backend separado.
- Camadas `controller/service/repository` para isolamento de regra e testabilidade.
- Prisma para produtividade e seguranca de queries.
- Jobs em BullMQ para tarefas recorrentes.
- Worker dedicado em producao tradicional e modo `worker:once` para deploy gratis via cron.

## Troubleshooting rapido
- Erro Prisma no deploy: confira `DATABASE_URL` e `DIRECT_URL`, ambos com `sslmode=require`.
- OAuth Google falhando: verifique redirect URI no Google Cloud para `${APP_URL}/api/auth/callback/google`.
- Emails nao chegam: se `RESEND_API_KEY` estiver vazio, envio eh ignorado por design.
- Upload nao persiste na Vercel: esperado com `STORAGE_DRIVER=local`; use S3/R2 para persistencia real.
