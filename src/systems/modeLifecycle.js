// W0.1: Unified Game Mode Lifecycle & Isolation Policies
// Centralizes enter / restart / settle / exit transitions across campaign, daily, boss_rush, endless.

import { generateRunSeed, normalizeSeed } from './rng.js';
import {
  createModeState,
  startDailyChallenge,
  startBossRush,
  startEndlessMode,
  onExtraModeBossCleared,
} from './modes.js';
import { computeStageClearSummary } from './scoring.js';
import { recordVictoryEnding, getStageOutroComicKey, preloadComicCutscene } from './narrative.js';
import { getDifficultyProfile, isHardModeActive } from './difficulty.js';
import { getDailyClearCoins } from './economy.js';

export const MODE_POLICIES = Object.freeze({
  campaign: Object.freeze({
    allowCampaignSave: true,
    allowCampaignHighScore: true,
    allowPeaceEnding: true,
    allowStageAdvance: true,
    fixedSeed: false,
  }),
  daily: Object.freeze({
    allowCampaignSave: false,
    allowCampaignHighScore: false,
    allowPeaceEnding: false,
    allowStageAdvance: false,
    fixedSeed: true,
  }),
  boss_rush: Object.freeze({
    allowCampaignSave: false,
    allowCampaignHighScore: false,
    allowPeaceEnding: false,
    allowStageAdvance: false,
    fixedSeed: true,
  }),
  arcade: Object.freeze({
    allowCampaignSave: false,
    allowCampaignHighScore: false,
    allowPeaceEnding: false,
    allowStageAdvance: true,
    fixedSeed: false,
  }),
  endless: Object.freeze({
    allowCampaignSave: false,
    allowCampaignHighScore: false,
    allowPeaceEnding: false,
    allowStageAdvance: false,
    fixedSeed: false,
  }),
});

export function getModePolicy(game) {
  const type = game?.mode?.type || 'campaign';
  return MODE_POLICIES[type] || MODE_POLICIES.campaign;
}

export function canWriteCampaignSave(game) {
  return getModePolicy(game).allowCampaignSave;
}

export function canUpdateCampaignHighScore(game) {
  return getModePolicy(game).allowCampaignHighScore;
}

export function canTriggerPeaceEnding(game) {
  return getModePolicy(game).allowPeaceEnding;
}

export function canAdvanceCampaignStage(game) {
  return getModePolicy(game).allowStageAdvance;
}

export function resetTransientModeModifiers(game) {
  game.dailyDamageMult = 1.0;
  game.dailyScoreMult = 1.0;
  game.dailyEnemyBulletMult = 1.0;
  if (typeof game.setModeGravityMult === 'function') {
    game.setModeGravityMult(1.0);
  }
}

/**
 * Resets mode state back to clean campaign defaults.
 * Called when returning to title or explicitly starting a campaign mission.
 */
export function resetToCampaignMode(game, { randomizeSeed = true } = {}) {
  game.mode = createModeState();
  resetTransientModeModifiers(game);
  if (randomizeSeed && game._debugSeed === null) {
    game.runSeed = generateRunSeed();
  }
}

/**
 * Unified mode entry point.
 * @param {object} game
 * @param {'campaign'|'daily'|'boss_rush'|'endless'} type
 * @param {object} params
 */
export function enterMode(game, type = 'campaign', params = {}) {
  if (type === 'daily') {
    return startDailyChallenge(game, params.dateObj || new Date());
  }
  if (type === 'boss_rush') {
    return startBossRush(game);
  }
  if (type === 'endless') {
    return startEndlessMode(game);
  }

  if (type === 'arcade') {
    if (params.preserveCampaign && game.mode?.type === 'arcade') {
      // Inter-stage advance: keep mode.arcade, score, lives, weapons
      resetTransientModeModifiers(game);
      game._startStageInternal(params.stageIndex ?? game.stageIndex + 1, true);
      return game.mode;
    }
    resetToCampaignMode(game, { randomizeSeed: true });
    game.mode.type = 'arcade';
    game.mode.arcade = { continues: 0, stageResults: [], runTime: 0 };
    game._startStageInternal(0, false);
    return game.mode;
  }

  // Campaign mode
  const stageIndex = params.stageIndex !== undefined ? params.stageIndex : game.selectedStage;
  const preserveCampaign = !!params.preserveCampaign;
  if (!preserveCampaign || game.mode?.type !== 'campaign') {
    resetToCampaignMode(game, { randomizeSeed: !preserveCampaign });
  } else {
    resetTransientModeModifiers(game);
  }
  if (params.seed !== undefined && params.seed !== null) {
    game.runSeed = normalizeSeed(params.seed, 1);
  }
  game._startStageInternal(stageIndex, preserveCampaign);
  return game.mode;
}

/**
 * Unified restart for KeyR and gameover screen.
 * Preserves mode identity while cleanly resetting mode-specific progress & modifiers.
 */
export function restartCurrentMode(game) {
  const type = game?.mode?.type || 'campaign';
  if (type === 'daily') {
    const prevDateObj = game.mode?.daily?.dateObj || new Date();
    return startDailyChallenge(game, prevDateObj);
  }
  if (type === 'boss_rush') {
    return startBossRush(game);
  }
  if (type === 'endless') {
    return startEndlessMode(game);
  }
  if (type === 'arcade') {
    return game.mode; // arcade: no restart (S2 handles continue / gameover)
  }
  const keepStartScore = Math.max(0, game.scoring?.stageStartScore || 0);
  const mode = enterMode(game, 'campaign', {
    stageIndex: game.stageIndex,
    preserveCampaign: false,
  });
  if (keepStartScore > 0) {
    game.score = keepStartScore;
    if (game.scoring) game.scoring.stageStartScore = keepStartScore;
  }
  return mode;
}

/**
 * Unified exit to title screen. Always clears extra-mode state and transient modifiers.
 */
export function exitModeToTitle(game) {
  if (game.state === 'victory_seq' && game.boss && !game.boss._victorySettled) {
    // Preserve clear / medals / coins if player exits to stage select during Boss death explosion
    if (game.mode?.type !== 'boss_rush') {
      settleModeBossVictory(game);
    }
  }
  game.saveSystem?.flush?.();
  game.audio.stopBgm();
  resetToCampaignMode(game, { randomizeSeed: false });
  game.state = 'title';
  game.selectedStage = game.stageIndex;
}

/**
 * Unified settlement after Boss dying explosion completes.
 * Strictly isolates campaign saves/endings from extra modes.
 */
export function settleModeBossVictory(game) {
  if (game.boss && game.boss._victorySettled) return;
  if (onExtraModeBossCleared(game)) {
    return;
  }
  if (game.boss) game.boss._victorySettled = true;

  const policy = getModePolicy(game);

  if (policy.allowCampaignSave) {
    recordVictoryEnding(game);
  }

  game.baseVictoryScore = game.score;
  const powBonus = game.powCount * 1000;
  const timeBonus = Math.ceil(game.timer) * 50;
  const slugBonus = game.slug && game.slug.active && game.slug.hp > 0 ? 2000 : 0;
  game.addScore(powBonus + timeBonus + slugBonus, null, null, null, '#ffe55c', false);

  const summary = computeStageClearSummary(game);
  const diffProfile = getDifficultyProfile(game);
  summary.difficulty = diffProfile.id;
  summary.isHard = isHardModeActive(game);
  summary.coinMult = diffProfile.coinMult;
  summary.coinsCollectedInStage = game.runStats?.coinsCollected || 0;
  summary.route = game.route && (game.route.chosen === 'A' || game.route.chosen === 'B') ? game.route.chosen : null;
  summary.routesDone = 0;

  if (game.mode?.type === 'arcade') {
    // S3b: rescue/time/vehicle already added above; only add accuracy + no-damage bonuses here.
    const accPct = Math.round((summary.accuracy || 0) * 100);
    const secs = Math.ceil(game.timer);
    const accBonus = accPct * 100;
    const noDmg = !(summary.damageTaken > 0);
    const noDmgBonus = noDmg ? 10000 : 0;
    game.addScore(accBonus + noDmgBonus, null, null, null, '#ffe55c', false);
    const items = [
      { key: 'rescue', label: '营救 RESCUE', value: powBonus, display: `${game.powCount} 只` },
      { key: 'accuracy', label: '命中率 ACCURACY', value: accBonus, display: `${accPct}%` },
      { key: 'time', label: '剩余时间 TIME', value: timeBonus, display: `${secs} 秒` },
      { key: 'vehicle', label: '载具存活 VEHICLE', value: slugBonus, display: slugBonus > 0 ? '存活' : '—' },
      { key: 'nodmg', label: '无伤 NO DAMAGE', value: noDmgBonus, display: noDmg ? '完美！' : '—' },
    ];
    const total = items.reduce((s, it) => s + it.value, 0);
    summary.arcadeTally = { items, total, powCount: game.powCount, accuracyPct: accPct, timerSecs: secs };
    const ar = game.mode.arcade || (game.mode.arcade = { continues: 0, stageResults: [], runTime: 0 });
    ar.stageResults.push({ stageId: game.stage.id, rank: summary.rank, score: Math.max(0, game.score - (game.scoring?.stageStartScore || 0)), totalScore: game.score, accuracy: summary.accuracy || 0, tallyTotal: total });
  }

  if (policy.allowCampaignSave) {
    const { newMedals, coinsEarned } = game.saveSystem.recordStageClear(game.stage.id, summary);
    summary.newMedals = newMedals;
    summary.coinsEarned = coinsEarned;
    summary.routesDone = game.saveSystem.getRoutesDone(game.stage.id);
  } else {
    summary.routesDone = game.saveSystem?.getRoutesDone?.(game.stage.id) || 0;
    summary.newMedals = [];
    summary.coinsEarned = 0;
    summary.extraMode = game.mode?.type || null;

    // Record daily best score & grant Radio-scaled coins without touching campaign stages/ending
    if (game.mode?.type === 'daily' && game.mode.daily && game.save) {
      const dateKey = game.mode.daily.dateKey;
      if (!game.save.records) {
        game.save.records = { bossRushBestTime: null, endlessBestWave: 0, dailyCompleted: [], dailyBestScores: {} };
      }
      if (!game.save.records.dailyBestScores || typeof game.save.records.dailyBestScores !== 'object') {
        game.save.records.dailyBestScores = {};
      }
      const prev = game.save.records.dailyBestScores[dateKey];
      const isNewRecord = !prev || game.score > (prev.score || 0);
      if (isNewRecord) {
        game.save.records.dailyBestScores[dateKey] = {
          score: game.score,
          rank: summary.rank,
          time: Math.round(summary.elapsed * 10) / 10,
        };
      }
      const dailyCoins = getDailyClearCoins(summary.rank, game.save);
      summary.coinsEarned = dailyCoins;
      summary.isNewDailyRecord = isNewRecord;
      summary.dailyBestScore = game.save.records.dailyBestScores[dateKey]?.score || game.score;
      game.save.coins = (game.save.coins || 0) + dailyCoins;
      game.saveSystem?.persist();
    }
  }

  game.saveSystem?.flush?.();
  game.scoring.lastSummary = summary;
  game.scoring.revealTimer = 0;
  game.scoring.revealSkipped = false;
  preloadComicCutscene(game, getStageOutroComicKey(game.stage?.id));
  game.state = 'victory';
}
