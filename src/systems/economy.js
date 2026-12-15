// W2.0: Tadpole Coin Economy, Weapon Upgrades Lv.1~3, Kill VFX Registry, Radio Daily Multipliers & Character Shop

import { getDifficultyProfile } from './difficulty.js';

export const WEAPON_UPGRADE_COSTS = [200, 260, 340]; // Lv0->1: 200(保T9), Lv1->2: 260(原350), Lv2->3: 340(原500)
export const MAX_WEAPON_UPGRADE_LVL = 3;

export const WEAPON_LV3_SPECIALS = Object.freeze({
  H: { id: 'pierce', label: '穿甲重弹（穿透敌群）' },
  F: { id: 'double_fire_zone', label: '双倍留火（地面灼烧区）' },
  S: { id: 'heavy_knockback', label: '震荡击退（强力击飞+破盾）' },
  R: { id: 'mega_splash', label: '高爆弹头（溅射范围+40%）' },
  L: { id: 'crit_beam', label: '超载暴击（激光伤害+35%）' },
  C: { id: 'extra_arc', label: '超导连锁（电弧跳数+2）' },
  G: { id: 'triple_swarm', label: '三联蜂群（每次发射3枚追踪弹）' },
});

export const KILL_VFX_STYLES = [
  { id: 'default', label: '默认击杀', cost: 0, color: '#ffe55c', desc: '经典像素爆炸与羊毛飞散' },
  { id: 'fireworks', label: '像素烟花', cost: 180, color: '#ff6bd6', desc: '击杀绽放彩色像素烟花星环' },
  { id: 'blizzard', label: '羊毛暴风雪', cost: 220, color: '#b8f4ff', desc: '漫天冰晶羊毛旋风席卷屏幕' },
  { id: 'roast', label: '烤全羊特效', cost: 240, color: '#ff8a2b', desc: '炽热炙烤火柱配香喷喷跳字' },
  { id: 'lightning', label: '闪电链爆裂', cost: 280, color: '#6ef2ff', desc: '天降雷霆电弧四射炸裂' },
];

export const CHARACTER_RECRUIT_COSTS = Object.freeze({
  red: 240,
  bull: 320,
  tree: 400,
});

export const CHARACTER_PASSIVE_UPGRADE_COSTS = [150, 250]; // Lv0->1: 150(原220), Lv1->2: 250(原360)

export function getWeaponUpgradeLevel(weaponKey, saveData = null) {
  const raw = Number(saveData?.village?.weaponUpgrades?.[weaponKey] || 0);
  return Math.max(0, Math.min(MAX_WEAPON_UPGRADE_LVL, Math.floor(raw)));
}

/**
 * Returns effective modifiers for a weapon's upgrade level (0..3).
 * Preserves Lv1 = 1.3x ammo (130 -> 169 for H gun) for full T9 compatibility.
 */
export function getWeaponUpgradeSpec(weaponKey, saveData = null) {
  const level = getWeaponUpgradeLevel(weaponKey, saveData);
  const ammoMult = level === 0 ? 1.0 : level === 1 ? 1.3 : 1.6;
  const speedMult = level >= 2 ? 1.25 : 1.0;
  const rangeMult = level >= 2 ? 1.25 : 1.0;
  const lv3Special = level >= 3 ? (WEAPON_LV3_SPECIALS[weaponKey]?.id || null) : null;
  return { level, ammoMult, speedMult, rangeMult, lv3Special };
}

export function getRadioBuildingLevel(saveData) {
  const savedLvl = Number(saveData?.village?.buildings?.radio || 1);
  if (savedLvl >= 3) return 3;
  const rescued = Number(saveData?.stats?.totalPowsRescued || 0);
  return Math.max(savedLvl, rescued >= 15 ? 2 : 1);
}

export function getRadioDailyCoinMult(saveData) {
  const lvl = getRadioBuildingLevel(saveData);
  if (lvl >= 3) return 1.5;
  if (lvl >= 2) return 1.25;
  return 1.0;
}

export function getDailyClearCoins(rank, saveData) {
  const baseByRank = { S: 160, A: 120, B: 90, C: 65 };
  const base = baseByRank[rank] || 65;
  return Math.round(base * getRadioDailyCoinMult(saveData));
}

export function getEquippedKillVfx(saveData) {
  return saveData?.village?.cosmetics?.killVfx || 'default';
}

export function isKillVfxOwned(saveData, styleId) {
  if (!styleId || styleId === 'default') return true;
  const owned = saveData?.village?.ownedCosmetics;
  return Array.isArray(owned) && owned.includes(styleId);
}

/**
 * Spawns magnetic collectible Tadpole Coin entities into game.pickups.
 * Boss Rush skips coin drops to preserve strict zero-save-pollution guarantees.
 */
export function spawnTadpoleCoins(game, x, y, count = 1, valueEach = 5) {
  if (!game || !game.pickups || count <= 0) return;
  if (game.mode?.type === 'boss_rush') return;
  for (let i = 0; i < count; i++) {
    const spreadVx = count === 1
      ? (game.nextRandom() - 0.5) * 90
      : ((i / Math.max(1, count - 1)) - 0.5) * 190 + (game.nextRandom() - 0.5) * 40;
    game.pickups.push({
      kind: 'COIN',
      x,
      y,
      value: valueEach,
      magnet: true,
      vx: spreadVx,
      vy: -(210 + game.nextRandom() * 110),
      bob: game.nextFxRandom() * 6,
      life: 22,
    });
  }
}

export function collectTadpoleCoin(game, pk) {
  if (!game || !pk) return 0;
  const diffMult = getDifficultyProfile(game).coinMult || 1.0;
  const radioMult = game.mode?.type === 'daily' ? getRadioDailyCoinMult(game.save) : 1.0;
  const baseVal = Number(pk.value) || 5;
  const gain = Math.max(1, Math.round(baseVal * diffMult * radioMult));

  if (game.runStats) {
    game.runStats.coinsCollected = (game.runStats.coinsCollected || 0) + gain;
  }
  if (game.save && game.mode?.type !== 'boss_rush') {
    game.save.coins = (game.save.coins || 0) + gain;
    if (game.saveSystem?.persistDeferred) game.saveSystem.persistDeferred();
    else game.saveSystem?.persist();
  }
  game.audio?.playPickup(false);
  game.particles?.spawnHitSparks(pk.x, pk.y - 16, '#ffe55c', 6);
  game.particles?.addPopup(pk.x, pk.y - 38, `+${gain} 币`, '#ffe55c', 0.95);
  return gain;
}

/**
 * Triggers equipped Tailor Kill VFX cosmetic at enemy death coordinates.
 */
export function playKillVfx(game, x, y, enemy = null) {
  const style = getEquippedKillVfx(game?.save);
  if (!style || style === 'default' || !game?.particles) return;

  if (style === 'fireworks') {
    const colors = ['#ff5ce6', '#ffe94d', '#5cf2ff', '#7dff6b', '#ff6b4a'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const spd = 110 + (i % 3) * 55;
      game.particles.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        radius: 4 + (i % 2) * 2,
        color: colors[i % colors.length],
        life: 0.45,
        maxLife: 0.45,
        gravity: 220,
      });
    }
  } else if (style === 'blizzard') {
    game.particles.spawnWoolPuff(x, y, 16);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      game.particles.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(ang) * 140,
        vy: Math.sin(ang) * 140 - 60,
        radius: 4.5,
        color: i % 2 === 0 ? '#ffffff' : '#9ef4ff',
        life: 0.55,
        maxLife: 0.55,
        gravity: 90,
      });
    }
  } else if (style === 'roast') {
    for (let i = 0; i < 8; i++) {
      game.particles.spawnFlamePuff(x + (i - 3.5) * 8, y, (i - 3.5) * 22, -130 - (i % 3) * 35, 13);
    }
    if (!enemy?.isMidBoss) {
      game.particles.addPopup(x, y - 42, '烤全羊+香!', '#ff9638', 0.9);
    }
  } else if (style === 'lightning') {
    game.particles.spawnLightningBolt(x, Math.max(20, y - 180), x, y, '#6ef2ff', 0.24);
    game.particles.spawnLightningBolt(x, y, x - 48, y + 18, '#ffe94d', 0.2);
    game.particles.spawnLightningBolt(x, y, x + 48, y + 18, '#ffe94d', 0.2);
    game.particles.spawnHitSparks(x, y, '#72f4ff', 10);
  }
}
