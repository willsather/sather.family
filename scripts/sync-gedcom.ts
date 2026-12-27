import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { ensureMigratedAndSeeded, seedArchive } from "../src/db/bootstrap";
import { getPool } from "../src/db/index";
import { SEED_GEDCOM_HASH, SEED_PEOPLE } from "../src/db/seed-data";

async function main() {
  const force = process.argv.includes("--force");
  console.log(
    `Syncing data/sather-family.ged (${SEED_PEOPLE.length} people, sha256:${SEED_GEDCOM_HASH.slice(0, 12)}) -> Postgres...`,
  );
  if (force) {
    await ensureMigratedAndSeeded();
    await seedArchive();
  } else {
    await ensureMigratedAndSeeded();
  }
  console.log("GEDCOM -> Postgres sync complete.");
  await getPool().end();
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
