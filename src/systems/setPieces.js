// Wave 6-M5 S1: scripted set-pieces (paradrop / goat transport truck) + stage event log.
import { VIEW_WIDTH, GROUND_Y } from '../level.js';

const TRUCK_SPEED = 230;
const TRUCK_DOOR_OPEN = 0.5;
const TRUCK_DROP_GAP = 0.35;
const TRUCK_LINGER = 0.7;
const PARADROP_GAP = 0.25;
const WALL_GAP = 0.3;
const WALL_W = 84;
const WALL_H = 176;
const COLLAPSE_WARN_AT = 0.3;
const COLLAPSE_FALL_AT = 0.8;
const COLLAPSE_IMPACT_AT = 1.1;
const WRECK_FALL = 0.9;
const WRECK_SPAWN_AT = 1.3;
const WRECK_GAP = 0.35;
const TRUCK_REAR = 88; // rear door offset from truck.x (truck faces left)

export function logEvent(game, kind, id) {
  if (!game.eventLog) game.eventLog = [];
  game.eventLog.push({ t: Math.round((game.stageElapsedTime || 0) * 1000) / 1000, kind, id: id || '' });
}

export function initSetPieces(game, defs) {
  game.eventLog = [];
  game._segLogged = false;
  game.setPieces = (defs || []).map((d) => ({ ...d, state: 'idle' }));
}

export function skipSetPiecesBefore(game, x) {
  for (const sp of game.setPieces || []) {
    if (sp.state === 'idle' && sp.triggerX < x) sp.state = 'skipped';
  }
}

export function startSetPiece(game, sp) {
  if (!sp || sp.state === 'active') return false;
  sp.state = 'active';
  sp.t = 0;
  sp.spawned = 0;
  sp.nextAt = 0;
  logEvent(game, 'setpiece', sp.id);
  if (sp.type === 'paradrop') {
    const pb = { jetpack: ['JETPACK DROP!', '山羊火箭背包兵空降！'], bubble: ['DIVING BELL!', '山羊潜水钟下沉！'] }[sp.skin] || ['PARADROP!', '山羊伞兵从天而降！'];
    game.showBanner(pb[0], pb[1], '#ffd84d', 1.6);
    sp.cx = game.camX + VIEW_WIDTH * 0.55;
  } else if (sp.type === 'truck_drop') {
    const tb = { boat: ['GOAT LANDING CRAFT!', '山羊登陆艇靠岸！'], sub: ['GOAT SUBMARINE!', '山羊潜艇浮出！'], shuttle: ['GOAT SHUTTLE!', '山羊运兵飞船悬停放羊！'] }[sp.skin] || ['GOAT TRANSPORT!', '山羊运兵车增援！'];
    game.showBanner(tb[0], tb[1], '#ffd84d', 1.6);
    const stopX = sp.stopX ?? sp.triggerX + 380;
    sp.stopX = stopX;
    sp.truck = { x: Math.max(stopX + 300, game.camX + VIEW_WIDTH + 160), phase: 'drive', timer: 0, door: 0, bob: 0 };
  } else if (sp.type === 'wall_burst') {
    game.showBanner('BREAKTHROUGH!', sp.skin === 'hull' ? '山羊炸开舱壁冲出！' : sp.skin === 'coral' ? '山羊撞碎珊瑚墙！' : '山羊破墙而出！', '#ffb13b', 1.6);
    burstWall(game, sp);
  } else if (sp.type === 'collapse') {
    game.showBanner('GOATS UNDER THE ' + ({ bridge: 'BRIDGE!', mast: 'MAST!', antenna: 'ANTENNA!', coral: 'REEF!' }[sp.style] || 'TOWER!'), '一队山羊被堵在结构下面！', '#ffd84d', 1.6);
    sp.phase = 'warn';
    sp.w = sp.style === 'bridge' ? 240 : sp.style === 'coral' ? 140 : 110;
    const n = sp.count || 3;
    for (let i = 0; i < n; i++) {
      const gx = sp.x - sp.w * 0.32 + (n > 1 ? (i / (n - 1)) * sp.w * 0.64 : sp.w * 0.32);
      game._spawnEnemy({ type: typeAt(sp, i), x: gx, y: GROUND_Y, exactPos: true });
      const e = game.enemies[game.enemies.length - 1];
      e.facing = game.player.x < e.x ? -1 : 1;
      e.stunTimer = 1.8;
      e._crushSp = sp.id;
    }
    sp.spawned = n;
  } else if (sp.type === 'wreck') {
    game.showBanner(sp.skin === 'ufo' ? 'UFO DOWN!' : 'AIRSHIP DOWN!', sp.skin === 'ufo' ? '山羊飞碟坠毁！' : '山羊飞艇坠毁！', '#ff8a3a', 1.6);
    sp.phase = 'fall';
    sp.smokeAcc = 0;
    sp.ship = { x: sp.x + 520, y: -140, rot: 0.35 };
  } else {
    sp.state = 'done';
  }
  return true;
}

function typeAt(sp, i) {
  const types = sp.types && sp.types.length ? sp.types : ['rifle'];
  return types[i % types.length];
}

export function updateSetPieces(game, dt) {
  const list = game.setPieces;
  if (!list || !list.length) return;
  const bossOn = !!(game.boss && game.boss.active);
  for (const sp of list) {
    if (sp.state === 'idle') {
      if (!bossOn && game.player.x >= sp.triggerX) startSetPiece(game, sp);
      continue;
    }
    if (sp.chunks) stepChunks(sp, dt);
    if (sp.state !== 'active') continue;
    sp.t += dt;
    const count = sp.count || 3;
    if (sp.type === 'paradrop') {
      const spread = sp.spreadX ?? 360;
      while (sp.spawned < count && sp.t >= sp.nextAt) {
        const frac = count > 1 ? sp.spawned / (count - 1) : 0.5;
        // interleave so consecutive goats land apart from each other
        const k = (sp.spawned % 2 === 0 ? frac : 1 - frac);
        const x = sp.cx - spread / 2 + k * spread;
        game._spawnEnemy({ type: typeAt(sp, sp.spawned), x, y: -40, parachute: true, exactPos: true });
        game.enemies[game.enemies.length - 1].paraSkin = sp.skin || 'chute'; // W6-ART: default 'chute' -> sprite parachute (falls back to worldRenderer default if no art)
        sp.spawned++;
        sp.nextAt += PARADROP_GAP;
      }
      if (sp.spawned >= count) sp.state = 'done';
    } else if (sp.type === 'truck_drop') {
      const tr = sp.truck;
      tr.bob += dt * 14;
      if (tr.phase === 'drive') {
        tr.x -= TRUCK_SPEED * dt;
        if (tr.x <= sp.stopX) { tr.x = sp.stopX; tr.phase = 'open'; tr.timer = 0; }
      } else if (tr.phase === 'open') {
        tr.timer += dt;
        tr.door = Math.min(1, tr.timer / TRUCK_DOOR_OPEN);
        if (tr.timer >= TRUCK_DOOR_OPEN) { tr.phase = 'unload'; tr.timer = 0; sp.nextAt = 0; }
      } else if (tr.phase === 'unload') {
        tr.timer += dt;
        while (sp.spawned < count && tr.timer >= sp.nextAt) {
          game._spawnEnemy({ type: typeAt(sp, sp.spawned), x: tr.x + TRUCK_REAR + 14, y: GROUND_Y, exactPos: true });
          sp.spawned++;
          sp.nextAt += TRUCK_DROP_GAP;
        }
        if (sp.spawned >= count && tr.timer >= sp.nextAt - TRUCK_DROP_GAP + TRUCK_LINGER) {
          tr.phase = 'leave'; tr.timer = 0;
        }
      } else if (tr.phase === 'leave') {
        tr.door = Math.max(0, tr.door - dt * 2);
        tr.x += TRUCK_SPEED * dt;
        if (tr.x > game.camX + VIEW_WIDTH + 260) { sp.truck = null; sp.state = 'done'; }
      }
    } else if (sp.type === 'wall_burst') {
      const dir = dirToPlayer(game, sp.wallX);
      while (sp.spawned < count && sp.t >= sp.nextAt) {
        game._spawnEnemy({ type: typeAt(sp, sp.spawned), x: sp.wallX, y: GROUND_Y, exactPos: true });
        const e = game.enemies[game.enemies.length - 1];
        e.facing = dir;
        e.knockVx = dir * 320;
        e.enterTimer = Math.max(e.enterTimer || 0, 0.3);
        game.particles.spawnDust(sp.wallX, GROUND_Y, 4);
        sp.spawned++;
        sp.nextAt += WALL_GAP;
      }
      if (sp.spawned >= count) sp.state = 'done';
    } else if (sp.type === 'collapse') {
      updateCollapse(game, sp, dt);
    } else if (sp.type === 'wreck') {
      updateWreck(game, sp, dt, count);
    }
  }
}

export function describeSetPieces(game) {
  return (game.setPieces || []).map((sp) => ({
    id: sp.id, type: sp.type, triggerX: sp.triggerX, state: sp.state,
    count: sp.count || 0, dropped: sp.spawned || 0,
    truckPhase: sp.truck ? sp.truck.phase : null,
    phase: sp.phase || null, crushed: sp.crushed || 0, platformsAdded: sp.plats ? sp.plats.length : 0,
  }));
}

// W6-ART: sprite lookup (module-level game ref set each frame so draw helpers stay signature-compatible)
let _game = null;
function spr(key) {
  const img = _game && _game.assets && _game.assets.images && _game.assets.images[key];
  return img && img.complete && img.naturalWidth ? img : null;
}
const frame8 = () => Math.floor(performance.now() / 125) % 2;
// draw sprite (all art2 vehicles face LEFT): width w, left edge x, bottom y
function drawSpr(ctx, img, x, bottom, w) {
  const h = w * img.naturalHeight / img.naturalWidth;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, bottom - h, w, h);
  ctx.imageSmoothingEnabled = sm;
}

// stretch sprite into box (x, bottom, w, h)
function drawSprBox(ctx, img, x, bottom, w, h) {
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, x, bottom - h, w, h);
  ctx.imageSmoothingEnabled = sm;
}

export function renderSetPieces(game, ctx) {
  _game = game;
  for (const sp of game.setPieces || []) {
    if (sp.state === 'active' && sp.truck) drawTruck(ctx, sp.truck, game.camX, sp.skin);
    else if (sp.type === 'wall_burst') drawWall(ctx, sp, game.camX);
    else if (sp.type === 'collapse') drawCollapse(ctx, sp, game.camX);
    else if (sp.type === 'wreck') drawWreck(ctx, sp, game.camX);
  }
}

// Goat transport truck: boxy olive cab/cargo, horn ornaments, faces LEFT, rear door on the right.
function drawTruck(ctx, tr, camX, skin) {
  const sx = Math.round(tr.x - camX);
  if (sx < -200 || sx > VIEW_WIDTH + 200) return;
  const gy = GROUND_Y;
  const moving = tr.phase === 'drive' || tr.phase === 'leave';
  const bob = moving ? Math.sin(tr.bob) * 1.5 : 0;
  ctx.save();
  ctx.translate(sx, gy + bob);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2 - bob, 110, 9, 0, 0, Math.PI * 2); ctx.fill();
  if (skin === 'boat' || skin === 'sub' || skin === 'shuttle') {
    ({ boat: drawBoat, sub: drawSub, shuttle: drawShuttle })[skin](ctx, tr);
    ctx.restore();
    return;
  }
  const tImg = spr(`art2_troop_truck_${moving ? frame8() : 0}`);
  if (tImg) {
    drawSpr(ctx, tImg, -108, 4, 205);
    const open2 = tr.door;
    if (open2 > 0.02) {
      ctx.save(); ctx.translate(88, -28); ctx.rotate(open2 * (Math.PI / 2.4));
      ctx.fillStyle = '#3d4a25'; ctx.fillRect(-4, -84, 8, 84); ctx.restore();
    }
    ctx.restore();
    return;
  }
  // cargo box
  ctx.fillStyle = '#5c6b3a'; ctx.fillRect(-30, -112, 118, 84);
  ctx.fillStyle = '#46532c'; ctx.fillRect(-30, -112, 118, 8);
  ctx.fillStyle = '#6f7f47';
  for (let i = 0; i < 4; i++) ctx.fillRect(-22 + i * 28, -98, 20, 60);
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-30, -40, 118, 6);
  // goat emblem on box: head + horns
  ctx.fillStyle = '#f2ead0';
  ctx.beginPath(); ctx.arc(28, -72, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -84);  ctx.quadraticCurveTo(6, -102, 14, -108); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, -84); ctx.quadraticCurveTo(50, -102, 42, -108); ctx.stroke();
  ctx.fillStyle = '#2a2a1e';
  ctx.fillRect(22, -76, 4, 4); ctx.fillRect(31, -76, 4, 4);
  // cab
  ctx.fillStyle = '#4a5a2e'; ctx.fillRect(-96, -82, 64, 54);
  ctx.fillStyle = '#4a5a2e';
  ctx.beginPath(); ctx.moveTo(-96, -82); ctx.lineTo(-84, -104); ctx.lineTo(-34, -104); ctx.lineTo(-34, -82); ctx.fill();
  ctx.fillStyle = '#9fd4e6'; ctx.fillRect(-88, -98, 44, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-84, -96, 10, 18);
  // roof horns
  ctx.strokeStyle = '#d8c58a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-76, -104); ctx.quadraticCurveTo(-92, -120, -82, -134); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-50, -104); ctx.quadraticCurveTo(-34, -120, -44, -134); ctx.stroke();
  // bumper + headlight
  ctx.fillStyle = '#2d2d28'; ctx.fillRect(-104, -38, 14, 12);
  ctx.fillStyle = '#ffe98a'; ctx.fillRect(-98, -62, 8, 10);
  // chassis
  ctx.fillStyle = '#2d2d28'; ctx.fillRect(-100, -28, 192, 10);
  // wheels
  for (const wx of [-62, 20, 62]) {
    ctx.fillStyle = '#16161a'; ctx.beginPath(); ctx.arc(wx, -12, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8c8c92'; ctx.beginPath(); ctx.arc(wx, -12, 7, 0, Math.PI * 2); ctx.fill();
  }
  // rear door: hinged at bottom edge, swings down into a ramp
  const open = tr.door;
  ctx.save();
  ctx.translate(88, -28);
  ctx.rotate(open * (Math.PI / 2.4));
  ctx.fillStyle = '#3d4a25';
  ctx.fillRect(-4, -84, 8, 84);
  ctx.restore();
  if (open > 0.2) {
    ctx.fillStyle = '#1b1b14'; ctx.fillRect(80, -108, 8, 78);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- shared helpers (S2)
function dirToPlayer(game, x) { return game.player.x < x ? -1 : 1; }

function addPlatforms(game, sp, defs) {
  // game.platforms is a per-stage copy (see resetWorld), so pushing here resets on stage reload
  sp.plats = defs.map((d) => ({ style: 'wood', noDraw: true, ...d }));
  for (const p of sp.plats) game.platforms.push(p);
}

function stepChunks(sp, dt) {
  for (const c of sp.chunks) {
    if (c.rest) continue;
    c.vy += 1500 * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    if (c.y >= GROUND_Y - c.s * 0.4) { c.y = GROUND_Y - c.s * 0.4; c.rest = true; }
  }
}

function drawChunks(ctx, sp, camX, cols) {
  const skin = sp.skin;
  const dKeys = skin === 'hull' ? ['m9_debris_ocean_0', 'm9_debris_ocean_1']
    : skin === 'coral' ? ['m9_debris_deepsea_0', 'm9_debris_deepsea_1']
    : ['m9_debris_valley_0', 'm9_debris_valley_1', 'fxFXDEBRIS_01', 'fxFXDEBRIS_02'];
  const dImgs = dKeys.map((k) => spr(k)).filter(Boolean);
  for (const c of sp.chunks || []) {
    ctx.save();
    ctx.translate(Math.round(c.x - camX), Math.round(c.y));
    ctx.rotate(c.rot);
    if (dImgs.length > 0) {
      const di = dImgs[c.k % dImgs.length];
      const sz = Math.max(14, c.s * 1.45);
      ctx.drawImage(di, -sz / 2, -sz / 2, sz, sz);
    } else {
      ctx.fillStyle = cols[c.k % cols.length];
      ctx.fillRect(-c.s * 0.6, -c.s * 0.4, c.s * 1.2, c.s * 0.8);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
      ctx.strokeRect(-c.s * 0.6, -c.s * 0.4, c.s * 1.2, c.s * 0.8);
    }
    ctx.restore();
  }
}

function drawBurnFlame(ctx, x, y, w, h, t, phase = 0) {
  const idx = Math.floor(t * 12 + phase) % 4;
  const fImg = spr(`vfx3_fusion_${idx}`) || spr(`fxFXS_0${idx + 1}`);
  if (fImg) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.88;
    ctx.drawImage(fImg, x - w / 2, y - h, w, h);
    ctx.restore();
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- wall_burst
const BRICK_COLS = ['#9a5a3c', '#85482e', '#b06b48', '#7a3f29'];
const HULL_COLS = ['#6b7886', '#5d6a78', '#7a8795', '#525e6b'];
const CORAL_COLS = ['#d9617a', '#c24b66', '#e8896a', '#a53c5a'];
function wallCols(skin) { return skin === 'hull' ? HULL_COLS : skin === 'coral' ? CORAL_COLS : BRICK_COLS; }

function burstWall(game, sp) {
  const x = sp.wallX;
  sp.chunks = [];
  const dir = dirToPlayer(game, x);
  for (let i = 0; i < 18; i++) {
    sp.chunks.push({
      x: x + (game.nextFxRandom() - 0.5) * WALL_W, y: GROUND_Y - 20 - game.nextFxRandom() * (WALL_H - 30),
      vx: dir * (80 + game.nextFxRandom() * 380) + (game.nextFxRandom() - 0.5) * 140, vy: -200 - game.nextFxRandom() * 420,
      rot: game.nextFxRandom() * 6, vr: (game.nextFxRandom() - 0.5) * 14, s: 12 + game.nextFxRandom() * 14, k: i, rest: false,
    });
  }
  game.hitStop = Math.max(game.hitStop || 0, 0.05);
  game.shake = Math.max(game.shake || 0, 9);
  game.particles.spawnExplosion(x, GROUND_Y - 70, 0.9);
  for (let k = 0; k < 2; k++) game.particles.spawnWoodSplinters(x + (k - 0.5) * 30, GROUND_Y - 50 - k * 50);
  game.particles.spawnDust(x, GROUND_Y, 16, '#c9b49a');
  game.audio.playCrateSmash();
}

function drawWall(ctx, sp, camX) {
  const cols = wallCols(sp.skin);
  const sx = Math.round(sp.wallX - camX);
  if (sx < -200 || sx > VIEW_WIDTH + 200) return;
  const broken = sp.state !== 'idle';
  ctx.save();
  ctx.translate(sx, GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 2, WALL_W * 0.8, 8, 0, 0, Math.PI * 2); ctx.fill();
  const wallKey = sp.skin === 'hull' ? 'hull' : sp.skin === 'coral' ? 'coral' : null; // null = brick
  const wFull = spr(wallKey ? `art2_wall_${wallKey}_full` : 'art2_wall_full');
  if (wFull && !broken) {
    drawSprBox(ctx, wFull, -WALL_W / 2, 0, WALL_W, WALL_H);
  } else if (!broken) {
    const x0 = -WALL_W / 2;
    ctx.fillStyle = sp.skin === 'hull' ? '#3a4450' : sp.skin === 'coral' ? '#7a2a48' : '#6a3a28'; ctx.fillRect(x0 - 4, -WALL_H, WALL_W + 8, 12);
    if (sp.skin === 'hull') { ctx.fillStyle = '#e8c23a'; for (let k = 0; k < 6; k++) ctx.fillRect(x0 + 2 + k * 14, -WALL_H + 3, 8, 6); }
    for (let r = 0; r < 9; r++) {
      const y = -WALL_H + 12 + r * 18;
      for (let c = 0; c < 3; c++) {
        const off = r % 2 ? 14 : 0;
        const bx = x0 + c * 28 - off;
        const w = 28;
        const cx0 = Math.max(bx, x0), cx1 = Math.min(bx + w, x0 + WALL_W);
        if (cx1 <= cx0) continue;
        ctx.fillStyle = cols[(r * 3 + c) % 4];
        if (sp.skin === 'coral') {
          ctx.beginPath(); ctx.ellipse((cx0 + cx1) / 2, y + 8.5, (cx1 - cx0) / 2, 9, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillRect(cx0, y, cx1 - cx0 - 1, 17);
          if (sp.skin === 'hull') { ctx.fillStyle = '#c4ccd6'; ctx.fillRect(cx0 + 2, y + 2, 2, 2); ctx.fillRect(cx1 - 5, y + 2, 2, 2); ctx.fillRect(cx0 + 2, y + 13, 2, 2); ctx.fillRect(cx1 - 5, y + 13, 2, 2); }
        }
      }
    }
    // cracks hint it is about to give way + painted goat head
    ctx.strokeStyle = 'rgba(30,15,10,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, -120); ctx.lineTo(2, -98); ctx.lineTo(-4, -80); ctx.lineTo(6, -60); ctx.stroke();
    ctx.fillStyle = '#f2ead0';
    ctx.beginPath(); ctx.arc(0, -150, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, -156); ctx.quadraticCurveTo(-14, -170, -8, -174); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -156); ctx.quadraticCurveTo(14, -170, 8, -174); ctx.stroke();
  } else if (spr(wallKey ? `art2_wall_${wallKey}_cracked` : 'art2_wall_cracked') && spr('art2_rubble')) {
    // damaged wall stumps (cracked sprite clipped to the same stump boxes) + rubble sprite heap
    const wc = spr(wallKey ? `art2_wall_${wallKey}_cracked` : 'art2_wall_cracked');
    for (const [bx, h] of [[-WALL_W / 2 - 4, 58], [WALL_W / 2 - 18, 40]]) {
      ctx.save(); ctx.beginPath(); ctx.rect(bx, -h, 22, h); ctx.clip();
      drawSprBox(ctx, wc, -WALL_W / 2, 0, WALL_W, WALL_H);
      ctx.restore();
    }
    drawSprBox(ctx, spr('art2_rubble'), -48, 0, 96, 40);
  } else {
    // rubble pile + jagged wall stumps at both sides of the hole (non-blocking decoration)
    const stumps = [[-WALL_W / 2 - 4, 58], [WALL_W / 2 - 18, 40]];
    for (const [bx, h] of stumps) {
      for (let r = 0; r < Math.ceil(h / 18); r++) {
        ctx.fillStyle = cols[r % 4]; ctx.fillRect(bx, -(r + 1) * 18, 22, 17);
      }
    }
    const pile = [[-30, 10, 18], [-12, 14, 22], [8, 8, 16], [26, 12, 20], [-4, 26, 14], [40, 8, 12], [-46, 8, 14]];
    pile.forEach(([px, py, s], i) => { ctx.fillStyle = cols[i % 4]; ctx.fillRect(px - s / 2, -py - s * 0.3, s, s * 0.7); });
  }
  ctx.restore();
  drawChunks(ctx, sp, camX, wallCols(sp.skin));
}

// ---------------------------------------------------------------- collapse
function crushGoats(game, sp) {
  let n = 0;
  for (const e of game.enemies.slice()) {
    if (e._crushSp !== sp.id) continue;
    game._damageEnemy(e, 9999, 0, true, 'crush');
    n++;
  }
  sp.crushed = n;
  if (n > 0) game.addScore(n * 200, sp.x, GROUND_Y - 150, `CRUSH! +${n * 200}`, '#ffb13b');
}

function updateCollapse(game, sp, dt) {
  if (sp.phase === 'warn') {
    if (sp.t >= COLLAPSE_WARN_AT && game.nextFxRandom() < 0.5) {
      game.particles.spawnDust(sp.x + (game.nextFxRandom() - 0.5) * sp.w, GROUND_Y - 120 + game.nextFxRandom() * 40, 1, '#cbb894');
    }
    if (sp.t >= COLLAPSE_FALL_AT) { sp.phase = 'fall'; game.audio.playTimber(); }
  } else if (sp.phase === 'fall') {
    if (sp.t >= COLLAPSE_IMPACT_AT) {
      sp.phase = 'rubble';
      game.hitStop = Math.max(game.hitStop || 0, 0.06);
      game.shake = Math.max(game.shake || 0, 14);
      game.particles.spawnDust(sp.x, GROUND_Y, 20, '#cbb894');
      for (let k = 0; k < 4; k++) game.particles.spawnWoodSplinters(sp.x + (k - 1.5) * sp.w * 0.25, GROUND_Y - 30 - (k % 2) * 25);
      game.audio.playCrateSmash();
      crushGoats(game, sp);
      addPlatforms(game, sp, [{ x: sp.x - sp.w / 2, y: GROUND_Y - 40, w: sp.w, style: 'wood' }]);
      sp.state = 'done';
    }
  }
}

// W6-ART: standing-structure sprite per style -> [sprite key, box w, box h] (box bottom = ground, centred on sp.x)
const STAND_SPR = {
  tower: ['art2_stand_ruin', 190, 225], bridge: ['art2_stand_bridge', 290, 200],
  mast: ['art2_stand_mast', 160, 235], antenna: ['art2_stand_antenna', 190, 240], coral: ['art2_stand_coral', 195, 215],
};
function drawStandingSprite(ctx, sp) {
  const def = STAND_SPR[sp.style] || STAND_SPR.tower;
  const key = (!STAND_SPR[sp.style] || sp.style === 'tower') && typeof sp.id === 'string' && sp.id.startsWith('c_') ? 'art2_stand_scrap' : def[0];
  const img = spr(key);
  if (!img) return false;
  drawSprBox(ctx, img, -def[1] / 2, 0, def[1], def[2]);
  return true;
}

function drawStanding(ctx, sp) {
  const w = sp.w;
  if (drawStandingSprite(ctx, sp)) return;
  ctx.fillStyle = '#5a3d22';
  if (sp.style === 'mast' || sp.style === 'antenna' || sp.style === 'coral') {
    drawStandingSkin(ctx, sp);
  } else if (sp.style === 'bridge') {
    const top = -150;
    for (const px of [-w / 2 + 14, 0 - 7, w / 2 - 28]) { ctx.fillRect(px, top + 20, 14, -top - 20); }
    ctx.fillStyle = '#7a5530'; ctx.fillRect(-w / 2, top, w, 22);
    ctx.fillStyle = '#4a3019';
    for (let i = 0; i < 10; i++) ctx.fillRect(-w / 2 + 4 + i * (w / 10), top + 2, 3, 18);
    ctx.fillStyle = '#7a5530';
    ctx.fillRect(-w / 2, top - 34, 6, 34); ctx.fillRect(w / 2 - 6, top - 34, 6, 34); ctx.fillRect(-w / 2, top - 34, w, 6);
  } else {
    const top = -172;
    for (const px of [-w / 2 + 4, w / 2 - 16]) ctx.fillRect(px, top + 56, 12, -top - 56);
    ctx.fillStyle = '#4a3019';
    ctx.save(); ctx.translate(0, top + 56); ctx.rotate(0.8); ctx.fillRect(-4, 0, 8, 96); ctx.restore();
    ctx.fillStyle = '#7a5530'; ctx.fillRect(-w / 2 - 8, top + 30, w + 16, 26);
    ctx.fillStyle = '#6a4727'; ctx.fillRect(-w / 2, top - 20, w, 52);
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(-18, top - 8, 36, 22);
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 12, top - 20); ctx.lineTo(0, top - 56); ctx.lineTo(w / 2 + 12, top - 20); ctx.fill();
    ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, top - 54); ctx.quadraticCurveTo(-18, top - 70, -10, top - 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, top - 54); ctx.quadraticCurveTo(18, top - 70, 10, top - 80); ctx.stroke();
  }
}

function drawCollapse(ctx, sp, camX) {
  if (!sp.phase) return;
  const sx = Math.round(sp.x - camX);
  if (sx < -300 || sx > VIEW_WIDTH + 300) return;
  ctx.save();
  ctx.translate(sx, GROUND_Y);
  if (sp.phase === 'warn') {
    ctx.globalAlpha = Math.min(1, sp.t / 0.25);
    const sh = sp.t >= COLLAPSE_WARN_AT ? (sp.t - COLLAPSE_WARN_AT) / (COLLAPSE_FALL_AT - COLLAPSE_WARN_AT) : 0;
    ctx.translate(Math.sin(sp.t * 70) * 3 * sh, 0);
    ctx.rotate(Math.sin(sp.t * 55) * 0.02 * sh);
    drawStanding(ctx, sp);
  } else if (sp.phase === 'fall') {
    const u = Math.min(1, (sp.t - COLLAPSE_FALL_AT) / (COLLAPSE_IMPACT_AT - COLLAPSE_FALL_AT));
    ctx.rotate((sp.style === 'bridge' ? 0.05 : 0.12) * u);
    ctx.scale(1, 1 - 0.78 * u * u);
    drawStanding(ctx, sp);
  } else {
    drawRubble(ctx, sp);
  }
  ctx.restore();
}

function drawRubble(ctx, sp) {
  const w = sp.w;
  const pal = RUBBLE_PAL[sp.style] || RUBBLE_PAL.tower;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 2, w * 0.62, 8, 0, 0, Math.PI * 2); ctx.fill();
  const rImg = spr('art2_rubble');
  if (rImg) { drawSprBox(ctx, rImg, -w / 2, 0, w, 44); return; }
  // low heap of broken planks (top surface at GROUND_Y - 40 matches the platform)
  ctx.fillStyle = pal.base; ctx.fillRect(-w / 2, -26, w, 26);
  const cols = pal.cols;
  for (let i = 0; i < 7; i++) {
    const px = -w / 2 + (i + 0.5) * (w / 7);
    ctx.fillStyle = cols[i % 3]; ctx.fillRect(px - w / 14 - 2, -40 + (i % 2) * 6, w / 7 + 4, 14);
  }
  ctx.save(); ctx.translate(-w * 0.18, -34); ctx.rotate(-0.35); ctx.fillStyle = pal.cols[2]; ctx.fillRect(-w * 0.2, -4, w * 0.4, 8); ctx.restore();
  ctx.save(); ctx.translate(w * 0.22, -38); ctx.rotate(0.5); ctx.fillStyle = pal.base; ctx.fillRect(-w * 0.16, -4, w * 0.32, 8); ctx.restore();
  ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.05, -42); ctx.quadraticCurveTo(w * 0.1, -58, w * 0.04, -64); ctx.stroke();
}

// ---------------------------------------------------------------- wreck
function updateWreck(game, sp, dt, count) {
  if (sp.phase === 'fall') {
    const u = Math.min(1, sp.t / WRECK_FALL);
    const sh = sp.ship;
    sh.x = sp.x + 520 * (1 - u);
    sh.y = -140 + (GROUND_Y - 60 + 140) * u * u;
    sh.rot = 0.35 + 0.35 * u;
    sp.smokeAcc += dt;
    while (sp.smokeAcc > 0.05) {
      sp.smokeAcc -= 0.05;
      game.particles.spawnDust(sh.x + 60, sh.y - 10, 1, '#444');
    }
    if (u >= 1) {
      sp.phase = 'wreck';
      sp.ship = null;
      game.hitStop = Math.max(game.hitStop || 0, 0.07);
      game.shake = Math.max(game.shake || 0, 18);
      game.particles.spawnExplosion(sp.x, GROUND_Y - 50, 1.6);
      game.particles.spawnDust(sp.x, GROUND_Y, 22, '#5a5a5a');
      for (let k = 0; k < 3; k++) game.particles.spawnWoodSplinters(sp.x + (k - 1) * 50, GROUND_Y - 60);
      game.audio.playCrateSmash();
      addPlatforms(game, sp, [
        { x: sp.x - 90, y: GROUND_Y - 70, w: 180, style: 'stone' },
        { x: sp.x - 150, y: GROUND_Y - 34, w: 60, style: 'stone' },
      ]);
      sp.nextAt = WRECK_SPAWN_AT;
    }
    return;
  }
  if (sp.phase === 'wreck') {
    if (game.nextFxRandom() < dt * 4) game.particles.spawnDust(sp.x + 40 + game.nextFxRandom() * 40, GROUND_Y - 80, 1, '#333');
    const dir = dirToPlayer(game, sp.x);
    while (sp.spawned < count && sp.t >= sp.nextAt) {
      game._spawnEnemy({ type: typeAt(sp, sp.spawned), x: sp.x + 110, y: GROUND_Y, exactPos: true });
      const e = game.enemies[game.enemies.length - 1];
      e.facing = dir;
      sp.spawned++;
      sp.nextAt += WRECK_GAP;
    }
    if (sp.spawned >= count) sp.state = 'done';
  }
}

function drawShip(ctx, burning, skin) {
  if (skin === 'ufo') { drawUfo(ctx, burning); return; }
  const shImg = spr('art2_airship'); // 山羊飞艇（原误用帆船图 art2_ship）
  if (shImg) {
    drawSpr(ctx, shImg, -115, 42, 230);
    if (burning) {
      const t = performance.now() / 1000;
      if (!drawBurnFlame(ctx, 64, -46, 56, 68, t, 0)) {
        ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(40, -60); ctx.lineTo(70, -110); ctx.lineTo(80, -50); ctx.fill();
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(50, -56); ctx.lineTo(68, -90); ctx.lineTo(72, -54); ctx.fill();
      }
    }
    return;
  }
  // goat airship facing left: olive envelope, wooden gondola, horned prow
  ctx.fillStyle = '#4f5d30';
  ctx.beginPath(); ctx.ellipse(0, -34, 112, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d4a25'; ctx.fillRect(-100, -30, 200, 6);
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-60, -48, 120, 5);
  ctx.fillStyle = '#6a3a28'; ctx.fillRect(-72, 8, 144, 34);
  ctx.fillStyle = '#4a2a1c'; ctx.fillRect(-72, 8, 144, 7);
  ctx.fillStyle = '#9fd4e6'; for (let i = 0; i < 4; i++) ctx.fillRect(-56 + i * 32, 20, 18, 12);
  ctx.strokeStyle = '#2d2d28'; ctx.lineWidth = 3;
  for (const px of [-50, -10, 30]) { ctx.beginPath(); ctx.moveTo(px, -4); ctx.lineTo(px, 8); ctx.stroke(); }
  ctx.fillStyle = '#2d2d28'; ctx.fillRect(66, 14, 16, 20);
  ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-74, 10); ctx.quadraticCurveTo(-96, -2, -88, -22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-66, 8); ctx.quadraticCurveTo(-82, -8, -72, -22); ctx.stroke();
  if (burning) {
    ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(40, -60); ctx.lineTo(70, -110); ctx.lineTo(80, -50); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(50, -56); ctx.lineTo(68, -90); ctx.lineTo(72, -54); ctx.fill();
  }
}

function drawWreck(ctx, sp, camX) {
  if (sp.phase === 'fall' && sp.ship) {
    const sx = Math.round(sp.ship.x - camX);
    if (sx < -300 || sx > VIEW_WIDTH + 300) return;
    ctx.save();
    ctx.translate(sx, Math.round(sp.ship.y));
    ctx.rotate(sp.ship.rot);
    drawShip(ctx, true, sp.skin);
    ctx.restore();
    return;
  }
  if (sp.phase !== 'wreck') return;
  const sx = Math.round(sp.x - camX);
  if (sx < -300 || sx > VIEW_WIDTH + 300) return;
  const t = performance.now() / 1000;
  ctx.save();
  ctx.translate(sx, GROUND_Y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 130, 9, 0, 0, Math.PI * 2); ctx.fill();
  if (sp.skin === 'ufo') { drawUfoWreck(ctx, t); ctx.restore(); return; }
  const wImg = spr('art2_airship_wreck');
  if (wImg) {
    drawSpr(ctx, wImg, -110, 0, 220);
    for (let i = 0; i < 3; i++) {
      const fx = -50 + i * 45, fl = 14 + Math.sin(t * 12 + i * 2) * 6;
      if (!drawBurnFlame(ctx, fx, -64, 34, 28 + fl, t, i * 1.7)) {
        ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, -70); ctx.lineTo(fx, -70 - fl - 10); ctx.lineTo(fx + 9, -70); ctx.fill();
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 4, -70); ctx.lineTo(fx, -70 - fl); ctx.lineTo(fx + 4, -70); ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  // deflated envelope draped behind the hull
  ctx.fillStyle = '#3d4a25';
  ctx.beginPath(); ctx.moveTo(-170, 0); ctx.quadraticCurveTo(-150, -40, -100, -50); ctx.lineTo(-60, -40); ctx.lineTo(-60, 0); ctx.fill();
  // hull lying at a slant, top deck at GROUND_Y - 70
  ctx.fillStyle = '#6a3a28'; ctx.fillRect(-90, -62, 180, 62);
  ctx.fillStyle = '#4a2a1c'; ctx.fillRect(-90, -70, 180, 10);
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath(); ctx.moveTo(-30, -62); ctx.lineTo(-10, -40); ctx.lineTo(-24, -20); ctx.lineTo(0, 0); ctx.lineTo(-40, 0); ctx.fill();
  ctx.fillStyle = '#9fd4e6'; ctx.fillRect(30, -44, 18, 12); ctx.fillRect(58, -44, 18, 12);
  // broken step (second platform)
  ctx.fillStyle = '#7a7a82'; ctx.fillRect(-150, -34, 60, 34);
  ctx.fillStyle = '#9a9aa2'; ctx.fillRect(-150, -34, 60, 6);
  // horns
  ctx.strokeStyle = '#f2ead0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(60, -70); ctx.quadraticCurveTo(80, -92, 68, -112); ctx.stroke();
  // flames and smoke
  for (let i = 0; i < 3; i++) {
    const fx = -50 + i * 45, fl = 14 + Math.sin(t * 12 + i * 2) * 6;
    ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, -70); ctx.lineTo(fx, -70 - fl - 10); ctx.lineTo(fx + 9, -70); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 4, -70); ctx.lineTo(fx, -70 - fl); ctx.lineTo(fx + 4, -70); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- S3b skins (all procedural, original goat motifs)
function goatHorns(ctx, x, y, s, col) {
  ctx.strokeStyle = col || '#f2ead0'; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 6 * s, y); ctx.quadraticCurveTo(x - 20 * s, y - 16 * s, x - 12 * s, y - 30 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6 * s, y); ctx.quadraticCurveTo(x + 20 * s, y - 16 * s, x + 12 * s, y - 30 * s); ctx.stroke();
}

function goatEmblem(ctx, x, y, r) {
  ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  goatHorns(ctx, x, y - r * 0.7, r / 15, '#f2ead0');
  ctx.fillStyle = '#2a2a1e'; ctx.fillRect(x - r * 0.5, y - r * 0.2, r * 0.25, r * 0.25); ctx.fillRect(x + r * 0.25, y - r * 0.2, r * 0.25, r * 0.25);
}

// Landing craft: bow on the left, rear ramp on the right (hinged at deck edge x=92).
function drawBoat(ctx, tr) {
  const t = tr.bob;
  const bImg = spr('art2_boat');
  if (bImg) {
    drawSpr(ctx, bImg, -112, -2, 218);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-90 + i * 48 + Math.sin(t + i) * 4, -2, 22, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    if (tr.door > 0.02) {
      ctx.save(); ctx.translate(92, -40); ctx.rotate(tr.door * (Math.PI / 2.8));
      ctx.fillStyle = '#34424e'; ctx.fillRect(-3, 0, 8, 62); ctx.restore();
    }
    return;
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-90 + i * 48 + Math.sin(t + i) * 4, -2, 22, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#4b5d6b';
  ctx.beginPath(); ctx.moveTo(-112, -42); ctx.lineTo(-84, -4); ctx.lineTo(88, -4); ctx.lineTo(96, -42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-106, -42, 202, 6);
  ctx.fillStyle = '#34424e'; ctx.fillRect(-92, -22, 176, 6);
  ctx.fillStyle = '#d8dee4'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-70 + i * 28, -29, 6, 0, Math.PI * 2); ctx.fill(); }
  // wheelhouse with goat emblem
  ctx.fillStyle = '#6c7f8d'; ctx.fillRect(-56, -92, 74, 50);
  ctx.fillStyle = '#3d4a56'; ctx.fillRect(-62, -98, 86, 8);
  ctx.fillStyle = '#9fd4e6'; ctx.fillRect(-48, -84, 22, 18); ctx.fillRect(-20, -84, 22, 18);
  goatEmblem(ctx, -19, -118, 14);
  // rear ramp
  ctx.save(); ctx.translate(92, -40); ctx.rotate(tr.door * (Math.PI / 2.8));
  ctx.fillStyle = '#34424e'; ctx.fillRect(-3, 0, 8, 62); ctx.restore();
}

function drawSub(ctx, tr) {
  const t = tr.bob;
  const open = tr.door;
  const sImg = spr('art2_sub');
  if (sImg) {
    drawSpr(ctx, sImg, -108, -14, 218);
    if (open > 0.02) {
      ctx.save(); ctx.translate(70, -84); ctx.rotate(-open * 1.2);
      ctx.fillStyle = '#3c6254'; ctx.fillRect(0, -5, 34, 8); ctx.restore();
    }
    ctx.fillStyle = 'rgba(220,245,255,0.7)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(118 + ((t * 8 + i * 9) % 30), -60 - ((t * 11 + i * 17) % 40), 3 + (i % 2), 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  ctx.fillStyle = '#4e7a6a';
  ctx.beginPath(); ctx.ellipse(0, -52, 104, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c6254'; ctx.beginPath(); ctx.ellipse(0, -36, 98, 16, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-90, -54, 180, 4);
  // conning tower, periscope, horns
  ctx.fillStyle = '#5a8a78'; ctx.fillRect(-26, -112, 54, 34);
  ctx.fillStyle = '#3c6254'; ctx.fillRect(-30, -116, 62, 8);
  ctx.fillStyle = '#2d2d28'; ctx.fillRect(14, -140, 4, 28); ctx.fillRect(2, -142, 16, 4);
  goatHorns(ctx, -2, -116, 0.8, '#f2ead0');
  // portholes
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#d8c58a'; ctx.beginPath(); ctx.arc(-64 + i * 34, -52, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd4e6'; ctx.beginPath(); ctx.arc(-64 + i * 34, -52, 7, 0, Math.PI * 2); ctx.fill();
  }
  // propeller at the stern (right) + rear hatch
  ctx.fillStyle = '#2d2d28'; ctx.save(); ctx.translate(108, -52); ctx.rotate(t * 3);
  ctx.fillRect(-3, -20, 6, 40); ctx.restore();
  ctx.save(); ctx.translate(70, -84); ctx.rotate(-open * 1.2);
  ctx.fillStyle = '#3c6254'; ctx.fillRect(0, -5, 34, 8); ctx.restore();
  ctx.fillStyle = 'rgba(220,245,255,0.7)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(118 + ((t * 8 + i * 9) % 30), -60 - ((t * 11 + i * 17) % 40), 3 + (i % 2), 0, Math.PI * 2); ctx.fill(); }
}

// Troop shuttle hovering in the air; a light beam drops goats at x=+102.
function drawShuttle(ctx, tr) {
  const hy = -152 + Math.sin(tr.bob * 0.4) * 4;
  ctx.save(); ctx.translate(0, hy);
  if (tr.door > 0.02) {
    const g = ctx.createLinearGradient(0, 30, 0, -hy);
    g.addColorStop(0, 'rgba(255,240,150,' + 0.5 * tr.door + ')'); g.addColorStop(1, 'rgba(255,240,150,' + 0.08 * tr.door + ')');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(78, 30); ctx.lineTo(126, 30); ctx.lineTo(150, -hy); ctx.lineTo(54, -hy); ctx.closePath(); ctx.fill();
  }
  const uImg = spr(`art2_shuttle_${frame8()}`);
  if (uImg) {
    drawSpr(ctx, uImg, -108, 30, 205);
    ctx.restore();
    return;
  }
  ctx.fillStyle = '#8a8f9c';
  ctx.beginPath(); ctx.moveTo(-108, -4); ctx.lineTo(-70, -34); ctx.lineTo(90, -34); ctx.lineTo(110, -10); ctx.lineTo(96, 26); ctx.lineTo(-60, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-70, -6, 170, 5);
  ctx.fillStyle = '#6c717e'; ctx.fillRect(-60, 18, 150, 8);
  ctx.fillStyle = '#9fd4e6'; ctx.beginPath(); ctx.moveTo(-96, -4); ctx.lineTo(-66, -28); ctx.lineTo(-40, -28); ctx.lineTo(-40, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a5f6c'; ctx.beginPath(); ctx.moveTo(-10, -34); ctx.lineTo(30, -58); ctx.lineTo(60, -34); ctx.fill();
  goatEmblem(ctx, 22, -14, 11);
  goatHorns(ctx, -92, -4, 0.7, '#f2ead0');
  // open cargo hatch (underside)
  ctx.fillStyle = '#1b1b14'; ctx.fillRect(80, 24, 44 * tr.door, 5);
  // thrusters
  const fl = 14 + Math.sin(tr.bob * 3) * 5;
  for (const fx of [-40, 60]) {
    ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, 26); ctx.lineTo(fx, 26 + fl + 8); ctx.lineTo(fx + 9, 26); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 4, 26); ctx.lineTo(fx, 26 + fl); ctx.lineTo(fx + 4, 26); ctx.fill();
  }
  ctx.restore();
}

// Parachute replacement drawn behind a falling goat (sx, y = feet position).
export function drawParaSkin(ctx, skin, sx, y, t) {
  if (skin === 'chute') {
    // W6-ART: plain parachute sprite; _0 while falling, alternate with _1 (sway) near the ground
    const near = y > GROUND_Y - 200;
    const img = spr(near && Math.floor(t * 4) % 2 ? 'art2_parachute_1' : 'art2_parachute_0');
    if (!img) return false;
    ctx.save();
    ctx.strokeStyle = '#d9d2c3'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx - 10, y - 70); ctx.lineTo(sx - 24, y - 104); ctx.moveTo(sx + 10, y - 70); ctx.lineTo(sx + 24, y - 104); ctx.stroke();
    drawSprBox(ctx, img, sx - 48, y - 62, 96, 96);
    ctx.restore();
    return true;
  }
  if (skin === 'jetpack') {
    const jpImg = spr('art3_para_jetpack');
    ctx.save();
    if (jpImg) {
      const bob = Math.sin(t * 24) * 2;
      drawSprBox(ctx, jpImg, sx - 32, y - 16 + bob, 64, 64);
    } else {
      ctx.fillStyle = '#b8482e'; ctx.fillRect(sx - 20, y - 66, 12, 34); ctx.fillRect(sx + 8, y - 66, 12, 34);
      ctx.fillStyle = '#e8c23a'; ctx.fillRect(sx - 20, y - 54, 12, 4); ctx.fillRect(sx + 8, y - 54, 12, 4);
      ctx.fillStyle = '#2d2d28'; ctx.fillRect(sx - 22, y - 34, 16, 5); ctx.fillRect(sx + 6, y - 34, 16, 5);
      const fl = 16 + Math.sin(t * 40) * 5;
      for (const fx of [sx - 14, sx + 14]) {
        ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 6, y - 30); ctx.lineTo(fx, y - 30 + fl + 8); ctx.lineTo(fx + 6, y - 30); ctx.fill();
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 3, y - 30); ctx.lineTo(fx, y - 30 + fl); ctx.lineTo(fx + 3, y - 30); ctx.fill();
      }
    }
    ctx.restore();
    return true;
  }
  if (skin === 'bubble') {
    const bbImg = spr('art3_para_bubble');
    ctx.save();
    ctx.strokeStyle = '#8b7a42'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, y - 140); ctx.lineTo(sx, y - 116); ctx.stroke();
    if (bbImg) {
      drawSprBox(ctx, bbImg, sx - 48, y + 2, 96, 118);
    } else {
      ctx.fillStyle = 'rgba(160,220,240,0.22)'; ctx.beginPath(); ctx.arc(sx, y - 50, 44, Math.PI, 0); ctx.lineTo(sx + 44, y - 4); ctx.lineTo(sx - 44, y - 4); ctx.fill();
      ctx.fillStyle = '#b08d3a'; ctx.beginPath(); ctx.arc(sx, y - 50, 46, Math.PI, 0); ctx.arc(sx, y - 50, 38, 0, Math.PI, true); ctx.fill();
      ctx.fillStyle = '#8b6e2a'; ctx.fillRect(sx - 14, y - 128, 28, 8);
      ctx.fillStyle = '#d8c58a'; for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) ctx.fillRect(sx + Math.sin(a) * 42 - 2, y - 50 - Math.cos(a) * 42 - 2, 4, 4);
      goatHorns(ctx, sx, y - 120, 0.7, '#f2ead0');
    }
    ctx.fillStyle = 'rgba(220,245,255,0.75)';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sx - 30 + i * 20 + Math.sin(t * 3 + i) * 3, y - 30 - ((t * 40 + i * 23) % 80), 2 + (i % 2), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    return true;
  }
  return false;
}

const RUBBLE_PAL = {
  tower: { base: '#4a3019', cols: ['#7a5530', '#6a4727', '#8b5a2b'] },
  bridge: { base: '#4a3019', cols: ['#7a5530', '#6a4727', '#8b5a2b'] },
  mast: { base: '#3a2a1a', cols: ['#7a5530', '#5e4a3a', '#a07a4a'] },
  antenna: { base: '#3a4450', cols: ['#6b7886', '#8a95a3', '#525e6b'] },
  coral: { base: '#7a2a48', cols: ['#d9617a', '#c24b66', '#e8896a'] },
};

function drawStandingSkin(ctx, sp) {
  const w = sp.w;
  if (sp.style === 'mast') {
    const top = -190;
    ctx.fillStyle = '#6a4727'; ctx.fillRect(-6, top, 12, -top);
    ctx.fillRect(-w / 2, top + 40, w, 8);
    ctx.fillStyle = '#4a3019'; ctx.fillRect(-w / 2 - 6, top + 8, w + 12, 20);
    ctx.fillStyle = '#7a5530'; ctx.fillRect(-w / 2 - 6, top - 10, 6, 20); ctx.fillRect(w / 2, top - 10, 6, 20);
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-6, top + 40); ctx.lineTo(-w / 2 - 20, 0); ctx.moveTo(6, top + 40); ctx.lineTo(w / 2 + 20, 0); ctx.stroke();
    ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.moveTo(6, top - 4); ctx.lineTo(44, top + 10); ctx.lineTo(6, top + 26); ctx.fill();
    goatHorns(ctx, 0, top - 4, 0.8, '#f2ead0');
  } else if (sp.style === 'antenna') {
    const top = -200;
    ctx.strokeStyle = '#8a95a3'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-w / 2 + 10, 0); ctx.lineTo(-8, top); ctx.moveTo(w / 2 - 10, 0); ctx.lineTo(8, top); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#6b7886';
    for (let i = 0; i < 6; i++) { const y = -i * 32 - 10; const k = 1 - i / 6.5; ctx.beginPath(); ctx.moveTo(-(w / 2 - 10) * k, y); ctx.lineTo((w / 2 - 10) * k, y - 20); ctx.moveTo((w / 2 - 10) * k, y); ctx.lineTo(-(w / 2 - 10) * k, y - 20); ctx.stroke(); }
    ctx.fillStyle = '#c4ccd6'; ctx.beginPath(); ctx.ellipse(0, top - 4, 34, 12, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#525e6b'; ctx.fillRect(-4, top - 4, 8, 14);
    ctx.fillStyle = (Math.floor(performance.now() / 300) % 2) ? '#ff4d3a' : '#7a2a22'; ctx.beginPath(); ctx.arc(0, top - 22, 5, 0, Math.PI * 2); ctx.fill();
    goatHorns(ctx, 0, top - 22, 0.6, '#f2ead0');
  } else {
    const top = -170;
    for (const [px, ph, lean] of [[-w / 2 + 14, 150, -0.2], [0, 170, 0], [w / 2 - 14, 140, 0.2]]) {
      ctx.fillStyle = '#c24b66'; ctx.fillRect(px - 9, -ph, 18, ph);
      ctx.fillStyle = '#e8896a';
      ctx.beginPath(); ctx.moveTo(px - 9, -ph); ctx.lineTo(px - 24 + lean * 40, -ph - 26); ctx.lineTo(px - 3, -ph); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px + 9, -ph); ctx.lineTo(px + 24 + lean * 40, -ph - 26); ctx.lineTo(px + 3, -ph); ctx.fill();
    }
    ctx.fillStyle = '#d9617a'; ctx.beginPath(); ctx.ellipse(0, top + 10, w / 2 + 10, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a53c5a'; ctx.beginPath(); ctx.ellipse(-20, top + 16, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f8f5a'; ctx.lineWidth = 4;
    for (const px of [-w / 2 + 8, w / 2 - 8]) { ctx.beginPath(); ctx.moveTo(px, 0); ctx.quadraticCurveTo(px + 10, -50, px - 4, -100); ctx.stroke(); }
    goatHorns(ctx, 0, top - 8, 0.8, '#f2ead0');
  }
}

function drawUfo(ctx, burning) {
  const uImg = spr('art2_ufo');
  if (uImg) {
    drawSpr(ctx, uImg, -108, 32, 216);
    if (burning) {
      const t = performance.now() / 1000;
      if (!drawBurnFlame(ctx, 56, -4, 52, 60, t, 1)) {
        ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(62, -64); ctx.lineTo(76, -6); ctx.fill();
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(42, -8); ctx.lineTo(60, -42); ctx.lineTo(68, -8); ctx.fill();
      }
    }
    return;
  }
  ctx.fillStyle = '#6a3a28'; ctx.beginPath(); ctx.ellipse(0, 6, 100, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8f9c'; ctx.beginPath(); ctx.ellipse(0, -4, 108, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-90, -2, 180, 5);
  ctx.fillStyle = 'rgba(160,230,230,0.8)'; ctx.beginPath(); ctx.ellipse(0, -22, 44, 30, 0, Math.PI, 0); ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(-64 + i * 32, 12, 4, 0, Math.PI * 2); ctx.fill(); }
  goatHorns(ctx, 0, -40, 0.9, '#f2ead0');
  ctx.fillStyle = '#f2ead0'; ctx.beginPath(); ctx.ellipse(0, -26, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
  if (burning) {
    ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(62, -64); ctx.lineTo(76, -6); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(42, -8); ctx.lineTo(60, -42); ctx.lineTo(68, -8); ctx.fill();
  }
}

function drawUfoWreck(ctx, t) {
  const wImg = spr('art2_ufo_wreck');
  if (wImg) {
    drawSprBox(ctx, wImg, -150, 4, 250, 80);
    for (let i = 0; i < 3; i++) {
      const fx = -40 + i * 45, fl = 14 + Math.sin(t * 12 + i * 2) * 6;
      if (!drawBurnFlame(ctx, fx, -64, 34, 28 + fl, t, i * 1.9)) {
        ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, -70); ctx.lineTo(fx, -70 - fl - 10); ctx.lineTo(fx + 9, -70); ctx.fill();
        ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 4, -70); ctx.lineTo(fx, -70 - fl); ctx.lineTo(fx + 4, -70); ctx.fill();
      }
    }
    return;
  }
  // saucer lying flat-topped, deck at GROUND_Y - 70; cracked dome as the low step
  ctx.fillStyle = '#5a5f6c'; ctx.beginPath(); ctx.moveTo(-96, -70); ctx.lineTo(96, -70); ctx.lineTo(80, -18); ctx.quadraticCurveTo(0, 6, -80, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a8f9c'; ctx.fillRect(-96, -70, 192, 10);
  ctx.fillStyle = '#e8c23a'; ctx.fillRect(-84, -48, 168, 5);
  ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.moveTo(10, -60); ctx.lineTo(30, -38); ctx.lineTo(16, -22); ctx.lineTo(36, -8); ctx.lineTo(0, -10); ctx.fill();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffe98a' : '#4a4f5c'; ctx.beginPath(); ctx.arc(-60 + i * 36, -30, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(160,230,230,0.85)'; ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-146, -30); ctx.lineTo(-120, -34); ctx.lineTo(-94, -26); ctx.lineTo(-90, 0); ctx.fill();
  ctx.fillStyle = '#9a9aa2'; ctx.fillRect(-150, -34, 60, 5);
  goatHorns(ctx, 60, -70, 0.9, '#f2ead0');
  for (let i = 0; i < 3; i++) {
    const fx = -40 + i * 45, fl = 14 + Math.sin(t * 12 + i * 2) * 6;
    ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, -70); ctx.lineTo(fx, -70 - fl - 10); ctx.lineTo(fx + 9, -70); ctx.fill();
    ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(fx - 4, -70); ctx.lineTo(fx, -70 - fl); ctx.lineTo(fx + 4, -70); ctx.fill();
  }
}
