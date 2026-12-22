import { ARTIFACTS, SOURCES } from "./artifacts";
import { EXTENDED_ARTIFACTS, EXTENDED_SOURCES } from "./artifacts-extended";
import { LIFE_EVENTS } from "./events";
import {
  FS_ARTIFACTS,
  FS_PARENT_CHILD,
  FS_PEOPLE,
  FS_SOURCES,
  FS_UNIONS,
} from "./familysearch-expansion";
import {
  LINDA_ARTIFACTS,
  LINDA_PARENT_CHILD,
  LINDA_PEOPLE,
  LINDA_SOURCES,
  LINDA_UNIONS,
} from "./linda-edwards-expansion";
import { KOOPMAN_PEOPLE } from "./people-koopman";
import { MATERNAL_PEOPLE } from "./people-maternal";
import { PATERNAL_PEOPLE } from "./people-paternal";
import { PARENT_CHILD, UNIONS } from "./relations";

export const SEED_PEOPLE = [
  ...PATERNAL_PEOPLE,
  ...MATERNAL_PEOPLE,
  ...KOOPMAN_PEOPLE,
  ...FS_PEOPLE,
  ...LINDA_PEOPLE,
];

export const SEED_PARENT_CHILD = [
  ...PARENT_CHILD,
  ...FS_PARENT_CHILD,
  ...LINDA_PARENT_CHILD,
];
export const SEED_UNIONS = [...UNIONS, ...FS_UNIONS, ...LINDA_UNIONS];
export const SEED_LIFE_EVENTS = LIFE_EVENTS;
export const SEED_ARTIFACTS = [
  ...ARTIFACTS,
  ...EXTENDED_ARTIFACTS,
  ...FS_ARTIFACTS,
  ...LINDA_ARTIFACTS,
];
export const SEED_SOURCES = [
  ...SOURCES,
  ...EXTENDED_SOURCES,
  ...FS_SOURCES,
  ...LINDA_SOURCES,
];
