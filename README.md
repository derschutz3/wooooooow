# AeroRadar Promo

Site full-stack para monitorar passagens em promocao no mercado nacional e em rotas internacionais saindo do Brasil.

## O que ja entrega

- Painel com ofertas nacionais e internacionais
- Busca detalhada com filtros por data, classe, preco e voo direto
- Central de alertas com persistencia local no backend
- Sistema de login com cadastro, sessao por cookie HTTP-only e rota protegida para alertas
- Integracao preparada para a API da Amadeus
- Fallback funcional quando as credenciais da API nao estiverem configuradas

## Stack

- Frontend: React + TypeScript + Vite + Tailwind + React Query + Zustand
- Backend: Express + TypeScript + node-cron
- Persistencia local: arquivo JSON em `api/data/flight-watch-store.json`

## Como rodar

1. Instale as dependencias:

```bash
npm install
```

2. Copie `.env.example` para `.env` e, se quiser usar a API real, preencha:

```env
AMADEUS_CLIENT_ID=
AMADEUS_CLIENT_SECRET=
```

3. Inicie frontend e backend:

```bash
npm run dev
```

## Scripts

```bash
npm run dev
npm run check
npm run test
npm run build
```

## API interna

- `GET /api/deals/trending`
- `GET /api/flights/search`
- `GET /api/locations/search`
- `GET /api/alerts`
- `POST /api/alerts`
- `PATCH /api/alerts/:id`
- `DELETE /api/alerts/:id`
