import { writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { getPool } from "../src/db/index";
import { SEED_GEDCOM_PATH } from "../src/db/seed-data";
import { getFamilyArchive } from "../src/lib/archive";
import { computeGedcomHash, serializeArchiveToGedcom } from "../src/lib/gedcom";

async function main() {
  const archive = await getFamilyArchive();
  if (archive.storageMode !== "postgres") {
    throw new Error(
      "No Postgres connection configured. Run `vercel env pull` or set DATABASE_URL first.",
    );
  }
  const gedcom = serializeArchiveToGedcom(archive);
  writeFileSync(SEED_GEDCOM_PATH, gedcom, "utf8");
  console.log(
    `Pulled Postgres -> ${SEED_GEDCOM_PATH} (${archive.people.length} people, ${archive.artifacts.length} artifacts, sha256:${computeGedcomHash(gedcom).slice(0, 12)})`,
  );
  await getPool().end();
}

main().catch((err) => {
  console.error("Pull failed:", err);
  process.exit(1);
});
