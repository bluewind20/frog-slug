// W6-M6 S4: shared single-track minecart segment (valley route B "mine dash"; cave migrates here in S6).
// Parameterised by a plain `seg` object:
//   { fromX, toX, speed, tracks:[{ y }], stations:[{ x, spawns:[{type, dy?}], timeout? }], obstacles:[{ x, track }] }
// API (all stateless modules; state lives in the object returned by createMinecart):
//   createMinecart(seg) / updateMinecart(game, cart, dt, host) / minecartIsolation(cart)
//   renderMinecartRails(game, ctx, cart) / renderMinecartFg(game, ctx, cart)
// `host` is the stage mechanic object; the cart writes the lockPlayer* fields on it (game.js applies them after the
// player move, so the frog rides the cart). The cart is NOT a slug vehicle: it never sets player.inSlug, so the
// valley special medal `no_vehicle` is unaffected by taking route B.
// S6 dual-track mode (cave): seg.tracks = { A:{y,toX,endY?,obstacles:[{x,style?}]}, B:{...} } + seg.junctionX + seg.onJunction(game,'A'|'B').
//   Before the junction the frog may switch rails freely (jump/up = high rail B, down = low rail A); the junction commits the
//   rail it is on. After it only that rail is drawn and jump/up becomes a small hop. Boarding later than junctionX-minGap
//   pushes the effective junction to boardX+minGap so the sign is always readable for >=1.2s.

import { GROUND_Y, VIEW_WIDTH } from '../../constants.js';
import { renderMinecartSpeedVfx } from '../../render/vfxRenderer.js';

export const MINECART_CFG = {
  SPEED: 230,
  TRACK_Y: GROUND_Y - 12,
  JUMP_VY: -600,
  GRAVITY: 1700,
  STATION_TIMEOUT: 3.5,
  OBSTACLE_DAMAGE: 15,
  CLEAR_SCORE: 1000,
};

export function createMinecart(seg) {
  const dual = Boolean(seg.tracks && !Array.isArray(seg.tracks));
  let tracks;
  let obstacles;
  if (dual) {
    tracks = [seg.tracks.A, seg.tracks.B].map((t) => ({ y: t.y, toX: t.toX, endY: t.endY ?? GROUND_Y }));
    obstacles = [];
    [seg.tracks.A, seg.tracks.B].forEach((t, ti) => {
      (t.obstacles || []).forEach((o) => obstacles.push({ x: o.x, track: ti, style: o.style || null, hit: false }));
    });
  } else {
    tracks = seg.tracks && seg.tracks.length ? seg.tracks : [{ y: MINECART_CFG.TRACK_Y }];
    obstacles = (seg.obstacles || []).map((o) => ({ x: o.x, track: o.track || 0, style: o.style || null, hit: false }));
  }
  return {
    state: 'ready', // 'ready' | 'active' | 'done'
    dual,
    fromX: seg.fromX,
    toX: seg.toX,
    speed: seg.speed || MINECART_CFG.SPEED,
    tracks,
    track: 0,
    junctionX: dual ? seg.junctionX : null,
    junction: dual ? seg.junctionX : null, // effective junction (pushed ahead on late boarding)
    junctionGap: seg.junctionGap || 280,
    committed: !dual,
    onJunction: seg.onJunction || null,
    x: seg.fromX,
    py: tracks[0].y, // player feet y while riding
    pvy: 0,
    stations: (seg.stations || []).map((s) => ({
      x: s.x, spawns: s.spawns || [], timeout: s.timeout || MINECART_CFG.STATION_TIMEOUT,
      done: false, foes: [],
    })),
    stopped: null, // station currently holding the cart
    stopTimer: 0,
    obstacles,
    seg,
  };
}

export function minecartIsolation(cart) {
  if (!cart || cart.state !== 'active') return null;
  return {
    hideStagePlatforms: true,
    hideStagePows: true, // the route grandpa frog therefore lives in the walk-out zone after the cart
    hideStageProps: true,
    hideStageHazards: true,
    hideStageMidBg: true,
    hideStageGround: true,
    hideStageAnchors: true,
  };
}

// dual mode: obstacles only exist after the (effective) junction, and only on the rail that was taken
export function obstacleLive(cart, ob) {
  if (ob.hit) return false;
  if (!cart.dual) return true;
  if (ob.x < cart.junction + 160) return false;
  return !cart.committed || ob.track === cart.track;
}

function releaseLock(host) {
  host.lockPlayerX = null;
  host.lockPlayerY = null;
  host.lockPlayerVy = null;
  host.lockPlayerOnGround = null;
}

function startStation(game, cart, st) {
  cart.stopped = st;
  cart.stopTimer = st.timeout;
  st.foes = [];
  const before = new Set(game.enemies);
  st.spawns.forEach((sp, i) => {
    // ambushers appear on the ground just ahead of the cart (never on high ledges), at most 2 per station
    if (i >= 2) return;
    game._spawnEnemy({ type: sp.type, x: cart.x + 200 + i * 110, y: GROUND_Y });
  });
  st.foes = game.enemies.filter((e) => !before.has(e));
  game.showBanner('矿道伏击!', '清掉伏兵，矿车才会继续!', '#ff9b42', 1.6, 'warn');
  game.audio.playBossWarning();
}

function finishStation(game, cart, st, timedOut) {
  st.done = true;
  if (timedOut) {
    // leftovers retreat so they cannot hold the later exit lock hostage
    const gone = new Set(st.foes);
    game.enemies = game.enemies.filter((e) => !gone.has(e));
    if (gone.size) game.particles.addPopup(cart.x, game.player.y - 90, '伏兵撤退', '#ffd84d', 0.9);
  } else {
    game.particles.addPopup(cart.x, game.player.y - 90, '伏兵肃清!', '#7dff6b', 0.9);
  }
  st.foes = [];
  cart.stopped = null;
}

export function updateMinecart(game, cart, dt, host) {
  const p = game.player;
  if (cart.state === 'ready') {
    // never hijack player/camera while a locked encounter is still active
    if (!game.activeLockEncounter && p.x >= cart.fromX && p.x <= cart.toX) {
      cart.state = 'active';
      cart.x = p.x;
      if (cart.dual) cart.junction = Math.max(cart.junctionX, cart.x + cart.junctionGap);
      cart.py = cart.tracks[cart.track].y;
      cart.pvy = 0;
      if (game.tongue && game.tongue.state === 'attached') {
        game.tongue.state = 'ready';
        game.tongue.attach = null;
      }
      p.swinging = false;
      if (cart.dual) game.showBanner('晶脉矿车追逐!', '道岔前：跳跃/上=高架线  下=地下河', '#88e8ff', 2.6);
      else game.showBanner('矿车冲刺!', '跳跃躲障碍，沿途有伏兵!', '#88e8ff', 2.2);
      game.audio.playSlugEnter();
    }
    return;
  }
  if (cart.state !== 'active') return;

  if (cart.dual && !cart.committed) {
    // free rail switching before the junction (matches the legacy cave feel)
    if (game.input.jumpPressed || game.input.up) {
      if (cart.track !== 1) { cart.track = 1; game.audio.playJump(false); }
    } else if (game.input.downPressed || game.input.downKey) {
      if (cart.track !== 0) { cart.track = 0; game.audio.playJump(false); }
    }
  }
  const trackY = cart.tracks[cart.track].y;
  // station hold
  if (cart.stopped) {
    const st = cart.stopped;
    cart.stopTimer -= dt;
    const cleared = st.foes.every((e) => !game.enemies.includes(e));
    if (cleared) finishStation(game, cart, st, false);
    else if (cart.stopTimer <= 0) finishStation(game, cart, st, true);
  } else {
    cart.x += cart.speed * dt;
    const next = cart.stations.find((s) => !s.done && cart.x >= s.x);
    if (next && cart.x < cart.toX) {
      cart.x = next.x; // previous x < next.x <= advanced x: snap back and hold
      startStation(game, cart, next);
    }
  }

  if (cart.dual && !cart.committed && cart.x >= cart.junction) {
    cart.committed = true;
    const key = cart.track === 1 ? 'B' : 'A';
    if (cart.onJunction) cart.onJunction(game, key);
    const chosen = game.route && game.route.chosen;
    if (chosen === 'A' || chosen === 'B') cart.track = chosen === 'B' ? 1 : 0;
    game.particles.addPopup(cart.x, game.player.y - 90, cart.track === 1 ? '高架线' : '地下河线', '#ffe27a', 1.0);
  }
  const tY = cart.tracks[cart.track].y;
  if (cart.dual && !cart.committed) {
    // pre-junction: glide to the selected rail (no hop)
    cart.py += (tY - cart.py) * Math.min(1, dt * 16);
    cart.pvy = 0;
  } else {
    // vertical: small hop on the cart
    const grounded = cart.py >= tY - 0.5;
    if (grounded && (game.input.jumpPressed || game.input.up)) {
      cart.pvy = MINECART_CFG.JUMP_VY;
      game.audio.playJump(false);
    }
    cart.pvy += MINECART_CFG.GRAVITY * dt;
    cart.py += cart.pvy * dt;
    if (cart.py >= tY) {
      cart.py = tY;
      cart.pvy = 0;
    }
  }

  p.x = cart.x;
  p.swinging = false;
  host.lockPlayerX = cart.x;
  host.lockPlayerY = cart.py;
  host.lockPlayerVy = cart.pvy;
  host.lockPlayerOnGround = cart.py >= tY - 0.5;

  const desiredCam = Math.max(game.camMinX, Math.min(game.camMaxX, cart.x - 240));
  game.camX = Math.max(game.camX, desiredCam);
  game.camMinX = Math.max(game.camMinX, game.camX - 40);

  for (const ob of cart.obstacles) {
    if (!obstacleLive(cart, ob)) continue;
    if (ob.track === cart.track && Math.abs(ob.x - cart.x) < 34 && cart.py > tY - 34) {
      ob.hit = true;
      game.hurtPlayer(MINECART_CFG.OBSTACLE_DAMAGE);
      game.shake = Math.max(game.shake, 8);
      game.particles.spawnExplosion(ob.x, tY - 20, 0.7);
    }
  }

  const endX = cart.dual ? cart.tracks[cart.track].toX : cart.toX;
  if (cart.x >= endX && (!cart.dual || cart.committed)) {
    cart.state = 'done';
    cart.stopped = null;
    releaseLock(host);
    p.x = endX;
    p.y = cart.tracks[cart.track].endY ?? GROUND_Y;
    p.vy = 0;
    p.onGround = true;
    game.addScore(MINECART_CFG.CLEAR_SCORE, p.x, p.y - 80, '矿车冲刺 +1000', '#88e8ff');
    game.showBanner('冲出矿道!', '前方出口有守军!', '#7dff6b', 1.8);
  }
}

// Rails (pixel propMineRail tile when loaded, procedural fallback) + speed lines; backdrop is drawn by the route theme / host.
// Dual mode: both rails until the junction is committed, afterwards only the rail that was taken.
export function renderMinecartRails(game, ctx, cart) {
  if (!cart || cart.state !== 'active') return;
  renderMinecartSpeedVfx(ctx, game.camX || 0, game.time || 0, game.assets?.images);
  const railImg = game.assets?.images?.propMineRail;
  ctx.save();
  cart.tracks.forEach((tr, ti) => {
    if (cart.dual && cart.committed && ti !== cart.track) return;
    const ry = tr.y + 4;
    if (railImg) {
      const rh = 24;
      const rw = Math.max(72, Math.round((railImg.width / railImg.height) * rh));
      const off = -((game.camX || 0) % rw);
      for (let tx = off - rw; tx < VIEW_WIDTH + rw; tx += rw - 2) ctx.drawImage(railImg, tx, ry - 4, rw, rh);
      return;
    }
    ctx.fillStyle = '#4a321d';
    const tieOff = -((game.camX || 0) % 30);
    for (let tx = tieOff - 30; tx < VIEW_WIDTH + 30; tx += 30) {
      ctx.fillRect(tx, ry + 2, 12, 9);
      ctx.fillStyle = '#5c3f26';
      ctx.fillRect(tx, ry + 2, 12, 2);
      ctx.fillStyle = '#4a321d';
    }
    ctx.strokeStyle = '#2a3440';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, ry + 2); ctx.lineTo(VIEW_WIDTH, ry + 2); ctx.stroke();
    ctx.strokeStyle = '#9db4c8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, ry + 1); ctx.lineTo(VIEW_WIDTH, ry + 1); ctx.stroke();
  });
  // cart body (cave look: minecart sprite) is drawn in the background pass; the front half is re-drawn in the fg pass
  // so the frog appears to sit inside the bucket
  drawCartBody(game, ctx, cart, false);
  ctx.restore();
}

function cartRect(game, cart) {
  const csx = cart.x - game.camX;
  return { csx, top: (game.player ? game.player.y : cart.py) - 44 };
}

// full = whole sprite, front = lower part only (drawn above the frog)
function drawCartBody(game, ctx, cart, front) {
  const img = game.assets?.images?.propMinecart;
  const { csx, top } = cartRect(game, cart);
  if (img) {
    if (!front) ctx.drawImage(img, csx - 52, top, 104, 56);
    else {
      const cut = 0.42;
      ctx.drawImage(img, 0, img.height * cut, img.width, img.height * (1 - cut), csx - 52, top + 56 * cut, 104, 56 * (1 - cut));
    }
    return;
  }
  // fallback: procedural bucket + wheels
  const moving = !cart.stopped;
  const t = game.time || 0;
  const bob = moving ? Math.sin(t * 40) * 1.2 : 0;
  ctx.save();
  ctx.translate(csx, top + 56 + bob - 12);
  ctx.beginPath();
  if (front) ctx.rect(-60, -24, 120, 40); else ctx.rect(-60, -50, 120, 70);
  ctx.clip();
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.moveTo(-46, -34); ctx.lineTo(46, -34); ctx.lineTo(38, -2); ctx.lineTo(-38, -2); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2b1a0c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#8f9aa6';
  ctx.fillRect(-44, -34, 88, 6);
  ctx.fillRect(-36, -8, 72, 5);
  for (const wx of [-26, 26]) {
    ctx.save();
    ctx.translate(wx, 4);
    ctx.rotate(moving ? t * 18 : 0);
    ctx.fillStyle = '#2a3440';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9db4c8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawObstacle(game, ctx, ob, oy, osx) {
  ctx.save();
  ctx.translate(osx, oy);
  const artKey = ob.style === 'beam' ? 'art2_cart_1' : (Math.floor(Math.abs(ob.x) / 64) % 2 ? 'art2_cart_2' : 'art2_cart_0');
  const artImg = game.assets?.images?.[artKey];
  if (artImg && artImg.complete && artImg.naturalWidth) {
    ctx.drawImage(artImg, -28, -58, 56, 56);
    ctx.restore();
    return;
  }
  ctx.strokeStyle = '#2b1a0c';
  ctx.lineWidth = 3;
  if (ob.style === 'beam') {
    // broken beam: two snapped timbers leaning over the rail with a yellow hazard band
    ctx.fillStyle = '#8a6238';
    ctx.save(); ctx.rotate(-0.5); ctx.fillRect(-26, -34, 46, 10); ctx.strokeRect(-26, -34, 46, 10); ctx.restore();
    ctx.save(); ctx.rotate(0.35); ctx.fillRect(-16, -26, 44, 10); ctx.strokeRect(-16, -26, 44, 10); ctx.restore();
    ctx.fillStyle = '#d8cdb8';
    ctx.fillRect(-8, -42, 5, 8); ctx.fillRect(10, -38, 5, 8);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(-20, -10, 40, 6);
  } else {
    ctx.fillStyle = '#7a5530';
    ctx.fillRect(-20, -22, 40, 12); ctx.strokeRect(-20, -22, 40, 12);
    ctx.fillRect(-14, -34, 28, 12); ctx.strokeRect(-14, -34, 28, 12);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(-20, -10, 40, 6);
  }
  ctx.restore();
}

export function renderMinecartFg(game, ctx, cart) {
  if (!cart || cart.state !== 'active') return;
  const t = game.time || 0;
  drawCartBody(game, ctx, cart, true);
  for (const ob of cart.obstacles) {
    if (!obstacleLive(cart, ob)) continue;
    const osx = ob.x - game.camX;
    if (osx < -60 || osx > VIEW_WIDTH + 60) continue;
    drawObstacle(game, ctx, ob, cart.tracks[ob.track].y + 6, osx);
  }
  // station markers ahead
  for (const st of cart.stations) {
    if (st.done || cart.stopped === st) continue;
    const ssx = st.x - game.camX;
    if (ssx < -30 || ssx > VIEW_WIDTH + 30) continue;
    ctx.save();
    ctx.fillStyle = `rgba(255,120,60,${0.55 + 0.3 * Math.sin(t * 6)})`;
    ctx.font = '700 22px "Microsoft YaHei", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('! 伏击站', ssx, 150);
    ctx.restore();
  }
}

// Dual mode only: junction sign (call after any darkness overlay so it is always readable) + switch point marker.
export function renderMinecartJunction(game, ctx, cart) {
  if (!cart || !cart.dual || cart.state !== 'active') return;
  const t = game.time || 0;
  const jsx = cart.junction - game.camX;
  if (jsx < -200 || jsx > VIEW_WIDTH + 100) return;
  const gx = jsx - 110;
  const hi = cart.track === 1;
  const live = !cart.committed;
  ctx.save();
  // pole
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(gx - 4, 70, 8, cart.tracks[0].y + 6 - 70);
  const plateImg = game.assets?.images?.art2_sign_plate;
  const plate = (y, label, active, color) => {
    const blink = active && live ? 0.75 + 0.25 * Math.sin(t * 8) : 0;
    if (plateImg) {
      ctx.save();
      ctx.globalAlpha = active ? 1 : 0.52;
      ctx.drawImage(plateImg, gx - 6, y - 22, 156, 44);
      if (active) {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.45 * blink})`;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(gx - 3, y - 18, 148, 36);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = active ? color : '#4a4540';
      ctx.strokeStyle = active ? `rgba(255,255,255,${0.6 + 0.4 * blink})` : '#2a2724';
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.rect(gx - 4, y - 18, 148, 36);
      ctx.fill(); ctx.stroke();
    }
    ctx.font = '700 15px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#fff8d0' : '#a8a095';
    ctx.strokeStyle = '#1b1106';
    ctx.lineWidth = 3;
    ctx.strokeText(label, gx + 6, y + 5);
    ctx.fillText(label, gx + 6, y + 5);
  };
  plate(100, '↑ 高架线 (跳/上)', hi, '#ffb45a');
  plate(146, '↓ 地下河 (下)', !hi, '#9be36a');
  if (live) {
    // switch-point marker on the rails
    ctx.strokeStyle = `rgba(255,226,122,${0.5 + 0.3 * Math.sin(t * 6)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(jsx, cart.tracks[1].y - 70);
    ctx.lineTo(jsx, cart.tracks[0].y + 18);
    ctx.stroke();
  }
  ctx.restore();
}
