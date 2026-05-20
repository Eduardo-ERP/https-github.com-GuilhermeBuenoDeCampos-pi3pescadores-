# Dashboard de Faturamento Mensal

## Arquitetura

Backend:
- `src/routes/dashboard.js`: rotas REST protegidas por JWT.
- `src/controllers/dashboardFinanceiroController.js`: camada HTTP.
- `src/services/dashboardFinanceiroService.js`: regras financeiras, filtros, cache Redis com fallback em memoria, exportacao e consultas agregadas.
- `src/middlewares/authorize.js`: permissao por nivel de usuario.
- `src/database/models/*`: modelos de loja, pedidos, itens, pagamentos, metas e notificacoes.
- `src/database/migrations/20260518000100-create-financial-dashboard-schema.js`: modelagem relacional e indices.
- `src/database/seeders/20260518000100-seed-dashboard-financeiro.js`: massa mockada para demonstracao.

Frontend:
- `src/pages/AdminDashboard.jsx`: dashboard SaaS com filtros, KPIs, graficos, tabelas, dark mode, auto refresh e exportacao.
- `src/pages/AdminDashboard.module.css`: layout responsivo e estilos do painel.
- `src/services/api.js`: chamadas autenticadas para o dashboard.

## Endpoints

Todos exigem `Authorization: Bearer <token>` e usuario `admin` ou `funcionario`.

- `GET /api/dashboard/financeiro`
- `GET /api/dashboard/faturamento-mensal`
- `GET /api/dashboard/produtos-mais-vendidos`
- `GET /api/dashboard/categorias`
- `GET /api/dashboard/vendas-por-periodo`
- `GET /api/dashboard/financeiro/exportar?formato=csv`
- `GET /api/dashboard/financeiro/exportar?formato=json`

## Filtros

Filtros aceitos via query string:

- `periodo=dia&data=2026-05-18`
- `periodo=semana&inicio=2026-05-12&fim=2026-05-18`
- `periodo=mes&mes=5&ano=2026`
- `periodo=ano&ano=2026`
- `periodo=personalizado&inicio=2026-05-01&fim=2026-05-18`
- `id_loja=1` para multi-loja.

## Regras financeiras

- Faturamento considera apenas pedidos com `status = 'pago'`.
- Pedidos cancelados nao entram em faturamento, rankings, categorias ou pagamentos.
- Ticket medio usa media de `pedidos.total`.
- Lucro estimado usa `(preco_unitario - custo_unitario) * quantidade`.
- Crescimento compara o periodo atual com periodo anterior de mesma duracao.
- Previsao de faturamento usa media movel simples sobre os dias com venda.
- Cache em memoria reduz custo das agregacoes; TTL padrao: 45 segundos.

## Banco

Execute:

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
```

As consultas foram implementadas com replacements parametrizados do Sequelize, evitando interpolacao direta de dados do usuario.

## Redis e Docker

Suba PostgreSQL e Redis locais com:

```bash
docker compose up -d postgres redis
```

Configure `REDIS_URL=redis://localhost:6379` para ativar o cache Redis. Sem essa variavel, o backend usa cache em memoria.
