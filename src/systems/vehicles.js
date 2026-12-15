// W6-M7 S1a: vehicle registry + 3-cell durability.
// game.slug stays a singleton; per-type branches in game.js/hud/renderer look up VEHICLE_DEFS instead.
// Only the 3 legacy types live here for now; new vehicles are added in later slices.
import { getHpTierId } from './hpTier.js';
import { hasAbility, FROG_ABILITIES_CFG } from './frogAbilities.js';
import { GROUND_Y, VIEW_WIDTH } from '../constants.js';
import { logEvent } from './setPieces.js';

export const VEHICLE_CELL_HP = 45; // maxHp 135 / 3 cells

export const VEHICLE_DEFS = {
  tank: {
    name: '蛙甲·战车', color: '#a8ff75', move: 'ground', speed: 275, jumpVy: -545, drawH: 112, sprite: 'slug',
    vulcan: 'H', vulcanDmg: 1.55, vulcanFlash: '#fff6b0', casing: true,
    cannon: 'shell', cannonVx: 560, cannonVy: -140, unique: 'crush', hint: '高速碾压步兵',
    hurt: { halfW: 46, top: 92 },
  },
  sub: {
    name: '蛙甲·潜艇', color: '#4df2ff', move: 'swim', speed: 275, jumpVy: -545, drawH: 98, sprite: 'sub',
    vulcan: 'AQUA', vulcanDmg: 1.55, vulcanFlash: '#fff6b0', casing: false,
    cannon: 'torpedo', unique: 'torpedo', hint: 'L 自导鱼雷',
    hurt: { halfW: 46, top: 92 },
  },
  jet: {
    name: '蛙甲·战机', color: '#9cff70', move: 'flight', speed: 295, vSpeed: 255, drawH: 98, sprite: 'jet',
    vulcan: 'PLASMA', vulcanDmg: 1.9, vulcanFlash: '#6ef2ff', casing: false,
    cannon: 'bomb', cannonVx: 520, cannonVy: 60, unique: 'afterburner', hint: '双击→加力冲刺',
    hurt: { halfW: 46, top: 92 },
  },
  grasshopper: {
    name: '蛙甲·蚱蜢机甲', color: '#b6ff4d', move: 'ground', speed: 250, jumpVy: -560, drawH: 118, sprite: 'm7_grasshopper',
    vulcan: 'H', vulcanDmg: 1.55, vulcanFlash: '#fff6b0', casing: true,
    cannon: 'shell', cannonVx: 560, cannonVy: -140, unique: 'superjump', hint: '长按跳蓄力超高跳',
    hurt: { halfW: 40, top: 108 },
  },
  strider: {
    name: '蛙甲·水黾快艇', color: '#8fe3c4', move: 'skim', speed: 230, jumpVy: -500, drawH: 98, sprite: 'm7_strider',
    vulcan: 'AQUA', vulcanDmg: 1.4, vulcanFlash: '#bff8ff', casing: false,
    cannon: 'splash', unique: 'tailsplash', hint: 'L 甩尾泼水·挡子弹',
    hurt: { halfW: 67, top: 69 },
  },
  beetle: {
    name: '蛙甲·甲虫钻地车', color: '#7fd65a', move: 'ground', speed: 240, jumpVy: -520, drawH: 136, sprite: 'm7_beetle',
    vulcan: 'H', vulcanDmg: 1.55, vulcanFlash: '#fff6b0', casing: true,
    cannon: 'shell', cannonVx: 560, cannonVy: -140, unique: 'burrow', hint: '按住↓钻地',
    hurt: { halfW: 57, top: 101 },
  },
  dragonfly: {
    name: '蛙甲·蜻蜓旋翼机', color: '#9cff70', move: 'hover', speed: 260, vSpeed: 230, drawH: 134, sprite: 'm7_dragonfly',
    vulcan: 'PLASMA', vulcanDmg: 1.7, vulcanFlash: '#6ef2ff', casing: false,
    cannon: 'bomb', cannonVx: 520, cannonVy: 60, unique: 'dive', hint: '双击↓俯冲',
    hurt: { halfW: 54, top: 108 },
  },
};

export function vehicleDef(type) { return VEHICLE_DEFS[type] || VEHICLE_DEFS.tank; }

// Body-height scale for offsets drawn near the hull (muzzle etc). Classic vehicles (tank/sub/jet) stay at 1 so their
// hand-tuned offsets are unchanged; W6-M7 vehicles scale relative to the tank's drawH 112.
export function vehicleBodyScale(def) {
  return String(def.sprite || '').startsWith('m7_') ? def.drawH / 112 : 1;
}

export function vehicleShortName(def) { return String(def.name).replace('蛙甲·', ''); }

// Free 8-way flight: flyers always, swimmers only in swim stages.
export function isFreeFlight(game) {
  const s = game.slug;
  if (!game.player.inSlug || !s) return false;
  const def = vehicleDef(s.vehicleType);
  if (def.move === 'flight' || def.move === 'hover') return true;
  return def.move === 'swim' && !!game.stage.swimMode;
}

// How much slug.hp one hit removes. heavy = explosion / cannon / boss move / charge (or raw dmg >= 30).
// standard & arcade: normal 22.5 (half cell), heavy 45 (1 cell). casual: normal 15, heavy 22.5. raw >= 999: kill.
export function vehicleHurtChip(game, rawDmg, heavy = false) {
  if (isBurrowed(game)) return 0; // W6-M7 S4: burrowed beetle is immune to everything
  if (rawDmg >= 999) return Infinity;
  const isHeavy = heavy || rawDmg >= 30;
  const casual = getHpTierId(game) === 'casual';
  if (casual) return isHeavy ? VEHICLE_CELL_HP / 2 : VEHICLE_CELL_HP / 3;
  return isHeavy ? VEHICLE_CELL_HP : VEHICLE_CELL_HP / 2;
}

// Render-only: which texture to draw. Falls back to the legacy sprite if the def's sprite has no image yet.
export function pickVehicleFrame(game, slug) {
  const def = vehicleDef(slug.vehicleType);
  const imgs0 = game.assets?.images;
  if (def.unique === 'burrow' && imgs0) {
    const bu = slug.bu;
    let f = 'idle';
    if (bu && bu.emergeT > 0) f = 'emerge';
    else if (bu && bu.hold >= 0.1) f = 'drill';
    else if (slug.fireAnim > 0) f = 'fire';
    else if (slug.occupied && Math.abs(game.player.vx) > 40) f = 'drive';
    let k = `${def.sprite}_${f}`;
    if (!imgs0[k]) k = `${def.sprite}_idle`;
    if (!imgs0[k]) k = slug.fireAnim > 0 ? 'slugFire' : 'slugIdle';
    return { key: k, rot: 0, dy: 0, h: def.drawH };
  }
  if (def.unique === 'tailsplash' && imgs0) {
    let k;
    if (slug.tail && slug.tail.anim > 0) k = `${def.sprite}_splash`;
    else if (slug.fireAnim > 0) k = `${def.sprite}_fire`;
    else k = `${def.sprite}_cruise_${slug.occupied && Math.floor((game.time || 0) * (Math.abs(game.player.vx) > 40 ? 6 : 2.5)) % 2 ? 1 : 0}`;
    if (!imgs0[k]) k = slug.fireAnim > 0 ? 'slugFire' : 'slugIdle';
    return { key: k, rot: 0, dy: 0, h: def.drawH };
  }
  if (def.unique === 'superjump' && imgs0) {
    const sp = slug.sp;
    let f = 'idle';
    if (sp && sp.charging) f = 'charge';
    else if (slug.occupied && !game.player.onGround) f = 'jump';
    else if (slug.fireAnim > 0) f = 'fire';
    else if (slug.occupied && Math.abs(game.player.vx) > 40 && Math.floor((game.time || 0) * 7) % 2) f = 'walk';
    let k = `${def.sprite}_${f}`;
    if (!imgs0[k]) k = `${def.sprite}_idle`;
    return { key: k, rot: 0, dy: 0, h: def.drawH };
  }
  if (def.unique === 'dive' && imgs0) {
    const st = slug.df ? slug.df.state : 'idle';
    let k;
    if (st !== 'idle') k = `${def.sprite}_dive`;
    else if (slug.fireAnim > 0) k = `${def.sprite}_fire`;
    else k = `${def.sprite}_hover_${Math.floor((game.time || 0) * (slug.occupied && Math.abs(game.player.vx) > 40 ? 14 : 8)) % 2}`;
    if (!imgs0[k]) k = slug.fireAnim > 0 ? 'jetFire' : 'jetIdle';
    return { key: k, rot: 0, dy: 0, h: def.drawH };
  }
  const suffix = slug.fireAnim > 0 ? 'Fire' : 'Idle';
  let key = `${def.sprite}${suffix}`;
  const imgs = game.assets?.images;
  if (imgs && !imgs[key]) key = `${def.fallbackSprite || 'slug'}${suffix}`;
  return { key, rot: 0, dy: 0, h: def.drawH };
}

export function vehicleCells(slug) {
  return Math.max(0, slug.hp / VEHICLE_CELL_HP);
}

export function describeVehicle(game) {
  const s = game.slug;
  if (!s) return null;
  return {
    type: s.vehicleType, active: !!s.active, occupied: !!s.occupied,
    hp: s.hp, maxHp: s.maxHp, cells: vehicleCells(s),
    cannonAmmo: s.cannonAmmo, ramCd: game.vehicleRam ? Math.max(0, game.vehicleRam.cd) : 0,
    supplyLeft: game.vehicleRam ? game.vehicleRam.supplyLeft : 0,
    tail: s.tail || null, ramming: !!s.ram, dropT: game.vehicleRam ? game.vehicleRam.dropT : -1, sp: s.sp || null,
    burrowed: !!(s.bu && s.bu.burrowed), heat: s.bu ? s.bu.heat : null, bu: s.bu || null,
    ab: s.ab ? { t: s.ab.t, cd: s.ab.cd, dir: s.ab.dir } : { t: 0, cd: 0, dir: 0 },
    dive: s.df ? { state: s.df.state, cd: s.df.cd } : { state: 'idle', cd: 0 },
  };
}

// ==================== W6-M7 S1b: abandon-vehicle ram + supply drop ====================
export const RAM_COOLDOWN = 18;
export const RAM_SUPPLY_DELAY = 11;
const RAM_MAX_T = 0.9;
const RAM_GRAVITY = 1800;
const RAM_BLAST_R = 210;
const RAM_BLAST_DMG = 48;
const RAM_BOSS_R = 130;

export function initVehicleRam(game) {
  game.vehicleRam = { cd: 0, supplyLeft: game.mode?.type === 'endless' ? 0 : 2, dropT: -1, drop: null };
}

// Called when the vehicle is rammed away or blown up: start the supply timer if any drop is left.
export function scheduleVehicleSupply(game) {
  const vr = game.vehicleRam;
  if (!vr || vr.dropT >= 0 || vr.drop || vr.supplyLeft <= 0) return;
  vr.dropT = RAM_SUPPLY_DELAY;
}

function ramBlockReason(game) {
  const m = game.mechanic;
  if (m && (m.cartState === 'active' || m.freefallState === 'active' || typeof m.lockPlayerVy === 'number')) return true;
  if (m && m.raftState === 'active') return true;
  if (game.hiddenZone && game.hiddenZone.active) return true;
  const b = game.boss;
  if (b && b.active && (b.dead || b.state === 'dying')) return true;
  return false;
}

export function tryVehicleRam(game) {
  const p = game.player, s = game.slug, vr = game.vehicleRam;
  if (!vr || !s || !p.inSlug || !s.active || game.state !== 'playing') return false;
  if (vr.cd > 0) {
    game.particles.addPopup(p.x, p.y - 110, `冲撞冷却 ${Math.ceil(vr.cd)}s`, '#9aa7b3', 0.9);
    return false;
  }
  if (ramBlockReason(game)) {
    game.particles.addPopup(p.x, p.y - 110, '这里不能冲撞', '#ff9640', 0.9);
    return false;
  }
  const def = vehicleDef(s.vehicleType);
  const free = isFreeFlight(game); // evaluate while still seated
  const underwater = def.move === 'swim' && !!game.stage.swimMode;
  const face = p.facing || 1;
  let vx, vy;
  if (free) {
    let ax = p.aimX || 0, ay = Math.max(p.aimY || 0, 0.3);
    if (Math.abs(ax) < 0.05) ax = face * 0.3;
    const len = Math.hypot(ax, ay) || 1;
    const sp = underwater ? 700 : 820;
    vx = (ax / len) * sp; vy = (ay / len) * sp;
  } else {
    vx = face * 820; vy = -160;
  }
  s.ram = { t: 0, vx, vy, free };
  s.x = p.x; s.y = p.y; s.facing = face;
  // eject the frog
  p.inSlug = false;
  s.occupied = false;
  s.ejectCd = 9999;
  p.vy = game.stage.swimMode ? -520 : game.stage.lowGrav ? -560 : -680;
  p.vx = -face * 160;
  p.onGround = false;
  p.invuln = Math.max(p.invuln || 0, 1.5);
  vr.cd = RAM_COOLDOWN;
  scheduleVehicleSupply(game);
  game.audio.playJump(game.stage.swimMode);
  // (popup text handled by addScore on detonation)
  return true;
}

function ramShouldDetonate(game, s) {
  const r = s.ram;
  if (r.t >= RAM_MAX_T) return true;
  if (s.x <= game.camX + 12 || s.x >= game.camX + VIEW_WIDTH - 12) return true;
  if (r.free && r.t > 0.12 && r.vy > 0 && s.y >= GROUND_Y - 14) return true; // short grace so a parked jet can launch
  const cy = s.y - 44;
  for (const e of game.enemies) {
    if (e.dead || e.hp <= 0) continue;
    if (Math.abs(e.x - s.x) < (e.w || 40) * 0.5 + 44 && cy > e.y - (e.h || 60) - 36 && cy < e.y + 24) return true;
  }
  const b = game.boss;
  if (b && b.active && !b.dead && Math.hypot(b.x - s.x, (b.y - 110) - cy) <= RAM_BOSS_R + 40) return true;
  for (const prop of game.props) {
    if (!prop.alive || (prop.kind !== 'secret_wall' && prop.kind !== 'cover_wall')) continue;
    const ph = prop.h || (prop.kind === 'cover_wall' ? 58 : 110);
    if (Math.abs(s.x - prop.x) < (prop.w || 42) * 0.5 + 44 && s.y > prop.y - ph && s.y - 40 < prop.y) return true;
  }
  return false;
}

function detonateRam(game, s) {
  const bossDmg = game.boss ? 36 + 0.05 * (game.boss.maxHp || 0) : 0;
  s.ram = null;
  s.active = false;
  s.occupied = false;
  game.particles.spawnExplosion(s.x, s.y - 40, 2.3); // scale >= 2.2 picks the FXXL sequence
  game._detonateExplosion(s.x, s.y - 40, RAM_BLAST_R, RAM_BLAST_DMG, true, 'vehicle_ram', { bossDmg, bossCapExempt: true, noFx: true });
  game.shake = Math.max(game.shake, 14);
  game.hitStop = Math.max(game.hitStop || 0, 0.06);
  game.addScore(500, s.x, s.y - 90, '弃车冲撞！', '#ffdf4d');
}

function startSupplyDrop(game) {
  const vr = game.vehicleRam, s = game.slug, p = game.player;
  const def = vehicleDef(s.vehicleType);
  const flyer = def.move === 'flight' || def.move === 'hover';
  const tx = Math.max(game.camX + 80, Math.min(game.camX + 880, p.x + (p.facing || 1) * 160));
  s.active = true; s.occupied = false; s.ram = null; s.hp = s.maxHp; s.cannonAmmo = 12;
  s.ejectCd = 9999; s.fireAnim = 0; s.flash = 0; s.sp = null; s.vx = 0; s.vy = 0; s.bounce = 0;
  s.facing = tx >= p.x ? -1 : 1;
  if (flyer) {
    s.x = game.camX + VIEW_WIDTH + 100; s.y = GROUND_Y - 12;
    vr.drop = { tx, flyer: true, chute: false };
  } else {
    s.x = tx; s.y = -60;
    vr.drop = { tx, flyer: false, chute: true };
  }
  vr.supplyLeft -= 1;
  vr.dropT = -1;
  game.particles.addPopup(tx, 120, '补给空投!', '#8dffb0', 1.3);
}

function dropBlocked(game) {
  if (game.state !== 'playing') return true;
  if (game.hiddenZone && game.hiddenZone.active) return true;
  const m = game.mechanic;
  if (m && (m.cartState === 'active' || m.freefallState === 'active' || m.raftState === 'active')) return true;
  if ((game.setPieces || []).some((sp) => sp.state === 'active')) return true;
  if (game.boss && game.boss.active && game.boss.state === 'dying') return true;
  return false;
}

export function updateVehicleRam(game, dt) {
  const vr = game.vehicleRam, s = game.slug;
  if (!vr || !s) return;
  if (vr.cd > 0) vr.cd = Math.max(0, vr.cd - dt);
  // vehicle blown up by damage (not by ram): also starts the supply timer
  if (!s.active && !s.ram && !vr.drop) scheduleVehicleSupply(game);
  // flying ram body
  if (s.ram) {
    const r = s.ram;
    r.t += dt;
    if (!r.free) { r.vy += RAM_GRAVITY * dt; }
    s.x += r.vx * dt; s.y += r.vy * dt;
    if (!r.free && s.y > GROUND_Y) { s.y = GROUND_Y; r.vy = 0; }
    s.facing = r.vx >= 0 ? 1 : -1;
    if (ramShouldDetonate(game, s)) detonateRam(game, s);
    return;
  }
  // supply drop in progress
  if (vr.drop) {
    const d = vr.drop;
    if (d.flyer) {
      s.x = Math.max(d.tx, s.x - 520 * dt);
      if (s.x <= d.tx) { vr.drop = null; s.ejectCd = 0; }
    } else {
      s.y = Math.min(GROUND_Y, s.y + 230 * dt);
      if (s.y >= GROUND_Y) { vr.drop = null; s.ejectCd = 0; s.bounce = 6; }
    }
    return;
  }
  if (vr.dropT >= 0) {
    if (dropBlocked(game)) return;
    vr.dropT -= dt;
    if (vr.dropT <= 0 && vr.supplyLeft > 0 && !s.active && !s.occupied) startSupplyDrop(game);
    else if (vr.dropT <= 0 && (vr.supplyLeft <= 0 || s.active)) vr.dropT = -1;
  }
}

// ==================== W6-M7 S2: grasshopper charge super-jump + landing quake ====================
export const HOP_TAP_T = 0.12;      // hold shorter than this = ordinary jump
export const HOP_FULL_T = 0.68;     // extra hold time to reach full charge
export const HOP_CHARGE_MOVE_MULT = 0.4; // 蚱蜢机甲蓄力期间允许的水平慢移倍率（保留长按跳契约、防原地罚站）
export const HOP_BAR_SHOW_T = 0.04; // 蚱蜢机甲按住跳超过此时长即显示蓄力进度条
export const HOP_BASE_VY = 560;
export const HOP_BOOST_VY = 490;    // full charge: -(560+490) = -1050 -> ~363px
export const QUAKE_MIN_VY = 760;
export const QUAKE_R = 230;
export const QUAKE_DMG = 16;
export const QUAKE_STOMP_DMG = 24;
export const QUAKE_STOMP_R = 48;
const QUAKE_FX_T = 0.5;
const NO_OVERRIDE = { charging: false, skipPress: false };

function specialSuspended(game) {
  if (game.state !== 'playing') return true;
  const m = game.mechanic;
  if (m && (m.cartState === 'active' || m.freefallState === 'active' || m.raftState === 'active' || m.inWorm || typeof m.lockPlayerVy === 'number')) return true;
  if (game.hiddenZone && game.hiddenZone.active) return true;
  return false;
}

// W6-M7 S4b: pop a burrowed beetle out immediately (hidden-room entry).
export function forceEmerge(game) {
  if (!isBurrowed(game)) return false;
  emerge(game, game.slug, game.slug.bu);
  return true;
}

// Called every frame from the ground-movement branch of the player update, before acceleration and jump handling.
// Returns { charging, skipPress }: charging = mech crouching & charging (allows 0.4x slow move); skipPress = regular jump-press handling is bypassed.
export function vehicleJumpOverride(game, dt) {
  const p = game.player, s = game.slug;
  if (!s) return NO_OVERRIDE;
  const def = p.inSlug && s.active ? vehicleDef(s.vehicleType) : null;
  const sp = s.sp;
  if (!def || def.unique !== 'superjump') {
    if (sp && sp.superJump !== undefined) s.sp = null; // ejected / swapped: drop all hop state
    return NO_OVERRIDE;
  }
  const st = s.sp || (s.sp = { superJump: false, holding: false, charging: false, t: 0, k: 0, quake: 0, quakeX: 0, noCut: false });
  if (st.quake > 0) st.quake = Math.max(0, st.quake - dt);
  if (p.vy >= 0 && !(st.holding && p.onGround)) { st.superJump = false; st.noCut = false; } // apex passed: jump-cut exemption no longer needed
  const input = game.input;
  if (specialSuspended(game) || !p.onGround || (input.downKey && p.y < GROUND_Y - 4)) {
    st.holding = false; st.charging = false; st.t = 0; st.k = 0;
    return NO_OVERRIDE;
  }
  if (input.jumpPressed && !st.holding) { st.holding = true; st.t = 0; }
  if (!st.holding) return NO_OVERRIDE;
  if (input.jumpHeld) {
    st.t += dt;
    st.charging = st.t >= HOP_TAP_T;
    st.k = Math.max(0, Math.min(1, (st.t - HOP_TAP_T) / HOP_FULL_T));
    if (st.charging && game.nextFxRandom() < 0.3) game.particles.spawnDust(p.x - (p.facing || 1) * 20, p.y, 1);
    return { charging: st.charging, skipPress: true };
  }
  // released
  st.holding = false;
  const wasCharging = st.charging;
  st.charging = false;
  if (!wasCharging) {
    p.jumpBuffer = 0.11; // ordinary tap: regular jump path fires with def.jumpVy
    st.noCut = true;     // the jump key was already released at take-off: don't let the cut shrink the hop
    st.t = 0; st.k = 0;
    return { charging: false, skipPress: true };
  }
  p.vy = -(HOP_BASE_VY + HOP_BOOST_VY * st.k);
  p.onGround = false;
  p.coyoteTimer = 0;
  p.jumpBuffer = 0;
  p.squashX = 0.76; p.squashY = 1.3;
  st.superJump = true; st.noCut = true;
  logEvent(game, 'vehicle_unique', 'superjump');
  game.audio.playJump(false);
  game.particles.spawnDust(p.x, p.y, 10);
  game.shake = Math.max(game.shake, 3 + 4 * st.k);
  st.t = 0; st.k = 0;
  return { charging: false, skipPress: true };
}

// Called from the landing branch while seated (any vehicle); only the grasshopper does anything.
export function onVehicleLand(game, preLandVy) {
  const p = game.player, s = game.slug;
  const def = vehicleDef(s.vehicleType);
  if (def.unique !== 'superjump' || !s.sp) return;
  s.sp.superJump = false; s.sp.noCut = false;
  if (preLandVy < QUAKE_MIN_VY || specialSuspended(game)) return;
  s.sp.quake = QUAKE_FX_T;
  s.sp.quakeX = p.x;
  for (const e of game.enemies.slice()) {
    if (e.dead || e.hp <= 0 || e.parachute) continue;
    const dx = e.x - p.x;
    if (Math.abs(dx) > QUAKE_R || Math.abs(e.y - p.y) >= 40) continue;
    const dir = Math.sign(dx) || p.facing || 1;
    game._damageEnemy(e, QUAKE_DMG, dir * 200, true, 'normal');
    if (e.hp > 0 && Math.abs(dx) < QUAKE_STOMP_R) game._damageEnemy(e, QUAKE_STOMP_DMG, dir * 120, true, 'normal');
    if (e.hp > 0) e.stunTimer = Math.max(e.stunTimer || 0, 1.0);
  }
  const b = game.boss;
  if (b && b.active && !b.dead && Math.abs(b.x - p.x) < QUAKE_R) game._damageBoss(10, b.x, b.y - 60);
  game.shake = Math.max(game.shake, 10);
  game.hitStop = Math.max(game.hitStop || 0, 0.04);
  game.audio.playLand(true);
}

// ==================== W6-M7 S3: strider (water skimmer) ====================
export const STRIDER_SKIM_SPEED = 400;
export const STRIDER_TIDE_MULT = 1.15;
export const STRIDER_ACCEL = 1400;
export const STRIDER_DECEL = 600;
export const SPLASH_CD = 0.9;
export const SPLASH_ANIM_T = 0.35;
export const SPLASH_FX_T = 0.45;
export const SPLASH_RANGE_WATER = 260;
export const SPLASH_RANGE_SHORE = 150;
export const SPLASH_DOUSE_WATER = 3.5;
export const SPLASH_DOUSE_SHORE = 2.0;
export const SPLASH_DMG = 12; // on shore: SPLASH_DMG_SHORE
export const SPLASH_KNOCK = 300;
export const SPLASH_DMG_SHORE = 8;

export function isStriderSeated(game) {
  const s = game.slug;
  return !!(s && game.player.inSlug && s.active && vehicleDef(s.vehicleType).unique === 'tailsplash');
}

// Water-surface floor y for a seated strider, or null when the water is below the ground (shore mode).
export function skimFloorY(game) {
  if (!isStriderSeated(game) || game.slug.ram) return null;
  const w = game.waterLevelY;
  if (typeof w !== 'number' || w > GROUND_Y + 4) return null;
  return Math.min(GROUND_Y, w - 2);
}

// Skimming = riding on the water surface right now (drives the glide accel/decel model).
export function isSkimming(game) {
  const f = skimFloorY(game);
  return f !== null && game.player.onGround && game.player.y >= f - 1;
}

// Top speed override; null = use def.speed.
export function vehicleSpeedOverride(game) {
  if (isBurrowed(game)) return BURROW_SPEED;
  if (skimFloorY(game) === null) return null;
  return STRIDER_SKIM_SPEED * (game.mechanic && game.mechanic.tideLevel === 'high' ? STRIDER_TIDE_MULT : 1);
}

// Called before the ground clamp: the water surface is the floor (platforms take priority since they were resolved first).
export function applySkimPin(game) {
  const f = skimFloorY(game);
  if (f === null) return;
  const p = game.player;
  if (p.vy >= 0 && p.y >= f) {
    p.y = f; p.vy = 0; p.onGround = true;
  }
}

export function updateStriderTail(game, dt) {
  const s = game.slug;
  if (!s) return;
  const t = s.tail;
  if (t) {
    t.cd = Math.max(0, t.cd - dt);
    t.anim = Math.max(0, t.anim - dt);
    t.fxT = Math.max(0, t.fxT - dt);
  }
  if (isSkimming(game) && game.state === 'playing' && Math.abs(game.player.vx) > 60 && game.nextFxRandom() < 0.5) {
    const p = game.player;
    game.particles.spawnHitSparks(p.x - (p.facing || 1) * 66 * vehicleBodyScale(vehicleDef('strider')), p.y, '#dff8ff', 1);
  }
}

// L key: tail-whip splash. No ammo; makes goats in front stop shooting (dousedTimer), never touches canFire.
export function fireStriderSplash(game) {
  const s = game.slug, p = game.player;
  const t = s.tail || (s.tail = { cd: 0, anim: 0, fxT: 0, fxDir: 1, fxX: 0, fxY: 0, fxRange: 0 });
  if (t.cd > 0) return;
  const onWater = skimFloorY(game) !== null && p.y >= skimFloorY(game) - 2;
  const range = onWater ? SPLASH_RANGE_WATER : SPLASH_RANGE_SHORE;
  const douse = onWater ? SPLASH_DOUSE_WATER : SPLASH_DOUSE_SHORE;
  const dir = p.facing || 1;
  logEvent(game, 'vehicle_unique', 'tailsplash');
  const wmCdMult = hasAbility(game, 'water_master') ? FROG_ABILITIES_CFG.WATER_MASTER_VEHICLE_CD_MULT : 1.0;
  t.cd = SPLASH_CD * wmCdMult; t.anim = SPLASH_ANIM_T; t.fxT = SPLASH_FX_T;
  t.fxDir = dir; t.fxX = p.x; t.fxY = p.y; t.fxRange = range;
  s.bounce = 6;
  let hitN = 0; // stagger popups so a packed herd doesn't stack them into one line
  for (const e of game.enemies.slice()) {
    if (e.dead || e.hp <= 0 || e.parachute) continue;
    const dx = (e.x - p.x) * dir;
    if (dx < -30 || dx > range || Math.abs(e.y - p.y) > 110) continue;
    e.dousedTimer = Math.max(e.dousedTimer || 0, douse);
    e.windupTimer = 0; e._fireNow = false;
    game._damageEnemy(e, onWater ? SPLASH_DMG : SPLASH_DMG_SHORE, dir * SPLASH_KNOCK, true, 'normal');
    game.particles.addPopup(e.x, e.y - 100 - (hitN++ % 4) * 26, e.type === 'pyro' ? '灭火!' : '哑火!', '#7fd8ff', 1.0);
  }
  // water curtain: wipe enemy bullets inside the same fan
  let blocked = 0;
  const eb = game.enemyBullets;
  for (let i = eb.length - 1; i >= 0; i--) {
    const b = eb[i];
    const dx = (b.x - p.x) * dir;
    if (dx < -30 || dx > range || Math.abs(b.y - p.y) > 110) continue;
    game.particles.spawnHitSparks(b.x, b.y, '#bff8ff', 3);
    eb.splice(i, 1); blocked++;
  }
  if (blocked >= 3) game.particles.addPopup(p.x + dir * 60, p.y - 110, '水幕挡弹！', '#7fd8ff', 1.1);
  game.audio.playShot('CANNON');
  game.particles.spawnBubble(p.x + dir * 60, p.y - 20, 6);
  game.shake = Math.max(game.shake || 0, 3);
}

// ==================== W6-M7 S4: beetle burrowing car ====================
export const BURROW_HOLD_T = 0.25;
export const BURROW_HEAT_MAX = 4.0;
export const BURROW_HEAT_REGEN = 0.6;
export const BURROW_HEAT_MIN = 1.5;
export const BURROW_SPEED = 220;
export const BURROW_COOLDOWN = 1.0;
export const EMERGE_VY = -420;
export const EMERGE_R = 80;
export const EMERGE_DMG = 30;
export const EMERGE_BOSS_R = 110;
export const EMERGE_BOSS_DMG = 25;
export const EMERGE_FX_T = 0.45;
export const EMERGE_INVULN = 0.4;
export const WALL_KINDS = ['secret_wall', 'cover_wall', 'dirt_wall'];
const NO_BEETLE = { skipPress: false, forceDir: 0 };

export function isBurrowed(game) {
  const s = game.slug;
  return !!(s && s.bu && s.bu.burrowed && game.player.inSlug && s.active);
}

// Is the seated vehicle body overlapping a wall-type prop (same box the push-out logic in game.js uses)?
export function wallOverlap(game, x, y) {
  for (const prop of game.props) {
    if (!prop.alive || !WALL_KINDS.includes(prop.kind)) continue;
    const propH = prop.h || (prop.kind === 'cover_wall' ? 58 : 110);
    const halfW = (prop.w || 42) * 0.5 + 18 + 2;
    if (y > prop.y - propH + 12 && y - 70 < prop.y && Math.abs(x - prop.x) < halfW) return prop;
  }
  return null;
}

function emerge(game, s, bu) {
  const p = game.player;
  bu.burrowed = false; bu.hold = 0; bu.cd = BURROW_COOLDOWN; bu.emergeT = 0.5;
  bu.fx = { t: EMERGE_FX_T, x: p.x, y: p.y };
  p.vy = EMERGE_VY; p.onGround = false; p.coyoteTimer = 0; p.jumpBuffer = 0;
  p.invuln = Math.max(p.invuln || 0, EMERGE_INVULN);
  p.squashX = 0.8; p.squashY = 1.25;
  let hit = 0;
  for (const e of game.enemies.slice()) {
    if (e.dead || e.hp <= 0 || e.parachute) continue;
    const dx = e.x - p.x;
    if (Math.abs(dx) >= EMERGE_R || Math.abs(e.y - GROUND_Y) > 40) continue;
    const dir = Math.sign(dx) || p.facing || 1;
    game._damageEnemy(e, EMERGE_DMG, dir * 260, true, 'normal');
    if (e.hp > 0) e.stunTimer = Math.max(e.stunTimer || 0, 1.0);
    hit++;
  }
  const b = game.boss;
  if (b && b.active && !b.dead && Math.abs(b.x - p.x) < EMERGE_BOSS_R) { game._damageBoss(EMERGE_BOSS_DMG, b.x, b.y - 60); hit++; }
  for (const prop of game.props.slice()) {
    if (!prop.alive || prop.kind !== 'crate') continue;
    if (Math.abs(prop.x - p.x) < 60 && Math.abs(prop.y - GROUND_Y) < 40) { game._damageProp(prop, 99); hit++; }
  }
  bu.lastHit = hit;
  game.particles.spawnDust(p.x, p.y, 14);
  game.shake = Math.max(game.shake || 0, 6);
  game.audio.playLand(true);
}

// Called every frame from the ground-movement branch (before accel / jump handling).
// Returns { skipPress, forceDir }: skipPress = regular jump press ignored (underground), forceDir = push-out direction.
export function updateBeetle(game, dt) {
  const p = game.player, s = game.slug;
  if (!s) return NO_BEETLE;
  const def = p.inSlug && s.active ? vehicleDef(s.vehicleType) : null;
  if (!def || def.unique !== 'burrow') { if (s.bu) s.bu = null; return NO_BEETLE; }
  const bu = s.bu || (s.bu = { burrowed: false, hold: 0, heat: BURROW_HEAT_MAX, cd: 0, emergeT: 0, fx: null, lastHit: 0, pushing: false });
  const input = game.input;
  if (bu.emergeT > 0) bu.emergeT = Math.max(0, bu.emergeT - dt);
  if (bu.fx) { bu.fx.t -= dt; if (bu.fx.t <= 0) bu.fx = null; }
  const m = game.mechanic;
  const suspended = game.state !== 'playing' || (m && (m.inWorm || m.wormState === 'inside' || m.cartState === 'active' || m.freefallState === 'active' || m.raftState === 'active' || typeof m.lockPlayerVy === 'number'));  // S4b: burrowing stays allowed inside hidden rooms (de_ruins)
  if (bu.cd > 0) bu.cd = Math.max(0, bu.cd - dt);
  if (!bu.burrowed) {
    bu.heat = Math.min(BURROW_HEAT_MAX, bu.heat + BURROW_HEAT_REGEN * dt);
    bu.pushing = false;
    const ok = input.downKey && !input.jumpHeld && !input.jumpPressed && p.onGround && p.y >= GROUND_Y - 2 && !suspended && bu.cd <= 0 && bu.heat >= BURROW_HEAT_MIN && !s.ram;
    bu.hold = ok ? bu.hold + dt : 0;
    if (bu.hold >= BURROW_HOLD_T) {
      logEvent(game, 'vehicle_unique', 'burrow');
      bu.burrowed = true; bu.hold = 0; bu.fx = { t: EMERGE_FX_T, x: p.x, y: p.y, dive: true };
      p.vy = 0;
      game.particles.spawnDust(p.x, p.y, 12);
      game.audio.playLand(false);
    }
    return NO_BEETLE;
  }
  // burrowed
  bu.heat = Math.max(0, bu.heat - dt);
  p.vy = 0; p.onGround = true; p.y = GROUND_Y;
  if (game.nextFxRandom() < 0.5) game.particles.spawnDust(p.x - (p.facing || 1) * 14, p.y, 1);
  const want = suspended || !input.downKey || input.jumpPressed || bu.heat <= 0;
  if (want) {
    if (!suspended && wallOverlap(game, p.x, p.y)) { // stuck-in-wall protection: keep digging along facing until clear
      bu.pushing = true;
      return { skipPress: true, forceDir: p.facing || 1 };
    }
    bu.pushing = false;
    if (suspended) { bu.burrowed = false; bu.cd = BURROW_COOLDOWN; return NO_BEETLE; }
    emerge(game, s, bu);
    return { skipPress: true, forceDir: 0 };
  }
  return { skipPress: true, forceDir: 0 };
}


// ==================== W6-M7 S5: dragonfly (inertial hover + double-tap-down vertical dive) ====================
export const DF_TAP_WINDOW = 0.28;
export const DF_TAP_WINDOW_TOUCH = 0.36; // 触屏端双击↓俯冲放宽窗口(秒)
export const DF_COOLDOWN = 1.5;
export const DF_DIVE_VY = 980;
export const DF_CLIMB_VY = -420;
export const DF_COL_HALF = 44;
export const DF_COL_DMG = 22;
export const DF_BOSS_DMG = 20;
export const DF_IMPACT_R = 100;
export const DF_IMPACT_DMG = 10;
export const DF_LAND_INVULN = 0.3;
const DF_ACCEL = 900;
const DF_DECEL = 700;

function dfState(s) {
  return s.df || (s.df = { state: 'idle', cd: 0, lastTap: -10, fromY: 0, hit: new Set(), bobT: 0, bobOff: 0, bossHit: false });
}

function approach(v, target, rate, dt) {
  const d = target - v, st = rate * dt;
  return Math.abs(d) <= st ? target : v + Math.sign(d) * st;
}

// Per-frame hover-flight step (called from the free-flight branch for move==='hover' only).
// Returns nothing; drives p.vx/p.vy (dive/climb take over input). game.js integrates position + clamps afterwards,
// except during dive/climb where this function moves p.y itself and sets p.vy = 0 for integration.
export function updateDragonflyDive(game, dt, moveDir, vertDir) {
  const p = game.player, s = game.slug;
  const df = dfState(s);
  const input = game.input;
  const m = game.mechanic;
  const freefall = !!(m && m.freefallState === 'active');
  if (df.cd > 0) df.cd = Math.max(0, df.cd - dt);

  if (df.state === 'idle' && df.cd <= 0 && !freefall) {
    const tapWin = input.touchMode ? DF_TAP_WINDOW_TOUCH : DF_TAP_WINDOW;
    let triggerDive = Boolean(input.tonguePressed); // 空闲【舌】键单点直出俯冲，绝不占用【跳】爬升键
    if (!triggerDive && input.downPressed) {
      if (game.time - df.lastTap < tapWin) {
        triggerDive = true;
      } else {
        df.lastTap = game.time;
      }
    }
    if (triggerDive) {
      logEvent(game, 'vehicle_unique', 'dive');
      df.state = 'dive'; df.fromY = p.y; df.hit = new Set(); df.bossHit = false; df.cd = DF_COOLDOWN; df.lastTap = -10;
      game.audio.playLand?.(false);
    }
  }

  if (df.state === 'idle') {
    // inertial hover: accel 900, release decel 700, +-3px sine bob when there is no input
    const tvx = moveDir * 260, tvy = vertDir * 230;
    p.vx = approach(p.vx, tvx, moveDir !== 0 ? DF_ACCEL : DF_DECEL, dt);
    p.vy = approach(p.vy, tvy, vertDir !== 0 ? DF_ACCEL : DF_DECEL, dt);
    if (moveDir === 0 && vertDir === 0 && Math.abs(p.vx) < 1 && Math.abs(p.vy) < 1) {
      df.bobT += dt;
      const off = Math.sin(df.bobT * 2.6) * 3;
      p.y += off - df.bobOff; df.bobOff = off;
    } else { df.bobOff = 0; df.bobT = 0; }
    return;
  }
  df.bobOff = 0; df.bobT = 0;

  if (freefall) { df.state = 'idle'; p.vx = 0; p.vy = 0; return; }
  p.vx = 0;
  if (df.state === 'dive') {
    p.invuln = Math.max(p.invuln || 0, 0.1);
    const prevY = p.y;
    let newY = prevY + DF_DIVE_VY * dt;
    let landY = GROUND_Y;
    const plats = game.getActivePlatforms ? game.getActivePlatforms() : (game.platforms || []);
    for (const pl of plats) {
      if (p.x >= pl.x - 16 && p.x <= pl.x + pl.w + 16 && prevY <= pl.y + 2 && pl.y < landY) landY = pl.y;
    }
    const landed = newY >= landY;
    if (landed) newY = landY;
    for (const e of game.enemies.slice()) {
      if (e.dead || e.hp <= 0 || df.hit.has(e)) continue;
      if (Math.abs(e.x - p.x) >= DF_COL_HALF) continue;
      if (e.y < df.fromY - 40 || e.y > newY + 30) continue;
      df.hit.add(e);
      game._damageEnemy(e, DF_COL_DMG, (Math.sign(e.x - p.x) || p.facing || 1) * 200, true, 'normal');
    }
    const b = game.boss;
    if (b && b.active && !b.dead && !df.bossHit && Math.abs(b.x - p.x) < 70 && b.y - 220 < newY && b.y + 40 > df.fromY) {
      df.bossHit = true;
      game._damageBoss(DF_BOSS_DMG, b.x, b.y - 60);
    }
    p.y = newY;
    p.vy = 0;
    if (landed) {
      df.state = 'climb';
      p.invuln = Math.max(p.invuln || 0, DF_LAND_INVULN);
      for (const e of game.enemies.slice()) {
        if (e.dead || e.hp <= 0 || df.hit.has(e)) continue;
        if (Math.abs(e.x - p.x) >= DF_IMPACT_R || Math.abs(e.y - landY) > 60) continue;
        game._damageEnemy(e, DF_IMPACT_DMG, (Math.sign(e.x - p.x) || 1) * 160, true, 'normal');
      }
      game.particles.spawnDust(p.x, landY, 14);
      game.shake = Math.max(game.shake || 0, 5);
      game.audio.playLand(true);
      df.fx = { t: 0.4, x: p.x, y: landY };
    }
    return;
  }
  // climb
  if (df.fx) { df.fx.t -= dt; if (df.fx.t <= 0) df.fx = null; }
  if (input.up || input.jumpHeld) { df.state = 'idle'; p.vy = 0; return; }
  p.y += DF_CLIMB_VY * dt;
  if (p.y <= df.fromY) { p.y = df.fromY; df.state = 'idle'; }
  p.vy = 0;
}

// ==================== W6-M7 S6: jet afterburner dash ====================
export const AB_TAP_WINDOW = 0.25;
export const AB_TAP_WINDOW_TOUCH = 0.36; // 触屏端双击左右加力放宽窗口(秒)
export const AB_DURATION = 0.35;
export const AB_SPEED = 760;
export const AB_COOLDOWN = 1.5;
export const AB_DMG = 14;
export const AB_BOSS_DMG = 12;
const AB_HIT_HALF_X = 64;
const AB_HIT_HALF_Y = 80;

// Called from the free-flight branch for jet only (unique==='afterburner'), after the normal p.vx/p.vy are set.
export function updateJetAfterburner(game, dt, moveDir) {
  const p = game.player, s = game.slug;
  const ab = s.ab || (s.ab = { t: 0, cd: 0, dir: 1, lastDir: 0, lastTime: -10, hit: new Set(), bossHit: false });
  const input = game.input;
  const m = game.mechanic;
  const blocked = !!(m && (m.freefallState === 'active' || m.cabin));
  if (ab.cd > 0) ab.cd = Math.max(0, ab.cd - dt);
  if (ab.t <= 0 && !blocked) {
    const tapWin = input.touchMode ? AB_TAP_WINDOW_TOUCH : AB_TAP_WINDOW;
    const tryStartDash = (dashDir) => {
      const { minX, maxX } = game._getPlayerBoundsX();
      const room = dashDir > 0 ? maxX - p.x : p.x - minX;
      if (ab.cd <= 0 && room > 40) {
        ab.t = AB_DURATION; ab.cd = AB_COOLDOWN; ab.dir = dashDir; ab.hit = new Set(); ab.bossHit = false;
        ab.lastDir = 0; ab.lastTime = -10;
        p.facing = dashDir;
        logEvent(game, 'vehicle_unique', 'afterburner');
        game.audio.playLand?.(false);
        return true;
      }
      return false;
    };
    if (input.tonguePressed) {
      // 空闲【舌】键单点直出加力冲刺，绝不占用【跳】爬升键
      tryStartDash(moveDir !== 0 ? moveDir : (p.facing || 1));
    } else {
      const dir = input.rightPressed ? 1 : (input.leftPressed ? -1 : 0);
      if (dir !== 0) {
        if (ab.lastDir === dir && game.time - ab.lastTime < tapWin) {
          if (!tryStartDash(dir)) { ab.lastDir = dir; ab.lastTime = game.time; }
        } else { ab.lastDir = dir; ab.lastTime = game.time; }
      }
    }
  }
  if (ab.t <= 0) return;
  if (blocked) { ab.t = 0; return; }
  ab.t = Math.max(0, ab.t - dt);
  p.vx = ab.dir * AB_SPEED;
  p.vy = 0;
  p.invuln = Math.max(p.invuln || 0, ab.t + 0.05);
  for (const e of game.enemies.slice()) {
    if (e.dead || e.hp <= 0 || ab.hit.has(e)) continue;
    if (Math.abs(e.x - p.x) >= AB_HIT_HALF_X) continue;
    if (Math.abs((e.y - (e.h || 80) * 0.5) - (p.y - 50)) > AB_HIT_HALF_Y) continue;
    ab.hit.add(e);
    game._damageEnemy(e, AB_DMG, ab.dir * 260, true, 'normal');
  }
  const b = game.boss;
  if (b && b.active && !b.dead && !ab.bossHit && Math.abs(b.x - p.x) < 90 && Math.abs((b.y - 100) - (p.y - 50)) < 150) {
    ab.bossHit = true;
    game._damageBoss(AB_BOSS_DMG, b.x, b.y - 60);
  }
  game.particles.spawnFlamePuff(p.x - ab.dir * 56, p.y - 48 + (game.nextFxRandom() - 0.5) * 16, -ab.dir * 120, 0, 16);
  game.particles.spawnFlamePuff(p.x - ab.dir * 84, p.y - 46, -ab.dir * 180, 0, 12);
}
