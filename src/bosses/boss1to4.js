// T8a: Boss 1~4 (valley, desert, oasis, cave) 3-Phase Scene Changes & Crack Mechanics

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../level.js';
import { triggerBossCrack, registerBossP3Handler } from './bossController.js';
import { markSpecialChallenge } from '../systems/scoring.js';
import { logEvent } from '../systems/setPieces.js';
import { renderMagmaPillarVfx } from '../render/vfxRenderer.js';
import { applyWaterToEnemies } from '../systems/frogAbilities.js';
import { getBossDrawRect } from './bossParts.js';

export function initBoss1to4(game) {
  ensureBoss1to4P3Handlers();
  const b = game.boss;
  const sid = game.stage.id;
  const left = b.arenaLeft;
  b.crackProps = [];

  if (sid === 'valley') {
    // Stone bridge pillar for Boss 1 to slam into during charge
    b.crackProps.push({
      kind: 'bridge_pillar',
      x: left + 330,
      y: GROUND_Y,
      w: 58,
      h: 120,
      alive: true,
      respawnTimer: 0,
    });
  } else if (sid === 'desert') {
    // Desert scorpion shoots swallowable venom stingers periodically
    b._stingerCd = 2.6;
  } else if (sid === 'oasis') {
    // Floating naval sea mines near Boss 3
    b.crackProps.push(
      { kind: 'boss_mine', x: left + 500, y: GROUND_Y - 78, r: 34, alive: true, respawnTimer: 0, bob: 0 },
      { kind: 'boss_mine', x: left + 650, y: GROUND_Y - 96, r: 34, alive: true, respawnTimer: 0, bob: 1.8 }
    );
  } else if (sid === 'cave') {
    // Hanging/standing crystal stalactite pillars for Boss 4 to crash into
    b.crackProps.push(
      { kind: 'boss_stalactite', x: left + 370, y: GROUND_Y, w: 68, h: 128, alive: true, respawnTimer: 0 },
      { kind: 'boss_stalactite', x: left + 540, y: GROUND_Y, w: 68, h: 128, alive: true, respawnTimer: 0 }
    );
  }
}

export function updateBoss1to4(game, dt) {
  const b = game.boss;
  const sid = game.stage.id;

  // Respawn consumed crack props after cooldown so player always has counterplay
  for (const cp of b.crackProps) {
    if (!cp.alive) {
      cp.respawnTimer -= dt;
      if (cp.respawnTimer <= 0) cp.alive = true;
    }
  }

  if (sid === 'valley') {
    // Phase 3: river becomes real water (wading rules apply)
    if (b.sceneChanged) {
      game.waterLevelY = GROUND_Y - 46;
      applyWaterToEnemies(game, dt);
    }
    // Phase 3: tank falls into river, turret floats (unless in p3_turret_sweep which controls y)
    if (b.sceneChanged && b.state !== 'p3_turret_sweep') {
      b.y = GROUND_Y - 18 + Math.sin(game.time * 4.2) * 8;
    }
    // Crack: Boss charging collides with stone bridge pillar
    if (b.state === 'charge') {
      for (const cp of b.crackProps) {
        if (cp.alive && cp.kind === 'bridge_pillar' && Math.abs(b.x - cp.x) < 105) {
          cp.alive = false;
          cp.respawnTimer = 9.0;
          game.particles.spawnExplosion(cp.x, cp.y - 60, 1.1);
          triggerBossCrack(game, '撞击桥墩破防！');
          break;
        }
      }
    }
  } else if (sid === 'desert') {
    // Periodically fire swallowable glowing venom stinger
    b._stingerCd = (b._stingerCd || 2.5) - dt;
    if (b._stingerCd <= 0 && b.state !== 'cracked') {
      b._stingerCd = b.phase === 3 ? 2.4 : 3.2;
      logEvent(game, 'boss_move', 'stinger');
      game.enemyBullets.push({
        kind: 'stinger',
        x: b.x - 95,
        y: b.y - 125,
        vx: -330,
        vy: 0,
        dmg: 16,
        r: 10,
        color: '#b8ff4d',
        life: 3.0,
      });
    }
    // Crack: reflected player bullet (swallowed & spit back by tongue) hits Boss eyes
    for (let i = game.playerBullets.length - 1; i >= 0; i--) {
      const pb = game.playerBullets[i];
      if (pb.reflectedFromDmg > 0 && Math.abs(pb.x - b.x) < 130 && pb.y >= b.y - 220 && pb.y <= b.y + 10) {
        game.playerBullets.splice(i, 1);
        const bossDmg = Math.min(24, Math.max(14, Math.round(pb.reflectedFromDmg * 1.25)));
        game._damageBoss(bossDmg, pb.x, pb.y, { noPart: true });
        if (b.dead) {
          markSpecialChallenge(game, '专属奖章：反吐终结！');
        } else {
          triggerBossCrack(game, '反吐毒针命中蝎眼！');
          if (game.scoring) {
            game.scoring.specialProgress = (game.scoring.specialProgress || 0) + 1;
            if (game.scoring.specialProgress >= 2) {
              markSpecialChallenge(game, '专属奖章：反吐破防！');
            }
          }
        }
        break;
      }
    }
  } else if (sid === 'oasis') {
    // Phase 3: highest tide, gunboat swirls in water
    if (b.sceneChanged) {
      if (game.mechanic && game.mechanic.id === 'oasis') game.mechanic.bossFlood = true;
      b.y = GROUND_Y - 26 + Math.sin(game.time * 5.5) * 12;
    }
    // Crack: enemy/boss bullet or player bullet detonates a sea mine near Boss
    for (const cp of b.crackProps) {
      if (!cp.alive || cp.kind !== 'boss_mine') continue;
      cp.bob += dt * 2.5;
      const my = cp.y + Math.sin(cp.bob) * 12;
      let triggered = false;
      for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
        const eb = game.enemyBullets[i];
        if (Math.hypot(eb.x - cp.x, eb.y - my) < cp.r + 18) {
          game.enemyBullets.splice(i, 1);
          triggered = true;
          break;
        }
      }
      if (!triggered) {
        for (let i = game.playerBullets.length - 1; i >= 0; i--) {
          const pb = game.playerBullets[i];
          if (Math.hypot(pb.x - cp.x, pb.y - my) < cp.r + 16) {
            game.playerBullets.splice(i, 1);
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
        }
      }
    }
  } else if (sid === 'cave') {
    // Crack: Boss charging or P3 diagonal magma-drill crashes into crystal stalactite pillar
    if (b.state === 'charge' || b.state === 'p3_magma_drill') {
      for (const cp of b.crackProps) {
        if (cp.alive && cp.kind === 'boss_stalactite' && Math.abs(b.x - cp.x) < 110) {
          cp.alive = false;
          cp.respawnTimer = 9.0;
          b._p3MagmaActive = false;
          b._p3MagmaXs = null;
          b.y = GROUND_Y;
          game.particles.spawnExplosion(cp.x, cp.y - 64, 1.15);
          triggerBossCrack(game, '钟乳石砸压破防！');
          markSpecialChallenge(game, '专属奖章：钟乳破防！');
          break;
        }
      }
    }
  }
}

export function renderBoss1to4Bg(game, ctx) {
  const b = game.boss;
  const sid = game.stage.id;

  // valley / oasis phase-3 water is rendered by the generic world water layers (worldRenderer)
  if (sid === 'cave' && b.sceneChanged) {
    // Collapsed deep magma cavern glow
    ctx.save();
    const grad = ctx.createLinearGradient(0, GROUND_Y - 140, 0, VIEW_HEIGHT);
    grad.addColorStop(0, 'rgba(255, 72, 16, 0)');
    grad.addColorStop(1, 'rgba(255, 72, 16, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, GROUND_Y - 140, VIEW_WIDTH, VIEW_HEIGHT - (GROUND_Y - 140));
    ctx.restore();
  }
}

export function renderBoss1to4Fg(game, ctx) {
  const b = game.boss;
  const sid = game.stage.id;
  const imgs = game.assets?.images || {};

  // Render arena crack props using TA2a G6a sprites!
  for (const cp of b.crackProps) {
    if (!cp.alive) continue;
    const sx = cp.x - game.camX;
    if (sx < -100 || sx > VIEW_WIDTH + 100) continue;

    if (cp.kind === 'bridge_pillar' && imgs.propBridgePillar) {
      const im = imgs.propBridgePillar;
      const th = 120;
      const tw = (im.width / im.height) * th;
      ctx.drawImage(im, sx - tw / 2, cp.y - th, tw, th);
    } else if (cp.kind === 'boss_mine' && imgs.propSeaMine) {
      const im = imgs.propSeaMine;
      const my = cp.y + Math.sin(cp.bob || 0) * 12;
      const th = 68;
      const tw = (im.width / im.height) * th;
      ctx.drawImage(im, sx - tw / 2, my - th / 2, tw, th);
    } else if (cp.kind === 'boss_stalactite' && imgs.propStalactite) {
      const im = imgs.propStalactite;
      const th = 124;
      const tw = (im.width / im.height) * th;
      ctx.drawImage(im, sx - tw / 2, cp.y - th, tw, th);
    }
  }

  // Desert Boss Phase 3: Full-screen sandstorm mask with glowing scorpion eyes!
  if (sid === 'desert' && b.sceneChanged && !b.dead) {
    const px = game.player.x - game.camX;
    const py = game.player.y - 46;
    const bx = b.x - game.camX;
    const by = b.y - 140;
    ctx.save();
    ctx.fillStyle = 'rgba(138, 86, 28, 0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    // Highlight player circle & glowing scorpion eyes
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createRadialGradient(px, py, 20, px, py, 165);
    pg.addColorStop(0, 'rgba(255, 232, 160, 0.35)');
    pg.addColorStop(1, 'rgba(255, 232, 160, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, 165, 0, Math.PI * 2);
    ctx.fill();

    // Glowing scorpion eyes
    ctx.fillStyle = '#ff3b1f';
    ctx.beginPath();
    ctx.arc(bx - 52, by, 9, 0, Math.PI * 2);
    ctx.arc(bx - 28, by - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff080';
    ctx.beginPath();
    ctx.arc(bx - 52, by, 4, 0, Math.PI * 2);
    ctx.arc(bx - 28, by - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // W1-M4: P3 exclusive visual telegraphs for Boss 1~4
  if (sid === 'desert' && b.state === 'p3_burrow' && b._p3Phase === 'submerged') {
    const tx = (b._p3TrackX || game.player.x) - game.camX;
    ctx.save();
    const mKey = (Math.floor((game.time || 0) * 12) % 2 === 0) ? 'm7_fx_mound_0' : 'm7_fx_mound_1';
    const mImg = game.assets?.images?.[mKey];
    if (mImg) {
      const mw = 96 + Math.sin((game.time || 0) * 24) * 8;
      const mh = Math.max(32, mw * (mImg.height / mImg.width));
      ctx.drawImage(mImg, tx - mw / 2, GROUND_Y - mh + 6, mw, mh);
    } else {
      ctx.fillStyle = 'rgba(255, 196, 72, 0.72)';
      ctx.strokeStyle = '#ff4b2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(tx, GROUND_Y - 6, 46 + Math.sin(game.time * 24) * 6, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe94d';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const wImg = game.assets?.images?.art3_ui_warn;
    if (wImg) {
      ctx.drawImage(wImg, tx - 44, GROUND_Y - 49, 16, 16);
      ctx.fillText('潜沙预警!', tx + 6, GROUND_Y - 36);
    } else {
      ctx.fillText('⚠ 潜沙预警!', tx, GROUND_Y - 36);
    }
    ctx.restore();
  } else if (sid === 'oasis' && b.state === 'p3_whirlpool' && typeof b._p3VortexX === 'number') {
    const vx = b._p3VortexX - game.camX;
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 250, 255, 0.85)';
    ctx.lineWidth = 4;
    for (let r = 24; r <= 78; r += 26) {
      ctx.beginPath();
      ctx.ellipse(vx, GROUND_Y - 24, r, r * 0.28, 0, game.time * 6 + r, game.time * 6 + r + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#8ef8ff';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('涨潮漩涡', vx, GROUND_Y - 62);
    ctx.restore();
  } else if (sid === 'cave' && b.state === 'p3_magma_drill' && Array.isArray(b._p3MagmaXs)) {
    for (let idx = 0; idx < b._p3MagmaXs.length; idx++) {
      const sx = b._p3MagmaXs[idx] - game.camX;
      renderMagmaPillarVfx(ctx, sx, Boolean(b._p3MagmaActive), game.time || 0, idx, game.assets?.images);
    }
  }
}

// ==================== W1-M4: BOSS 1~4 P3 EXCLUSIVE HANDLERS ====================
// W6-M9 S2: p3_whirlpool no longer borrows the (already broken) oasis turret spread; it sprays water from the croc mouth.
function fireCrocMouthSpray(game, count, color, speed) {
  const b = game.boss;
  b.fireAnim = 0.65;
  game.audio.playShot('PLASMA');
  const total = b.phase >= 2 ? count + 2 : count;
  // W6-M9 S4: mouth point in the whole-image (u=0.08, v=0.66) so the spray starts at the croc's open jaws.
  const rc = getBossDrawRect(game);
  const ox = rc.x0 + 0.08 * rc.w, oy = rc.y0 + 0.66 * rc.h;
  const baseAng = Math.atan2((game.player.y - 45) - oy, game.player.x - ox);
  for (let i = 0; i < total; i++) {
    const ang = baseAng + (i - (total - 1) / 2) * 0.19;
    game.enemyBullets.push({
      kind: 'plasma', x: ox, y: oy,
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 10, dmg: 17, life: 3.2, color,
    });
  }
  game.particles.spawnMuzzleFlash(ox - 10, oy, -1, 0, 22, color);
}

let _boss1to4P3Registered = false;
function ensureBoss1to4P3Handlers() {
  if (_boss1to4P3Registered) return;
  _boss1to4P3Registered = true;

  // 1. Valley (Iron Ram Tank): Hover turret + 360-deg rotating machinegun sweep
  // Note: triggers on roll >= 0.58 (42% prob) so roll < 0.38 still triggers startBossCharge in bossController!
  registerBossP3Handler('valley', {
  tryAttack(game, roll) {
    if (roll < 0.58) return false;
    const b = game.boss;
    b.state = 'p3_turret_sweep';
    b.stateTimer = 1.6;
    b._p3Tick = 0.08;
    b._p3Angle = 0;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 悬垂机炮360°扫射!', '#ffbe3d', 1.2);
    logEvent(game, 'boss_move', 'p3_turret_sweep');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    b.x = (b.targetX - 105) + Math.sin(game.time * 4.2) * 90;
    b.y = GROUND_Y - 115 + Math.sin(game.time * 6.0) * 16;
    b._p3Tick = (b._p3Tick || 0) - dt;
    if (b._p3Tick <= 0) {
      b._p3Tick = 0.18;
      b._p3Angle = (b._p3Angle || 0) + 0.52;
      b.fireAnim = 0.15;
      game.audio.playShot('H');
      for (let k = 0; k < 3; k++) {
        const ang = b._p3Angle + (k * Math.PI * 2) / 3;
        game.enemyBullets.push({
          kind: 'plasma',
          x: b.x - 30,
          y: b.y - 95,
          vx: Math.cos(ang) * 285,
          vy: Math.sin(ang) * 285,
          r: 8,
          dmg: 15,
          life: 2.6,
          color: '#ffae38',
        });
      }
    }
    if (b.stateTimer <= 0) {
      b.state = 'patrol';
      b.stateTimer = 1.05;
      b._noBodyContact = false;
    }
  },
});

// 2. Desert (Sandstorm Scorpion): Burrow stealth 0.9s + sand tracking -> erupt & fire 2 swallowable stingers
registerBossP3Handler('desert', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_burrow';
    b.stateTimer = 1.5;
    b._p3Phase = 'submerged';
    b._p3SubTimer = 0.9;
    b._noBodyContact = true;
    b._p3TrackX = game.player.x;
    game.audio.playBossWarning();
    game.particles.spawnDust(b.x, GROUND_Y, 16);
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 潜沙突袭!', '#ffd84d', 1.2);
    logEvent(game, 'boss_move', 'p3_burrow');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    if (b._p3Phase === 'submerged') {
      b._p3SubTimer -= dt;
      b._p3TrackX += (game.player.x - b._p3TrackX) * Math.min(1, dt * 4.5);
      b._p3TrackX = Math.max(b.arenaLeft + 120, Math.min(b.targetX - 80, b._p3TrackX));
      b.y = GROUND_Y + 260;
      if (game.nextFxRandom() < 0.45) {
        game.particles.spawnDust(b._p3TrackX, GROUND_Y, 2);
      }
      if (b._p3SubTimer <= 0) {
        b._p3Phase = 'erupt';
        b._noBodyContact = false;
        b.x = Math.max(b.arenaLeft + 260, Math.min(b.targetX, b._p3TrackX + 150));
        b.y = GROUND_Y;
        b.stateTimer = 0.6;
        b.fireAnim = 0.5;
        game.shake = Math.max(game.shake, 10);
        game.particles.spawnDust(b.x, GROUND_Y, 18);
        game.audio.playExplosion(false);
        // Fire 2 high-speed swallowable venom stingers (dmg: 18)
        for (let i = 0; i < 2; i++) {
          game.enemyBullets.push({
            kind: 'stinger',
            x: b.x - 95,
            y: b.y - 115 - i * 32,
            vx: -(395 + i * 45),
            vy: i === 0 ? 15 : -15,
            dmg: 18,
            r: 10,
            color: '#b8ff4d',
            life: 3.0,
          });
        }
      }
    } else if (b.stateTimer <= 0) {
      b._noBodyContact = false;
      b._p3Phase = null;
      b.y = GROUND_Y;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});

// 3. Oasis (Crocodile Gunboat): 2.0s rising-tide whirlpool pull + underwater high-speed bite dash
registerBossP3Handler('oasis', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_whirlpool';
    b.stateTimer = 2.0;
    b._p3VortexX = b.arenaLeft + VIEW_WIDTH * 0.46;
    b._p3BiteDir = -1;
    b._p3FireCd = 0.65;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 涨潮漩涡冲咬!', '#4df2ff', 1.2);
    logEvent(game, 'boss_move', 'p3_whirlpool');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    // Gently pull player toward whirlpool center
    const dx = b._p3VortexX - game.player.x;
    if (Math.abs(dx) > 12) {
      game.player.x += Math.sign(dx) * Math.min(Math.abs(dx), 95 * dt);
    }
    // Underwater high-speed crocodile bite pass
    b.x += (b._p3BiteDir || -1) * 350 * dt;
    b.y = GROUND_Y - 16 + Math.sin(game.time * 8) * 10;
    if (b.x <= b.arenaLeft + 170) b._p3BiteDir = 1;
    else if (b.x >= b.targetX) b._p3BiteDir = -1;
    b._p3FireCd = (b._p3FireCd || 0.6) - dt;
    if (b._p3FireCd <= 0) {
      b._p3FireCd = 0.85;
      fireCrocMouthSpray(game, 3, '#6fd8ff', 310);
    }
    if (b.stateTimer <= 0) {
      b._p3VortexX = null;
      b._noBodyContact = false;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});

// 4. Cave (Core Mega-Drill): 0.8s warning -> 3 magma columns + diagonal cross-drill (can still crack on stalactites!)
registerBossP3Handler('cave', {
  tryAttack(game, roll) {
    if (roll >= 0.48) return false;
    const b = game.boss;
    b.state = 'p3_magma_drill';
    b.stateTimer = 1.95;
    b._p3MagmaTimer = 0.8;
    b._p3MagmaActive = false;
    b._p3MagmaXs = [b.arenaLeft + 180, b.arenaLeft + 410, b.arenaLeft + 640];
    b._p3HitCd = 0;
    game.audio.playBossWarning();
    game.particles.addPopup(b.x - 40, b.y - 210, '⚠ 岩浆柱喷发 · 交叉冲钻!', '#ff6a2b', 1.2);
    logEvent(game, 'boss_move', 'p3_magma_drill');
    return true;
  },
  updateState(game, dt) {
    const b = game.boss;
    if (!b._p3MagmaActive) {
      b._p3MagmaTimer -= dt;
      b.y += ((GROUND_Y - 110) - b.y) * Math.min(1, dt * 6);
      if (b._p3MagmaTimer <= 0) {
        b._p3MagmaActive = true;
        game.shake = Math.max(game.shake, 11);
        game.audio.playExplosion(true);
      }
    } else {
      // Diagonal cross-drill across the cavern (crack collision checked in updateBoss1to4!)
      b.x -= 380 * dt;
      b.y = Math.min(GROUND_Y, b.y + 150 * dt);
      if (b.x <= b.arenaLeft + 150) {
        b.x = b.arenaLeft + 150;
      }
      b._p3HitCd = Math.max(0, (b._p3HitCd || 0) - dt);
      if (b._p3HitCd <= 0 && Array.isArray(b._p3MagmaXs)) {
        for (const mx of b._p3MagmaXs) {
          if (Math.abs(game.player.x - mx) < 34 - (22 - game._playerHurtBox().halfW)) {
            game.hurtPlayer(16, { heavy: true });
            b._p3HitCd = 0.5;
            break;
          }
        }
      }
    }
    if (b.stateTimer <= 0) {
      b._p3MagmaActive = false;
      b._p3MagmaXs = null;
      b._noBodyContact = false;
      b.y = GROUND_Y;
      b.state = 'patrol';
      b.stateTimer = 1.05;
    }
  },
});
}
