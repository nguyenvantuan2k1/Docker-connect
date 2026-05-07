# React + TypeScript + Prisma + Docker

Monorepo demo:

- `frontend`: Vite + React + TypeScript
- `backend`: Express + TypeScript + Prisma
- `db`: PostgreSQL via Docker Compose

## Run with Docker

```bash
docker compose down -v
docker compose up --build
```

Open `http://localhost:3000`.

`docker compose down -v` is important the first time you switch away from the default `postgres` user, because an existing Postgres volume keeps the old roles and privileges.

## Run locally without Docker

1. Start PostgreSQL and make sure it matches `backend/.env`.
2. If you want a dedicated local user/database for Prisma, run:

```bash
psql -U postgres -d postgres -f backend/sql/create-mrp.sql
```

This script creates role `mrp`, database `mrp`, makes `mrp` the owner of the `public` schema, and grants the privileges Prisma needs for migrations.
3. In `backend`:

```bash
npm install
npx prisma migrate deploy
npm run dev
```

4. In `frontend`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.
