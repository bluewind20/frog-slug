// T7.3: Emerald Oasis Mechanics
// - Core Mechanic: Tide Rise/Fall every 25s (2 levels: low / high).
//   Uses shared isInWater(): frog speed x1.5 in water; non-aquatic goats speed x0.5 & canFire = false.
// - Segment: Giant Lily Pad River Rafting (fromX 4200 ~ toX 5600, 20s auto-scroll rafting on propGiantLily with bgS3RiverFar)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { isStriderSeated } from '../systems/vehicles.js';
import { isInWater, applyWaterToEnemies, AQUATIC_OR_AIR_TYPES } from '../systems/frogAbilities.js';
import { markSpecialChallenge } from '../systems/scoring.js';
import { registerStageMechanic } from './index.js';
import { registerHudRect } from '../hud.js';
import {
  renderPanoramicBackdrop,
  renderOasisRaftRapidsVfx,
} from '../render/vfxRenderer.js';

export const OASIS_MECH_CFG = {
  TIDE_CYCLE_SEC: 25.0,
  LOW_WATER_Y: GROUND_Y + 40,
  HIGH_WATER_Y: GROUND_Y - 46,
  BOSS_FLOOD_Y: GROUND_Y - 64,
  RAFT_DURATION: 20.0,
  RAFT_SPEED: 110, // 大荷叶激流漂流推进速度(px/s，原 78 偏慢)
  RAFT_SPAWN_CD: 2.0, // 荷叶漂流动态刷怪间隔(秒，原 3.0)
  RAFT_WATER_Y: 432,
};

const oasisMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'lily_raft', fromX: 3900, toX: 5050 };
    const m = {
      id: 'oasis',
      tideLevel: 'low', // 'low' | 'high'
      tideTimer: OASIS_MECH_CFG.TIDE_CYCLE_SEC,
      targetWaterY: OASIS_MECH_CFG.LOW_WATER_Y,
      // Lily pad rafting segment
      raftState: 'ready', // 'ready' | 'active' | 'done'
      raftTimer: 0,
      raftFromX: seg.fromX || 3900,
      raftToX: seg.toX || 5050,
      raftX: seg.fromX || 3900,
      raftY: OASIS_MECH_CFG.RAFT_WATER_Y,
      raftSpawnCd: 0,
      raftDryRun: true,
      setTide(level, instant = false) {
        m.tideLevel = level === 'high' ? 'high' : 'low';
        m.targetWaterY = m.tideLevel === 'high' ? OASIS_MECH_CFG.HIGH_WATER_Y : OASIS_MECH_CFG.LOW_WATER_Y;
        m.tideTimer = OASIS_MECH_CFG.TIDE_CYCLE_SEC;
        if (instant) {
          game.waterLevelY = m.targetWaterY;
        }
        game.showBanner(
          m.tideLevel === 'high' ? '绿洲涨潮!' : '潮水退去!',
          m.tideLevel === 'high' ? '水中蛙速翻升，山羊哑火!' : '河床露出，全速推进!',
          '#55f0ff',
          1.8
        );
      },
    };
    game.waterLevelY = OASIS_MECH_CFG.LOW_WATER_Y;
    game.mechanic = m;
  },

  getIsolation(game) {
    const m = game.mechanic;
    if (m && m.raftState === 'active') {
      return {
        hideStagePlatforms: true,
        hideStagePows: true,
        hideStageProps: true,
        hideStageHazards: true,
        hideStageMidBg: true,
        hideStageGround: true,
        hideStageAnchors: true,
      };
    }
    return null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    if (game.hiddenZone?.active) return; // hidden room owns the water level
    const p = game.player;

    // 1. Tide Cycle every 25s
    if (m.raftState !== 'active') {
      let target = m.targetWaterY;
      if (m.bossFlood) {
        target = OASIS_MECH_CFG.BOSS_FLOOD_Y;
      } else {
        m.tideTimer -= dt;
        if (m.tideTimer <= 0) {
          m.setTide(m.tideLevel === 'high' ? 'low' : 'high', false);
          target = m.targetWaterY;
        }
      }
      // Smoothly interpolate water level
      const curY = typeof game.waterLevelY === 'number' ? game.waterLevelY : OASIS_MECH_CFG.LOW_WATER_Y;
      const diff = target - curY;
      if (Math.abs(diff) < 2) {
        game.waterLevelY = target;
      } else {
        game.waterLevelY = curY + Math.sign(diff) * Math.min(Math.abs(diff), 95 * dt);
      }
    }

    // Pre-rise warning: bubbles + light shake in the last 3s of low tide
    if (m.raftState !== 'active' && !m.bossFlood && m.tideLevel === 'low' && m.tideTimer <= 3 && m.tideTimer > 0) {
      m._warnCd = (m._warnCd || 0) - dt;
      if (m._warnCd <= 0) {
        m._warnCd = 0.25;
        const bx = game.camX + 40 + game.nextFxRandom() * (VIEW_WIDTH - 80);
        game.particles.spawnBubble(bx, GROUND_Y - 4, 3 + Math.floor(game.nextFxRandom() * 3));
        game.shake = Math.max(game.shake || 0, 1.5);
      }
    }

    // Apply water effects to enemies using shared isInWater()
    applyWaterToEnemies(game, dt);

    // 2. Giant Lily Pad River Rafting Segment (fromX 3600 ~ toX 4750)
    if (m.raftState === 'ready' && !game.activeLockEncounter && p.x >= m.raftFromX && p.x <= m.raftToX) {
      m.raftState = 'active';
      m.raftTimer = OASIS_MECH_CFG.RAFT_DURATION;
      m.raftX = Math.max(m.raftFromX, p.x);
      m.raftY = OASIS_MECH_CFG.RAFT_WATER_Y;
      m.raftSpawnCd = 1.4;
      m.raftDryRun = true;
      if (game.tongue && game.tongue.state === 'attached') {
        game.tongue.state = 'ready';
        game.tongue.attach = null;
      }
      p.swinging = false;
      // Clear ground-bound enemies left on shore so none float over open river rapids
      if (Array.isArray(game.enemies)) {
        game.enemies = game.enemies.filter((e) => (e.type !== 'bunker' && AQUATIC_OR_AIR_TYPES.has(e.type)) || e.parachute);
      }
      game.waterLevelY = OASIS_MECH_CFG.RAFT_WATER_Y + 6;
      game.showBanner('大荷叶激流漂流!', '击退两岸拦截山羊!', '#7dff6b', 2.2);
      game.audio.playPickup(false);
    } else if (m.raftState === 'active') {
      m.raftTimer -= dt;
      m.raftX += OASIS_MECH_CFG.RAFT_SPEED * dt;
      game.waterLevelY = OASIS_MECH_CFG.RAFT_WATER_Y + 6 + Math.sin(game.time * 4) * 3;

      // Carry player along with the giant lily pad if near it
      const onRaft = Math.abs(p.x - m.raftX) < 110 && p.y >= m.raftY - 12 && p.y <= m.raftY + 18;
      const striderSkim = isStriderSeated(game); // W6-M7 S3: strider skims the river itself, never rides the pad
      if (!striderSkim && Math.abs(p.x - m.raftX) < 110 && p.y >= m.raftY - 12) {
        p.x += OASIS_MECH_CFG.RAFT_SPEED * dt;
        if (p.vy >= 0) {
          p.y = m.raftY - 4;
          p.vy = 0;
          p.onGround = true;
        }
      } else if (!striderSkim && !onRaft && isInWater(game, p)) {
        m.raftDryRun = false;
      }

      // Advance camera smoothly with raft
      const desiredCam = Math.max(game.camMinX, Math.min(game.camMaxX, m.raftX - 240));
      game.camX = Math.max(game.camX, desiredCam);
      game.camMinX = Math.max(game.camMinX, game.camX - 40);

      // Periodic river ambusher spawns (aquatic divers & airborne jets — never ground goats hovering in mid-air!)
      m.raftSpawnCd -= dt;
      if (m.raftSpawnCd <= 0 && game.enemies.length < 5) {
        m.raftSpawnCd = OASIS_MECH_CFG.RAFT_SPAWN_CD;
        const spawnJet = game.nextRandom() < 0.55;
        game._spawnEnemy({
          type: spawnJet ? 'jet' : 'diver',
          x: game.camX + VIEW_WIDTH + 30,
          y: spawnJet ? (165 + game.nextRandom() * 70) : GROUND_Y,
        });
      }

      if (m.raftTimer <= 0 || m.raftX >= m.raftToX || p.x >= m.raftToX) {
        m.raftState = 'done';
        game.waterLevelY = m.targetWaterY;
        game.addScore(1000, p.x, p.y - 80, '激流漂流通关 +1000', '#7dff6b');
        if (m.raftDryRun) {
          markSpecialChallenge(game, '专属奖章：激流凌波！');
        }
        game.showBanner('靠岸登陆!', '绿洲鳄羊艇就在前方!', '#7dff6b', 1.8);
      }
    }
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    if (m.raftState === 'active') {
      const riverBg = game.assets?.images?.bgS3RiverFar;
      if (riverBg) {
        const span = Math.max(400, (m.raftToX || 4750) - (m.raftFromX || 3600));
        const prog = Math.max(0, Math.min(1, (m.raftX - (m.raftFromX || 3600)) / span));
        renderPanoramicBackdrop(ctx, riverBg, prog, {
          overscanX: 1.34,
          overscanY: 1.04,
          bobY: Math.sin(game.time * 2.4) * 3,
        });
      }
      // High-speed non-repeating river rapids foam, drifting lotus leaves & spray
      renderOasisRaftRapidsVfx(ctx, game.time * 175 + (m.raftX - (m.raftFromX || 3600)) * 0.6, game.time || 0, game.assets?.images);

      // Render giant lily pad raft UNDER player feet so hero stands clearly on top of it!
      const sx = m.raftX - game.camX;
      const bob = Math.sin(game.time * 6) * 4;
      const lilyImg = game.assets?.images?.propGiantLily;
      ctx.save();
      if (lilyImg) {
        ctx.drawImage(lilyImg, sx - 88, m.raftY - 26 + bob, 176, 62);
      } else {
        ctx.fillStyle = '#3dc95e';
        ctx.beginPath();
        ctx.ellipse(sx, m.raftY + bob, 78, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  },

  onRenderFg(game, ctx) {
    if (!game.mechanic || !Array.isArray(game.enemies)) return;
    const dImg = game.assets?.images?.art3_ui_doused;
    for (const e of game.enemies) {
      if (!e._waterSlow) continue;
      const ix = e.x - game.camX + 20;
      const iy = e.y - 100 + Math.sin((game.time || 0) * 4) * 2;
      if (ix < -20 || ix > VIEW_WIDTH + 20) continue;
      ctx.save();
      ctx.translate(ix, iy);
      if (dImg) {
        ctx.drawImage(dImg, -11, -11, 22, 22);
      } else {
        // Water drop icon (~9x13)
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.bezierCurveTo(1.5, -3.5, 4.5, -0.5, 4.5, 2.5);
        ctx.arc(0, 2.5, 4.5, 0, Math.PI, false);
        ctx.bezierCurveTo(-4.5, -0.5, -1.5, -3.5, 0, -6.5);
        ctx.closePath();
        ctx.fillStyle = '#8fdcff';
        ctx.strokeStyle = '#1f4f9a';
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-1.6, 1.6, 1.2, 0, Math.PI * 2);
        ctx.fill();
        // Red slash: gun flooded
        ctx.strokeStyle = '#ff3b3b';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 8);
        ctx.lineTo(6, -7);
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m || m.raftState === 'active') return;
    if (game.hiddenZone?.active) return; // hidden room: no level tide HUD
    const n = Math.max(0, Math.ceil(m.tideTimer));
    let text;
    let color;
    let blink = false;
    if (m.bossFlood) {
      text = 'Boss 洪水 · 最高潮位';
      color = '#55f0ff';
    } else if (m.tideLevel === 'low') {
      if (m.tideTimer <= 3) {
        text = `潮水将至 ${n}s!`;
        color = '#ff9a2e';
        blink = true;
      } else {
        text = `退潮 · ${n}s 后涨潮`;
        color = '#55f0ff';
      }
    } else {
      text = `涨潮 · 山羊哑火 ${n}s`;
      color = '#3dffb0';
    }
    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 12, 0.84)';
    ctx.strokeStyle = blink && Math.floor((game.time || 0) * 8) % 2 === 0 ? 'rgba(255, 154, 46, 0.25)' : color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // slim banner strip occupies y76..104: drop below it while it is showing
    const bn = game.banner;
    const boxY = bn && bn.timer > 0 && !bn.major ? 108 : 88;
    registerHudRect({ id: 'tideBadge', x: VIEW_WIDTH / 2 - 114, y: boxY, w: 228, h: 26 });
    ctx.roundRect(VIEW_WIDTH / 2 - 114, boxY, 228, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '700 13px "Microsoft YaHei", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW_WIDTH / 2, boxY + 18);
    ctx.restore();
  },
};

registerStageMechanic('oasis', oasisMechanic);
export default oasisMechanic;
