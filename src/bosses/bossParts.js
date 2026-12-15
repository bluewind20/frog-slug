// W6-M9 S1: Boss multi-part framework (data + pure logic, no drawing).
// Parts are a slice of boss.maxHp (not extra HP): damage routed to a part is also booked on boss.hp.
// Breaking a part clamps boss.hp to the phase threshold and pushes the phase forward (see breakBossPart).
// Hit test = "part-priority horizontal band" (design 7.0 #2): the body keeps the old big rectangle.

import { getBossPhaseSpriteKey, syncBossPhase } from './bossController.js';
import { GROUND_Y } from '../level.js';
import { triggerBossPartBreakJuice } from '../systems/juice.js';

export const BOSS_PART_CFG = {
  PART_HP_RATIO: 0.24,
  HIT_PAD: 12,
  BREAK_SCORE: 1500,
  SMOKE_INTERVAL: 0.16,
};

// P1: Boss 破甲 / 终结演出参数
const PART_BREAK_DEBRIS_KILLED = 8; // 玩家击破部位抛出的装甲碎片数（原 4）
const PART_BREAK_DEBRIS_PHASE = 5;  // 阶段同步脱落碎片数（原 3）
const PART_BREAK_SHOCKWAVE_R = 112; // 破甲双层冲击波最大半径(px)
const BOSS_FINALE_DEBRIS_COUNT = 16; // Boss 终极核爆抛出的大型金属残骸数

// Legacy coarse body rectangle (game.js used |dx|<125, y in [b.y-220, b.y+10]).
const BODY_HALF_W = 125;
const BODY_TOP = 220;
const BODY_BOTTOM = 10;

const deb = (sid) => [`m9_debris_${sid}_0`, `m9_debris_${sid}_1`];

// box = [u0, v0, u1, v1] normalized over the current whole-image draw rect (facing left); valley/desert calibrated in S3, oasis/cave in S4, ocean/deepsea in S5 (debug overlay), the rest still estimated (S6).
export const BOSS_PARTS = {
  valley: [
    { id: 'cannon', name: '主炮', slot: 'a', box: [0.24, 0.14, 0.58, 0.40], anchor: [0.38, 0.29], moves: ['volley'], debris: deb('valley') },
    { id: 'stacks', name: '尾部烟囱炮', slot: 'b', box: [0.73, 0.29, 0.945, 0.54], anchor: [0.83, 0.34], moves: ['mortar'], debris: deb('valley') },
  ],
  desert: [
    { id: 'claws', name: '双钳', slot: 'a', box: [0.00, 0.62, 0.50, 0.97], anchor: [0.12, 0.82], moves: ['lunge'], debris: deb('desert') },
    { id: 'tail', name: '尾针激光', slot: 'b', box: [0.52, 0.07, 0.99, 0.46], anchor: [0.64, 0.20], moves: ['laser'], debris: deb('desert') },
  ],
  oasis: [
    { id: 'turret', name: '顶部主炮塔', slot: 'a', box: [0.27, 0.08, 0.62, 0.40], anchor: [0.30, 0.31], moves: ['spread'], debris: deb('oasis') },
    { id: 'rear_gun', name: '后甲板迫击炮', slot: 'b', box: [0.64, 0.08, 0.90, 0.54], anchor: [0.72, 0.16], moves: ['mortar'], debris: deb('oasis') },
  ],
  cave: [
    { id: 'turret', name: '顶部晶能炮塔', slot: 'a', box: [0.20, 0.08, 0.66, 0.38], anchor: [0.21, 0.19], moves: ['spread'], debris: deb('cave') },
    { id: 'crystals', name: '尾部共振晶簇', slot: 'b', box: [0.76, 0.10, 1.00, 0.45], anchor: [0.91, 0.30], moves: ['quake'], debris: deb('cave') },
  ],
  ocean: [
    { id: 'fore_turret', name: '前主炮塔', slot: 'a', box: [0.18, 0.37, 0.46, 0.58], anchor: [0.20, 0.47], moves: ['volley'], debris: deb('ocean') },
    { id: 'aft_turret', name: '后主炮塔', slot: 'b', box: [0.76, 0.40, 0.99, 0.66], anchor: [0.92, 0.52], moves: ['mortar'], debris: deb('ocean') },
  ],
  deepsea: [
    { id: 'bow_tubes', name: '船首鱼雷管', slot: 'a', box: [0.22, 0.34, 0.42, 0.64], anchor: [0.25, 0.52], moves: ['homing'], debris: deb('deepsea') },
    { id: 'tower', name: '指挥塔深弹炮', slot: 'b', box: [0.46, 0.00, 0.82, 0.36], anchor: [0.74, 0.29], moves: ['mortar'], debris: deb('deepsea') },
  ],
  sky: [
    { id: 'bomb_bay', name: '机腹炸弹舱', slot: 'a', box: [0.51, 0.72, 0.72, 0.99], anchor: [0.58, 0.93], moves: ['bomb'], debris: deb('sky') },
    { id: 'nose_laser', name: '船首激光羊角', slot: 'b', box: [0.02, 0.25, 0.22, 0.70], anchor: [0.10, 0.48], moves: ['vlaser'], debris: deb('sky') },
  ],
  space: [
    { id: 'arm_cannon', name: '左臂光束炮', slot: 'a', box: [0.06, 0.36, 0.34, 0.56], anchor: [0.09, 0.42], moves: ['hlaser'], debris: deb('space') },
    { id: 'shoulder_pods', name: '肩部导弹舱', slot: 'b', box: [0.60, 0.14, 0.84, 0.52], anchor: [0.66, 0.36], moves: ['homing'], debris: deb('space') },
  ],
};

export function initBossParts(game) {
  const b = game.boss;
  if (!b) return;
  const defs = BOSS_PARTS[game.stage?.id] || [];
  const maxHp = Math.round(BOSS_PART_CFG.PART_HP_RATIO * (b.maxHp || 1));
  b.parts = defs.map((d) => ({
    id: d.id, name: d.name, slot: d.slot,
    box: d.box.slice(), anchor: d.anchor.slice(),
    moves: d.moves.slice(), debris: d.debris.slice(),
    hp: maxHp, maxHp,
    broken: false, brokenBy: null, brokenAt: 0, hitFlash: 0, smokeCd: 0,
  }));
  b.debris = [];
}

// Whole-image rect in world coordinates (mirrors worldRenderer._renderBoss, ignoring rumble).
export function getBossDrawRect(game) {
  const b = game.boss;
  const h = game.stage?.boss?.targetH || 240;
  let ratio = 1.7;
  try {
    const img = game.assets?.images?.[getBossPhaseSpriteKey(game)];
    if (img && img.width && img.height) ratio = img.width / img.height;
  } catch (e) { /* keep estimate */ }
  const w = ratio * h;
  return { x0: b.x - w / 2, y0: b.y + 8 - h, w, h };
}

export function getPartWorldBox(game, part, pad = 0) {
  const r = getBossDrawRect(game);
  const [u0, v0, u1, v1] = part.box;
  return {
    x0: r.x0 + u0 * r.w - pad,
    y0: r.y0 + v0 * r.h - pad,
    x1: r.x0 + u1 * r.w + pad,
    y1: r.y0 + v1 * r.h + pad,
  };
}

function liveParts(game) {
  const ps = game.boss?.parts;
  return Array.isArray(ps) ? ps.filter((p) => !p.broken) : [];
}

export function findPartAt(game, x, y) {
  const b = game.boss;
  if (!b || !b.active || b.dead) return null;
  for (const p of liveParts(game)) {
    const r = getPartWorldBox(game, p, BOSS_PART_CFG.HIT_PAD);
    if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return p;
  }
  return null;
}

// Slab ray-vs-AABB test for bullet segment P(t)=(x+vx*t, y+vy*t), t in [0, maxT].
function rayHitsBoxInTime(x, y, vx, vy, maxT, box) {
  let tmin = 0;
  let tmax = maxT;
  if (Math.abs(vx) < 1e-6) {
    if (x < box.x0 || x > box.x1) return false;
  } else {
    const inv = 1 / vx;
    let t1 = (box.x0 - x) * inv;
    let t2 = (box.x1 - x) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(vy) < 1e-6) {
    if (y < box.y0 || y > box.y1) return false;
  } else {
    const inv = 1 / vy;
    let t1 = (box.y0 - y) * inv;
    let t2 = (box.y1 - y) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return tmax >= 0 && tmin <= maxT;
}

// Part-priority hit test. Without `bullet`, keeps the exact legacy horizontal band contract (tests).
// With a real `bullet`, only lets it pass through the body when its remaining trajectory actually hits a live part.
export function bossHitTest(game, x, y, bullet = null) {
  const b = game.boss;
  if (!b || !b.active || b.dead) return { hit: false, part: null };
  const part = findPartAt(game, x, y);
  if (part) return { hit: true, part };
  const inBody = Math.abs(x - b.x) < BODY_HALF_W && y >= b.y - BODY_TOP && y <= b.y + BODY_BOTTOM;
  if (!inBody) return { hit: false, part: null };
  if (!bullet) {
    for (const p of liveParts(game)) {
      const r = getPartWorldBox(game, p, BOSS_PART_CFG.HIT_PAD);
      if (y >= r.y0 && y <= r.y1) return { hit: false, part: null }; // inside a part's band but off the part: keep flying
    }
    return { hit: true, part: null };
  }
  const maxT = Math.max(0, bullet.life || 0);
  const vx = bullet.vx || 0;
  const vy = bullet.vy || 0;
  if (maxT > 0 && (vx !== 0 || vy !== 0)) {
    for (const p of liveParts(game)) {
      const r = getPartWorldBox(game, p, BOSS_PART_CFG.HIT_PAD);
      if (rayHitsBoxInTime(x, y, vx, vy, maxT, r)) return { hit: false, part: null };
    }
  }
  return { hit: true, part: null };
}

// Called by damageBoss AFTER boss.hp was already reduced by dmg. Returns true if the part broke.
export function applyPartDamage(game, part, dmg) {
  if (!part || part.broken) return false;
  part.hp -= dmg;
  part.hitFlash = 0.1;
  if (part.hp <= 0) {
    part.hp = 0;
    breakBossPart(game, part.id, 'killed');
    return true;
  }
  return false;
}

// Move id -> telegraph/attack state that must be aborted when the bound part is destroyed.
const MOVE_STATE = { laser: 'laser_windup', vlaser: 'laser_windup', hlaser: 'laser_windup', lunge: 'charge_windup', rush: 'charge_windup', drill: 'charge_windup', charge: 'charge_windup', bomb: 'bomb_run' };

// Fallback shards (existing FX debris sprites) used while the m9_debris_* art is not registered.
const FALLBACK_DEBRIS = ['fxFXDEBRIS_03', 'fxFXDEBRIS_04', 'fxFXDEBRIS_05', 'fxFXDEBRIS_06', 'fxFXDEBRIS_07', 'fxFXDEBRIS_08'];

export function getPartAnchorWorld(game, part) {
  const r = getBossDrawRect(game);
  return { x: r.x0 + part.anchor[0] * r.w, y: r.y0 + part.anchor[1] * r.h };
}

function spawnPartDebris(game, part, n) {
  const b = game.boss;
  const a = getPartAnchorWorld(game, part);
  if (!Array.isArray(b.debris)) b.debris = [];
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI * (0.12 + 0.76 * game.nextFxRandom());
    const spd = 120 + game.nextFxRandom() * 230;
    b.debris.push({
      key: part.debris[i % Math.max(1, part.debris.length)] || '',
      fallback: FALLBACK_DEBRIS[Math.floor(game.nextFxRandom() * FALLBACK_DEBRIS.length)],
      x: a.x + (game.nextFxRandom() - 0.5) * 24, y: a.y + (game.nextFxRandom() - 0.5) * 16,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60,
      rot: game.nextFxRandom() * Math.PI * 2, vr: (game.nextFxRandom() - 0.5) * 12,
      h: 34 + game.nextFxRandom() * 14,
      life: 2.4, maxLife: 2.4, bounced: false,
    });
  }
}

// P1: Boss 终极核爆抛出的大型残骸（复用部件 debris 图与 FALLBACK_DEBRIS）
export function spawnBossFinaleDebris(game, cx, cy) {
  const b = game.boss;
  if (!b) return;
  if (!Array.isArray(b.debris)) b.debris = [];
  const keys = [];
  for (const p of (b.parts || [])) for (const k of (p.debris || [])) keys.push(k);
  for (let i = 0; i < BOSS_FINALE_DEBRIS_COUNT; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const spd = 160 + game.nextFxRandom() * 260;
    b.debris.push({
      key: keys.length ? keys[i % keys.length] : '',
      fallback: FALLBACK_DEBRIS[i % FALLBACK_DEBRIS.length],
      x: cx + (game.nextFxRandom() - 0.5) * 60, y: cy + (game.nextFxRandom() - 0.5) * 40,
      vx: dir * spd * (0.4 + game.nextFxRandom() * 0.6), vy: -(180 + game.nextFxRandom() * 280),
      rot: game.nextFxRandom() * Math.PI * 2, vr: (game.nextFxRandom() - 0.5) * 14,
      h: 36 + game.nextFxRandom() * 22,
      life: 2.2, maxLife: 2.2, bounced: false,
    });
  }
}

export function breakBossPart(game, partId, cause = 'debug') {
  const b = game.boss;
  const part = b?.parts?.find((p) => p.id === partId);
  if (!b || !part || part.broken) return false;
  part.broken = true;
  part.brokenBy = cause;
  part.brokenAt = game.time || 0;
  part.hp = Math.max(0, part.hp);
  part.smokeCd = 0;

  // Presentation: blast + shards + score at the anchor.
  const a = getPartAnchorWorld(game, part);
  game.particles.spawnExplosion(a.x, a.y, 1.35);
  game.particles.spawnHitSparks(a.x, a.y, '#ffd84d', 12);
  spawnPartDebris(game, part, cause === 'killed' ? PART_BREAK_DEBRIS_KILLED : PART_BREAK_DEBRIS_PHASE);
  game.particles.spawnShockwave?.(a.x, a.y, PART_BREAK_SHOCKWAVE_R, '#ffe46b', 0.28);
  {
    const a0 = game.nextFxRandom() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const ang = a0 + (i * Math.PI * 2) / 3;
      const len = 65 + game.nextFxRandom() * 30;
      game.particles.spawnLightningBolt?.(a.x, a.y, a.x + Math.cos(ang) * len, a.y + Math.sin(ang) * len, '#9ef4ff', 0.18);
    }
  }
  game.shake = Math.max(game.shake || 0, cause === 'killed' ? 11 : 8);
  // 仅玩家击破时给高光镜头（phase/debug 不抢镜头，避免影响自动化脚本）
  if (cause === 'killed') triggerBossPartBreakJuice(game, a.x, a.y);
  if (game.audio && typeof game.audio.playExplosion === 'function') game.audio.playExplosion(true);

  // Abort an in-progress telegraph/attack (including attack_windup) that belongs to this part (already fired bullets keep flying).
  const abort = part.moves.map((m) => MOVE_STATE[m]).filter(Boolean);
  const abortWindup = b.state === 'attack_windup' && part.moves.includes(b._windupMoveId);
  if ((abort.length && abort.includes(b.state)) || abortWindup) {
    b.state = 'patrol';
    b.stateTimer = 0.9;
    b._windupFireFn = null;
    b._windupMoveId = null;
    b._windupPartId = null;
    b._bombWindup = 0;
  }

  if (cause === 'killed' || cause === 'debug') {
    const k = b.parts.filter((p) => p.broken).length;
    const cap = Math.floor(b.maxHp * (k === 1 ? 0.66 : 0.33));
    b.hp = Math.min(b.hp, cap);
    syncBossPhase(game);
  }
  if (cause === 'killed') {
    game.addScore(BOSS_PART_CFG.BREAK_SCORE, a.x, a.y - 50, `${part.name}破坏! +${BOSS_PART_CFG.BREAK_SCORE}`, '#ffe94d');
  }
  // Narrow banner, never overriding a phase/warning banner that sync just raised.
  const cur = game.banner;
  if (!(cur && cur.timer > 0 && (cur.major || cur.style === 'warning'))) {
    game.showBanner('部件破坏!', `${part.name}被打掉了`, '#ffb347', 1.2, 'normal');
  }
  return true;
}

// Keep broken-part count == phase-1 (auto-break the lowest hp ratio part, no hp clamp).
export function syncPartsToPhase(game) {
  const b = game.boss;
  if (!b || !b.active || b.dead || !Array.isArray(b.parts)) return;
  for (let guard = 0; guard < 4; guard++) {
    const broken = b.parts.filter((p) => p.broken).length;
    if (broken >= (b.phase || 1) - 1) return;
    let pick = null;
    for (const p of b.parts) {
      if (p.broken) continue;
      if (!pick || p.hp / p.maxHp < pick.hp / pick.maxHp) pick = p;
    }
    if (!pick) return;
    breakBossPart(game, pick.id, 'phase');
  }
}

export function isMoveEnabled(game, moveId) {
  const ps = game.boss?.parts;
  if (!Array.isArray(ps)) return true;
  return !ps.some((p) => p.broken && p.moves.includes(moveId));
}

const SMOKE_STYLE = {
  stacks: { radius: 13, mult: 0.55 },   // broken chimney: constant heavy black smoke
  tail: { radius: 10, mult: 0.8, fire: true }, // severed tail: fire at the stump
  claws: { radius: 9, mult: 1, sparks: true },
  cannon: { radius: 10, mult: 1, sparks: true },
};

export function updateBossParts(game, dt) {
  const b = game.boss;
  if (!b || !Array.isArray(b.parts)) return;
  for (const p of b.parts) {
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (!p.broken || b.dead) continue;
    p.smokeCd -= dt;
    if (p.smokeCd > 0) continue;
    const st = SMOKE_STYLE[p.id] || { radius: 9, mult: 0.9, sparks: true };
    p.smokeCd = BOSS_PART_CFG.SMOKE_INTERVAL * st.mult;
    const a = getPartAnchorWorld(game, p);
    const jx = (game.nextFxRandom() - 0.5) * 16;
    game.particles.spawnSmoke(a.x + jx, a.y - 4, true, st.radius);
    if (st.fire) game.particles.spawnFlamePuff(a.x + jx * 0.5, a.y, (game.nextFxRandom() - 0.5) * 30, -40, 11);
    if (st.sparks && game.nextFxRandom() < 0.4) game.particles.spawnHitSparks(a.x, a.y, '#ffb347', 3);
    // P1: 断口间歇漏电火花（青白）
    if (game.nextFxRandom() < 0.35) game.particles.spawnHitSparks(a.x + jx * 0.4, a.y, '#9ef4ff', 2);
  }
  updateBossDebris(game, dt);
}

// P1: 残骸物理（Boss 死亡 victory_seq 期间由 game.js 单独推进，终结残骸才会落地）
export function updateBossDebris(game, dt) {
  const b = game.boss;
  if (!b) return;
  const ds = b.debris;
  if (Array.isArray(ds)) {
    for (let i = ds.length - 1; i >= 0; i--) {
      const d = ds[i];
      d.life -= dt;
      if (d.life <= 0) { ds.splice(i, 1); continue; }
      d.vy += 720 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vr * dt;
      if (d.y > GROUND_Y - 6) {
        d.y = GROUND_Y - 6;
        if (!d.bounced) { d.bounced = true; d.vy *= -0.3; d.vx *= 0.5; d.vr *= 0.5; } else { d.vy = 0; d.vx *= Math.pow(0.8, dt * 60); d.vr *= Math.pow(0.6, dt * 60); }
      }
    }
  }
}
