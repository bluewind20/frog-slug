// T14: Extra Game Modes (Daily Challenge, Boss Rush Timer, Endless Village Defense)

import { healPlayer } from './hpTier.js';
import { STAGES, VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../level.js';

export const DAILY_MODIFIERS = [
  { id: 'low_grav', name: '微重力战区', desc: '全关重力减半', apply(g) { g.setModeGravityMult(0.55); } },
  { id: 'glass_cannon', name: '玻璃大炮', desc: '玩家上限 50 HP，伤害 ×1.5', apply(g) { g.player.maxHp = 50; g.player.hp = Math.min(g.player.hp, 50); g.dailyDamageMult = 1.5; } },
  { id: 'turbo_enemies', name: '狂暴羊潮', desc: '敌弹加速 25%，积分 ×1.5', apply(g) { g.dailyEnemyBulletMult = 1.25; g.dailyScoreMult = 1.5; } },
  { id: 'overdrive_start', name: '超载突袭', desc: '开局附带 15 秒金色超载', apply(g) { g.player.overdrive = Math.max(g.player.overdrive || 0, 15); } },
  { id: 'iron_frog', name: '铁甲蛙王', desc: '开局自带 3 层能量护盾', apply(g) { g.player.shield = Math.max(g.player.shield || 0, 180); } },
];

export function getDailyChallengeConfig(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const dateKey = `${y}${m}${d}`;
  const seed = Number(dateKey);
  const stageIndex = seed % STAGES.length;
  const mod1Idx = (seed * 7 + 3) % DAILY_MODIFIERS.length;
  let mod2Idx = (seed * 13 + 5) % DAILY_MODIFIERS.length;
  if (mod2Idx === mod1Idx) mod2Idx = (mod1Idx + 1) % DAILY_MODIFIERS.length;
  const modCount = (seed % 2 === 0) ? 2 : 1;
  const modifiers = modCount === 2
    ? [DAILY_MODIFIERS[mod1Idx], DAILY_MODIFIERS[mod2Idx]]
    : [DAILY_MODIFIERS[mod1Idx]];
  return { dateKey, seed, stageIndex, modifiers };
}

export function createModeState() {
  return {
    type: 'campaign', // 'campaign' | 'daily' | 'boss_rush' | 'endless' | 'arcade'
    daily: null,
    arcade: null,
    bossRush: {
      active: false,
      elapsed: 0,
      stageIndex: 0,
      defeatedCount: 0,
      finished: false,
    },
    endless: {
      active: false,
      wave: 1,
      waveEnemiesLeft: 0,
      spawnCd: 0,
      villageHp: 100,
      maxVillageHp: 100,
      kills: 0,
      supplyDrops: 0,
      gameOver: false,
    },
  };
}

export function startDailyChallenge(game, dateObj = new Date()) {
  const cfg = getDailyChallengeConfig(dateObj);
  cfg.dateObj = new Date(dateObj.getTime());
  game.mode = createModeState();
  game.mode.type = 'daily';
  game.mode.daily = cfg;
  game.runSeed = cfg.seed;
  game.dailyDamageMult = 1.0;
  game.dailyScoreMult = 1.0;
  game.dailyEnemyBulletMult = 1.0;
  game.setModeGravityMult(1.0);
  game._startStageInternal(cfg.stageIndex, false);
  for (const mod of cfg.modifiers) {
    mod.apply(game);
  }
  const names = cfg.modifiers.map((m) => m.name).join(' + ');
  game.showBanner(`每日挑战 ${cfg.dateKey}`, names, '#6ef2ff', 2.4);
  return cfg;
}

export function startBossRush(game) {
  game.mode = createModeState();
  game.mode.type = 'boss_rush';
  game.dailyDamageMult = 1.0;
  game.dailyScoreMult = 1.0;
  game.dailyEnemyBulletMult = 1.0;
  game.setModeGravityMult(1.0);
  game.runSeed = 20260808;
  game.mode.bossRush = {
    active: true,
    elapsed: 0,
    stageIndex: 0,
    defeatedCount: 0,
    finished: false,
  };
  _enterBossRushStage(game, 0);
}

export function _enterBossRushStage(game, stageIdx) {
  game.mode.bossRush.stageIndex = stageIdx;
  game._startStageInternal(stageIdx, stageIdx > 0);
  // Warp directly to Boss Arena
  const arenaX = Math.max(200, game.stageLength - 860);
  game.activeLockEncounter = null;
  game.enemies = [];
  game.pendingSpawns = [];
  for (const enc of game.encounters) {
    if (!enc.isBossZone) {
      enc.triggered = true;
      enc.cleared = true;
    }
  }
  game.player.x = arenaX;
  game.player.hp = game.player.maxHp;
  game.camX = Math.max(0, Math.min(game.camMaxX, arenaX - 240));
  game.camMinX = game.camX;
  game._startBossFight();
  game.showBanner(`BOSS 连战 ${stageIdx + 1}/8`, game.stage.boss.name, '#ff9b42', 1.8, 'warn');
}

export function startEndlessMode(game) {
  game.mode = createModeState();
  game.mode.type = 'endless';
  game.dailyDamageMult = 1.0;
  game.dailyScoreMult = 1.0;
  game.dailyEnemyBulletMult = 1.0;
  game.setModeGravityMult(1.0);
  game.mode.endless = {
    active: true,
    wave: 1,
    waveEnemiesLeft: 5,
    spawnCd: 0.6,
    villageHp: 100,
    maxVillageHp: 100,
    kills: 0,
    supplyDrops: 0,
    gameOver: false,
  };
  game._startStageInternal(0, false);
  game.assets?.preloadVillage?.();
  // Lock into a 1-screen village defense arena (disable stage encounters, set-pieces & idle skits)
  game.encounters.forEach((e) => { e.triggered = true; e.cleared = true; });
  game.setPieces = [];
  game.idleSkitDefs = [];
  game.skits = [];
  game.skitProps = [];
  game.enemies = [];
  game.pendingSpawns = [];
  game.camX = 0;
  game.camMinX = 0;
  game.camMaxX = 0;
  game.player.x = 240;
  game.showBanner('无尽羊潮 · 守护蛙村!', '第 1 波来袭! 绝不放羊进门!', '#ffd84d', 2.2, 'warn');
}

export function updateExtraMode(game, dt) {
  const mode = game.mode;
  if (!mode || mode.type === 'campaign') return;

  if (mode.type === 'boss_rush' && mode.bossRush.active && !mode.bossRush.finished) {
    if (game.state === 'playing' || game.state === 'victory_seq') {
      mode.bossRush.elapsed += dt;
    }
  }

  if (mode.type === 'endless' && mode.endless.active && game.state === 'playing') {
    const en = mode.endless;
    // Keep camera locked on village gate
    game.camX = 0;
    game.camMinX = 0;

    // Spawn wave enemies from the right
    if (en.waveEnemiesLeft > 0) {
      en.spawnCd -= dt;
      if (en.spawnCd <= 0) {
        en.spawnCd = Math.max(0.45, 1.55 - en.wave * 0.08);
        en.waveEnemiesLeft -= 1;
        const pool = en.wave >= 3 ? ['rifle', 'charger', 'pyro', 'shield', 'mech'] : ['rifle', 'charger', 'shield'];
        const type = pool[Math.floor(game.nextRandom() * pool.length)];
        game._spawnEnemy({ type, x: VIEW_WIDTH - 24, y: GROUND_Y });
      }
    } else if (game.enemies.length === 0) {
      // Advance to next wave!
      en.wave += 1;
      en.waveEnemiesLeft = 4 + en.wave * 2;
      en.spawnCd = 1.2;
      healPlayer(game, game.player, 15);
      // Every 3 waves: airdrop a Frog Village supply crate (WEAPON or MEDKIT)
      if (en.wave % 3 === 0) {
        const dropType = game.player.hp < game.player.maxHp * 0.7 ? 'MEDKIT' : 'WEAPON';
        const dropX = 340 + Math.round(game.nextRandom() * 260);
        game._spawnPickup(dropType, dropX, 90);
        en.supplyDrops = (en.supplyDrops || 0) + 1;
        game.particles.addPopup(dropX, 130, '蛙村空投补给!', '#7dff6b', 1.15);
      }
      if (game.save && en.wave > (game.save.records?.endlessBestWave || 0)) {
        if (!game.save.records) game.save.records = { bossRushBestTime: null, endlessBestWave: 0, dailyCompleted: [] };
        game.save.records.endlessBestWave = en.wave;
        game.saveSystem?.persist();
      }
      game.showBanner(`第 ${en.wave} 波羊潮!`, '蛙村防线坚守中!', '#ffd84d', 1.8);
    }

    // Enemies reaching the left village gate (x <= 56) damage the gate
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      if (e.x <= 56) {
        en.villageHp = Math.max(0, en.villageHp - 15);
        game.enemies.splice(i, 1);
        game.shake = Math.max(game.shake, 10);
        game.particles.spawnExplosion(56, GROUND_Y - 40, 0.8);
        game.audio.playExplosion(false);
        if (en.villageHp <= 0) {
          en.gameOver = true;
          game.state = 'gameover';
        }
      }
    }
  }
}

export function onExtraModeBossCleared(game) {
  const mode = game.mode;
  if (!mode) return false;

  if (mode.type === 'boss_rush' && mode.bossRush.active) {
    mode.bossRush.defeatedCount += 1;
    const nextIdx = mode.bossRush.stageIndex + 1;
    if (nextIdx < STAGES.length) {
      _enterBossRushStage(game, nextIdx);
      return true; // handled transition directly to next Boss!
    }
    mode.bossRush.finished = true;
    const t = Math.round(mode.bossRush.elapsed * 10) / 10;
    if (game.save) {
      if (!game.save.records) game.save.records = { bossRushBestTime: null, endlessBestWave: 0, dailyCompleted: [] };
      if (game.save.records.bossRushBestTime === null || t < game.save.records.bossRushBestTime) {
        game.save.records.bossRushBestTime = t;
        game.saveSystem?.persist();
      }
    }
    return false;
  }

  if (mode.type === 'daily' && mode.daily) {
    if (game.save) {
      if (!game.save.records) game.save.records = { bossRushBestTime: null, endlessBestWave: 0, dailyCompleted: [] };
      if (!Array.isArray(game.save.records.dailyCompleted)) game.save.records.dailyCompleted = [];
      if (!game.save.records.dailyCompleted.includes(mode.daily.dateKey)) {
        game.save.records.dailyCompleted.push(mode.daily.dateKey);
        game.saveSystem?.persist();
      }
    }
  }
  return false;
}

export function renderExtraModeBg(ctx, game) {
  if (game.mode?.type !== 'endless') return;
  const en = game.mode.endless;
  const ratio = Math.max(0, (en?.villageHp ?? 100) / Math.max(1, en?.maxVillageHp ?? 100));
  const imgs = game.assets?.images || {};
  const bgImg = ratio < 0.4 ? (imgs.bgVillageRuinFar || imgs.bgVillageRebuiltFar) : (imgs.bgVillageRebuiltFar || imgs.bgVillageRuinFar);

  ctx.save();
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grad.addColorStop(0, ratio < 0.4 ? '#38221e' : '#1e4430');
    grad.addColorStop(1, ratio < 0.4 ? '#1e1210' : '#0f2618');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Ground road strip for village courtyard
  ctx.fillStyle = '#3d3326';
  ctx.fillRect(0, GROUND_Y - 4, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y + 4);
  ctx.fillStyle = '#6c5a44';
  ctx.fillRect(0, GROUND_Y - 4, VIEW_WIDTH, 6);

  // Frog Village Wood-and-Stone Gate on left (x = 0..115) — uses NB3 gatehouse sprite when loaded
  const gateTop = GROUND_Y - 220;
  const gateImg = game.assets?.images?.propVillageGate;
  if (gateImg) {
    const gh = 224;
    const gw = Math.min(148, (gateImg.width / gateImg.height) * gh);
    ctx.drawImage(gateImg, -6, GROUND_Y - gh + 4, gw, gh);
  } else {
    // Stone pillar base
    ctx.fillStyle = '#6a727a';
    ctx.strokeStyle = '#252b30';
    ctx.lineWidth = 3;
    ctx.fillRect(0, gateTop + 34, 112, 186);
    ctx.strokeRect(0, gateTop + 34, 112, 186);
    // Wooden gate planks
    ctx.fillStyle = '#7d4d27';
    ctx.fillRect(14, gateTop + 62, 84, 158);
    ctx.strokeStyle = '#3d220e';
    for (let gx = 32; gx < 96; gx += 18) {
      ctx.beginPath();
      ctx.moveTo(gx, gateTop + 62);
      ctx.lineTo(gx, GROUND_Y);
      ctx.stroke();
    }
    // Roof eaves
    ctx.fillStyle = '#2d6e42';
    ctx.beginPath();
    ctx.moveTo(0, gateTop + 44);
    ctx.lineTo(124, gateTop + 44);
    ctx.lineTo(106, gateTop + 6);
    ctx.lineTo(0, gateTop + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Gate plaque
  ctx.fillStyle = 'rgba(30, 18, 10, 0.88)';
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 1.5;
  ctx.fillRect(16, gateTop + 14, 80, 22);
  ctx.strokeRect(16, gateTop + 14, 80, 22);
  ctx.fillStyle = '#ffd84d';
  ctx.font = '700 13px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('蛙村城门', 56, gateTop + 30);

  // Damage cracks & smoke when damaged
  if (ratio < 0.7) {
    ctx.strokeStyle = '#1b0d06';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, gateTop + 92);
    ctx.lineTo(48, gateTop + 116);
    ctx.lineTo(38, gateTop + 148);
    ctx.lineTo(66, gateTop + 178);
    ctx.stroke();
  }
  if (ratio < 0.5) {
    const puffY = gateTop + 56 - ((game.time * 38) % 52);
    ctx.fillStyle = 'rgba(60, 60, 65, 0.55)';
    ctx.beginPath();
    ctx.arc(54 + Math.sin(game.time * 3) * 8, puffY, 16, 0, Math.PI * 2);
    ctx.arc(82 + Math.cos(game.time * 2.5) * 6, puffY + 14, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gate HP bar right above the gate
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fillRect(10, gateTop - 16, 94, 12);
  ctx.fillStyle = ratio > 0.4 ? '#7dff6b' : '#ff4d4d';
  ctx.fillRect(12, gateTop - 14, Math.round(90 * ratio), 8);
  ctx.restore();
}

export function renderExtraModeHud(ctx, game) {
  const mode = game.mode;
  if (!mode || mode.type === 'campaign') return;

  ctx.save();
  if (mode.type === 'boss_rush') {
    ctx.fillStyle = 'rgba(20, 10, 10, 0.78)';
    ctx.fillRect(VIEW_WIDTH / 2 - 140, 58, 280, 26);
    ctx.strokeStyle = '#ff9b42';
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW_WIDTH / 2 - 140, 58, 280, 26);
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 13px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`BOSS RUSH ${mode.bossRush.stageIndex + 1}/8 · ${mode.bossRush.elapsed.toFixed(1)}s`, VIEW_WIDTH / 2, 76);
  } else if (mode.type === 'endless') {
    const en = mode.endless;
    ctx.fillStyle = 'rgba(12, 24, 16, 0.82)';
    ctx.fillRect(VIEW_WIDTH / 2 - 155, 58, 310, 28);
    ctx.strokeStyle = '#7dff6b';
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW_WIDTH / 2 - 155, 58, 310, 28);
    ctx.fillStyle = '#b8ff6b';
    ctx.font = '700 13px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`守护蛙村 · 第 ${en.wave} 波 · 城门 HP ${en.villageHp}/${en.maxVillageHp}`, VIEW_WIDTH / 2, 77);
  } else if (mode.type === 'daily' && mode.daily) {
    ctx.fillStyle = 'rgba(10, 22, 36, 0.82)';
    ctx.fillRect(VIEW_WIDTH / 2 - 165, 58, 330, 26);
    ctx.strokeStyle = '#6ef2ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(VIEW_WIDTH / 2 - 165, 58, 330, 26);
    ctx.fillStyle = '#6ef2ff';
    ctx.font = '700 12px "Microsoft YaHei", Consolas, sans-serif';
    ctx.textAlign = 'center';
    const mods = mode.daily.modifiers.map((m) => m.name).join(' + ');
    ctx.fillText(`每日挑战 ${mode.daily.dateKey} · ${mods}`, VIEW_WIDTH / 2, 75);
  }
  ctx.restore();
}
