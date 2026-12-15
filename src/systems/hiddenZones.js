// W6-M8 S5a: hidden zones (secret rooms) runtime. Decoupled from game.route: state lives in game.hiddenZone.
// Entries: 'pipe' (oasis tadpole pipe), 'ledge' (cave balloon crack), 'ice_wall' (deepsea, opened by freezeBurst).
import { VIEW_WIDTH, GROUND_Y } from '../constants.js';
import { logEvent } from './setPieces.js';
import { canEnterZone, enterHiddenZone, exitHiddenZone, registerFormPredicate } from './routes.js';
import { collectHiddenItem, FORM_COLLECTIBLES } from './codex.js';
import { exitForm, FORM_CFG } from './frogForms.js';
import { getStageHiddenZones } from '../stages/index.js';
import { isBurrowed, forceEmerge } from './vehicles.js';

// W6-M7 S2b: vehicle predicates ('vehicle:<type>'): player rides that vehicle.
for (const t of ['tank', 'sub', 'jet', 'grasshopper', 'strider', 'beetle', 'dragonfly']) {
  registerFormPredicate('vehicle:' + t, (g) => Boolean(g.player?.inSlug && g.slug?.active && g.slug.vehicleType === t));
}

const FADE_SEC = 0.35;
const ENTRY_RANGE = 30;
const ICE_WALL_TOP_MARGIN = 8; // 冰墙顶部留白容差(px)，允许玩家从冰墙上方游过主线
const CLIFF_HINT_DIST_X = 90;  // 玩家站立在 M1 高处洞口正下方显示仰望提示的水平半径(px)
const STASH_LISTS = ['platforms', 'props', 'pows', 'hazards', 'anchors', 'pickups'];

export function initHiddenZones(game) {
  game.hiddenZone = { id: null, active: false, cooldown: 0, stash: null, room: null, fadeT: 0, relic: null };
  game.zoneCam = null;
  const campaign = !game.mode || game.mode.type === 'campaign';
  game.zoneDefs = campaign ? getStageHiddenZones(game.stage).map((z) => ({ ...z, opened: false })) : [];
  // The pipe mouth is a pure entry marker: pull it out of game.props so bullets/tongue cannot break it.
  for (const z of game.zoneDefs) {
    if (z.entry !== 'pipe') continue;
    z.mouth = { x: z.x, y: z.y, w: z.w, h: z.h };
    game.props = (game.props || []).filter((p) => p.kind !== 'pipe_mouth');
  }
  // The ice wall is a pure entry marker too (immune to everything, drawn/blocked by this module).
  for (const z of game.zoneDefs) {
    if (z.entry !== 'ice_wall') continue;
    z.wall = { x: z.x, y: z.y, w: z.w, h: z.h };
    game.props = (game.props || []).filter((p) => p.kind !== 'ice_wall');
  }
}

function findZoneAt(game) {
  const p = game.player;
  for (const z of game.zoneDefs || []) {
    if (z.entry === 'pipe') {
      const grounded = p.onGround || p.y >= GROUND_Y - 6;
      if (grounded && Math.abs(p.x - z.x) < ENTRY_RANGE && game.input?.downKey) {
        if (canEnterZone(game, z)) return z;
        hintNeedForm(game, { ...z, hint: '需要变成小蝌蚪才能钻管道' });
      }
    } else if (z.entry === 'ledge') {
      if (p.x < z.x || p.x > z.x + z.w || p.y > z.y + z.h) continue;
      if (canEnterZone(game, z)) return z;
      hintNeedForm(game, z); // normal frog under the crack: only a hint bubble, never enters
    } else if (z.entry === 'burrow') {
      // W6-M7 S4b: sink into the soft dune with a burrowed beetle; anything else only gets the hint bubble
      if (p.x < z.x || p.x > z.x + z.w || p.y < GROUND_Y - 6) continue;
      if (isBurrowed(game) && canEnterZone(game, z)) return z;
      hintNeedForm(game, z);
    } else if (z.entry === 'ice_wall') {
      if (z.opened && Math.abs(p.x - z.x) < ENTRY_RANGE && canEnterZone(game, z)) return z;
    }
  }
  return null;
}

function hintNeedForm(game, z) {
  const hz = game.hiddenZone;
  if (hz.hintT > 0) return;
  hz.hintT = 2.5;
  game.particles?.addPopup?.(game.player.x, game.player.y - 96, z.hint || '需要鼓气才能钻进去', '#ffd56b', 1.4);
}

// freezeBurst hook: shatter the ice wall of a deepsea-style zone when the burst is close enough.
export function openIceWalls(game, x, y, radius) {
  for (const z of game.zoneDefs || []) {
    if (z.entry !== 'ice_wall' || z.opened) continue;
    const cy = z.y + z.h / 2;
    if (Math.abs(z.x - x) > radius || Math.abs(cy - y) > radius + z.h / 2) continue;
    z.opened = true;
    game.particles?.spawnHitSparks?.(z.x, cy, '#bff4ff', 28);
    game.particles?.addPopup?.(z.x, z.y - 14, '冰墙碎了！岩缝露出来', '#9fe8ff', 1.6);
    game.shake = Math.max(game.shake || 0, 5);
    logEvent(game, 'ice_wall_break', z.id);
  }
}

function persistHidden(game, zone) {
  const stageId = game.stage?.id;
  if (!stageId || !game.saveSystem?.getStageRecord) return;
  const rec = game.saveSystem.getStageRecord(stageId);
  if (!rec.hidden) rec.hidden = {};
  if (!rec.hidden[zone.id]) { rec.hidden[zone.id] = true; game.saveSystem.persist?.(); }
}

function doEnter(game, zone) {
  const hz = game.hiddenZone;
  const p = game.player;
  const stash = {
    enemies: game.enemies, enemyBullets: game.enemyBullets,
    camX: game.camX, camMinX: game.camMinX, camMaxX: game.camMaxX, waterLevelY: game.waterLevelY,
  };
  for (const k of STASH_LISTS) stash[k] = game[k] || [];
  game.enemies = [];
  game.enemyBullets = [];
  for (const k of STASH_LISTS) game[k] = [];
  if (!enterHiddenZone(game, zone.id)) { // roll back
    game.enemies = stash.enemies; game.enemyBullets = stash.enemyBullets;
    for (const k of STASH_LISTS) game[k] = stash[k];
    return false;
  }
  stash.setPieces = game.setPieces; game.setPieces = [];
  stash.envNarrative = game.envNarrative; game.envNarrative = { signs: [], screens: [] };
  hz.stash = stash;
  const room = zone.room || {};
  for (const pk of room.pickups || []) {
    if (pk.kind === 'grow_bug') game.pickups.push({ kind: 'grow_bug', x: pk.x, y: pk.y, vx: 0, vy: 0, bob: 0, life: 1e9, fixed: true });
    else if (pk.kind) game._spawnPickup?.(pk.kind, pk.x, pk.y);
  }
  for (const c of room.coins || []) {
    game.pickups.push({ kind: 'COIN', x: c.x, y: c.y, value: 10, magnet: true, vx: 0, vy: 0, bob: c.x * 0.01, life: 1e9, fixed: true });
  }
  const def = FORM_COLLECTIBLES.find((c) => c.id === room.relic?.id);
  const owned = game.save?.codex?.collectibles?.includes(room.relic?.id);
  hz.relic = room.relic && def ? { ...def, x: room.relic.x, y: room.relic.y, bob: 0, collected: Boolean(owned) } : null;
  hz.room = room;
  if (typeof room.waterLevelY === 'number') game.waterLevelY = room.waterLevelY;
  game.zoneCam = { minX: zone.lockCamX, maxX: zone.lockCamX };
  game.camX = zone.lockCamX;
  if (zone.entry === 'burrow') forceEmerge(game); // pop out of the sand inside the ruin
  if (room.spawn) { p.x = room.spawn.x; p.y = room.spawn.y; p.vx = 0; p.vy = 0; p.onGround = false; }
  // the thorn dome is gas-hungry: a balloon entering gets a full tank
  if (p.form === 'balloon' && p.formData) p.formData.gas = FORM_CFG.balloon.gasMax;
  hz.fadeT = FADE_SEC;
  persistHidden(game, zone);
  return true;
}

function doExit(game) {
  const hz = game.hiddenZone;
  const zone = (game.zoneDefs || []).find((z) => z.id === hz.id);
  const stash = hz.stash;
  if (!exitHiddenZone(game)) return false; // removes 'H:id' tagged entities, restores nothing else
  if (stash) {
    for (const k of STASH_LISTS) game[k] = stash[k];
    game.enemies = stash.enemies;
    game.enemyBullets = stash.enemyBullets;
    game.camX = stash.camX; game.camMinX = stash.camMinX; game.camMaxX = stash.camMaxX;
    game.waterLevelY = stash.waterLevelY;
    game.setPieces = stash.setPieces;
    game.envNarrative = stash.envNarrative;
  }
  game.zoneCam = null;
  hz.stash = null; hz.room = null; hz.relic = null;
  hz.cooldown = 2;
  hz.fadeT = FADE_SEC;
  const p = game.player;
  if (zone?.entry === 'ledge' && p.form === 'balloon') exitForm(game, 'deflate'); // never float back up into the crack
  if (zone) { p.x = zone.exitX; p.y = GROUND_Y; p.vx = 0; p.vy = 0; p.onGround = true; }
  return true;
}

// Returns true while a room is active (caller skips the rest of _updateEncounters).
export function updateHiddenZones(game, dt) {
  const hz = game.hiddenZone;
  if (!hz) return false;
  if (hz.fadeT > 0) hz.fadeT = Math.max(0, hz.fadeT - dt);
  if (hz.hintT > 0) hz.hintT = Math.max(0, hz.hintT - dt);
  if (hz.cooldown > 0) hz.cooldown = Math.max(0, hz.cooldown - dt);
  if (game.state !== 'playing') return hz.active;
  const p = game.player;
  if (!hz.active) {
    // the sealed ice wall blocks the way (coming from the left) until it is shattered
    for (const z of game.zoneDefs || []) {
      if (z.entry !== 'ice_wall' || z.opened) continue;
      if (p.y > z.y + ICE_WALL_TOP_MARGIN && p.x > z.x - z.w / 2 - 16 && p.x < z.x + z.w / 2) {
        p.x = z.x - z.w / 2 - 16;
        p.vx = Math.min(0, p.vx || 0);
        hintNeedForm(game, { ...z, hint: '需要冰封破冰震碎冰墙' });
      }
    }
    if (hz.cooldown > 0 || game.activeLockEncounter) return false;
    const z = findZoneAt(game);
    if (z && doEnter(game, z)) logEvent(game, 'zone_pipe_dive', z.id);
    return hz.active;
  }
  const zone = (game.zoneDefs || []).find((z) => z.id === hz.id);
  const room = hz.room;
  const rel = hz.relic;
  if (rel && !rel.collected) {
    rel.bob += dt * 3;
    if (Math.hypot(p.x - rel.x, (p.y - 30) - rel.y) < 46) collectHiddenItem(game, rel);
  }
  if (room?.exit && Math.abs(p.x - room.exit.x) < (room.exit.w || 50) / 2 + 12 && zone) {
    doExit(game);
    return false;
  }
  return true;
}

export function getZoneIsolation(game) {
  const hz = game.hiddenZone;
  if (!hz?.active || !hz.room?.isolation) return null;
  const iso = hz.room.isolation;
  // entities are stashed, only the backdrop needs hiding; W6-ART W9: room far bg (dark/tint overlay is drawn by renderHiddenZoneWorld)
  const bg = hz.room.theme?.bg;
  return { hideStageMidBg: Boolean(iso.hideStageMidBg), ...(bg ? { routeTheme: { bg } } : {}) };
}

export function describeZone(game) {
  const hz = game.hiddenZone;
  return hz ? { id: hz.id, active: hz.active } : { id: null, active: false };
}

export function renderHiddenZoneWorld(game, ctx) {
  const hz = game.hiddenZone;
  if (!hz) return;
  if (!hz.active) {
    for (const z of game.zoneDefs || []) {
      if (z.entry === 'burrow') { drawSoftDune(ctx, game, z); continue; }
      if (z.entry === 'ledge') { if (z.m7) drawCliffHole(ctx, game, z); else drawCrack(ctx, game, z); continue; }
      if (z.entry === 'ice_wall') { drawIceWall(ctx, game, z); continue; }
      if (!z.mouth) continue;
      const sx = Math.floor(z.mouth.x - game.camX);
      if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
      const img = game.assets?.images?.itemPipeMouth;
      if (img) ctx.drawImage(img, sx - 24, z.mouth.y - 48, 48, 48);
      else { ctx.fillStyle = '#3a8f5a'; ctx.fillRect(sx - 24, z.mouth.y - 40, 48, 40); }
    }
    return;
  }
  const room = hz.room || {};
  if (room.theme) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${(room.theme.dark || 0) * 0.5})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, 540);
    if (room.theme.tint) { ctx.fillStyle = room.theme.tint; ctx.fillRect(0, 0, VIEW_WIDTH, 540); }
    ctx.restore();
  }
  if (room.exit && room.exit.kind === 'shaft') {
    const sx = Math.floor(room.exit.x - game.camX);
    const shImg = game.assets?.images?.m7_zone_exit_shaft;
    if (shImg) ctx.drawImage(shImg, sx - 32, GROUND_Y - 119, 64, 120);
    else {
      ctx.fillStyle = '#0c0818'; ctx.fillRect(sx - 24, GROUND_Y - 6, 48, 10);
      ctx.fillStyle = 'rgba(190,140,255,0.55)'; ctx.fillRect(sx - 20, GROUND_Y - 60, 40, 54);
    }
  } else if (room.exit && room.exit.kind === 'current') {
    const sx = Math.floor(room.exit.x - game.camX);
    const curImg = game.assets?.images?.art3_current_exit;
    if (curImg) {
      ctx.save();
      ctx.globalAlpha = 0.88 + 0.12 * Math.sin((game.time || 0) * 5);
      ctx.drawImage(curImg, sx - 36, GROUND_Y - 170, 72, 160);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(120,220,255,0.35)'; ctx.fillRect(sx - 26, 150, 52, GROUND_Y - 150);
      ctx.fillStyle = '#d8f6ff'; ctx.beginPath(); ctx.moveTo(sx - 14, 300); ctx.lineTo(sx + 16, 330); ctx.lineTo(sx - 14, 360); ctx.closePath(); ctx.fill();
    }
  } else if (room.exit) {
    const sx = Math.floor(room.exit.x - game.camX);
    const img = game.assets?.images?.itemPipeMouth;
    if (img) ctx.drawImage(img, sx - 24, GROUND_Y - 48, 48, 48);
    else { ctx.fillStyle = '#3a8f5a'; ctx.fillRect(sx - 24, GROUND_Y - 40, 48, 40); }
  }
  const rel = hz.relic;
  if (rel && !rel.collected) {
    const sx = rel.x - game.camX, sy = rel.y + Math.sin(rel.bob) * 6;
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 30);
    g.addColorStop(0, 'rgba(255,216,77,0.95)'); g.addColorStop(1, 'rgba(255,170,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fill();
    const relKey = rel.id === 'relic_form_tadpole' ? 'art3_relic_tadpole'
      : rel.id === 'relic_form_balloon' ? 'art3_relic_balloon'
      : rel.id === 'relic_form_frozen' ? 'art3_relic_frozen' : null;
    const relImg = relKey && game.assets?.images?.[relKey];
    if (relImg) {
      ctx.drawImage(relImg, sx - 20, sy - 20, 40, 40);
    } else {
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(sx, sy, 10, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function renderHiddenZoneOverlay(game, ctx) {
  const hz = game.hiddenZone;
  if (hz && hz.fadeT > 0) {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, hz.fadeT / FADE_SEC) * 0.9})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, 540);
  }
}

// W6-M7 S2b / E8: cliff hole sprite (m7_zone_cliff_hole 128x64), rising golden motes + standing-below hint.
function drawCliffHole(ctx, game, z) {
  const sx = Math.floor(z.x + z.w / 2 - game.camX);
  if (sx < -100 || sx > VIEW_WIDTH + 100) return;
  const pil = game.assets?.images?.m7_zone_cliff_pillar;
  if (pil) { // background-only column from ground up to the hole's underside (no collision)
    const top = z.y + 12, h = GROUND_Y + 2 - top, w = Math.round(h * pil.width / pil.height * 0.62);
    ctx.drawImage(pil, sx - Math.round(w / 2), top, w, h);
  }
  const img = game.assets?.images?.m7_zone_cliff_hole;
  if (img) ctx.drawImage(img, sx - 64, z.y - 50, 128, 64);
  else { ctx.fillStyle = '#05030c'; ctx.fillRect(sx - 50, z.y - 40, 100, 50); }
  // 3 gently rising golden motes to draw player eyes upward
  const t = game.time || 0;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const cyc = (t * 0.55 + i * 0.33) % 1;
    const mx = sx - 26 + i * 26 + Math.sin(t * 2.8 + i * 2.1) * 5;
    const my = z.y + 18 - cyc * 44;
    ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.9;
    ctx.fillStyle = '#ffe56b';
    ctx.beginPath();
    ctx.arc(mx, my, 2.5 + (i === 1 ? 0.7 : 0), 0, Math.PI * 2);
    ctx.fill();
  }
  const p = game.player;
  const cx = z.x + z.w / 2;
  if (p && Math.abs(p.x - cx) < CLIFF_HINT_DIST_X) {
    const inHop = Boolean(p.inSlug && game.slug?.active && game.slug.vehicleType === 'grasshopper');
    const lbl = inHop ? '↑ 满蓄力跳入' : '↑ 高处洞口';
    ctx.globalAlpha = 0.92;
    ctx.font = game.input?.touchMode ? '900 15px "Microsoft YaHei", sans-serif' : '900 11px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000';
    ctx.strokeText(lbl, sx, z.y + 26);
    ctx.fillStyle = '#ffe56b';
    ctx.fillText(lbl, sx, z.y + 26);
  }
  ctx.restore();
}

// W6-M7 S4b: soft dune (m7_zone_soft_dune 160x40) laid on the ground over [x, x+w].
function drawSoftDune(ctx, game, z) {
  const sx = Math.floor(z.x - game.camX);
  if (sx < -z.w - 40 || sx > VIEW_WIDTH + 40) return;
  const v2 = game.assets?.images?.m7_zone_soft_dune_v2;
  if (v2) { ctx.drawImage(v2, 43, 0, 94, 64, sx - 20, GROUND_Y - 58, z.w + 40, 64); return; }
  const img = game.assets?.images?.m7_zone_soft_dune;
  if (img) ctx.drawImage(img, sx - 10, GROUND_Y - 34, z.w + 20, 40);
  else { ctx.fillStyle = 'rgba(214,176,106,0.8)'; ctx.fillRect(sx, GROUND_Y - 12, z.w, 14); }
}

// Cave crack in the ceiling (W6-ART3 sprite with code-drawn fallback).
function drawCrack(ctx, game, z) {
  const sx = Math.floor(z.x - game.camX);
  if (sx < -z.w - 40 || sx > VIEW_WIDTH + 40) return;
  const img = game.assets?.images?.art3_cave_crack;
  if (img) {
    ctx.drawImage(img, sx - 6, z.y - 6, z.w + 12, Math.max(z.h + 10, 64));
    return;
  }
  const t = game.time || 0;
  ctx.save();
  ctx.fillStyle = '#05030c';
  ctx.beginPath();
  ctx.moveTo(sx, z.y + 6); ctx.lineTo(sx + z.w * 0.3, z.y - 4); ctx.lineTo(sx + z.w * 0.55, z.y + 10);
  ctx.lineTo(sx + z.w, z.y + 2); ctx.lineTo(sx + z.w * 0.72, z.y + z.h * 0.55); ctx.lineTo(sx + z.w * 0.45, z.y + z.h);
  ctx.lineTo(sx + z.w * 0.22, z.y + z.h * 0.5); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const mx = sx + 10 + i * (z.w - 20) / 5, len = 22 + (i % 3) * 14;
    ctx.strokeStyle = 'rgba(120,255,190,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx, z.y + 8); ctx.lineTo(mx, z.y + 8 + len); ctx.stroke();
    ctx.fillStyle = `rgba(150,255,200,${0.6 + 0.3 * Math.sin(t * 3 + i)})`;
    ctx.beginPath(); ctx.arc(mx, z.y + 8 + len, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Deepsea ice wall (W6-ART3 sprite with code-drawn fallback).
function drawIceWall(ctx, game, z) {
  const w = z.wall;
  if (!w) return;
  const sx = Math.floor(w.x - game.camX);
  if (sx < -80 || sx > VIEW_WIDTH + 80) return;
  const img = game.assets?.images?.[z.opened ? 'art3_ice_wall_broken' : 'art3_ice_wall_full'];
  if (img) {
    const dw = Math.max(w.w + 22, 68);
    ctx.drawImage(img, sx - dw / 2, w.y, dw, w.h);
    return;
  }
  ctx.save();
  if (z.opened) {
    ctx.fillStyle = '#04101c';
    ctx.fillRect(sx - 18, w.y + 20, 36, w.h - 20);
    ctx.fillStyle = 'rgba(160,230,255,0.25)';
    ctx.fillRect(sx - 18, w.y + 20, 36, 6);
  } else {
    const g = ctx.createLinearGradient(sx - w.w / 2, w.y, sx + w.w / 2, w.y);
    g.addColorStop(0, '#bfeeff'); g.addColorStop(0.5, '#e8fbff'); g.addColorStop(1, '#7cc4e6');
    ctx.fillStyle = g; ctx.fillRect(sx - w.w / 2, w.y, w.w, w.h);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(sx - w.w / 2, w.y, w.w, w.h);
    ctx.beginPath(); ctx.moveTo(sx - 8, w.y + 10); ctx.lineTo(sx + 4, w.y + 60); ctx.lineTo(sx - 4, w.y + 110); ctx.stroke();
  }
  ctx.restore();
}
