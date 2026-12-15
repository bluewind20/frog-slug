// T7.7: Cloudtop Sky Mechanics
// - Core Mechanic: Airship Boarding with updraft columns + overhead tongue anchors.
//   Falling off an airship deck does NOT cost a life: player bounces safely off the lower cloud sea!
// - Segment: Skydiving Freefall (fromX 6000 ~ toX 7500, 20s high-altitude freefall with bgS7FreefallFar,
//   constant player.vy with full left/right steering, dodging debris & shooting falling goats)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import { forceRouteMerge } from '../systems/routes.js';
import {
  renderWindUpdraftVfx,
  renderCloudSeaGapVfx,
  renderSkyFreefallBg,
  renderSkyFreefallFg,
} from '../render/vfxRenderer.js';

export const SKY_MECH_CFG = {
  FREEFALL_DURATION: 14.0, // 高空自由落体基础时长(秒，原 20s 偏长)
  FREEFALL_DIVE_TIMER_MULT: 1.35, // 按 S 俯冲时缩短自由落体倒计时的倍率
  FREEFALL_AIR_WAVE_TIMES: [3.5, 7.5, 10.5], // 原 sk_freefall_push 并入自由落体的 3 波屏内空降时刻(秒)
  FREEFALL_CONST_VY: 120,
  FREEFALL_HOVER_Y: 220,
  UPDRAFT_VY: -380,
  CLOUD_BOUNCE_VY: -440,
};

const skyMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'freefall', fromX: 6000, toX: 7500 };
    const updrafts = [
      { x: 1180, w: 96 },
      { x: 2060, w: 96 },
      { x: 3380, w: 96 },
      { x: 4720, w: 96, route: 'A' },
      { x: 5720, w: 96, route: 'A' },
    ];
    const cloudGaps = [
      { from: 1080, to: 1340 },
      { from: 2000, to: 2220 },
      { from: 3300, to: 3640 },
      { from: 4680, to: 4940, route: 'A' },
    ];

    const m = {
      id: 'sky',
      updrafts,
      cloudGaps,
      cloudBounceCount: 0,
      cabin: false, // W6-M6 S8: route B (airship cabin) active: ceiling clamp lives in game.js (CABIN_CEIL_Y)
      lockPlayerVy: null,
      lockPlayerY: null,
      // Freefall segment
      freefallState: 'ready', // 'ready' | 'active' | 'done'
      freefallTimer: 0,
      freefallScroll: 0,
      explodeAnimTimer: 0,
      freefallY: SKY_MECH_CFG.FREEFALL_HOVER_Y,
      gliding: false,
      diving: false,
      diveSmashes: 0,
      freefallFromX: seg.fromX || 6000,
      freefallToX: seg.toX || 7500,
      hazards: [],
      spawnCd: 0,
    };
    game.mechanic = m;
  },

  getIsolation(game) {
    const m = game.mechanic;
    if (m && m.freefallState === 'active') {
      return {
        hideStagePlatforms: true,
        hideStagePows: true,
        hideStageProps: true,
        hideStageHazards: true,
        hideStageGround: true,
        hideStageMidBg: true,
        hideStageAnchors: true,
      };
    }
    return null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Airship Updraft Columns & Safe Cloud Sea Bounce (no life lost!)
    if (m.freefallState !== 'active') {
      m.lockPlayerVy = null;
      m.lockPlayerY = null;

      for (const u of m.updrafts) {
        if (m.cabin && u.route === 'A') continue;
        if (p.x >= u.x && p.x <= u.x + u.w && !p.inSlug) {
          p.vy = Math.min(p.vy, SKY_MECH_CFG.UPDRAFT_VY);
          p.onGround = false;
        }
      }

      // Falling onto the lower cloud sea bounces the frog safely without losing a life or HP
      if (p.y >= GROUND_Y - 2 && !p.inSlug) {
        for (const cg of m.cloudGaps) {
          if (m.cabin && cg.route === 'A') continue;
          if (p.x >= cg.from && p.x <= cg.to) {
            m.cloudBounceCount += 1;
            p.vy = SKY_MECH_CFG.CLOUD_BOUNCE_VY;
            p.y = GROUND_Y - 8;
            p.onGround = false;
            game.particles.spawnDust(p.x, GROUND_Y, 10);
            game.particles.addPopup(p.x, GROUND_Y - 54, '云海弹跳!', '#ffffff', 0.95);
            game.audio.playJump(false);
            break;
          }
        }
      }
    }

    // 2. Freefall Segment (fromX 6000 ~ toX 7500, 20s)
    // Wait until any active locked encounter (e.g. sk_fleet_bunker) is cleared before entering freefall!
    // Route B (cabin) only exits the airship at mergeX: wait until the route has merged
    const rt = game.route;
    const routeOpen = !rt || !rt.committed || rt.merged || rt.chosen !== 'B';
    if (m.freefallState === 'ready' && !game.activeLockEncounter && routeOpen && p.x >= m.freefallFromX && p.x <= m.freefallToX) {
      forceRouteMerge(game); // route A (outside deck) reaches x=6000 before mergeX=6060: close the route before the freefall
      m.freefallState = 'active';
      m.freefallTimer = SKY_MECH_CFG.FREEFALL_DURATION;
      m.freefallElapsed = 0;
      m.freefallWaveIdx = 0;
      m.freefallScroll = 0;
      m.explodeAnimTimer = 1.0;
      m.lockPlayerVy = SKY_MECH_CFG.FREEFALL_CONST_VY;
      m.lockPlayerY = null;
      m.freefallY = SKY_MECH_CFG.FREEFALL_HOVER_Y;
      m.gliding = false;
      m.diving = false;
      m.hazards = [];
      m.spawnCd = 0.8;
      // Consume sk_freefall_push immediately so its enemies never spawn behind player after landing
      for (const enc of game.encounters || []) {
        if (enc.id === 'sk_freefall_push') {
          enc.triggered = true;
          enc.cleared = true;
        }
      }
      if (game.tongue && game.tongue.state === 'attached') {
        game.tongue.state = 'ready';
        game.tongue.attach = null;
      }
      p.swinging = false;
      // Clear ground-bound enemies left behind on the exploding airship deck (prevent standing in thin air!)
      if (Array.isArray(game.enemies)) {
        game.enemies = game.enemies.filter((e) => e.parachute || e.type === 'jet' || e.type === 'ufo');
      }
      p.y = m.freefallY;
      p.vy = SKY_MECH_CFG.FREEFALL_CONST_VY;
      p.onGround = false;
      game.shake = Math.max(game.shake, 14);
      game.particles.spawnExplosion(p.x, p.y - 30, 1.5);
      game.showBanner('高空自由落体!', 'W 滑翔拉升 · S 俯冲加速破雷 · 左右闪避!', '#8ef0ff', 2.4);
      game.audio.playJetpack();
    } else if (m.freefallState === 'active') {
      if (m.explodeAnimTimer > 0) m.explodeAnimTimer = Math.max(0, m.explodeAnimTimer - dt);
      m.lockPlayerVy = SKY_MECH_CFG.FREEFALL_CONST_VY;
      m.lockPlayerY = null;

      // Vertical air-combat control: W/ArrowUp glide up, S/ArrowDown dive smash (keyboard + touch)
      const inputDown = game.input?.down;
      const holdingUp = Boolean(game.input?.up || (inputDown && (inputDown.has('KeyW') || inputDown.has('ArrowUp'))));
      const holdingDown = Boolean(game.input?.downKey || (inputDown && (inputDown.has('KeyS') || inputDown.has('ArrowDown'))));
      if (holdingUp && !holdingDown) {
        m.gliding = true;
        m.diving = false;
        m.freefallY = Math.max(128, m.freefallY - 220 * dt);
      } else if (holdingDown && !holdingUp) {
        m.gliding = false;
        m.diving = true;
        m.freefallY = Math.min(370, m.freefallY + 260 * dt);
      } else {
        m.gliding = false;
        m.diving = false;
      }
      const timerMult = m.diving ? SKY_MECH_CFG.FREEFALL_DIVE_TIMER_MULT : 1.0;
      m.freefallTimer -= dt * timerMult;
      m.freefallElapsed = (m.freefallElapsed || 0) + dt;
      const scrollMult = m.diving ? 1.55 : (m.gliding ? 0.65 : 1.0);
      m.freefallScroll = (m.freefallScroll || 0) + dt * scrollMult;
      p.y = m.freefallY;
      p.vy = SKY_MECH_CFG.FREEFALL_CONST_VY;
      p.onGround = false;

      // Merged sk_freefall_push air waves spawned inside the screen at 3.5s / 7.5s / 10.5s
      const waveTimes = SKY_MECH_CFG.FREEFALL_AIR_WAVE_TIMES;
      while ((m.freefallWaveIdx || 0) < waveTimes.length && m.freefallElapsed >= waveTimes[m.freefallWaveIdx]) {
        const wIdx = m.freefallWaveIdx;
        m.freefallWaveIdx += 1;
        const waveTypes = wIdx === 0 ? ['jet', 'ufo'] : (wIdx === 1 ? ['jet', 'jet'] : ['ufo', 'jet']);
        waveTypes.forEach((wt, k) => {
          if (game.enemies.length >= 6) return;
          const sx = game.camX + (k === 0 ? VIEW_WIDTH - 130 : 170 + k * 240);
          game._spawnEnemy({
            type: wt,
            x: Math.max(game.camX + 100, Math.min(game.camX + VIEW_WIDTH - 90, sx)),
            y: 155 + k * 45,
          });
        });
      }

      // Spawn rising sky obstacles & falling parachute goats
      m.spawnCd -= dt;
      if (m.spawnCd <= 0) {
        m.spawnCd = 1.25;
        const hx = game.camX + 100 + game.nextRandom() * (VIEW_WIDTH - 200);
        m.hazards.push({ x: hx, y: VIEW_HEIGHT + 30, vy: -310, r: 22, hit: false });
        if (game.enemies.length < 5) {
          game._spawnEnemy({
            type: 'rifle',
            x: game.camX + 140 + game.nextRandom() * (VIEW_WIDTH - 280),
            y: 60,
            parachute: true,
          });
        }
      }

      for (let i = m.hazards.length - 1; i >= 0; i--) {
        const hz = m.hazards[i];
        hz.y += hz.vy * dt;
        if (!hz.hit && Math.hypot(hz.x - p.x, hz.y - (p.y - 30 * game._playerHurtBox().scale)) < hz.r + 26 - (22 - game._playerHurtBox().halfW)) {
          hz.hit = true;
          if (m.diving) {
            m.diveSmashes += 1;
            game.particles.spawnExplosion(hz.x, hz.y, 0.85);
            game.particles.addPopup(hz.x, hz.y - 24, '俯冲破雷!', '#ffe94d', 1.05);
            game.addScore(350, hz.x, hz.y - 44, '+350', '#ffe94d');
            game.audio.playExplosion(false);
          } else {
            game.hurtPlayer(12);
            game.particles.spawnExplosion(hz.x, hz.y, 0.7);
          }
        }
        if (hz.y < -50 || hz.hit) {
          m.hazards.splice(i, 1);
        }
      }

      // Diving can also smash weak falling air enemies
      if (m.diving) {
        for (let i = game.enemies.length - 1; i >= 0; i--) {
          const e = game.enemies[i];
          if (!e.isMidBoss && Math.hypot(e.x - p.x, (e.y - 30) - (p.y - 30)) < 46) {
            m.diveSmashes += 1;
            game._damageEnemy(e, 14, p.facing * 180, true);
            game.particles.addPopup(e.x, e.y - 50, '俯冲破雷!', '#ffe94d', 1.05);
          }
        }
      }

      if (m.freefallTimer <= 0) {
        m.freefallState = 'done';
        m.lockPlayerVy = null;
        m.lockPlayerY = null;
        m.gliding = false;
        m.diving = false;
        m.hazards = [];
        p.x = Math.max(p.x, m.freefallToX + 60);
        p.y = 260;
        p.vy = 0;
        const nextCam = Math.max(game.camMinX, Math.min(game.camMaxX, p.x - 260));
        game.camX = nextCam;
        game.camMinX = Math.max(game.camMinX, nextCam);
        game.addScore(1200, p.x, p.y - 60, '空降成功 +1200', '#7dff6b');
        game.showBanner('空降主舰甲板!', '苍穹母舰近在咫尺!', '#7dff6b', 1.8);
      }
    }
  },

  // W6-M6 S8: route B = inside the airship. fork B: abandon the jet (parked at forkX-120, never follows), cabin ceiling on.
  onRouteChange(game, key, def, phase) {
    const m = game.mechanic;
    if (!m) return;
    const p = game.player;
    if (phase === 'fork' && key === 'B') {
      m.cabin = true;
      const parkX = (game.route?.def?.forkX ?? 3700) - 120;
      if (p && p.inSlug) {
        game._ejectFromSlug(false);
        game.slug.ejectCd = 9999; // never auto re-board the parked jet
        game.slug.x = parkX;
        game.slug.y = GROUND_Y;
      } else if (game.slug && game.slug.active && game.slug.x > parkX) {
        game.slug.x = parkX;
        game.slug.y = GROUND_Y;
      }
      if (p && p.y < 170) { p.y = 170; if (p.vy < 0) p.vy = 0; }
    } else if (phase === 'merge') {
      m.cabin = false;
      if (game.slug) game.slug.ejectCd = 0;
    }
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;
    if (m.cabin && game.route && m.freefallState !== 'active') {
      _renderCabin(game, ctx, game.route.def.forkX, game.route.def.mergeX);
    }

    if (m.freefallState === 'active') {
      const ffBg = game.assets?.images?.bgS7FreefallFar;
      const progress = Math.max(0, Math.min(1, 1 - m.freefallTimer / SKY_MECH_CFG.FREEFALL_DURATION));
      renderSkyFreefallBg(ctx, ffBg, {
        time: game.time || 0,
        scroll: m.freefallScroll || 0,
        progress,
        camX: game.camX || 0,
        freefallFromX: m.freefallFromX || 6000,
        playerY: game.player ? game.player.y : 220,
        shipImg: game.assets?.images?.art2_distant_airship || null,
        diving: m.diving,
        gliding: m.gliding,
      }, game.assets?.images);
      return;
    }

    // Draw stylized spiral updraft wind streams between airships
    for (let idx = 0; idx < m.updrafts.length; idx++) {
      const u = m.updrafts[idx];
      const sx = u.x - game.camX;
      if (sx + u.w < -60 || sx > VIEW_WIDTH + 60) continue;
      renderWindUpdraftVfx(ctx, sx, u.w, game.time || 0, idx * 3.7 + 1.2, true, game.assets?.images);
    }
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    if (m.freefallState === 'active') {
      const progress = Math.max(0, Math.min(1, 1 - m.freefallTimer / SKY_MECH_CFG.FREEFALL_DURATION));
      renderSkyFreefallFg(ctx, {
        time: game.time || 0,
        scroll: m.freefallScroll || 0,
        progress,
        diving: m.diving,
        gliding: m.gliding,
      }, game.assets?.images);

      // Non-blocking airship explosion flash & debris on entry (first 1.0s)
      if (m.explodeAnimTimer > 0) {
        const prog = m.explodeAnimTimer / 1.0;
        const dImgs = ['01', '02', '03', '04'].map((k) => game.assets?.images?.[`fxFXDEBRIS_${k}`]).filter(Boolean);
        ctx.save();
        ctx.fillStyle = `rgba(255, 245, 220, ${prog * 0.65})`;
        ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        for (let i = 0; i < 10; i++) {
          const dx = VIEW_WIDTH * 0.5 + Math.cos(i * 0.65) * (1 - prog) * 420;
          const dy = 140 + Math.sin(i * 0.65) * (1 - prog) * 260;
          if (dImgs.length > 0) {
            const di = dImgs[i % dImgs.length];
            const sz = 24 + (i % 3) * 6;
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate((1 - prog) * 6 + i * 1.1);
            ctx.globalAlpha = Math.min(1, prog * 1.4);
            ctx.drawImage(di, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          } else {
            ctx.fillStyle = '#ff8c38';
            ctx.fillRect(dx - 8, dy - 5, 16, 10);
          }
        }
        ctx.restore();
      }

      // Glide tactical leaf-glider canopy or Dive fiery shock-cone visual on player
      const px = game.player.x - game.camX;
      const py = game.player.y;
      if (m.gliding) {
        const gliderImg = game.assets?.images?.propGliderCanopy;
        ctx.save();
        if (gliderImg) {
          const gw = 112;
          const gh = Math.max(46, Math.round((gliderImg.height / gliderImg.width) * gw));
          ctx.drawImage(gliderImg, px - gw / 2, py - 84 - gh * 0.45, gw, gh);
        } else {
          ctx.strokeStyle = '#9ef4ff';
          ctx.fillStyle = 'rgba(130, 238, 255, 0.38)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(px, py - 68, 36, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      } else if (m.diving) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const diveGrad = ctx.createLinearGradient(px, py - 58, px, py + 22);
        diveGrad.addColorStop(0, 'rgba(255, 110, 24, 0)');
        diveGrad.addColorStop(0.55, 'rgba(255, 185, 48, 0.52)');
        diveGrad.addColorStop(1, 'rgba(255, 252, 195, 0.92)');
        ctx.fillStyle = diveGrad;
        ctx.beginPath();
        ctx.moveTo(px - 34, py - 46);
        ctx.quadraticCurveTo(px - 16, py + 4, px, py + 20);
        ctx.quadraticCurveTo(px + 16, py + 4, px + 34, py - 46);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff394';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - 24, py - 24);
        ctx.lineTo(px, py + 16);
        ctx.lineTo(px + 24, py - 24);
        ctx.stroke();
        ctx.restore();
      }

      // Render rising sky mine obstacles using pixel-art propSeaMine (replaces plain orange circle!)
      const mineImg = game.assets?.images?.propSeaMine || game.assets?.images?.propMeteor3;
      for (const hz of m.hazards) {
        const sx = hz.x - game.camX;
        ctx.save();
        ctx.translate(sx, hz.y);
        ctx.rotate((game.time || 0) * 2.4 + hz.x * 0.02);
        if (mineImg) {
          const sz = Math.round(hz.r * 2.55);
          ctx.drawImage(mineImg, -sz / 2, -sz / 2, sz, sz);
        } else {
          ctx.fillStyle = '#ff6b4a';
          ctx.strokeStyle = '#3a140c';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      // Fluffy multi-layered cumulus cloud sea cushions along gaps
      for (const cg of m.cloudGaps) {
        const x1 = cg.from - game.camX;
        const w = cg.to - cg.from;
        if (x1 + w < -60 || x1 > VIEW_WIDTH + 60) continue;
        renderCloudSeaGapVfx(ctx, x1, w, GROUND_Y, game.time || 0, game.assets?.images);
      }
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m || m.freefallState !== 'active') return;
    // Positioned cleanly below center progress bar (y=88) — zero HUD overlap!
    ctx.save();
    ctx.fillStyle = 'rgba(12, 26, 48, 0.84)';
    ctx.strokeStyle = m.diving ? '#ffe94d' : '#8ef0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 140, 88, 280, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = m.diving ? '#ffe94d' : '#8ef0ff';
    ctx.font = '700 13px "Microsoft YaHei", Consolas, monospace';
    ctx.textAlign = 'center';
    const modeTag = m.diving ? '俯冲破雷!' : (m.gliding ? '滑翔拉升' : 'W拉升/S俯冲');
    ctx.fillText(`自由落体 ${Math.max(0, m.freefallTimer).toFixed(1)}s · ${modeTag}`, VIEW_WIDTH / 2, 106);
    ctx.restore();
  },
};

// W6-M6 S8: airship cabin backdrop for route B: dark steel bulkheads, ribs, pipes, engine glow, ceiling slab (y<170), floor.
function _renderCabin(game, ctx, forkX, mergeX) {
  const x1 = Math.max(0, Math.floor(forkX - game.camX));
  const x2 = Math.min(VIEW_WIDTH, Math.ceil(mergeX - game.camX));
  if (x2 <= x1) return;
  const w = x2 - x1;
  const t = game.time || 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x1, 0, w, VIEW_HEIGHT);
  ctx.clip();
  const cabinImg = game.assets?.images?.bgS7CabinFar;
  if (cabinImg) {
    // W6-ART W9: generated cabin backdrop, tiled horizontally, anchored to forkX
    const iw = cabinImg.width || 960;
    const base = Math.round(forkX - game.camX);
    for (let sx = base + Math.floor((x1 - base) / iw) * iw; sx < x2; sx += iw) {
      ctx.drawImage(cabinImg, sx, 0, iw, VIEW_HEIGHT);
    }
    ctx.fillStyle = '#e0a526';
    for (let wx = Math.floor((game.camX + x1) / 40) * 40; wx < game.camX + x2 + 40; wx += 40) {
      const sx = wx - game.camX;
      ctx.beginPath(); ctx.moveTo(sx, 162); ctx.lineTo(sx + 20, 162); ctx.lineTo(sx + 10, 170); ctx.lineTo(sx - 10, 170); ctx.fill();
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    g.addColorStop(0, '#1a222c');
    g.addColorStop(0.6, '#2b3542');
    g.addColorStop(1, '#161c24');
    ctx.fillStyle = g;
    ctx.fillRect(x1, 0, w, VIEW_HEIGHT);
    // vertical ribs + rivets + portholes with sky light
    const par = game.camX * 0.9;
    for (let wx = Math.floor((game.camX + x1) / 140) * 140; wx < game.camX + x2 + 140; wx += 140) {
      const sx = wx - game.camX;
      ctx.fillStyle = '#10151b';
      ctx.fillRect(sx - 6, 170, 12, GROUND_Y - 170);
      ctx.fillStyle = '#566272';
      for (let ry = 190; ry < GROUND_Y; ry += 36) ctx.fillRect(sx - 2, ry, 4, 4);
      const px = sx + 70;
      ctx.fillStyle = '#0c1117';
      ctx.beginPath(); ctx.arc(px, 270, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8fd3f4';
      ctx.beginPath(); ctx.arc(px, 270, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(px - 6 + ((par * 0.05) % 10), 266, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b7a8c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px, 270, 24, 0, Math.PI * 2); ctx.stroke();
    }
    // horizontal pipes with warm glow
    for (const [py, col] of [[205, '#5b4630'], [345, '#3f4c5c']]) {
      ctx.fillStyle = col;
      ctx.fillRect(x1, py, w, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x1, py, w, 3);
    }
    // ceiling slab + hazard stripe (the hard ceiling the frog bumps against at y=170)
    ctx.fillStyle = '#0f141a';
    ctx.fillRect(x1, 0, w, 170);
    ctx.fillStyle = '#273240';
    for (let wx = Math.floor((game.camX + x1) / 96) * 96; wx < game.camX + x2 + 96; wx += 96) {
      ctx.fillRect(wx - game.camX, 20, 4, 150);
    }
    ctx.fillStyle = '#e0a526';
    for (let wx = Math.floor((game.camX + x1) / 40) * 40; wx < game.camX + x2 + 40; wx += 40) {
      const sx = wx - game.camX;
      ctx.beginPath(); ctx.moveTo(sx, 162); ctx.lineTo(sx + 20, 162); ctx.lineTo(sx + 10, 170); ctx.lineTo(sx - 10, 170); ctx.fill();
    }
  }
  // thrumming engine glow
  const glow = 0.12 + 0.05 * Math.sin(t * 5);
  ctx.fillStyle = `rgba(255, 140, 50, ${glow})`;
  ctx.fillRect(x1, 170, w, GROUND_Y - 170);
  if (cabinImg) {
    ctx.fillStyle = '#6b7a8c';
    ctx.fillRect(x1, GROUND_Y, w, 2);
  } else {
    // floor
    ctx.fillStyle = '#222b36';
    ctx.fillRect(x1, GROUND_Y, w, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#6b7a8c';
    ctx.fillRect(x1, GROUND_Y, w, 4);
  }
  ctx.restore();
}

registerStageMechanic('sky', skyMechanic);
export default skyMechanic;
