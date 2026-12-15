// T7.2: Sunscorch Desert Mechanics
// - Core Mechanic: Sandstorm visibility mask (170px radius around frog + off-screen enemy edge arrows)
//   + Quicksand crouch 1.0s -> Hidden underground tunnel warp with bonus loot
// - Segment: Sandworm Belly (fromX 6100 ~ toX 7700, 1600px stomach mini-stage with bgS2WormFar/Mid,
//   stomach acid hazard, breakable stomach wall -> spat back out to desert surface)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import { isBurrowed } from '../systems/vehicles.js';
import { renderAcidPoolVfx, renderPanoramicBackdrop } from '../render/vfxRenderer.js';

export const SANDSTORM_OUTER_ALPHA = 0.76; // 沙暴外圈遮罩透明度（原 0.90，降低以保证地形与敌弹可读）

export const DESERT_MECH_CFG = {
  SANDSTORM_RADIUS: 170,
  SANDSTORM_OUTER_ALPHA,
  SANDSTORM_CYCLE_INTERVAL: 24, // 沙漠单一沙暴周期(秒)
  SANDSTORM_DURATION: 6.5,      // 沙漠单一沙暴持续时长(秒)
  QUICKSAND_CROUCH_SEC: 1.0,
  TUNNEL_WARP_DIST: 560,
  WORM_WALL_HP: 28,
  WORM_ACID_TICK: 0.75,
  WORM_ACID_DMG: 8,
};

const desertMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'worm_chase', fromX: 6100, toX: 7700 };
    const m = {
      id: 'desert',
      // Sandstorm mask
      sandstormMaskActive: false,
      sandstormTimer: 10.0,
      sandstormActiveLeft: 0,
      // Quicksand secret tunnel
      quicksandCrouchTimer: 0,
      inSecretTunnel: false,
      tunnelTimer: 0,
      tunnelExitX: 0,
      tunnelUsedSet: new Set(),
      // Sandworm belly segment
      wormState: 'ready', // 'ready' | 'inside' | 'exited'
      wormFromX: seg.fromX || 6100,
      wormToX: seg.toX || 7700,
      wormAnimTimer: 0,
      swallowAnimTimer: 0,
      bonePlatforms: [],
      acidHitCd: 0,
      stomachWall: {
        x: (seg.toX || 7700) - 120,
        y: GROUND_Y,
        w: 76,
        h: 190,
        hp: DESERT_MECH_CFG.WORM_WALL_HP,
        maxHp: DESERT_MECH_CFG.WORM_WALL_HP,
        alive: true,
        flash: 0,
        wallHitFlash: 0,
      },
      triggerSandstorm(duration = DESERT_MECH_CFG.SANDSTORM_DURATION) {
        m.sandstormActiveLeft = duration;
        m.sandstormMaskActive = true;
        game.sandWindActive = Math.max(game.sandWindActive || 0, duration);
        if (game.player) {
          game.particles?.addPopup?.(game.player.x, game.player.y - 105, '⚠ 沙暴逆风来袭！借高台前进！', '#ffd56b', 1.15);
        }
      },
      enterWormBelly() {
        if (m.wormState !== 'ready') return;
        m.wormState = 'inside';
        if (game.tongue && game.tongue.state === 'attached') {
          game.tongue.state = 'ready';
          game.tongue.attach = null;
        }
        game.player.swinging = false;
        m.wormAnimTimer = 1.6;
        m.swallowAnimTimer = 1.2;
        m.stomachWall.alive = true;
        m.stomachWall.hp = m.stomachWall.maxHp;
        m.stomachWall.wallHitFlash = 0;
        // Generate 4 floating bone platforms across the worm belly
        const span = Math.max(900, m.wormToX - m.wormFromX);
        m.bonePlatforms = [
          { x: m.wormFromX + 140, y: 350, w: 170, style: 'bone' },
          { x: m.wormFromX + Math.round(span * 0.30), y: 285, w: 185, style: 'bone' },
          { x: m.wormFromX + Math.round(span * 0.56), y: 350, w: 180, style: 'bone' },
          { x: m.wormFromX + Math.round(span * 0.76), y: 285, w: 175, style: 'bone' },
        ];
        game.shake = Math.max(game.shake, 16);
        game.audio.playBossWarning();
        game.showBanner('被巨型沙虫吞下了!', '踩浮骨躲胃酸，打烂前方胃壁逃出虫腹!', '#ff8c42', 2.4, 'warn');
        // Add overhead stomach anchors for tongue swing over acid
        for (let ax = m.wormFromX + 260; ax < m.wormToX - 180; ax += 320) {
          game.anchors.push({ x: ax, y: 170, wormAnchor: true });
        }
      },
      damageStomachWall(dmg) {
        if (m.wormState !== 'inside' || !m.stomachWall.alive) return;
        m.stomachWall.hp -= dmg;
        m.stomachWall.flash = 0.14;
        m.stomachWall.wallHitFlash = 0.22;
        game.particles.spawnHitSparks(m.stomachWall.x, m.stomachWall.y - 90, '#ff8ce6', 6);
        if (m.stomachWall.hp <= 0) {
          m.stomachWall.hp = 0;
          m.stomachWall.alive = false;
          m.wormState = 'exited';
          m.bonePlatforms = [];
          game.shake = Math.max(game.shake, 16);
          game.audio.playExplosion(true);
          game.particles.spawnExplosion(m.stomachWall.x, m.stomachWall.y - 90, 1.8);
          game.player.x = Math.min(game.stageLength - 1000, m.wormToX + 60);
          game.player.y = GROUND_Y - 80;
          game.player.vy = -320;
          game.addScore(1500, game.player.x, game.player.y - 80, '破胃逃生 +1500', '#7dff6b');
          game.showBanner('冲出沙虫肚子!', '重返地表继续追击蝎王!', '#7dff6b', 2.0);
        }
      },
    };
    game.mechanic = m;
  },

  getIsolation(game) {
    const m = game.mechanic;
    if (m && m.wormState === 'inside') {
      return {
        hideStagePlatforms: true,
        hideStagePows: true,
        hideStageProps: true,
        hideStageHazards: true,
        hideStageMidBg: true,
        customPlatforms: m.bonePlatforms || [],
      };
    }
    return null;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Sandstorm visibility cycle (paused inside worm belly or secret tunnel)
    if (m.wormState !== 'inside' && !m.inSecretTunnel) {
      if (m.sandstormActiveLeft > 0) {
        m.sandstormActiveLeft -= dt;
        m.sandstormMaskActive = true;
        if (m.sandstormActiveLeft <= 0) {
          m.sandstormMaskActive = false;
          m.sandstormTimer = DESERT_MECH_CFG.SANDSTORM_CYCLE_INTERVAL;
        }
      } else if (game.sandWindActive > 0) {
        m.sandstormMaskActive = true;
      } else {
        m.sandstormMaskActive = false;
        m.sandstormTimer -= dt;
        if (m.sandstormTimer <= 0 && !game.boss?.active) {
          m.triggerSandstorm(DESERT_MECH_CFG.SANDSTORM_DURATION);
        }
      }
    } else {
      m.sandstormMaskActive = false;
    }

    // 2. Quicksand crouch 1.0s -> Hidden underground tunnel
    // W6-M7 S4b: a burrowed beetle also digs the tunnel (>=0.3s underground inside the quicksand)
    const burrowed = isBurrowed(game);
    let onQuicksandIdx = -1;
    if ((!p.inSlug || burrowed) && p.onGround && p.y >= GROUND_Y - 6 && m.wormState !== 'inside') {
      for (let i = 0; i < game.hazards.length; i++) {
        const h = game.hazards[i];
        if (h.kind === 'quicksand' && p.x >= h.x && p.x <= h.x + h.w) {
          onQuicksandIdx = i;
          break;
        }
      }
    }

    const digging = burrowed || p.crouching;
    if (!game.activeLockEncounter && onQuicksandIdx >= 0 && digging && !m.tunnelUsedSet.has(onQuicksandIdx)) {
      m.quicksandCrouchTimer += dt;
      // Anchor frog in quicksand while deliberately crouching down (not for the beetle)
      if (!burrowed) {
        const qh = game.hazards[onQuicksandIdx];
        p.x = Math.max(qh.x + 12, Math.min(qh.x + qh.w - 12, p.x));
      }
      if (m.quicksandCrouchTimer >= (burrowed ? 0.3 : DESERT_MECH_CFG.QUICKSAND_CROUCH_SEC)) {
        m.quicksandCrouchTimer = 0;
        m.tunnelUsedSet.add(onQuicksandIdx);
        m.inSecretTunnel = true;
        m.tunnelTimer = 3.5;
        let maxWarpX = m.wormFromX - 220;
        for (const enc of game.encounters || []) {
          if (enc.lockCamX !== null && !enc.cleared) {
            if (enc.triggerX > p.x) {
              maxWarpX = Math.min(maxWarpX, enc.triggerX - 80);
            }
            if (enc.lockCamX > p.x) {
              maxWarpX = Math.min(maxWarpX, enc.lockCamX - 80);
            }
          }
        }
        const targetX = Math.max(p.x, Math.min(maxWarpX, p.x + DESERT_MECH_CFG.TUNNEL_WARP_DIST));
        m.tunnelExitX = targetX + 260;
        p.x = targetX;
        p.y = GROUND_Y;
        const nextCam = Math.max(0, Math.min(game.camMaxX, p.x - 260));
        game.camX = nextCam;
        game.camMinX = Math.max(game.camMinX, nextCam);
        game._spawnPickup('SHIELD', p.x + 80, GROUND_Y - 12);
        game._spawnPickup('WEAPON', p.x + 170, GROUND_Y - 12);
        game.addScore(800, p.x, p.y - 80, '隐藏地下密道 +800', '#ffd84d');
        game.audio.playPickup(false);
        game.showBanner('进入地下密道!', '3.5秒地下暗道，快搜刮补给箱!', '#ffd84d', 2.0);
      }
    } else {
      m.quicksandCrouchTimer = Math.max(0, m.quicksandCrouchTimer - dt * 2);
    }

    if (m.inSecretTunnel) {
      m.tunnelTimer = Math.max(0, (m.tunnelTimer || 0) - dt);
      if (m.tunnelTimer <= 0 || p.x >= m.tunnelExitX) {
        m.inSecretTunnel = false;
      }
    }

    // 3. Sandworm Belly Segment (fromX 6100 ~ toX 7700)
    if (m.wormState === 'ready' && !game.activeLockEncounter && p.x >= m.wormFromX && p.x <= m.wormToX) {
      m.enterWormBelly();
    } else if (m.wormState === 'inside') {
      if (m.wormAnimTimer > 0) m.wormAnimTimer = Math.max(0, m.wormAnimTimer - dt);
      if (m.swallowAnimTimer > 0) {
        m.swallowAnimTimer = Math.max(0, m.swallowAnimTimer - dt);
        game.shake = Math.max(game.shake, 7 * (m.swallowAnimTimer / 1.2));
      }
      if (m.stomachWall.flash > 0) m.stomachWall.flash = Math.max(0, m.stomachWall.flash - dt);
      if (m.stomachWall.wallHitFlash > 0) m.stomachWall.wallHitFlash = Math.max(0, m.stomachWall.wallHitFlash - dt);

      // Clamp player before stomach wall until broken
      if (m.stomachWall.alive && p.x > m.stomachWall.x - 36) {
        p.x = m.stomachWall.x - 36;
      }

      // Stomach acid floor hazard when standing on bottom ground
      if (m.acidHitCd > 0) m.acidHitCd -= dt;
      if (!p.inSlug && p.onGround && p.y >= GROUND_Y - 4 && m.acidHitCd <= 0) {
        game.hurtPlayer(DESERT_MECH_CFG.WORM_ACID_DMG);
        m.acidHitCd = DESERT_MECH_CFG.WORM_ACID_TICK;
        game.particles.spawnHitSparks(p.x, GROUND_Y - 8, '#a6ff4d', 6);
      }
      // Acid also dissolves ground enemies standing in the belly (independent per-enemy tick)
      for (const e of game.enemies.slice()) {
        if (e.isMidBoss || e.type === 'jet' || e.type === 'ufo') continue;
        if (!(e.y >= GROUND_Y - 4)) continue;
        e._acidCd = (e._acidCd ?? 0) - dt;
        if (e._acidCd > 0) continue;
        e._acidCd = DESERT_MECH_CFG.WORM_ACID_TICK;
        const dmg = e.type === 'mech' ? Math.max(1, Math.floor(2 / 2)) : 2;
        game._damageEnemy(e, dmg, 0, true, 'acid');
        game.particles.spawnHitSparks(e.x, GROUND_Y - 8, '#a6ff4d', 4);
      }

      // Check player bullets hitting stomach wall
      if (m.stomachWall.alive) {
        const w = m.stomachWall;
        for (let i = game.playerBullets.length - 1; i >= 0; i--) {
          const b = game.playerBullets[i];
          if (Math.abs(b.x - w.x) < 48 && b.y >= w.y - w.h && b.y <= w.y) {
            m.damageStomachWall(b.dmg || 2);
            if (!b.pierce) game.playerBullets.splice(i, 1);
          }
        }
        // Check grenades near stomach wall
        for (const g of game.grenades) {
          if (Math.abs(g.x - w.x) < 56 && g.y >= w.y - w.h) {
            m.damageStomachWall(10);
            g.fuse = 0;
          }
        }
      }
    }
  },

  onTongueTip(game, tipX, tipY) {
    const m = game.mechanic;
    if (!m || m.wormState !== 'inside' || !m.stomachWall.alive) return false;
    const w = m.stomachWall;
    if (Math.abs(tipX - w.x) < 52 && tipY >= w.y - w.h && tipY <= w.y) {
      m.damageStomachWall(5);
      game.tongue.state = 'retracting';
      game.tongue.cd = 0.35;
      return true;
    }
    return false;
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // Quicksand hint signs on surface
    if (m.wormState !== 'inside') {
      const signImg = game.assets?.images?.propQuicksandSign;
      if (signImg) {
        for (const h of game.hazards) {
          if (h.kind !== 'quicksand') continue;
          const sx = h.x - 28 - game.camX;
          if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
          ctx.drawImage(signImg, sx, GROUND_Y - 56, 48, 56);
        }
      }
      // Show secret tunnel subterranean cavern background & lantern glow overlay
      if (m.inSecretTunnel) {
        const tunBg = game.assets?.images?.bgS2TunnelFar;
        ctx.save();
        if (tunBg) {
          renderPanoramicBackdrop(ctx, tunBg, Math.max(0, Math.min(1, (game.camX || 0) / 4000)), {
            overscanX: 1.18,
            overscanY: 1.04,
            bobY: 0,
          });
          ctx.fillStyle = 'rgba(20, 10, 4, 0.22)';
          ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        } else {
          ctx.fillStyle = 'rgba(28, 14, 6, 0.72)';
          ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
          // Jagged rocky underground tunnel ceiling & timber beams (no flat rectangle!)
          const ceilGrad = ctx.createLinearGradient(0, 0, 0, 148);
          ceilGrad.addColorStop(0, '#170b04');
          ceilGrad.addColorStop(0.75, '#331b0c');
          ceilGrad.addColorStop(1, '#4c2912');
          ctx.fillStyle = ceilGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(VIEW_WIDTH, 0);
          ctx.lineTo(VIEW_WIDTH, 118);
          for (let rx = VIEW_WIDTH; rx >= 0; rx -= 48) {
            const jag = 104 + Math.sin(rx * 0.045 + game.camX * 0.02) * 18 + Math.cos(rx * 0.11) * 9;
            ctx.lineTo(rx, jag);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#120802';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Warm lantern spotlight around player
        const px = game.player.x - game.camX;
        const py = game.player.y - 36;
        ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createRadialGradient(px, py, 24, px, py, 220);
        lg.addColorStop(0, 'rgba(255, 206, 110, 0.38)');
        lg.addColorStop(0.6, 'rgba(255, 168, 72, 0.14)');
        lg.addColorStop(1, 'rgba(255, 206, 110, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(px, py, 220, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    // Inside Sandworm Belly: Panoramic non-mirrored parallax sweep of bgS2WormFar + bgS2WormMid (ZERO Rorschach seam!)
    const wormSpan = Math.max(400, (m.wormToX || 7700) - (m.wormFromX || 6100) - VIEW_WIDTH * 0.5);
    const wormProg = Math.max(0, Math.min(1, (game.camX - ((m.wormFromX || 6100) - 220)) / wormSpan));
    const pulseBob = Math.sin(game.time * 1.8) * 5;
    renderPanoramicBackdrop(ctx, game.assets?.images?.bgS2WormFar, wormProg, {
      overscanX: 1.26,
      overscanY: 1.05,
      bobY: pulseBob * 0.5,
    });
    renderPanoramicBackdrop(ctx, game.assets?.images?.bgS2WormMid, wormProg, {
      overscanX: 1.48,
      overscanY: 1.06,
      bobY: pulseBob,
    });

    // Dark crimson stomach wall top & bottom vignette
    ctx.save();
    const topV = ctx.createLinearGradient(0, 0, 0, 140);
    topV.addColorStop(0, 'rgba(72, 8, 24, 0.85)');
    topV.addColorStop(1, 'rgba(72, 8, 24, 0)');
    ctx.fillStyle = topV;
    ctx.fillRect(0, 0, VIEW_WIDTH, 140);
    const botV = ctx.createLinearGradient(0, VIEW_HEIGHT - 120, 0, VIEW_HEIGHT);
    botV.addColorStop(0, 'rgba(64, 12, 20, 0)');
    botV.addColorStop(1, 'rgba(64, 12, 20, 0.82)');
    ctx.fillStyle = botV;
    ctx.fillRect(0, VIEW_HEIGHT - 120, VIEW_WIDTH, 120);
    ctx.restore();
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // 1. Inside Worm Belly: Acid pool + Breakable Stomach Wall + Sandworm entrance head
    if (m.wormState === 'inside') {
      // Bubbling stomach acid along bottom
      renderAcidPoolVfx(ctx, GROUND_Y, game.time || 0, game.assets?.images);

      // Non-blocking swallow animation (giant sandworm biting + serrated organic jaws during first 1.2s)
      if (m.swallowAnimTimer > 0) {
        const prog = m.swallowAnimTimer / 1.2;
        ctx.save();
        ctx.fillStyle = `rgba(92, 12, 18, ${prog * 0.58})`;
        ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
        // Closing serrated fleshy jaw & ivory fangs top & bottom (W6-ART3 jaw sprites with fallback)
        const jawH = Math.round(prog * 108);
        if (jawH > 6) {
          const topJawImg = game.assets?.images?.art3_worm_jaw_top;
          const botJawImg = game.assets?.images?.art3_worm_jaw_bot;
          if (topJawImg && botJawImg) {
            const tileW = 240;
            const tileH = Math.max(48, Math.round(jawH * 1.15));
            for (let tx = 0; tx < VIEW_WIDTH; tx += tileW) {
              ctx.drawImage(topJawImg, tx, Math.min(0, jawH - tileH + 14), tileW, tileH);
              ctx.drawImage(botJawImg, tx, Math.max(VIEW_HEIGHT - tileH, VIEW_HEIGHT - jawH - 14), tileW, tileH);
            }
          } else {
            const drawJaw = (isTop) => {
              ctx.fillStyle = '#471219';
              ctx.beginPath();
              if (isTop) {
                ctx.moveTo(0, 0);
                ctx.lineTo(VIEW_WIDTH, 0);
                ctx.lineTo(VIEW_WIDTH, jawH * 0.62);
                for (let tx = VIEW_WIDTH; tx >= 0; tx -= 64) {
                  ctx.lineTo(tx - 32, jawH * 0.78);
                  ctx.lineTo(tx - 64, jawH * 0.58);
                }
              } else {
                ctx.moveTo(0, VIEW_HEIGHT);
                ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
                ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT - jawH * 0.62);
                for (let tx = VIEW_WIDTH; tx >= 0; tx -= 64) {
                  ctx.lineTo(tx - 32, VIEW_HEIGHT - jawH * 0.78);
                  ctx.lineTo(tx - 64, VIEW_HEIGHT - jawH * 0.58);
                }
              }
              ctx.closePath();
              ctx.fill();
              // Pointed bone-ivory fangs along jaw edge
              ctx.fillStyle = '#e8d8b0';
              ctx.strokeStyle = '#2b120e';
              ctx.lineWidth = 2;
              for (let tx = 24; tx < VIEW_WIDTH; tx += 76) {
                ctx.beginPath();
                if (isTop) {
                  ctx.moveTo(tx - 14, jawH * 0.62);
                  ctx.lineTo(tx, jawH + 14);
                  ctx.lineTo(tx + 14, jawH * 0.62);
                } else {
                  ctx.moveTo(tx - 14, VIEW_HEIGHT - jawH * 0.62);
                  ctx.lineTo(tx, VIEW_HEIGHT - jawH - 14);
                  ctx.lineTo(tx + 14, VIEW_HEIGHT - jawH * 0.62);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              }
            };
            drawJaw(true);
            drawJaw(false);
          }
        }
        const wormImg = game.assets?.images?.propSandwormHead;
        if (wormImg) {
          ctx.globalAlpha = Math.min(1, prog * 1.25);
          const scale = 1 + (1 - prog) * 0.35;
          const dw = 260 * scale;
          const dh = 260 * scale;
          ctx.drawImage(wormImg, 16, GROUND_Y - dh + 20, dw, dh);
        }
        ctx.restore();
      } else if (m.wormAnimTimer > 0) {
        const wormImg = game.assets?.images?.propSandwormHead;
        if (wormImg) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, m.wormAnimTimer);
          ctx.drawImage(wormImg, 30, GROUND_Y - 220, 220, 220);
          ctx.restore();
        }
      }

      // Breakable organic sandworm stomach wall (uses NB3 pixel-art sprites intact/rupturing + organic pulse & acid ooze!)
      if (m.stomachWall.alive) {
        const w = m.stomachWall;
        const sx = w.x - game.camX;
        if (sx > -140 && sx < VIEW_WIDTH + 140) {
          const hitPulse = w.wallHitFlash > 0 ? 1 + (w.wallHitFlash / 0.22) * 0.07 : 1;
          const dmgRatio = 1 - Math.max(0, w.hp / Math.max(1, w.maxHp));
          const breathX = 1 + Math.sin((game.time || 0) * 4.5) * 0.022;
          const breathY = 1 - Math.sin((game.time || 0) * 4.5) * 0.014;
          const wallKey = dmgRatio >= 0.45 ? 'propStomachWall2' : 'propStomachWall1';
          const wallImg = w.flash > 0
            ? (game.assets?.flash?.[wallKey] || game.assets?.images?.[wallKey])
            : game.assets?.images?.[wallKey];

          ctx.save();
          ctx.translate(sx, w.y - w.h / 2);
          ctx.scale(hitPulse * breathX, hitPulse * breathY);

          if (wallImg) {
            const dh = w.h + 26;
            const dw = Math.max(w.w + 26, (wallImg.width / wallImg.height) * dh);
            ctx.drawImage(wallImg, -dw / 2, -dh / 2 + 8, dw, dh);

            // Glowing rupture aura when near breaking (HP < 35%)
            if (dmgRatio > 0.65) {
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const gPulse = 0.28 + 0.22 * Math.sin((game.time || 0) * 18);
              const rg = ctx.createRadialGradient(0, 0, 8, 0, 0, w.w * 0.9);
              rg.addColorStop(0, `rgba(255, 240, 120, ${gPulse})`);
              rg.addColorStop(0.55, `rgba(170, 255, 76, ${gPulse * 0.55})`);
              rg.addColorStop(1, 'rgba(170, 255, 76, 0)');
              ctx.fillStyle = rg;
              ctx.beginPath();
              ctx.ellipse(0, 0, w.w * 0.85, w.h * 0.45, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            // Textured fallback organic flesh pillar if sprite not yet loaded
            const fg = ctx.createLinearGradient(-w.w / 2, 0, w.w / 2, 0);
            fg.addColorStop(0, '#5a1e1c');
            fg.addColorStop(0.35, '#9e382b');
            fg.addColorStop(0.7, '#7d2822');
            fg.addColorStop(1, '#3d1212');
            ctx.fillStyle = w.flash > 0 ? '#fff5dc' : fg;
            ctx.strokeStyle = '#260a08';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.roundRect(-w.w / 2, -w.h / 2, w.w, w.h, 16);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();

          // Crisp arcade-styled HP bar above stomach wall
          ctx.save();
          const bw = 98;
          const bh = 12;
          const bx = Math.round(sx - bw / 2);
          const by = Math.round(w.y - w.h - 26);
          ctx.fillStyle = 'rgba(20, 10, 8, 0.88)';
          ctx.strokeStyle = '#f2c96b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 4);
          ctx.fill();
          ctx.stroke();

          const hpFrac = Math.max(0, w.hp / Math.max(1, w.maxHp));
          const barGrad = ctx.createLinearGradient(bx + 2, by, bx + bw - 2, by);
          barGrad.addColorStop(0, '#ff6b38');
          barGrad.addColorStop(1, '#ffe05c');
          ctx.fillStyle = barGrad;
          ctx.fillRect(bx + 2, by + 2, Math.round((bw - 4) * hpFrac), bh - 4);

          ctx.font = '900 13px "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#1f0b06';
          ctx.strokeText('沙虫胃壁', sx, by - 7);
          ctx.fillStyle = '#ffe994';
          ctx.fillText('沙虫胃壁', sx, by - 7);
          ctx.restore();
        }
      }
      return;
    }

    // 2. Sandstorm visibility mask (170px radius around player) + Edge enemy warning arrows
    if (m.sandstormMaskActive) {
      const px = game.player.x - game.camX;
      const py = game.player.y - 36;
      const r = DESERT_MECH_CFG.SANDSTORM_RADIUS;

      ctx.save();
      const grad = ctx.createRadialGradient(px, py, r * 0.45, px, py, r * 1.45);
      grad.addColorStop(0, 'rgba(186, 124, 52, 0.0)');
      grad.addColorStop(0.7, 'rgba(168, 106, 38, 0.55)');
      grad.addColorStop(1, `rgba(130, 76, 22, ${DESERT_MECH_CFG.SANDSTORM_OUTER_ALPHA})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      // Highlight enemy bullets over sandstorm veil so incoming fire remains readable
      const bPulse = 0.76 + 0.24 * Math.sin((game.time || 0) * 18);
      for (const b of game.enemyBullets) {
        const bx = b.x - game.camX;
        if (bx < -24 || bx > VIEW_WIDTH + 24) continue;
        const br = (b.r || 6) + 4;
        ctx.strokeStyle = `rgba(255, 240, 112, ${bPulse})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(bx, b.y, br, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 92, 48, 0.42)';
        ctx.beginPath();
        ctx.arc(bx, b.y, Math.max(3, br - 3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Edge arrows pointing to off-visibility enemies
      for (const e of game.enemies) {
        const ex = e.x - game.camX;
        const ey = e.y - (e.h || 60) * 0.5;
        const dist = Math.hypot(ex - px, ey - py);
        if (dist > r * 0.95) {
          const isRight = ex >= px;
          const ax = isRight ? VIEW_WIDTH - 24 : 24;
          const ay = Math.max(80, Math.min(VIEW_HEIGHT - 80, ey));
          ctx.fillStyle = '#ff4242';
          ctx.beginPath();
          if (isRight) {
            ctx.moveTo(ax + 12, ay);
            ctx.lineTo(ax - 8, ay - 9);
            ctx.lineTo(ax - 8, ay + 9);
          } else {
            ctx.moveTo(ax - 12, ay);
            ctx.lineTo(ax + 8, ay - 9);
            ctx.lineTo(ax + 8, ay + 9);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  },
};

registerStageMechanic('desert', desertMechanic);
export default desertMechanic;
