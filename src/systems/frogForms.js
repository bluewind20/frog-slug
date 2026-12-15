// W6-M8: frog transformation state machine (S1: skeleton + frozen form only).
// game.player.form is the single source of truth: null | 'tadpole' | 'balloon' | 'frozen'.
import { logEvent } from './setPieces.js';
import { getHpTierId } from './hpTier.js';
import { registerFormPredicate } from './routes.js';
import { isInWater } from './frogAbilities.js';
import { getSelectedCharacter } from './characters.js';
import { GROUND_Y } from '../constants.js';
import { openIceWalls } from './hiddenZones.js';

export const FORM_CFG = Object.freeze({
  EXIT_COOLDOWN: 1.2,
  EXIT_INVULN: 0.6,
  frozen: Object.freeze({
    moveMult: 0.5,
    fireCdMult: 2,
    tapsCasual: 4,
    tapsNormal: 6,
    breakAnim: 0.25,
    maxSec: 8,
    burstRadius: 220,
    burstFreezeSec: 2.5,
    burstNonLethalDmg: 2,          // 破冰震爆对普通小怪造成的非致死碎冰伤(留至少 1 HP，保 verify_W6_forms)
    frozenVulnMult: 2.0,           // 被冻结敌人受到的碎冰易伤倍率
    burstMidBossDmg: 15,           // 破冰震爆对中 Boss 伤害（原 3）
    hitInvuln: 0.8,
  }),
  tadpole: Object.freeze({
    maxSec: 30,
    landSpeed: 150,
    swimSpeed: 310,                // 蝌蚪水中移速（原 210）
    hopVy: -430,
    hopCd: 0.32,
    bubbleCd: 0.22,                // 蝌蚪泡泡射速 CD（原 0.28）
    bubbleSpeed: 520,
    bubbleDmg: 2,                  // 蝌蚪泡泡伤害（原 1）
    growBugCroakGain: 25,          // 吃成长虫变回成蛙回复的呱鸣能量
    poolSec: 0.3,
  }),
  balloon: Object.freeze({
    gasMax: 100,
    leakPerSec: 5,
    puffCost: 14,
    puffVy: 240,
    puffSec: 0.25,
    riseVy: -90,
    waterRiseVy: -140,
    moveSpeed: 170,
    gasRespawnSec: 4,
    gasRadius: 26,
    popInvuln: 1.0,
    ceilY: 72,
    ghostSec: 0.3,
  }),
});

const IMPLEMENTED = new Set(['frozen', 'tadpole', 'balloon']);

export function frozenTapsNeeded(game) {
  return getHpTierId(game) === 'casual' ? FORM_CFG.frozen.tapsCasual : FORM_CFG.frozen.tapsNormal;
}

export function canEnterForm(game, kind, source = {}) {
  const p = game.player;
  if (!p || !IMPLEMENTED.has(kind)) return false;
  if (game.state !== 'playing') return false;
  if (p.inSlug) return false;
  if ((p.formCd || 0) > 0) return false;
  if (p.form) return false;
  if (game.boss && game.boss.active && !game.boss.dead) return false;
  if (typeof game.mechanic?.lockPlayerVy === 'number') return false;
  if (source.kind === 'enemy' && (game.debugGodMode || p.invuln > 0)) return false;
  return true;
}

export function enterForm(game, kind, source = {}) {
  const p = game.player;
  if (p.form === kind) {
    p.formT = 0; // same form only refreshes the timer
    return false;
  }
  if (!canEnterForm(game, kind, source)) return false;
  p.form = kind;
  p.formT = 0;
  p.formData = { taps: 0, hitsAbsorbed: 0, crack: 0, breakT: 0, hopCd: 0, shootT: 0, gas: FORM_CFG.balloon.gasMax, puffT: 0 };
  if (kind === 'tadpole') { p.vx = 0; p.vy = 0; }
  if (kind === 'balloon') { p.vy = FORM_CFG.balloon.riseVy; p.onGround = false; }
  // clear tongue (without spitting)
  p.mouth = null;
  p.swinging = false;
  const t = game.tongue;
  if (t) { t.state = 'ready'; t.attach = null; t.pull = null; t.length = 0; }
  // clear abilities
  const ab = game.abilities;
  if (ab) { ab.chargeTimer = 0; ab.chargeReady = false; ab.wallClinging = false; ab.slamming = false; }
  p.camouflaged = false;
  p.crouching = false;
  logEvent(game, 'form_enter', kind);
  if (!game.formStats) game.formStats = { entered: { tadpole: 0, balloon: 0, frozen: 0 } };
  game.formStats.entered[kind] = (game.formStats.entered[kind] || 0) + 1;
  if (kind === 'tadpole') game.showBanner?.('变成蝌蚪了！', '找成长虫变回来（30 秒后也会自己长大）', '#96ff73', 1.4);
  else if (kind === 'balloon') game.particles?.addPopup?.(p.x, p.y - 96, '鼓成气球了！跳跃=吐气下沉', '#b6ff8a', 1.4);
  else game.particles?.addPopup?.(p.x, p.y - 96, '冰封了！连按跳跃破冰', '#9fe8ff', 1.4);
  return true;
}

export function exitForm(game, reason = 'debug') {
  const p = game.player;
  const kind = p?.form;
  if (!kind) return false;
  const px = p.x, py = p.y;
  p.form = null;
  p.formT = 0;
  p.formData = null;
  p.formCd = FORM_CFG.EXIT_COOLDOWN;
  if (reason !== 'death' && reason !== 'stage_end') p.invuln = Math.max(p.invuln || 0, FORM_CFG.EXIT_INVULN);
  logEvent(game, 'form_exit', `${kind}:${reason}`);
  if (kind === 'frozen' && reason === 'break') freezeBurst(game, px, py - 40);
  if (kind === 'balloon' && (reason === 'pop' || reason === 'deflate')) game.formFx = { x: px, y: py, facing: p.facing || 1, t: FORM_CFG.balloon.ghostSec };
  return true;
}

// Per-frame hook. Returns true when movement is taken over (tadpole/balloon later); frozen returns false.
export function updateForm(game, dt) {
  const p = game.player;
  if (p.formCd > 0) p.formCd = Math.max(0, p.formCd - dt);
  if (game.formFx) { game.formFx.t -= dt; if (game.formFx.t <= 0) game.formFx = null; }
  if (!p.form) { updateFormSources(game, dt); return false; }
  p.formT += dt;
  tickGasRespawn(game, dt);
  if (game.boss && game.boss.active && !game.boss.dead) { exitForm(game, 'boss'); return false; }
  if (typeof game.mechanic?.lockPlayerVy === 'number') { exitForm(game, 'segment'); return false; }
  if (p.form === 'frozen') {
    const d = p.formData;
    const need = frozenTapsNeeded(game);
    if (d.breakT > 0) {
      d.breakT -= dt;
      if (d.breakT <= 0) exitForm(game, 'break');
      return false;
    }
    if (game.input.jumpPressed) {
      d.taps += 1;
      game.audio?.playJump?.(false);
    }
    d.crack = Math.min(1, d.taps / need);
    if (d.taps >= need) { d.breakT = FORM_CFG.frozen.breakAnim; return false; }
    if (p.formT >= FORM_CFG.frozen.maxSec) exitForm(game, 'timeout');
  } else if (p.form === 'balloon') {
    balloonMove(game, dt);
    return p.form === 'balloon';
  } else if (p.form === 'tadpole') {
    if (p.formT >= FORM_CFG.tadpole.maxSec) { exitForm(game, 'timeout'); return false; }
    tadpoleMove(game, dt);
    return true;
  }
  return false;
}

// Tadpole movement: 8-way swim in water, hop on land. Takes over the whole physics step.
function tadpoleMove(game, dt) {
  const C = FORM_CFG.tadpole;
  const p = game.player, d = p.formData, inp = game.input;
  const dirX = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  if (dirX) p.facing = dirX;
  if (d.shootT > 0) d.shootT -= dt;
  if (d.hopCd > 0) d.hopCd -= dt;
  const prevY = p.y;
  const ch = getSelectedCharacter(game);
  const water = isInWater(game, p);
  p.crouching = false;
  p.jumpBuffer = 0;
  if (water) {
    const dirY = (inp.downKey ? 1 : 0) - ((inp.up || inp.jumpHeld) ? 1 : 0);
    let vx = dirX * C.swimSpeed, vy = dirY * C.swimSpeed;
    if (dirX && dirY) { vx *= 0.7071; vy *= 0.7071; }
    p.vx += (vx - p.vx) * Math.min(1, dt * 12);
    p.vy += (vy - p.vy) * Math.min(1, dt * 12);
  } else {
    const target = dirX * C.landSpeed;
    p.vx += (target - p.vx) * Math.min(1, dt * 14);
    p.vy += game.gravity * dt;
    if (p.onGround && d.hopCd <= 0 && (dirX || inp.jumpPressed)) {
      p.vy = C.hopVy * (ch.jumpMult || 1) * (inp.jumpPressed ? 1.1 : 1);
      p.onGround = false;
      d.hopCd = C.hopCd;
      p.squashX = 0.85; p.squashY = 1.15;
      game.audio?.playJump?.(false);
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.onGround = false;
  if (!water && p.vy >= 0 && !(p.dropTimer > 0)) {
    for (const plat of game.getActivePlatforms()) {
      if (p.x >= plat.x - 12 && p.x <= plat.x + plat.w + 12 && prevY <= plat.y + 8 && p.y >= plat.y) {
        p.y = plat.y; p.vy = 0; p.onGround = true; break;
      }
    }
  }
  if (inp.downPressed && p.onGround && p.y < GROUND_Y - 4) { p.dropTimer = 0.24; p.onGround = false; p.y += 4; }
  const minY = Math.max(40, game.mechanic?.cabin ? 0 : 0);
  if (p.y < minY) { p.y = minY; if (p.vy < 0) p.vy = 0; }
  if (p.y >= GROUND_Y) { p.y = GROUND_Y; p.vy = 0; p.onGround = true; }
  if (Math.abs(p.vx) > 10 && p.onGround) p.runTimer += dt * 11;
}

// Balloon: floats up by itself, jump key = exhale (sink + lose gas), gas leaks over time. Takes over the whole physics step.
function balloonMove(game, dt) {
  const C = FORM_CFG.balloon;
  const p = game.player, d = p.formData, inp = game.input;
  const dirX = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  if (dirX) p.facing = dirX;
  if (d.puffT > 0) d.puffT -= dt;
  d.gas -= C.leakPerSec * dt;
  if (inp.jumpPressed) {
    d.gas -= C.puffCost;
    d.puffT = C.puffSec;
    p.vy = C.puffVy;
    p.onGround = false;
    game.audio?.playJump?.(false);
    game.particles?.spawnBubble?.(p.x, p.y - 8, 3);
  }
  if (d.gas <= 0) { exitForm(game, 'deflate'); return; }
  const prevY = p.y;
  const water = isInWater(game, p);
  p.crouching = false;
  p.jumpBuffer = 0;
  p.vx += (dirX * C.moveSpeed - p.vx) * Math.min(1, dt * 8);
  const rise = water ? C.waterRiseVy : C.riseVy;
  p.vy += (rise - p.vy) * Math.min(1, dt * 3);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.onGround = false;
  if (water && typeof game.waterLevelY === 'number' && p.y < game.waterLevelY + 10 && prevY >= game.waterLevelY + 10) {
    p.y = game.waterLevelY + 10; if (p.vy < 0) p.vy = 0; // stops at the water surface
  }
  if (p.vy >= 0 && !(p.dropTimer > 0)) {
    for (const plat of game.getActivePlatforms()) {
      if (p.x >= plat.x - 12 && p.x <= plat.x + plat.w + 12 && prevY <= plat.y + 8 && p.y >= plat.y) {
        p.y = plat.y; p.vy = 0; p.onGround = true; break;
      }
    }
  }
  const minY = Math.max(C.ceilY, game.mechanic?.cabin ? game.mechanic.cabinCeilY ?? 170 : 0);
  if (p.y < minY) { p.y = minY; if (p.vy < 0) p.vy = 0; }
  if (p.y >= GROUND_Y) { p.y = GROUND_Y; p.vy = 0; p.onGround = true; }
  // thorns / spikes pop the balloon (body is the upper ~90px above the feet)
  const bTop = p.y - 90, bBot = p.y - 10;
  const lists = [game.hazards || [], game.hiddenZone?.room?.hazards || []];
  for (const list of lists) {
    for (const h of list) {
      if (h.kind !== 'thorn' && h.kind !== 'spike') continue;
      const w = h.w || 40;
      if (p.x + 22 < h.x || p.x - 22 > h.x + w) continue;
      if (bBot < h.y - 6 || bTop > h.y + 46) continue;
      exitForm(game, 'pop');
      p.invuln = Math.max(p.invuln || 0, C.popInvuln);
      game.particles?.spawnHitSparks?.(p.x, p.y - 50, '#b6ff8a', 12);
      return;
    }
  }
}

function tickGasRespawn(game, dt) {
  for (const s of game.formSources || []) {
    if (s.kind === 'swamp_gas' && s.respawn > 0) s.respawn = Math.max(0, s.respawn - dt);
  }
}

// Active form sources placed on the stage (regress pool): standing in one for poolSec turns the frog into a tadpole.
function updateFormSources(game, dt) {
  const p = game.player;
  tickGasRespawn(game, dt);
  for (const s of game.formSources || []) {
    if (s.kind === 'swamp_gas') {
      if (s.respawn > 0) continue;
      const bob = Math.sin((game.time || 0) * 2 + s.x) * 6;
      if (Math.hypot(p.x - s.x, (p.y - 40) - (s.y + bob)) < FORM_CFG.balloon.gasRadius + 22
        && enterForm(game, 'balloon', { kind: 'prop' })) {
        s.respawn = FORM_CFG.balloon.gasRespawnSec;
        game.particles?.spawnHitSparks?.(s.x, s.y, '#b6ff8a', 10);
      }
      continue;
    }
    if (s.kind === 'frost_vent') {
      // W6-M8: 2s cycle, 0.6s of white mist; standing on the grate 0.4s while it sprays freezes the frog
      s.cycle = ((s.cycle || 0) + dt) % 2;
      const spraying = s.cycle < 0.6;
      const on = p.onGround && Math.abs(p.x - s.x) < (s.w || 64) / 2 + 8 && Math.abs(p.y - s.y) < 8;
      s.t = on ? (s.t || 0) + dt : 0;
      if (on && spraying && s.t >= 0.4 && enterForm(game, 'frozen', { kind: 'prop' })) s.t = 0;
      continue;
    }
    if (s.kind !== 'regress_pool') continue;
    const inside = p.onGround && Math.abs(p.x - s.x) < (s.w || 90) / 2 && Math.abs(p.y - s.y) < 6;
    s.t = inside ? (s.t || 0) + dt : 0;
    if (inside && s.t >= FORM_CFG.tadpole.poolSec) { s.t = 0; enterForm(game, 'tadpole', { kind: 'prop' }); }
  }
}

// Called when a stage is (re)loaded: copies formSources and spawns fixed grow bugs.
export function initFormSources(game) {
  game.formSources = [];
  for (const s of game.stage?.formSources || []) {
    if (s.kind === 'grow_bug') game.pickups.push({ kind: 'grow_bug', x: s.x, y: s.y, vx: 0, vy: 0, bob: 0, life: 1e9, fixed: true });
    else game.formSources.push({ ...s, t: 0 });
  }
}

// Tadpole bubble shot (3-way fan in water!). Returns true when the form handled firing.
export function fireFormWeapon(game) {
  const p = game.player;
  if (p.form !== 'tadpole') return false;
  if (p.fireCd > 0) return true;
  const C = FORM_CFG.tadpole;
  const dirX = p.facing || 1;
  p.fireCd = C.bubbleCd;
  p.formData.shootT = 0.12;
  const dmg = C.bubbleDmg * (p.overdrive > 0 ? 1.5 : 1);
  const vys = isInWater(game, p) ? [-95, -15, 65] : [-20];
  for (const vy of vys) {
    game.playerBullets.push({
      kind: 'BUBBLE', x: p.x + dirX * 22, y: p.y - 16, vx: dirX * C.bubbleSpeed, vy,
      dmg, r: 9, life: 0.9,
    });
  }
  game.audio?.playShot?.('H');
  game.particles?.spawnBubble?.(p.x + dirX * 22, p.y - 16, vys.length > 1 ? 4 : 2);
  return true;
}

export function getFormMoveMult(game) {
  return game.player.form === 'frozen' ? FORM_CFG.frozen.moveMult : 1;
}
export function formBlocksJump(game) { return !!game.player.form; }
export function formBlocksGrenade(game) { return game.player.form === 'tadpole'; } // frozen may throw
export function formBlocksTongue(game) { return !!game.player.form; }

export function fireCdMult(game) {
  return game.player.form === 'frozen' ? FORM_CFG.frozen.fireCdMult : 1;
}

// Called at the start of hurtPlayer (after the invuln/godmode gate). Returns {handled} or {dmg}.
export function applyFormDamage(game, dmg) {
  const p = game.player;
  if (p.form === 'balloon' && dmg > 0) {
    exitForm(game, 'pop');
    p.invuln = Math.max(p.invuln || 0, FORM_CFG.balloon.popInvuln);
    game.shake = Math.max(game.shake || 0, 3);
    return { handled: true };
  }
  if (p.form !== 'frozen' || dmg >= 999) return { dmg };
  const d = p.formData;
  d.hitsAbsorbed += 1;
  if (d.hitsAbsorbed % 2 === 1) { // every other hit is absorbed by the ice (only cracks it)
    d.taps = Math.min(frozenTapsNeeded(game) - 1, d.taps + 2);
    p.invuln = FORM_CFG.frozen.hitInvuln;
    game.shake = Math.max(game.shake || 0, 4);
    return { handled: true };
  }
  return { dmg: getHpTierId(game) === 'casual' ? dmg * 0.5 : dmg };
}

export function freezeBurst(game, x, y) {
  const C = FORM_CFG.frozen;
  let n = 0;
  for (const e of (game.enemies || []).slice()) {
    if (Math.hypot(e.x - x, (e.y - 40) - y) > C.burstRadius) continue;
    if (e.isBoss) continue;
    if (e.isMidBoss) {
      game._damageEnemy?.(e, C.burstMidBossDmg, 0, true, 'ice');
      n++;
      continue;
    }
    const chip = Math.min(Math.max(0, e.hp - 1), C.burstNonLethalDmg);
    if (chip > 0) {
      e.hp -= chip;
      e.flash = 0.12;
    }
    e.frozenT = C.burstFreezeSec;
    n++;
  }
  game.particles?.spawnHitSparks?.(x, y, '#9fe8ff', 18);
  openIceWalls(game, x, y, C.burstRadius); // W6-M8 S5b: only a freeze burst can shatter the ice wall
  return n;
}

export function describeForm(game) {
  const p = game.player;
  const d = p.formData || {};
  return { form: p.form || null, t: Math.round((p.formT || 0) * 100) / 100, gas: d.gas ?? 0, taps: d.taps ?? 0, crack: Math.round((d.crack || 0) * 100) / 100, cd: Math.round((p.formCd || 0) * 100) / 100 };
}

// Draws the form sprite instead of the frog. Returns true when handled.
export function renderForm(game, ctx, sx) {
  const p = game.player;
  if (p.form === 'tadpole') return renderTadpole(game, ctx, sx);
  if (p.form === 'balloon') return renderBalloon(game, ctx, sx);
  if (p.form !== 'frozen') return false;
  const d = p.formData;
  const f = d.breakT > 0 ? 3 : (d.crack < 1 / 3 ? 0 : (d.crack < 2 / 3 ? 1 : 2));
  const img = game.assets.images[`formFrozen${f}`];
  if (!img) return false;
  const h = 104;
  const w = (img.width / img.height) * h;
  ctx.save();
  ctx.translate(sx, p.y + (h * 4) / img.height); // sprite baseline is row 124 of 128
  ctx.scale(p.facing, 1);
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

function drawBalloonSprite(game, ctx, sx, y, facing, f, alpha = 1) {
  const img = game.assets.images[`formBalloon${f}`];
  if (!img) return false;
  const h = 112;
  const w = (img.width / img.height) * h;
  ctx.save();
  ctx.translate(sx, y + (h * 4) / img.height);
  ctx.globalAlpha = alpha;
  ctx.scale(facing, 1);
  const ch = getSelectedCharacter(game);
  if (ch?.id === 'red') ctx.filter = 'hue-rotate(-115deg) saturate(1.5)';
  else if (ch?.id === 'bull') ctx.filter = 'hue-rotate(-45deg) saturate(0.85) brightness(0.95)';
  else if (ch?.id === 'tree') ctx.filter = 'hue-rotate(24deg) saturate(1.35)';
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
  return true;
}

function renderBalloon(game, ctx, sx) {
  const p = game.player, d = p.formData;
  const f = d.puffT > 0 ? 2 : Math.floor((game.time || 0) * 4) % 2;
  const blink = p.invuln > 0 && Math.floor((game.time || 0) * 20) % 2 === 0;
  return drawBalloonSprite(game, ctx, sx, p.y, p.facing, f, blink ? 0.5 : 1);
}

function renderTadpole(game, ctx, sx) {
  const p = game.player, d = p.formData;
  const water = isInWater(game, p);
  const f = d.shootT > 0 ? 3 : (!water && !p.onGround ? 2 : (Math.floor((game.time || 0) * 8) % 2));
  const img = game.assets.images[`formTadpole${f}`];
  const w = 72, h = 56;
  ctx.save();
  ctx.translate(sx, p.y);
  if (p.invuln > 0 && Math.floor((game.time || 0) * 20) % 2 === 0) ctx.globalAlpha = 0.5;
  ctx.scale(p.facing, 1);
  const ch = getSelectedCharacter(game);
  if (ch?.id === 'red') ctx.filter = 'hue-rotate(-115deg) saturate(1.5)';
  else if (ch?.id === 'bull') ctx.filter = 'hue-rotate(-45deg) saturate(0.85) brightness(0.95)';
  else if (ch?.id === 'tree') ctx.filter = 'hue-rotate(24deg) saturate(1.35)';
  if (img) ctx.drawImage(img, -w / 2, -h, w, h);
  else {
    ctx.fillStyle = '#3fa34d';
    ctx.beginPath(); ctx.ellipse(0, -22, 22, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, -22); ctx.lineTo(-34, -14); ctx.lineTo(-18, -12); ctx.fill();
  }
  ctx.restore();
  return true;
}

// Stage-placed form sources (regress pool): purple-green glowing puddle drawn in code.
export function renderFormSources(game, ctx) {
  const fx = game.formFx;
  if (fx && fx.t > 0) drawBalloonSprite(game, ctx, fx.x - game.camX, fx.y, fx.facing, 3, Math.min(1, fx.t / 0.15));
  for (const s of game.formSources || []) {
    if (s.kind === 'swamp_gas') {
      if (s.respawn > 0) continue;
      const sx = s.x - game.camX;
      if (sx < -80 || sx > 1100) continue;
      const img = game.assets.images.itemSwampGas;
      const t = game.time || 0, k = 1 + 0.1 * Math.sin(t * 3);
      const r = FORM_CFG.balloon.gasRadius * 2 * k;
      const by = s.y + Math.sin(t * 2 + s.x) * 6;
      if (img) ctx.drawImage(img, sx - r / 2, by - r / 2, r, r);
      else { ctx.fillStyle = 'rgba(150,255,120,0.7)'; ctx.beginPath(); ctx.arc(sx, by, r / 2, 0, Math.PI * 2); ctx.fill(); }
      continue;
    }
    if (s.kind === 'frost_vent') {
      const vx = s.x - game.camX;
      if (vx < -100 || vx > 1100) continue;
      const w = s.w || 64, t = game.time || 0, spraying = (s.cycle || 0) < 0.6;
      ctx.save();
      ctx.translate(vx, s.y);
      const ventImg = game.assets.images[spraying ? 'art2_frost_vent_1' : 'art2_frost_vent_0'];
      if (ventImg && ventImg.complete && ventImg.naturalWidth) {
        ctx.drawImage(ventImg, -32, -48 + 2, 64, 48);
      } else {
      ctx.fillStyle = '#2b5f86';
      ctx.fillRect(-w / 2, -8, w, 8);
      ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -w / 2 + 6; i < w / 2; i += 10) { ctx.moveTo(i, -7); ctx.lineTo(i, -1); }
      ctx.stroke();
      }
      // warning glow before the burst, white mist while spraying
      const warn = (s.cycle || 0) > 1.7 ? ((s.cycle - 1.7) / 0.3) : 0;
      if (warn > 0) { ctx.fillStyle = 'rgba(190,240,255,' + (0.25 * warn) + ')'; ctx.fillRect(-w / 2, -14, w, 6); }
      if (spraying) {
        const k = (s.cycle || 0) / 0.6;
        for (let i = 0; i < 5; i++) {
          const ph = (k + i * 0.2) % 1;
          ctx.fillStyle = 'rgba(235,250,255,' + (0.55 * (1 - ph)) + ')';
          ctx.beginPath();
          ctx.ellipse(-w / 2 + 8 + i * (w - 16) / 4 + Math.sin(t * 9 + i) * 4, -10 - ph * 62, 9 + ph * 10, 11 + ph * 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      continue;
    }
    if (s.kind !== 'regress_pool') continue;
    const sx = s.x - game.camX;
    if (sx < -120 || sx > 1100) continue;
    const t = game.time || 0, w = (s.w || 90) / 2;
    ctx.save();
    ctx.translate(sx, s.y);
    const puddleImg = game.assets.images['art2_atavism_puddle_' + (Math.floor(t * 4) % 2)];
    if (puddleImg && puddleImg.complete && puddleImg.naturalWidth) {
      ctx.drawImage(puddleImg, -w, -34, w * 2, w * 2 * 40 / 90);
      ctx.restore();
      continue;
    }
    ctx.fillStyle = 'rgba(160,90,220,0.85)';
    ctx.beginPath(); ctx.ellipse(0, -2, w, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,255,120,' + (0.5 + 0.3 * Math.sin(t * 4)) + ')';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const k = ((t * 0.8 + i * 0.5) % 1);
      ctx.beginPath(); ctx.ellipse(0, -2, w * (0.3 + 0.6 * k), 9 * (0.3 + 0.6 * k), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

registerFormPredicate('frozen', (g) => g.player?.form === 'frozen');
registerFormPredicate('tadpole', (g) => g.player?.form === 'tadpole');
registerFormPredicate('balloon', (g) => g.player?.form === 'balloon');
