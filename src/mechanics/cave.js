// T7.4: Crystal Cavern Mechanics
// - Core Mechanic: Darkness (25% brightness -> 0.75 dark veil) + Fireflies (propFirefly1/2).
//   Eating a firefly with frog tongue sets player.glow = 20s and expands light radius to 200px.
//   Enemy muzzle flashes punch light holes to reveal positions.
// - Segment: Minecart Chase (fromX 5300 ~ toX 6900/7000, dual rails via segments/minecart.js, auto-scrolling propMinecart on upper/lower rails with bgS4MineFar)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import { renderPanoramicBackdrop } from '../render/vfxRenderer.js';
import { commitRoute } from '../systems/routes.js';
import {
  createMinecart, updateMinecart, minecartIsolation, renderMinecartRails, renderMinecartFg, renderMinecartJunction, obstacleLive,
} from './segments/minecart.js';

export const CAVE_MECH_CFG = {
  DARKNESS_ALPHA: 0.75, // 25% ambient brightness
  BOSS_DARKNESS_ALPHA: 0.45, // Boss 战渲染用暗幕透明度（不修改 m.darknessAlpha 以兼容 verify_T7.4）
  BASE_LIGHT_RADIUS: 88,
  GLOW_LIGHT_RADIUS: 200,
  GLOW_DURATION: 20.0,
  ENEMY_WINDUP_LIGHT_R: 85, // 敌兵开枪前摇蓄力照明半径(px)
  HAZARD_LIGHT_R: 78, // Boss 落石预警地面落点照明半径(px)
  HAZARD_TOP_LIGHT_R: 48, // Boss 落石预警顶部叹号照明半径(px)
  BOSS_LIGHT_R: 170, // Boss 本体照明半径(px)
  MAGMA_LIGHT_R: 95, // Boss P3 岩浆柱照明半径(px)
  CART_BEAM_OFFSETS: [90, 180], // 矿车激活时车头前方探照灯光锥偏移(px)
  CART_OBSTACLE_LIGHT_R: 55, // 矿车当前轨道存活路障柔光半径(px)
  CART_SPEED: 230,
  TRACK_LOW_Y: GROUND_Y - 12,
  TRACK_HIGH_Y: 310,
  // W6-M6 S6: dual-track cart. Junction commits the route; A ends on the ground, B on the viaduct platform chain.
  JUNCTION_X: 5600,
  A_TO_X: 6900,
  B_TO_X: 7000,
  B_END_Y: 310,
  A_OBSTACLES: [5900, 6160, 6420, 6680],
  B_OBSTACLES: [5900, 6160, 6420, 6680, 6900],
};

let darkCanvas = null;
let darkCtx = null;

function ensureDarkBuffer() {
  if (!darkCanvas && typeof document !== 'undefined') {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW_WIDTH;
    darkCanvas.height = VIEW_HEIGHT;
    darkCtx = darkCanvas.getContext('2d');
  }
  return darkCtx;
}

const caveMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'minecart', fromX: 5300, toX: 6900 };
    const fireflies = [];
    for (let x = 320; x < game.stageLength - 1100; x += 480) {
      fireflies.push({
        x,
        baseY: 220 + ((x * 7) % 150),
        y: 260,
        phase: x * 0.02,
        alive: true,
        respawnTimer: 0,
      });
    }

    const C = CAVE_MECH_CFG;
    const cart = createMinecart({
      fromX: seg.fromX || 5300,
      toX: seg.toX || C.A_TO_X,
      speed: C.CART_SPEED,
      junctionX: C.JUNCTION_X,
      tracks: {
        A: { y: C.TRACK_LOW_Y, toX: C.A_TO_X, endY: GROUND_Y, obstacles: C.A_OBSTACLES.map((x) => ({ x })) },
        B: { y: C.TRACK_HIGH_Y, toX: C.B_TO_X, endY: C.B_END_Y, obstacles: C.B_OBSTACLES.map((x) => ({ x, style: 'beam' })) },
      },
      onJunction: (g, key) => commitRoute(g, key),
    });

    game.player.glow = 0;
    const m = {
      id: 'cave',
      darknessAlpha: CAVE_MECH_CFG.DARKNESS_ALPHA,
      lightRadius: CAVE_MECH_CFG.BASE_LIGHT_RADIUS,
      fireflies,
      // Minecart segment (shared module; legacy field names kept in sync for tests)
      mineDash: cart,
      cartState: 'ready', // 'ready' | 'active' | 'done'
      cartFromX: cart.fromX,
      cartToX: cart.toX,
      cartTrack: 0, // 0 = low, 1 = high
      cartX: cart.fromX,
      lockPlayerX: null,
      lockPlayerY: null,
      lockPlayerVy: null,
      lockPlayerOnGround: null,
      eatFirefly(ff) {
        if (!ff || !ff.alive) return false;
        ff.alive = false;
        ff.respawnTimer = 18.0;
        game.player.glow = CAVE_MECH_CFG.GLOW_DURATION;
        m.lightRadius = CAVE_MECH_CFG.GLOW_LIGHT_RADIUS;
        game.audio.playPickup(false);
        game.particles.spawnHitSparks(ff.x, ff.y, '#e8ff70', 10);
        game.particles.addPopup(game.player.x, game.player.y - 84, '萤火照明 20s!', '#e8ff70', 1.1);
        return true;
      },
    };
    game.mechanic = m;
  },

  getIsolation(game) {
    const m = game.mechanic;
    return m && m.mineDash ? minecartIsolation(m.mineDash) : null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Firefly glow timer & animation
    if (p.glow > 0) {
      p.glow = Math.max(0, p.glow - dt);
    }
    m.lightRadius = p.glow > 0 ? CAVE_MECH_CFG.GLOW_LIGHT_RADIUS : CAVE_MECH_CFG.BASE_LIGHT_RADIUS;

    for (const ff of m.fireflies) {
      if (!ff.alive) {
        ff.respawnTimer -= dt;
        if (ff.respawnTimer <= 0) ff.alive = true;
        continue;
      }
      ff.phase += dt * 3.5;
      ff.y = ff.baseY + Math.sin(ff.phase) * 18;
      // Direct touch also eats firefly
      if (Math.hypot(ff.x - p.x, ff.y - (p.y - 40)) < 36) {
        m.eatFirefly(ff);
      }
    }

    // 2. Minecart chase (shared module). updateMinecart never hijacks while a locked encounter is active.
    const cart = m.mineDash;
    updateMinecart(game, cart, dt, m);
    m.cartState = cart.state;
    m.cartTrack = cart.track;
    m.cartX = cart.x;
    // fallback: route still uncommitted once the cart is over (or the player teleported past it) -> route A
    const rt = game.route;
    if (rt && !rt.committed) {
      const passed = cart.state === 'done' || p.x > CAVE_MECH_CFG.B_TO_X ||
        (cart.state === 'ready' && !game.activeLockEncounter && p.x >= CAVE_MECH_CFG.JUNCTION_X);
      if (passed) commitRoute(game, 'A');
    }
  },

  getTongueTargets(game) {
    const m = game.mechanic;
    if (!m) return [];
    const list = [];
    for (const ff of m.fireflies) {
      if (ff.alive) {
        list.push({ priority: 1.4, x: ff.x, y: ff.y, wide: true });
      }
    }
    return list;
  },

  onTongueTip(game, tipX, tipY) {
    const m = game.mechanic;
    if (!m) return false;
    for (const ff of m.fireflies) {
      if (ff.alive && Math.hypot(ff.x - tipX, ff.y - tipY) <= 44) {
        m.eatFirefly(ff);
        game.tongue.state = 'retracting';
        game.tongue.cd = 0.25;
        return true;
      }
    }
    return false;
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    if (m.cartState === 'active') {
      const mineBg = game.assets?.images?.bgS4MineFar;
      if (mineBg) {
        const span = Math.max(400, (m.cartToX || 6900) - (m.cartFromX || 5300));
        const prog = Math.max(0, Math.min(1, (m.cartX - (m.cartFromX || 5300)) / span));
        renderPanoramicBackdrop(ctx, mineBg, prog, {
          overscanX: 1.36,
          overscanY: 1.04,
          bobY: Math.sin(game.time * 10) * 2.2,
        });
      }
      renderMinecartRails(game, ctx, m.mineDash);
    }
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // 1. Render fireflies (TA2a propFirefly1 / propFirefly2)
    const f1 = game.assets?.images?.propFirefly1;
    const f2 = game.assets?.images?.propFirefly2;
    const fImg = Math.floor(game.time * 8) % 2 === 0 ? f1 : f2;
    for (const ff of m.fireflies) {
      if (!ff.alive) continue;
      const sx = ff.x - game.camX;
      if (sx < -40 || sx > VIEW_WIDTH + 40) continue;
      ctx.save();
      const gr = ctx.createRadialGradient(sx, ff.y, 4, sx, ff.y, 34);
      gr.addColorStop(0, 'rgba(235, 255, 120, 0.85)');
      gr.addColorStop(1, 'rgba(235, 255, 120, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(sx, ff.y, 34, 0, Math.PI * 2);
      ctx.fill();
      if (fImg) {
        ctx.drawImage(fImg, sx - 20, ff.y - 20, 40, 40);
      }
      ctx.restore();
    }

    // 2. Minecart front half + obstacles when active
    renderMinecartFg(game, ctx, m.mineDash);

    // 3. Darkness overlay (25% brightness -> 0.75 dark veil) with radial light cutouts
    const dctx = ensureDarkBuffer();
    if (dctx && darkCanvas) {
      dctx.save();
      dctx.globalCompositeOperation = 'source-over';
      dctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      const veilAlpha = game.boss?.active ? CAVE_MECH_CFG.BOSS_DARKNESS_ALPHA : m.darknessAlpha;
      dctx.fillStyle = `rgba(6, 8, 18, ${veilAlpha})`;
      dctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      dctx.globalCompositeOperation = 'destination-out';
      const punch = (x, y, r) => {
        const g = dctx.createRadialGradient(x, y, r * 0.25, x, y, r);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = g;
        dctx.beginPath();
        dctx.arc(x, y, r, 0, Math.PI * 2);
        dctx.fill();
      };

      // Player light
      punch(game.player.x - game.camX, game.player.y - 38, m.lightRadius);

      // Fireflies emit light
      for (const ff of m.fireflies) {
        if (!ff.alive) continue;
        const sx = ff.x - game.camX;
        if (sx >= -60 && sx <= VIEW_WIDTH + 60) punch(sx, ff.y, 64);
      }

      // Enemy windup telegraphs, muzzle flashes & bullets reveal positions
      for (const e of game.enemies) {
        if (e.shootAnim > 0) {
          punch(e.x - game.camX, e.y - 40, 115);
        } else if (e.windupTimer > 0) {
          punch(e.x - game.camX, e.y - 44, CAVE_MECH_CFG.ENEMY_WINDUP_LIGHT_R);
        }
      }
      for (const b of game.enemyBullets) {
        punch(b.x - game.camX, b.y, 52);
      }

      // Boss drop-hazard telegraphs (ground impact & overhead chevron)
      for (const hz of game.bossHazards || []) {
        const sx = hz.x - game.camX;
        if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
        punch(sx, GROUND_Y - 12, CAVE_MECH_CFG.HAZARD_LIGHT_R);
        punch(sx, 48, CAVE_MECH_CFG.HAZARD_TOP_LIGHT_R);
      }

      // Boss body & P3 magma columns
      if (game.boss?.active && !game.boss.dead) {
        punch(game.boss.x - game.camX, game.boss.y - 110, CAVE_MECH_CFG.BOSS_LIGHT_R);
        if (Array.isArray(game.boss._p3MagmaXs)) {
          for (const mx of game.boss._p3MagmaXs) {
            const msx = mx - game.camX;
            if (msx < -100 || msx > VIEW_WIDTH + 100) continue;
            punch(msx, GROUND_Y - 100, CAVE_MECH_CFG.MAGMA_LIGHT_R);
            punch(msx, GROUND_Y - 220, CAVE_MECH_CFG.MAGMA_LIGHT_R);
          }
        }
      }

      // Minecart forward headlight beam + soft glow on live obstacles only
      const cart = m.mineDash;
      if (cart && cart.state === 'active') {
        const trackY = cart.tracks[cart.track]?.y ?? CAVE_MECH_CFG.TRACK_LOW_Y;
        const cartSx = cart.x - game.camX;
        CAVE_MECH_CFG.CART_BEAM_OFFSETS.forEach((off, idx) => {
          punch(cartSx + off, trackY - 34, 96 + idx * 36);
        });
        for (const ob of cart.obstacles || []) {
          if (!obstacleLive(cart, ob)) continue;
          const osx = ob.x - game.camX;
          if (osx < -60 || osx > VIEW_WIDTH + 60) continue;
          const oy = (cart.tracks[ob.track]?.y ?? trackY) - 24;
          punch(osx, oy, CAVE_MECH_CFG.CART_OBSTACLE_LIGHT_R);
        }
      }
      dctx.restore();

      ctx.drawImage(darkCanvas, 0, 0);
    }

    // 4. Junction sign above the darkness veil so it is readable
    renderMinecartJunction(game, ctx, m.mineDash);
  },
};

registerStageMechanic('cave', caveMechanic);
export default caveMechanic;
