import { copyFileSync } from "node:fs";
import path from "node:path";

import {
  SEED_ARTIFACTS,
  SEED_GEDCOM_PATH,
  SEED_PEOPLE,
  SEED_SOURCES,
  SEED_UNIONS,
} from "../src/db/seed-data";

// Copies the canonical GEDCOM 7.0 archive to a private path outside the repo.
const output = process.argv[2];
if (!output || !path.isAbsolute(output) || path.extname(output) !== ".ged") {
  throw new Error("Pass an absolute .ged path in private storage");
}
const relative = path.relative(process.cwd(), output);
if (!relative.startsWith(`..${path.sep}`)) {
  throw new Error("Write the GEDCOM outside the project directory");
}

copyFileSync(SEED_GEDCOM_PATH, output);
console.log(
  `Exported ${SEED_PEOPLE.length} individuals, ${SEED_UNIONS.length} unions, ${SEED_ARTIFACTS.length} artifacts and ${SEED_SOURCES.length} sources to ${output}`,
);
