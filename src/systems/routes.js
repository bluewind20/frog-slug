// W6-M6 S2: branch-route runtime framework (design: docs/W6-M6-分支路线设计.md sec 2.3 / 5).
// Same-x-interval entity swap: tagged entities (route:'A'|'B'|'H:<id>') inside [forkX, mergeX) are swapped
// when the player crosses forkX. S2 only ever walks route A (selector.enabled === false => B cannot be chosen),
// so a commit of 'A' is a no-op swap and gameplay is identical to before.
import { logEvent } from './setPieces.js';
import { notifyMechanicRoute } from '../mechanics/index.js';
import { hydrateProp, hydratePow } from './entityInit.js';
import { VIEW_WIDTH, GROUND_Y } from '../constants.js';

export function initRoutes(game, routeData) {
  if (!routeData) {
    game.route = null;
    return;
  }
  game.route = {
    def: routeData,
    pending: null, // resolved lazily: ?route= pref -> game.routePref -> defaultRoute
    chosen: null,
    committed: false,
    merged: false,
    inRoute: false,
    lever: null,
    hintShown: false,
    fadeT: 0,
    zone: { id: null, active: false },
  };
  const sel = routeData.selector;
  if (sel && sel.kind === 'lever' && sel.enabled) {
    game.route.lever = { x: sel.x, y: sel.y, flip: resolvePending(game) === 'B' ? 1 : 0, pulse: 0 };
  }
}

function routeEnabled(r, key) {
  if (key === 'A') return true;
  return Boolean(r.def.selector && r.def.selector.enabled);
}

function resolvePending(game) {
  const r = game.route;
  if (r.pending) return r.pending;
  const pref = game.routePref;
  if (pref && routeEnabled(r, pref)) return pref;
  return r.def.defaultRoute || 'A';
}

// Generic swap: remove entities tagged fromKey, append toKey payload. Used by commitRoute and hidden zones (M8).
export function swapRouteEntities(game, fromKey, toKey, payload) {
  const p = payload || {};
  const keep = (e) => e.route !== fromKey;
  if (fromKey) {
    game.platforms = (game.platforms || []).filter(keep);
    game.props = (game.props || []).filter(keep);
    game.pows = (game.pows || []).filter(keep);
    game.hazards = (game.hazards || []).filter(keep);
    game.anchors = (game.anchors || []).filter(keep);
    game.encounters = (game.encounters || []).filter((e) => e.route !== fromKey || e.triggered);
    game.setPieces = (game.setPieces || []).filter((s) => s.route !== fromKey || s.state !== 'idle');
  }
  if (!toKey) return;
  const tag = (e) => ({ ...e, route: toKey });
  if (p.platforms?.length) game.platforms.push(...p.platforms.map((e) => ({ ...tag(e) })));
  if (p.props?.length) game.props.push(...p.props.map((e) => hydrateProp(tag(e))));
  if (p.pows?.length) game.pows.push(...p.pows.map((e) => hydratePow(tag(e))));
  if (p.hazards?.length) game.hazards.push(...p.hazards.map((e) => tag(e)));
  if (p.anchors?.length) game.anchors.push(...p.anchors.map((e) => tag(e)));
  if (p.encounters?.length) {
    game.encounters.push(...p.encounters.map((e) => ({ ...tag(e), triggered: false, cleared: false })));
    // _updateEncounters walks in array order and breaks on a lock: keep stable triggerX order
    game.encounters = game.encounters
      .map((e, i) => [e, i])
      .sort((a, b) => (a[0].triggerX - b[0].triggerX) || (a[1] - b[1]))
      .map((x) => x[0]);
  }
  if (p.setPieces?.length) game.setPieces.push(...p.setPieces.map((e) => ({ ...tag(e), state: 'idle' })));
}

export function setPendingRoute(game, key) {
  const r = game.route;
  if (!r || r.committed) return false;
  if (key !== 'A' && key !== 'B') return false;
  if (!routeEnabled(r, key)) return false;
  const changed = r.pending !== key;
  r.pending = key;
  if (changed && game.state === 'playing') game.audio?.announce('route_' + key);
  return true;
}

export function commitRoute(game, key) {
  const r = game.route;
  if (!r || r.committed) return false;
  const k = routeEnabled(r, key) ? key : 'A';
  r.committed = true;
  r.chosen = k;
  r.inRoute = true;
  if (k !== 'A') {
    const B = r.def.B || {};
    swapRouteEntities(game, 'A', k, B);
    if (B.segment && game.stage) game.stage.segment = B.segment;
  }
  notifyMechanicRoute(game, k, r.def.B || null, 'fork');
  logEvent(game, 'route_fork', k);
  if (k === 'B') {
    const bn = r.def.B?.theme?.banner;
    if (bn && game.showBanner) game.showBanner(bn[0], bn[1] || '', '#ffcf5a', 2.2, 'normal');
    r.fadeT = 0.35;
  }
  return true;
}

export function commitRouteIfPassed(game, x) {
  const r = game.route;
  if (!r || r.committed) return false;
  if (x >= r.def.forkX) return commitRoute(game, resolvePending(game));
  return false;
}

export function updateRoutes(game, dt) {
  const r = game.route;
  if (!r) return;
  const px = game.player ? game.player.x : 0;
  if (r.fadeT > 0) r.fadeT = Math.max(0, r.fadeT - dt);
  if (r.lever) {
    const want = resolvePending(game) === 'B' ? 1 : 0;
    const d = want - r.lever.flip;
    r.lever.flip = Math.abs(d) < 0.02 ? want : r.lever.flip + Math.sign(d) * Math.min(Math.abs(d), 6 * dt);
    if (r.lever.pulse > 0) r.lever.pulse = Math.max(0, r.lever.pulse - dt);
  }
  if (!r.committed && !r.hintShown && game.mode?.type !== 'arcade' && r.lever && px >= r.def.forkX - 500 && px < r.def.forkX && game.showBanner) {
    r.hintShown = true;
    game.showBanner('前方岔路！', '用舌头拉拉环，可以换一条路！', '#ffe27a', 3.0, 'normal');
  }
  // track selector (cave): the minecart junction commits the route; teleports still go through commitRouteIfPassed
  if (!r.committed && !(r.def.selector && r.def.selector.kind === 'track')) commitRouteIfPassed(game, px);
  if (r.committed && !r.merged && px >= r.def.mergeX) {
    r.merged = true;
    r.inRoute = false;
    notifyMechanicRoute(game, r.chosen, null, 'merge');
    logEvent(game, 'route_merge', r.chosen);
  }
}

// Merge early (used by sky: route A enters the freefall segment at x=6000, before mergeX=6060).
export function forceRouteMerge(game) {
  const r = game.route;
  if (!r || !r.committed || r.merged) return false;
  r.merged = true;
  r.inRoute = false;
  notifyMechanicRoute(game, r.chosen, null, 'merge');
  logEvent(game, 'route_merge', r.chosen);
  return true;
}

export function getRouteIsolation(game) {
  const r = game.route;
  if (!r || r.chosen !== 'B' || !r.inRoute) return null;
  const B = r.def.B || {};
  const iso = B.isolation ? { ...B.isolation } : {};
  if (B.theme) iso.routeTheme = B.theme;
  return iso;
}

// Lever tongue target: only while uncommitted, within 300px of the player, and with no enemy bullet within
// 200px of the player (so bots / players dodging fire never get a tongue snapped onto the lever).
// Note: tongue.js sorts candidates ascending, so 3.5 = below enemies/bullets (1~3), above pickups/props (4).
const LEVER_RANGE = 300;
const LEVER_BULLET_CLEAR = 200;
const LEVER_HIT_R = 46;

function leverAvailable(game) {
  const r = game.route;
  if (!r || !r.lever || r.committed || !game.player) return false;
  if (Math.abs(game.player.x - r.lever.x) > LEVER_RANGE) return false;
  for (const b of game.enemyBullets || []) {
    if (Math.hypot(b.x - game.player.x, b.y - game.player.y) <= LEVER_BULLET_CLEAR) return false;
  }
  return true;
}

export function getRouteTongueTargets(game) {
  if (!leverAvailable(game)) return [];
  const l = game.route.lever;
  return [{ x: l.x, y: l.y, priority: 3.5, wide: false }];
}

export function onRouteTongueTip(game, tipX, tipY) {
  if (!leverAvailable(game)) return false;
  const r = game.route;
  const l = r.lever;
  if (Math.hypot(tipX - l.x, tipY - l.y) > LEVER_HIT_R) return false;
  const next = resolvePending(game) === 'A' ? 'B' : 'A';
  if (!setPendingRoute(game, next)) return false;
  l.pulse = 0.5;
  const name = (r.def.meta?.[next]?.name) || next;
  const t = game.tongue;
  if (t) {
    t.state = 'retracting';
    t.cd = 0.25;
  }
  if (game.audio?.playPickup) game.audio.playPickup(true);
  if (game.particles) {
    game.particles.spawnHitSparks(l.x, l.y, '#ffd24a', 10);
    game.particles.addPopup(l.x, l.y - 60, '路线切换！' + name, '#ffe27a', 1.4);
  }
  logEvent(game, 'route_pending', next);
  return true;
}

// ---- rendering (procedural, original art) ----
// Small per-stage route icons (procedural). Unknown / minecart / river / viaduct fall back to the minecart.
const ROUTE_ICON_SPRITE = {
  bridge: 'art2_sign_bridge', ship: 'art2_sign_boat', sub: 'art2_sign_sub', diver: 'art2_sign_sub',
  cloud: 'art2_sign_cloud', wind: 'art2_sign_cloud', gear: 'art2_sign_gear', engine: 'art2_sign_gear',
};
function readyImg(images, key) {
  const img = images && images[key];
  return img && img.complete && img.naturalWidth ? img : null;
}
// `images` (optional) = game.assets.images; when the sprite is loaded it replaces the procedural icon.
export function drawRouteIcon(ctx, icon, ix, iy, images, size = 30, alpha = 1) {
  const sprite = readyImg(images, ROUTE_ICON_SPRITE[icon] || 'art2_sign_minecart');
  if (sprite) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, Math.round(ix - size / 2), Math.round(iy - size / 2), size, size);
    ctx.restore();
    return;
  }
  if (icon === 'bridge') {
    ctx.beginPath(); ctx.moveTo(ix - 11, iy + 6); ctx.quadraticCurveTo(ix, iy - 10, ix + 11, iy + 6); ctx.stroke();
    ctx.fillRect(ix - 12, iy + 6, 24, 3);
  } else if (icon === 'ship') {
    ctx.beginPath(); ctx.moveTo(ix - 12, iy + 1); ctx.lineTo(ix + 12, iy + 1); ctx.lineTo(ix + 7, iy + 9); ctx.lineTo(ix - 8, iy + 9); ctx.closePath(); ctx.fill();
    ctx.fillRect(ix - 1, iy - 10, 2.5, 11);
    ctx.beginPath(); ctx.moveTo(ix + 2, iy - 10); ctx.lineTo(ix + 10, iy - 2); ctx.lineTo(ix + 2, iy - 2); ctx.closePath(); ctx.fill();
  } else if (icon === 'sub' || icon === 'diver') {
    ctx.beginPath(); ctx.ellipse(ix, iy + 3, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(ix - 3, iy - 6, 7, 6); ctx.fillRect(ix + 2, iy - 10, 2, 5);
    ctx.beginPath(); ctx.moveTo(ix - 13, iy + 3); ctx.lineTo(ix - 18, iy - 2); ctx.lineTo(ix - 18, iy + 8); ctx.closePath(); ctx.fill();
  } else if (icon === 'cloud' || icon === 'wind') {
    ctx.beginPath();
    ctx.arc(ix - 6, iy + 3, 6, 0, Math.PI * 2); ctx.arc(ix + 1, iy - 2, 8, 0, Math.PI * 2); ctx.arc(ix + 8, iy + 3, 6, 0, Math.PI * 2);
    ctx.fill(); ctx.fillRect(ix - 6, iy + 3, 14, 6);
  } else if (icon === 'gear' || icon === 'engine') {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * 7, iy + Math.sin(a) * 7); ctx.lineTo(ix + Math.cos(a) * 12, iy + Math.sin(a) * 12); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(ix, iy, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillRect(ix - 10, iy - 3, 20, 9); // minecart body
    ctx.beginPath(); ctx.arc(ix - 5, iy + 9, 3, 0, 7); ctx.arc(ix + 5, iy + 9, 3, 0, 7); ctx.fill();
  }
}

function drawArrowPlate(ctx, x, y, w, h, dir, active, label, icon, color, time, images) {
  ctx.save();
  const plate = readyImg(images, 'art2_sign_plate');
  const blink = active ? 0.75 + 0.25 * Math.sin(time * 8) : 0.0;
  ctx.fillStyle = active ? color : '#4a4540';
  ctx.strokeStyle = active ? `rgba(255,255,255,${0.6 + 0.4 * blink})` : '#2a2724';
  ctx.lineWidth = active ? 3 : 2;
  const tip = 18;
  ctx.beginPath();
  if (dir > 0) { // right-pointing arrow
    ctx.moveTo(x, y - h / 2); ctx.lineTo(x + w - tip, y - h / 2); ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - tip, y + h / 2); ctx.lineTo(x, y + h / 2);
  } else {
    ctx.moveTo(x + w, y - h / 2); ctx.lineTo(x + tip, y - h / 2); ctx.lineTo(x, y);
    ctx.lineTo(x + tip, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  }
  ctx.closePath();
  if (plate) {
    ctx.save();
    ctx.translate(x + w / 2, y);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = active ? 1 : 0.7;
    ctx.drawImage(plate, -w / 2, -h / 2, w, h);
    ctx.restore();
    if (active) { // tint + blinking outline kept on top of the sprite
      ctx.globalAlpha = 0.18 + 0.12 * blink;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  } else {
    ctx.fill();
    ctx.stroke();
  }
  if (active) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 14 * blink;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // icon
  const ix = x + (dir > 0 ? 18 : w - 18), iy = y;
  ctx.strokeStyle = active ? '#2a1a08' : '#8a8378';
  ctx.fillStyle = active ? '#2a1a08' : '#8a8378';
  ctx.lineWidth = 2.5;
  drawRouteIcon(ctx, icon, ix, iy, images, 28, active ? 1 : 0.6);
  ctx.font = '700 13px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#2a1a08' : '#9a9388';
  ctx.fillText(label, x + w / 2 + (dir > 0 ? 12 : -12), y + 5);
  ctx.restore();
}

// World-space: lever (glowing ring on a pole) + two-arrow sign. Called from worldRenderer after props.
export function renderRouteWorld(game, ctx) {
  const r = game.route;
  if (!r || !r.lever || r.merged) return;
  const sel = r.def.selector;
  const time = game.time || 0;
  const pend = resolvePending(game);
  const sx = Math.floor(sel.x - game.camX);
  const gx = Math.floor((sel.signX ?? sel.x + 50) - game.camX);
  if (sx < -140 || sx > VIEW_WIDTH + 140) return;
  const l = r.lever;
  const live = !r.committed;
  // pole (W6-ART3 lever stand sprite with code fallback)
  ctx.save();
  const standImg = game.assets?.images?.art3_lever_stand;
  if (standImg && (standImg.complete ?? true) && standImg.naturalWidth !== 0) {
    const sh = Math.max(72, GROUND_Y - l.y + 8);
    const sw = (standImg.width / standImg.height) * sh;
    ctx.drawImage(standImg, sx - sw / 2, GROUND_Y - sh, sw, sh);
  } else {
    ctx.fillStyle = '#5a4630';
    ctx.fillRect(sx - 4, l.y + 14, 8, GROUND_Y - l.y - 14);
    ctx.fillStyle = '#3c2e20';
    ctx.fillRect(sx - 14, GROUND_Y - 8, 28, 8);
  }
  // lever arm flips between up-left (A) and down-right (B)
  const ang = -0.9 + l.flip * 1.8;
  const pulse = l.pulse > 0 ? 1 + l.pulse * 0.6 : 1;
  ctx.translate(sx, l.y + 6);
  ctx.rotate(ang);
  ctx.strokeStyle = '#b9b2a2';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.restore();
  // ring (tongue target)
  ctx.save();
  const glow = live ? 0.6 + 0.4 * Math.sin(time * 5) : 0.15;
  const ringX = sx + Math.sin(ang) * 34, ringY = l.y + 6 - Math.cos(ang) * 34;
  ctx.shadowColor = '#ffd24a';
  ctx.shadowBlur = 18 * glow * pulse;
  const rimg = game.assets?.images?.[live ? 'art2_pull_ring_0' : 'art2_pull_ring_1'];
  if (rimg && (rimg.complete ?? true) && rimg.naturalWidth !== 0) {
    // W6-ART W10: pull_ring sprite (0 = ready, 1 = pulled); ring centre of the 64px frame is ~(32,50)
    const rs = 56 * pulse;
    ctx.drawImage(rimg, ringX - rs * 0.5, ringY - rs * 0.78, rs, rs);
  } else {
    ctx.strokeStyle = live ? '#ffd24a' : '#8a7a4a';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(ringX, ringY, 15 * pulse, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7a5b2c';
  ctx.beginPath(); ctx.arc(sx, l.y + 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // sign (W6-ART3 wooden signpost pole sprite with code fallback)
  ctx.save();
  const postImg = game.assets?.images?.art3_sign_post;
  if (postImg && (postImg.complete ?? true) && postImg.naturalWidth !== 0) {
    const ph = GROUND_Y - 294;
    const pw = Math.max(24, (postImg.width / postImg.height) * ph);
    ctx.drawImage(postImg, gx - pw / 2, 294, pw, ph);
  } else {
    ctx.fillStyle = '#5a4630';
    ctx.fillRect(gx - 4, 300, 8, GROUND_Y - 300);
  }
  // route names/icons live in routes.meta.{A,B} (routes.B holds the B entity data, not the label)
  const meta = r.def.meta || {};
  const aName = meta.A?.name || 'A', bName = meta.B?.name || 'B';
  drawArrowPlate(ctx, gx - 6, 318, 128, 34, 1, pend === 'A', aName, meta.A?.icon, '#9be36a', time, game.assets?.images);
  drawArrowPlate(ctx, gx - 6, 362, 128, 34, 1, pend === 'B', bName, meta.B?.icon, '#ffb45a', time, game.assets?.images);
  ctx.restore();
  // tongue hint over the ring
  if (live && game.player && Math.abs(game.player.x - sel.x) < 420) {
    ctx.save();
    ctx.font = '700 14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,14,6,0.8)';
    ctx.fillRect(sx - 82, l.y - 78, 164, 24);
    ctx.fillStyle = '#ffe27a';
    ctx.fillText('舌头拉我换路！', sx, l.y - 61);
    ctx.restore();
  }
}

// Screen-space: B fade-in overlay + current-route chip near the fork.
export function renderRouteOverlay(game, ctx) {
  const r = game.route;
  if (!r) return;
  if (r.fadeT > 0) {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, r.fadeT / 0.35) * 0.85})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, 540);
  }
  if (r.lever && !r.committed && game.player && Math.abs(game.player.x - r.lever.x) < 700) {
    const p = resolvePending(game);
    const nm = (r.def.meta?.[p]?.name) || p;
    ctx.save();
    ctx.font = '700 14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,14,6,0.8)';
    ctx.fillRect(VIEW_WIDTH / 2 - 130, 130, 260, 26);
    ctx.fillStyle = p === 'B' ? '#ffb45a' : '#9be36a';
    ctx.fillText(`当前选择：${nm}（拉环切换）`, VIEW_WIDTH / 2, 148);
    ctx.restore();
  }
}

export function describeRoute(game) {
  const r = game.route;
  if (!r) return null;
  const sel = r.def.selector;
  return {
    forkX: r.def.forkX,
    mergeX: r.def.mergeX,
    pending: resolvePending(game),
    chosen: r.chosen,
    committed: r.committed,
    merged: r.merged,
    inRoute: r.inRoute,
    selector: sel ? { kind: sel.kind, x: sel.x, y: sel.y, enabled: Boolean(sel.enabled) } : null,
    lever: r.lever ? { x: r.lever.x, y: r.lever.y } : null,
    zone: game.hiddenZone ? { id: game.hiddenZone.id, active: game.hiddenZone.active } : { ...r.zone },
  };
}

// ---- M8 hidden-zone interface (state in game.hiddenZone, see hiddenZones.js) ----
const FORM_PREDICATES = Object.create(null);

export function registerFormPredicate(form, fn) {
  FORM_PREDICATES[form] = fn;
}

export function canEnterZone(game, zone) {
  if (!zone) return false;
  if (zone.entry === 'ice_wall') return Boolean(zone.opened);
  if (zone.requires == null) return true;
  const fn = FORM_PREDICATES[zone.requires];
  return typeof fn === 'function' ? Boolean(fn(game)) : false;
}

export function enterHiddenZone(game, id) {
  const hz = game.hiddenZone;
  const zone = (game.zoneDefs || []).find((z) => z.id === id);
  if (!hz || !zone || hz.active || !canEnterZone(game, zone)) return false;
  swapRouteEntities(game, null, 'H:' + id, zone.room || {});
  hz.id = id;
  hz.active = true;
  if (game.route) game.route.zone = { id, active: true };
  logEvent(game, 'zone_enter', id);
  return true;
}

export function exitHiddenZone(game) {
  const hz = game.hiddenZone;
  if (!hz || !hz.active) return false;
  const id = hz.id;
  swapRouteEntities(game, 'H:' + id, null, null);
  hz.id = null;
  hz.active = false;
  if (game.route) game.route.zone = { id: null, active: false };
  logEvent(game, 'zone_exit', id);
  return true;
}
