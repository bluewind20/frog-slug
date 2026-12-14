// T7.8: Galactic Citadel (Space) Mechanics
// - Core Mechanic: Low gravity (40% standard), 4 Gravity Wells bending both player & enemy bullets,
//   floating meteors (propMeteor1~3) grabbable by frog tongue to hurl at enemies!
// - Segment: Rotating Space Station (fromX 7200 ~ toX 8600, bgS8StationFar, slow visual rotation
//   with synchronized rotating gravity vector gravityVec = { gx, gy })

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { markSpecialChallenge } from '../systems/scoring.js';
import { registerStageMechanic } from './index.js';
import { renderGravityWellVfx, renderPanoramicBackdrop } from '../render/vfxRenderer.js';

// Station deck floor drawn in world coords so the frame rotation never exposes a bottom edge
function renderStationDeck(game, ctx) {
  const camX = game.camX || 0;
  const x0 = -220;
  const x1 = VIEW_WIDTH + 220;
  const bottom = VIEW_HEIGHT + 80;
  ctx.save();
  const metal = ctx.createLinearGradient(0, GROUND_Y, 0, bottom);
  metal.addColorStop(0, '#2b3a4d');
  metal.addColorStop(0.35, '#18212e');
  metal.addColorStop(1, '#0b0f17');
  ctx.fillStyle = metal;
  ctx.fillRect(x0, GROUND_Y, x1 - x0, bottom - GROUND_Y);

  const img = game.assets?.images?.platSpaceDeck;
  if (img && img.width > 0 && img.height > 0) {
    const th = 56;
    const tw = Math.max(32, Math.round((img.width / img.height) * th));
    const off = ((camX % tw) + tw) % tw;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, GROUND_Y, x1 - x0, th);
    ctx.clip();
    for (let x = x0 - off; x < x1; x += tw) ctx.drawImage(img, x, GROUND_Y, tw, th);
    ctx.restore();
  } else {
    ctx.fillStyle = '#34465c';
    ctx.fillRect(x0, GROUND_Y, x1 - x0, 14);
  }
  // panel seams
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  const seam = 120;
  const so = ((camX % seam) + seam) % seam;
  for (let x = x0 - so; x < x1; x += seam) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 60);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  // cyan indicator light strips (scroll with camera)
  const step = 80;
  const lo = ((camX % step) + step) % step;
  const pulse = 0.65 + 0.35 * Math.sin((game.time || 0) * 3);
  for (let x = x0 - lo; x < x1; x += step) {
    ctx.fillStyle = `rgba(90, 240, 255, ${(0.55 * pulse).toFixed(3)})`;
    ctx.fillRect(x + 24, GROUND_Y + 34, 32, 4);
    ctx.fillStyle = 'rgba(160, 250, 255, 0.9)';
    ctx.fillRect(x + 28, GROUND_Y + 35, 24, 2);
  }
  // top edge highlight
  ctx.fillStyle = 'rgba(190, 240, 255, 0.85)';
  ctx.fillRect(x0, GROUND_Y, x1 - x0, 2);
  ctx.fillStyle = 'rgba(90, 220, 255, 0.25)';
  ctx.fillRect(x0, GROUND_Y + 2, x1 - x0, 3);
  ctx.restore();
}

export const SPACE_MECH_CFG = {
  STANDARD_GRAVITY: 1520,
  LOW_GRAVITY_MULT: 0.4, // 40% gravity -> 608
  WELL_RADIUS: 240,
  WELL_STRENGTH: 1850,
  STATION_ROT_SPEED: 0.35, // rad/s
  METEOR_THROW_DMG: 16,
};

const spaceMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'rotating_station', fromX: 7200, toX: 8600 };
    const lowG = SPACE_MECH_CFG.STANDARD_GRAVITY * SPACE_MECH_CFG.LOW_GRAVITY_MULT;
    game.setGravityBase(lowG);
    game.setMechanicGravityMult(1.0);

    const gravityWells = [
      { x: 1180, y: 260, r: SPACE_MECH_CFG.WELL_RADIUS, strength: SPACE_MECH_CFG.WELL_STRENGTH },
      { x: 2880, y: 250, r: SPACE_MECH_CFG.WELL_RADIUS, strength: SPACE_MECH_CFG.WELL_STRENGTH },
      { x: 4620, y: 270, r: SPACE_MECH_CFG.WELL_RADIUS, strength: SPACE_MECH_CFG.WELL_STRENGTH },
      { x: 6420, y: 255, r: SPACE_MECH_CFG.WELL_RADIUS, strength: SPACE_MECH_CFG.WELL_STRENGTH },
    ];

    const meteors = [];
    const meteorKeys = ['propMeteor1', 'propMeteor2', 'propMeteor3'];
    for (let i = 0; i < 12; i++) {
      const mx = 520 + i * 740;
      meteors.push({
        x: mx,
        y: 195 + (i % 3) * 65,
        vx: 0,
        vy: 0,
        rot: i * 0.8,
        spriteKey: meteorKeys[i % 3],
        thrown: false,
        alive: true,
        respawnTimer: 0,
      });
    }

    const m = {
      id: 'space',
      baseLowGravity: lowG,
      gravityWells,
      meteors,
      meteorsThrown: 0,
      // Rotating station segment
      stationFromX: seg.fromX || 7200,
      stationToX: seg.toX || 8600,
      inStation: false,
      airlockEntered: false,
      airlockTimer: 0,
      stationAngle: 0,
      gravityVec: { gx: 0, gy: lowG },
    };
    game.mechanic = m;
  },

  getIsolation(game) {
    const m = game.mechanic;
    if (m && m.inStation) {
      return {
        hideStageMidBg: true,
      };
    }
    return null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Gravity Wells bend both player & enemy bullets
    const bendBullets = (list) => {
      for (const b of list) {
        for (const w of m.gravityWells) {
          const dx = w.x - b.x;
          const dy = w.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 18 && dist < w.r) {
            const pull = (w.strength * (1 - dist / w.r)) * dt;
            b.vx += (dx / dist) * pull;
            b.vy += (dy / dist) * pull;
          }
        }
      }
    };
    bendBullets(game.playerBullets);
    bendBullets(game.enemyBullets);

    // 2. Floating & Thrown Meteors
    for (const met of m.meteors) {
      if (!met.alive) {
        met.respawnTimer -= dt;
        if (met.respawnTimer <= 0) {
          met.alive = true;
          met.thrown = false;
          met.vx = 0;
          met.vy = 0;
        }
        continue;
      }
      met.rot += dt * (met.thrown ? 6.5 : 0.7);
      if (met.thrown) {
        met.x += met.vx * dt;
        met.y += met.vy * dt;
        for (let i = game.enemies.length - 1; i >= 0; i--) {
          const e = game.enemies[i];
          if (Math.hypot(e.x - met.x, (e.y - e.h * 0.5) - met.y) < 52) {
            game._damageEnemy(e, SPACE_MECH_CFG.METEOR_THROW_DMG, Math.sign(met.vx || 1) * 260, true);
            game.particles.spawnExplosion(met.x, met.y, 0.9);
            game.audio.playExplosion(false);
            met.alive = false;
            met.respawnTimer = 10.0;
            break;
          }
        }
        if (met.alive && game.boss && game.boss.active && !game.boss.dead) {
          if (Math.hypot(game.boss.x - met.x, (game.boss.y - 115) - met.y) < 130) {
            game._damageBoss(SPACE_MECH_CFG.METEOR_THROW_DMG, met.x, met.y);
            game.particles.spawnExplosion(met.x, met.y, 1.1);
            game.audio.playExplosion(true);
            markSpecialChallenge(game, '专属奖章：陨石反制！');
            met.alive = false;
            met.respawnTimer = 10.0;
          }
        }
        if (met.x > game.camX + VIEW_WIDTH + 160 || met.x < game.camX - 160 || met.y > GROUND_Y + 40) {
          met.alive = false;
          met.respawnTimer = 10.0;
        }
      }
    }

    // 3. Rotating Space Station Segment (fromX 7200 ~ toX 8600)
    const wasInStation = m.inStation;
    m.inStation = p.x >= m.stationFromX && p.x <= m.stationToX;
    if (m.inStation && !wasInStation && !m.airlockEntered) {
      m.airlockEntered = true;
      m.airlockTimer = 1.0;
      game.audio.playBossWarning();
      game.showBanner('进入旋转空间站!', '重力方向实时旋转，注意空中惯性!', '#6ef2ff', 2.0, 'warn');
    }
    if (m.airlockTimer > 0) {
      m.airlockTimer = Math.max(0, m.airlockTimer - dt);
    }
    if (m.inStation) {
      m.stationAngle += SPACE_MECH_CFG.STATION_ROT_SPEED * dt;
      m.gravityVec = {
        gx: Math.sin(m.stationAngle) * m.baseLowGravity,
        gy: Math.cos(m.stationAngle) * m.baseLowGravity,
      };
      // Real lateral gravity component affecting jump parabola & air drift
      if (!p.onGround && !p.inSlug) {
        p.vx += m.gravityVec.gx * 0.55 * dt;
        // Low-gravity ceiling bounce buffer near top of station
        if (p.y < 140) {
          p.y = 140;
          p.vy = Math.max(p.vy, 95);
        }
      }
      game.setGravityBase(Math.max(220, Math.abs(m.gravityVec.gy)));
    } else {
      m.stationAngle *= Math.max(0, 1 - dt * 4);
      m.gravityVec = { gx: 0, gy: m.baseLowGravity };
      game.setGravityBase(m.baseLowGravity);
    }
  },

  getTongueTargets(game) {
    const m = game.mechanic;
    if (!m) return [];
    const list = [];
    for (const met of m.meteors) {
      if (met.alive && !met.thrown) {
        list.push({ priority: 1.5, x: met.x, y: met.y, wide: true });
      }
    }
    return list;
  },

  onTongueTip(game, tipX, tipY) {
    const m = game.mechanic;
    if (!m) return false;
    const p = game.player;
    const t = game.tongue;
    for (const met of m.meteors) {
      if (met.alive && !met.thrown && Math.hypot(met.x - tipX, met.y - tipY) <= 50) {
        // Dual interaction: airborne below meteor -> hook & swing; ground/level -> hurl forward
        if (!p.onGround && p.y > met.y + 18) {
          const ropeLen = Math.max(55, Math.min(240, Math.hypot(met.x - p.x, met.y - (p.y - 44))));
          t.state = 'attached';
          t.attach = { x: met.x, y: met.y, enemy: null, ropeLen };
          t.tipX = met.x;
          t.tipY = met.y;
          p.swinging = true;
          p.onGround = false;
          game.audio.playTongueSlash();
          game.particles.spawnHitSparks(met.x, met.y, '#6ef2ff', 8);
          game.particles.addPopup(met.x, met.y - 36, '陨石摆荡!', '#6ef2ff', 0.95);
          return true;
        }
        met.thrown = true;
        met.vx = p.facing * 560;
        met.vy = 20;
        m.meteorsThrown += 1;
        t.state = 'retracting';
        t.cd = 0.25;
        game.audio.playTongueSlash();
        game.particles.addPopup(met.x, met.y - 36, '陨石甩击!', '#6ef2ff', 1.0);
        return true;
      }
    }
    return false;
  },

  getCameraTransform(game) {
    const m = game.mechanic;
    if (!m || Math.abs(m.stationAngle) < 0.002) return null;
    // Clamp visual camera rotation softly to +-14 deg while physics gravityVec rotates full circle
    const visAngle = Math.sin(m.stationAngle) * ((14 * Math.PI) / 180);
    return { angle: visAngle };
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    if (m.inStation) {
      const stBg = game.assets?.images?.bgS8StationFar;
      if (stBg) {
        const fromX = m.stationFromX || 7200;
        const toX = m.stationToX || 8600;
        const span = Math.max(400, toX - fromX);
        const prog = Math.max(0, Math.min(1, (game.camX - (fromX - 240)) / span));
        // Synchronized subtle rotation with mathematically guaranteed full-viewport overscan (ZERO clipped corners/edges!)
        const bgRot = Math.sin(m.stationAngle) * ((9 * Math.PI) / 180);
        renderPanoramicBackdrop(ctx, stBg, prog, {
          overscanX: 1.38,
          overscanY: 1.32,
          rotateRad: bgRot,
          alpha: 1.0,
        });
      }
    }

    if (m.inStation) renderStationDeck(game, ctx);

    // Render Gravity Wells
    for (const w of m.gravityWells) {
      const sx = w.x - game.camX;
      if (sx < -w.r || sx > VIEW_WIDTH + w.r) continue;
      renderGravityWellVfx(ctx, sx, w.y, w.r, game.time || 0, game.assets?.images);
    }
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // Render floating/thrown meteors (TA2a propMeteor1~3)
    for (const met of m.meteors) {
      if (!met.alive) continue;
      const sx = met.x - game.camX;
      if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
      const img = game.assets?.images?.[met.spriteKey];
      ctx.save();
      ctx.translate(sx, met.y);
      ctx.rotate(met.rot);
      if (img) {
        ctx.drawImage(img, -30, -30, 60, 60);
      } else {
        ctx.fillStyle = '#8a7d99';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Airlock entrance armored blast doors animation (1.0s parting titanium bulkhead doors; W6-ART3 sprites with fallback)
    if (m.airlockTimer > 0) {
      const prog = m.airlockTimer / 1.0;
      const doorW = Math.round((VIEW_WIDTH * 0.5) * prog);
      const doorL = game.assets?.images?.art3_airlock_door_l;
      const doorR = game.assets?.images?.art3_airlock_door_r;
      ctx.save();
      if (doorL && doorR && doorW > 2) {
        const halfW = VIEW_WIDTH * 0.5;
        ctx.drawImage(doorL, doorW - halfW, 0, halfW, VIEW_HEIGHT);
        ctx.drawImage(doorR, VIEW_WIDTH - doorW, 0, halfW, VIEW_HEIGHT);
      } else {
        const drawBlastDoor = (x0, w, isLeft) => {
          if (w <= 2) return;
          const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
          g.addColorStop(0, isLeft ? '#182438' : '#2d3f5e');
          g.addColorStop(0.5, '#243550');
          g.addColorStop(1, isLeft ? '#2d3f5e' : '#182438');
          ctx.fillStyle = g;
          ctx.fillRect(x0, 0, w, VIEW_HEIGHT);

          // Recessed armor paneling & hydraulic ribs
          ctx.strokeStyle = '#0e1726';
          ctx.lineWidth = 3;
          for (let py = 64; py < VIEW_HEIGHT; py += 120) {
            ctx.beginPath();
            ctx.moveTo(x0, py);
            ctx.lineTo(x0 + w, py);
            ctx.stroke();
            ctx.fillStyle = '#3b5175';
            ctx.fillRect(x0 + 8, py + 6, Math.max(0, w - 16), 4);
          }

          // Yellow-black hazard edge strip on the parting seam
          const edgeX = isLeft ? x0 + w - 18 : x0;
          ctx.fillStyle = '#e5a922';
          ctx.fillRect(edgeX, 0, 18, VIEW_HEIGHT);
          ctx.fillStyle = '#181c24';
          for (let hy = -20; hy < VIEW_HEIGHT + 20; hy += 28) {
            ctx.beginPath();
            ctx.moveTo(edgeX, hy);
            ctx.lineTo(edgeX + 18, hy + 12);
            ctx.lineTo(edgeX + 18, hy + 24);
            ctx.lineTo(edgeX, hy + 12);
            ctx.closePath();
            ctx.fill();
          }

          // Glowing cyan pressure seal seam
          const seamX = isLeft ? x0 + w : x0;
          ctx.strokeStyle = '#6ef2ff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(seamX, 0);
          ctx.lineTo(seamX, VIEW_HEIGHT);
          ctx.stroke();
        };
        drawBlastDoor(0, doorW, true);
        drawBlastDoor(VIEW_WIDTH - doorW, doorW, false);
      }
      ctx.restore();
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m || !m.inStation) return;
    // Rendered in stable screen-space HUD (never clipped by station camera rotation!)
    const cx = VIEW_WIDTH - 58;
    const cy = 128;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 18, 42, 0.86)';
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6ef2ff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const ang = Math.atan2(m.gravityVec.gy, m.gravityVec.gx);
    const ax = cx + Math.cos(ang) * 20;
    const ay = cy + Math.sin(ang) * 20;
    ctx.strokeStyle = '#6ef2ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.fillStyle = '#6ef2ff';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - Math.cos(ang - 0.5) * 8, ay - Math.sin(ang - 0.5) * 8);
    ctx.lineTo(ax - Math.cos(ang + 0.5) * 8, ay - Math.sin(ang + 0.5) * 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8f4ff';
    ctx.font = '700 10px "Microsoft YaHei", Consolas, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('重力方向', cx, cy + 44);
    ctx.restore();
  },
};

registerStageMechanic('space', spaceMechanic);
export default spaceMechanic;
