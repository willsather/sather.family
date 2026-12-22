# sather.family

The Sather & Koopman family tree and archival record — featuring an interactive multi-generation fan chart, pre-parsed & translated historical documents, timeline, migration map, and summary dashboard.

## Stack

- **Next.js 16** (App Router, Turbopack, TypeScript)
- **Geist Sans, Geist Serif & Geist Mono** (`geist`)
- **Vercel Postgres** via Drizzle ORM (`drizzle-orm/node-postgres`, `pg`, `@vercel/oidc`)
- **Vercel Blob** (`@vercel/blob`) for family portraits and archival media

## Local Setup & Database Migrations

```bash
pnpm install
vercel env pull .env.local
pnpm db:migrate
pnpm db:seed
pnpm dev
```

When updating `src/db/schema.ts`:

```bash
pnpm db:generate
pnpm db:migrate
```
