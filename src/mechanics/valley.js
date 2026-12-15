// T7.1: Ironhorn Valley Mechanics
// - Core Mechanic: Goat Stampede every 40~60s (3s warning tremor -> ground herd rush, dmg 20; safe at y < 380 or tongue swing; T11 croak disperses)
// - Segment: Bridge Collapse Freefall (fromX 5450 ~ toX 6500, 15s half-gravity aerial shooting with falling debris & bgS1BridgeFar)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import {
  createMinecart, updateMinecart, minecartIsolation, renderMinecartRails, renderMinecartFg,
} from './segments/minecart.js';
import { renderStampedeWarningVfx, renderPanoramicBackdrop } from '../render/vfxRenderer.js';

export const VALLEY_MECH_CFG = {
  STAMPEDE_FIRST_MIN_SEC: 22, // 首轮羊群踩踏最短等待(秒，落在首个高台+机甲区域)
  STAMPEDE_FIRST_MAX_SEC: 28, // 首轮羊群踩踏最长等待(秒)
  STAMPEDE_MIN_INTERVAL: 40,
  STAMPEDE_MAX_INTERVAL: 60,
  STAMPEDE_WARN_SEC: 3.0,
  STAMPEDE_ACTIVE_SEC: 4.5,
  STAMPEDE_DAMAGE: 20,
  STAMPEDE_SAFE_Y: 380,
  STAMPEDE_SPEED: 540,
  BRIDGE_DURATION: 11.5, // 断桥低重力空战时长(秒，与 5450..6080 区间匹配)
  BRIDGE_AIR_SPAWN_CD: 1.8, // 断桥低重力空战空中敌兵刷新间隔(秒)
  BRIDGE_GRAVITY_MULT: 0.5,
  UPDRAFT_BOUNCE_VY: -640, // at 0.5x gravity (760) rises ~270px, reaches the floating slabs
};

function spawnStampedeGoats(game, m) {
  m.herd = [];
  const startX = game.camX + VIEW_WIDTH + 60;
  for (let i = 0; i < 11; i++) {
    m.herd.push({
      x: startX + i * 92 + (i % 2) * 28,
      y: GROUND_Y - (i % 3) * 14,
      vx: -(VALLEY_MECH_CFG.STAMPEDE_SPEED + (i % 3) * 45),
      phase: i * 0.7,
      scale: 0.92 + (i % 3) * 0.1,
    });
  }
}

function nextInterval(game) {
  const r = game.nextRandom();
  return VALLEY_MECH_CFG.STAMPEDE_MIN_INTERVAL +
    r * (VALLEY_MECH_CFG.STAMPEDE_MAX_INTERVAL - VALLEY_MECH_CFG.STAMPEDE_MIN_INTERVAL);
}

const valleyMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'bridge_fall', fromX: 5450, toX: 6080 };
    const m = {
      id: 'valley',
      // Stampede state
      stampedeState: 'idle', // 'idle' | 'warning' | 'active'
      stampedeTimer: VALLEY_MECH_CFG.STAMPEDE_FIRST_MIN_SEC +
        game.nextRandom() * (VALLEY_MECH_CFG.STAMPEDE_FIRST_MAX_SEC - VALLEY_MECH_CFG.STAMPEDE_FIRST_MIN_SEC),
      stampedeWarnTimer: 0,
      stampedeActiveTimer: 0,
      stampedeHitCd: 0,
      herd: [],
      dispersedCount: 0,
      // Bridge collapse segment
      bridgeState: 'ready', // 'ready' | 'active' | 'done'
      bridgeTimer: 0,
      bridgeFromX: seg.fromX || 5450,
      bridgeToX: seg.toX || 6080,
      bridgePlatforms: [],
      // W6-M6 S4: route B minecart dash (created on route fork). Mirrors cave naming: cartState 'ready'|'active'|'done'.
      // The cart is not a slug vehicle (never sets player.inSlug), so the 'no_vehicle' medal is unaffected by route B.
      mineDash: null,
      cartState: 'disabled',
      debris: [],
      bridgeAirSpawnCd: 0,
      triggerStampede(immediateActive = false) {
        if (immediateActive) {
          m.stampedeState = 'active';
          m.stampedeWarnTimer = 0;
          m.stampedeActiveTimer = VALLEY_MECH_CFG.STAMPEDE_ACTIVE_SEC;
          m.stampedeHitCd = 0;
          spawnStampedeGoats(game, m);
        } else {
          m.stampedeState = 'warning';
          m.stampedeWarnTimer = VALLEY_MECH_CFG.STAMPEDE_WARN_SEC;
          game.shake = Math.max(game.shake, 7);
          game.showBanner('羊群大踩踏来袭!', '快上高台或用舌钩悬空!', '#ff9b42', 2.4, 'warn');
          game.audio.playBossWarning();
        }
      },
    };

    game.mechanic = m;
    game.disperseStampede = () => {
      if (m.stampedeState === 'active' || m.stampedeState === 'warning') {
        m.stampedeState = 'idle';
        m.stampedeWarnTimer = 0;
        m.stampedeActiveTimer = 0;
        m.stampedeTimer = nextInterval(game);
        for (const g of m.herd) {
          game.particles.spawnDust(g.x, g.y - 24, 5);
        }
        m.herd = [];
        m.dispersedCount += 1;
        game.addScore(500, game.player.x, game.player.y - 95, '吓散羊群 +500', '#b8ff6b');
        return true;
      }
      return false;
    };
  },

  getIsolation(game) {
    const m = game.mechanic;
    const cartIso = m && minecartIsolation(m.mineDash);
    if (cartIso) return cartIso;
    if (m && m.bridgeState === 'active') {
      return {
        hideStagePlatforms: true,
        hideStagePows: true,
        hideStageProps: true,
        hideStageHazards: true,
        hideStageMidBg: true,
        hideStageGround: true,
        customPlatforms: m.bridgePlatforms || [],
      };
    }
    return null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 0. Route B minecart dash (also pauses the stampede: no ground herd inside the mine)
    if (m.mineDash) {
      updateMinecart(game, m.mineDash, dt, m);
      m.cartState = m.mineDash.state;
    }

    // 1. Goat Stampede Cycle (paused during boss fight, bridge collapse or mine cart)
    if (!game.boss?.active && m.bridgeState !== 'active' && m.cartState !== 'active') {
      if (m.stampedeState === 'idle') {
        m.stampedeTimer -= dt;
        if (m.stampedeTimer <= 0) {
          m.triggerStampede(false);
        }
      } else if (m.stampedeState === 'warning') {
        m.stampedeWarnTimer -= dt;
        game.shake = Math.max(game.shake, 4.5);
        if (game.nextFxRandom() < 0.35) {
          game.particles.spawnDust(game.camX + VIEW_WIDTH - 20, GROUND_Y - 10, 2);
        }
        if (m.stampedeWarnTimer <= 0) {
          m.stampedeState = 'active';
          m.stampedeActiveTimer = VALLEY_MECH_CFG.STAMPEDE_ACTIVE_SEC;
          m.stampedeHitCd = 0;
          spawnStampedeGoats(game, m);
          game.shake = Math.max(game.shake, 11);
          game.audio.playExplosion(false);
        }
      } else if (m.stampedeState === 'active') {
        m.stampedeActiveTimer -= dt;
        if (m.stampedeHitCd > 0) m.stampedeHitCd -= dt;
        game.shake = Math.max(game.shake, 5.5);

        for (const g of m.herd) {
          g.x += g.vx * dt;
          g.phase += dt * 16;
          if (game.nextFxRandom() < 0.2) {
            game.particles.spawnDust(g.x + 20, g.y, 1);
          }
          // Hit player only if on ground / below safe Y and not swinging
          if (
            m.stampedeHitCd <= 0 &&
            !p.swinging &&
            p.y >= VALLEY_MECH_CFG.STAMPEDE_SAFE_Y &&
            Math.abs(g.x - p.x) < 42 - (22 - game._playerHurtBox().halfW)
          ) {
            game.hurtPlayer(VALLEY_MECH_CFG.STAMPEDE_DAMAGE);
            m.stampedeHitCd = 0.85;
          }
        }

        if (m.stampedeActiveTimer <= 0) {
          m.stampedeState = 'idle';
          m.herd = [];
          m.stampedeTimer = nextInterval(game);
        }
      }
    }

    // 2. Bridge Collapse Segment (15s half-gravity aerial shooting)
    // Wait until any active locked encounter (e.g. v_midboss) is cleared!
    if (m.bridgeState === 'ready' && !game.activeLockEncounter && p.x >= m.bridgeFromX && p.x <= m.bridgeToX) {
      m.bridgeState = 'active';
      m.bridgeTimer = VALLEY_MECH_CFG.BRIDGE_DURATION;
      m.bridgeAirSpawnCd = 1.2;
      game.setMechanicGravityMult(VALLEY_MECH_CFG.BRIDGE_GRAVITY_MULT);
      game.shake = Math.max(game.shake, 14);
      game.audio.playExplosion(true);
      game.showBanner('石桥崩塌!', '低重力空中激战！', '#ffd84d', 2.4, 'warn');

      // Spawn floating broken bridge stone slabs so player leaps across drifting stonework (no ground legs!)
      m.bridgePlatforms = [
        { x: 5490, y: 375, w: 155, style: 'stone_float' },
        { x: 5665, y: 315, w: 155, style: 'stone_float' },
        { x: 5840, y: 365, w: 155, style: 'stone_float' },
        { x: 6010, y: 315, w: 155, style: 'stone_float' },
      ];

      // Spawn floating debris chunks
      m.debris = [];
      for (let i = 0; i < 10; i++) {
        m.debris.push({
          x: p.x - 160 + i * 140,
          y: 120 + (i % 4) * 110,
          vy: 28 + (i % 3) * 16,
          rot: (i * 0.6) % (Math.PI * 2),
          vrot: (i % 2 === 0 ? 1 : -1) * 0.7,
          scale: 0.75 + (i % 3) * 0.25,
        });
      }

      // Add extra mid-air grapple anchors along the collapse zone
      for (let ax = m.bridgeFromX + 180; ax < m.bridgeToX; ax += 260) {
        game.anchors.push({ x: ax, y: 155, tempBridge: true });
      }
      // Give player an upward lift on bridge break
      p.vy = Math.min(p.vy, -240);
    } else if (m.bridgeState === 'active') {
      m.bridgeTimer -= dt;
      game.setMechanicGravityMult(VALLEY_MECH_CFG.BRIDGE_GRAVITY_MULT);

      // Update debris
      for (const d of m.debris) {
        d.y += d.vy * dt;
        d.rot += d.vrot * dt;
        if (d.y > VIEW_HEIGHT + 60) {
          d.y = -40;
          d.x = game.camX + 80 + game.nextFxRandom() * (VIEW_WIDTH - 160);
        }
      }

      // Spawn aerial targets while falling
      m.bridgeAirSpawnCd -= dt;
      if (m.bridgeAirSpawnCd <= 0 && game.enemies.length < 6) {
        m.bridgeAirSpawnCd = VALLEY_MECH_CFG.BRIDGE_AIR_SPAWN_CD;
        const airType = game.nextRandom() < 0.6 ? 'jet' : 'ufo';
        game._spawnEnemy({
          type: airType,
          x: game.camX + VIEW_WIDTH + 40,
          y: 160 + game.nextRandom() * 170,
        });
      }

      // Canyon updraft: landing on the mist surface bounces the frog back up (no damage, no ground to stand on)
      if (m.updraftFx > 0) m.updraftFx = Math.max(0, m.updraftFx - dt);
      if (!p.inSlug && (p.y >= GROUND_Y - 2 || (p.vy > 0 && p.y + p.vy * dt * 1.5 >= GROUND_Y - 2))) {
        m.updraftBounceCount = (m.updraftBounceCount || 0) + 1;
        p.y = GROUND_Y - 8;
        p.vy = VALLEY_MECH_CFG.UPDRAFT_BOUNCE_VY;
        p.onGround = false;
        m.updraftFx = 0.4;
        m.updraftFxX = p.x;
        for (let i = 0; i < 8; i++) {
          game.particles.spawnDust(p.x - 18 + i * 5, GROUND_Y, 1);
        }
        game.particles.spawnHitSparks(p.x, GROUND_Y - 6, '#ffffff', 8);
        if (!(game.time - (m.updraftPopupAt ?? -99) < 1.2)) {
          m.updraftPopupAt = game.time;
          game.particles.addPopup(p.x, GROUND_Y - 54, '上升气流!', '#ffffff', 0.95);
        }
        game.audio.playJump(false);
      }

      if (m.bridgeTimer <= 0 || p.x >= m.bridgeToX) {
        m.bridgeState = 'done';
        m.debris = [];
        m.bridgePlatforms = [];
        game.setMechanicGravityMult(1.0);
        game.showBanner('安全着陆!', '继续向铁角主阵推进!', '#7dff6b', 1.8);
      }
    }
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;
    if (m.mineDash) renderMinecartRails(game, ctx, m.mineDash);

    // During bridge collapse segment, render panoramic non-mirrored canyon backdrop + updraft mist
    if (m.bridgeState === 'active') {
      const bridgeBg = game.assets?.images?.bgS1BridgeFar;
      if (bridgeBg) {
        const span = Math.max(400, (m.bridgeToX || 6500) - (m.bridgeFromX || 5450));
        const prog = Math.max(0, Math.min(1, (game.camX - ((m.bridgeFromX || 5450) - 240)) / span));
        const bobY = Math.sin(game.time * 1.4) * 12;
        renderPanoramicBackdrop(ctx, bridgeBg, prog, {
          overscanX: 1.28,
          overscanY: 1.08,
          bobY,
        });
      }

      // Canyon updraft cloud cushion & mist along bottom so low-gravity ground line feels naturally supported
      ctx.save();
      const mistGrad = ctx.createLinearGradient(0, GROUND_Y - 46, 0, VIEW_HEIGHT);
      mistGrad.addColorStop(0, 'rgba(218, 236, 250, 0)');
      mistGrad.addColorStop(0.45, 'rgba(205, 225, 242, 0.55)');
      mistGrad.addColorStop(1, 'rgba(170, 198, 224, 0.92)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, GROUND_Y - 46, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y + 46);

      // Canyon updraft clouds along bottom chasm (use vfx3_cloud_0..2 sprites when loaded; fallback to soft radial mist)
      const cImgs = [0, 1, 2].map((k) => game.assets?.images?.[`vfx3_cloud_${k}`]).filter(Boolean);
      if (cImgs.length > 0) {
        ctx.globalAlpha = 0.85;
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 155 - (game.time * 38 + game.camX * 0.35)) % (VIEW_WIDTH + 220) + (VIEW_WIDTH + 220)) % (VIEW_WIDTH + 220) - 110;
          const cy = GROUND_Y + 18 + Math.sin(game.time * 2.0 + i) * 7;
          const ci = cImgs[i % cImgs.length];
          const cw = 210 + (i % 3) * 24;
          const ch = cw * (ci.height / ci.width);
          ctx.drawImage(ci, cx - cw / 2, cy - ch * 0.55, cw, ch);
        }
        ctx.globalAlpha = 1;
      } else {
        for (let i = 0; i < 8; i++) {
          const cx = ((i * 155 - (game.time * 38 + game.camX * 0.35)) % (VIEW_WIDTH + 220) + (VIEW_WIDTH + 220)) % (VIEW_WIDTH + 220) - 110;
          const cy = GROUND_Y + 26 + Math.sin(game.time * 2.0 + i) * 7;
          const cg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
          cg.addColorStop(0, 'rgba(245, 250, 255, 0.72)');
          cg.addColorStop(0.55, 'rgba(225, 240, 252, 0.32)');
          cg.addColorStop(1, 'rgba(210, 232, 248, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, cy, 118, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle rising wind streaks signaling low-gravity canyon updraft
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const wx = (i * 89 + 25) % VIEW_WIDTH;
        const wy = VIEW_HEIGHT - ((game.time * 290 + i * 73) % (VIEW_HEIGHT + 60));
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx, wy + 34);
        ctx.stroke();
      }
      ctx.restore();

      // Updraft column at the last bounce point (0.4s fade)
      if (m.updraftFx > 0) {
        const k = m.updraftFx / 0.4;
        const ux = (m.updraftFxX || 0) - game.camX;
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = -3; i <= 3; i++) {
          const h = 150 + (3 - Math.abs(i)) * 38 + (1 - k) * 60;
          const x0 = ux + i * 11;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.55 * k).toFixed(3)})`;
          ctx.lineWidth = 3 - Math.abs(i) * 0.4;
          ctx.beginPath();
          ctx.moveTo(x0, GROUND_Y);
          ctx.quadraticCurveTo(x0 + Math.sin(game.time * 14 + i) * 8, GROUND_Y - h * 0.5, x0 + i * 2, GROUND_Y - h);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Render falling bridge debris using TA2a propBridgeDebris
      const debrisImg = game.assets?.images?.propBridgeDebris;
      for (const d of m.debris) {
        const sx = d.x - game.camX;
        if (sx < -100 || sx > VIEW_WIDTH + 100) continue;
        ctx.save();
        ctx.translate(sx, d.y);
        ctx.rotate(d.rot);
        if (debrisImg) {
          const sz = 68 * d.scale;
          ctx.drawImage(debrisImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = '#7a7568';
          ctx.fillRect(-24, -14, 48, 28);
        }
        ctx.restore();
      }
    }
  },

  // W6-M6: route B (mine) disables the bridge segment and arms the minecart dash.
  onRouteChange(game, key, def, phase) {
    const m = game.mechanic;
    if (!m) return;
    if (phase === 'fork' && key === 'B') {
      m.bridgeState = 'disabled';
      const seg = def && def.segment;
      if (seg && seg.type === 'mine_dash') {
        m.mineDash = createMinecart(seg);
        m.cartState = 'ready';
      }
    }
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;
    if (m.mineDash) renderMinecartFg(game, ctx, m.mineDash);

    // Mine route: warm lamp glows along the tunnel (route theme darkens the background)
    const rt = game.route;
    if (rt && rt.chosen === 'B' && rt.inRoute) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const t = game.time || 0;
      const first = Math.floor((game.camX - 60) / 260);
      for (let k = first; k <= first + 5; k++) {
        const wx = k * 260 + 130;
        if (wx < rt.def.forkX || wx > rt.def.mergeX) continue;
        const sx = wx - game.camX;
        const flick = 0.85 + 0.15 * Math.sin(t * 9 + k * 2.1);
        const g = ctx.createRadialGradient(sx, 120, 4, sx, 120, 150);
        g.addColorStop(0, `rgba(255,190,90,${0.38 * flick})`);
        g.addColorStop(1, 'rgba(255,150,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - 150, 0, 300, 300);
        ctx.fillStyle = `rgba(255,214,130,${0.9 * flick})`;
        ctx.fillRect(sx - 3, 112, 6, 10);
      }
      ctx.restore();
    }

    // Stampede warning banner / indicator on right edge
    if (m.stampedeState === 'warning') {
      renderStampedeWarningVfx(ctx, game.time || 0, m.stampedeWarnTimer, game.assets?.images);
    }

    // Active stampeding goat herd
    if (m.stampedeState === 'active' && m.herd.length > 0) {
      const img1 = game.assets?.images?.goatCharge1;
      const img2 = game.assets?.images?.goatCharge2;
      for (const g of m.herd) {
        const sx = g.x - game.camX;
        if (sx < -120 || sx > VIEW_WIDTH + 120) continue;
        const hop = Math.abs(Math.sin(g.phase)) * 12;
        const img = Math.floor(g.phase) % 2 === 0 ? img1 : img2;
        if (img) {
          const h = 84 * g.scale;
          const w = (img.width / img.height) * h;
          ctx.drawImage(img, sx - w / 2, g.y - h - hop, w, h);
        }
      }
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m || m.bridgeState !== 'active') return;
    // Positioned cleanly below center progress bar (y=88) — zero HUD overlap!
    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 12, 0.84)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 114, 88, 228, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 13px "Microsoft YaHei", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`断桥低重力空战 ${Math.max(0, m.bridgeTimer).toFixed(1)}s`, VIEW_WIDTH / 2, 106);
    ctx.restore();
  },
};

registerStageMechanic('valley', valleyMechanic);
export default valleyMechanic;
