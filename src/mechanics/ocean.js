// T7.5: Stormy Ocean Mechanics
// - Core Mechanic: Ship Deck Sway (+-6 deg every 8s) via camera tilt.
//   Barrels, pickups, and small ground goats slide toward the low side; rolling barrels bowl through goats!
// - Segment: Ship-to-Ship Tongue Boarding (fromX 3400 ~ toX 4800, 3 ships with 2 sea gaps,
//   overhead grapple anchors, bgS5StormFar storm sea; falling into sea deals 20 dmg & returns to previous ship checkpoint)

import { GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { registerStageMechanic } from './index.js';
import { renderPanoramicBackdrop, renderOceanStormRainVfx } from '../render/vfxRenderer.js';

export const OCEAN_MECH_CFG = {
  SWAY_PERIOD: 8.0,
  MAX_TILT_DEG: 6.0,
  BARREL_SLIDE_ACCEL: 240,
  BARREL_BOWL_DMG: 10,
  BARREL_BUNKER_DMG: 18, // 滚桶撞击碉堡/中 Boss 碉堡时引爆造成的伤害
  SEA_FALL_DMG: 20,
};

const SMALL_SLIDE_GOATS = new Set(['rifle', 'charger', 'pyro', 'diver']);

const oceanMechanic = {
  onInit(game) {
    const seg = game.stage.segment || { type: 'ship_boarding', fromX: 3400, toX: 4500 };
    const gaps = [
      { from: 3820, to: 4020, checkpointX: 3730 },
      { from: 4220, to: 4400, checkpointX: 4140 },
    ];
    // Add grapple anchors above both ship gaps
    for (const gp of gaps) {
      game.anchors.push({ x: (gp.from + gp.to) / 2, y: 150, boardingAnchor: true, route: 'A' });
    }

    // Initialize barrel velocities & ensure no deck prop spawns floating inside a sea gap!
    for (const pr of game.props) {
      if (pr.kind === 'barrel') {
        pr.vx = 0;
        pr.rot = 0;
        pr.bowled = false;
      }
      for (const gp of gaps) {
        if (pr.x >= gp.from - 28 && pr.x <= gp.to + 28) {
          pr.x = gp.from - 58;
        }
      }
    }

    const m = {
      id: 'ocean',
      tiltPhase: 0,
      tiltDeg: 0,
      lockedTiltDeg: null, // for deterministic verification if set
      boardingFromX: seg.fromX || 3400,
      boardingToX: seg.toX || 4800,
      inBoarding: false,
      underwater: false, // W6-M6 S7: route B (keel infiltration) swim section
      gaps,
      seaFallCount: 0,
      bowlingHits: 0,
      setTilt(deg) {
        m.lockedTiltDeg = deg;
        m.tiltDeg = deg;
      },
    };
    game.mechanic = m;
  },

  onUpdate(game, dt) {
    const m = game.mechanic;
    if (!m || game.state !== 'playing') return;
    const p = game.player;

    // 1. Ship sway cycle (+-6 deg every 8s)
    if (m.lockedTiltDeg !== null) {
      m.tiltDeg = m.lockedTiltDeg;
    } else {
      m.tiltPhase += (dt * Math.PI * 2) / OCEAN_MECH_CFG.SWAY_PERIOD;
      m.tiltDeg = Math.sin(m.tiltPhase) * OCEAN_MECH_CFG.MAX_TILT_DEG;
    }
    if (m.underwater) m.tiltDeg = 0; // no deck sway while swimming under the hull
    const tiltFactor = m.tiltDeg / OCEAN_MECH_CFG.MAX_TILT_DEG; // -1 .. +1

    // Slide barrels along deck tilt & bowl through goats!
    for (const pr of game.props) {
      if (!pr.alive || pr.kind !== 'barrel') continue;
      if (typeof pr.vx !== 'number') pr.vx = 0;
      if (Math.abs(tiltFactor) > 0.15) {
        pr.vx += tiltFactor * OCEAN_MECH_CFG.BARREL_SLIDE_ACCEL * dt;
      } else {
        pr.vx *= Math.pow(0.94, dt * 60);
      }
      pr.vx = Math.max(-260, Math.min(260, pr.vx));
      pr.x += pr.vx * dt;
      pr.rot = (pr.rot || 0) + (pr.vx * dt) / 22;

      // Keep barrel inside its own ship deck segment — never let it roll across sea gaps or pile up under Boss!
      const bossZoneBoundary = Math.max(400, game.stageLength - VIEW_WIDTH - 40);
      let minX = 80;
      let maxX = bossZoneBoundary;
      for (const gp of m.gaps) {
        if (pr.x < gp.from) maxX = Math.min(maxX, gp.from - 32);
        else if (pr.x > gp.to) minX = Math.max(minX, gp.to + 32);
      }
      if (pr.x < minX) { pr.x = minX; pr.vx = 0; }
      else if (pr.x > maxX) { pr.x = maxX; pr.vx = 0; }

      // Bowling collision with goats (and explosive impact against bunkers!) when rolling
      if (Math.abs(pr.vx) > 45) {
        for (let i = game.enemies.length - 1; i >= 0; i--) {
          const e = game.enemies[i];
          if (e.type === 'bunker' && Math.abs(e.x - pr.x) < 62 && Math.abs(e.y - pr.y) < 72) {
            pr.alive = false;
            m.bowlingHits += 1;
            game.particles.spawnExplosion(pr.x, pr.y - 30, 1.35);
            game.audio?.playExplosion?.(true);
            game.shake = Math.max(game.shake || 0, 9);
            game._damageEnemy(e, OCEAN_MECH_CFG.BARREL_BUNKER_DMG, Math.sign(pr.vx) * 180, true, 'barrel');
            game.particles.addPopup(e.x, e.y - 96, '滚桶爆破碉堡!', '#ff9b42', 1.25);
            break;
          }
          if (e.isMidBoss || e.type === 'bunker' || e.type === 'jet' || e.type === 'ufo') continue;
          if (Math.abs(e.x - pr.x) < 38 && Math.abs(e.y - pr.y) < 48) {
            m.bowlingHits += 1;
            game._damageEnemy(e, OCEAN_MECH_CFG.BARREL_BOWL_DMG, Math.sign(pr.vx) * 260, true, 'barrel');
            game.particles.addPopup(e.x, e.y - 68, '油桶保龄球!', '#ffd84d', 1.0);
          }
        }
      }
    }

    // Slide pickups toward low side
    for (const pk of game.pickups) {
      if (pk.y >= GROUND_Y - 14) {
        pk.x += tiltFactor * 65 * dt;
      }
    }

    // Slide small ground goats gently toward low side
    for (const e of game.enemies) {
      if (SMALL_SLIDE_GOATS.has(e.type) && e.y >= GROUND_Y - 8) {
        e.x += tiltFactor * 48 * dt;
      }
    }

    // 2. Ship-to-Ship Tongue Boarding Segment (fromX 3400 ~ toX 4800)
    m.inBoarding = p.x >= m.boardingFromX && p.x <= m.boardingToX;
    if (m.inBoarding && !m.underwater && game.route?.chosen !== 'B' && !p.swinging && !p.inSlug && p.y >= GROUND_Y - 4) {
      for (const gp of m.gaps) {
        if (p.x > gp.from + 12 && p.x < gp.to - 12) {
          m.seaFallCount += 1;
          game.hurtPlayer(OCEAN_MECH_CFG.SEA_FALL_DMG);
          game.particles.spawnDust(p.x, GROUND_Y, 14);
          game.particles.addPopup(p.x, GROUND_Y - 60, '落海 -20! 返回前船!', '#55e8ff', 1.1);
          p.x = gp.checkpointX;
          p.y = GROUND_Y - 48;
          p.vx = 0;
          p.vy = -180;
          const nextCam = Math.max(0, Math.min(game.camMaxX, p.x - 260));
          game.camX = nextCam;
          game.camMinX = Math.min(game.camMinX, nextCam);
          break;
        }
      }
    }
  },

  // W6-M6 S7: route B dives under the hull (swimMode) between forkX and mergeX, then resurfaces on deck.
  onRouteChange(game, key, def, phase) {
    const m = game.mechanic;
    if (!m) return;
    if (phase === 'fork' && key === 'B') {
      m.underwater = true;
      game.stage.swimMode = true;
      game.setMechanicGravityMult(760 / (game.gravityBase || 1520));
    } else if (phase === 'merge') {
      m.underwater = false;
      game.stage.swimMode = false;
      game.setMechanicGravityMult(1);
      const p = game.player;
      if (p) { p.onGround = false; if (p.vy < 0) p.vy = 0; }
      game.particles.spawnBubble(game.player?.x || 0, GROUND_Y - 30, 10);
    }
  },

  getCameraTransform(game) {
    const m = game.mechanic;
    if (!m) return null;
    // Keep horizon & ocean sea level strictly horizontal; only tilt foreground ship deck gently (+-2.5 deg visual)
    return {
      angle: (m.tiltDeg * 0.42 * Math.PI) / 180,
      deckOnly: true,
      pivotY: GROUND_Y,
    };
  },

  renderHorizonBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    if (m.inBoarding) {
      const stormBg = game.assets?.images?.bgS5StormFar;
      const fromX = m.boardingFromX || 3400;
      const toX = m.boardingToX || 4800;
      const span = Math.max(400, toX - fromX);
      const px = game.player ? game.player.x : game.camX;
      const prog = Math.max(0, Math.min(1, (px - fromX) / span));
      // Smooth fade-in/out near boarding boundaries, full opaque 1.0 inside storm (zero seam, zero sunny ghosting!)
      const edgeFade = Math.min(1, Math.min((px - fromX) / 140, (toX - px) / 140));
      const stormAlpha = Math.max(0.25, Math.min(1, edgeFade));
      if (stormBg) {
        renderPanoramicBackdrop(ctx, stormBg, prog, {
          overscanX: 1.28,
          overscanY: 1.04,
          alpha: stormAlpha,
        });
      }
      renderOceanStormRainVfx(ctx, game.time || 0, stormAlpha);
    }

    // Animated horizontal ocean swell strip below the ship hull so gaps & edges NEVER show black corners
    ctx.save();
    const seaTop = GROUND_Y - 10;
    const seaGrad = ctx.createLinearGradient(0, seaTop, 0, VIEW_HEIGHT);
    seaGrad.addColorStop(0, 'rgba(14, 86, 126, 0.72)');
    seaGrad.addColorStop(0.45, 'rgba(9, 54, 88, 0.92)');
    seaGrad.addColorStop(1, '#041f36');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaTop, VIEW_WIDTH, VIEW_HEIGHT - seaTop + 4);

    // Horizontal foaming wave crests rolling across the open sea
    ctx.strokeStyle = 'rgba(186, 244, 255, 0.65)';
    ctx.lineWidth = 2.5;
    for (let layer = 0; layer < 2; layer++) {
      const baseY = GROUND_Y + 4 + layer * 18;
      ctx.beginPath();
      for (let x = 0; x <= VIEW_WIDTH; x += 20) {
        const wy = baseY + Math.sin(game.time * (4.2 + layer * 1.4) + (x + game.camX * 0.35) * 0.045 + layer * 2) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  },

  onRenderBg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;

    // Render solid battleship steel deck segments (broken cleanly at ship-to-ship boarding gaps)
    const viewLeft = game.camX - 180;
    const viewRight = game.camX + VIEW_WIDTH + 180;
    const segs = [];
    let cur = viewLeft;
    const rt = game.route;
    const keel = rt && rt.chosen === 'B';
    const sortedGaps = [...m.gaps].sort((a, b) => a.from - b.from);
    if (keel) sortedGaps.push({ from: rt.def.forkX, to: rt.def.mergeX });
    sortedGaps.sort((a, b) => a.from - b.from);
    for (const gp of sortedGaps) {
      if (gp.to <= cur || gp.from >= viewRight) continue;
      if (gp.from > cur) segs.push({ from: cur, to: Math.min(gp.from, viewRight), rightEdge: true, leftEdge: cur > viewLeft });
      cur = Math.max(cur, gp.to);
    }
    if (cur < viewRight) {
      segs.push({ from: cur, to: viewRight, leftEdge: cur > viewLeft, rightEdge: false });
    }

    const deckImg = game.assets?.images?.platSteelDeck;
    const stripImg = game.assets?.images?.bgS5DeckStrip;
    const STRIP_WALK_Y = 105; // walkway row in the 960x200 strip aligned to GROUND_Y
    ctx.save();
    for (const seg of segs) {
      const x1 = Math.floor(seg.from - game.camX);
      const x2 = Math.ceil(seg.to - game.camX);
      const w = x2 - x1;
      if (w <= 4) continue;

      // Dark battleship hull body below deck
      const hullGrad = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT + 70);
      hullGrad.addColorStop(0, '#3a4654');
      hullGrad.addColorStop(0.28, '#28313c');
      hullGrad.addColorStop(1, '#151c24');
      ctx.fillStyle = hullGrad;
      ctx.fillRect(x1, GROUND_Y, w, VIEW_HEIGHT - GROUND_Y + 70);

      if (stripImg) {
        // W6-ART W9: generated wooden deck strip, tiled in world coords (1:1 with camX), clipped to the segment
        ctx.save();
        ctx.beginPath();
        ctx.rect(x1, 0, w, VIEW_HEIGHT);
        ctx.clip();
        const sw = stripImg.width || 960;
        const sy = GROUND_Y - STRIP_WALK_Y;
        for (let wx = Math.floor(seg.from / sw) * sw; wx < seg.to; wx += sw) {
          ctx.drawImage(stripImg, Math.round(wx - game.camX), sy, sw, 200);
        }
        ctx.restore();
      }

      // Steel plating seam lines, rivets & warm portholes along hull side
      if (!stripImg) {
      ctx.strokeStyle = '#141b24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, GROUND_Y + 26);
      ctx.lineTo(x2, GROUND_Y + 26);
      ctx.moveTo(x1, GROUND_Y + 56);
      ctx.lineTo(x2, GROUND_Y + 56);
      ctx.stroke();
      const firstSeam = Math.floor(seg.from / 96) * 96;
      for (let wx = firstSeam; wx <= seg.to; wx += 96) {
        const sx = wx - game.camX;
        if (sx <= x1 + 4 || sx >= x2 - 4) continue;
        ctx.strokeStyle = '#141b24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, GROUND_Y + 4);
        ctx.lineTo(sx, VIEW_HEIGHT + 60);
        ctx.stroke();
        // Rivet studs beside seam
        ctx.fillStyle = '#5c6e82';
        for (let ry = GROUND_Y + 14; ry < VIEW_HEIGHT + 16; ry += 18) {
          ctx.fillRect(sx - 5, ry, 2.5, 2.5);
          ctx.fillRect(sx + 3, ry, 2.5, 2.5);
        }
        // Brass ship porthole centered between seams
        const px = sx + 48;
        if (px > x1 + 22 && px < x2 - 22) {
          const py = GROUND_Y + 41;
          ctx.fillStyle = '#202a36';
          ctx.strokeStyle = '#738599';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffcf6e';
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      }

      // Top armored deck strip (uses pixel steel deck texture when loaded)
      if (stripImg) {
        // deck drawn by the generated strip above
      } else if (deckImg) {
        const tileH = 26;
        const tileW = Math.max(88, Math.round((deckImg.width / deckImg.height) * tileH));
        ctx.save();
        ctx.beginPath();
        ctx.rect(x1, GROUND_Y - 6, w, tileH);
        ctx.clip();
        const startTile = Math.floor(seg.from / tileW) * tileW;
        for (let wx = startTile; wx < seg.to; wx += tileW) {
          ctx.drawImage(deckImg, wx - game.camX, GROUND_Y - 6, tileW, tileH);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = '#5c6c7d';
        ctx.fillRect(x1, GROUND_Y - 4, w, 14);
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(x1, GROUND_Y - 4, w, 4);
        ctx.strokeStyle = '#141a21';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x1, GROUND_Y - 4, w, 14);
      }

      // Armored yellow-black hazard bow/stern bulkhead bumpers at sea gaps (W6-ART3 sprite with fallback)
      const bumperImg = game.assets?.images?.art3_hull_bumper;
      const drawBulkheadBumper = (bx) => {
        if (bumperImg) {
          ctx.drawImage(bumperImg, bx - 2, GROUND_Y - 10, 18, 34);
          return;
        }
        ctx.fillStyle = '#e0a526';
        ctx.fillRect(bx, GROUND_Y - 6, 14, 24);
        ctx.fillStyle = '#171c24';
        ctx.fillRect(bx, GROUND_Y + 0, 14, 5);
        ctx.fillRect(bx, GROUND_Y + 10, 14, 5);
        ctx.strokeStyle = '#141a21';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, GROUND_Y - 6, 14, 24);
      };
      if (seg.rightEdge) {
        drawBulkheadBumper(x2 - 14);
        ctx.strokeStyle = '#141a21';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x2, GROUND_Y - 6);
        ctx.lineTo(x2, VIEW_HEIGHT + 60);
        ctx.stroke();
      }
      if (seg.leftEdge) {
        drawBulkheadBumper(x1);
        ctx.strokeStyle = '#141a21';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1, GROUND_Y - 6);
        ctx.lineTo(x1, VIEW_HEIGHT + 60);
        ctx.stroke();
      }
    }
    ctx.restore();
    if (keel) _renderKeelWater(game, ctx, rt.def.forkX, rt.def.mergeX);
  },

  onRenderFg(game, ctx) {
    const m = game.mechanic;
    if (!m) return;
    if (m.underwater) {
      // cool blue tint + drifting bubbles over the whole swim section
      ctx.save();
      ctx.fillStyle = 'rgba(8, 70, 110, 0.16)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      ctx.fillStyle = 'rgba(190, 240, 255, 0.45)';
      for (let i = 0; i < 18; i++) {
        const bx = ((i * 137 + game.camX * 0.6) % (VIEW_WIDTH + 40) + VIEW_WIDTH + 40) % (VIEW_WIDTH + 40) - 20;
        const by = VIEW_HEIGHT - ((game.time * (26 + (i % 5) * 9) + i * 71) % (VIEW_HEIGHT + 30));
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Splash spray along sea-gap waterlines (no boxy solid blue rectangle!)
    for (const gp of m.gaps) {
      const x1 = gp.from - game.camX;
      const x2 = gp.to - game.camX;
      if (x2 < -40 || x1 > VIEW_WIDTH + 40) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(184, 246, 255, 0.82)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = x1 + 4; x <= x2 - 4; x += 14) {
        const y = GROUND_Y + 4 + Math.sin(game.time * 7.5 + x * 0.08) * 4;
        if (x === x1 + 4) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
  },

  renderHudBadge(game, ctx) {
    const m = game.mechanic;
    if (!m || m.underwater) return;
    // Positioned cleanly below right HUD card (y=94) with zero overlap!
    ctx.save();
    ctx.fillStyle = 'rgba(10, 22, 36, 0.82)';
    ctx.strokeStyle = '#5cd8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH - 156, 94, 142, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9af2ff';
    ctx.font = '700 12px "Microsoft YaHei", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`甲板倾角 ${m.tiltDeg >= 0 ? '+' : ''}${m.tiltDeg.toFixed(1)}°`, VIEW_WIDTH - 85, 110);
    ctx.restore();
  },
};

// W6-M6 S7 / W6-ART3: underwater backdrop for the keel route (bgS5KeelFar + fallback).
function _renderKeelWater(game, ctx, forkX, mergeX) {
  const x1 = Math.max(0, Math.floor(forkX - game.camX));
  const x2 = Math.min(VIEW_WIDTH, Math.ceil(mergeX - game.camX));
  if (x2 <= x1) return;
  const w = x2 - x1;
  const t = game.time || 0;
  const keelBg = game.assets?.images?.bgS5KeelFar;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x1, 0, w, VIEW_HEIGHT);
  ctx.clip();
  if (keelBg) {
    const prog = Math.max(0, Math.min(1, ((game.camX || 0) - forkX + 200) / Math.max(400, mergeX - forkX)));
    renderPanoramicBackdrop(ctx, keelBg, prog, { overscanX: 1.24, overscanY: 1.04, bobY: Math.sin(t * 1.4) * 3 });
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    g.addColorStop(0, '#0e5a86');
    g.addColorStop(0.55, '#08334f');
    g.addColorStop(1, '#041a2c');
    ctx.fillStyle = g;
    ctx.fillRect(x1, 0, w, VIEW_HEIGHT);
    // light rays from the surface
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 7; k++) {
      const rx = ((k * 190 - game.camX * 0.4) % (VIEW_WIDTH + 200) + VIEW_WIDTH + 200) % (VIEW_WIDTH + 200) - 100;
      const a = 0.05 + 0.03 * Math.sin(t * 1.3 + k);
      ctx.fillStyle = `rgba(150, 230, 255, ${a})`;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 46, 0);
      ctx.lineTo(rx + 150, GROUND_Y);
      ctx.lineTo(rx + 70, GROUND_Y);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // ship hull silhouette across the top (keel ribs + rivets)
    ctx.fillStyle = '#10171f';
    ctx.beginPath();
    ctx.moveTo(x1, 0);
    ctx.lineTo(x2, 0);
    for (let sx = x2; sx >= x1; sx -= 24) {
      const wx = sx + game.camX;
      ctx.lineTo(sx, 58 + Math.sin(wx * 0.011) * 7 + 5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#243241';
    ctx.lineWidth = 6;
    for (let wx = Math.floor((game.camX + x1) / 120) * 120; wx < game.camX + x2 + 120; wx += 120) {
      const sx = wx - game.camX;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 8, 62 + Math.sin(wx * 0.011) * 7);
      ctx.stroke();
    }
    // seabed
    ctx.fillStyle = '#16384a';
    ctx.fillRect(x1, GROUND_Y, w, VIEW_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#1f5168';
    ctx.fillRect(x1, GROUND_Y, w, 5);
  }
  const hx = 4560 - game.camX;
  if (hx > -60 && hx < VIEW_WIDTH + 60) {
    ctx.fillStyle = 'rgba(255, 230, 150, 0.85)';
    ctx.fillRect(hx - 28, 48, 56, 12);
    ctx.fillStyle = 'rgba(255, 230, 150, 0.14)';
    ctx.beginPath();
    ctx.moveTo(hx - 28, 60);
    ctx.lineTo(hx + 28, 60);
    ctx.lineTo(hx + 70, GROUND_Y);
    ctx.lineTo(hx - 70, GROUND_Y);
    ctx.fill();
  }
  ctx.restore();
}

registerStageMechanic('ocean', oceanMechanic);
export default oceanMechanic;
