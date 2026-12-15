// T2: Frog Tongue System — Grapple Swing, Bullet Swallow/Spit, Goat Cannon, Item Grab

import { VIEW_WIDTH, GROUND_Y } from '../constants.js';
import { addCroakEnergy, FROG_ABILITIES_CFG } from './frogAbilities.js';
import { checkMechanicTongueHit, getMechanicTongueTargets } from '../mechanics/index.js';
import { getSelectedCharacter, applyPoisonToEnemy } from './characters.js';
import { grantSlimeCoating } from './fusion.js';
import { registerKill } from './scoring.js';
import { recordEnemyKillCodex } from './codex.js';
import { checkEnvScreenTongueHit } from './envNarrative.js';
import { formBlocksTongue } from './frogForms.js';

export const TONGUE_CFG = {
  EXTEND_SPEED: 1400,
  RETRACT_SPEED: 1650,
  MAX_LENGTH: 260,
  COOLDOWN: 0.35,
  MOUTH_MAX_TIME: 4.0,
  PULL_DURATION: 0.25,
  CONE_COS: Math.cos((28 * Math.PI) / 180),
  SWING_TANGENTIAL_ACCEL: 920,
  SWING_ENEMY_DPS: 1.5,
  GOAT_CANNON_RADIUS: 90,
  GOAT_CANNON_DMG: 14,
  BIG_ENEMY_DMG: 4,
  BIG_ENEMY_STUN: 0.3,
  SPIT_BULLET_SPEED: 840,
  SPIT_SNAP_COS: Math.cos((28 * Math.PI) / 180), // 反吐对敌人/Boss轻吸附半角余弦(±28°)
  SPIT_SNAP_MAX_DIST: 680,                      // 反吐轻吸附最大距离
  SWING_JUMP_RELEASE_VY: -480,                  // 跳脱钩保底上抛速度
  SWING_TONGUE_RELEASE_VY: -180,                // 按舌头键脱钩轻微上抬速度
  SWING_RELEASE_MAX_VX: 520,                    // 脱钩水平速度软上限
  SWING_GROUND_CLEARANCE: 56,                   // 挂钩瞬间离地收绳安全高度
  BOSS_ENGINE_HIT_R: 58,                        // M7 飞艇引擎舌粘判定半径(px)
  BOSS_ENGINE_LATCH_INVULN: 0.45,               // 舌粘引擎及过载弹离保护无敌时长(秒)
  BOSS_ENGINE_EJECT_VX: -220,                   // 引擎过载后玩家左上方安全弹离水平速度
  BOSS_ENGINE_EJECT_VY: -340,                   // 引擎过载后玩家左上方安全弹离垂直速度
  TUTORIAL_BANNER_SEC: 2.8,                     // M1 首次挂环舌头教学横幅停留时长(s)
  TUTORIAL_KEY: 'frog_slug_tut_tongue_v1',
};

const SWALLOW_GOAT_TYPES = new Set(['rifle', 'charger', 'pyro', 'diver', 'astro']);
const SWING_ENEMY_TYPES = new Set(['jet', 'ufo']);

export function createTongueState() {
  return {
    state: 'ready', // 'ready' | 'extending' | 'attached' | 'pulling' | 'retracting'
    cd: 0,
    length: 0,
    dirX: 1,
    dirY: 0,
    tipX: 0,
    tipY: 0,
    attach: null, // { x, y, enemy, ropeLen }
    pull: null,   // { kind: 'goat'|'pickup'|'prop', ref, startX, startY, timer, duration }
    spitAnim: 0,
    tutorialShown: false,
  };
}

function getMouthOrigin(player) {
  return {
    x: player.x + player.facing * 14,
    y: player.y - (player.crouching ? 28 : 48),
  };
}

function getTongueAimVector(game, origin) {
  const p = game.player;
  const inp = game.input;

  let dx = p.facing;
  let dy = 0;

  if (inp.usingMouseAim && inp.mouseX >= 0) {
    const wx = inp.mouseX + game.camX;
    const wy = inp.mouseY;
    const mdx = wx - origin.x;
    const mdy = wy - origin.y;
    const mlen = Math.hypot(mdx, mdy);
    if (mlen > 10) {
      dx = mdx / mlen;
      dy = mdy / mlen;
    }
  } else {
    const kx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    const ky = (inp.downKey ? 1 : 0) - (inp.up ? 1 : 0);
    if (kx !== 0 || ky !== 0) {
      const klen = Math.hypot(kx, ky);
      dx = kx / klen;
      dy = ky / klen;
    }
  }

  // Dedicated priority cone-snap (independent of gun auto-aim!)
  const candidates = [];
  const checkCand = (priority, tx, ty, wide = false) => {
    const vx = tx - origin.x;
    const vy = ty - origin.y;
    const dist = Math.hypot(vx, vy);
    if (dist < 10 || dist > TONGUE_CFG.MAX_LENGTH + 20) return;
    const nx = vx / dist;
    const ny = vy / dist;
    const dot = nx * dx + ny * dy;
    // Allow generous overhead snap for anchors when airborne!
    const minCos = wide ? -0.25 : TONGUE_CFG.CONE_COS;
    if (dot >= minCos) {
      candidates.push({ priority, dist, nx, ny });
    }
  };

  for (const b of game.enemyBullets) checkCand(1, b.x, b.y, false);
  for (const mt of getMechanicTongueTargets(game)) {
    checkCand(mt.priority ?? 1.5, mt.x, mt.y, Boolean(mt.wide));
  }
  if (game.boss?.active && !game.boss.dead && Array.isArray(game.boss.crackProps)) {
    for (const cp of game.boss.crackProps) {
      if (!cp.alive) continue;
      if (cp.kind === 'boss_engine' || cp.kind === 'boss_tentacle') {
        checkCand(1.5, cp.x, cp.y, true);
      } else if (cp.kind === 'boss_meteor' && !cp.hurled) {
        checkCand(1.5, cp.x, cp.y, true);
      } else if (cp.kind === 'boss_barrel' && !cp.rolling && game.boss.state !== 'enter') {
        checkCand(1.5, cp.x, cp.y - 36, false);
      }
    }
  }
  for (const a of (game.anchors || [])) checkCand(2, a.x, a.y, !p.onGround);
  for (const e of game.enemies) {
    if (SWING_ENEMY_TYPES.has(e.type)) checkCand(2, e.x, e.y - e.h * 0.5, !p.onGround);
  }
  for (const e of game.enemies) {
    if (SWALLOW_GOAT_TYPES.has(e.type) && !e.isMidBoss) checkCand(3, e.x, e.y - e.h * 0.5, false);
  }
  for (const pk of game.pickups) checkCand(4, pk.x, pk.y - 24, false);
  for (const pr of game.props) {
    if (pr.alive) checkCand(4, pr.x, pr.y - 26, false);
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => a.priority - b.priority || a.dist - b.dist);
    return { x: candidates[0].nx, y: candidates[0].ny };
  }
  return { x: dx, y: dy };
}

function getSpitAimVector(game, origin) {
  const p = game.player;
  const inp = game.input;

  let dx = p.facing;
  let dy = 0;

  if (inp.usingMouseAim && inp.mouseX >= 0) {
    const wx = inp.mouseX + game.camX;
    const wy = inp.mouseY;
    const mdx = wx - origin.x;
    const mdy = wy - origin.y;
    const mlen = Math.hypot(mdx, mdy);
    if (mlen > 10) {
      dx = mdx / mlen;
      dy = mdy / mlen;
    }
  } else if (game.aimLockTarget) {
    const ldx = game.aimLockTarget.x - origin.x;
    const ldy = game.aimLockTarget.y - origin.y;
    const llen = Math.hypot(ldx, ldy);
    if (llen > 10) {
      dx = ldx / llen;
      dy = ldy / llen;
    }
  } else if (Math.hypot(p.aimX || 0, p.aimY || 0) > 0.1) {
    const alen = Math.hypot(p.aimX, p.aimY);
    dx = p.aimX / alen;
    dy = p.aimY / alen;
  }

  // Light ±28° combat snap ONLY to alive enemies and active Boss (never anchors/bullets/coins/props)
  let best = null;
  let bestScore = Infinity;
  const consider = (tx, ty) => {
    const vx = tx - origin.x;
    const vy = ty - origin.y;
    const dist = Math.hypot(vx, vy);
    if (dist < 10 || dist > TONGUE_CFG.SPIT_SNAP_MAX_DIST) return;
    const nx = vx / dist;
    const ny = vy / dist;
    const dot = nx * dx + ny * dy;
    if (dot < TONGUE_CFG.SPIT_SNAP_COS) return;
    const score = dist + (1 - dot) * 400;
    if (score < bestScore) {
      bestScore = score;
      best = { x: nx, y: ny };
    }
  };
  for (const e of game.enemies) {
    if (e.dead || e.hp <= 0) continue;
    consider(e.x, e.y - e.h * 0.5);
  }
  const b = game.boss;
  if (b && b.active && !b.dead) {
    consider(b.x - 20, b.y - 115);
  }
  return best || { x: dx, y: dy };
}

export function spitFromMouth(game) {
  const p = game.player;
  const t = game.tongue;
  if (!p.mouth) return false;

  const origin = getMouthOrigin(p);
  const aim = getSpitAimVector(game, origin);
  const mouth = p.mouth;
  p.mouth = null;
  t.spitAnim = 0.22;
  t.cd = TONGUE_CFG.COOLDOWN * (p.tongueCdMult || 1);
  game.audio.playTongueSlash();

  if (mouth.kind === 'bullet') {
    const reflectedDmg = Math.max(12, Math.round((mouth.origDmg || 14) * (p.spitDmgMult || 1.0)));
    game.playerBullets.push({
      kind: 'SPIT_BULLET',
      x: origin.x + aim.x * 24,
      y: origin.y + aim.y * 24,
      vx: aim.x * TONGUE_CFG.SPIT_BULLET_SPEED,
      vy: aim.y * TONGUE_CFG.SPIT_BULLET_SPEED,
      dmg: reflectedDmg,
      reflectedFromDmg: mouth.origDmg || 14,
      color: mouth.color || '#ff7be5',
      r: 10,
      life: 1.5,
      pierce: true,
    });
    game.particles.spawnMuzzleFlash(origin.x + aim.x * 22, origin.y + aim.y * 22, aim.x, aim.y, 18, '#ff8ce6');
    if (game.saveSystem) game.saveSystem.incStat('bulletsReturned', 1);
  } else if (mouth.kind === 'goat') {
    game.grenades.push({
      kind: 'goat_cannon',
      x: origin.x + aim.x * 26,
      y: origin.y + aim.y * 20,
      vx: aim.x * 560,
      vy: aim.y * 520 - 120,
      fuse: 2.2,
      bounces: 0,
      // W4-M3.3: bowling ball — rolls through up to 2 small goats before exploding
      pierceLeft: 2,
      bowlHits: [],
      dmg: TONGUE_CFG.GOAT_CANNON_DMG,
      radius: TONGUE_CFG.GOAT_CANNON_RADIUS,
      isGoatCannon: true,
      poisoned: Boolean(mouth.poisoned),
    });
    game.particles.spawnWoolPuff(origin.x + aim.x * 20, origin.y, 6);
  }
  return true;
}

function tryTongueHit(game, tipX, tipY) {
  const p = game.player;
  const t = game.tongue;

  // Priority 0.5: Stage mechanic interactive tongue targets (e.g. fireflies, meteors)
  if (checkMechanicTongueHit(game, tipX, tipY)) {
    return true;
  }

  // Priority 1: Enemy bullets -> swallow! (T13: Bullfrog gets 1.6x catch radius & longer hold)
  const ch = getSelectedCharacter(game);
  const catchMult = ch.tongueCatchMult || 1.0;
  for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
    const b = game.enemyBullets[i];
    if (Math.hypot(b.x - tipX, b.y - tipY) <= (34 * catchMult) + (b.r || 6)) {
      game.enemyBullets.splice(i, 1);
      p.mouth = { kind: 'bullet', origDmg: b.dmg || 14, color: b.color || '#ff88dd', timer: ch.mouthHoldSec || TONGUE_CFG.MOUTH_MAX_TIME };
      addCroakEnergy(game, FROG_ABILITIES_CFG.CROAK_TONGUE_GAIN);
      grantSlimeCoating(game, '舌吞蘸液');
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      game.audio.playPickup(false);
      game.particles.spawnHitSparks(tipX, tipY, '#ff8ce6', 8);
      game.particles.addPopup(p.x, p.y - 84, '吞弹成功！', '#ff9ae8', 1.1);
      return true;
    }
  }

  // Priority 2: Anchors or flying enemies -> attach & swing!
  for (const a of (game.anchors || [])) {
    if (Math.hypot(a.x - tipX, a.y - tipY) <= 36) {
      const origin = getMouthOrigin(p);
      const maxClearLen = Math.max(55, GROUND_Y - TONGUE_CFG.SWING_GROUND_CLEARANCE - a.y);
      const ropeLen = Math.max(55, Math.min(TONGUE_CFG.MAX_LENGTH, Math.hypot(a.x - origin.x, a.y - origin.y), maxClearLen));
      t.state = 'attached';
      t.attach = { x: a.x, y: a.y, enemy: null, ropeLen };
      t.tipX = a.x;
      t.tipY = a.y;
      p.swinging = true;
      p.onGround = false;
      game.audio.playTongueSlash();
      game.particles.spawnHitSparks(a.x, a.y, '#ffe57a', 7);
      return true;
    }
  }
  for (const e of game.enemies) {
    if (SWING_ENEMY_TYPES.has(e.type) && Math.hypot(e.x - tipX, (e.y - e.h * 0.5) - tipY) <= 44) {
      const origin = getMouthOrigin(p);
      const ey = e.y - e.h * 0.5;
      const maxClearLen = Math.max(60, GROUND_Y - TONGUE_CFG.SWING_GROUND_CLEARANCE - ey);
      const ropeLen = Math.max(60, Math.min(TONGUE_CFG.MAX_LENGTH, Math.hypot(e.x - origin.x, ey - origin.y), maxClearLen));
      t.state = 'attached';
      t.attach = { x: e.x, y: ey, enemy: e, ropeLen };
      t.tipX = e.x;
      t.tipY = ey;
      p.swinging = true;
      p.onGround = false;
      game.audio.playTongueSlash();
      return true;
    }
  }

  // Priority 3: Small goats -> pull & swallow!
  for (const e of game.enemies) {
    if (SWALLOW_GOAT_TYPES.has(e.type) && !e.isMidBoss) {
      if (Math.hypot(e.x - tipX, (e.y - e.h * 0.5) - tipY) <= 42) {
        t.state = 'pulling';
        t.pull = { kind: 'goat', ref: e, startX: e.x, startY: e.y, timer: TONGUE_CFG.PULL_DURATION, duration: TONGUE_CFG.PULL_DURATION };
        e.stunTimer = Math.max(e.stunTimer || 0, 0.5);
        game.audio.playGoatBleat('hit', game.nextFxRandom());
        return true;
      }
    }
  }

  // Priority 4: Pickups & crates -> pull!
  for (const pk of game.pickups) {
    if (Math.hypot(pk.x - tipX, (pk.y - 24) - tipY) <= 36) {
      t.state = 'pulling';
      t.pull = { kind: 'pickup', ref: pk, startX: pk.x, startY: pk.y, timer: 0.2, duration: 0.2 };
      return true;
    }
  }
  for (const pr of game.props) {
    if (pr.alive && Math.hypot(pr.x - tipX, (pr.y - 26) - tipY) <= 32 && Math.hypot(pr.x - p.x, pr.y - p.y) > 44) {
      game._damageProp(pr, 2);
      if (pr.kind !== 'watchtower') pr.x += Math.sign(p.x - pr.x) * 48;
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      return true;
    }
  }
  if (checkEnvScreenTongueHit(game, tipX, tipY)) {
    t.state = 'retracting';
    t.cd = TONGUE_CFG.COOLDOWN;
    return true;
  }

  // Priority 5: Large enemies / Mid-Boss / Boss -> 4 dmg + 0.3s stun + bounce back (T13: Red Frog poisons!)
  for (const e of game.enemies) {
    if (Math.hypot(e.x - tipX, (e.y - e.h * 0.5) - tipY) <= Math.max(e.w, e.h) * 0.55) {
      e.stunTimer = Math.max(e.stunTimer || 0, TONGUE_CFG.BIG_ENEMY_STUN);
      applyPoisonToEnemy(game, e);
      grantSlimeCoating(game, '舌枪蘸液');
      game._damageEnemy(e, TONGUE_CFG.BIG_ENEMY_DMG, p.facing * 180, true);
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      return true;
    }
  }
  if (game.boss.active && !game.boss.dead) {
    // Priority 4.5: Boss interactive crackProps (before Boss body hitbox so engine/tentacle/meteor/barrel are never intercepted!)
    if (Array.isArray(game.boss.crackProps)) {
      for (const cp of game.boss.crackProps) {
        if (!cp.alive) continue;
        if (cp.kind === 'boss_engine' && Math.hypot(cp.x - tipX, cp.y - tipY) <= TONGUE_CFG.BOSS_ENGINE_HIT_R) {
          const origin = getMouthOrigin(p);
          const dist = Math.hypot(cp.x - origin.x, cp.y - origin.y);
          t.state = 'attached';
          t.attach = { x: cp.x, y: cp.y, enemy: null, crackProp: cp, ropeLen: Math.max(70, Math.min(180, dist)) };
          t.tipX = cp.x;
          t.tipY = cp.y;
          p.swinging = true;
          p.onGround = false;
          p.invuln = Math.max(p.invuln || 0, TONGUE_CFG.BOSS_ENGINE_LATCH_INVULN);
          game.audio.playTongueSlash();
          game.particles.spawnHitSparks(cp.x, cp.y, '#ffe878', 8);
          return true;
        }
        if (cp.kind === 'boss_tentacle' && Math.hypot(cp.x - tipX, cp.y - tipY) <= 58) {
          t.tipX = cp.x;
          t.tipY = cp.y;
          return true;
        }
        if (cp.kind === 'boss_meteor' && !cp.hurled && Math.hypot(cp.x - tipX, cp.y - tipY) <= 64) {
          t.tipX = cp.x;
          t.tipY = cp.y;
          return true;
        }
        if (cp.kind === 'boss_barrel' && !cp.rolling && game.boss.state !== 'enter' && Math.hypot(cp.x - tipX, (cp.y - 36) - tipY) <= 54) {
          t.tipX = cp.x;
          t.tipY = cp.y - 36;
          return true;
        }
      }
    }
    if (Math.abs(tipX - game.boss.x) < 125 && tipY >= game.boss.y - 220 && tipY <= game.boss.y + 10) {
      applyPoisonToEnemy(game, game.boss);
      grantSlimeCoating(game, '舌枪蘸液');
      game._damageBoss(TONGUE_CFG.BIG_ENEMY_DMG, tipX, tipY);
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      return true;
    }
  }
  return false;
}

export function updateTongue(game, dt) {
  const p = game.player;
  const t = game.tongue;
  if (!t) return false;

  if (t.cd > 0) t.cd = Math.max(0, t.cd - dt);
  if (t.spitAnim > 0) t.spitAnim = Math.max(0, t.spitAnim - dt);
  if (p._devourCd > 0) p._devourCd = Math.max(0, p._devourCd - dt);
  if (p.devourStanceTimer > 0) p.devourStanceTimer = Math.max(0, p.devourStanceTimer - dt);
  if (p.slimeCoatCd > 0) p.slimeCoatCd = Math.max(0, p.slimeCoatCd - dt);
  if (formBlocksTongue(game)) return false; // W6-M8: transformed frogs cannot use the tongue

  // First-time Stage 1 anchor tutorial prompt (E5: persist only after player actually uses tongue)
  if (game.stageIndex === 0 && game.mode?.type !== 'arcade' && !t.tutorialShown && game.anchors && game.anchors.length > 0) {
    let already = false;
    try { already = localStorage.getItem(TONGUE_CFG.TUTORIAL_KEY) === '1'; } catch {}
    if (already) {
      t.tutorialShown = true;
      t._usedPersisted = true;
    } else if (p.x >= game.anchors[0].x - 240
      && !(game.boss && game.boss.active) // never steal the boss intro / major banner slot
      && !(game.banner && game.banner.major && game.banner.timer > 0)) {
      t.tutorialShown = true;
      game.showBanner(
        'TONGUE GRAPPLE!',
        game.input?.touchMode ? '点【舌】吞弹、吞羊或钩挂点荡索！' : '按 Q/U 吞弹、吞羊或钩挂点荡索！',
        '#ff8ce6',
        TONGUE_CFG.TUTORIAL_BANNER_SEC,
        'normal',
        { keepDuration: true, priority: 1 }
      );
    }
  }

  // Disabled while piloting vehicle
  if (p.inSlug) {
    if (p.swinging) {
      p.swinging = false;
      t.state = 'ready';
      t.attach = null;
    }
    return false;
  }

  // Mouth hold countdown -> auto spit after 4s
  if (p.mouth) {
    p.mouth.timer -= dt;
    if (p.mouth.kind === 'goat') {
      p._chewT = (p._chewT || 0) - dt;
      if (p._chewT <= 0 && p.mouth.timer > 0) { p._chewT = 0.3; game.audio.playChew?.(); }
    } else {
      p._chewT = 0;
    }
    if (p.mouth.timer <= 0) {
      if (p.mouth.kind === 'goat') {
        // W6-M4 S2: digestion finished -> burp bubble from the mouth
        const mo = getMouthOrigin(p);
        game.audio.playBurp?.();
        if (game.assets?.images?.m4_burp_bubble) {
          game.koGoats.push({ x: mo.x, y: mo.y, baseX: mo.x, baseY: mo.y, vx: 0, vy: 0, rot: 0, vrot: 0, life: 1.0, maxLife: 1.0, age: 0, h: 44, style: 'burp', kind: 'burp', spriteKey: 'm4_burp_bubble' });
        }
        p._chewT = 0;
      }
      spitFromMouth(game);
    }
  }

  const origin = getMouthOrigin(p);
  const ch = getSelectedCharacter(game);

  // W2-M3: Bullfrog wide devour stance on holding Tongue key (>= 0.08s)
  if (game.input.tongueHeld && !p.mouth && t.state === 'ready') {
    p._tongueHoldSec = (p._tongueHoldSec || 0) + dt;
    if (ch.id === 'bull' && p._tongueHoldSec >= 0.08 && (p._devourCd || 0) <= 0 && (p.devourStanceTimer || 0) <= 0) {
      p.devourStanceTimer = 0.6;
      p._devourCd = 1.2;
      game.audio.playTongueSlash();
    }
  } else {
    p._tongueHoldSec = 0;
  }

  if (p.devourStanceTimer > 0 && !p.mouth) {
    for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
      const b = game.enemyBullets[i];
      if (Math.hypot(b.x - origin.x, b.y - origin.y) <= 68 + (b.r || 6)) {
        game.enemyBullets.splice(i, 1);
        p.mouth = { kind: 'bullet', origDmg: b.dmg || 14, color: b.color || '#ff88dd', timer: ch.mouthHoldSec || TONGUE_CFG.MOUTH_MAX_TIME };
        addCroakEnergy(game, FROG_ABILITIES_CFG.CROAK_TONGUE_GAIN);
        grantSlimeCoating(game, '舌吞蘸液');
        p.devourStanceTimer = 0;
        game.audio.playPickup(false);
        game.particles.spawnHitSparks(origin.x, origin.y, '#ff9ae8', 10);
        game.particles.addPopup(p.x, p.y - 84, '大嘴自动吞弹!', '#ffe57a', 1.1);
        break;
      }
    }
  }

  // W4-M3.3: zero-barrier spit — the normal FIRE key (J / left click) also spits whatever is in the mouth
  if (p.mouth && game.input.firePressed && t.state !== 'attached') {
    spitFromMouth(game);
    p.fireCd = Math.max(p.fireCd || 0, 0.2);
  }

  // Trigger tongue or spit on press
  if (game.input.tonguePressed) {
    if (t.state === 'attached') {
      p.swinging = false;
      t.attach = null;
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      p.vx = Math.max(-TONGUE_CFG.SWING_RELEASE_MAX_VX, Math.min(TONGUE_CFG.SWING_RELEASE_MAX_VX, p.vx));
      p.vy = Math.min(p.vy, TONGUE_CFG.SWING_TONGUE_RELEASE_VY);
    } else if (p.mouth) {
      spitFromMouth(game);
    } else if (t.state === 'ready' && t.cd <= 0) {
      const aim = getTongueAimVector(game, origin);
      t.state = 'extending';
      t.length = 12;
      t.dirX = aim.x;
      t.dirY = aim.y;
      t.tipX = origin.x + aim.x * 12;
      t.tipY = origin.y + aim.y * 12;
      if (Math.abs(aim.x) > 0.2) p.facing = aim.x >= 0 ? 1 : -1;
      if (!t._usedPersisted && game.mode?.type !== 'arcade') {
        t._usedPersisted = true;
        try { localStorage.setItem(TONGUE_CFG.TUTORIAL_KEY, '1'); } catch {}
      }
      game.audio.playTongueSlash();
      game.disperseInk?.();
    }
  }

  if (t.state === 'extending') {
    const prevLen = t.length;
    t.length += TONGUE_CFG.EXTEND_SPEED * dt;
    // Sub-step along extension so fast tongue never skips small bullets!
    const steps = Math.max(1, Math.ceil((t.length - prevLen) / 22));
    for (let s = 1; s <= steps; s++) {
      const l = prevLen + ((t.length - prevLen) * s) / steps;
      const cx = origin.x + t.dirX * l;
      const cy = origin.y + t.dirY * l;
      t.tipX = cx;
      t.tipY = cy;
      if (tryTongueHit(game, cx, cy)) {
        break;
      }
    }
    if (t.state === 'extending' && t.length >= TONGUE_CFG.MAX_LENGTH) {
      t.length = TONGUE_CFG.MAX_LENGTH;
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN * (p.tongueCdMult || 1);
    }
    return false;
  }

  if (t.state === 'pulling' && t.pull) {
    t.pull.timer -= dt;
    const progress = 1 - Math.max(0, t.pull.timer / t.pull.duration);
    const ref = t.pull.ref;
    if (t.pull.kind === 'goat') {
      const idx = game.enemies.indexOf(ref);
      if (idx === -1) {
        t.pull = null;
        t.state = 'ready';
      } else {
        ref.x = t.pull.startX + (origin.x - t.pull.startX) * progress;
        ref.y = t.pull.startY + (p.y - t.pull.startY) * progress;
        t.tipX = ref.x;
        t.tipY = ref.y - ref.h * 0.5;
        if (t.pull.timer <= 0) {
          game.enemies.splice(idx, 1);
          registerKill(game);
          recordEnemyKillCodex(game, ref.type);
          game.spawnTadpoleCoins(p.x, p.y - 40, 2, 5);
          game.addScore(200, p.x, p.y - 78, '吞羊成功！+200', '#ff9ae8');
          p.mouth = { kind: 'goat', timer: TONGUE_CFG.MOUTH_MAX_TIME, poisoned: Boolean(getSelectedCharacter(game).poisonTongue) };
          addCroakEnergy(game, FROG_ABILITIES_CFG.CROAK_TONGUE_GAIN);
          grantSlimeCoating(game, '舌吞蘸液');
          if (game.saveSystem) game.saveSystem.incStat('goatsSwallowed', 1);
          t.pull = null;
          t.state = 'ready';
          t.cd = TONGUE_CFG.COOLDOWN * (p.tongueCdMult || 1);
        }
      }
    } else if (t.pull.kind === 'pickup') {
      const idx = game.pickups.indexOf(ref);
      if (idx === -1) {
        t.pull = null;
        t.state = 'ready';
      } else {
        ref.x = t.pull.startX + (p.x - t.pull.startX) * progress;
        ref.y = t.pull.startY + (p.y - t.pull.startY) * progress;
        t.tipX = ref.x;
        t.tipY = ref.y - 20;
        if (t.pull.timer <= 0) {
          t.pull = null;
          t.state = 'ready';
          t.cd = TONGUE_CFG.COOLDOWN;
        }
      }
    }
    return false;
  }

  if (t.state === 'attached' && t.attach) {
    const att = t.attach;
    if (att.crackProp) {
      const cp = att.crackProp;
      if (!cp.alive || !game.boss?.active || game.boss.dead) {
        p.swinging = false;
        t.attach = null;
        t.state = 'retracting';
        t.cd = TONGUE_CFG.COOLDOWN;
        p.vx = TONGUE_CFG.BOSS_ENGINE_EJECT_VX;
        p.vy = TONGUE_CFG.BOSS_ENGINE_EJECT_VY;
        p.invuln = Math.max(p.invuln || 0, TONGUE_CFG.BOSS_ENGINE_LATCH_INVULN);
        return false;
      }
      att.x = cp.x;
      att.y = cp.y;
      p.invuln = Math.max(p.invuln || 0, 0.25);
    }
    if (att.enemy) {
      const idx = game.enemies.indexOf(att.enemy);
      if (idx === -1) {
        p.swinging = false;
        t.attach = null;
        t.state = 'retracting';
        t.cd = TONGUE_CFG.COOLDOWN;
        return false;
      }
      att.x = att.enemy.x;
      att.y = att.enemy.y - att.enemy.h * 0.5;
      if (!att.enemy.poisonTimer) applyPoisonToEnemy(game, att.enemy);
      game._damageEnemy(att.enemy, TONGUE_CFG.SWING_ENEMY_DPS * dt, 0, true);
    }

    t.tipX = att.x;
    t.tipY = att.y;

    // Pendulum physics
    const moveDir = (game.input.right ? 1 : 0) - (game.input.left ? 1 : 0);
    if (moveDir !== 0) p.facing = moveDir;

    p.vy += game.gravity * dt;
    const rx = p.x - att.x;
    const ry = (p.y - 44) - att.y;
    const dist = Math.hypot(rx, ry) || 1;
    // Tangent perpendicular to rope (pointing right when hanging below anchor)
    const tx = -ry / dist;
    const ty = rx / dist;
    const tangSign = tx >= 0 ? 1 : -1;
    p.vx += moveDir * tx * tangSign * TONGUE_CFG.SWING_TANGENTIAL_ACCEL * dt;
    p.vy += moveDir * ty * tangSign * TONGUE_CFG.SWING_TANGENTIAL_ACCEL * dt;

    // Gentle damping (frame-rate independent)
    const swingDamp = Math.pow(0.995, dt * 60);
    p.vx *= swingDamp;
    p.vy *= swingDamp;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Enforce rope length constraint
    const nrx = p.x - att.x;
    const nry = (p.y - 44) - att.y;
    const ndist = Math.hypot(nrx, nry) || 1;
    if (ndist > att.ropeLen) {
      const ux = nrx / ndist;
      const uy = nry / ndist;
      p.x = att.x + ux * att.ropeLen;
      p.y = att.y + uy * att.ropeLen + 44;
      const radialVel = p.vx * ux + p.vy * uy;
      if (radialVel > 0) {
        p.vx -= radialVel * ux;
        p.vy -= radialVel * uy;
      }
    }

    if (p.y > GROUND_Y) {
      p.y = GROUND_Y;
      p.vy = 0;
    }

    // Release on jump key!
    if (game.input.jumpPressed) {
      p.swinging = false;
      t.attach = null;
      t.state = 'retracting';
      t.cd = TONGUE_CFG.COOLDOWN;
      p.vy = Math.min(p.vy, TONGUE_CFG.SWING_JUMP_RELEASE_VY);
      if (Math.abs(p.vx) < 180 && moveDir !== 0) p.vx = moveDir * 240;
      p.vx = Math.max(-TONGUE_CFG.SWING_RELEASE_MAX_VX, Math.min(TONGUE_CFG.SWING_RELEASE_MAX_VX, p.vx));
      game.audio.playJump(game.stage.swimMode);
    }
    return true; // Signals game.js that tongue handled player physics this frame
  }

  if (t.state === 'retracting') {
    const dx = t.tipX - origin.x;
    const dy = t.tipY - origin.y;
    const dist = Math.hypot(dx, dy);
    const step = TONGUE_CFG.RETRACT_SPEED * dt;
    if (dist <= step + 8) {
      t.state = 'ready';
      t.length = 0;
    } else {
      t.tipX -= (dx / dist) * step;
      t.tipY -= (dy / dist) * step;
      t.length = dist - step;
    }
  }
  return false;
}

export function renderAnchors(ctx, game) {
  const hookImg = game.assets?.images?.propAnchorHook;
  const p = game.player;
  const px = p ? p.x : -9999;
  const py = p ? p.y - 44 : -9999;
  const t = game.time || 0;

  for (const a of (game.anchors || [])) {
    const sx = Math.floor(a.x - game.camX);
    if (sx < -48 || sx > VIEW_WIDTH + 48) continue;
    const inRange = !p?.inSlug && Math.hypot(a.x - px, a.y - py) <= 270;

    ctx.save();
    // Anchor stem from overhead support
    ctx.strokeStyle = '#1b140d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, a.y - 28);
    ctx.lineTo(sx, a.y - 12);
    ctx.stroke();

    // Soft golden pulsing halo when player is within grapple range
    if (inRange) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
      ctx.strokeStyle = `rgba(255, 224, 102, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 2.5 + pulse * 1.5;
      ctx.beginPath();
      ctx.arc(sx, a.y, 19 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      // E5: lightweight pulsing keycap above anchor until player uses tongue at least once (non-arcade)
      let usedBefore = !!game.tongue?._usedPersisted;
      if (!usedBefore) {
        try { usedBefore = localStorage.getItem(TONGUE_CFG.TUTORIAL_KEY) === '1'; } catch {}
        if (usedBefore && game.tongue) game.tongue._usedPersisted = true;
      }
      if (!usedBefore && game.mode?.type !== 'arcade') {
        const touch = !!game.input?.touchMode;
        const kw = touch ? 24 : 20;
        const kh = touch ? 20 : 16;
        const kx = sx - kw / 2;
        const ky = a.y - 28 - kh / 2 - pulse * 2;
        ctx.save();
        ctx.globalAlpha = 0.78 + pulse * 0.22;
        ctx.fillStyle = 'rgba(20, 12, 28, 0.86)';
        ctx.strokeStyle = '#ff8ce6';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(kx, ky, kw, kh, 4); else ctx.rect(kx, ky, kw, kh);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe6fa';
        ctx.font = touch ? '900 15px "Microsoft YaHei", sans-serif' : '900 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(touch ? '舌' : 'Q', sx, ky + kh / 2 + 0.5);
        ctx.restore();
      }
    }

    const anchorArt = game.assets?.images?.art2_tongue_anchor;
    if (anchorArt && anchorArt.complete && anchorArt.naturalWidth) {
      ctx.drawImage(anchorArt, sx - 19, a.y - 19, 38, 38);
    } else if (hookImg) {
      const h = 38;
      const w = (hookImg.width / hookImg.height) * h;
      ctx.drawImage(hookImg, sx - w / 2, a.y - h / 2, w, h);
    } else {
      ctx.fillStyle = '#ffd84d';
      ctx.strokeStyle = '#241608';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, a.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2a1d10';
      ctx.beginPath();
      ctx.arc(sx, a.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderTongue(ctx, game) {
  const t = game.tongue;
  const p = game.player;
  if (!t || p.inSlug || t.state === 'ready') return;

  const origin = getMouthOrigin(p);
  const sx1 = origin.x - game.camX;
  const sy1 = origin.y;
  const sx2 = t.tipX - game.camX;
  const sy2 = t.tipY;

  const sag = t.state === 'attached' ? 0 : Math.min(26, Math.hypot(sx2 - sx1, sy2 - sy1) * 0.14);
  const cx = (sx1 + sx2) * 0.5;
  const cy = (sy1 + sy2) * 0.5 + sag;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5c0c2a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(sx1, sy1);
  ctx.quadraticCurveTo(cx, cy, sx2, sy2);
  ctx.stroke();

  ctx.strokeStyle = '#ff63a5';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Tongue tip bulb
  ctx.fillStyle = '#ff7db6';
  ctx.strokeStyle = '#5c0c2a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx2, sy2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
