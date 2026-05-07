# React + TypeScript + Prisma + Docker

Monorepo demo:

- `frontend`: Vite + React + TypeScript
- `backend`: Express + TypeScript + Prisma
- `db`: PostgreSQL via Docker Compose

## Run with Docker

```bash
docker compose -f docker-compose.local.yml down -v
docker compose -f docker-compose.local.yml up --build
```

Open `http://localhost:3000`.

`docker compose down -v` is important the first time you switch away from the default `postgres` user, because an existing Postgres volume keeps the old roles and privileges.

## Docker environments

Each compose file has its own Compose project name, so the local, dev, and
product stacks can run at the same time without reusing the same container,
network, or volume names.

### Local

Use this for local development with Docker:

```bash
docker compose -f docker-compose.local.yml up --build
```

Default ports:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`
- PostgreSQL: `localhost:5432`

### Dev

Use this for a separate dev stack that does not conflict with local ports or volumes:

```bash
docker compose -f docker-compose.dev.yml up --build
```

Default ports:

- Frontend: `http://localhost:3001`
- Backend: `http://localhost:4001`
- PostgreSQL: `localhost:5433`

### Product

Before starting, edit `backend/.env.product` and replace these values:

```env
POSTGRES_DB=mrp_product
POSTGRES_USER=mrp_product_user
POSTGRES_PASSWORD=change_me_product_password
DATABASE_URL="postgresql://mrp_product_user:change_me_product_password@db:5432/mrp_product?schema=public"
FRONTEND_ORIGIN="https://your-domain.com"
```

Then start product:

```bash
docker compose -f docker-compose.product.yml up --build -d
```

Only the frontend is exposed by default on port `80`. The backend and database stay on the internal Docker network.

### Run all Docker environments together

```bash
docker compose -f docker-compose.local.yml up --build -d
docker compose -f docker-compose.dev.yml up --build -d
docker compose -f docker-compose.product.yml up --build -d
```

Available URLs:

- Local frontend: `http://localhost:3000`
- Dev frontend: `http://localhost:3001`
- Product frontend: `http://localhost`

## Run locally without Docker

1. Start PostgreSQL and make sure it matches the backend env file you want to use, for example `backend/.env.local`.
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

Backend env files:

- `backend/.env.local`: database `mrp_local`, user `mrp_local_user`
- `backend/.env.dev`: database `mrp_dev`, user `mrp_dev_user`
- `backend/.env.product`: database `mrp_product`, user `mrp_product_user`

Backend scripts:

```bash
npm run dev:local
npm run dev:dev
npm run dev:product
```

4. In `frontend`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.
