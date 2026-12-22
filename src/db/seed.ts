import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { seedArchive } from "./bootstrap";
import { getPool } from "./index";

async function main() {
  console.log("Seeding Vercel Postgres archive...");
  await seedArchive();
  console.log("Seed complete.");
  await getPool().end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
