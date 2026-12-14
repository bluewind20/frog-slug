// T3: Combo Multiplier, Assist Discount, Stage Rank (S/A/B/C), 5 Medals & Tadpole Coins

export const SCORING_CFG = {
  COMBO_WINDOW: 2.5,
  AUTO_AIM_MULT: 0.7,
  AUTO_FIRE_MULT: 0.8,
  RANK_COINS: { S: 100, A: 60, B: 30, C: 10 },
  REVEAL_ROW_INTERVAL: 0.35,
};

export function createScoringState(initialAutoAim = true) {
  return {
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    damageTaken: 0,
    usedAutoAim: Boolean(initialAutoAim),
    usedVehicle: false,
    specialCompleted: false,
    specialProgress: 0,
    stageStartScore: 0,
    lastSummary: null,
    revealTimer: 0,
    revealSkipped: false,
    shotsFired: 0,
    shotsHit: 0,
  };
}

export function registerShotFired(game, n = 1) {
  const sc = game.scoring;
  if (!sc) return;
  sc.shotsFired = (sc.shotsFired || 0) + n;
}

export function registerShotHit(game) {
  const sc = game.scoring;
  if (!sc) return;
  sc.shotsHit = (sc.shotsHit || 0) + 1;
}

export function getAccuracy(game) {
  const sc = game.scoring;
  if (!sc || !(sc.shotsFired > 0)) return 0;
  return Math.max(0, Math.min(1, (sc.shotsHit || 0) / sc.shotsFired));
}

export function getComboMultiplier(combo) {
  if (combo >= 30) return 8;
  if (combo >= 15) return 4;
  if (combo >= 5) return 2;
  return 1;
}

export function getAssistMultiplier(game) {
  let mult = 1.0;
  // 触屏没有精确瞄准手段，自瞄/连射不扣分
  if (game.input?.touchMode) return mult;
  if (game.autoAim) mult *= SCORING_CFG.AUTO_AIM_MULT;
  if (game.autoFire) mult *= SCORING_CFG.AUTO_FIRE_MULT;
  return mult;
}

export function updateScoring(game, dt) {
  const sc = game.scoring;
  if (!sc) return;
  if (game.autoAim) sc.usedAutoAim = true;
  if (game.player && game.player.inSlug) sc.usedVehicle = true;

  if (sc.combo > 0) {
    sc.comboTimer -= dt;
    if (sc.comboTimer <= 0) {
      sc.combo = 0;
      sc.comboTimer = 0;
    }
  }
}

export function registerKill(game) {
  const sc = game.scoring;
  if (!sc) return;
  sc.combo += 1;
  sc.comboTimer = SCORING_CFG.COMBO_WINDOW;
  if (sc.combo > sc.maxCombo) sc.maxCombo = sc.combo;
}

export function markSpecialChallenge(game, reason = '') {
  const sc = game.scoring;
  if (!sc || sc.specialCompleted) return false;
  sc.specialCompleted = true;
  const label = reason || '专属奖章达成！';
  if (game.particles && game.player) {
    game.particles.addPopup(game.player.x, game.player.y - 104, `★ ${label}`, '#ffe94d', 1.2);
  }
  return true;
}

export function registerPlayerDamage(game, dmg) {
  const sc = game.scoring;
  if (!sc) return;
  sc.combo = 0;
  sc.comboTimer = 0;
  sc.damageTaken += Math.max(0, Number(dmg) || 0);
}

export function computeStageClearSummary(game) {
  const sc = game.scoring;
  const elapsed = Math.max(0, game.stageElapsedTime || 0);
  const parTime = game.stage.parTime || 180;
  const totalPows = Math.max(1, (game.pows || []).length);
  const powCount = game.powCount || 0;
  const stageScore = Math.max(0, game.score - (sc.stageStartScore || 0));

  // Score breakdown out of 100
  let timeScore = 30;
  if (elapsed > parTime) {
    const overSteps = Math.ceil(((elapsed - parTime) / parTime) * 10);
    timeScore = Math.max(0, 30 - overSteps * 6);
  }
  const dmgScore = Math.max(0, 30 - Math.floor(sc.damageTaken / 10) * 3);
  const rescueScore = Math.round((powCount / totalPows) * 20);
  const comboScore = Math.min(20, Math.round((sc.maxCombo / 30) * 20));
  const totalPts = timeScore + dmgScore + rescueScore + comboScore;

  let rank = 'C';
  if (totalPts >= 90) rank = 'S';
  else if (totalPts >= 75) rank = 'A';
  else if (totalPts >= 55) rank = 'B';

  const medals = [];
  if (powCount >= totalPows) medals.push('rescue');
  if (sc.damageTaken === 0) medals.push('nodmg');
  if (elapsed <= parTime) medals.push('speed');
  if (!sc.usedAutoAim) medals.push('noaim');
  if (
    sc.specialCompleted ||
    (game.stage.specialMedal?.id === 'no_vehicle' && !sc.usedVehicle)
  ) {
    medals.push('special');
  }

  // W6-M8 S6: forms entered this run + hidden-zone relics of this stage
  const fe = game.formStats?.entered || {};
  const formsUsed = Object.keys(fe).filter((k) => (fe[k] || 0) > 0);
  const hz = Array.isArray(game.stage?.hiddenZones) ? game.stage.hiddenZones : [];
  const owned = Array.isArray(game.save?.codex?.collectibles) ? game.save.codex.collectibles : [];
  const hiddenTotal = hz.length;
  const hiddenFound = hz.filter((z) => (z.room?.relic?.id || z.relic?.id) && owned.includes(z.room?.relic?.id || z.relic?.id)).length;

  const baseCoins = Math.floor(stageScore / 2000) + (SCORING_CFG.RANK_COINS[rank] || 10);

  return {
    elapsed,
    parTime,
    damageTaken: sc.damageTaken,
    powCount,
    totalPows,
    maxCombo: sc.maxCombo,
    shotsFired: sc.shotsFired || 0,
    shotsHit: sc.shotsHit || 0,
    accuracy: getAccuracy(game),
    stageScore,
    timeScore,
    dmgScore,
    rescueScore,
    comboScore,
    totalPts,
    rank,
    medals,
    formsUsed,
    hiddenFound,
    hiddenTotal,
    baseCoins,
    newMedals: [],
    coinsEarned: baseCoins,
  };
}
