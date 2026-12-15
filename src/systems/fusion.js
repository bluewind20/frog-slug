// T10: Weapon Fusion System — 4 Fusion Weapons (FS, LC, GR, HC), Fire Zones, Shock DoT & Codex Tracking

import { GROUND_Y } from '../level.js';
import { getWeaponUpgradeLevel, getWeaponUpgradeSpec } from './economy.js';

export const SLIME_CFG = Object.freeze({
  COAT_SHOTS: 12,
  SLOW_MULT: 0.4,
  DURATION: 2.5,
  COAT_COOLDOWN: 5.0,
});

export const BASE_WEAPON_AMMO = {
  H: 130,
  S: 24,
  R: 20,
  L: 45,
  F: 75,
  C: 38,
  G: 30,
};

export const FUSION_CONSTANTS = {
  AMMO_MULTIPLIER: 0.6,
  UPGRADE_AMMO_STEP: 0.3,
  FS_PELLET_COUNT: 6,
  FS_SPREAD_RAD: 0.25,
  FS_VY_OFFSET: 20,              // 龙息霰弹平射下坠初速偏移（原 85，改善中远距落点）
  FS_GRAVITY_AY: 180,            // 龙息霰弹重力加速度（原 360，防止下层弹丸 100px 坠地）
  FS_FIRE_ZONE_DURATION: 2.0,
  FS_FIRE_ZONE_TICK: 0.4,
  FS_FIRE_ZONE_DMG: 1,
  FS_FIRE_ZONE_RADIUS: 54,
  LC_BEAM_LEN: 780,
  LC_MAX_REFRACT: 3,
  LC_REFRACT_RANGE: 320,
  LC_ENEMY_DMG: 6.2,             // 棱镜链光主光束对敌基础伤害（原 5.5）
  LC_BOSS_DMG: 6.8,              // 棱镜链光主光束对 Boss 基础伤害（原 6.0）
  LC_REFRACT_ENEMY_DMG: 4.9,     // 棱镜链光折射对敌基础伤害（原 4.4）
  LC_REFRACT_BOSS_DMG: 5.4,      // 棱镜链光折射对 Boss 基础伤害（原 4.8）
  GR_SPLIT_DELAY: 0.4,           // 保持 0.4s 分裂延迟以兼容 verify_T10
  GR_MINI_COUNT: 6,
  HC_SHOCK_DURATION: 3.0,
  HC_ENEMY_DPS: 1.5,
  HC_BOSS_DPS: 2.5,
  RECHARGE_RATIO: 0.5,           // 持融合枪拾取组成母枪补充弹药比例
  RECHARGE_CAP_MULT: 1.5,        // 融合充能弹药封顶倍率
  PROTECT_AMMO_RATIO: 0.25,      // 融合弹药高于此比例时保留融合枪、普通枪折算积分与金币
  LV2_SPEED_MULT: 1.2,           // 双母枪任一 Lv.2 继承弹速倍率
  LV2_RANGE_MULT: 1.2,           // 双母枪任一 Lv.2 继承射程倍率
  LV3_DMG_MULT: 1.22,            // 双母枪任一 Lv.3 继承融合增伤倍率
  PAIR_WEIGHT_MULT: 2.2,         // 持基础特种枪时可融合配对枪抽签权重倍率
};

export const FUSION_WEAPONS = {
  FS: {
    id: 'FS',
    pair: ['F', 'S'],
    name: 'DRAGON BREATH',
    cn: '龙息霰弹',
    sub: '扇形烈焰喷射，落地灼烧！',
    color: '#ff6a1a',
    iconKey: 'iconFFS',
    cd: 0.36,
  },
  LC: {
    id: 'LC',
    pair: ['L', 'C'],
    name: 'PRISM CHAIN',
    cn: '棱镜链光',
    sub: '折射激光穿透，连锁三敌！',
    color: '#5cf2ff',
    iconKey: 'iconFLC',
    cd: 0.24,
  },
  GR: {
    id: 'GR',
    pair: ['G', 'R'],
    name: 'HIVE MISSILE',
    cn: '蜂巢导弹',
    sub: '母弹空中分裂，六发追踪！',
    color: '#ffd24d',
    iconKey: 'iconFGR',
    cd: 0.42,
  },
  HC: {
    id: 'HC',
    pair: ['H', 'C'],
    name: 'RAILGUN MG',
    cn: '磁轨机枪',
    sub: '穿透高速磁弹，持续感电！',
    color: '#72f4ff',
    iconKey: 'iconFHC',
    cd: 0.095,
  },
  SLIME: {
    id: 'SLIME',
    pair: ['任意枪', '舌头'],
    isCoating: true,
    name: 'SLIME COAT',
    cn: '黏液弹',
    sub: '舌吞后主武器蘸液12发，减速60%粘滞禁冲！',
    color: '#9dff4a',
    iconKey: 'frogSpit',
    cd: 0.15,
  },
};

export function isFusionWeapon(weaponKey) {
  const def = FUSION_WEAPONS[weaponKey];
  return Boolean(def && !def.isCoating);
}

export function getUpgradedBaseAmmo(weaponKey, saveData = null) {
  const base = BASE_WEAPON_AMMO[weaponKey] || 30;
  const spec = getWeaponUpgradeSpec(weaponKey, saveData);
  return Math.round(base * spec.ammoMult);
}

export function findFusionRecipe(weaponA, weaponB) {
  if (!weaponA || !weaponB || weaponA === weaponB) return null;
  for (const def of Object.values(FUSION_WEAPONS)) {
    if (def.isCoating || !Array.isArray(def.pair)) continue;
    const [p1, p2] = def.pair;
    if ((weaponA === p1 && weaponB === p2) || (weaponA === p2 && weaponB === p1)) {
      return def;
    }
  }
  return null;
}

export function grantSlimeCoating(game, sourceLabel = '舌枪蘸液') {
  if (!game?.player) return false;
  const p = game.player;
  p.slimeAmmo = SLIME_CFG.COAT_SHOTS;
  const saveData = game.save || game.saveSystem?.data || null;
  let isNewDiscovery = false;
  if (saveData) {
    if (!saveData.codex) saveData.codex = { fusions: [], enemies: [], enemyKills: {}, collectibles: [] };
    if (!Array.isArray(saveData.codex.fusions)) saveData.codex.fusions = [];
    if (!saveData.codex.fusions.includes('SLIME')) {
      saveData.codex.fusions.push('SLIME');
      isNewDiscovery = true;
      if (game.saveSystem) game.saveSystem.persist();
    }
  }
  game.particles?.spawnHitSparks(p.x + p.facing * 20, p.y - 46, '#9dff4a', 10);
  if (isNewDiscovery) {
    game.audio?.playOverdrive();
    game.audio?.announce('fusion_new');
    game.showBanner('新发现！黏液弹', FUSION_WEAPONS.SLIME.sub, '#9dff4a', 1.85);
    game.addScore(600, p.x, p.y - 84, '新发现！黏液弹', '#9dff4a');
  } else {
    game.particles?.addPopup(p.x, p.y - 86, `${sourceLabel} · 黏液弹 ×${SLIME_CFG.COAT_SHOTS}`, '#9dff4a', 0.95);
  }
  return true;
}

export function applySlimeSlow(game, enemy) {
  if (!enemy) return false;
  enemy.slimeTimer = Math.max(enemy.slimeTimer || 0, SLIME_CFG.DURATION);
  if (enemy.aiState === 'windup' || enemy.aiState === 'charging') {
    enemy.aiState = 'idle';
    enemy.vx *= 0.25;
  }
  if (game?.particles) {
    game.particles.spawnHitSparks(enemy.x, enemy.y - (enemy.h || 60) * 0.5, '#9dff4a', 6);
    if (!enemy._slimePopupCd || enemy._slimePopupCd <= 0) {
      enemy._slimePopupCd = 0.8;
      game.particles.addPopup(enemy.x, enemy.y - (enemy.h || 60) - 10, '黏液粘滞!', '#b4ff5c', 0.85);
    }
  }
  return true;
}

export function computeFusionAmmo(fusionDef, saveData = null) {
  const [a, b] = fusionDef.pair;
  const sum = getUpgradedBaseAmmo(a, saveData) + getUpgradedBaseAmmo(b, saveData);
  return Math.max(1, Math.round(sum * FUSION_CONSTANTS.AMMO_MULTIPLIER));
}

export function getFusionUpgradeTier(fusionId, saveData = null) {
  const def = FUSION_WEAPONS[fusionId];
  if (!def || def.isCoating || !Array.isArray(def.pair)) {
    return { tier: 0, speedMult: 1.0, rangeMult: 1.0, dmgMult: 1.0 };
  }
  const [a, b] = def.pair;
  const tier = Math.max(getWeaponUpgradeLevel(a, saveData), getWeaponUpgradeLevel(b, saveData));
  return {
    tier,
    speedMult: tier >= 2 ? FUSION_CONSTANTS.LV2_SPEED_MULT : 1.0,
    rangeMult: tier >= 2 ? FUSION_CONSTANTS.LV2_RANGE_MULT : 1.0,
    dmgMult: tier >= 3 ? FUSION_CONSTANTS.LV3_DMG_MULT : 1.0,
  };
}

export function getFusionPartnerWeapons(weaponKey) {
  if (!weaponKey || isFusionWeapon(weaponKey)) return [];
  const partners = [];
  for (const def of Object.values(FUSION_WEAPONS)) {
    if (def.isCoating || !Array.isArray(def.pair)) continue;
    const [p1, p2] = def.pair;
    if (p1 === weaponKey && !partners.includes(p2)) partners.push(p2);
    else if (p2 === weaponKey && !partners.includes(p1)) partners.push(p1);
  }
  return partners;
}

export function tryWeaponFusion(game, pickedWeapon, pkX, pkY) {
  const p = game.player;
  const recipe = findFusionRecipe(p.weapon, pickedWeapon);
  if (!recipe) return false;

  const saveData = game.save || game.saveSystem?.data || null;
  const ammo = computeFusionAmmo(recipe, saveData);
  p.weapon = recipe.id;
  p.ammo = ammo;
  if (game.juice) game.juice.grinFaceTimer = 1.0;

  let isNewDiscovery = false;
  if (saveData) {
    if (!saveData.codex) saveData.codex = { fusions: [], enemies: [] };
    if (!Array.isArray(saveData.codex.fusions)) saveData.codex.fusions = [];
    if (!saveData.codex.fusions.includes(recipe.id)) {
      saveData.codex.fusions.push(recipe.id);
      isNewDiscovery = true;
      if (game.saveSystem) game.saveSystem.persist();
    }
  }

  game.audio.playOverdrive();
  if (typeof game.triggerFanfare === 'function') game.triggerFanfare('fusion');
  game.particles.spawnHitSparks(pkX, pkY - 24, recipe.color, 18);
  game.addScore(1000, pkX, pkY - 52, isNewDiscovery ? `新发现！${recipe.cn}` : `${recipe.cn} 融合！`, recipe.color);
  game.audio?.announce(isNewDiscovery ? 'fusion_new' : 'fusion');
  game.showBanner(
    isNewDiscovery ? `新发现！${recipe.cn}` : `${recipe.cn} FUSION!`,
    recipe.sub,
    recipe.color,
    1.85
  );
  return true;
}

export function spawnFireZone(game, x, y = GROUND_Y) {
  if (!game.fireZones) game.fireZones = [];
  // Merge with an existing nearby fire zone to keep entity count bounded
  for (const fz of game.fireZones) {
    if (Math.abs(fz.x - x) < 38 && Math.abs(fz.y - y) < 28) {
      fz.life = FUSION_CONSTANTS.FS_FIRE_ZONE_DURATION;
      return fz;
    }
  }
  const zone = {
    x,
    y,
    radius: FUSION_CONSTANTS.FS_FIRE_ZONE_RADIUS,
    life: FUSION_CONSTANTS.FS_FIRE_ZONE_DURATION,
    maxLife: FUSION_CONSTANTS.FS_FIRE_ZONE_DURATION,
    tickTimer: 0.05,
    tickInterval: FUSION_CONSTANTS.FS_FIRE_ZONE_TICK,
    dmg: FUSION_CONSTANTS.FS_FIRE_ZONE_DMG,
  };
  game.fireZones.push(zone);
  return zone;
}

export function splitHiveRocket(game, bullet, bouncedOut = false) {
  if (bullet._splitDone) return;
  bullet._splitDone = true;
  const baseAng = bouncedOut ? Math.atan2(-bullet.vy, -bullet.vx) : Math.atan2(bullet.vy, bullet.vx);
  const count = FUSION_CONSTANTS.GR_MINI_COUNT;
  game.particles.spawnHitSparks(bullet.x, bullet.y, '#ffd24d', 12);
  game.particles.spawnSmoke(bullet.x, bullet.y, false, 12);

  for (let i = 0; i < count; i++) {
    const spread = ((i / (count - 1)) - 0.5) * 1.5;
    const ang = baseAng + spread;
    const spd = (410 + (i % 2) * 55) * (bullet._spdMult || 1);
    game.playerBullets.push({
      kind: 'GR_MINI',
      x: bullet.x + (bouncedOut ? Math.cos(ang) * 24 : 0),
      y: bullet.y + (bouncedOut ? Math.sin(ang) * 24 : 0),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      dmg: 4.5 * (bullet._dmgMult || 1),
      r: 7,
      life: 2.0 * (bullet._rngMult || 1),
      homing: true,
      homingDelay: bouncedOut ? 0.28 : 0,
      slimeCoated: Boolean(bullet.slimeCoated),
    });
  }
}

export function applyRailShock(target, duration = FUSION_CONSTANTS.HC_SHOCK_DURATION) {
  if (!target) return;
  // Refresh duration without stacking infinitely
  target.shockTimer = Math.max(target.shockTimer || 0, duration);
  if (typeof target._shockSparkCd !== 'number') target._shockSparkCd = 0;
}

export function fireFusionWeapon(game, w, muzzleX, muzzleY, dirX, dirY, cdMult, dmgMult, slimeShot = false) {
  const def = FUSION_WEAPONS[w];
  if (!def) return false;
  const p = game.player;
  p.fireCd = def.cd * cdMult;
  p.ammo -= 1;
  const fUp = getFusionUpgradeTier(w, game.save || game.saveSystem?.data || null);
  const effDmgMult = dmgMult * fUp.dmgMult;
  const spdMult = fUp.speedMult;
  const rngMult = fUp.rangeMult;

  if (w === 'FS') {
    // Dragon Breath Shotgun: fan of fiery pellets + ground fire zones
    game.audio.playShot('S');
    game.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 26, '#ff7a22');
    game.particles.spawnFlamePuff(muzzleX, muzzleY, dirX * 260, dirY * 260, 18);
    game.particles.spawnCasing(p.x + p.facing * 6, p.y - (p.crouching ? 30 : 48) - 4, p.facing, '#ff5247'); // P3: 龙息霰弹红壳
    const baseAng = Math.atan2(dirY, dirX);
    const count = FUSION_CONSTANTS.FS_PELLET_COUNT;
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? (i / (count - 1)) - 0.5 : 0;
      const ang = baseAng + t * FUSION_CONSTANTS.FS_SPREAD_RAD * 2;
      const spd = (500 + (i % 2) * 65) * spdMult;
      game.playerBullets.push({
        kind: 'FS',
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + FUSION_CONSTANTS.FS_VY_OFFSET,
        ay: FUSION_CONSTANTS.FS_GRAVITY_AY,
        dmg: 4.2 * effDmgMult,
        r: 13,
        life: 0.52 * rngMult,
        pierce: true,
        spawnsFireZone: true,
      });
    }
    // Guarantee an immediate ground scorch patch in front of the blast cone
    spawnFireZone(game, p.x + Math.sign(dirX || p.facing) * 115, GROUND_Y);
    return true;
  }

  if (w === 'LC') {
    // Prism Chain Laser: piercing beam + refracts up to 3 additional targets
    game.audio.playShot('L');
    const beamLen = Math.round(FUSION_CONSTANTS.LC_BEAM_LEN * rngMult);
    const endX = muzzleX + dirX * beamLen;
    const endY = muzzleY + dirY * beamLen;
    game.particles.spawnLaserBeam(muzzleX, muzzleY, endX, endY, slimeShot ? '#9dff4a' : '#5cf2ff', 15, 0.2);
    game.particles.spawnLaserBeam(muzzleX, muzzleY, endX, endY, '#ffe96b', 6, 0.16);
    game.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 22, slimeShot ? '#9dff4a' : '#ffe96b');

    const hitLine = (tx, ty, rad) => {
      const vx = tx - muzzleX;
      const vy = ty - muzzleY;
      const proj = vx * dirX + vy * dirY;
      if (proj < 0 || proj > beamLen) return false;
      const perp = Math.abs(vx * (-dirY) + vy * dirX);
      return perp <= rad;
    };

    const hitTargets = new Set();
    let anchor = null;

    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      if (hitLine(e.x, e.y - e.h * 0.5, e.h * 0.54)) {
        hitTargets.add(e);
        if (!anchor) anchor = { x: e.x, y: e.y - e.h * 0.5 };
        if (slimeShot) applySlimeSlow(game, e);
        game._damageEnemy(e, FUSION_CONSTANTS.LC_ENEMY_DMG * effDmgMult, dirX * 190, true, 'disintegrate');
      }
    }
    for (const prop of game.props) {
      if (prop.alive && hitLine(prop.x, prop.y - 26, 36)) game._damageProp(prop, 5 * effDmgMult);
    }
    for (const pow of game.pows) {
      if (pow.state === 'tied' && hitLine(pow.x, pow.y - 28, 36)) game._rescuePow(pow);
    }
    if (game.boss.active && !game.boss.dead && hitLine(game.boss.x, game.boss.y - 115, 115)) {
      hitTargets.add(game.boss);
      if (!anchor) anchor = { x: game.boss.x, y: game.boss.y - 115 };
      game._damageBoss(FUSION_CONSTANTS.LC_BOSS_DMG * effDmgMult, game.boss.x - 40, game.boss.y - 115);
    }

    // Prism refraction: bounce up to 3 additional targets from the first hit
    if (anchor) {
      let curX = anchor.x;
      let curY = anchor.y;
      for (let bounce = 0; bounce < FUSION_CONSTANTS.LC_MAX_REFRACT; bounce++) {
        let best = null;
        let bestDist = Math.round(FUSION_CONSTANTS.LC_REFRACT_RANGE * rngMult);
        for (const e of game.enemies) {
          if (hitTargets.has(e) || e.hp <= 0) continue;
          const d = Math.hypot(e.x - curX, (e.y - e.h * 0.5) - curY);
          if (d < bestDist) {
            bestDist = d;
            best = e;
          }
        }
        if (best) {
          hitTargets.add(best);
          const nx = best.x;
          const ny = best.y - best.h * 0.5;
          game.particles.spawnLaserBeam(curX, curY, nx, ny, slimeShot ? '#9dff4a' : '#72f4ff', 9, 0.22);
          game.particles.spawnLightningBolt(curX, curY, nx, ny, '#fff04d', 0.22);
          if (slimeShot) applySlimeSlow(game, best);
          game._damageEnemy(best, FUSION_CONSTANTS.LC_REFRACT_ENEMY_DMG * effDmgMult, 120, true, 'disintegrate');
          curX = nx;
          curY = ny;
        } else if (game.boss.active && !game.boss.dead && !hitTargets.has(game.boss)) {
          const bx = game.boss.x;
          const by = game.boss.y - 110;
          if (Math.hypot(bx - curX, by - curY) < Math.round(FUSION_CONSTANTS.LC_REFRACT_RANGE * rngMult) + 60) {
            hitTargets.add(game.boss);
            game.particles.spawnLaserBeam(curX, curY, bx, by, '#72f4ff', 9, 0.22);
            game.particles.spawnLightningBolt(curX, curY, bx, by, '#fff04d', 0.22);
            game._damageBoss(FUSION_CONSTANTS.LC_REFRACT_BOSS_DMG * effDmgMult, bx, by);
          }
          break;
        } else {
          break;
        }
      }
    }
    return true;
  }

  if (w === 'GR') {
    // Hive Missile: big rocket that splits into 6 homing mini-missiles after 0.4s
    game.audio.playShot('R');
    game.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 22, '#ffd24d');
    game.playerBullets.push({
      kind: 'GR_MAIN',
      x: muzzleX,
      y: muzzleY,
      vx: dirX * 420 * spdMult,
      vy: dirY * 420 * spdMult,
      ax: dirX * 320 * spdMult,
      ay: dirY * 320 * spdMult,
      dmg: 11 * effDmgMult,
      _dmgMult: effDmgMult,
      _spdMult: spdMult,
      _rngMult: rngMult,
      r: 12,
      life: 1.8 * rngMult,
      splitTimer: FUSION_CONSTANTS.GR_SPLIT_DELAY,
      explosive: true,
    });
    return true;
  }

  if (w === 'HC') {
    // Railgun MG: rapid piercing electromagnetic round that applies 3s shock DoT
    game.audio.playShot('H');
    const ang = Math.atan2(dirY, dirX) + (game.nextRandom() - 0.5) * 0.04;
    game.playerBullets.push({
      kind: 'HC',
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(ang) * 1080 * spdMult,
      vy: Math.sin(ang) * 1080 * spdMult,
      dmg: 2.4 * effDmgMult,
      r: 7,
      life: 1.0 * rngMult,
      pierce: true,
      shockDuration: FUSION_CONSTANTS.HC_SHOCK_DURATION,
    });
    game.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 17, '#72f4ff');
    game.particles.spawnCasing(p.x + p.facing * 8, p.y - (p.crouching ? 30 : 48) - 4, p.facing, '#6bf0ff'); // P3: 磁轨青壳
    return true;
  }

  return false;
}

export function updateFusionEffects(game, dt) {
  // 1) Update ground fire zones from FS (Dragon Breath)
  if (!game.fireZones) game.fireZones = [];
  for (let i = game.fireZones.length - 1; i >= 0; i--) {
    const fz = game.fireZones[i];
    fz.life -= dt;
    fz.tickTimer -= dt;
    if (game.nextFxRandom() < 0.35) {
      game.particles.spawnFlamePuff(
        fz.x + (game.nextFxRandom() - 0.5) * fz.radius * 1.4,
        fz.y - 6,
        (game.nextFxRandom() - 0.5) * 35,
        -75 - game.nextFxRandom() * 55,
        10
      );
    }
    if (fz.tickTimer <= 0) {
      fz.tickTimer += fz.tickInterval;
      for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
        const e = game.enemies[ei];
        if (Math.abs(e.x - fz.x) <= fz.radius + e.w * 0.4 && Math.abs(e.y - fz.y) <= 68) {
          game._damageEnemy(e, fz.dmg, 0, true, 'flame');
        }
      }
      if (game.boss.active && !game.boss.dead) {
        if (Math.abs(game.boss.x - fz.x) <= fz.radius + 115 && Math.abs(game.boss.y - fz.y) <= 90) {
          game._damageBoss(fz.dmg, fz.x, fz.y - 24);
        }
      }
    }
    if (fz.life <= 0) {
      game.fireZones.splice(i, 1);
    }
  }

  // 2) Update HC (Railgun MG) shock DoT & SLIME slow on enemies
  for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
    const e = game.enemies[ei];
    if (e._slimePopupCd > 0) e._slimePopupCd = Math.max(0, e._slimePopupCd - dt);
    if (e.slimeTimer > 0) {
      e.slimeTimer = Math.max(0, e.slimeTimer - dt);
      if (game.nextFxRandom() < 0.16) {
        game.particles.spawnHitSparks(e.x + (game.nextFxRandom() - 0.5) * 20, e.y - 18, '#a6ff4d', 1);
      }
    }
    if (e.shockTimer > 0) {
      e.shockTimer = Math.max(0, e.shockTimer - dt);
      e._shockSparkCd = (e._shockSparkCd || 0) - dt;
      if (e._shockSparkCd <= 0) {
        e._shockSparkCd = 0.25;
        game.particles.spawnHitSparks(e.x + (game.nextFxRandom() - 0.5) * 20, e.y - e.h * 0.5, '#72f4ff', 3);
      }
      game._damageEnemy(e, FUSION_CONSTANTS.HC_ENEMY_DPS * dt, 0, true, 'electric');
    }
  }

  // 3) Update HC shock DoT on Boss
  if (game.boss.active && !game.boss.dead && game.boss.shockTimer > 0) {
    game.boss.shockTimer = Math.max(0, game.boss.shockTimer - dt);
    game.boss._shockSparkCd = (game.boss._shockSparkCd || 0) - dt;
    if (game.boss._shockSparkCd <= 0) {
      game.boss._shockSparkCd = 0.25;
      game.particles.spawnHitSparks(
        game.boss.x + (game.nextFxRandom() - 0.5) * 80,
        game.boss.y - 100 + (game.nextFxRandom() - 0.5) * 60,
        '#72f4ff',
        5
      );
    }
    game._damageBoss(FUSION_CONSTANTS.HC_BOSS_DPS * dt, game.boss.x, game.boss.y - 110);
  }
}

export function renderFusionEffects(game, ctx, imgs) {
  if (!game.fireZones || game.fireZones.length === 0) return;
  ctx.save();
  for (const fz of game.fireZones) {
    const sx = fz.x - game.camX;
    const alpha = Math.min(1, fz.life / 0.45);
    const flicker = Math.sin(game.time * 26 + fz.x) * 4;

    // W6-ART W14: fusion burst frames (small -> big -> dissipate by lifecycle); fallback to code glow
    const age = (fz.maxLife || fz.life) - fz.life;
    const ff = age < 0.12 ? 0 : (fz.life < 0.2 ? 3 : (fz.life < 0.45 ? 2 : (Math.floor(game.time * 10 + fz.x) % 2 ? 1 : 2)));
    const fimg = imgs && imgs['vfx3_fusion_' + ff];
    if (fimg && fimg.width) {
      const fs = fz.radius * 1.7;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.9 * alpha;
      ctx.drawImage(fimg, sx - fs / 2, fz.y - 6 - fs / 2, fs, fs);
      ctx.restore();
    } else {
    // Ground scorch glow
    const grad = ctx.createRadialGradient(sx, fz.y - 4, 6, sx, fz.y - 4, fz.radius);
    grad.addColorStop(0, `rgba(255, 240, 120, ${0.82 * alpha})`);
    grad.addColorStop(0.55, `rgba(255, 96, 20, ${0.65 * alpha})`);
    grad.addColorStop(1, 'rgba(255, 48, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(sx, fz.y - 4, fz.radius, 18 + Math.abs(flicker) * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    }

    // Stylized dancing flame tongues
    for (let k = -2; k <= 2; k++) {
      const fx = sx + k * (fz.radius * 0.34);
      const fh = 18 + ((k * 7 + 13) % 10) + Math.sin(game.time * 22 + k * 2.1) * 5;
      ctx.fillStyle = `rgba(255, 110, 24, ${0.85 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(fx - 9, fz.y);
      ctx.quadraticCurveTo(fx - 3, fz.y - fh, fx, fz.y - fh - 4);
      ctx.quadraticCurveTo(fx + 4, fz.y - fh, fx + 9, fz.y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = `rgba(255, 245, 145, ${0.9 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(fx - 4, fz.y);
      ctx.quadraticCurveTo(fx, fz.y - fh * 0.65, fx + 4, fz.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
