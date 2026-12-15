// T8b: Boss 5~8 (ocean, deepsea, sky, space) 3-Phase Scene Changes & Crack Mechanics

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../level.js';
import {
  triggerBossCrack,
  registerBoss5to8Hooks,
  registerBossP3Handler,
  bossFireSpread,
  bossFireRadialRing,
} from './bossController.js';
import { getPartAnchorWorld } from './bossParts.js';
import { markSpecialChallenge } from '../systems/scoring.js';
import { logEvent } from '../systems/setPieces.js';
import { renderWeakpointCoreVfx, drawStarFlare } from '../render/vfxRenderer.js';
import { renderShootReticle } from '../render/gamefeelVfx.js';

const METEOR_SPRITES = ['propMeteor1', 'propMeteor2', 'propMeteor3'];
const BARREL_TONGUE_HIT_R = 54; // M5 海洋 Boss 舌头踢滚油桶判定半径(px)
const SKY_ENGINE_OFFSET_X = -86; // M7 苍穹飞艇引擎挂点 X 偏移(px，前探避开 Boss 本体截胡)
const SKY_ENGINE_OFFSET_Y = -34; // M7 苍穹飞艇引擎挂点 Y 偏移(px)
const P3_LOW_DIVE_WINDUP_SEC = 0.42; // M7 天空飞艇 P3 低空俯冲蓄力前摇(秒)
const EMPEROR_P3_DURATION = 1.85; // M8 银河大帝 P3 引力光束+陨石组合技时长(秒)
const EMPEROR_P3_BEAM_WINDUP = 0.85; // M8 银河大帝 P3 真身细光束预警时长(秒)
const EMPEROR_P3_METEOR_THROW_AT = 1.15; // M8 银河大帝 P3 掷出可舌反陨石弹时间点(秒)
const EMPEROR_P3_PATROL_GAP = 0.85; // M8 银河大帝 P3 收尾巡航间隙(秒)

export function initBoss5to8(game) {
  const b = game.boss;
  const sid = game.stage.id;
  const left = b.arenaLeft;
  b.crackProps = [];

  if (sid === 'ocean') {
    // Rolling explosive oil barrel on the ship deck
    b.crackProps.push({
      kind: 'boss_barrel',
      x: left + 360,
      y: GROUND_Y,
      vx: 0,
      rolling: false,
      alive: true,
      respawnTimer: 0,
    });
  } else if (sid === 'deepsea') {
    // Grappleable mechanical tentacle tip extending toward the player + floating sea mine
    b.crackProps.push({
      kind: 'boss_tentacle',
      x: b.targetX - 160,
      y: GROUND_Y - 120,
      alive: true,
      respawnTimer: 0,
    });
    b.crackProps.push({
      kind: 'boss_mine',
      x: b.targetX - 180,
      y: GROUND_Y - 185,
      r: 28,
      bob: 0,
      alive: true,
      respawnTimer: 0,
    });
  } else if (sid === 'sky') {
    // Zeppelin exposed engine pod grapple point
    b.crackProps.push({
      kind: 'boss_engine',
      x: b.targetX + SKY_ENGINE_OFFSET_X,
      y: b.baseY + SKY_ENGINE_OFFSET_Y,
      latchTimer: 0,
      alive: true,
      respawnTimer: 0,
    });
  } else if (sid === 'space') {
    // Summoned space meteor that frog tongue can hurl back at Galactic Emperor
    b.crackProps.push({
      kind: 'boss_meteor',
      x: left + 430,
      y: GROUND_Y - 165,
      vx: 0,
      vy: 0,
      hurled: false,
      orbiting: false,
      orbitAngle: 0,
      orbitRadius: 125,
      spriteKey: METEOR_SPRITES[0],
      rot: 0,
      alive: true,
      respawnTimer: 0,
    });
  }
}

export function updateBoss5to8(game, dt) {
  const b = game.boss;
  const sid = game.stage.id;
  const t = game.tongue;

  for (const cp of b.crackProps) {
    if (!cp.alive) {
      cp.respawnTimer -= dt;
      if (cp.respawnTimer <= 0) {
        cp.alive = true;
        cp.rolling = false;
        cp.hurled = false;
        cp.vx = 0;
        cp.vy = 0;
        cp.latchTimer = 0;
        if (cp.kind === 'boss_barrel') cp.x = b.arenaLeft + 360;
        if (cp.kind === 'boss_meteor') {
          cp.x = b.arenaLeft + 430;
          cp.y = GROUND_Y - 165;
        }
      }
    }
  }

  if (sid === 'ocean') {
    // Phase 3: snapped hull tilting on waves
    if (b.sceneChanged) {
      b.y = GROUND_Y - 10 + Math.sin(game.time * 4.5) * 9;
    }
    for (const cp of b.crackProps) {
      if (!cp.alive || cp.kind !== 'boss_barrel') continue;
      if (!cp.rolling) {
        // Wait until Boss finishes its 2s 'enter' slide before barrel can be kicked into cannon mouth
        if (b.state === 'enter') continue;
        // Player bullet or tongue kicks the barrel rolling toward Boss cannon mouth!
        if (t && t.state !== 'ready' && Math.hypot(t.tipX - cp.x, t.tipY - (cp.y - 36)) < BARREL_TONGUE_HIT_R) {
          cp.rolling = true;
          cp.vx = 460;
          t.state = 'retracting';
          game.particles.spawnHitSparks(cp.x, cp.y - 36, '#ffae38', 10);
          game.audio?.playHitImpact?.('metal', 0, false);
          continue;
        }
        for (let i = game.playerBullets.length - 1; i >= 0; i--) {
          const pb = game.playerBullets[i];
          if (Math.abs(pb.x - cp.x) < 38 && Math.abs(pb.y - (cp.y - 38)) < 46) {
            cp.rolling = true;
            cp.vx = 460;
            game.playerBullets.splice(i, 1);
            game.particles.spawnHitSparks(cp.x, cp.y - 36, '#ffae38', 8);
            break;
          }
        }
      } else {
        cp.x += cp.vx * dt;
        if (Math.abs(cp.x - b.x) < 120) {
          cp.alive = false;
          cp.rolling = false;
          cp.respawnTimer = 8.5;
          game.particles.spawnExplosion(b.x - 60, b.y - 70, 1.35);
          triggerBossCrack(game, '油桶滚进炮口破防！');
          markSpecialChallenge(game, '专属奖章：炮口油桶！');
        } else if (cp.x > b.arenaLeft + VIEW_WIDTH + 60) {
          cp.alive = false;
          cp.respawnTimer = 6.0;
        }
      }
    }
  } else if (sid === 'deepsea') {
    for (const cp of b.crackProps) {
      if (!cp.alive) continue;
      if (cp.kind === 'boss_tentacle') {
        cp.x = b.x - 155 + Math.sin(game.time * 3.8) * 28;
        cp.y = b.y - 95 + Math.cos(game.time * 4.2) * 22;
        // Crack: Tongue hits/grabs tentacle and yanks it back into hull!
        if (t && t.state !== 'ready' && Math.hypot(t.tipX - cp.x, t.tipY - cp.y) < 58) {
          cp.alive = false;
          cp.respawnTimer = 8.0;
          t.state = 'retracting';
          game.particles.spawnExplosion(b.x - 70, b.y - 95, 1.2);
          triggerBossCrack(game, '反拉触手撞艇破防！');
        }
      } else if (cp.kind === 'boss_mine') {
        cp.bob = (cp.bob || 0) + dt * 2.5;
        const my = cp.y + Math.sin(cp.bob) * 12;
        let triggered = false;
        for (let i = game.playerBullets.length - 1; i >= 0; i--) {
          const pb = game.playerBullets[i];
          if (Math.hypot(pb.x - cp.x, pb.y - my) < cp.r + 16) {
            game.playerBullets.splice(i, 1);
            triggered = true;
            break;
          }
        }
        if (!triggered) {
          for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
            const eb = game.enemyBullets[i];
            if (Math.hypot(eb.x - cp.x, eb.y - my) < cp.r + 18) {
              game.enemyBullets.splice(i, 1);
              triggered = true;
              break;
            }
          }
        }
        if (triggered) {
          cp.alive = false;
          cp.respawnTimer = 8.5;
          game.particles.spawnExplosion(cp.x, my, 1.35);
          if (Math.abs(cp.x - b.x) < 260) {
            triggerBossCrack(game, '水雷引爆破防！');
            markSpecialChallenge(game, '专属奖章：水雷破防！');
          }
        }
      }
    }
  } else if (sid === 'sky') {
    // Phase 3: plummeting wreckage oscillation (unless p3_low_dive controls y)
    if (b.sceneChanged && b.state !== 'p3_low_dive') {
      b.y = b.baseY + 26 + Math.sin(game.time * 6.0) * 14;
    }
    for (const cp of b.crackProps) {
      if (!cp.alive || cp.kind !== 'boss_engine') continue;
      cp.x = b.x + SKY_ENGINE_OFFSET_X;
      cp.y = b.y + SKY_ENGINE_OFFSET_Y;
      // Crack: Tongue latches onto zeppelin engine -> 3x continuous damage + crack!
      const tongueNear =
        t &&
        t.state !== 'ready' &&
        Math.hypot(t.tipX - cp.x, t.tipY - cp.y) < 68;
      if (tongueNear) {
        cp.latchTimer = (cp.latchTimer || 0) + dt;
        game._damageBoss(4.5 * dt, cp.x, cp.y, { noPart: true });
        if (cp.latchTimer >= 0.35) {
          cp.latchTimer = 0;
          cp.alive = false;
          cp.respawnTimer = 8.5;
          game.particles.spawnExplosion(cp.x, cp.y, 1.25);
          triggerBossCrack(game, '引擎过载破防！');
        }
      }
    }
  } else if (sid === 'space') {
    // Phase 3: Emperor ejected in tiny pod, hovers more actively & ensures 3 orbiting meteors
    if (b.sceneChanged) {
      b.y = b.baseY + Math.sin(game.time * 5.2) * 32;
      ensureEmperorP3Meteors(b);
    }
    for (const cp of b.crackProps) {
      if (!cp.alive || cp.kind !== 'boss_meteor') continue;
      cp.rot = (cp.rot || 0) + dt * (cp.hurled ? 7.0 : 1.4);
      if (!cp.hurled) {
        if (cp.orbiting) {
          cp.orbitAngle = (cp.orbitAngle || 0) + dt * 2.1;
          const r = cp.orbitRadius || 125;
          cp.x = b.x + Math.cos(cp.orbitAngle) * r;
          cp.y = (b.y - 115) + Math.sin(cp.orbitAngle) * (r * 0.65);
        } else {
          cp.y = GROUND_Y - 165 + Math.sin(game.time * 3.0) * 18;
        }
        // Crack: Tongue grabs summoned meteor and hurls it back at Boss!
        if (t && t.state !== 'ready' && Math.hypot(t.tipX - cp.x, t.tipY - cp.y) < 64) {
          cp.hurled = true;
          cp.orbiting = false;
          const dx = b.x - cp.x;
          const dy = (b.y - 115) - cp.y;
          const dist = Math.max(1, Math.hypot(dx, dy));
          cp.vx = (dx / dist) * 680;
          cp.vy = (dy / dist) * 680;
          t.state = 'retracting';
          game.particles.spawnHitSparks(cp.x, cp.y, '#d67bff', 12);
        }
      } else {
        cp.x += cp.vx * dt;
        cp.y += cp.vy * dt;
        if (Math.hypot(cp.x - b.x, cp.y - (b.y - 115)) < 130) {
          cp.alive = false;
          cp.hurled = false;
          cp.respawnTimer = 8.0;
          game.particles.spawnExplosion(b.x - 30, b.y - 115, 1.35);
          triggerBossCrack(game, '陨石反砸真身破防！');
          markSpecialChallenge(game, '专属奖章：陨石反制！');
        }
      }
    }
  }
}

// W6-ART A21: far-layer boss backdrop (drawn right after the stage background, behind platforms/props)
export function renderBoss5to8FarBg(game, ctx) {
  const b = game.boss;
  if (!b || !b.active || !b.sceneChanged || game.stage?.id !== 'deepsea') return;
  const whale = game.assets?.images?.bgBoss6Whale;
  if (!whale) return;
  if (b._whaleT0 == null) b._whaleT0 = game.time || 0; // render-only timestamp for the rise-in
  const t = Math.min(1, ((game.time || 0) - b._whaleT0) / 2.5);
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.translate(VIEW_WIDTH * 0.5, 330 + (1 - t) * 120 + Math.sin(game.time * 0.9) * 6);
  ctx.rotate(Math.sin(game.time * 0.7) * 0.025);
  ctx.drawImage(whale, -VIEW_WIDTH * 0.55, -165, VIEW_WIDTH * 1.1, 330);
  ctx.restore();
}

export function renderBoss5to8Bg(game, ctx) {
  const b = game.boss;
  const sid = game.stage.id;

  if (sid === 'ocean' && b.sceneChanged) {
    // Tilted broken warship deck splash
    ctx.save();
    ctx.fillStyle = 'rgba(20, 92, 148, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 22);
    ctx.lineTo(VIEW_WIDTH, GROUND_Y + 14);
    ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
    ctx.lineTo(0, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (sid === 'deepsea' && b.sceneChanged) {
    // Giant whale awakening silhouette & bioluminescent current
    // W6-ART A21: with the generated whale image it is drawn in the far layer (renderBoss5to8FarBg)
    const whale = game.assets?.images?.bgBoss6Whale;
    ctx.save();
    if (!whale) {
      ctx.fillStyle = 'rgba(18, 48, 82, 0.55)';
      ctx.beginPath();
      ctx.ellipse(VIEW_WIDTH * 0.5, GROUND_Y + 40, 420, 120, Math.sin(game.time * 2) * 0.08, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  } else if (sid === 'sky' && b.sceneChanged) {
    // Rushing upward wind streaks during plummeting airship duel
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const x = ((i * 107) % VIEW_WIDTH);
      const y = (VIEW_HEIGHT - ((game.time * 520 + i * 73) % (VIEW_HEIGHT + 80)));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 48);
      ctx.stroke();
    }
    ctx.restore();
  } else if (sid === 'space' && b.sceneChanged) {
    // Cosmic aura around ejected Emperor
    ctx.save();
    const sx = b.x - game.camX;
    const grad = ctx.createRadialGradient(sx, b.y - 110, 18, sx, b.y - 110, 180);
    grad.addColorStop(0, 'rgba(214, 123, 255, 0.38)');
    grad.addColorStop(1, 'rgba(214, 123, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, b.y - 110, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderBoss5to8Fg(game, ctx) {
  const b = game.boss;
  const imgs = game.assets?.images || {};

  for (const cp of b.crackProps) {
    if (!cp.alive) continue;
    const sx = cp.x - game.camX;
    if (sx < -100 || sx > VIEW_WIDTH + 100) continue;

    if (cp.kind === 'boss_barrel' && imgs.propBarrel) {
      const im = imgs.propBarrel;
      const th = 72;
      const tw = (im.width / im.height) * th;
      ctx.save();
      ctx.translate(sx, cp.y - th / 2);
      if (cp.rolling) ctx.rotate(game.time * 14);
      ctx.drawImage(im, -tw / 2, -th / 2, tw, th);
      ctx.restore();
      if (!cp.rolling && b.state !== 'enter') {
        const shift = ((game.time || 0) * 28) % 14;
        ctx.save();
        ctx.font = '900 15px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1b0a04';
        ctx.fillStyle = '#ff9b38';
        ctx.strokeText('>>>', sx + 22 + shift, cp.y - 34);
        ctx.fillText('>>>', sx + 22 + shift, cp.y - 34);
        ctx.restore();
      }
    } else if (cp.kind === 'boss_mine') {
      const my = cp.y + Math.sin(cp.bob || 0) * 12;
      if (imgs.propSeaMine) {
        const im = imgs.propSeaMine;
        const th = 64;
        const tw = (im.width / im.height) * th;
        ctx.drawImage(im, sx - tw / 2, my - th / 2, tw, th);
      } else {
        ctx.save();
        ctx.fillStyle = '#3a4a5e';
        ctx.strokeStyle = '#ff5959';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, my, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      renderShootReticle(ctx, sx, my, game.time || 0);
    } else if (cp.kind === 'boss_tentacle') {
      const tImg = imgs.propBossTentacle;
      if (tImg) {
        const th = 72;
        const tw = (tImg.width / tImg.height) * th;
        ctx.save();
        ctx.translate(sx, cp.y);
        ctx.rotate(Math.sin((game.time || 0) * 5) * 0.14);
        ctx.drawImage(tImg, -tw * 0.58, -th / 2, tw, th);
        ctx.restore();
        // Subtle cyan grapple-target pulse ring around claw tip
        const pulse = 0.8 + 0.2 * Math.sin((game.time || 0) * 10);
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 250, 255, 0.78)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(sx, cp.y, 26 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        renderWeakpointCoreVfx(ctx, sx, cp.y, '#1e8ea8', '#8cfaff', 22, game.time || 0, imgs.art2_weak_core);
      }
    } else if (cp.kind === 'boss_engine') {
      const eImg = imgs.propBossEngine;
      if (eImg) {
        const eh = 72;
        const ew = (eImg.width / eImg.height) * eh;
        const vib = Math.sin((game.time || 0) * 32) * 1.5;
        ctx.save();
        ctx.drawImage(eImg, sx - ew / 2, cp.y - eh / 2 + vib, ew, eh);
        const pulse = 0.82 + 0.18 * Math.sin((game.time || 0) * 11);
        ctx.strokeStyle = 'rgba(255, 232, 120, 0.82)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(sx, cp.y, 28 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        renderWeakpointCoreVfx(ctx, sx, cp.y, '#ff6a1a', '#ffe878', 24, game.time || 0, imgs.art2_weak_core);
      }
    } else if (cp.kind === 'boss_meteor') {
      const mImg = imgs[cp.spriteKey || 'propMeteor1'] || imgs.propMeteor1;
      ctx.save();
      ctx.translate(sx, cp.y);
      ctx.rotate(cp.rot || game.time * 1.2);
      if (mImg) {
        ctx.drawImage(mImg, -28, -28, 56, 56);
      } else {
        ctx.fillStyle = '#6e4e8a';
        ctx.strokeStyle = '#ff9ae8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      if (!cp.hurled) {
        const pulse = 0.84 + 0.16 * Math.sin((game.time || 0) * 10);
        ctx.save();
        ctx.strokeStyle = Math.floor((game.time || 0) * 8) % 2 === 0
          ? 'rgba(140, 250, 255, 0.84)'
          : 'rgba(214, 138, 255, 0.88)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(sx, cp.y, 33 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
  }

  // W1-M5: P3 exclusive visual telegraphs for Boss 5~8
  const sid = game.stage.id;
  if (sid === 'ocean' && b.state === 'p3_tilted_barrage') {
    ctx.save();
    ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
    ctx.rotate((10 * Math.PI) / 180);
    ctx.strokeStyle = 'rgba(255, 136, 48, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-VIEW_WIDTH * 0.46, -VIEW_HEIGHT * 0.42, VIEW_WIDTH * 0.92, VIEW_HEIGHT * 0.84);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#ff9b42';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ 断船倾斜 10° · 燃烧油桶齐射!', VIEW_WIDTH / 2, 112);
    ctx.restore();
  } else if (sid === 'deepsea' && b.state === 'p3_tentacle_sweep') {
    ctx.save();
    if (!b._p3Sweeping) {
      // Soft feathered red low-altitude sweep warning ribbon
      const pulse = 0.55 + 0.4 * Math.sin(game.time * 26);
      const wg = ctx.createLinearGradient(0, GROUND_Y - 62, 0, GROUND_Y - 6);
      wg.addColorStop(0, 'rgba(255, 42, 86, 0)');
      wg.addColorStop(0.5, `rgba(255, 52, 92, ${0.28 * pulse})`);
      wg.addColorStop(1, 'rgba(255, 42, 86, 0)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, GROUND_Y - 62, VIEW_WIDTH, 56);

      ctx.strokeStyle = `rgba(255, 92, 128, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = (game.time || 0) * 160;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 34);
      ctx.lineTo(VIEW_WIDTH, GROUND_Y - 34);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff85a0';
      ctx.strokeStyle = '#1c040c';
      ctx.lineWidth = 3;
      ctx.font = '900 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('⚠ 巨型触手贴地横扫! 快起跳/上浮!', VIEW_WIDTH / 2, GROUND_Y - 54);
      ctx.fillText('⚠ 巨型触手贴地横扫! 快起跳/上浮!', VIEW_WIDTH / 2, GROUND_Y - 54);
    } else {
      const tipX = (b._p3SweepX ?? b.x) - game.camX;
      const baseX = b.x - game.camX;
      const sweepY = GROUND_Y - 34;
      const span = Math.max(24, baseX - tipX);
      // Segmented mechanical-organic armored kraken tentacle arm (W6-ART3 sprite segments with fallback)
      const segImg = imgs.art3_kraken_seg;
      const segStep = 26;
      const segCount = Math.max(1, Math.floor(span / segStep));
      for (let i = 0; i < segCount; i++) {
        const f = i / Math.max(1, segCount);
        const px = baseX - i * segStep;
        const py = sweepY + Math.sin(f * 10 - (game.time || 0) * 16) * 5;
        if (segImg) {
          const sw = 44 - f * 8;
          const sh = sw * (segImg.height / segImg.width);
          ctx.drawImage(segImg, px - sw / 2, py - sh / 2, sw, sh);
        } else {
          const rad = 16 - f * 4;
          ctx.fillStyle = i % 2 === 0 ? '#1b4a5e' : '#2a667c';
          ctx.strokeStyle = '#0a1c26';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(px, py, rad * 1.1, rad * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Glowing cyan bio-rivet node
          ctx.fillStyle = '#7bf5ff';
          ctx.beginPath();
          ctx.arc(px, py - rad * 0.25, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Mechanical claw tip sprite at leading edge
      const clawImg = imgs.propBossTentacle;
      if (clawImg) {
        const ch = 68;
        const cw = (clawImg.width / clawImg.height) * ch;
        ctx.drawImage(clawImg, tipX - cw * 0.35, sweepY - ch / 2, cw, ch);
      }
      drawStarFlare(ctx, tipX, sweepY, 22, 5, '#ffffff', 'rgba(110, 245, 255, 0.8)', 0.85, (game.time || 0) * 6);
    }
    ctx.restore();
  } else if (sid === 'sky' && b.state === 'p3_low_dive' && (b._p3Windup || 0) > 0) {
    const bx = b.x - game.camX;
    const pulse = 0.5 + 0.5 * Math.sin((game.time || 0) * 26);
    ctx.save();
    ctx.strokeStyle = `rgba(110, 242, 255, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(bx, b.y - 40);
    ctx.lineTo(Math.max(120, bx - 220), GROUND_Y - 75);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  } else if (sid === 'space' && b.state === 'p3_meteor_orbit') {
    const bx = b.x - game.camX;
    const by = b.y - 115;
    const px = game.player.x - game.camX;
    const py = game.player.y - 40;
    ctx.save();
    ctx.strokeStyle = 'rgba(214, 123, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(bx, by, 125, 0, Math.PI * 2);
    ctx.stroke();
    if (!b._p3BeamFired && typeof b._p3BeamY === 'number') {
      const pulse = 0.55 + 0.45 * Math.sin((game.time || 0) * 28);
      ctx.strokeStyle = `rgba(255, 69, 181, ${0.42 + pulse * 0.48})`;
      ctx.lineWidth = 3 + pulse * 2;
      ctx.setLineDash([14, 8]);
      ctx.lineDashOffset = (game.time || 0) * 180;
      ctx.beginPath();
      ctx.moveTo(0, b._p3BeamY);
      ctx.lineTo(bx - 40, b._p3BeamY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

function ensureEmperorP3Meteors(b) {
  const activeMeteors = b.crackProps.filter((c) => c.kind === 'boss_meteor' && c.alive);
  if (activeMeteors.length >= 3) return;
  let totalMeteors = b.crackProps.filter((c) => c.kind === 'boss_meteor').length;
  while (totalMeteors < 3) {
    const idx = totalMeteors;
    b.crackProps.push({
      kind: 'boss_meteor',
      x: b.x + Math.cos((idx * Math.PI * 2) / 3) * 125,
      y: b.y - 115 + Math.sin((idx * Math.PI * 2) / 3) * 80,
      vx: 0,
      vy: 0,
      hurled: false,
      orbiting: true,
      orbitAngle: (idx * Math.PI * 2) / 3,
      orbitRadius: 125,
      spriteKey: METEOR_SPRITES[idx % METEOR_SPRITES.length],
      rot: idx * 0.9,
      alive: true,
      respawnTimer: 0,
    });
    totalMeteors += 1;
  }
}

// ==================== W1-M5: BOSS 5~8 P3 EXCLUSIVE HANDLERS ====================

// 5. Ocean (Dreadnought): Tilted 10 deg hull + 3 bouncing flaming oil barrels + suppression barrage
registerBossP3Handler('ocean', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_tilted_barrage';
    b.stateTimer = 1.65;
    b._p3BarrelsLeft = 3;
    b._p3BarrelCd = 0.15;
    b._p3TiltDeg = 10;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 断船倾斜 · 燃烧油桶齐射!', '#ff9b42', 1.2);
    logEvent(game, 'boss_move', 'p3_tilted_barrage');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    b._p3BarrelCd = (b._p3BarrelCd || 0) - dt;
    if (b._p3BarrelsLeft > 0 && b._p3BarrelCd <= 0) {
      b._p3BarrelsLeft -= 1;
      b._p3BarrelCd = 0.38;
      b.fireAnim = 0.25;
      game.audio.playGrenadeThrow();
      const idx = 2 - b._p3BarrelsLeft;
      // W6-M9 S5: barrels are lobbed from the fore_turret anchor.
      const fore = b.parts?.find((p) => p.id === 'fore_turret');
      const bp = fore ? getPartAnchorWorld(game, fore) : { x: b.x - 100, y: b.y - 115 };
      game.enemyBullets.push({
        kind: 'mortar',
        x: bp.x,
        y: bp.y,
        vx: -(240 + idx * 95),
        vy: -(320 + idx * 45),
        gravity: 640,
        r: 12,
        dmg: 18,
        life: 3.4,
        color: '#ff6a2b',
      });
      if (b._p3BarrelsLeft === 0) {
        bossFireSpread(game, 4, '#ffae38', 320);
      }
    }
    if (b.stateTimer <= 0) {
      b._p3TiltDeg = 0;
      b._noBodyContact = false;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});

// 6. Deepsea (Kraken Sub): 0.75s red line warning -> low-altitude tentacle sweep + purple ink pulse ring
registerBossP3Handler('deepsea', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_tentacle_sweep';
    b.stateTimer = 1.65;
    b._p3WarnTimer = 0.75;
    b._p3Sweeping = false;
    b._p3SweepX = b.x;
    b._p3SweepHit = false;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 深渊触手贴地横扫!', '#c86bff', 1.2);
    logEvent(game, 'boss_move', 'p3_tentacle_sweep');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    if (!b._p3Sweeping) {
      b._p3WarnTimer -= dt;
      if (b._p3WarnTimer <= 0) {
        b._p3Sweeping = true;
        b._p3SweepX = b.x - 60;
        game.shake = Math.max(game.shake, 9);
        bossFireRadialRing(game, 8, '#c86bff');
      }
    } else {
      b._p3SweepX -= 760 * dt;
      if (!b._p3SweepHit && game.player.y > GROUND_Y - 78 && Math.abs(game.player.x - b._p3SweepX) < 55 - (22 - game._playerHurtBox().halfW)) {
        b._p3SweepHit = true;
        game.hurtPlayer(20, { heavy: true });
      }
    }
    if (b.stateTimer <= 0) {
      b._p3Sweeping = false;
      b._noBodyContact = false;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});

// 7. Sky (Zeppelin): Low-altitude out-of-control dive + cross storm spread (exposes engine pod lower!)
registerBossP3Handler('sky', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_low_dive';
    b._p3Windup = P3_LOW_DIVE_WINDUP_SEC;
    b.stateTimer = 1.8 + P3_LOW_DIVE_WINDUP_SEC;
    b._p3DiveDir = -1;
    b._p3FireCd = 0.45;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 190, '⚠ 失控低空俯冲! 舌粘引擎破防!', '#6ef2ff', 1.2);
    logEvent(game, 'boss_move', 'p3_low_dive');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    if ((b._p3Windup || 0) > 0) {
      b._p3Windup = Math.max(0, b._p3Windup - dt);
      b.y += ((b.baseY - 18) - b.y) * Math.min(1, dt * 5);
      b.x += (game.nextFxRandom() - 0.5) * 3;
      return;
    }
    // Swoop low toward GROUND_Y - 75 so exposed engine pod is reachable
    b.y += ((GROUND_Y - 75) - b.y) * Math.min(1, dt * 4.5);
    b.x += (b._p3DiveDir || -1) * 320 * dt;
    if (b.x <= b.arenaLeft + 240) b._p3DiveDir = 1;
    else if (b.x >= b.targetX) b._p3DiveDir = -1;
    b._p3FireCd = (b._p3FireCd || 0.45) - dt;
    if (b._p3FireCd <= 0) {
      b._p3FireCd = 0.65;
      bossFireSpread(game, 4, '#6ef2ff', 330);
    }
    if (b.stateTimer <= 0) {
      b._noBodyContact = false;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});

// 8. Space (Galactic Emperor): Orbiting meteors + gravity pull + internal horizontal beam + reflectable meteor toss
registerBossP3Handler('space', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_meteor_orbit';
    b.stateTimer = EMPEROR_P3_DURATION;
    b._p3Elapsed = 0;
    b._p3BeamY = Math.max(190, Math.min(GROUND_Y - 50, game.player.y - 40));
    b._p3BeamFired = false;
    b._p3MeteorThrown = false;
    ensureEmperorP3Meteors(b);
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 引力牵引 · 真身光束与陨石!', '#d67bff', 1.2);
    logEvent(game, 'boss_move', 'p3_meteor_orbit');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    b._p3Elapsed = (b._p3Elapsed || 0) + dt;
    // Gentle gravity pull toward Emperor center
    const dx = (b.x - 160) - game.player.x;
    if (Math.abs(dx) > 16) {
      game.player.x += Math.sign(dx) * Math.min(Math.abs(dx), 85 * dt);
    }
    // Beat 1: Emperor's true-form narrow horizontal beam (handled internally, never logs 'hlaser')
    if (!b._p3BeamFired && b._p3Elapsed >= EMPEROR_P3_BEAM_WINDUP) {
      b._p3BeamFired = true;
      b.fireAnim = 0.55;
      const beamY = typeof b._p3BeamY === 'number' ? b._p3BeamY : (GROUND_Y - 80);
      game.audio.playBossLaser();
      game.shake = Math.max(game.shake, 8);
      game.particles.spawnLaserBeam(b.x - 50, beamY, game.camX - 40, beamY, '#ff45b5', 22, 0.36);
      if (Math.abs((game.player.y - 45 * game._playerHurtBox().scale) - beamY) < 30) {
        game.hurtPlayer(22, { heavy: true });
      }
    }
    // Beat 2: Toss 1 glowing purple meteor projectile from the orbit ring (swallowable/spittable, keeps >=3 orbiting meteors intact)
    if (!b._p3MeteorThrown && b._p3Elapsed >= EMPEROR_P3_METEOR_THROW_AT) {
      b._p3MeteorThrown = true;
      const sx = b.x - 95;
      const sy = b.y - 115;
      const mdx = game.player.x - sx;
      const mdy = (game.player.y - 42) - sy;
      const mdist = Math.max(1, Math.hypot(mdx, mdy));
      game.enemyBullets.push({
        kind: 'plasma',
        x: sx,
        y: sy,
        vx: (mdx / mdist) * 340,
        vy: (mdy / mdist) * 340,
        r: 13,
        dmg: 18,
        life: 3.5,
        color: '#e07bff',
      });
      game.particles.spawnMuzzleFlash(sx, sy, mdx / mdist, mdy / mdist, 22, '#e07bff');
      game.audio.playShot('PLASMA');
    }
    if (b.stateTimer <= 0) {
      b._noBodyContact = false;
      b.state = 'patrol';
      b.stateTimer = EMPEROR_P3_PATROL_GAP;
    }
  },
});

// Auto-register T8b hooks into bossController
registerBoss5to8Hooks({
  init: initBoss5to8,
  update: updateBoss5to8,
  renderBg: renderBoss5to8Bg,
  renderFg: renderBoss5to8Fg,
});
