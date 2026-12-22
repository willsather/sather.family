import { ARTIFACTS, SOURCES } from "./artifacts";
import { EXTENDED_ARTIFACTS, EXTENDED_SOURCES } from "./artifacts-extended";
import { LIFE_EVENTS } from "./events";
import { KOOPMAN_PEOPLE } from "./people-koopman";
import { MATERNAL_PEOPLE } from "./people-maternal";
import { PATERNAL_PEOPLE } from "./people-paternal";
import { PARENT_CHILD, UNIONS } from "./relations";

export const SEED_PEOPLE = [
  ...PATERNAL_PEOPLE,
  ...MATERNAL_PEOPLE,
  ...KOOPMAN_PEOPLE,
];

export const SEED_PARENT_CHILD = PARENT_CHILD;
export const SEED_UNIONS = UNIONS;
export const SEED_LIFE_EVENTS = LIFE_EVENTS;
export const SEED_ARTIFACTS = [...ARTIFACTS, ...EXTENDED_ARTIFACTS];
export const SEED_SOURCES = [...SOURCES, ...EXTENDED_SOURCES];
