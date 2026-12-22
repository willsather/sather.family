import { getVercelOidcToken } from "@vercel/oidc";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const DEFAULT_VERCEL_PG_HOST = "iad1.vercel-postgres.com";

function createPool() {
  const hasExplicitPassword = Boolean(process.env.PGPASSWORD);
  const hasConnectionString = Boolean(
    process.env.DATABASE_URL || process.env.POSTGRES_URL,
  );

  if (hasConnectionString && !process.env.PGHOST) {
    return new Pool({
      connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
      max: 10,
    });
  }

  // deployments inject PGHOST/PGUSER/PGDATABASE/PGSSLMODE automatically; locally fall back to the production gateway when VERCEL_OIDC_TOKEN is present
  if (!process.env.PGHOST && process.env.VERCEL_OIDC_TOKEN) {
    return new Pool({
      host: DEFAULT_VERCEL_PG_HOST,
      port: 5432,
      user: "postgres",
      database: "postgres",
      ssl: { rejectUnauthorized: true },
      password: getVercelOidcToken,
      max: 10,
    });
  }

  return new Pool({
    password: hasExplicitPassword ? process.env.PGPASSWORD : getVercelOidcToken,
    max: 10,
  });
}

let _pool: Pool | null = null;
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getPool(): Pool {
  if (!_pool) {
    _pool = createPool();
  }
  return _pool;
}

export function getDb() {
  if (!_db) {
    _db = drizzle({ client: getPool(), schema });
  }
  return _db;
}

export function hasDatabaseConfig(): boolean {
  return Boolean(
    process.env.PGHOST ||
      process.env.VERCEL_OIDC_TOKEN ||
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL,
  );
}
