// T8a/T8b: Universal 3-Phase Boss Controller & Crack Framework
// Thresholds: P1 (100%~66%), P2 (66%~33%), P3 (33%~0% + sceneChanged = true)
// Crack state: boss.crackedTimer = 3.0s, stunned + 2x incoming damage.

import { initBossIntro, updateBossIntro } from './bossIntro.js';
import { STAGES, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../level.js';
import { triggerBossFinalHit } from '../systems/juice.js';
import { initBoss1to4, updateBoss1to4, renderBoss1to4Bg, renderBoss1to4Fg } from './boss1to4.js';
import { renderBossCrackedVfx, METEOR_SPAWN_DRIFT_X } from '../render/vfxRenderer.js';
import { exitForm } from '../systems/frogForms.js';
import { CHAR_POISON_CFG } from '../systems/characters.js';
import { refreshComboTimer, SCORING_CFG } from '../systems/scoring.js';
import { logEvent } from '../systems/setPieces.js';
import { getPartAnchorWorld, initBossParts, syncPartsToPhase, findPartAt, applyPartDamage, updateBossParts, isMoveEnabled } from './bossParts.js';

export const BOSS_CFG = {
  P2_RATIO: 0.66,
  P3_RATIO: 0.33,
  CRACK_DURATION: 3.0,
  CRACK_DMG_MULT: 2.0,
  ATTACK_WINDUP_SEC: 0.35, // 常规直发弹幕(volley/spread/torpedo/ring)前摇蓄力时长(秒，从attack后摇扣除)
  ATTACK_MIN_RECOVERY: 0.75, // 扣除前摇后保留的最小后摇时长(秒)
  BOMB_RUN_WINDUP_SEC: 0.42, // 天空飞艇地毯式轰炸起飞前摇时长(秒)
  PHASE_DROP_MIN_HP: 900,    // 触发转阶段空投火力补给的 Boss 血量阈值(M6/M7/M8)
  DPS_CAP_BASE_RATIO: 0.14,  // 常规态 1 秒滚动 DPS 软上限占最大血量比例
  DPS_CAP_BASE_MIN: 45,      // 常规态 1 秒滚动 DPS 软上限保底值
  DPS_CAP_CRACK_RATIO: 0.24, // 破防期 1 秒滚动 DPS 软上限占最大血量比例
  DPS_CAP_CRACK_MIN: 75,     // 破防期 1 秒滚动 DPS 软上限保底值
  BOSS_DEATH_COIN_COUNT: 8,  // Boss 击杀金币雨枚数（每枚 10 币，共 +80 币）
  BOSS_DEATH_COIN_VALUE: 10, // Boss 击杀金币雨单枚面额
};

export const BOSS_PHASE_SPRITES = {
  valley: ['bossValleyP1', 'bossValleyP2', 'bossValleyP3'],
  desert: ['bossDesertP1', 'bossDesertP2', 'bossDesertP3'],
  oasis: ['bossOasisP1', 'bossOasisP2', 'bossOasisP3'],
  cave: ['bossCaveP1', 'bossCaveP2', 'bossCaveP3'],
  ocean: ['bossOceanP1', 'bossOceanP2', 'bossOceanP3'],
  deepsea: ['bossDeepseaP1', 'bossDeepseaP2', 'bossDeepseaP3'],
  sky: ['bossSkyP1', 'bossSkyP2', 'bossSkyP3'],
  space: ['bossSpaceP1', 'bossSpaceP2', 'bossSpaceP3'],
};

const PHASE3_BANNERS = {
  valley: '石桥坍塌！战车坠河！',
  desert: '沙暴蔽日！锁定蝎眼！',
  oasis: '洪峰来袭！鳄艇失控！',
  cave: '地层塌陷！坠入熔核！',
  ocean: '舰体断裂！倾斜甲板！',
  deepsea: '巨鲸翻身！深渊翻转！',
  sky: '气囊破裂！高空坠战！',
  space: '机甲弹出！饿羊真身！',
};

// Optional hook for T8b (Boss 5~8)
let _boss5to8Hooks = null;
export function registerBoss5to8Hooks(hooks) {
  _boss5to8Hooks = hooks;
}

// W1.0: Per-stage P3 custom attack registry ({ tryAttack(game, roll) -> bool, updateState(game, dt) })
const P3_HANDLERS = Object.create(null);
export function registerBossP3Handler(stageId, handler) {
  P3_HANDLERS[stageId] = handler;
}

export function initBossController(game) {
  const b = game.boss;
  if (!b) return;
  b.phase = 1;
  b.sceneChanged = false;
  b.crackedTimer = 0;
  b.crackProps = [];
  b.phase3Timer = 0;
  b._phase2Announced = false;
  b._phase3Announced = false;

  const sid = game.stage?.id;
  if (sid === 'valley' || sid === 'desert' || sid === 'oasis' || sid === 'cave') {
    initBoss1to4(game);
  } else if (_boss5to8Hooks && _boss5to8Hooks.init) {
    _boss5to8Hooks.init(game);
  }
  initBossParts(game);
  initBossIntro(game);
}

export function getBossPhaseSpriteKey(game) {
  const b = game.boss;
  const sid = game.stage?.id;
  const set = BOSS_PHASE_SPRITES[sid];
  if (set) {
    const idx = Math.max(0, Math.min(2, (b.phase || 1) - 1));
    if (idx === 1 && !b.dead && Array.isArray(b.parts)) {
      // W6-M9: P2a/P2b variant by the broken part's slot (falls back to the legacy P2 sprite when not loaded)
      const bp = b.parts.find((p) => p.broken);
      const vKey = bp ? set[0].replace('P1', 'P2' + bp.slot) : null;
      if (vKey && game.assets?.images?.[vKey]) return vKey;
    }
    const key = set[idx];
    if (game.assets?.images?.[key]) return key;
  }
  const bc = game.stage?.boss;
  if (!bc) return 'bossIdle';
  if (b.dead) return bc.wreckKey;
  if (b.fireAnim > 0) return bc.fireKey;
  if (b.phase >= 2) return bc.damagedKey;
  return bc.spriteKey;
}

export function getBossDamageMultiplier(game) {
  return (game.boss && game.boss.crackedTimer > 0) ? BOSS_CFG.CRACK_DMG_MULT : 1.0;
}

export function triggerBossCrack(game, label = '破防！伤害×2！') {
  const b = game.boss;
  if (!b || !b.active || b.dead) return false;
  b.crackedTimer = BOSS_CFG.CRACK_DURATION;
  b.state = 'cracked';
  b.stateTimer = BOSS_CFG.CRACK_DURATION;
  b.vx = 0;
  b._windupFireFn = null;
  b._windupMoveId = null;
  b._windupPartId = null;
  b._bombWindup = 0;
  game.shake = Math.max(game.shake, 11);
  game.audio.playExplosion(true);
  if (typeof game.triggerFanfare === 'function') game.triggerFanfare('crack');
  game.particles.spawnHitSparks(b.x, b.y - 120, '#ffe94d', 20);
  game.particles.addPopup(b.x, b.y - 190, label, '#ffe94d', 1.35);
  return true;
}

export function syncBossPhase(game) {
  const b = game.boss;
  if (!b || !b.active || b.dead) return;
  const ratio = b.hp / Math.max(1, b.maxHp);

  if (ratio <= BOSS_CFG.P3_RATIO && b.phase < 3) {
    b.phase = 3;
    b.sceneChanged = true;
    if (!b._phase3Announced) {
      b._phase3Announced = true;
      const sid = game.stage?.id;
      const sub = PHASE3_BANNERS[sid] || '最终形态觉醒！';
      game.showBanner('FINAL PHASE!!', sub, '#ff3b5c', 2.2, 'warning');
      game.audio.playBossWarning();
      game.audio?.announce('final_phase');
      game.audio?.setBgmIntensity?.(1);
      game.shake = Math.max(game.shake, 12);
      if (sid === 'oasis' && game.mechanic && game.mechanic.id === 'oasis') {
        game.mechanic.bossFlood = true;
      }
      if (b.maxHp >= BOSS_CFG.PHASE_DROP_MIN_HP) {
        const dx = (b.arenaLeft || 0) + 180;
        const dy = GROUND_Y - 180;
        game._spawnPickup?.('WEAPON', dx, dy);
        game.particles?.addPopup?.(dx, dy - 26, '空投火力补给!', '#ffe94d', 1.3);
      }
    }
  } else if (ratio <= BOSS_CFG.P2_RATIO && b.phase < 2) {
    b.phase = 2;
    if (!b._phase2Announced) {
      b._phase2Announced = true;
      game.showBanner('PHASE 2!!', `${game.stage.boss.name} 受损暴走！`, '#ff6a38', 1.9, 'warning');
      game.audio.playBossWarning();
      game.shake = Math.max(game.shake, 9);
      if (b.maxHp >= BOSS_CFG.PHASE_DROP_MIN_HP) {
        const dx = (b.arenaLeft || 0) + 180;
        const dy = GROUND_Y - 180;
        game._spawnPickup?.('WEAPON', dx, dy);
        game.particles?.addPopup?.(dx, dy - 26, '空投火力补给!', '#ffe94d', 1.3);
      }
    }
  }
  syncPartsToPhase(game);
}

export function updateBossController(game, dt) {
  const b = game.boss;
  if (!b || !b.active || b.dead) return false;

  syncBossPhase(game);
  syncPartsToPhase(game);
  updateBossParts(game, dt);
  if (b.sceneChanged) b.phase3Timer = (b.phase3Timer || 0) + dt;

  // Stage-specific crack props & mechanics
  const sid = game.stage?.id;
  if (sid === 'valley' || sid === 'desert' || sid === 'oasis' || sid === 'cave') {
    updateBoss1to4(game, dt);
  } else if (_boss5to8Hooks && _boss5to8Hooks.update) {
    _boss5to8Hooks.update(game, dt);
  }

  // Cracked stun overrides normal Boss AI
  if (b.crackedTimer > 0) {
    b.crackedTimer = Math.max(0, b.crackedTimer - dt);
    if (game.nextFxRandom() < 0.45) {
      game.particles.spawnHitSparks(
        b.x + (game.nextFxRandom() - 0.5) * 110,
        b.y - 110 + (game.nextFxRandom() - 0.5) * 70,
        '#ffe94d',
        2
      );
    }
    if (b.crackedTimer <= 0 && b.state === 'cracked') {
      b.state = 'patrol';
      b.stateTimer = 0.8;
    }
    return true;
  }

  return false;
}

export function renderBossControllerBg(game, ctx) {
  const b = game.boss;
  if (!b || !b.active) return;
  const sid = game.stage?.id;
  if (sid === 'valley' || sid === 'desert' || sid === 'oasis' || sid === 'cave') {
    renderBoss1to4Bg(game, ctx);
  } else if (_boss5to8Hooks && _boss5to8Hooks.renderBg) {
    _boss5to8Hooks.renderBg(game, ctx);
  }
}

export function renderBossControllerFg(game, ctx) {
  const b = game.boss;
  if (!b || !b.active) return;
  const sid = game.stage?.id;
  if (sid === 'valley' || sid === 'desert' || sid === 'oasis' || sid === 'cave') {
    renderBoss1to4Fg(game, ctx);
  } else if (_boss5to8Hooks && _boss5to8Hooks.renderFg) {
    _boss5to8Hooks.renderFg(game, ctx);
  }

  // Universal Cracked Stunned Indicator
  if (b.crackedTimer > 0 && !b.dead) {
    renderBossCrackedVfx(ctx, b.x - game.camX, b.y, b.crackedTimer, game.time || 0);
  }
}

// ==================== W1.0: EXTRACTED BOSS CORE COMBAT & ATTACK ENGINE ====================

export function damageBoss(game, dmg, hx, hy, opts = null) {
  const b = game.boss;
  if (!b.active || b.dead) return;
  let finalDmg = dmg * getBossDamageMultiplier(game) * (game.dailyDamageMult || 1.0);

  // Guard against sub-3s meltdowns from stacked overdrive + crack + multi-pellet/fusion spam,
  // while keeping single-hit checks (e.g. crack 2x = 20, reflected stinger) & debug instant-kill (>=500) exact.
  if (dmg < 500) {
    // 1) W6-M9 S7: fully immune during the 'enter' state (2.0s intro): grey spark only, no hp / part damage.
    //    Still runs syncBossPhase (legacy tests write hp directly to force a phase).
    if (b.state === 'enter') {
      game.particles.spawnHitSparks(hx, hy, '#9aa0a8', 5);
      game.audio.playShieldHit();
      syncBossPhase(game);
      return;
    }
    // 2) Rolling 1-second DPS soft cap: first 14% maxHp/sec deals full damage; excess is softened to 25%
    const now = game.time || 0;
    if (!Array.isArray(b._dmgWindow)) b._dmgWindow = [];
    let recent = 0;
    for (let i = b._dmgWindow.length - 1; i >= 0; i--) {
      if (now - b._dmgWindow[i].t > 1.0) {
        b._dmgWindow.splice(i, 1);
      } else {
        recent += b._dmgWindow[i].d;
      }
    }
    const softBudget = b.crackedTimer > 0
      ? Math.max(BOSS_CFG.DPS_CAP_CRACK_MIN, b.maxHp * BOSS_CFG.DPS_CAP_CRACK_RATIO)
      : Math.max(BOSS_CFG.DPS_CAP_BASE_MIN, b.maxHp * BOSS_CFG.DPS_CAP_BASE_RATIO);
    const fullRoom = Math.max(0, softBudget - recent);
    if (finalDmg > fullRoom && !opts?.capExempt) { // W6-M7 S1b: vehicle ram skips the softening but is still booked below
      finalDmg = fullRoom + (finalDmg - fullRoom) * 0.25;
    }
    b._dmgWindow.push({ t: now, d: finalDmg });
  }

  if (game._instantShot) game._instantShot.hit = true;
  if (b.poisonTimer > 0 && !opts?.isPoisonTick) {
    b.poisonTimer = Math.min(CHAR_POISON_CFG.DURATION, b.poisonTimer + CHAR_POISON_CFG.EXTEND_PER_HIT);
    if (game.player?.characterId === 'red' && (game.player?.charPassiveLevel || 0) >= 1) {
      finalDmg *= CHAR_POISON_CFG.LV1_VULN_MULT;
    }
  }
  b.hp -= finalDmg;
  if (dmg < 500) refreshComboTimer(game, SCORING_CFG.BOSS_HOLD_THROTTLE);
  game.audio.playHitImpact('metal', 0, b.hp <= 0);
  b.flash = 0.08;
  // W6-M9: part routing. opts.part (id) > opts.noPart > hit-point lookup; debug instakill (>=500) only hits the body.
  let hitPart = null;
  if (dmg < 500 && !opts?.noPart && Array.isArray(b.parts)) {
    hitPart = opts?.part ? (b.parts.find((p) => p.id === opts.part && !p.broken) || null) : findPartAt(game, hx, hy);
  }
  game.particles.spawnHitSparks(hx, hy, hitPart ? '#ffffff' : (b.crackedTimer > 0 ? '#ffe94d' : '#ffbe3d'), 8);
  if (hitPart) applyPartDamage(game, hitPart, finalDmg);

  syncBossPhase(game);

  if (b.hp <= 0) {
    b.hp = 0;
    b.dead = true;
    b.state = 'dying';
    b.dyingTimer = 2.5;
    b.explodeTick = 0.05;
    b.explodeCount = 0;
    b._dyingTotal = 0;
    b._finaleImplode = 0;
    b._finaleChargeSfx = false;
    b._finaleDetonated = false;
    game.enemyBullets = [];
    game.enemies = [];
    game.bossHazards = [];
    game.state = 'victory_seq';
    if (game.player?.form) exitForm(game, 'stage_end');
    triggerBossFinalHit(game);
    const isFinal = game.stageIndex === STAGES.length - 1;
    const bossPts = isFinal ? 15000 : 5000 + game.stageIndex * 1000;
    game.addScore(bossPts, b.x, b.y - 160, `BOSS DESTROYED! +${bossPts}`, '#ffe94d');
    const beforeCoins = (game.pickups || []).length;
    game.spawnTadpoleCoins?.(b.x, b.y - 120, BOSS_CFG.BOSS_DEATH_COIN_COUNT, BOSS_CFG.BOSS_DEATH_COIN_VALUE);
    for (let ci = beforeCoins; ci < (game.pickups || []).length; ci++) {
      game.pickups[ci].bossCoin = true;
    }
    game.audio.stopBgm();
    game.audio.playMissionComplete(isFinal);
    game.audio?.announce(isFinal ? 'victory' : 'clear');
    game.showBanner(
      isFinal ? 'GALACTIC VICTORY!!' : `MISSION ${game.stage.missionNum} COMPLETE!`,
      `${game.stage.boss.name} 已被彻底击毁！`,
      '#8eff6b',
      2.6,
      'normal',
      { major: true }
    );
  }
}

// W6-M9 S2: move table. Cumulative weights copied from the old if-chain (same order), so with all parts alive roll -> move is
// identical to before. A part breaking removes its bound moves (isMoveEnabled) and the remaining weights are renormalized.
export const BOSS_MOVES = {
  ram_tank: {
    p1: [['volley', 0.72], ['mortar', 0.28]],
    p2: [['charge', 0.38], ['volley', 0.34], ['mortar', 0.28]],
  },
  scorpion: { p1: [['laser', 0.42], ['mortar', 0.33], ['lunge', 0.25]] },
  hydro_barge: { p1: [['spread', 0.45], ['mortar', 0.33], ['rush', 0.22]] },
  drill_quake: { p1: [['quake', 0.42], ['spread', 0.32], ['drill', 0.26]] },
  dreadnought: { p1: [['volley', 0.45], ['mortar', 0.30], ['torpedo', 0.25]] },
  kraken_sub: { p1: [['homing', 0.44], ['ring', 0.34], ['mortar', 0.22]] },
  sky_zeppelin: { p1: [['bomb', 0.38], ['vlaser', 0.34], ['spread', 0.28]] },
  galactic_emperor: { p1: [['hlaser', 0.34], ['ring', 0.32], ['homing', 0.34]] },
};

const atk = (game, t, fn) => { const b = game.boss; b.state = 'attack'; b.stateTimer = t; fn(game); };
const atkWindup = (game, moveId, t, fn, color = '#ffe05c') => {
  const b = game.boss;
  const part = Array.isArray(b.parts) ? b.parts.find((p) => !p.broken && p.moves.includes(moveId)) : null;
  b.state = 'attack_windup';
  b.stateTimer = BOSS_CFG.ATTACK_WINDUP_SEC;
  b._windupMax = BOSS_CFG.ATTACK_WINDUP_SEC;
  b._windupMoveId = moveId;
  b._windupPartId = part ? part.id : null;
  b._windupAfterTime = Math.max(BOSS_CFG.ATTACK_MIN_RECOVERY, t - BOSS_CFG.ATTACK_WINDUP_SEC);
  b._windupFireFn = fn;
  b._windupColor = color;
  game.audio?.playEnemyTelegraph?.('astro');
};

export function getBossWindupAnchor(game) {
  const b = game.boss;
  if (!b) return { x: 0, y: 0 };
  if (b.state === 'bomb_run') {
    const bay = b.parts?.find((p) => !p.broken && p.id === 'bomb_bay');
    return bay ? getPartAnchorWorld(game, bay) : { x: b.x, y: b.y - 10 };
  }
  if (b._windupPartId) {
    const p = b.parts?.find((x) => !x.broken && x.id === b._windupPartId);
    if (p) return getPartAnchorWorld(game, p);
  }
  const id = b._windupMoveId;
  if (id === 'volley') return { x: b.x - 105, y: b.y - 155 };
  if (id === 'spread') return { x: b.x - 95, y: b.y - 125 };
  if (id === 'torpedo') return { x: b.x - 110, y: GROUND_Y - 56 };
  return { x: b.x - 40, y: b.y - 120 };
}

// pattern -> move id -> starter (each is the body of the old branch)
const MOVE_START = {
  ram_tank: {
    charge: (g) => startBossCharge(g, '⚠ RAM CHARGE! 跳上平台躲避!'),
    volley: (g) => atkWindup(g, 'volley', 1.3, bossFireVolley, '#ffae38'),
    mortar: (g) => atk(g, 1.5, bossFireMortar),
  },
  scorpion: {
    laser: (g) => startBossLaser(g, 'horizontal', g.boss.y - 165, '#ffae38'),
    mortar: (g) => atk(g, 1.3, bossFireMortar),
    lunge: (g) => startBossCharge(g, '⚠ SCORPION LUNGE! 跳上平台躲避!'),
  },
  hydro_barge: {
    spread: (g) => atkWindup(g, 'spread', 1.3, (x) => bossFireSpread(x, 5, '#4df2ff', 330), '#4df2ff'),
    mortar: (g) => atk(g, 1.4, bossFireMortar),
    rush: (g) => startBossCharge(g, '⚠ HYDRO RUSH! 冲锋水艇来袭!'),
  },
  drill_quake: {
    quake: (g) => startStalactiteQuake(g),
    spread: (g) => atkWindup(g, 'spread', 1.3, (x) => bossFireSpread(x, 5, '#c07bff', 320), '#c07bff'),
    drill: (g) => startBossCharge(g, '⚠ MEGA DRILL CHARGE! 巨钻突刺!'),
  },
  dreadnought: {
    volley: (g) => atkWindup(g, 'volley', 1.35, bossFireVolley, '#ffae38'),
    mortar: (g) => atk(g, 1.4, bossFireMortar),
    torpedo: (g) => atkWindup(g, 'torpedo', 1.4, bossFireSeaTorpedoes, '#ff6b4a'),
  },
  kraken_sub: {
    homing: (g) => atk(g, 1.35, bossFireHomingTorpedoes),
    ring: (g) => atkWindup(g, 'ring', 1.4, (x) => bossFireRadialRing(x, x.boss.phase >= 2 ? 10 : 7, '#4df2ff'), '#4df2ff'),
    mortar: (g) => atk(g, 1.3, bossFireMortar),
  },
  sky_zeppelin: {
    bomb: (g) => startZeppelinBombRun(g),
    vlaser: (g) => startBossLaser(g, 'vertical', g.player.x, '#5cf2ff'),
    spread: (g) => atkWindup(g, 'spread', 1.25, (x) => bossFireSpread(x, 5, '#ff8c2b', 340), '#ff8c2b'),
  },
  galactic_emperor: {
    hlaser: (g) => startBossLaser(g, 'horizontal', Math.max(190, Math.min(GROUND_Y - 50, g.player.y - 40)), '#ff3b7c'),
    ring: (g) => atkWindup(g, 'ring', 1.25, (x) => bossFireRadialRing(x, x.boss.phase >= 2 ? 12 : 8, '#d67bff'), '#d67bff'),
    homing: (g) => atk(g, 1.3, bossFireHomingTorpedoes),
  },
};

// Returns the move id for this roll (parts-filtered, weights renormalized) or null when nothing is enabled.
export function pickBossMove(game, roll) {
  const b = game.boss;
  const cfg = BOSS_MOVES[b.pattern] || BOSS_MOVES.ram_tank;
  const list = (b.phase >= 2 && cfg.p2) ? cfg.p2 : cfg.p1;
  const live = list.filter(([id]) => isMoveEnabled(game, id));
  if (!live.length) return null;
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  const total = r6(live.reduce((s, m) => s + m[1], 0));
  const target = roll * total;
  let cum = 0;
  for (const [id, w] of live) {
    cum = r6(cum + w);
    if (target < cum) return id;
  }
  return live[live.length - 1][0];
}

export function startBossMove(game, id) {
  const table = MOVE_START[game.boss.pattern] || MOVE_START.ram_tank;
  const fn = table[id];
  if (fn) fn(game);
}

export function updateBossMain(game, dt) {
  const b = game.boss;
  if (!b.active || b.dead) return;
  if (b.flash > 0) b.flash -= dt;
  if (b.fireAnim > 0) b.fireAnim -= dt;

  if (updateBossController(game, dt)) return;

  if (b.phase >= 2 && game.nextFxRandom() < 0.35) {
    game.particles.spawnSmoke(b.x + (game.nextFxRandom() - 0.5) * 90, b.y - 130 - game.nextFxRandom() * 40, true, 12);
  }

  // Phase 2+ Reinforcements tailored to each biome!
  if (b.phase >= 2) {
    b.reinforceCd -= dt;
    if (b.reinforceCd <= 0 && game.enemies.length < 2) {
      b.reinforceCd = 7.2;
      logEvent(game, 'boss_move', 'summon');
      const stype = game.stage.boss.summonType || 'rifle';
      const isAir = stype === 'jet' || stype === 'ufo' || (stype === 'diver' && game.stage.swimMode);
      game._spawnEnemy({
        type: stype,
        x: b.arenaLeft + 160 + game.nextRandom() * 420,
        y: isAir ? 175 : 65,
        parachute: !isAir,
        swim: stype === 'diver' && game.stage.swimMode,
      });
    }
  }

  b.stateTimer -= dt;
  const isHoverBoss = b.pattern === 'kraken_sub' || b.pattern === 'sky_zeppelin' || b.pattern === 'galactic_emperor';
  const sid = game.stage?.id;
  const p3Handler = b.phase >= 3 ? P3_HANDLERS[sid] : null;

  if (typeof b.state === 'string' && b.state.startsWith('p3_') && p3Handler && typeof p3Handler.updateState === 'function') {
    p3Handler.updateState(game, dt);
  } else if (b.state === 'enter') {
    updateBossIntro(game, dt);
  } else if (b.state === 'patrol') {
    b.x = (b.targetX - 30) + Math.sin(game.time * 1.45) * 95;
    if (isHoverBoss) {
      b.y = b.baseY + Math.sin(game.time * 2.1) * 42;
    }
    if (b.stateTimer <= 0) {
      const roll = game.nextRandom();
      const handledP3 = p3Handler && typeof p3Handler.tryAttack === 'function' && p3Handler.tryAttack(game, roll);
      if (!handledP3) {
        const moveId = pickBossMove(game, roll);
        if (moveId) {
          logEvent(game, 'boss_move', moveId);
          startBossMove(game, moveId);
        } else {
          b.stateTimer = 0.6;
        }
      }
    }
  } else if (b.state === 'attack_windup') {
    if (b.stateTimer <= 0) {
      const fireFn = b._windupFireFn;
      const afterT = b._windupAfterTime || BOSS_CFG.ATTACK_MIN_RECOVERY;
      b._windupFireFn = null;
      b._windupMoveId = null;
      b._windupPartId = null;
      b.state = 'attack';
      b.stateTimer = afterT;
      if (typeof fireFn === 'function') fireFn(game);
    }
  } else if (b.state === 'attack') {
    if (b.stateTimer <= 0) { b.state = 'patrol'; b.stateTimer = b.phase >= 2 ? 1.05 : 1.55; }
  } else if (b.state === 'laser_windup') {
    if (b.stateTimer <= 0) {
      b.state = 'attack';
      b.stateTimer = 0.85;
      b.fireAnim = 0.7;
      game.audio.playBossLaser();
      game.shake = 9;
      if (b.laserAxis === 'horizontal') {
        game.particles.spawnLaserBeam(b.laserOriginX != null ? b.laserOriginX : b.x - 100, b.laserY, game.camX - 40, b.laserY, b.laserColor, 34, 0.45);
        if (Math.abs((game.player.y - 45 * game._playerHurtBox().scale) - b.laserY) < 42) game.hurtPlayer(26, { heavy: true });
      } else {
        game.particles.spawnLaserBeam(b.laserX, b.laserOriginY != null ? b.laserOriginY : b.y - 40, b.laserX, GROUND_Y + 10, b.laserColor, 36, 0.45);
        if (Math.abs(game.player.x - b.laserX) < 44 - (22 - game._playerHurtBox().halfW)) game.hurtPlayer(26, { heavy: true });
      }
    }
  } else if (b.state === 'charge_windup') {
    b.x += (game.nextFxRandom() - 0.5) * 4;
    if (game.nextFxRandom() < 0.5) game.particles.spawnDust(b.x + 70, b.y, 2);
    if (b.stateTimer <= 0) { b.state = 'charge'; b.stateTimer = 1.55; }
  } else if (b.state === 'charge') {
    b.x -= 460 * dt;
    if (game.nextFxRandom() < 0.45) game.particles.spawnDust(b.x + 80, b.y, 2);
    if (Math.abs(b.x - 50 - game.player.x) < 95 - (22 - game._playerHurtBox().halfW) && game.player.y > GROUND_Y - 95) game.hurtPlayer(28, { heavy: true });
    if (b.x <= b.arenaLeft + 160 || b.stateTimer <= 0) { b.state = 'return'; b.stateTimer = 1.75; game.shake = 7; }
  } else if (b.state === 'bomb_run') {
    // Sky Zeppelin carpet bombing pass (with brief internal telegraph windup)!
    if ((b._bombWindup || 0) > 0) {
      b._bombWindup = Math.max(0, b._bombWindup - dt);
      b.x += (game.nextFxRandom() - 0.5) * 3;
      return;
    }
    b.x -= 360 * dt;
    b.bombTick = (b.bombTick || 0) - dt;
    if (b.bombTick <= 0) {
      b.bombTick = 0.24;
      // W6-M9 S6: bombs drop from the bomb_bay anchor (fallback: old fixed offset when the part is gone).
      const bay = b.parts?.find((p) => p.id === 'bomb_bay');
      const bp = bay ? getPartAnchorWorld(game, bay) : { x: b.x, y: b.y - 10 };
      game.enemyBullets.push({
        kind: 'mortar', x: bp.x, y: bp.y,
        vx: -60, vy: 120, gravity: 420, r: 10, dmg: 20, life: 2.5,
      });
      game.audio.playGrenadeThrow();
    }
    if (b.x <= b.arenaLeft + 110 || b.stateTimer <= 0) { b.state = 'return'; b.stateTimer = 2.0; }
  } else if (b.state === 'return') {
    b.x += 270 * dt;
    if (b.x >= b.targetX || b.stateTimer <= 0) { b.state = 'patrol'; b.stateTimer = 1.3; }
  }

  // Body contact damage
  if (!b._noBodyContact && Math.abs(b.x - game.player.x) < 102 - (22 - game._playerHurtBox().halfW) && Math.abs((b.y - 100) - (game.player.y - 45 * game._playerHurtBox().scale)) < 98 && b.state !== 'enter') {
    game.hurtPlayer(20, { heavy: true });
  }
}

export function startBossCharge(game, msg) {
  const b = game.boss;
  b.state = 'charge_windup';
  b.stateTimer = 1.1;
  game.particles.addPopup(b.x - 40, b.y - 210, msg, '#ff4d3d', 1.2);
  game.audio.playBossWarning();
}

export function startBossLaser(game, axis, coord, color) {
  const b = game.boss;
  b.state = 'laser_windup';
  b.stateTimer = 0.95;
  b.laserAxis = axis;
  b.laserColor = color;
  if (axis === 'horizontal') b.laserY = coord;
  else b.laserX = coord;
  // W6-M9 S3: desert beam leaves from the tail stinger anchor (x only; hit line stays at laserY).
  const tail = game.stage?.id === 'desert' ? b.parts?.find((p) => p.id === 'tail') : null;
  // W6-M9 S6: space horizontal beam leaves from the arm_cannon muzzle; sky vertical beam starts at the nose_laser horn.
  const sid6 = game.stage?.id;
  const armC = sid6 === 'space' ? b.parts?.find((p) => p.id === 'arm_cannon') : null;
  const noseL = sid6 === 'sky' ? b.parts?.find((p) => p.id === 'nose_laser') : null;
  b.laserOriginX = axis === 'horizontal' && (tail || armC) ? getPartAnchorWorld(game, tail || armC).x : null;
  b.laserOriginY = axis === 'vertical' && noseL ? getPartAnchorWorld(game, noseL).y : null;
  game.audio.playBossWarning();
  game.particles.addPopup(b.x - 50, b.y - 200, '⚠ LASER BEAM! 闪避射线!', color, 1.2);
}

export function startZeppelinBombRun(game) {
  const b = game.boss;
  b.state = 'bomb_run';
  b._bombWindup = BOSS_CFG.BOMB_RUN_WINDUP_SEC;
  b.stateTimer = 1.85 + BOSS_CFG.BOMB_RUN_WINDUP_SEC;
  b.bombTick = 0.15;
  game.audio.playBossWarning();
  game.particles.addPopup(b.x - 40, b.y - 165, '⚠ CARPET BOMBING! 躲避轰炸!', '#ffbe3d', 1.2);
}

export function startStalactiteQuake(game) {
  const b = game.boss;
  b.state = 'attack';
  b.stateTimer = 1.5;
  b.fireAnim = 0.6;
  game.shake = 12;
  game.audio.playExplosion(true);
  const count = b.phase >= 2 ? 5 : 4;
  for (let i = 0; i < count; i++) {
    game.bossHazards.push({
      kind: 'stalactite',
      x: b.arenaLeft + 70 + i * 155 + game.nextRandom() * 55,
      timer: 0.85 + i * 0.12,
    });
  }
  // W6-M9 S4: quake is triggered by the crystal cluster: muzzle flash at its anchor.
  const cr = b.parts?.find((p) => p.id === 'crystals');
  if (cr) { const a = getPartAnchorWorld(game, cr); game.particles.spawnMuzzleFlash(a.x, a.y, 0, -1, 26, '#7fd8ff'); }
  game.particles.addPopup(b.x - 40, b.y - 200, '⚠ CAVERN QUAKE! 小心头顶落石!', '#c07bff', 1.2);
}

export function updateBossHazards(game, dt) {
  for (let i = game.bossHazards.length - 1; i >= 0; i--) {
    const hz = game.bossHazards[i];
    hz.timer -= dt;
    if (hz.timer <= 0) {
      const isShell = hz.kind === 'artillery' || hz.kind === 'meteor';
      game.enemyBullets.push({
        kind: isShell ? 'mortar' : 'stalactite',
        x: hz.kind === 'meteor' ? hz.x + METEOR_SPAWN_DRIFT_X : hz.x,
        y: 10,
        vx: hz.kind === 'meteor' ? -70 : 0,
        vy: isShell ? 280 : 320,
        gravity: isShell ? 420 : 520,
        r: 14,
        dmg: 20,
        life: 2.4,
      });
      game.bossHazards.splice(i, 1);
    }
  }
}

export function bossFireVolley(game) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('CANNON');
  const count = b.phase >= 2 ? 4 : 3;
  // W6-M9 S5: ocean volley leaves from the fore_turret muzzle (part anchor); other bosses keep the fixed offset.
  const fore = game.stage?.id === 'ocean' ? b.parts?.find((p) => p.id === 'fore_turret') : null;
  const vp = fore ? getPartAnchorWorld(game, fore) : { x: b.x - 105, y: b.y - 155 };
  for (let i = 0; i < count; i++) {
    const ang = Math.PI + (i - (count - 1) / 2) * 0.16;
    game.enemyBullets.push({
      kind: 'boss_orb', x: vp.x, y: vp.y,
      vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320 + 35, r: 11, dmg: 18, life: 3.2,
    });
  }
  game.particles.spawnMuzzleFlash(fore ? vp.x - 10 : b.x - 115, vp.y, -1, 0, 26);
  game.shake = 6;
}

export function bossFireSpread(game, count, color, speed) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('PLASMA');
  const total = b.phase >= 2 ? count + 2 : count;
  // W6-M9 S4: oasis/cave spread leaves from the turret muzzle (part anchor); other bosses keep the fixed offset.
  const sid = game.stage?.id;
  const turId = { oasis: 'turret', cave: 'turret', ocean: 'fore_turret' }[sid];  // S5: ocean P3 spread from the fore turret
  const tur = turId ? b.parts?.find((p) => p.id === turId) : null;
  const mp = tur ? getPartAnchorWorld(game, tur) : { x: b.x - 95, y: b.y - 125 };
  const baseAng = Math.atan2((game.player.y - 45) - mp.y, game.player.x - mp.x);
  for (let i = 0; i < total; i++) {
    const ang = baseAng + (i - (total - 1) / 2) * 0.19;
    game.enemyBullets.push({
      kind: 'plasma', x: mp.x, y: mp.y,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 10, dmg: 17, life: 3.2, color,
    });
  }
  game.particles.spawnMuzzleFlash(tur ? mp.x - 10 : b.x - 105, tur ? mp.y : b.y - 125, -1, 0, 22, color);
}

export function bossFireMortar(game) {
  const b = game.boss;
  b.fireAnim = 0.7;
  game.audio.playShot('R');
  const count = b.phase >= 2 ? 4 : 3;
  // W6-M9 S3: valley mortar leaves from the tail stacks muzzle (part anchor) instead of the old fixed offset.
  // W6-M9 S4: oasis mortar leaves from the rear_gun anchor. S5: ocean aft_turret, deepsea tower.
  const mortarPart = { valley: 'stacks', oasis: 'rear_gun', ocean: 'aft_turret', deepsea: 'tower' }[game.stage?.id];
  const stacks = mortarPart ? b.parts?.find((p) => p.id === mortarPart) : null;
  const mp = stacks ? getPartAnchorWorld(game, stacks) : { x: b.x - 95, y: b.y - 85 };
  for (let i = 0; i < count; i++) {
    game.enemyBullets.push({
      kind: 'mortar', x: mp.x, y: mp.y,
      vx: -(180 + i * 115 + game.nextRandom() * 45), vy: -(430 + i * 55),
      gravity: 690, r: 11, dmg: 20, life: 3.6,
    });
  }
  game.particles.spawnMuzzleFlash(stacks ? mp.x : b.x - 105, stacks ? mp.y : b.y - 85, -1, -0.5, 22);
}

export function bossFireSeaTorpedoes(game) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('TORPEDO');
  for (let i = 0; i < 3; i++) {
    game.enemyBullets.push({
      kind: 'rocket', x: b.x - 110, y: GROUND_Y - 22 - i * 34,
      vx: -(265 + i * 55), vy: 0, r: 10, dmg: 20, life: 3.5,
    });
  }
}

export function bossFireHomingTorpedoes(game) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('G');
  const count = b.phase >= 2 ? 3 : 2;
  // W6-M9 S5: deepsea homing torpedoes leave from the bow_tubes anchor (fanned vertically around it).
  // S6: space homing missiles leave from the shoulder_pods anchor.
  const tubeId = { deepsea: 'bow_tubes', space: 'shoulder_pods' }[game.stage?.id];
  const tubes = tubeId ? b.parts?.find((p) => p.id === tubeId) : null;
  const hp = tubes ? getPartAnchorWorld(game, tubes) : null;
  for (let i = 0; i < count; i++) {
    game.enemyBullets.push({
      kind: 'rocket', x: hp ? hp.x : b.x - 95, y: hp ? hp.y + (i - (count - 1) / 2) * 24 : b.y - 90 - i * 40,
      vx: -240, vy: (i - 1) * 90, r: 10, dmg: 18, life: 3.2, homing: true,
    });
  }
}

export function bossFireRadialRing(game, count, color) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('PLASMA');
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + game.time;
    game.enemyBullets.push({
      kind: 'plasma', x: b.x - 40, y: b.y - 120,
      vx: Math.cos(ang) * 245, vy: Math.sin(ang) * 245, r: 9, dmg: 16, life: 3.6, color,
    });
  }
}
