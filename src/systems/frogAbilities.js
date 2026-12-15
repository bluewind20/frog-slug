// T11: Frog Body Abilities (G1b sprites: charge, slam, wall, swim, croak, camo)
// Shared isInWater() helper is also reused by T7.3 Oasis tide mechanic.

import { GROUND_Y, VIEW_WIDTH } from '../level.js';
import { getSelectedCharacter, DOJO_PASSIVE_CFG } from './characters.js';
import { renderSonicCroakVfx, renderChargeJumpVfx } from '../render/vfxRenderer.js';

export const FROG_ABILITIES_CFG = {
  ALL_IDS: ['charge_jump', 'wall_cling', 'water_master', 'sonic_croak', 'camouflage'],
  CHARGE_HOLD_SEC: 0.5,
  CHARGE_RELEASE_GRACE_SEC: 0.15, // 松蹲后保留蓄力就绪状态的宽容缓冲时长(秒)
  CHARGE_HEIGHT_MULT: 2.5, // velocity mult = sqrt(2.5) ~= 1.5811
  SLAM_MIN_AIR_HEIGHT: 65,
  SLAM_VY: 940,
  SLAM_RADIUS: 140,
  SLAM_STUN_SEC: 1.0,
  SLAM_DMG: 6,
  WALL_CLING_MAX_SEC: 1.0,
  WALL_JUMP_VX: 340,
  WALL_JUMP_VY: -595,
  WATER_SPEED_MULT: 1.5,
  WATER_MASTER_MUD_MULT: 0.9,        // 水中主场泥沼移速倍率（原 0.5，不改动 p.inMud）
  WATER_MASTER_QUICKSAND_DRAG: 0.1,  // 水中主场流沙阻力系数（原 0.52）
  WATER_MASTER_SURGE_MULT: 0.5,      // 水中主场受水流/翻浪/漩涡推力倍率（减半）
  WATER_MASTER_VEHICLE_CD_MULT: 0.8, // 水中主场驾驶潜艇/水黾主炮冷却倍率（-20%）
  CROAK_MAX_ENERGY: 100,
  CROAK_KILL_GAIN: 8,
  CROAK_TONGUE_GAIN: 20,
  CROAK_STUN_SEC: 1.5,
  CAMO_STILL_SEC: 1.85,              // 站立静止入隐时长(秒，>1.72s 保 W2 攀岩/投降/冲锋测试，<=2.0s 保 T11)
  CAMO_CROUCH_SEC: 0.75,             // 下蹲静止快速入隐时长(秒)
  CAMO_STEALTH_SEC: 3.0,             // 变色伪装持续时长(秒)
  CAMO_COOLDOWN_SEC: 4.0,            // 变色伪装结束或破隐后冷却时长(秒)
  CAMO_AMBUSH_MULT: 2.0,             // 破隐首击伏击暴击倍率
  CAMO_AMBUSH_SCORE: 200,            // 破隐伏击暴击额外积分
};

export function createFrogAbilitiesState() {
  return {
    chargeTimer: 0,
    chargeReady: false,
    chargeGrace: 0,
    chargingJumpBoost: false,
    slamming: false,
    wallClinging: false,
    wallSide: 0, // -1 = wall on left, +1 = wall on right
    wallTimer: 0,
    wallClingCd: 0,
    wallKickLock: 0,
    croakEnergy: 0,
    croakAnim: 0,
    croakRing: 0,
    stillTimer: 0,
    camoStealthTimer: 0,
    camoCd: 0,
  };
}

export function breakCamouflageForAmbush(game) {
  const p = game?.player;
  const ab = game?.abilities;
  if (!p || !p.camouflaged) return 1.0;
  p.camouflaged = false;
  if (ab) {
    ab.stillTimer = 0;
    ab.camoStealthTimer = 0;
    ab.camoCd = FROG_ABILITIES_CFG.CAMO_COOLDOWN_SEC;
  }
  game.particles?.spawnHitSparks(p.x + p.facing * 24, p.y - 46, '#ffe94d', 12);
  game.addScore?.(FROG_ABILITIES_CFG.CAMO_AMBUSH_SCORE, p.x, p.y - 96, '伏击暴击!', '#ffe94d');
  return FROG_ABILITIES_CFG.CAMO_AMBUSH_MULT;
}

export function hasAbility(game, abilityId) {
  if (!game) return false;
  if (game.unlockAll) return true;
  if (abilityId === 'wall_cling' && getSelectedCharacter(game)?.nativeWallCling) return true;
  const list = game.save?.unlocks?.abilities;
  return Array.isArray(list) && list.includes(abilityId);
}

// Reusable water check for both T11 and T7.3
export function isInWater(game, entity) {
  if (!game || !entity) return false;
  if (game.stage?.swimMode) return true;
  if (typeof game.waterLevelY === 'number' && entity.y > game.waterLevelY) return true;
  return false;
}

export const AQUATIC_OR_AIR_TYPES = new Set(['diver', 'jet', 'ufo', 'bunker']);

// Shared wading rules: non-aquatic goats are slowed & cannot fire while submerged; splash on player entry.
export function applyWaterToEnemies(game, dt) {
  if (!game || !Array.isArray(game.enemies)) return;
  const hasWater = typeof game.waterLevelY === 'number';
  for (const e of game.enemies) {
    const sub = hasWater && isInWater(game, e) && !AQUATIC_OR_AIR_TYPES.has(e.type);
    e._waterSlow = sub;
    e.canFire = !sub;
    if (sub && game.nextFxRandom() < 0.08) {
      game.particles.spawnDust(e.x, game.waterLevelY, 1);
    }
  }
  const p = game.player;
  if (p && hasWater) {
    const inW = isInWater(game, p);
    if (inW && !game._playerWasInWater && p.vy > 120 && game.particles) {
      game.particles.spawnHitSparks(p.x, game.waterLevelY, '#bff8ff', 8);
      game.particles.spawnBubble(p.x, game.waterLevelY, 5);
      game.particles.spawnBubble(p.x + 10, game.waterLevelY + 6, 3);
    }
    game._playerWasInWater = inW;
  }
}

export function addCroakEnergy(game, amount) {
  if (!game?.abilities || !amount || !hasAbility(game, 'sonic_croak')) return;
  const dojoLv3 = Number(game?.save?.village?.buildings?.dojo || 1) >= 3;
  const effAmt = dojoLv3 ? amount * 1.2 : amount;
  game.abilities.croakEnergy = Math.min(
    FROG_ABILITIES_CFG.CROAK_MAX_ENERGY,
    (game.abilities.croakEnergy || 0) + effAmt
  );
}

export function triggerSonicCroak(game) {
  const ab = game.abilities;
  const p = game.player;
  if (!ab || !hasAbility(game, 'sonic_croak')) return false;
  if (p.form) return false; // W6-M8
  if (ab.croakEnergy < FROG_ABILITIES_CFG.CROAK_MAX_ENERGY) return false;

  ab.croakEnergy = 0;
  ab.croakAnim = 0.45;
  ab.croakRing = 0.55;
  p.camouflaged = false;
  ab.stillTimer = 0;

  // Clear all enemy bullets on screen
  const cleared = game.enemyBullets.length;
  game.enemyBullets = [];

  // Stun all non-midBoss enemies for 1.5s (frizzy/shocked)
  for (const e of game.enemies) {
    if (e.isMidBoss) continue;
    e.stunTimer = Math.max(e.stunTimer || 0, FROG_ABILITIES_CFG.CROAK_STUN_SEC);
    e.frizzTimer = Math.max(e.frizzTimer || 0, FROG_ABILITIES_CFG.CROAK_STUN_SEC);
    game.particles.spawnHitSparks(e.x, e.y - e.h * 0.5, '#ffe94d', 6);
  }

  // Disperse T7.1 stampede or T7.6 octopus ink if active
  if (typeof game.disperseStampede === 'function') {
    game.disperseStampede();
  }
  if (typeof game.disperseInk === 'function') {
    game.disperseInk();
  }

  game.shake = Math.max(game.shake, 9);
  game.audio.playOverdrive();
  game.particles.addPopup(p.x, p.y - 96, cleared > 0 ? `呱鸣清弹 ×${cleared}!` : '超级呱鸣！', '#b8ff6b', 1.25);
  return true;
}

export function updateFrogAbilitiesPreMove(game, dt, minX, maxX) {
  const ab = game.abilities;
  const p = game.player;
  if (!ab || !p) return { speedMult: 1, wallHandledJump: false, slamHandledJump: false };
  if (p.form) { // W6-M8: transformed frogs have no charge-jump / slam / wall-cling
    ab.chargeTimer = 0; ab.chargeReady = false; ab.chargeGrace = 0; ab.slamming = false; ab.wallClinging = false;
    p.camouflaged = false; ab.stillTimer = 0; ab.camoStealthTimer = 0;
    if (ab.camoCd > 0) ab.camoCd = Math.max(0, ab.camoCd - dt);
    return { speedMult: 1, wallHandledJump: false, slamHandledJump: false };
  }

  if (ab.croakAnim > 0) ab.croakAnim = Math.max(0, ab.croakAnim - dt);
  if (ab.croakRing > 0) ab.croakRing = Math.max(0, ab.croakRing - dt);
  if (ab.wallClingCd > 0) ab.wallClingCd = Math.max(0, ab.wallClingCd - dt);
  if (ab.camoCd > 0) ab.camoCd = Math.max(0, ab.camoCd - dt);
  if (ab.wallKickLock > 0) {
    ab.wallKickLock = p.onGround ? 0 : Math.max(0, ab.wallKickLock - dt);
  }

  if (p.inSlug) {
    ab.chargeTimer = 0;
    ab.chargeReady = false;
    ab.chargeGrace = 0;
    ab.slamming = false;
    ab.wallClinging = false;
    p.camouflaged = false;
    ab.stillTimer = 0;
    return { speedMult: 1, wallHandledJump: false, slamHandledJump: false };
  }

  // 4) Sonic Croak on KeyI
  if (game.input.croakPressed) {
    triggerSonicCroak(game);
  }

  // 3) Water Master speed multiplier (also active natively in Oasis T7.3 water)
  const inWater = isInWater(game, p);
  const speedMult = (inWater && (hasAbility(game, 'water_master') || game.stage?.id === 'oasis'))
    ? FROG_ABILITIES_CFG.WATER_SPEED_MULT
    : 1.0;

  // 1) Charge Jump buildup while crouching on ground (with brief release grace)
  if (hasAbility(game, 'charge_jump') && p.crouching && p.onGround) {
    ab.chargeTimer += dt;
    if (ab.chargeTimer >= FROG_ABILITIES_CFG.CHARGE_HOLD_SEC) {
      ab.chargeReady = true;
      ab.chargeGrace = FROG_ABILITIES_CFG.CHARGE_RELEASE_GRACE_SEC;
    }
  } else if (p.onGround) {
    if (ab.chargeReady && ab.chargeGrace > 0) {
      ab.chargeGrace = Math.max(0, ab.chargeGrace - dt);
      if (ab.chargeGrace <= 0 && !game.input.jumpPressed) {
        ab.chargeTimer = 0;
        ab.chargeReady = false;
      }
    } else if (!game.input.jumpPressed) {
      ab.chargeTimer = 0;
      ab.chargeReady = false;
    }
  }

  // 1b) Mid-air Butt Slam on Down + Jump (keeps plain mid-air Down free for 8-way downward aim; disabled underwater)
  let slamHandledJump = false;
  if (
    hasAbility(game, 'charge_jump') &&
    !game.stage?.swimMode &&
    !p.onGround &&
    !ab.slamming &&
    !ab.wallClinging &&
    p.y < GROUND_Y - FROG_ABILITIES_CFG.SLAM_MIN_AIR_HEIGHT &&
    game.input.downKey &&
    game.input.jumpPressed
  ) {
    ab.slamming = true;
    slamHandledJump = true;
    p.vy = FROG_ABILITIES_CFG.SLAM_VY;
    p.vx *= 0.25;
    game.audio.playTongueSlash();
  }

  // 2) Wall Cling & Wall Jump
  let wallHandledJump = false;
  const mechanicLocksAir = Boolean(
    game.mechanic &&
    (game.mechanic.cartState === 'active' ||
      game.mechanic.freefallState === 'active' ||
      typeof game.mechanic.lockPlayerVy === 'number')
  );
  if (
    hasAbility(game, 'wall_cling') &&
    !p.onGround &&
    !ab.slamming &&
    !mechanicLocksAir &&
    ab.wallClingCd <= 0 &&
    !game.input.downKey &&
    (ab.wallClinging || p.vy >= -20)
  ) {
    let detectedSide = 0;
    if (p.x <= minX + 6) {
      detectedSide = -1;
    } else if (p.x >= maxX - 6) {
      detectedSide = 1;
    } else {
      const activePlats = game.getActivePlatforms ? game.getActivePlatforms() : (game.platforms || []);
      for (const plat of activePlats) {
        if (p.y > plat.y + 8 && p.y < plat.y + 92) {
          if (Math.abs(p.x - plat.x) < 22) {
            detectedSide = 1;
            break;
          }
          if (Math.abs(p.x - (plat.x + plat.w)) < 22) {
            detectedSide = -1;
            break;
          }
        }
      }
    }

    if (detectedSide !== 0) {
      if (!ab.wallClinging) {
        ab.wallClinging = true;
        ab.wallSide = detectedSide;
        ab.wallTimer = 0;
      }
      ab.wallTimer += dt;
      p.facing = -detectedSide;
      p.vy = Math.max(0, Math.min(p.vy, 30));

      if (game.input.jumpPressed) {
        p.vx = -detectedSide * FROG_ABILITIES_CFG.WALL_JUMP_VX;
        p.vy = FROG_ABILITIES_CFG.WALL_JUMP_VY;
        p.facing = -detectedSide;
        ab.wallClinging = false;
        ab.wallTimer = 0;
        ab.wallClingCd = 0.22;
        ab.wallKickLock = 0.16;
        if (p.characterId === 'tree' && (p.charPassiveLevel || 0) >= 2) {
          p.wallKickBoostTimer = DOJO_PASSIVE_CFG.TREE_LV2_WALL_BOOST_SEC;
        }
        wallHandledJump = true;
        game.audio.playJump(false);
        game.particles.spawnDust(p.x, p.y - 24, 6);
      } else if (!getSelectedCharacter(game).infiniteWallCling && ab.wallTimer >= FROG_ABILITIES_CFG.WALL_CLING_MAX_SEC) {
        ab.wallClinging = false;
        ab.wallClingCd = 0.35;
      }
    } else {
      ab.wallClinging = false;
      ab.wallTimer = 0;
    }
  } else {
    ab.wallClinging = false;
    if (p.onGround) ab.wallTimer = 0;
  }

  return { speedMult, wallHandledJump, slamHandledJump };
}

export function applyChargeJumpPower(game, baseJumpPower) {
  const ab = game.abilities;
  if (ab && ab.chargeReady && hasAbility(game, 'charge_jump')) {
    ab.chargeReady = false;
    ab.chargeTimer = 0;
    ab.chargeGrace = 0;
    ab.chargingJumpBoost = true;
    game.particles.spawnDust(game.player.x, game.player.y, 12);
    game.particles.spawnHitSparks(game.player.x, game.player.y - 12, '#b8ff6b', 8);
    return baseJumpPower * Math.sqrt(FROG_ABILITIES_CFG.CHARGE_HEIGHT_MULT);
  }
  if (ab) ab.chargingJumpBoost = false;
  return baseJumpPower;
}

export function updateFrogAbilitiesPostMove(game, dt, wasOnGround) {
  const ab = game.abilities;
  const p = game.player;
  if (!ab || !p) return;

  // Landing shockwave from Butt Slam
  if (ab.slamming && p.onGround) {
    ab.slamming = false;
    game.shake = Math.max(game.shake, 10);
    game.audio.playExplosion(false);
    game.particles.spawnDust(p.x, p.y, 16);
    game.particles.spawnHitSparks(p.x, p.y - 8, '#ffd84d', 14);
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= FROG_ABILITIES_CFG.SLAM_RADIUS) {
        e.stunTimer = Math.max(e.stunTimer || 0, FROG_ABILITIES_CFG.SLAM_STUN_SEC);
        game._damageEnemy(e, FROG_ABILITIES_CFG.SLAM_DMG, Math.sign(e.x - p.x || 1) * 180, true);
      }
    }
  }

  if (p.onGround && !wasOnGround) {
    ab.chargingJumpBoost = false;
  }

  // 5) Camouflage stealth: standing 1.6s or crouching 0.75s, lasts 3.0s then enters 4.0s cooldown
  const isStill =
    !p.inSlug &&
    !p.form &&
    p.onGround &&
    Math.abs(p.vx) < 2 &&
    Math.abs(p.vy) < 2 &&
    !game.input.fireHeld &&
    !game._autoFiring &&
    !(p.fireAnim > 0) &&
    !game.input.left &&
    !game.input.right &&
    !game.input.jumpPressed &&
    !game.input.tonguePressed;

  if (hasAbility(game, 'camouflage') && isStill) {
    if (p.camouflaged) {
      ab.camoStealthTimer = Math.max(0, (ab.camoStealthTimer || 0) - dt);
      if (ab.camoStealthTimer <= 0) {
        p.camouflaged = false;
        ab.stillTimer = 0;
        ab.camoCd = FROG_ABILITIES_CFG.CAMO_COOLDOWN_SEC;
      }
    } else if ((ab.camoCd || 0) <= 0) {
      const needSec = p.crouching ? FROG_ABILITIES_CFG.CAMO_CROUCH_SEC : FROG_ABILITIES_CFG.CAMO_STILL_SEC;
      ab.stillTimer += dt;
      if (ab.stillTimer >= needSec) {
        p.camouflaged = true;
        ab.camoStealthTimer = FROG_ABILITIES_CFG.CAMO_STEALTH_SEC;
        game.particles.addPopup(p.x, p.y - 82, '变色伪装!', '#8effb3', 0.9);
      }
    } else {
      ab.stillTimer = 0;
    }
  } else {
    ab.stillTimer = 0;
    p.camouflaged = false;
    ab.camoStealthTimer = 0;
  }
}

export function getAbilitySpriteKey(game) {
  const ab = game.abilities;
  const p = game.player;
  const imgs = game.assets?.images;
  if (!ab || !p || !imgs) return null;

  if (ab.croakAnim > 0 && imgs.frogCroak) return 'frogCroak';
  if (ab.slamming && imgs.frogSlam) return 'frogSlam';
  if (ab.wallClinging && imgs.frogWall) return 'frogWall';
  if (p.camouflaged && imgs.frogCamo) return 'frogCamo';
  if (ab.chargeReady && p.crouching && p.onGround && imgs.frogCharge) return 'frogCharge';
  if (isInWater(game, p) && !p.onGround && imgs.frogSwim) return 'frogSwim';
  return null;
}

export function renderFrogAbilityOverlays(game, ctx, sx) {
  const ab = game.abilities;
  const p = game.player;
  if (!ab || !p) return;

  // Sonic Croak expanding ring VFX
  if (ab.croakRing > 0) {
    const progress = 1 - ab.croakRing / 0.55;
    renderSonicCroakVfx(ctx, sx, p.y - 46, progress);
  }

  // Charge Jump glow aura
  if (ab.chargeReady && p.crouching && p.onGround) {
    renderChargeJumpVfx(ctx, sx, p.y, game.time || 0);
  }
}
