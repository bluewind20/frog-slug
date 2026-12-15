// T4: Goat Personality AI — Charge/Stuck, Eat Pickups, Herd Flee, Surrender/Mercy, Diverse Deaths, Bleat Bubbles

import { VIEW_WIDTH, GROUND_Y } from '../constants.js';
import { GOAT_IDLE_CHEW_LINES } from './envNarrative.js';
import { healPlayer } from './hpTier.js';

const CHARGER_VIEW_PAD = 16; // 冲锋羊允许起冲蓄力的屏内安全边距(px)

export const GOAT_CFG = {
  WINDUP_TIME: 0.6,
  CHARGE_SPEED: 520,
  CHARGE_MAX_TIME: 1.15,
  STUCK_TIME: 1.8,
  STUCK_DMG_MULT: 1.5,
  SKID_TIME: 0.5,
  EAT_DETECT_DIST: 300,
  EAT_DURATION: 1.2,
  HERD_RADIUS: 200,
  HERD_FLEE_CHANCE: 0.6,
  HERD_FLEE_TIME: 1.0,
  SURRENDER_HP_RATIO: 0.5,
  SURRENDER_CHANCE: 0.45,
  SURRENDER_GRACE_TIME: 3.0,
  MERCY_BONUS: 1000,
  GUARD_LV3_MERCY_COINS: 5,      // 门卫亭 Lv.3 宽恕掉落 5×5 = +25 蝌蚪币
  GUARD_LV3_MERCY_COIN_VAL: 5,
  GUARD_LV3_MERCY_SHIELD: 30,    // 门卫亭 Lv.3 满血宽恕转化为 +30 护盾（封顶 80）
};

export const GOAT_BLEATS = [
  '咩？！青蛙！',
  '别打我的角！',
  '这箱子真香！',
  '俺投降别开枪',
  '羊生太难了！',
  '冲啊顶飞他！',
  '哎哟卡住啦！',
  '快跑啊兄弟们',
  '我的羊毛啊！',
  '烤焦啦咩！！',
  '电得我炸毛！',
  '午餐归我啦！',
  '老大救命咩！',
  '今天草真咸！',
  '不打了回家！',
];

const SMALL_GOAT_TYPES = new Set(['rifle', 'charger', 'pyro', 'diver', 'astro']);
const EATER_TYPES = new Set(['rifle', 'charger']);
const HEAVY_LEADER_TYPES = new Set(['mech', 'bunker', 'turret']);

// W4-M5.2: special-event lines win the (max 2) on-screen bubble slots and linger a bit longer
const PRIORITY_BLEATS = new Set(['俺投降别开枪', '老大倒了快跑！', '快跑啊兄弟们', '哎哟卡住啦！']);
const MAX_BUBBLES_ON_SCREEN = 2;

export function triggerBleat(game, e, fixedText = null) {
  e.bleatText = fixedText || GOAT_BLEATS[Math.floor(game.nextRandom() * GOAT_BLEATS.length)];
  e.bleatPriority = PRIORITY_BLEATS.has(e.bleatText) ? 1 : 0;
  e.bleatTimer = e.bleatPriority ? 1.3 : 0.95;
}

export function onEnemyKilledGoatBrain(game, deadEnemy) {
  // W2.0 hook: when an alpha/leader goat falls, nearby followers can panic/flee (expanded in W2-M5).
  if (!game || !deadEnemy) return;
  if (deadEnemy._isRallyLeader) {
    for (const other of game.enemies) {
      if (other === deadEnemy || other.isMidBoss || !SMALL_GOAT_TYPES.has(other.type)) continue;
      if (other._rallyLeaderRef === deadEnemy || Math.hypot(other.x - deadEnemy.x, other.y - deadEnemy.y) <= 260) {
        other._witnessedLeaderDeath = true;
        other._rallyLeaderRef = null;
        if (other.aiState !== 'surrender' && other.aiState !== 'stuck') {
          other.aiState = 'flee';
          other.stateTimer = 1.35;
          other.facing = other.x >= game.player.x ? 1 : -1;
          triggerBleat(game, other, '老大倒了快跑！');
        }
      }
    }
  }
}

export function triggerHerdFlee(game, sourceGoat) {
  for (const other of game.enemies) {
    if (other === sourceGoat || other.isMidBoss || !SMALL_GOAT_TYPES.has(other.type)) continue;
    if (other.aiState === 'surrender' || other.aiState === 'flee' || other.aiState === 'stuck') continue;
    if (Math.hypot(other.x - sourceGoat.x, other.y - sourceGoat.y) <= GOAT_CFG.HERD_RADIUS) {
      if (game.nextRandom() < GOAT_CFG.HERD_FLEE_CHANCE) {
        other.aiState = 'flee';
        other.stateTimer = GOAT_CFG.HERD_FLEE_TIME;
        other.facing = other.x >= game.player.x ? 1 : -1;
        triggerBleat(game, other, '快跑啊兄弟们');
      }
    }
  }
}

function tryStartSurrender(game, e) {
  if (game.boss && game.boss.active && !game.boss.dead) return false;
  if (game.activeLockEncounter && game.activeLockEncounter.isBossZone) return false;
  if (e.isMidBoss || !SMALL_GOAT_TYPES.has(e.type)) return false;
  if (e._surrenderChecked) return false;

  const hasHeavyLeader = game.enemies.some(
    (o) =>
      o !== e &&
      (o.isMidBoss || o._isRallyLeader || HEAVY_LEADER_TYPES.has(o.type)) &&
      Math.hypot(o.x - e.x, o.y - e.y) <= 320
  );
  if (hasHeavyLeader) return false;

  const lowHp = e.hp / Math.max(1, e.maxHp) < GOAT_CFG.SURRENDER_HP_RATIO;
  if (!lowHp && !e._witnessedLeaderDeath) return false;

  e._surrenderChecked = true;
  if (game.nextRandom() < GOAT_CFG.SURRENDER_CHANCE) {
    e.aiState = 'surrender';
    game.audio?.playGoatBleat('surrender', game.nextFxRandom?.() ?? game.nextRandom());
    e.stateTimer = 0.7;
    e.surrenderElapsed = 0;
    e.vx = 0;
    triggerBleat(game, e, '俺投降别开枪');
    return true;
  }
  return false;
}

function tryFindFood(game, e) {
  if (!EATER_TYPES.has(e.type) || e.isMidBoss) return false;
  if (e.aiState && e.aiState !== 'idle') return false;
  if (game.enemies.some((o) => o !== e && (o.aiState === 'seek_food' || o.aiState === 'eating'))) {
    return false;
  }

  let best = null;
  let bestDist = GOAT_CFG.EAT_DETECT_DIST;
  for (const pk of game.pickups) {
    if (pk.kind === 'COIN') continue;
    const d = Math.abs(pk.x - e.x);
    if (d < bestDist && Math.abs(pk.y - e.y) < 70) {
      bestDist = d;
      best = { kind: 'pickup', ref: pk };
    }
  }
  if (!best) {
    for (const pr of game.props) {
      if (!pr.alive || pr.kind === 'cover_wall' || pr.kind === 'secret_wall') continue;
      const d = Math.abs(pr.x - e.x);
      if (d < bestDist && Math.abs(pr.y - e.y) < 70) {
        bestDist = d;
        best = { kind: 'prop', ref: pr };
      }
    }
  }
  if (best) {
    e.aiState = 'seek_food';
    e.foodTarget = best;
    triggerBleat(game, e, '这箱子真香！');
    return true;
  }
  return false;
}

/**
 * Runs goat personality state machine.
 * Returns true if this goat's update for the frame was handled (skip default AI),
 * or 'removed' if the goat escaped off-screen and was already removed from game.enemies.
 */
export function updateGoatBrain(game, e, index, dt) {
  if (e.bleatTimer > 0) e.bleatTimer = Math.max(0, e.bleatTimer - dt);
  if (e.stunTimer > 0) {
    e.stunTimer = Math.max(0, e.stunTimer - dt);
    e._idleChewTimer = 0;
    e.vx = 0;
    return true;
  }

  const p = game.player;
  const dx = p.x - e.x;
  const dist = Math.abs(dx);

  // W3-M2: Cancel idle document/grass chewing immediately if player approaches or goat takes damage
  if (e._lastChewHp === undefined) e._lastChewHp = e.hp;
  const tookDamage = e.hp < e._lastChewHp || (e.flash || 0) > 0;
  e._lastChewHp = e.hp;
  if (e._idleChewTimer > 0) {
    if (dist < 240 || tookDamage || e.slimeTimer > 0 || (e.aiState && e.aiState !== 'idle')) {
      e._idleChewTimer = 0;
    } else {
      e._idleChewTimer = Math.max(0, e._idleChewTimer - dt);
      e.vx = 0;
      return true;
    }
  }

  // 1) Surrender -> Flee -> Mercy off-screen escape!
  if (e.aiState === 'surrender' || e.aiState === 'flee') {
    e.surrenderElapsed = (e.surrenderElapsed || 0) + dt;
    if (e.aiState === 'surrender') {
      e.stateTimer -= dt;
      e.vx = 0;
      if (e.stateTimer <= 0) {
        e.aiState = 'flee';
        e.fleeFromSurrender = true;
        e.facing = e.x >= p.x ? 1 : -1;
        triggerHerdFlee(game, e);
      }
      return true;
    }

    // Fleeing
    const slimeMult = e.slimeTimer > 0 ? 0.4 : 1.0;
    e.vx = e.facing * 240 * slimeMult;
    e.x += e.vx * dt;
    if (e.fleeFromSurrender) {
      const offScreen = e.x < game.camX - 50 || e.x > game.camX + VIEW_WIDTH + 50;
      if (offScreen || e.surrenderElapsed >= GOAT_CFG.SURRENDER_GRACE_TIME) {
        game.enemies.splice(index, 1);
        const popX = Math.max(game.camX + 80, Math.min(game.camX + VIEW_WIDTH - 80, e.x));
        game.addScore(GOAT_CFG.MERCY_BONUS, popX, e.y - 78, `仁慈 +${GOAT_CFG.MERCY_BONUS}`, '#8eff75', false);
        if (game.saveSystem) game.saveSystem.incStat('spared', 1);
        if (Number(game.save?.village?.buildings?.guard || 1) >= 3) {
          game.spawnTadpoleCoins?.(popX, e.y - 48, GOAT_CFG.GUARD_LV3_MERCY_COINS, GOAT_CFG.GUARD_LV3_MERCY_COIN_VAL);
          if (p.hp >= p.maxHp - 0.5) {
            p.shield = Math.min(80, (p.shield || 0) + GOAT_CFG.GUARD_LV3_MERCY_SHIELD);
            game.particles?.addPopup(p.x, p.y - 96, `仁慈护盾 +${GOAT_CFG.GUARD_LV3_MERCY_SHIELD}!`, '#66f0ff', 1.0);
          } else {
            healPlayer(game, p, 20);
            game.particles?.addPopup(p.x, p.y - 96, '仁慈回血 +1心!', '#7dff75', 1.0);
          }
        }
        return 'removed';
      }
    } else {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.aiState = 'idle';
      }
    }
    return true;
  }

  if (tryStartSurrender(game, e)) {
    return true;
  }

  // W2-M5: Rally Rush state (triggered by nearby Alpha/Leader goat windup)
  if (e.aiState === 'rally_rush') {
    const slimeMult = e.slimeTimer > 0 ? 0.4 : 1.0;
    e.facing = dx >= 0 ? 1 : -1;
    let blocked = false;
    for (const pr of game.props) {
      if (!pr.alive) continue;
      const hitW = pr.kind === 'cover_wall' ? (pr.w || 46) * 0.5 + 18 : 34;
      if (Math.abs(pr.x - (e.x + e.facing * 16)) < hitW && Math.abs(pr.y - e.y) < 52) {
        blocked = true;
        break;
      }
    }
    e.vx = blocked ? 0 : e.facing * 260 * slimeMult;
    e.x += e.vx * dt;
    e.stateTimer -= dt;
    if (e.stateTimer <= 0 || dist < 64) {
      e.aiState = 'idle';
      e._rallyLeaderRef = null;
    }
    return true;
  }

  // W2-M5: Climbing up to high platform to flank elevated player
  if (e.aiState === 'climbing' && e._climbTarget) {
    if (e.slimeTimer > 0) {
      e.aiState = 'idle';
      e._climbTarget = null;
      return false;
    }
    e.vx = 0;
    e.vy = 0;
    e.onGround = false;
    e.y -= 155 * dt;
    if (e.y <= e._climbTarget.y) {
      e.y = e._climbTarget.y;
      e.x = e._climbTarget.side === 'left'
        ? e._climbTarget.x + 24
        : e._climbTarget.x + e._climbTarget.w - 24;
      e.onGround = true;
      e.aiState = 'idle';
      e._climbTarget = null;
    }
    return true;
  }

  // 2) Charger (and 30% Shield) Horn-Charge & Stuck State Machine
  const canCharge = e.type === 'charger' || (e.type === 'shield' && e._canShieldCharge);
  if (e.type === 'shield' && e._canShieldCharge === undefined) {
    e._canShieldCharge = game.nextRandom() < 0.3;
  }

  if (canCharge) {
    if (!e.aiState || e.aiState === 'idle') {
      const inView = e.x >= game.camX + CHARGER_VIEW_PAD && e.x <= game.camX + VIEW_WIDTH - CHARGER_VIEW_PAD;
      if (dist < 560 && inView && !(e.slimeTimer > 0)) {
        e.aiState = 'windup';
        e.stateTimer = GOAT_CFG.WINDUP_TIME;
        e.facing = dx >= 0 ? 1 : -1;
        e.vx = 0;
        e._isRallyLeader = true;
        triggerBleat(game, e, '冲啊顶飞他！');
        // W2-M5: Broadcast rally rush to nearby rifle/charger allies
        for (const other of game.enemies) {
          if (other === e || other.isMidBoss) continue;
          if (other.type !== 'rifle' && other.type !== 'charger') continue;
          if (other.aiState && other.aiState !== 'idle') continue;
          if (other.slimeTimer > 0) continue;
          if (Math.hypot(other.x - e.x, other.y - e.y) <= 260) {
            other.aiState = 'rally_rush';
            other.stateTimer = 1.1;
            other._rallyLeaderRef = e;
            other.facing = p.x >= other.x ? 1 : -1;
            triggerBleat(game, other, '跟老大冲！');
          }
        }
        return true;
      }
    } else if (e.aiState === 'windup') {
      e.vx = 0;
      e.stateTimer -= dt;
      if (game.nextFxRandom() < 1 - Math.pow(0.65, dt * 60)) game.particles.spawnDust(e.x - e.facing * 12, e.y, 1);
      if (e.stateTimer <= 0) {
        e.aiState = 'charging';
        e.stateTimer = GOAT_CFG.CHARGE_MAX_TIME;
      }
      return true;
    } else if (e.aiState === 'charging') {
      e.vx = e.facing * GOAT_CFG.CHARGE_SPEED;
      e.x += e.vx * dt;
      e.stateTimer -= dt;
      if (game.nextFxRandom() < 1 - Math.pow(0.6, dt * 60)) game.particles.spawnDust(e.x - e.facing * 16, e.y, 1);

      // Hit player?
      if (Math.abs(e.x - p.x) < 42 - (22 - game._playerHurtBox().halfW) && Math.abs(e.y - p.y) < 55) {
        game.hurtPlayer(18);
        e.aiState = 'skid';
        e.stateTimer = GOAT_CFG.SKID_TIME;
        return true;
      }

      // Check collision with props (crate/barrel/cover_wall), other enemies, or camera/lock boundary -> STUCK!
      let hitObstacle = false;
      for (const pr of game.props) {
        const hitW = pr.kind === 'cover_wall' ? (pr.w || 46) * 0.5 + 24 : 42;
        if (pr.alive && Math.abs(pr.x - e.x) < hitW && Math.abs(pr.y - e.y) < 55) {
          hitObstacle = true;
          if (pr.kind === 'barrel') game._damageProp(pr, 99);
          break;
        }
      }
      if (!hitObstacle) {
        for (const other of game.enemies) {
          if (other !== e && Math.abs(other.x - e.x) < 40 && Math.abs(other.y - e.y) < 50) {
            hitObstacle = true;
            break;
          }
        }
      }
      const isEndless = game.mode?.type === 'endless';
      const leftBound = isEndless ? 24 : (game.activeLockEncounter ? game.activeLockEncounter.lockCamX + 46 : game.camX + 24);
      const rightBound = isEndless ? VIEW_WIDTH - 28 : (game.activeLockEncounter ? game.activeLockEncounter.lockCamX + VIEW_WIDTH - 46 : game.stageLength - 32);
      if (!hitObstacle && (e.x <= leftBound || e.x >= rightBound)) {
        hitObstacle = true;
      }

      if (hitObstacle) {
        e.aiState = 'stuck';
        e.stateTimer = GOAT_CFG.STUCK_TIME;
        e.vx = 0;
        game.shake = Math.max(game.shake, 4);
        game.particles.spawnHitSparks(e.x + e.facing * 24, e.y - 36, '#ffe57a', 8);
        triggerBleat(game, e, '哎哟卡住啦！');
        return true;
      }

      if (e.stateTimer <= 0) {
        e.aiState = 'skid';
        e.stateTimer = GOAT_CFG.SKID_TIME;
      }
      return true;
    } else if (e.aiState === 'stuck') {
      e.vx = 0;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.aiState = 'idle';
      }
      return true;
    } else if (e.aiState === 'skid') {
      e.vx *= Math.pow(0.88, dt * 60);
      e.x += e.vx * dt;
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.aiState = 'idle';
      }
      return true;
    }
  }

  // 3) Eat Anything (Pickups / Crates / Barrels)
  if (e.aiState === 'seek_food' && e.foodTarget) {
    const ft = e.foodTarget;
    const exists = ft.kind === 'pickup' ? game.pickups.includes(ft.ref) : ft.ref.alive;
    if (!exists) {
      e.aiState = 'idle';
      e.foodTarget = null;
      return false;
    }
    const fdx = ft.ref.x - e.x;
    e.facing = fdx >= 0 ? 1 : -1;
    if (Math.abs(fdx) > 32) {
      e.vx = e.facing * 145;
      e.x += e.vx * dt;
    } else {
      e.vx = 0;
      e.aiState = 'eating';
      e.stateTimer = GOAT_CFG.EAT_DURATION;
    }
    return true;
  }

  if (e.aiState === 'eating' && e.foodTarget) {
    const ft = e.foodTarget;
    const exists = ft.kind === 'pickup' ? game.pickups.includes(ft.ref) : ft.ref.alive;
    if (!exists) {
      e.aiState = 'idle';
      e.foodTarget = null;
      return false;
    }
    e.vx = 0;
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      if (ft.kind === 'pickup') {
        const pIdx = game.pickups.indexOf(ft.ref);
        if (pIdx !== -1) game.pickups.splice(pIdx, 1);
        if (ft.ref.kind === 'BOMB') {
          game._detonateExplosion(e.x, e.y - 30, 95, 12, false);
        } else {
          game.particles.addPopup(e.x, e.y - 78, '嗝！', '#ffe57a', 1.15);
        }
      } else if (ft.kind === 'prop') {
        if (ft.ref.kind === 'barrel') {
          game._damageProp(ft.ref, 99);
        } else {
          ft.ref.alive = false;
          game.particles.spawnWoodSplinters(ft.ref.x, ft.ref.y - 26);
          game.particles.addPopup(e.x, e.y - 78, '嗝！', '#ffe57a', 1.15);
        }
      }
      e.aiState = 'idle';
      e.foodTarget = null;
    }
    return true;
  }

  // W2-M5: Idle rifle/charger climbs platform edge to flank elevated player
  if (
    (e.type === 'rifle' || e.type === 'charger') &&
    !e.isMidBoss &&
    (!e.aiState || e.aiState === 'idle') &&
    !(e.slimeTimer > 0) &&
    p.y < e.y - 48
  ) {
    for (const plat of (game.platforms || [])) {
      if (plat.y < e.y - 35 && plat.y >= e.y - 210) {
        const nearLeft = Math.abs(e.x - plat.x) < 42;
        const nearRight = Math.abs(e.x - (plat.x + plat.w)) < 42;
        if (nearLeft || nearRight) {
          e.aiState = 'climbing';
          e._climbTarget = { x: plat.x, y: plat.y, w: plat.w, side: nearLeft ? 'left' : 'right' };
          e.vx = 0;
          e.vy = 0;
          triggerBleat(game, e, '攀岩绕后!');
          return true;
        }
      }
    }
  }

  // Idle rifle/charger may spot food within 300px
  if (EATER_TYPES.has(e.type) && (!e.aiState || e.aiState === 'idle')) {
    if (tryFindFood(game, e)) return true;
  }

  // W3-M2: Patrol goat idle document/grass chewing & sister gossip easter egg (non-threatening range 260..560)
  if (
    EATER_TYPES.has(e.type) &&
    !e.isMidBoss &&
    (!e.aiState || e.aiState === 'idle') &&
    !(e.slimeTimer > 0) &&
    dist >= 260 &&
    dist <= 560 &&
    GOAT_IDLE_CHEW_LINES.length > 0
  ) {
    if (e._idleChewCd === undefined) {
      e._idleChewCd = 3.5 + game.nextRandom() * 3.5;
    }
    e._idleChewCd -= dt;
    if (e._idleChewCd <= 0) {
      e._idleChewTimer = 1.4;
      e._idleChewCd = 6.0 + game.nextRandom() * 4.5;
      e.vx = 0;
      const line = GOAT_IDLE_CHEW_LINES[Math.floor(game.nextRandom() * GOAT_IDLE_CHEW_LINES.length)];
      triggerBleat(game, e, line);
      return true;
    }
  }

  return false;
}

export function getGoatSpriteKey(e) {
  if (e.aiState === 'stuck') return 'goatStuck';
  if (e.aiState === 'eating' || (e._idleChewTimer || 0) > 0) return 'goatEat';
  if (e.aiState === 'surrender') return 'goatSurrender';
  if (e.aiState === 'flee') return 'goatFlee';
  return null;
}

// W6-M8: wizard goat hat + staff, drawn in code (uses ellipse, not .arc, to keep the arc whitelist untouched)
function drawWizardProps(ctx, e, sx, time, hasArt) {
  const f = e.facing === 1 ? 1 : -1;
  const prog = e.windupTimer > 0 && e.windupMax > 0 ? 1 - e.windupTimer / e.windupMax : 0;
  if (hasArt) {
    // whole-sprite art provides hat/staff/robe; keep only the casting glow effect
    if (prog > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(182,255,138,' + (0.15 + prog * 0.35) + ')';
      ctx.beginPath(); ctx.ellipse(sx + f * 34, e.y - 78, 10 + prog * 14, 10 + prog * 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    return;
  }
  ctx.save();
  ctx.translate(sx, e.y);
  // staff
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(f * 30, 2); ctx.lineTo(f * 34, -74); ctx.stroke();
  const orbR = 7 + prog * 7 + Math.sin(time * 6) * 1;
  ctx.fillStyle = 'rgba(182,255,138,' + (0.35 + prog * 0.45) + ')';
  ctx.beginPath(); ctx.ellipse(f * 34, -78, orbR * 1.7, orbR * 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = prog > 0 ? '#eaffc8' : '#7dff5e';
  ctx.strokeStyle = '#16040a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(f * 34, -78, orbR, orbR, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // pointed star hat
  ctx.translate(f * 4, -80);
  ctx.fillStyle = '#4b2a8a'; ctx.strokeStyle = '#16040a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(f * 6 - 2, -34); ctx.lineTo(16, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6b3fc4';
  ctx.beginPath(); ctx.ellipse(0, 4, 21, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(-3, -14, 4, 4);
  ctx.fillRect(f * 2 - 1, -26, 3, 3);
  ctx.restore();
}

const _bubbleCandidates = [];
const _bubbleSet = new Set();

export function renderGoatOverlays(ctx, game) {
  // W4-M5.2: only the top-N bubbles (priority first, then freshest) are drawn; reuse collections to avoid per-frame allocs
  _bubbleCandidates.length = 0;
  _bubbleSet.clear();
  for (let i = 0; i < game.enemies.length; i++) {
    const e = game.enemies[i];
    if (e.bleatTimer > 0 && e.bleatText) _bubbleCandidates.push(e);
  }
  if (_bubbleCandidates.length > 0) {
    if (_bubbleCandidates.length > MAX_BUBBLES_ON_SCREEN) {
      _bubbleCandidates.sort((a, b) => (b.bleatPriority || 0) - (a.bleatPriority || 0) || b.bleatTimer - a.bleatTimer);
    }
    const n = Math.min(_bubbleCandidates.length, MAX_BUBBLES_ON_SCREEN);
    for (let i = 0; i < n; i++) _bubbleSet.add(_bubbleCandidates[i]);
  }
  const bubbleSet = _bubbleSet;
  for (const e of game.enemies) {
    const sx = Math.floor(e.x - game.camX);
    if (sx < -80 || sx > VIEW_WIDTH + 80) continue;

    if (e.type === 'wizard') {
      const wi0 = game.assets && game.assets.images && game.assets.images.art2_wizard_goat_0;
      drawWizardProps(ctx, e, sx, game.time || 0, Boolean(wi0 && wi0.complete && wi0.naturalWidth));
    }

    if (e.aiState === 'windup') {
      ctx.save();
      ctx.font = '900 24px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#000';
      ctx.strokeText('!', sx, e.y - e.h - 14);
      ctx.fillStyle = '#ff3838';
      ctx.fillText('!', sx, e.y - e.h - 14);
      ctx.restore();
    }

    if (bubbleSet.has(e)) {
      ctx.save();
      const bx = sx;
      const by = e.y - e.h - 24;
      ctx.globalAlpha = Math.min(1, e.bleatTimer / 0.18);
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      const tw = ctx.measureText(e.bleatText).width + 14;
      ctx.fillStyle = 'rgba(255, 252, 238, 0.94)';
      ctx.strokeStyle = '#1b1610';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - tw / 2, by - 16, tw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b1610';
      ctx.textAlign = 'center';
      ctx.fillText(e.bleatText, bx, by - 1);
      ctx.restore();
    }
  }
}
