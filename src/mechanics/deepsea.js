// T7.6: Abyssal Trench (Deepsea) Mechanics
// - Core Mechanic: Sleeping Giant Whale back battle (x >= 3800, bgS6WhaleFar/Mid).
//   Explosions add to whaleNoise (0..100). At 100, whale rolls for 3s tilting arena & sliding entities.
// - Segment: Octopus Ink Blindfight (fromX 5400 ~ toX 6800): 10s ink mask (propInkSplat + black veil),
//   leaving only glowing enemy eyes visible!

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import { hasAbility, FROG_ABILITIES_CFG } from '../systems/frogAbilities.js';
import { renderPanoramicBackdrop } from '../render/vfxRenderer.js';

export const DEEPSEA_MECH_CFG = {
  WHALE_START_X: 3800,
  NOISE_MAX: 100,
  NOISE_PER_EXPLOSION: 28,
  NOISE_DECAY_PER_SEC: 4.5,
  WHALE_ROLL_SEC: 3.0,
  WHALE_ROLL_DEG: 8.5,
  WHALE_ROLL_STUN_SEC: 2.0, // 巨鲸翻身震晕普通小怪时长(秒)
  WHALE_ROLL_COINS: 3,      // 巨鲸翻身震落金币数量
  INK_BLIND_SEC: 10.0,
  INK_DISPERSE_SEC: 1.5,    // 舌击/音爆主动吹散墨汁缩短时长(秒)
  INK_DISPERSE_CD: 1.2,     // 主动吹散墨汁冷却时间(秒)
  INK_HUD_Y: 88, // 墨汁倒计时条默认 Y 坐标
  INK_HUD_BANNER_Y: 110, // 非大横幅提示活跃时的倒计时条避让 Y 坐标
};

const deepseaMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'ink_blind', fromX: 5400, toX: 6800 };
    const m = {
      id: 'deepsea',
      onWhaleBack: false,
      whaleNoise: 0,
      whaleRollTimer: 0,
      whaleRollDir: 1,
      lastExplosions: game.runStats?.explosions || 0,
      // Octopus ink blind segment
      inkFromX: seg.fromX || 5400,
      inkToX: seg.toX || 6800,
      inkTriggered: false,
      inkBlindTimer: 0,
      inkMaskActive: false,
      inkDisperseCd: 0,
      addNoise(amount) {
        if (m.whaleRollTimer > 0) return;
        m.whaleNoise = Math.min(DEEPSEA_MECH_CFG.NOISE_MAX, m.whaleNoise + amount);
        if (m.whaleNoise >= DEEPSEA_MECH_CFG.NOISE_MAX) {
          m.whaleNoise = 0;
          m.whaleRollTimer = DEEPSEA_MECH_CFG.WHALE_ROLL_SEC;
          m.whaleRollDir = -m.whaleRollDir;
          game.shake = Math.max(game.shake, 13);
          game.audio.playBossWarning();
          game.showBanner('巨鲸被吵醒翻身!', '抓紧舌钩稳住身形，乘机收割晕眩山羊!', '#55e8ff', 2.2, 'warn');
          for (const e of game.enemies || []) {
            if (e.isMidBoss || e.type === 'bunker') continue;
            e.stunTimer = Math.max(e.stunTimer || 0, DEEPSEA_MECH_CFG.WHALE_ROLL_STUN_SEC);
            game.particles?.spawnHitSparks?.(e.x, e.y - (e.h || 56) * 0.5, '#7bf5ff', 5);
          }
          if (game.player) {
            game.spawnTadpoleCoins?.(game.player.x + 80, GROUND_Y - 120, DEEPSEA_MECH_CFG.WHALE_ROLL_COINS, 10);
          }
        }
      },
      triggerInkBlind(duration = DEEPSEA_MECH_CFG.INK_BLIND_SEC) {
        m.inkTriggered = true;
        m.inkBlindTimer = duration;
        m.inkMaskActive = true;
        game.audio.playExplosion(false);
        game.showBanner('章鱼墨汁喷射!', '紧盯发光眼点盲打，舌击/呱鸣可吹散墨汁!', '#b888ff', 2.2, 'warn');
      },
      disperseInk() {
        if (!m.inkMaskActive || m.inkBlindTimer <= 0 || m.inkDisperseCd > 0) return false;
        m.inkDisperseCd = DEEPSEA_MECH_CFG.INK_DISPERSE_CD;
        m.inkBlindTimer = Math.max(0, m.inkBlindTimer - DEEPSEA_MECH_CFG.INK_DISPERSE_SEC);
        m.inkMaskActive = m.inkBlindTimer > 0;
        if (game.player) {
          game.particles?.spawnBubble?.(game.player.x, game.player.y - 44, 10);
          game.particles?.addPopup?.(game.player.x, game.player.y - 92, '吹散墨汁!', '#9ef5ff', 1.15);
        }
        game.audio?.playSplash?.(false);
        return true;
      },
    };
    game.mechanic = m;
    game.disperseInk = m.disperseInk;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Sleeping Giant Whale Back (second half x >= 3800)
    m.onWhaleBack = p.x >= DEEPSEA_MECH_CFG.WHALE_START_X;
    const curExp = game.runStats?.explosions || 0;
    if (curExp > m.lastExplosions) {
      const delta = curExp - m.lastExplosions;
      m.lastExplosions = curExp;
      if (m.onWhaleBack) {
        m.addNoise(delta * DEEPSEA_MECH_CFG.NOISE_PER_EXPLOSION);
      }
    }

    if (m.whaleRollTimer > 0) {
      m.whaleRollTimer = Math.max(0, m.whaleRollTimer - dt);
      game.shake = Math.max(game.shake, 4);
      // Slide entities gently during whale roll unless swinging (water_master halves surge push)
      if (!p.swinging && !p.inSlug) {
        const surgeMult = hasAbility(game, 'water_master') ? FROG_ABILITIES_CFG.WATER_MASTER_SURGE_MULT : 1.0;
        p.x += m.whaleRollDir * 68 * surgeMult * dt;
      }
      for (const e of game.enemies) {
        if (!e.isMidBoss && e.type !== 'bunker') {
          e.x += m.whaleRollDir * 55 * dt;
        }
      }
    } else if (m.whaleNoise > 0) {
      m.whaleNoise = Math.max(0, m.whaleNoise - DEEPSEA_MECH_CFG.NOISE_DECAY_PER_SEC * dt);
    }

    // 2. Octopus Ink Blind Segment (fromX 5400 ~ toX 6800)
    if (!m.inkTriggered && !game.activeLockEncounter && p.x >= m.inkFromX && p.x <= m.inkToX) {
      m.triggerInkBlind(DEEPSEA_MECH_CFG.INK_BLIND_SEC);
    }
    if (m.inkDisperseCd > 0) m.inkDisperseCd = Math.max(0, m.inkDisperseCd - dt);
    if (m.inkBlindTimer > 0) {
      m.inkBlindTimer = Math.max(0, m.inkBlindTimer - dt);
      m.inkMaskActive = m.inkBlindTimer > 0;
    } else {
      m.inkMaskActive = false;
    }
  },

  getCameraTransform(game) {
    const m = game.mechanic;
    if (!m || m.whaleRollTimer <= 0) return null;
    const t = Math.sin((m.whaleRollTimer / DEEPSEA_MECH_CFG.WHALE_ROLL_SEC) * Math.PI);
    const deg = m.whaleRollDir * DEEPSEA_MECH_CFG.WHALE_ROLL_DEG * t;
    return { angle: (deg * Math.PI) / 180 };
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m || !m.onWhaleBack) return;

    const far = game.assets?.images?.bgS6WhaleFar;
    const mid = game.assets?.images?.bgS6WhaleMid;
    const startX = DEEPSEA_MECH_CFG.WHALE_START_X - 240;
    const endX = Math.max(startX + 1200, (game.stageLength || 8400) - VIEW_WIDTH);
    const prog = Math.max(0, Math.min(1, (game.camX - startX) / (endX - startX)));
    const swell = Math.sin((game.time || 0) * 1.3) * 4;
    // Panoramic non-mirrored deepsea whale vista (keeps the sleeping giant whale & coral reef whole — zero mirror seam!)
    renderPanoramicBackdrop(ctx, far, prog, {
      overscanX: 1.32,
      overscanY: 1.05,
      bobY: swell * 0.5,
    });
    renderPanoramicBackdrop(ctx, mid, prog, {
      overscanX: 1.56,
      overscanY: 1.05,
      bobY: swell,
    });
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // 1. Octopus Ink Blindness Overlay (only glowing enemy eyes & faint frog silhouette)
    if (m.inkMaskActive) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 6, 16, 0.90)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      // Varied rotated/flipped/scaled ink splats with slow viscous drip (never copy-pasted identical stamps!)
      const splat = game.assets?.images?.propInkSplat;
      if (splat) {
        const elapsed = Math.max(0, DEEPSEA_MECH_CFG.INK_BLIND_SEC - m.inkBlindTimer);
        const drip = Math.min(26, elapsed * 3.8);
        const blots = [
          { x: 165, y: 155 + drip * 0.9, w: 235, h: 195, rot: -0.48, sx: 1, sy: 1, a: 0.78 },
          { x: VIEW_WIDTH - 165, y: 220 + drip * 1.15, w: 260, h: 220, rot: 1.78, sx: -1, sy: 1, a: 0.74 },
          { x: VIEW_WIDTH * 0.48, y: 395 + drip * 0.75, w: 250, h: 205, rot: 3.32, sx: 1, sy: -1, a: 0.70 },
          { x: VIEW_WIDTH * 0.74, y: 108 + drip * 0.65, w: 145, h: 130, rot: -2.08, sx: -1, sy: -1, a: 0.56 },
          { x: 285, y: 385 + drip * 1.0, w: 155, h: 140, rot: 0.92, sx: 1, sy: 1, a: 0.58 },
        ];
        for (const bl of blots) {
          ctx.save();
          ctx.globalAlpha = bl.a;
          ctx.translate(bl.x, bl.y);
          ctx.rotate(bl.rot);
          ctx.scale(bl.sx, bl.sy);
          ctx.drawImage(splat, -bl.w * 0.5, -bl.h * 0.5, bl.w, bl.h);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // Faint frog safety ring around player
      const px = game.player.x - game.camX;
      const py = game.player.y - 40;
      const pGrad = ctx.createRadialGradient(px, py, 10, px, py, 75);
      pGrad.addColorStop(0, 'rgba(120, 255, 160, 0.28)');
      pGrad.addColorStop(1, 'rgba(120, 255, 160, 0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 75, 0, Math.PI * 2);
      ctx.fill();

      // Glowing enemy eyes!
      for (const e of game.enemies) {
        const ex = e.x - game.camX;
        if (ex < -30 || ex > VIEW_WIDTH + 30) continue;
        const ey = e.y - (e.h || 62) * 0.68;
        ctx.fillStyle = '#ff3b5c';
        ctx.shadowColor = '#ff3b5c';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(ex - 6, ey, 4.5, 0, Math.PI * 2);
        ctx.arc(ex + 6, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Submerged sea mines pulse dark-red warning rings over the ink veil
      const minePulse = 0.55 + 0.45 * Math.sin((game.time || 0) * 10);
      for (const h of game.hazards || []) {
        if (h.kind !== 'mine' || !h.alive) continue;
        const mx = h.x - game.camX;
        if (mx < -50 || mx > VIEW_WIDTH + 50) continue;
        const my = h.y + Math.sin(h.bob || 0) * 18;
        ctx.strokeStyle = `rgba(255, 56, 68, ${0.45 + minePulse * 0.45})`;
        ctx.lineWidth = 2.4;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(mx, my, 24 + minePulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = minePulse > 0.65 ? '#ff3b4a' : '#991824';
        ctx.shadowColor = '#ff3b4a';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Enemy bullets glow faintly so tongue swallow still works (defensive kind color-coding)
      for (const b of game.enemyBullets) {
        const bx = b.x - game.camX;
        const br = (b.r || 6) + 1;
        if (b.kind === 'ice') {
          ctx.fillStyle = '#7ce8ff';
          ctx.shadowColor = '#7ce8ff';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(bx, b.y - br - 2);
          ctx.lineTo(bx + br + 2, b.y);
          ctx.lineTo(bx, b.y + br + 2);
          ctx.lineTo(bx - br - 2, b.y);
          ctx.closePath();
          ctx.fill();
        } else {
          const bCol = b.kind === 'regress' ? '#8dff6b' : '#ffe55c';
          ctx.fillStyle = bCol;
          ctx.shadowColor = bCol;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(bx, b.y, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // 1. Octopus Ink Blind countdown badge — shifts down when slim warn banner is active
    if (m.inkMaskActive) {
      const hasSlimBanner = Boolean(game.banner && game.banner.timer > 0 && !game.banner.major);
      const badgeY = hasSlimBanner ? DEEPSEA_MECH_CFG.INK_HUD_BANNER_Y : DEEPSEA_MECH_CFG.INK_HUD_Y;
      ctx.save();
      ctx.fillStyle = 'rgba(18, 12, 34, 0.86)';
      ctx.strokeStyle = '#c29eff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(VIEW_WIDTH / 2 - 104, badgeY, 208, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0ccff';
      ctx.font = '700 13px "Microsoft YaHei", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`章鱼墨汁盲打 ${m.inkBlindTimer.toFixed(1)}s`, VIEW_WIDTH / 2, badgeY + 17);
      ctx.restore();
    }

    // 2. Whale Noise Meter — cleanly below right HUD card (y=94), zero overlap!
    if (m.onWhaleBack) {
      const bx = VIEW_WIDTH - 186;
      const by = 94;
      const bw = 172;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 18, 32, 0.84)';
      ctx.strokeStyle = m.whaleRollTimer > 0 ? '#ff6b6b' : '#55e8ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 30, 6);
      ctx.fill();
      ctx.stroke();
      const pct = m.whaleRollTimer > 0 ? 1 : m.whaleNoise / DEEPSEA_MECH_CFG.NOISE_MAX;
      ctx.fillStyle = m.whaleRollTimer > 0 ? '#ff5252' : '#4ce0ff';
      ctx.fillRect(bx + 6, by + 18, (bw - 12) * pct, 7);
      ctx.fillStyle = '#e6f9ff';
      ctx.font = '700 11px "Microsoft YaHei", Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(m.whaleRollTimer > 0 ? '巨鲸翻身中!' : `巨鲸吵闹值 ${Math.round(m.whaleNoise)}%`, bx + 8, by + 13);
      ctx.restore();
    }
  },
};

registerStageMechanic('deepsea', deepseaMechanic);
export default deepseaMechanic;
