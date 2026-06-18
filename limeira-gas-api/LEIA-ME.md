# LimeiraGas API

Backend REST + SQLite. Importa `data/base-unificada.csv`.

## Comandos

```bash
npm install
npx prisma db push
npm run import:customers
npm run dev
```

## Endpoints

- GET /health
- GET /stats
- GET /customers?search=
- GET /customers/:id
- POST /customers
- PATCH /customers/:id
- POST /orders

## Banco (NUVEM — Hostinger MySQL)

**Nao usa SQLite local.**

1. Crie MySQL no hPanel Hostinger
2. Copie `.env.example` → `.env` e preencha `DATABASE_URL`
3. `npx prisma db push`
4. `npm run import:customers`

Guia completo: `../BANCO-NUVEM.md`
