import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    host: process.env.PGHOST ?? "iad1.vercel-postgres.com",
    port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
    user: process.env.PGUSER ?? "postgres",
    password: process.env.PGPASSWORD ?? process.env.VERCEL_OIDC_TOKEN ?? "",
    database: process.env.PGDATABASE ?? "postgres",
    ssl: process.env.PGSSLMODE === "disable" ? false : "require",
  },
});
