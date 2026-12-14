// W6-M9 S7: boss entrance sequences (design doc section 4). The boss state stays 'enter' for 2.0s; this module drives x/y, the
// props (walls, mounds, splashes) and the HUD fill. Stages without an entry in INTROS (S8: ocean/deepsea/sky/space) keep the
// legacy slide-in, so S8 only has to add entries here.
import { GROUND_Y } from '../constants.js';

export const INTRO_DURATION = 2.0;
const SETTLE_AT = 1.5; // t >= 1.5: boss is in place, landing shake + HUD bar fill

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);
const easeIn = (u) => clamp01(u) * clamp01(u);
const lerp = (a, b, u) => a + (b - a) * u;

const DEBRIS_KEYS = ['fxFXDEBRIS_03', 'fxFXDEBRIS_04', 'fxFXDEBRIS_05', 'fxFXDEBRIS_06', 'fxFXDEBRIS_07', 'fxFXDEBRIS_08'];

function img(game, key) {
  return game.assets?.images?.[key] || null;
}

function spawnChunks(game, it, x, y, n) {
  for (let i = 0; i < n; i++) {
    it.chunks.push({
      x: x + (game.nextFxRandom() - 0.5) * 30,
      y: y - 30 - game.nextFxRandom() * 120,
      vx: -80 - game.nextFxRandom() * 240,
      vy: -260 - game.nextFxRandom() * 200,
      rot: 0,
      vr: (game.nextFxRandom() - 0.5) * 12,
      life: 1.3,
      key: DEBRIS_KEYS[Math.floor(game.nextFxRandom() * DEBRIS_KEYS.length)],
      h: 26 + game.nextFxRandom() * 14,
    });
  }
}

function landing(game, it) {
  if (it.landed) return;
  it.landed = true;
  game.shake = Math.max(game.shake || 0, 14);
  game.audio?.playExplosion?.(true);
  game.particles?.spawnDust?.(game.boss.targetX - 60, GROUND_Y, 10);
  game.particles?.spawnDust?.(game.boss.targetX + 60, GROUND_Y, 10);
}

// ---- per-stage definitions: init(game, b, it) sets the start pose; step(game, b, it, t, dt) moves the boss ----
const INTROS = {
  valley: {
    wall: 'valley',
    init(game, b, it) {
      it.wallX = game.stageLength - 70;
      it.gate = 'full';
      b.x = game.stageLength + 180;
    },
    step(game, b, it, t, dt) {
      const startX = game.stageLength + 180;
      const crashX = it.wallX + 90;
      if (t < 0.4) {
        b.x = lerp(startX, crashX, easeIn(t / 0.4) * 0.6 + (t / 0.4) * 0.4);
      } else {
        if (it.gate === 'full') {
          it.gate = 'broken';
          spawnChunks(game, it, it.wallX, GROUND_Y, 6);
          game.particles?.spawnExplosion?.(it.wallX, GROUND_Y - 80, 1.3);
          game.particles?.spawnDust?.(it.wallX, GROUND_Y, 12);
          game.audio?.playExplosion?.(false);
          game.shake = Math.max(game.shake || 0, 16);
        }
        b.x = lerp(crashX, b.targetX, easeOut((t - 0.4) / (SETTLE_AT - 0.4)));
      }
    },
  },
  cave: {
    wall: 'cave',
    init(game, b, it) {
      it.wallX = game.stageLength - 70;
      it.gate = 'full';
      b.x = game.stageLength + 180;
    },
    step(game, b, it, t, dt) {
      const startX = game.stageLength + 180;
      if (t < 0.5) {
        it.gate = t < 0.12 ? 'full' : 'cracked';
        b.x = startX;
        if (t >= 0.12 && game.nextFxRandom() < 0.35) game.particles?.spawnDust?.(it.wallX + (game.nextFxRandom() - 0.5) * 40, GROUND_Y - 40 - game.nextFxRandom() * 160, 2);
      } else {
        if (it.gate !== 'broken') {
          it.gate = 'broken';
          spawnChunks(game, it, it.wallX, GROUND_Y, 6);
          game.particles?.spawnExplosion?.(it.wallX, GROUND_Y - 100, 1.4);
          game.audio?.playExplosion?.(false);
          game.shake = Math.max(game.shake || 0, 16);
        }
        b.x = lerp(startX, b.targetX, easeOut((t - 0.5) / (SETTLE_AT - 0.5)));
      }
    },
  },
  desert: {
    init(game, b, it) {
      b.x = b.targetX;
      b.y = GROUND_Y + 260;
      it.clip = true;
    },
    step(game, b, it, t, dt) {
      b.x = b.targetX;
      b.y = lerp(GROUND_Y + 260, b.baseY, easeOut((t - 0.4) / (SETTLE_AT - 0.4)));
      if (t >= 0.4 && t < SETTLE_AT && game.nextFxRandom() < 0.5) {
        game.particles?.spawnDust?.(b.x + (game.nextFxRandom() - 0.5) * 220, GROUND_Y, 2, '#e6cf9a');
      }
    },
    fx(game, ctx, b, it, t) {
      const sx = Math.floor(b.x - game.camX);
      const mound = img(game, 'm7_fx_mound_' + (Math.floor(t * 8) % 2));
      if (mound && t < 1.6) {
        const a = t < 0.4 ? 1 : clamp01(1 - (t - 0.4) / 1.2);
        const grow = t < 0.4 ? 0.7 + 0.5 * (t / 0.4) : 1.2;
        ctx.save();
        ctx.globalAlpha = a;
        const w = mound.width * 2.0 * grow;
        const h = mound.height * 2.0 * grow;
        ctx.drawImage(mound, sx - w / 2, GROUND_Y + 6 - h, w, h);
        ctx.restore();
      }
      if (t >= 0.4 && t < SETTLE_AT + 0.3) {
        const a = clamp01(1 - (t - 0.4) / 1.4);
        for (let i = 0; i < 3; i++) {
          const sb = img(game, 'm7_fx_sandburst_' + ((Math.floor(t * 10) + i) % 3));
          if (!sb) continue;
          ctx.save();
          ctx.globalAlpha = a;
          const ox = (i - 1) * 110;
          ctx.drawImage(sb, sx + ox - 64, GROUND_Y - 110, 128, 128);
          ctx.restore();
        }
      }
    },
  },
  oasis: {
    init(game, b, it) {
      b.x = b.targetX;
      b.y = GROUND_Y + 200;
      it.clip = true;
    },
    step(game, b, it, t, dt) {
      b.x = b.targetX;
      b.y = lerp(GROUND_Y + 200, b.baseY, easeOut((t - 0.4) / (SETTLE_AT - 0.4)));
      if (t >= 0.4 && t < SETTLE_AT && game.nextFxRandom() < 0.5) {
        game.particles?.spawnBubble?.(b.x + (game.nextFxRandom() - 0.5) * 200, GROUND_Y - 4, 4 + game.nextFxRandom() * 3);
      }
    },
    fx(game, ctx, b, it, t) {
      if (t < 0.4 || t > SETTLE_AT + 0.4) return;
      const sx = Math.floor(b.x - game.camX);
      const a = clamp01(Math.min((t - 0.4) / 0.2, 1 - (t - SETTLE_AT) / 0.4));
      for (const side of [-1, 1]) {
        const sp = img(game, 'm7_fx_splash_' + ((Math.floor(t * 9) + (side > 0 ? 1 : 0)) % 3));
        if (!sp) continue;
        const rise = easeOut((t - 0.4) / 0.6);
        const w = sp.width * 1.5;
        const h = sp.height * 1.5 * (0.5 + 0.5 * rise);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.drawImage(sp, sx + side * 130 - w / 2, GROUND_Y + 8 - h, w, h);
        ctx.restore();
      }
    },
  },
  ocean: {
    init(game, b, it) {
      b.x = game.stageLength + 220;
    },
    step(game, b, it, t, dt) {
      const startX = game.stageLength + 220;
      const u = clamp01(t / SETTLE_AT);
      b.x = lerp(startX, b.targetX, 1 - Math.pow(1 - u, 2));
      if (t < SETTLE_AT && game.nextFxRandom() < 0.6) {
        game.particles?.spawnBubble?.(b.x - 150 + (game.nextFxRandom() - 0.5) * 60, GROUND_Y - 4, 4 + game.nextFxRandom() * 3);
      }
      if (t >= SETTLE_AT && !it.surged) {
        it.surged = true;
        game.shake = Math.max(game.shake || 0, 12);
      }
    },
    fx(game, ctx, b, it, t) {
      const sx = Math.floor(b.x - game.camX);
      // bow wave while moving, big surge when the boss brakes at t=1.5
      const surge = t >= SETTLE_AT ? clamp01(1 - (t - SETTLE_AT) / 0.5) : 0;
      const a = t < SETTLE_AT ? 0.9 : surge;
      if (a <= 0) return;
      const big = t >= SETTLE_AT ? 1.4 + 0.6 * (1 - surge) : 1.0;
      for (let i = 0; i < 2; i++) {
        const sp = img(game, 'm7_fx_splash_' + ((Math.floor(t * 9) + i) % 3));
        if (!sp) continue;
        const w = sp.width * 1.6 * big;
        const h = sp.height * 1.6 * big;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.drawImage(sp, sx - 150 - i * 50 - w / 2, GROUND_Y + 8 - h, w, h);
        ctx.restore();
      }
    },
  },
  deepsea: {
    init(game, b, it) {
      b.x = b.targetX;
      b.y = b.baseY + 320;
    },
    step(game, b, it, t, dt) {
      b.x = b.targetX;
      b.y = lerp(b.baseY + 320, b.baseY, easeOut((t - 0.15) / (SETTLE_AT - 0.15))); // starts rising early so the hull is already clear of the WARNING banner at t=1.0
      if (t < SETTLE_AT && game.nextFxRandom() < 0.7) {
        game.particles?.spawnBubble?.(b.x + (game.nextFxRandom() - 0.5) * 240, GROUND_Y - 4 - game.nextFxRandom() * 120, 4 + game.nextFxRandom() * 4);
      }
    },
    bg(game, ctx, b, it, t) {
      const sh = img(game, 'm9_intro_abyss_shadow');
      if (!sh || t >= SETTLE_AT + 0.3) return;
      const a = 0.85 * clamp01(Math.min(t / 0.2, 1 - (t - SETTLE_AT) / 0.3));
      const sx = Math.floor(b.x - game.camX);
      ctx.save();
      ctx.globalAlpha = a; // sprite is bright: multiply keeps it a dark silhouette
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(sh, sx - sh.width * 0.9, GROUND_Y + 10 - sh.height * 1.8, sh.width * 1.8, sh.height * 1.8);
      ctx.restore();
    },
  },
  sky: {
    init(game, b, it) {
      b.x = b.targetX;
      b.y = -260;
    },
    step(game, b, it, t, dt) {
      b.x = b.targetX;
      b.y = lerp(-260, b.baseY, easeOut((t - 0.4) / (SETTLE_AT - 0.4)));
    },
    bg(game, ctx, b, it, t) {
      // ground shadow, grows as the airship descends
      const sh = img(game, 'm9_intro_abyss_shadow');
      if (!sh || t < 0.3 || t >= SETTLE_AT + 0.3) return;
      const u = clamp01((t - 0.3) / (SETTLE_AT - 0.3));
      const a = 0.4 * clamp01(Math.min(u * 3, 1 - (t - SETTLE_AT) / 0.3));
      const w = sh.width * (0.6 + 0.9 * u);
      const h = sh.height * (0.6 + 0.9 * u) * 0.6;
      const sx = Math.floor(b.x - game.camX);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(sh, sx - w / 2, GROUND_Y + 6 - h, w, h);
      ctx.restore();
    },
    fx(game, ctx, b, it, t) {
      const cl = img(game, 'm9_intro_cloud_burst');
      if (!cl || t < 0.2 || t > 1.9) return;
      const a = clamp01(Math.min((t - 0.2) / 0.3, (1.9 - t) / 0.5));
      const sx = Math.floor(b.x - game.camX);
      const w = cl.width * 2.2;
      const h = cl.height * 2.2;
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      // cloud bank rides just above the descending hull so the ship is seen punching through it
      ctx.drawImage(cl, sx - w / 2, Math.max(-h * 0.3, b.y - 150 - h / 2), w, h);
      ctx.restore();
    },
  },
  space: {
    init(game, b, it) {
      b.x = b.targetX;
      b.y = -300;
    },
    step(game, b, it, t, dt) {
      b.x = b.targetX;
      if (t < 0.4) {
        b.y = -300;
      } else if (t < 1.0) {
        b.y = lerp(-300, GROUND_Y, easeIn((t - 0.4) / 0.6));
      } else {
        if (!it.slammed) {
          it.slammed = true;
          game.shake = Math.max(game.shake || 0, 22);
          game.audio?.playExplosion?.(true);
          game.particles?.spawnExplosion?.(b.x, GROUND_Y - 20, 1.6);
          game.particles?.spawnDust?.(b.x - 90, GROUND_Y, 12);
          game.particles?.spawnDust?.(b.x + 90, GROUND_Y, 12);
        }
        b.y = lerp(GROUND_Y, b.baseY, easeOut((t - 1.0) / (SETTLE_AT - 1.0)));
      }
    },
    bg(game, ctx, b, it, t) {
      const cr = img(game, 'm9_intro_crater');
      if (!cr || t < 1.0) return;
      const a = clamp01(1 - (t - 1.7) / 0.3);
      const sx = Math.floor(b.x - game.camX);
      const w = cr.width * 2.4;
      const h = cr.height * 2.4;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.drawImage(cr, sx - w / 2, GROUND_Y + 8 - h, w, h);
      ctx.restore();
    },
    fx(game, ctx, b, it, t) {
      if (t < 1.0 || t > 1.5) return;
      const sx = Math.floor(b.x - game.camX);
      const a = clamp01(1 - (t - 1.0) / 0.5);
      for (const side of [-1, 1]) {
        const q = img(game, 'm7_fx_quake_' + (Math.floor(t * 10) % 2));
        if (!q) continue;
        const spread = (t - 1.0) / 0.5;
        const w = q.width * 1.5;
        const h = q.height * 1.5;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(sx + side * (80 + spread * 220), GROUND_Y + 6);
        ctx.scale(side, 1);
        ctx.drawImage(q, -w / 2, -h, w, h);
        ctx.restore();
      }
    },
  },
};

function step(game, dt) {
  const b = game.boss;
  const it = b._intro;
  const t = Math.max(0, Math.min(INTRO_DURATION, INTRO_DURATION - b.stateTimer));
  it.t = t;
  INTROS[it.sid].step(game, b, it, t, dt);
  // chunks
  for (const c of it.chunks) {
    c.life -= dt;
    c.vy += 900 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
  }
  it.chunks = it.chunks.filter((c) => c.life > 0 && c.y < GROUND_Y + 40);
  // landing + HUD fill
  if (t >= SETTLE_AT) landing(game, it);
  it.fill = clamp01((t - SETTLE_AT) / (INTRO_DURATION - SETTLE_AT));
}

// Called from initBossController (every _startBossFight / Boss Rush / endless entry).
export function initBossIntro(game) {
  const b = game.boss;
  const def = INTROS[game.stage?.id];
  if (!b) return;
  if (!def) { b._intro = null; return; }
  b._intro = { sid: game.stage.id, t: 0, fill: 0, gate: null, chunks: [], landed: false, clip: false, wallX: 0 };
  def.init(game, b, b._intro);
}

// Replaces the old 'enter' branch body in updateBossMain.
export function updateBossIntro(game, dt) {
  const b = game.boss;
  if (b._intro && INTROS[b._intro.sid]) {
    step(game, dt);
    if (b.stateTimer <= 0) {
      b.x = b.targetX;
      b.y = b.baseY;
      b._intro.fill = 1;
      b._intro.t = INTRO_DURATION;
      b._intro.chunks = [];
      b.state = 'patrol';
      b.stateTimer = 1.4;
    }
    return;
  }
  // legacy slide-in (S8 stages until their intros land)
  b.x += (b.targetX - b.x) * Math.min(1, dt * 2.2);
  if (b.stateTimer <= 0) { b.state = 'patrol'; b.stateTimer = 1.4; }
}

// 0..1 multiplier for HUD boss bars; 1 outside the intro.
export function introFill(game) {
  const b = game.boss;
  if (!b || !b._intro || b.state !== 'enter') return 1;
  return b._intro.fill;
}

export function isBossIntroActive(game) {
  const b = game.boss;
  return !!(b && b.active && b._intro && b.state === 'enter');
}

// Clip region for rise-from-below intros: everything under the ground line is hidden. Returns true if ctx.save() was called.
export function beginBossIntroClip(game, ctx) {
  const b = game.boss;
  if (!isBossIntroActive(game) || !b._intro.clip || b.y <= b.baseY + 0.5) return false;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-100, -200, 1400, GROUND_Y + 8 + 200);
  ctx.clip();
  return true;
}

export function renderBossIntroBg(game, ctx) {
  const b = game.boss;
  const it = b?._intro;
  if (!it) return;
  const def = INTROS[it.sid];
  if (def?.bg && isBossIntroActive(game)) def.bg(game, ctx, b, it, it.t);
  if (!it.gate) return;
  const g = img(game, `m9_gate_${it.sid}_${it.gate}`);
  if (!g) return;
  ctx.drawImage(g, Math.floor(it.wallX - game.camX - g.width / 2), GROUND_Y + 4 - g.height);
}

export function renderBossIntroFg(game, ctx) {
  const b = game.boss;
  const it = b?._intro;
  if (!it || !isBossIntroActive(game)) return;
  for (const c of it.chunks) {
    const im = img(game, c.key);
    if (!im) continue;
    const w = (im.width / im.height) * c.h;
    ctx.save();
    ctx.globalAlpha = clamp01(c.life / 0.4);
    ctx.translate(c.x - game.camX, c.y);
    ctx.rotate(c.rot);
    ctx.drawImage(im, -w / 2, -c.h / 2, w, c.h);
    ctx.restore();
  }
  const def = INTROS[it.sid];
  if (def.fx) def.fx(game, ctx, b, it, it.t);
}
