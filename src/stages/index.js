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

// Single source of truth for hidden rooms across runtime, stage clear summary, and codex.
// Preserves stage.hiddenZones / stage.vehicleZones separation for compatibility.
export function getStageHiddenZones(stage) {
  if (!stage) return [];
  const formZones = Array.isArray(stage.hiddenZones) ? stage.hiddenZones : [];
  const vehicleZones = Array.isArray(stage.vehicleZones) ? stage.vehicleZones : [];
  return [...formZones, ...vehicleZones];
}

export function isHiddenZoneFound(save, stageId, zone) {
  if (!save || !zone) return false;
  if (stageId && save.stages?.[stageId]?.hidden?.[zone.id] === true) return true;
  const relicId = zone.room?.relic?.id || zone.relic?.id;
  if (relicId && Array.isArray(save.codex?.collectibles) && save.codex.collectibles.includes(relicId)) {
    return true;
  }
  return false;
}

export function countStageHiddenZones(stage, save) {
  const zones = getStageHiddenZones(stage);
  const found = zones.filter((z) => isHiddenZoneFound(save, stage?.id, z)).length;
  return { found, total: zones.length };
}

export function countAllHiddenZones(save, stages = STAGE_DEFS) {
  let formFound = 0;
  let formTotal = 0;
  let vehicleFound = 0;
  let vehicleTotal = 0;
  for (const st of stages) {
    const fz = Array.isArray(st?.hiddenZones) ? st.hiddenZones : [];
    const vz = Array.isArray(st?.vehicleZones) ? st.vehicleZones : [];
    formTotal += fz.length;
    vehicleTotal += vz.length;
    for (const z of fz) {
      if (isHiddenZoneFound(save, st.id, z)) formFound += 1;
    }
    for (const z of vz) {
      if (isHiddenZoneFound(save, st.id, z)) vehicleFound += 1;
    }
  }
  return {
    found: formFound + vehicleFound,
    total: formTotal + vehicleTotal,
    formFound,
    formTotal,
    vehicleFound,
    vehicleTotal,
  };
}
