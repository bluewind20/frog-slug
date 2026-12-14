// W2.0: Campaign Difficulty System (Normal / Hard Mode)
// Hard Mode unlocks after clearing campaign (any ending) and applies ONLY to campaign mode
// so Daily / Boss Rush / Endless balance and verification remain completely isolated.

import { GROUND_Y } from '../constants.js';

export const DIFFICULTY_PROFILES = Object.freeze({
  normal: Object.freeze({
    id: 'normal',
    label: '普通',
    enemyHpMult: 1.0,
    enemyBulletSpeedMult: 1.0,
    coinMult: 1.0,
    extraFlankers: 0,
  }),
  hard: Object.freeze({
    id: 'hard',
    label: '困难',
    enemyHpMult: 1.35,
    enemyBulletSpeedMult: 1.25,
    coinMult: 1.5,
    extraFlankers: 1,
  }),
});

export function isHardModeUnlocked(game) {
  if (!game) return false;
  if (game.unlockAll) return true;
  const save = game.save;
  if (!save) return false;
  if (save.ending === 'victory' || save.ending === 'peace') return true;
  return Boolean(save.stages?.space?.cleared);
}

export function getSelectedDifficulty(game) {
  const diff = game?.save?.settings?.difficulty;
  return diff === 'hard' ? 'hard' : 'normal';
}

export function isHardModeActive(game) {
  if (!game) return false;
  if ((game.mode?.type || 'campaign') !== 'campaign') return false;
  return getSelectedDifficulty(game) === 'hard' && isHardModeUnlocked(game);
}

export function getDifficultyProfile(game) {
  return isHardModeActive(game) ? DIFFICULTY_PROFILES.hard : DIFFICULTY_PROFILES.normal;
}

export function setDifficulty(game, diff) {
  const next = diff === 'hard' && isHardModeUnlocked(game) ? 'hard' : 'normal';
  if (game?.saveSystem) {
    game.saveSystem.setSetting('difficulty', next);
  } else if (game?.save) {
    if (!game.save.settings) game.save.settings = {};
    game.save.settings.difficulty = next;
  }
  return next;
}

export function toggleDifficulty(game) {
  if (!isHardModeUnlocked(game)) return 'normal';
  const cur = getSelectedDifficulty(game);
  return setDifficulty(game, cur === 'hard' ? 'normal' : 'hard');
}

const HARD_EXTRA_POOL = {
  valley: ['charger', 'shield', 'bazooka'],
  desert: ['charger', 'pyro', 'bazooka'],
  oasis: ['diver', 'shield', 'charger'],
  cave: ['pyro', 'shield', 'mech'],
  ocean: ['jet', 'bazooka', 'shield'],
  deepsea: ['diver', 'ufo', 'shield'],
  sky: ['jet', 'ufo', 'bazooka'],
  space: ['astro', 'ufo', 'mech'],
};

/**
 * Generates 1~2 deterministic extra flanker/elite spawns for non-boss campaign encounters in Hard Mode.
 */
export function getHardModeExtraSpawns(game, enc) {
  if (!isHardModeActive(game) || !enc || enc.isBossZone) return [];
  const stageId = game.stage?.id || 'valley';
  const pool = HARD_EXTRA_POOL[stageId] || HARD_EXTRA_POOL.valley;
  const count = enc.isMidBossZone ? 2 : (game.nextRandom() < 0.45 ? 2 : 1);
  const baseRightX = (enc.lockCamX !== null ? enc.lockCamX : enc.triggerX) + 840;
  const extras = [];
  for (let i = 0; i < count; i++) {
    const type = pool[Math.floor(game.nextRandom() * pool.length)];
    const isAir = type === 'jet' || type === 'ufo';
    extras.push({
      type,
      x: Math.min((game.stageLength || 8000) - 80, baseRightX + i * 90),
      y: isAir ? 175 + i * 30 : GROUND_Y,
      delay: 0.9 + i * 0.85,
      _hardExtra: true,
    });
  }
  return extras;
}
