import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { migrate } from "drizzle-orm/node-postgres/migrator";

import { getDb, getPool } from "./index";

async function main() {
  console.log("Running Drizzle migrations against Vercel Postgres...");
  const db = getDb();
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied successfully.");
  await getPool().end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
