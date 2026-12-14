import valley from './valley.js';
import desert from './desert.js';
import oasis from './oasis.js';
import cave from './cave.js';
import ocean from './ocean.js';
import deepsea from './deepsea.js';
import sky from './sky.js';
import space from './space.js';

export const STAGE_DEFS = [
  valley,
  desert,
  oasis,
  cave,
  ocean,
  deepsea,
  sky,
  space,
];

export const STAGE_DEF_MAP = Object.fromEntries(STAGE_DEFS.map((s) => [s.id, s]));
