# ELQIVO API

Node + Hono + Prisma (PostgreSQL) + Cloudflare R2.

## Setup

Uses **local SQLite** (`server/prisma/dev.db` via `DATABASE_URL="file:./dev.db"`) until Contabo Postgres is ready.

1. R2 + JWT vars live in the **repo-root** `.env`.
2. Install + migrate + seed:

```bash
cd server
npm install
npx prisma db push
npm run db:seed
npm run dev
```

API: `http://localhost:3001`

Seed owner: `rahultextile@gmail.com` / `12345678`

### Later: Contabo Postgres

1. Set `provider = "postgresql"` in `prisma/schema.prisma`
2. Set `DATABASE_URL=postgresql://...@YOUR_VPS_IP:5432/elqivo`
3. `npx prisma db push && npm run db:seed`
