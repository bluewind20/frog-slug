// Procedural Arcade VFX Renderer — High-craft 2D Canvas effects matching Metal Slug pixel aesthetic.
// Strictly deterministic (pure sine/hash) & zero gameplay state mutations.

import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../constants.js';

export const METEOR_SPAWN_DRIFT_X = 67; // 太空陨石水平漂移补偿(vx=-70, 飞行约0.954s落至锁环正中)

// Deterministic pseudo-random hash in [0, 1)
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// Draw a crisp 4-point star flare (lens flare)
export function drawStarFlare(ctx, x, y, outerR, innerR, colorCore, colorGlow, alpha = 1, rot = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);

  // Soft outer halo
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR * 1.15);
  halo.addColorStop(0, colorCore);
  halo.addColorStop(0.35, colorGlow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // 4-point crisp star spike
  ctx.rotate(rot);
  ctx.fillStyle = colorCore;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// W6-ART W13: usable vfx3 frame lookup (null when not loaded -> code-drawn fallback)
function vfx3Frame(imgs, name, i) {
  const im = imgs && imgs[`vfx3_${name}_${i}`];
  return im && (im.complete ?? true) && im.naturalWidth !== 0 ? im : null;
}

// ==================== 1. WIND UPDRAFT (Sky Updrafts & SkyWind Geysers) ====================
export function renderWindUpdraftVfx(ctx, sx, w, time, seed = 0, active = true, imgs = null) {
  const cx = sx + w * 0.5;
  const topY = 108;
  const botY = GROUND_Y;
  const totalH = botY - topY;

  ctx.save();

  // Subtle swirling air cushion at base even when inactive
  const baseGlow = ctx.createRadialGradient(cx, botY - 4, 4, cx, botY - 4, w * 0.72);
  baseGlow.addColorStop(0, active ? 'rgba(225, 250, 255, 0.42)' : 'rgba(200, 236, 255, 0.18)');
  baseGlow.addColorStop(0.6, active ? 'rgba(165, 230, 255, 0.16)' : 'rgba(165, 230, 255, 0.05)');
  baseGlow.addColorStop(1, 'rgba(165, 230, 255, 0)');
  ctx.fillStyle = baseGlow;
  ctx.beginPath();
  ctx.ellipse(cx, botY - 4, w * 0.72, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // W6-ART W13: updraft sprite strip tiled upward from the base
  const udImg = vfx3Frame(imgs, 'updraft', Math.floor(time * 8 + seed) % 4 & 3);
  if (udImg) {
    const sc = w / 96;
    const th = 192 * sc;
    ctx.globalAlpha = active ? 0.55 : 0.2;
    for (let y = botY; y > topY; y -= th * 0.9) {
      const hh = Math.min(th, y - topY);
      ctx.drawImage(udImg, 0, 192 - hh / sc, 96, hh / sc, sx, y - hh, w, hh);
    }
    ctx.restore();
    return;
  }

  if (!active) {
    // Gentle rising pre-gust wisps
    ctx.strokeStyle = 'rgba(215, 246, 255, 0.25)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const p = ((time * 0.6 + i * 0.5 + seed * 0.13) % 1);
      const y = botY - 6 - p * 48;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.45;
      ctx.beginPath();
      ctx.ellipse(cx, y, w * (0.24 + p * 0.14), 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 1) Soft feathered air-stream haze (completely zero hard vertical or horizontal edges!)
  // Built from overlapping soft vertical puffs so there is never a rectangular silhouette
  const puffCount = 6;
  for (let i = 0; i < puffCount; i++) {
    const prog = ((time * 0.72 + i / puffCount + seed * 0.17) % 1);
    const py = botY - prog * totalH;
    const sway = Math.sin(time * 3.4 + i * 1.9 + seed) * (w * 0.12);
    const pr = w * (0.48 + prog * 0.26);
    const fade = Math.sin(prog * Math.PI) * 0.16;
    const pg = ctx.createRadialGradient(cx + sway, py, 2, cx + sway, py, pr);
    pg.addColorStop(0, `rgba(225, 250, 255, ${fade})`);
    pg.addColorStop(0.55, `rgba(170, 232, 255, ${fade * 0.45})`);
    pg.addColorStop(1, 'rgba(170, 232, 255, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(cx + sway, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2) Rising spiral wind ribbons (3 smooth sine-ribbon streamers)
  ctx.lineCap = 'round';
  for (let r = 0; r < 3; r++) {
    const prog = ((time * 1.05 + r * 0.333 + seed * 0.19) % 1);
    const headY = botY - prog * (totalH + 60);
    const ribbonLen = 105;
    const fade = Math.sin(Math.min(1, Math.max(0, prog)) * Math.PI);
    const amp = w * (0.28 + r * 0.04);
    const freq = 0.032 + r * 0.005;
    const phase = time * 6.5 + r * 2.1 + seed;

    // Outer soft cyan glow stroke
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const yy = headY + f * ribbonLen;
      if (yy < topY - 12 || yy > botY + 4) continue;
      const xx = cx + Math.sin(yy * freq + phase) * amp * (0.75 + 0.35 * (1 - (yy - topY) / totalH));
      if (s === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.strokeStyle = `rgba(170, 240, 255, ${fade * 0.36})`;
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = `rgba(248, 254, 255, ${fade * 0.72})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();
  }

  // 3) Expanding horizontal vortex rings climbing upward
  for (let i = 0; i < 4; i++) {
    const prog = ((time * 0.92 + i * 0.25 + seed * 0.31) % 1);
    const ry = botY - 8 - prog * (totalH - 18);
    const rx = w * (0.26 + prog * 0.28);
    const fade = Math.sin(prog * Math.PI);
    ctx.strokeStyle = `rgba(235, 252, 255, ${fade * 0.52})`;
    ctx.lineWidth = 1.8 * (1 - prog * 0.4);
    ctx.beginPath();
    ctx.ellipse(cx + Math.sin(time * 4 + i * 2) * 4, ry, rx, 5.5 + prog * 3, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    ctx.strokeStyle = `rgba(160, 232, 255, ${fade * 0.24})`;
    ctx.beginPath();
    ctx.ellipse(cx + Math.sin(time * 4 + i * 2) * 4, ry, rx, 5.5 + prog * 3, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }

  // 4) Swirling tiny air motes / cloud wisps
  for (let i = 0; i < 8; i++) {
    const hVal = hash01(i * 19.3 + seed * 7.1);
    const prog = ((time * (0.85 + hVal * 0.55) + hVal) % 1);
    const py = botY - prog * totalH;
    const ang = prog * Math.PI * 4.5 + i * 1.7 + time * 2.5;
    const px = cx + Math.cos(ang) * (w * 0.34);
    const alpha = Math.sin(prog * Math.PI) * 0.78;
    ctx.fillStyle = `rgba(245, 253, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 2. GEYSER (Oasis Water Jet / Deepsea Bubble Vent / Sky Wind) ====================
function renderGeyserSurfaceVfx(ctx, h, cx, baseY, time, seed) {
  ctx.save();
  if (h.active) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 9 + seed);
    const rx = h.w * (0.62 + pulse * 0.14);
    // Foam ring (flat ellipse)
    ctx.fillStyle = `rgba(215, 252, 255, ${0.34 + pulse * 0.18})`;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx, 5.5 + pulse * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140, 238, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, rx * 1.35, 8 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Splash arcs flying outward on both sides
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2;
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 3; k++) {
        const prog = (time * 1.6 + k * 0.33 + (side > 0 ? 0.15 : 0)) % 1;
        const reach = 12 + prog * (22 + k * 8);
        const lift = Math.sin(prog * Math.PI) * (14 + k * 5);
        const x0 = cx + side * (rx * 0.8);
        ctx.strokeStyle = `rgba(235, 254, 255, ${(1 - prog) * 0.85})`;
        ctx.beginPath();
        ctx.moveTo(x0, baseY);
        ctx.quadraticCurveTo(x0 + side * reach * 0.5, baseY - lift * 1.6, x0 + side * reach, baseY - lift * 0.3 + prog * 8);
        ctx.stroke();
      }
    }
  } else {
    // Small idle ripple
    const ph = (time * 0.9 + seed) % 1;
    ctx.strokeStyle = `rgba(200, 248, 255, ${0.55 * (1 - ph)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, h.w * (0.25 + ph * 0.3), 2.5 + ph * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderGeyserVfx(ctx, h, sx, time, baseY = GROUND_Y, imgs = null) {
  if (h.skyWind) {
    renderWindUpdraftVfx(ctx, sx, h.w, time, (h.phase || 0) * 5.7, h.active, imgs);
    return;
  }

  if (h.style === 'steam') {
    // W6-M6 S8: cabin steam vent: grated floor nozzle + billowing white plume (short, low push)
    const cxs = sx + h.w * 0.5;
    ctx.save();
    ctx.fillStyle = '#313a45';
    ctx.strokeStyle = '#11161c';
    ctx.lineWidth = 2;
    // W6-ART W10: steam_valve sprite (frame 1 = venting) replaces the code-drawn grate; falls back when unloaded
    const vimg = imgs && imgs[h.active ? 'art2_steam_valve_1' : 'art2_steam_valve_0'];
    if (vimg && (vimg.complete ?? true) && vimg.naturalWidth !== 0) {
      const vs = h.w + 10;
      const vb = h.active ? 55 / 64 : 1; // opaque bottom row of each frame
      ctx.drawImage(vimg, cxs - vs / 2, baseY - vs * vb, vs, vs);
    } else {
      ctx.fillRect(sx, baseY - 8, h.w, 8);
      ctx.strokeRect(sx, baseY - 8, h.w, 8);
    }
    if (h.active) {
      for (let k = 0; k < 9; k++) {
        const ph = (time * 1.4 + k / 9 + (h.phase || 0)) % 1;
        const py = baseY - 8 - ph * 150;
        const r = 9 + ph * 20;
        ctx.fillStyle = `rgba(235, 244, 250, ${0.62 * (1 - ph)})`;
        ctx.beginPath();
        ctx.arc(cxs + Math.sin(time * 3 + k * 1.7) * (4 + ph * 12), py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(235, 244, 250, 0.22)';
      ctx.beginPath();
      ctx.arc(cxs, baseY - 16, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const cx = sx + h.w * 0.5;
  const botY = baseY;
  const topY = 175;
  const totalH = botY - topY;
  const seed = (h.phase || 0) * 11.3 + h.x * 0.01;

  ctx.save();

  if (h.underwater) {
    // --- DEEPSEA HYDROTHERMAL BUBBLE VENT ---
    const ventImg = imgs?.art3_deepsea_vent;
    if (ventImg) {
      const vw = Math.max(h.w + 24, 88);
      const vh = Math.round((ventImg.height / ventImg.width) * vw);
      ctx.drawImage(ventImg, cx - vw / 2, botY - vh + 6, vw, vh);
    } else {
      // Organic jagged deepsea hydrothermal reef vent (layered volcanic rocks, no smooth trapezoid!)
      ctx.fillStyle = '#142634';
      ctx.strokeStyle = '#08121a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - 10, botY + 4);
      ctx.lineTo(sx - 4, botY - 8);
      ctx.lineTo(sx + 6, botY - 14);
      ctx.lineTo(sx + h.w * 0.28, botY - 11);
      ctx.lineTo(sx + h.w * 0.36, botY - 16);
      ctx.lineTo(sx + h.w * 0.64, botY - 16);
      ctx.lineTo(sx + h.w * 0.74, botY - 11);
      ctx.lineTo(sx + h.w - 4, botY - 13);
      ctx.lineTo(sx + h.w + 4, botY - 6);
      ctx.lineTo(sx + h.w + 10, botY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rock highlight facets & glowing crack lines
      ctx.fillStyle = '#2b4d63';
      ctx.beginPath();
      ctx.moveTo(sx + 6, botY - 12);
      ctx.lineTo(sx + h.w * 0.32, botY - 14);
      ctx.lineTo(sx + h.w * 0.25, botY - 3);
      ctx.lineTo(sx + 2, botY - 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + h.w * 0.66, botY - 14);
      ctx.lineTo(sx + h.w - 4, botY - 11);
      ctx.lineTo(sx + h.w - 2, botY - 3);
      ctx.lineTo(sx + h.w * 0.7, botY - 3);
      ctx.closePath();
      ctx.fill();
    }

    // Bioluminescent vent mouth glow
    const ventPulse = h.active ? 0.85 : 0.35 + Math.sin(time * 5 + seed) * 0.15;
    const vg = ctx.createRadialGradient(cx, botY - 14, 2, cx, botY - 14, h.w * 0.48);
    vg.addColorStop(0, `rgba(140, 254, 255, ${ventPulse * 0.82})`);
    vg.addColorStop(0.55, `rgba(38, 184, 224, ${ventPulse * 0.34})`);
    vg.addColorStop(1, 'rgba(38, 184, 224, 0)');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.ellipse(cx, botY - 13, h.w * 0.48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (h.active) {
      // Soft feathered underwater current shimmer (no rectangular box!)
      for (let i = 0; i < 5; i++) {
        const prog = ((time * 0.85 + i * 0.2 + seed * 0.1) % 1);
        const py = botY - 14 - prog * totalH;
        const sway = Math.sin(time * 3.8 + i * 2.3) * 9;
        const r = h.w * (0.42 + prog * 0.25);
        const a = Math.sin(prog * Math.PI) * 0.24;
        const cg = ctx.createRadialGradient(cx + sway, py, 2, cx + sway, py, r);
        cg.addColorStop(0, `rgba(110, 242, 255, ${a})`);
        cg.addColorStop(1, 'rgba(40, 170, 220, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx + sway, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Helical bubble current streamlines
      ctx.lineCap = 'round';
      for (let s = 0; s < 2; s++) {
        ctx.beginPath();
        for (let k = 0; k <= 16; k++) {
          const f = k / 16;
          const yy = botY - 12 - f * totalH;
          const xx = cx + Math.sin(f * Math.PI * 3.2 - time * 6.5 + s * Math.PI) * (h.w * 0.26 * (0.7 + f * 0.5));
          if (k === 0) ctx.moveTo(xx, yy);
          else ctx.lineTo(xx, yy);
        }
        ctx.strokeStyle = 'rgba(148, 245, 255, 0.34)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Rich rising crystal bubbles
      for (let i = 0; i < 16; i++) {
        const hv = hash01(i * 13.7 + seed);
        const prog = ((time * (0.85 + hv * 0.65) + hv) % 1);
        const by = botY - 10 - prog * (totalH + 22);
        const bx = cx + Math.sin(prog * 9 + i * 1.9 + time * 3) * (h.w * (0.14 + hv * 0.28));
        const br = (2.8 + hash01(i * 29.1) * 5.2) * (0.85 + prog * 0.35);
        const alpha = Math.sin(prog * Math.PI) * 0.9;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(130, 240, 255, 0.22)';
        ctx.strokeStyle = 'rgba(200, 252, 255, 0.88)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Specular crescent highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(1, br * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Idle gentle bubbles
      for (let i = 0; i < 4; i++) {
        const prog = ((time * 0.55 + i * 0.25 + seed) % 1);
        const by = botY - 12 - prog * 55;
        const bx = cx + Math.sin(time * 4 + i * 2) * 10;
        ctx.strokeStyle = `rgba(180, 248, 255, ${Math.sin(prog * Math.PI) * 0.6})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, 2.5 + (i % 2) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // --- OASIS NATURAL WATER GEYSER ---
  // 1) Natural mossy spring basin (W6-ART3 sprite with multi-stone fallback)
  const basinImg = imgs?.art3_oasis_basin;
  if (basinImg) {
    const bw = Math.max(h.w * 1.25, 86);
    const bh = Math.round((basinImg.height / basinImg.width) * bw);
    ctx.drawImage(basinImg, cx - bw / 2, botY - bh + 8, bw, bh);
  } else {
    const stones = [
      { ox: -h.w * 0.42, oy: -4, rx: 12, ry: 8, col: '#5a6b5e', hi: '#8ca382' },
      { ox: h.w * 0.42, oy: -4, rx: 12, ry: 8, col: '#526358', hi: '#829a7c' },
      { ox: -h.w * 0.24, oy: -7, rx: 10, ry: 7, col: '#697864', hi: '#a3b88e' },
      { ox: h.w * 0.24, oy: -7, rx: 10, ry: 7, col: '#60705e', hi: '#96ad84' },
      { ox: 0, oy: -5, rx: 13, ry: 6, col: '#4a6668', hi: '#7fb5b8' },
    ];
    for (const st of stones) {
      ctx.fillStyle = st.col;
      ctx.strokeStyle = '#1d2924';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx + st.ox, botY + st.oy, st.rx, st.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = st.hi;
      ctx.beginPath();
      ctx.ellipse(cx + st.ox - 2, botY + st.oy - 2.5, st.rx * 0.55, st.ry * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (baseY < GROUND_Y - 4) renderGeyserSurfaceVfx(ctx, h, cx, baseY, time, seed);

  if (!h.active) {
    {
      const g0 = vfx3Frame(imgs, 'geyser', 0);
      if (g0) {
        const sc0 = Math.min(totalH / 192, (h.w * 1.8) / 128);
        ctx.drawImage(g0, cx - 64 * sc0, botY - 4 - 192 * sc0, 128 * sc0, 192 * sc0);
      }
    }
    // Idle bubbling spring preview
    for (let i = 0; i < 4; i++) {
      const prog = ((time * 1.1 + i * 0.27 + seed) % 1);
      const by = botY - 10 - prog * 28;
      const bx = cx + Math.sin(i * 2.5 + time * 4) * (h.w * 0.24);
      ctx.fillStyle = `rgba(190, 250, 255, ${Math.sin(prog * Math.PI) * 0.65})`;
      ctx.beginPath();
      ctx.arc(bx, by, 2.5 + (1 - prog) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // W6-ART W13: geyser sprite frames (active) replace the code-drawn jet; falls back when unloaded
  const gFrame = vfx3Frame(imgs, 'geyser', h.active ? Math.floor(time * 10 + (h.phase || 0) * 6) % 6 : 0);
  if (gFrame && h.active) {
    const sc = Math.min(totalH / 192, (h.w * 1.8) / 128);
    ctx.drawImage(gFrame, cx - 64 * sc, botY - 4 - 192 * sc, 128 * sc, 192 * sc);
    ctx.restore();
    return;
  }

  // 2) Organic undulating water jet silhouette (curved tapered wavy stream, NOT a box!)
  const segs = 16;
  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs; // 0 = bottom, 1 = top
    const yy = botY - 8 - f * totalH;
    // Slightly wide at base, tighter in mid-column, flares softly at crest
    const baseHalfW = h.w * (0.37 - Math.sin(f * Math.PI) * 0.11 + (f > 0.82 ? (f - 0.82) * 0.65 : 0));
    const waveL = Math.sin(f * 10 - time * 14 + seed) * 3.8 + Math.sin(f * 18 - time * 21) * 1.6;
    const waveR = Math.sin(f * 10 - time * 14 + seed + 2.2) * 3.8 + Math.cos(f * 17 - time * 19) * 1.6;
    leftPts.push({ x: cx - baseHalfW + waveL, y: yy });
    rightPts.push({ x: cx + baseHalfW + waveR, y: yy });
  }

  // Outer translucent turquoise body
  const waterGrad = ctx.createLinearGradient(cx - h.w * 0.45, 0, cx + h.w * 0.45, 0);
  waterGrad.addColorStop(0, 'rgba(32, 168, 212, 0.18)');
  waterGrad.addColorStop(0.22, 'rgba(56, 214, 242, 0.62)');
  waterGrad.addColorStop(0.5, 'rgba(218, 252, 255, 0.82)');
  waterGrad.addColorStop(0.78, 'rgba(56, 214, 242, 0.62)');
  waterGrad.addColorStop(1, 'rgba(32, 168, 212, 0.18)');

  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i <= segs; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
  for (let i = segs; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
  ctx.closePath();
  ctx.fillStyle = waterGrad;
  ctx.fill();

  // Inner bright pressurized white-cyan core stream
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const yy = botY - 8 - f * (totalH - 10);
    const halfCore = h.w * (0.14 - f * 0.04) + Math.sin(f * 14 - time * 18) * 1.8;
    const xL = cx - Math.max(2, halfCore);
    if (i === 0) ctx.moveTo(xL, yy);
    else ctx.lineTo(xL, yy);
  }
  for (let i = segs; i >= 0; i--) {
    const f = i / segs;
    const yy = botY - 8 - f * (totalH - 10);
    const halfCore = h.w * (0.14 - f * 0.04) + Math.cos(f * 14 - time * 18) * 1.8;
    ctx.lineTo(cx + Math.max(2, halfCore), yy);
  }
  ctx.closePath();
  const coreGrad = ctx.createLinearGradient(0, botY, 0, topY);
  coreGrad.addColorStop(0, 'rgba(220, 255, 255, 0.55)');
  coreGrad.addColorStop(0.7, 'rgba(190, 250, 255, 0.42)');
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
  ctx.fillStyle = coreGrad;
  ctx.fill();

  // High-speed rushing foam streaks climbing up the jet
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const hv = hash01(i * 31.7 + seed);
    const prog = ((time * (1.85 + hv * 0.7) + hv) % 1);
    const sy = botY - 12 - prog * (totalH - 22);
    const sxOff = (hv - 0.5) * h.w * 0.42;
    const len = 18 + (i % 3) * 10;
    const a = Math.sin(prog * Math.PI) * 0.75;
    ctx.strokeStyle = `rgba(245, 255, 255, ${a})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx + sxOff, sy);
    ctx.lineTo(cx + sxOff * 0.85, sy - len);
    ctx.stroke();
  }
  ctx.restore();

  // 3) Frothing crown splash & arcing droplets at top of geyser!
  for (let i = 0; i < 7; i++) {
    const ang = (i / 6) * Math.PI;
    const jitter = Math.sin(time * 14 + i * 2.1 + seed) * 4;
    const fx = cx + Math.cos(ang) * (h.w * 0.34) + Math.sin(time * 9 + i) * 3;
    const fy = topY + 4 - Math.sin(ang) * 14 + jitter;
    const fr = 7 + (i % 3) * 3.5;
    const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr);
    fg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    fg.addColorStop(0.6, 'rgba(165, 245, 255, 0.58)');
    fg.addColorStop(1, 'rgba(110, 230, 255, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arcing water droplets spraying out from the crest
  for (let d = 0; d < 8; d++) {
    const side = d % 2 === 0 ? -1 : 1;
    const prog = ((time * 1.7 + d * 0.19 + seed * 0.2) % 1);
    const dx = cx + side * (8 + prog * (h.w * 0.62));
    const dy = topY + 2 - Math.sin(prog * Math.PI) * 26 + prog * prog * 32;
    const a = (1 - prog) * 0.85;
    ctx.fillStyle = `rgba(225, 252, 255, ${a})`;
    ctx.beginPath();
    ctx.arc(dx, dy, 2.2 * (1 - prog * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }

  // 4) Frothy base foam collar & mist
  for (let i = -2; i <= 2; i++) {
    const fx = cx + i * (h.w * 0.16);
    const fr = 9 + Math.sin(time * 12 + i * 1.8) * 2.5;
    const bg = ctx.createRadialGradient(fx, botY - 8, 1, fx, botY - 8, fr);
    bg.addColorStop(0, 'rgba(248, 255, 255, 0.88)');
    bg.addColorStop(0.6, 'rgba(130, 238, 255, 0.42)');
    bg.addColorStop(1, 'rgba(130, 238, 255, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(fx, botY - 8, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// ==================== 3. CLOUD SEA CUSHION (Sky Stage Gaps) ====================
export function renderCloudSeaGapVfx(ctx, x1, w, groundY, time, imgs = null) {
  ctx.save();
  const puffs = Math.max(5, Math.ceil(w / 38));
  const cloudOk = !!(vfx3Frame(imgs, 'cloud', 0) && vfx3Frame(imgs, 'cloud', 1) && vfx3Frame(imgs, 'cloud', 2));

  // 1) Soft shaded underbelly mist
  for (let i = 0; i <= puffs; i++) {
    const f = i / puffs;
    const cx = x1 + f * w;
    const arch = Math.sin(f * Math.PI);
    const bob = Math.sin(time * 2.2 + i * 1.4) * 3;
    const r = (24 + arch * 14) + (i % 3) * 5;
    const g = ctx.createRadialGradient(cx, groundY + 12 + bob, 3, cx, groundY + 12 + bob, r);
    g.addColorStop(0, 'rgba(155, 190, 226, 0.72)');
    g.addColorStop(0.6, 'rgba(145, 184, 222, 0.28)');
    g.addColorStop(1, 'rgba(145, 184, 222, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, groundY + 12 + bob, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2) Billowing stylized cumulus silhouettes with warm sunlit top rim
  for (let i = 0; i <= puffs && !cloudOk; i++) {
    const f = i / puffs;
    const cx = x1 + 10 + f * Math.max(8, w - 20);
    const arch = Math.sin(f * Math.PI);
    const bob = Math.sin(time * 2.8 + i * 1.9 + 0.7) * 3.5;
    const r = 16 + arch * 12 + ((i * 5) % 9);
    const cy = groundY + 2 - arch * 7 + bob;

    const g = ctx.createRadialGradient(cx - r * 0.22, cy - r * 0.35, 2, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 252, 240, 0.96)');
    g.addColorStop(0.55, 'rgba(232, 244, 255, 0.74)');
    g.addColorStop(0.85, 'rgba(190, 218, 244, 0.32)');
    g.addColorStop(1, 'rgba(180, 210, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2b) W6-ART W15: generated cloud frames replace the code-drawn cumulus puffs
  if (cloudOk) {
    for (let i = 0; i <= puffs; i++) {
      const f = i / puffs;
      const cx = x1 + 10 + f * Math.max(8, w - 20);
      const arch = Math.sin(f * Math.PI);
      const bob = Math.sin(time * 2.8 + i * 1.9 + 0.7) * 3.5;
      const r = 16 + arch * 12 + ((i * 5) % 9);
      const cy = groundY + 2 - arch * 7 + bob;
      ctx.drawImage(vfx3Frame(imgs, 'cloud', i % 3), cx - r * 2.2, cy - r * 1.1, r * 4.4, r * 2.2);
    }
  }

  // 3) Subtle bouncing updraft sparkle puffs rising off cloud cushion
  for (let s = 0; s < 5; s++) {
    const p = ((time * 0.8 + s * 0.21) % 1);
    const sx = x1 + (0.14 + s * 0.18) * w + Math.sin(time * 3 + s) * 8;
    const sy = groundY - 4 - p * 26;
    ctx.fillStyle = `rgba(255, 254, 248, ${Math.sin(p * Math.PI) * 0.72})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2 + (s % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ==================== 4. SPACE LASER GATE ====================
export function renderLaserGateVfx(ctx, h, sx, time, imgs = null) {
  const topY = 198;
  const beamTop = 212;
  const beamBot = GROUND_Y - 10;
  const beamH = beamBot - beamTop;

  const period = h.period || 3.2;
  const cyc = (time + (h.phase || 0)) % period;
  const onDur = period * 0.55;
  const timeToOn = h.on ? 0 : (period - cyc);
  const charging = !h.on && timeToOn <= 0.65;
  const chargeProg = charging ? 1 - Math.max(0, timeToOn / 0.65) : 0;

  ctx.save();

  // Helper to draw detailed sci-fi emitter pylon (W6-ART3 sprite with procedural fallback)
  const drawEmitter = (y, pointingDown) => {
    const eImg = imgs?.[pointingDown ? 'art3_laser_emitter_top' : 'art3_laser_emitter_bot'];
    if (eImg) {
      const ew = 48;
      const eh = 36;
      const ey = pointingDown ? y - 14 : y - 22;
      ctx.drawImage(eImg, sx - ew / 2, ey, ew, eh);
      return;
    }
    const dir = pointingDown ? 1 : -1;
    ctx.save();
    ctx.translate(sx, y);

    // Armored housing trapezoid
    ctx.fillStyle = '#2d3752';
    ctx.strokeStyle = '#0e1322';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.lineTo(11, dir * 13);
    ctx.lineTo(-11, dir * 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Metallic highlight strip & side vents
    ctx.fillStyle = '#6276a6';
    ctx.fillRect(-12, dir * 2, 24, dir * 3);
    ctx.fillStyle = '#151b2d';
    ctx.fillRect(-9, dir * 6, 4, dir * 4);
    ctx.fillRect(5, dir * 6, 4, dir * 4);

    // Core lens crystal
    const lensCol = h.on ? '#ff3b6b' : (charging ? '#ffae38' : '#5cf2ff');
    ctx.fillStyle = lensCol;
    ctx.beginPath();
    ctx.ellipse(0, dir * 13, 8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Status LED on emitter body
    ctx.fillStyle = h.on ? '#ff5978' : (charging ? (Math.floor(time * 24) % 2 === 0 ? '#ffe04d' : '#ff5522') : '#5cf2ff');
    ctx.beginPath();
    ctx.arc(0, dir * 7, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (h.on) {
    // Active high-energy plasma laser barrier!
    const flicker = 0.88 + Math.sin(time * 48 + h.x) * 0.12;

    // 1) Wide soft feathered additive plasma halo (edges fully fade to 0!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloW = 28 * flicker;
    const haloGrad = ctx.createLinearGradient(sx - haloW, 0, sx + haloW, 0);
    haloGrad.addColorStop(0, 'rgba(255, 24, 76, 0)');
    haloGrad.addColorStop(0.28, 'rgba(255, 38, 92, 0.24)');
    haloGrad.addColorStop(0.5, 'rgba(255, 92, 138, 0.72)');
    haloGrad.addColorStop(0.72, 'rgba(255, 38, 92, 0.24)');
    haloGrad.addColorStop(1, 'rgba(255, 24, 76, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(sx - haloW, beamTop, haloW * 2, beamH);

    // 2) Inner jagged plasma wave + incandescent white core
    ctx.strokeStyle = 'rgba(255, 110, 152, 0.85)';
    ctx.lineWidth = 6 * flicker;
    ctx.beginPath();
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const yy = beamTop + f * beamH;
      const jitter = (i === 0 || i === segs) ? 0 : Math.sin(time * 42 + i * 2.7 + h.x) * 2.2;
      if (i === 0) ctx.moveTo(sx + jitter, yy);
      else ctx.lineTo(sx + jitter, yy);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4 * flicker;
    ctx.stroke();

    // 3) Travelling energy pulse rings along the beam
    for (let i = 0; i < 4; i++) {
      const p = ((time * 2.4 + i * 0.25 + (h.phase || 0)) % 1);
      const py = beamTop + p * beamH;
      ctx.strokeStyle = `rgba(255, 210, 230, ${Math.sin(p * Math.PI) * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, py, 9 + Math.sin(time * 22 + i) * 2, 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4) Crackling side plasma arcs
    ctx.strokeStyle = 'rgba(255, 165, 200, 0.75)';
    ctx.lineWidth = 1.4;
    for (let a = 0; a < 2; a++) {
      const p = ((time * 3.1 + a * 0.5 + h.x * 0.01) % 1);
      const y0 = beamTop + p * (beamH - 36);
      ctx.beginPath();
      ctx.moveTo(sx, y0);
      ctx.lineTo(sx + (a === 0 ? -9 : 9), y0 + 12);
      ctx.lineTo(sx + (a === 0 ? 5 : -5), y0 + 24);
      ctx.lineTo(sx, y0 + 36);
      ctx.stroke();
    }
    ctx.restore();

    // 5) Bright star flares at top & bottom emitter apertures
    drawStarFlare(ctx, sx, beamTop + 2, 18 * flicker, 4, '#ffffff', 'rgba(255, 52, 108, 0.75)', 0.95, time * 2.5);
    drawStarFlare(ctx, sx, beamBot - 2, 18 * flicker, 4, '#ffffff', 'rgba(255, 52, 108, 0.75)', 0.95, -time * 2.5);
  } else {
    // Safe / Charging state: ultra-thin holographic guide thread
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (charging) {
      // Urgent amber-red charging telegraph!
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 28));
      ctx.strokeStyle = `rgba(255, 130, 60, ${0.35 + chargeProg * 0.55 * blink})`;
      ctx.lineWidth = 1.5 + chargeProg * 2.5;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -time * 90;
      ctx.beginPath();
      ctx.moveTo(sx, beamTop);
      ctx.lineTo(sx, beamBot);
      ctx.stroke();
      ctx.setLineDash([]);

      // Contracting charge rings at both nozzles
      const r = 18 * (1 - chargeProg * 0.65);
      ctx.strokeStyle = `rgba(255, 196, 80, ${0.4 + chargeProg * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, beamTop + 2, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, beamBot - 2, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(92, 242, 255, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 10]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      ctx.moveTo(sx, beamTop);
      ctx.lineTo(sx, beamBot);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // Draw pylons on top of beam endpoints for clean framing
  drawEmitter(topY, true);
  drawEmitter(GROUND_Y + 2, false);

  ctx.restore();
}

// ==================== 5. SKY DROP HAZARD TELEGRAPH (Artillery / Meteor / Stalactite) ====================
export function renderDropHazardTelegraphVfx(ctx, hz, sx, time) {
  const palette = hz.kind === 'stalactite'
    ? { main: '#b978ff', bright: '#8ef4ff', glow: 'rgba(180, 110, 255, 0.45)', label: '落石' }
    : hz.kind === 'meteor'
      ? { main: '#ff4286', bright: '#ffb8e0', glow: 'rgba(255, 66, 134, 0.45)', label: '陨石' }
      : { main: '#ff6026', bright: '#ffe46b', glow: 'rgba(255, 96, 38, 0.45)', label: '炮击' };

  const maxT = hz.kind === 'artillery' ? 1.05 : 0.95;
  const prog = Math.max(0, Math.min(1, 1 - (hz.timer || 0) / maxT)); // 0 -> 1 as impact approaches
  const urgent = 0.55 + 0.45 * Math.sin(time * (18 + prog * 26));

  ctx.save();

  // 1) Ground impact target reticle (perspective ellipse + shrinking lock ring)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gHalo = ctx.createRadialGradient(sx, GROUND_Y - 2, 4, sx, GROUND_Y - 2, 42);
  gHalo.addColorStop(0, palette.glow);
  gHalo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gHalo;
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y - 2, 42, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer rotating bracket ring on ground
  ctx.strokeStyle = palette.main;
  ctx.lineWidth = 2.4;
  for (let q = 0; q < 4; q++) {
    const a0 = time * 3.5 + (q * Math.PI) / 2;
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y - 2, 34, 9.5, 0, a0, a0 + 0.95);
    ctx.stroke();
  }

  // Shrinking inner lock ring signaling exact impact timing
  const innerR = Math.max(5, 32 * (1 - prog * 0.78));
  ctx.strokeStyle = palette.bright;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, GROUND_Y - 2, innerR, innerR * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 2) Ultra-subtle sightline (slanted for drifting space meteors, vertical for artillery/stalactites)
  const topSx = hz.kind === 'meteor'
    ? Math.max(20, Math.min(VIEW_WIDTH - 20, sx + METEOR_SPAWN_DRIFT_X))
    : sx;
  const lineGrad = ctx.createLinearGradient(0, 48, 0, GROUND_Y - 6);
  lineGrad.addColorStop(0, palette.main);
  lineGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.14 + prog * 0.22})`);
  lineGrad.addColorStop(1, palette.bright);
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1.6 + prog * 1.0;
  ctx.setLineDash([7, 9]);
  ctx.lineDashOffset = -time * 140;
  ctx.beginPath();
  ctx.moveTo(topSx, 54);
  ctx.lineTo(sx, GROUND_Y - 6);
  ctx.stroke();
  ctx.setLineDash([]);

  // 3) Crisp overhead tactical warning chevron badge at top of screen
  const by = 42 + Math.sin(time * 20) * 3;
  ctx.fillStyle = 'rgba(18, 10, 16, 0.82)';
  ctx.strokeStyle = palette.main;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(topSx, by + 16);
  ctx.lineTo(topSx - 16, by - 12);
  ctx.lineTo(topSx + 16, by - 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.bright;
  ctx.font = '900 13px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', topSx, by + 4);

  // Pulsing double downward chevrons below badge
  ctx.strokeStyle = palette.bright;
  ctx.globalAlpha = urgent;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let c = 0; c < 2; c++) {
    const cy = by + 23 + c * 7 + ((time * 40) % 7);
    ctx.beginPath();
    ctx.moveTo(topSx - 7, cy - 4);
    ctx.lineTo(topSx, cy + 2);
    ctx.lineTo(topSx + 7, cy - 4);
    ctx.stroke();
  }

  ctx.restore();
}

// ==================== 6. BOSS TELEGRAPHS (Charge & Laser Windup) ====================
export function renderBossChargeTelegraphVfx(ctx, sx, time) {
  const endX = Math.max(60, sx - 90);
  const topY = GROUND_Y - 96;
  ctx.save();

  // Soft ground-hugging red danger sheen (fades softly upward — NO harsh top border!)
  const grad = ctx.createLinearGradient(0, GROUND_Y, 0, topY);
  grad.addColorStop(0, 'rgba(255, 42, 32, 0.34)');
  grad.addColorStop(0.45, 'rgba(255, 58, 36, 0.14)');
  grad.addColorStop(1, 'rgba(255, 58, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, topY, endX, 96);

  // Glowing ground hazard rails
  ctx.strokeStyle = 'rgba(255, 110, 68, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 2);
  ctx.lineTo(endX, GROUND_Y - 2);
  ctx.stroke();

  // Fast leftward rushing danger chevrons <<<
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const spacing = 64;
  const scroll = (time * 340) % spacing;
  for (let x = endX - scroll; x > 12; x -= spacing) {
    const edgeFade = Math.min(1, x / 90) * Math.min(1, (endX - x) / 48);
    ctx.strokeStyle = `rgba(255, 190, 72, ${0.72 * edgeFade})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 14, GROUND_Y - 58);
    ctx.lineTo(x, GROUND_Y - 40);
    ctx.lineTo(x + 14, GROUND_Y - 22);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

export function renderBossLaserTelegraphVfx(ctx, b, sx, camX, time) {
  const prog = Math.max(0, Math.min(1, 1 - (b.stateTimer || 0) / 0.95));
  const col = b.laserColor || '#ff4a88';
  const flicker = 0.65 + 0.35 * Math.sin(time * 42);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (b.laserAxis === 'horizontal') {
    const ly = b.laserY;
    const originX = b.laserOriginX != null ? b.laserOriginX - (b.x - sx) : sx - 78;
    const spread = Math.max(3, 28 * (1 - prog * 0.85));

    // Softly feathered inner energy corridor (no sharp opaque rectangle!)
    const g = ctx.createLinearGradient(0, ly - spread * 1.4, 0, ly + spread * 1.4);
    g.addColorStop(0, 'rgba(255, 60, 120, 0)');
    g.addColorStop(0.5, `rgba(255, 92, 148, ${0.22 + prog * 0.3})`);
    g.addColorStop(1, 'rgba(255, 60, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, ly - spread * 1.4, originX, spread * 2.8);

    // Converging outer focus rails
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.45 + prog * 0.45;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = time * 140;
    ctx.beginPath();
    ctx.moveTo(0, ly - spread); ctx.lineTo(originX, ly - spread);
    ctx.moveTo(0, ly + spread); ctx.lineTo(originX, ly + spread);
    ctx.stroke();
    ctx.setLineDash([]);

    // Incandescent center aiming beam
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = (0.4 + prog * 0.6) * flicker;
    ctx.lineWidth = 1.8 + prog * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(originX, ly);
    ctx.stroke();

    // Charging orb at Boss muzzle
    drawStarFlare(ctx, originX, ly, 16 + prog * 26, 4 + prog * 5, '#ffffff', col, 0.85, time * 5);
  } else {
    const lx = b.laserX - camX;
    const topY = b.laserOriginY != null ? b.laserOriginY : b.y - 40;
    const h = GROUND_Y - topY;
    const spread = Math.max(3, 28 * (1 - prog * 0.85));

    const g = ctx.createLinearGradient(lx - spread * 1.4, 0, lx + spread * 1.4, 0);
    g.addColorStop(0, 'rgba(92, 242, 255, 0)');
    g.addColorStop(0.5, `rgba(110, 245, 255, ${0.22 + prog * 0.32})`);
    g.addColorStop(1, 'rgba(92, 242, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - spread * 1.4, topY, spread * 2.8, h);

    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.45 + prog * 0.45;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -time * 140;
    ctx.beginPath();
    ctx.moveTo(lx - spread, topY); ctx.lineTo(lx - spread, GROUND_Y);
    ctx.moveTo(lx + spread, topY); ctx.lineTo(lx + spread, GROUND_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = (0.4 + prog * 0.6) * flicker;
    ctx.lineWidth = 1.8 + prog * 2.4;
    ctx.beginPath();
    ctx.moveTo(lx, topY);
    ctx.lineTo(lx, GROUND_Y);
    ctx.stroke();

    drawStarFlare(ctx, lx, topY, 16 + prog * 24, 4 + prog * 5, '#ffffff', col, 0.85, time * 5);
    drawStarFlare(ctx, lx, GROUND_Y - 2, 14 + prog * 16, 3.5, '#ffffff', col, 0.7, -time * 4);
  }

  ctx.restore();
}

// ==================== 7. CAVE BOSS P3 MAGMA ERUPTION PILLAR ====================
export function renderMagmaPillarVfx(ctx, sx, active, time, idx = 0, imgs = null) {
  const botY = GROUND_Y;
  const topY = 120;
  const totalH = botY - topY;
  const seed = idx * 17.3;

  ctx.save();

  if (!active) {
    // Glowing cracked ground fissure telegraph (NO ugly red rectangle box!)
    const pulse = 0.6 + 0.4 * Math.sin(time * 22 + idx);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(sx, botY - 4, 4, sx, botY - 4, 44);
    gg.addColorStop(0, `rgba(255, 190, 50, ${0.75 * pulse})`);
    gg.addColorStop(0.55, `rgba(255, 64, 18, ${0.42 * pulse})`);
    gg.addColorStop(1, 'rgba(255, 40, 0, 0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(sx, botY - 4, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Jagged glowing lava fissure cracks
    ctx.strokeStyle = '#ff521a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 28, botY - 1);
    ctx.lineTo(sx - 12, botY - 8);
    ctx.lineTo(sx + 4, botY - 3);
    ctx.lineTo(sx + 16, botY - 9);
    ctx.lineTo(sx + 28, botY - 1);
    ctx.stroke();

    ctx.strokeStyle = '#fff080';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Rising warning embers
    for (let e = 0; e < 6; e++) {
      const p = ((time * 1.9 + e * 0.17 + seed) % 1);
      const ex = sx + Math.sin(p * 8 + e * 2.2) * 18;
      const ey = botY - 6 - p * 68;
      ctx.fillStyle = e % 2 === 0 ? `rgba(255, 224, 90, ${1 - p})` : `rgba(255, 92, 24, ${1 - p})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffe94d';
    ctx.strokeStyle = '#240800';
    ctx.lineWidth = 3;
    ctx.font = '900 11px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const wImg = imgs?.art3_ui_warn;
    if (wImg) {
      ctx.drawImage(wImg, sx - 38, botY - 40, 16, 16);
      ctx.strokeText('岩浆喷发!', sx + 8, botY - 28);
      ctx.fillText('岩浆喷发!', sx + 8, botY - 28);
    } else {
      ctx.strokeText('⚠ 岩浆喷发!', sx, botY - 28);
      ctx.fillText('⚠ 岩浆喷发!', sx, botY - 28);
    }
    ctx.restore();
    return;
  }

  // W6-ART W13: magma sprite frames replace the code-drawn column
  const mImg = vfx3Frame(imgs, 'magma', Math.floor(time * 10 + idx * 2) % 6);
  if (mImg) {
    const sc = totalH / 160;
    ctx.drawImage(mImg, sx - 48 * sc, botY - 160 * sc, 96 * sc, 160 * sc);
    drawStarFlare(ctx, sx, botY - 4, 34, 8, 'rgba(255, 248, 180, 0.9)', 'rgba(255, 86, 16, 0.7)', 0.85, time * 2);
    ctx.restore();
    return;
  }

  // Active roaring organic magma geyser!
  const segs = 16;
  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const yy = botY - f * totalH;
    const halfW = 30 - Math.sin(f * Math.PI) * 7 + (f > 0.85 ? (f - 0.85) * 38 : 0);
    const wL = Math.sin(f * 11 - time * 16 + seed) * 5.5 + Math.cos(f * 19 - time * 24) * 2.2;
    const wR = Math.sin(f * 11 - time * 16 + seed + 2.4) * 5.5 + Math.sin(f * 18 - time * 22) * 2.2;
    leftPts.push({ x: sx - halfW + wL, y: yy });
    rightPts.push({ x: sx + halfW + wR, y: yy });
  }

  // Soft outer heat glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const heatGrad = ctx.createLinearGradient(sx - 56, 0, sx + 56, 0);
  heatGrad.addColorStop(0, 'rgba(255, 60, 10, 0)');
  heatGrad.addColorStop(0.5, 'rgba(255, 92, 20, 0.34)');
  heatGrad.addColorStop(1, 'rgba(255, 60, 10, 0)');
  ctx.fillStyle = heatGrad;
  ctx.fillRect(sx - 56, topY - 12, 112, totalH + 16);
  ctx.restore();

  // Outer molten lava column
  const lavaGrad = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
  lavaGrad.addColorStop(0, 'rgba(156, 22, 6, 0.88)');
  lavaGrad.addColorStop(0.24, 'rgba(255, 78, 18, 0.94)');
  lavaGrad.addColorStop(0.5, 'rgba(255, 224, 72, 0.96)');
  lavaGrad.addColorStop(0.76, 'rgba(255, 78, 18, 0.94)');
  lavaGrad.addColorStop(1, 'rgba(156, 22, 6, 0.88)');

  ctx.beginPath();
  ctx.moveTo(leftPts[0].x, leftPts[0].y);
  for (let i = 1; i <= segs; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
  for (let i = segs; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
  ctx.closePath();
  ctx.fillStyle = lavaGrad;
  ctx.fill();

  // White-hot core jet
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const yy = botY - f * (totalH - 12);
    const hw = 10 - f * 4 + Math.sin(f * 15 - time * 20 + seed) * 2;
    if (i === 0) ctx.moveTo(sx - hw, yy);
    else ctx.lineTo(sx - hw, yy);
  }
  for (let i = segs; i >= 0; i--) {
    const f = i / segs;
    const yy = botY - f * (totalH - 12);
    const hw = 10 - f * 4 + Math.cos(f * 15 - time * 20 + seed) * 2;
    ctx.lineTo(sx + hw, yy);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 252, 200, 0.82)';
  ctx.fill();

  // Boiling top magma plume + flying sparks
  for (let i = 0; i < 6; i++) {
    const ang = (i / 5) * Math.PI;
    const px = sx + Math.cos(ang) * 24 + Math.sin(time * 14 + i) * 4;
    const py = topY + 6 - Math.sin(ang) * 18 + Math.cos(time * 12 + i) * 4;
    const r = 12 + (i % 3) * 4;
    const pg = ctx.createRadialGradient(px, py, 2, px, py, r);
    pg.addColorStop(0, 'rgba(255, 245, 160, 0.95)');
    pg.addColorStop(0.5, 'rgba(255, 92, 18, 0.75)');
    pg.addColorStop(1, 'rgba(140, 20, 4, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let d = 0; d < 10; d++) {
    const side = d % 2 === 0 ? -1 : 1;
    const prog = ((time * 1.95 + d * 0.17 + seed * 0.1) % 1);
    const dx = sx + side * (12 + prog * 44);
    const dy = botY - 24 - prog * (totalH * 0.85) + prog * prog * 48;
    ctx.fillStyle = d % 3 === 0 ? '#fff59c' : '#ff6b1a';
    ctx.globalAlpha = 1 - prog;
    ctx.beginPath();
    ctx.arc(dx, dy, 3.2 * (1 - prog * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Base eruption crater glow
  drawStarFlare(ctx, sx, botY - 4, 34, 8, 'rgba(255, 248, 180, 0.9)', 'rgba(255, 86, 16, 0.7)', 0.85, time * 2);
  ctx.restore();
}

// ==================== 8. QUICKSAND VORTEX PIT ====================
export function renderQuicksandVfx(ctx, sx, w, groundY, time, imgs = null) {
  const cx = sx + w * 0.5;
  ctx.save();
  const qImg = imgs?.art3_quicksand_pit;
  if (qImg) {
    const qw = w + 18;
    const qh = Math.max(30, Math.round((qImg.height / qImg.width) * qw));
    const pulse = 1 + Math.sin(time * 3.5 + cx * 0.02) * 0.03;
    ctx.drawImage(qImg, cx - (qw * pulse) / 2, groundY - qh * 0.42, qw * pulse, qh);
  } else {
    // Softly feathered elliptical sinking pit (no hard rectangular bar!)
    const pitGrad = ctx.createRadialGradient(cx, groundY + 2, w * 0.08, cx, groundY + 2, w * 0.54);
    pitGrad.addColorStop(0, 'rgba(116, 72, 20, 0.92)');
    pitGrad.addColorStop(0.52, 'rgba(182, 122, 38, 0.82)');
    pitGrad.addColorStop(0.84, 'rgba(218, 158, 64, 0.42)');
    pitGrad.addColorStop(1, 'rgba(218, 158, 64, 0)');
    ctx.fillStyle = pitGrad;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, w * 0.54, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Concentric swirling sand vortex arcs pulling inward
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const p = ((time * 0.7 + i * 0.25) % 1);
      const rx = Math.max(8, (1 - p) * (w * 0.44));
      const ry = Math.max(2, (1 - p) * 9.5);
      const alpha = Math.sin(p * Math.PI) * 0.82;
      const rotStart = time * 2.8 + i * 1.6;
      ctx.strokeStyle = i % 2 === 0 ? `rgba(255, 232, 146, ${alpha})` : `rgba(128, 76, 20, ${alpha})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 1, rx, ry, 0, rotStart, rotStart + Math.PI * 1.15);
      ctx.stroke();
    }
  }

  // Shifting sand grain highlights around rim
  for (let g = 0; g < 10; g++) {
    const p = ((time * 0.85 + hash01(g * 19.1)) % 1);
    const gx = cx + (hash01(g * 7.3) - 0.5) * w * 0.82 * (1 - p * 0.65);
    const gy = groundY - 3 + Math.sin(g * 2.1 + time * 4) * 5;
    ctx.fillStyle = `rgba(255, 236, 168, ${Math.sin(p * Math.PI) * 0.75})`;
    ctx.fillRect(gx, gy, 2.5, 2);
  }
  ctx.restore();
}

// ==================== 9. VALLEY STAMPEDE EDGE WARNING ====================
export function renderStampedeWarningVfx(ctx, time, warnTimer, imgs = null) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 16);
  ctx.save();

  // Soft right-edge crimson danger vignette (NO boxy square!)
  const edgeGrad = ctx.createLinearGradient(VIEW_WIDTH - 135, 0, VIEW_WIDTH, 0);
  edgeGrad.addColorStop(0, 'rgba(255, 48, 20, 0)');
  edgeGrad.addColorStop(1, `rgba(255, 58, 24, ${0.22 + pulse * 0.24})`);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(VIEW_WIDTH - 135, GROUND_Y - 150, 135, 165);

  // Polished tactical warning badge
  const bx = VIEW_WIDTH - 144;
  const by = GROUND_Y - 118;
  ctx.fillStyle = 'rgba(26, 12, 8, 0.86)';
  ctx.strokeStyle = `rgba(255, 142, 48, ${0.65 + pulse * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, 132, 84, 10);
  ctx.fill();
  ctx.stroke();

  // Animated leftward chevrons
  ctx.strokeStyle = '#ff9b42';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const shift = (time * 32) % 14;
  for (let i = 0; i < 3; i++) {
    const cx = bx + 44 + i * 20 - shift * 0.5;
    ctx.globalAlpha = 0.4 + ((i + Math.floor(time * 8)) % 3) * 0.25;
    ctx.beginPath();
    ctx.moveTo(cx + 7, by + 13);
    ctx.lineTo(cx, by + 20);
    ctx.lineTo(cx + 7, by + 27);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffe55c';
  ctx.font = '900 16px "Microsoft YaHei", Impact, sans-serif';
  ctx.textAlign = 'center';
  const swImg = imgs?.art3_ui_warn;
  if (swImg) {
    ctx.drawImage(swImg, bx + 12, by + 36, 20, 20);
    ctx.fillText('羊群踩踏', bx + 74, by + 52);
  } else {
    ctx.fillText('⚠ 羊群踩踏', bx + 66, by + 52);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText(`${Math.max(0, warnTimer).toFixed(1)}s`, bx + 66, by + 72);
  ctx.restore();
}

// ==================== 10. PLAYER SHIELD, OVERDRIVE, MIDBOSS, PICKUP & ABILITY VFX ====================
export function renderEnergyShieldVfx(ctx, sx, cy, radius, time, imgs = null) {
  const shImg = vfx3Frame(imgs, 'shield', Math.floor(time * 8) % 4);
  if (shImg) {
    const d = radius * 2.2;
    ctx.save();
    const glow = ctx.createRadialGradient(sx, cy, radius * 0.8, sx, cy, radius * 1.25);
    glow.addColorStop(0, 'rgba(92, 244, 255, 0.16)');
    glow.addColorStop(1, 'rgba(92, 244, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(sx, cy, radius * 1.25, radius * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    // 半透明叠加，别把青蛙整个盖住
    ctx.globalAlpha = 0.42 + Math.sin(time * 6) * 0.06;
    ctx.drawImage(shImg, sx - d / 2, cy - d / 2, d, d);
    ctx.restore();
    return;
  }
  ctx.save();

  // 1) Translucent fresnel energy bubble
  const grad = ctx.createRadialGradient(sx - radius * 0.22, cy - radius * 0.25, radius * 0.15, sx, cy, radius);
  grad.addColorStop(0, 'rgba(160, 250, 255, 0.04)');
  grad.addColorStop(0.68, 'rgba(72, 224, 255, 0.12)');
  grad.addColorStop(0.92, 'rgba(92, 244, 255, 0.36)');
  grad.addColorStop(1, 'rgba(180, 254, 255, 0.62)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // 2) Clipped subtle hexagonal honeycomb lattice!
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, cy, radius - 1.5, 0, Math.PI * 2);
  ctx.clip();
  const hexR = 11;
  const dx = hexR * 1.5;
  const dy = hexR * Math.sqrt(3);
  const driftY = (time * 16) % dy;
  ctx.strokeStyle = 'rgba(128, 246, 255, 0.24)';
  ctx.lineWidth = 1;
  for (let col = -3; col <= 3; col++) {
    for (let row = -3; row <= 3; row++) {
      const hx = sx + col * dx;
      const hy = cy + row * dy + (col % 2 !== 0 ? dy * 0.5 : 0) - driftY;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = hx + Math.cos(a) * hexR;
        const py = hy + Math.sin(a) * hexR;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3) Crisp rim + rotating energy scan arcs + glossy top highlight
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(110, 245, 255, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(sx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating bright energy segments
  ctx.strokeStyle = 'rgba(225, 254, 255, 0.88)';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  const a1 = time * 2.8;
  ctx.beginPath();
  ctx.arc(sx, cy, radius + 1, a1, a1 + 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(sx, cy, radius + 1, a1 + Math.PI, a1 + Math.PI + 0.85);
  ctx.stroke();

  // Glossy specular crescent
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, cy, radius - 6, -Math.PI * 0.82, -Math.PI * 0.42);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function renderOverdriveAuraVfx(ctx, sx, y, time) {
  const cy = y - 46;
  const pulse = 0.75 + 0.25 * Math.sin(time * 16);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft golden radial glow behind frog
  const g = ctx.createRadialGradient(sx, cy, 8, sx, cy, 56);
  g.addColorStop(0, `rgba(255, 240, 120, ${0.32 * pulse})`);
  g.addColorStop(0.55, `rgba(255, 178, 36, ${0.18 * pulse})`);
  g.addColorStop(1, 'rgba(255, 130, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  // Ground power ring
  ctx.strokeStyle = `rgba(255, 224, 72, ${0.65 * pulse})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(sx, y + 1, 34 + pulse * 6, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rising golden ki flame tongues
  for (let i = 0; i < 6; i++) {
    const p = ((time * 2.4 + i * 0.17) % 1);
    const fx = sx + Math.sin(i * 2.1 + time * 4) * 28;
    const fy = y - 6 - p * 84;
    const a = Math.sin(p * Math.PI) * 0.82;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(255, 244, 148, ${a})` : `rgba(255, 168, 36, ${a})`;
    ctx.lineWidth = 3.2 * (1 - p * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + Math.sin(time * 12 + i) * 6, fy - 12, fx, fy - 24);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderMidBossAuraVfx(ctx, sx, y, targetH, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 9);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Ground menace ring (instead of flat circle over character!)
  const g = ctx.createRadialGradient(sx, y, 6, sx, y, targetH * 0.54);
  g.addColorStop(0, `rgba(255, 180, 42, ${0.38 * pulse})`);
  g.addColorStop(0.65, `rgba(255, 86, 24, ${0.18 * pulse})`);
  g.addColorStop(1, 'rgba(255, 60, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sx, y + 2, targetH * 0.54, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotating tactical elite floor brackets
  ctx.strokeStyle = `rgba(255, 206, 68, ${0.72 * pulse})`;
  ctx.lineWidth = 2.2;
  for (let k = 0; k < 3; k++) {
    const a0 = time * 2.4 + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.ellipse(sx, y + 2, targetH * 0.42, 10, 0, a0, a0 + 1.1);
    ctx.stroke();
  }

  // Rising golden battle sparks behind mid-boss
  for (let i = 0; i < 5; i++) {
    const p = ((time * 1.5 + i * 0.2) % 1);
    const px = sx + Math.sin(i * 2.5 + time * 3) * (targetH * 0.34);
    const py = y - p * targetH * 0.95;
    ctx.fillStyle = `rgba(255, 224, 96, ${Math.sin(p * Math.PI) * 0.75})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderPickupGlowVfx(ctx, sx, py, kind, time) {
  const isCoin = kind === 'COIN';
  const r = isCoin ? 20 : 32;
  const colInner = kind === 'MEDKIT' ? 'rgba(130, 255, 165, 0.52)'
    : kind === 'SHIELD' ? 'rgba(110, 242, 255, 0.55)'
    : kind === 'OVERDRIVE' ? 'rgba(255, 210, 64, 0.62)'
    : 'rgba(255, 232, 102, 0.48)';
  const colOuter = kind === 'MEDKIT' ? 'rgba(60, 230, 120, 0)'
    : kind === 'SHIELD' ? 'rgba(60, 200, 255, 0)'
    : 'rgba(255, 196, 48, 0)';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.88 + 0.12 * Math.sin(time * 7 + sx * 0.05);
  const g = ctx.createRadialGradient(sx, py, 2, sx, py, r * pulse);
  g.addColorStop(0, colInner);
  g.addColorStop(0.55, colInner.replace(/0\.\d+\)/, '0.18)'));
  g.addColorStop(1, colOuter);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, py, r * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Subtle rotating 4-ray shimmer for non-coin items
  if (!isCoin) {
    ctx.translate(sx, py);
    ctx.rotate(time * 1.4 + sx * 0.01);
    ctx.fillStyle = 'rgba(255, 250, 195, 0.26)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(r * 0.92, 0);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderHoverThrusterVfx(ctx, sx, y, w, deckH, time, seed = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flicker = 0.8 + 0.2 * Math.sin(time * 24 + seed);
  for (const frac of [0.24, 0.76]) {
    const tx = sx + w * frac;
    const ty = y + deckH - 2;
    const flameH = 18 * flicker;

    // Soft plasma cone glow
    const g = ctx.createRadialGradient(tx, ty + 4, 1, tx, ty + 8, 22);
    g.addColorStop(0, 'rgba(220, 254, 255, 0.72)');
    g.addColorStop(0.45, 'rgba(72, 224, 255, 0.32)');
    g.addColorStop(1, 'rgba(40, 160, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tx, ty + 6, 22, 0, Math.PI * 2);
    ctx.fill();

    // Crisp tapered thruster jet
    ctx.fillStyle = 'rgba(130, 245, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(tx - 9, ty);
    ctx.quadraticCurveTo(tx, ty + flameH * 1.35, tx + 9, ty);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(tx - 4.5, ty);
    ctx.quadraticCurveTo(tx, ty + flameH * 0.78, tx + 4.5, ty);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function renderSonicCroakVfx(ctx, sx, cy, progress) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let ring = 0; ring < 3; ring++) {
    const rp = Math.max(0, progress - ring * 0.12);
    if (rp <= 0 || rp >= 1) continue;
    const rad = 28 + rp * (VIEW_WIDTH * 0.76);
    const alpha = (1 - rp) * (ring === 0 ? 0.92 : 0.55);

    ctx.strokeStyle = ring === 0 ? `rgba(196, 255, 118, ${alpha})` : `rgba(110, 248, 190, ${alpha})`;
    ctx.lineWidth = (1 - rp) * (ring === 0 ? 10 : 5) + 1.5;
    ctx.beginPath();
    ctx.arc(sx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Broken sonic arc accents
    ctx.strokeStyle = `rgba(255, 255, 220, ${alpha * 0.85})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([18, 22]);
    ctx.beginPath();
    ctx.arc(sx, cy, rad * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function renderChargeJumpVfx(ctx, sx, y, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 22);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Ground spring energy pool
  const g = ctx.createRadialGradient(sx, y - 4, 4, sx, y - 4, 42);
  g.addColorStop(0, `rgba(205, 255, 130, ${0.58 * pulse})`);
  g.addColorStop(0.6, `rgba(110, 240, 88, ${0.24 * pulse})`);
  g.addColorStop(1, 'rgba(80, 220, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(sx, y - 4, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Converging upward charge chevrons & sparks
  ctx.strokeStyle = `rgba(196, 255, 118, ${0.85 * pulse})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(sx, y - 4, 30 + pulse * 6, 8.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const p = ((time * 2.8 + i * 0.25) % 1);
    const px = sx + Math.cos(i * 1.6 + time * 5) * (24 * (1 - p * 0.4));
    const py = y - 6 - p * 54;
    ctx.fillStyle = `rgba(225, 255, 165, ${Math.sin(p * Math.PI) * 0.9})`;
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderDevourSuctionVfx(ctx, mx, my, facing, time) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const baseAng = facing >= 0 ? 0 : Math.PI;

  // Soft intake cone gradient
  const g = ctx.createRadialGradient(mx, my, 6, mx + facing * 16, my, 58);
  g.addColorStop(0, 'rgba(255, 232, 128, 0.52)');
  g.addColorStop(0.5, 'rgba(255, 118, 212, 0.26)');
  g.addColorStop(1, 'rgba(255, 92, 180, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.arc(mx, my, 58, baseAng - 0.72, baseAng + 0.72);
  ctx.closePath();
  ctx.fill();

  // Inward-rushing suction wind arcs
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const p = 1 - ((time * 3.4 + i * 0.25) % 1); // 1 -> 0 inward!
    const rad = 14 + p * 46;
    ctx.strokeStyle = `rgba(255, 236, 150, ${Math.sin(p * Math.PI) * 0.85})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(mx, my, rad, baseAng - 0.62, baseAng + 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

// ==================== 11. SPACE GRAVITY WELL ====================
export function renderGravityWellVfx(ctx, sx, wy, r, time, imgs = null) {
  const outerR = r * 0.68;
  ctx.save();

  // 1) Deep violet-cyan gravitational lensing aura
  const grad = ctx.createRadialGradient(sx, wy, 10, sx, wy, outerR);
  grad.addColorStop(0, 'rgba(18, 6, 44, 0.82)');
  grad.addColorStop(0.18, 'rgba(138, 66, 255, 0.54)');
  grad.addColorStop(0.48, 'rgba(72, 178, 255, 0.22)');
  grad.addColorStop(1, 'rgba(72, 178, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, wy, outerR, 0, Math.PI * 2);
  ctx.fill();

  // W6-ART W15: generated vortex frame (additive, slowly rotating), drawn over the dark aura
  // (drawn under it the aura's 0.82 dark core hid it); code particles below are kept
  const vtImg = vfx3Frame(imgs, 'vortex', Math.floor(time * 8) % 4);
  if (vtImg) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(sx, wy);
    ctx.rotate(time * 0.5);
    ctx.drawImage(vtImg, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
    ctx.drawImage(vtImg, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
    ctx.restore();
  }

  // 2) Rotating accretion spiral arms
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(sx, wy);
  for (let arm = 0; arm < 3; arm++) {
    const baseA = time * 1.45 + (arm * Math.PI * 2) / 3;
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const f = s / 18;
      const rad = 16 + f * (outerR * 0.68);
      const a = baseA + f * 2.5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = arm % 2 === 0 ? 'rgba(168, 120, 255, 0.42)' : 'rgba(100, 232, 255, 0.38)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 3) Inner event horizon ring & orbiting stardust motes
  ctx.strokeStyle = 'rgba(185, 240, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 17 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
  ctx.stroke();

  for (let m = 0; m < 8; m++) {
    const orbitR = 28 + (m % 4) * 24;
    const ang = time * (2.2 - (m % 4) * 0.35) + m * 1.1;
    ctx.fillStyle = m % 2 === 0 ? 'rgba(210, 248, 255, 0.8)' : 'rgba(220, 160, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * orbitR, Math.sin(ang) * orbitR, 1.8 + (m % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

// ==================== 12. STOMACH ACID, WATER CAUSTICS & BOSS CRACK VFX ====================
export function renderAcidPoolVfx(ctx, groundY, time, imgs = null) {
  ctx.save();
  const topY = groundY - 12;

  // 1) Soft rising toxic vapor mist above acid surface
  const mist = ctx.createLinearGradient(0, topY - 30, 0, topY + 8);
  mist.addColorStop(0, 'rgba(148, 255, 72, 0)');
  mist.addColorStop(0.65, 'rgba(132, 238, 64, 0.16)');
  mist.addColorStop(1, 'rgba(156, 255, 78, 0.34)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, topY - 30, VIEW_WIDTH, 38);

  // 2) Deep corrosive pool body with undulating organic crest
  const grad = ctx.createLinearGradient(0, topY, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#9ef038');
  grad.addColorStop(0.22, '#62ba26');
  grad.addColorStop(0.58, '#2d7a1c');
  grad.addColorStop(1, '#153d12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  for (let x = 0; x <= VIEW_WIDTH; x += 16) {
    const wy = topY + Math.sin(time * 5.2 + x * 0.036) * 4.2 + Math.cos(time * 3.1 - x * 0.022) * 2.2;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // 3) Submerged darker toxic currents & glowing bile streaks (breaks flat vertical gradient!)
  for (let band = 0; band < 3; band++) {
    const baseY = topY + 18 + band * 22;
    ctx.fillStyle = band % 2 === 0 ? 'rgba(20, 74, 16, 0.42)' : 'rgba(176, 255, 86, 0.22)';
    ctx.beginPath();
    for (let x = 0; x <= VIEW_WIDTH; x += 24) {
      const y = baseY + Math.sin(time * (2.6 + band * 0.7) + x * 0.025 + band * 2.1) * 4.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = VIEW_WIDTH; x >= 0; x -= 24) {
      const y = baseY + 9 + Math.cos(time * (2.1 + band * 0.6) + x * 0.03 + band) * 3.5;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 4) Crisp dark pixel-ink upper rim + bright chartreuse foam meniscus (matches Metal Slug outlines!)
  ctx.strokeStyle = '#1c4010';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 16) {
    const wy = topY + Math.sin(time * 5.2 + x * 0.036) * 4.2 + Math.cos(time * 3.1 - x * 0.022) * 2.2;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  ctx.strokeStyle = '#dcff7a';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // W6-ART W13: acid bubbling frames tiled along the pool surface
  const aImg = vfx3Frame(imgs, 'acid', Math.floor(time * 6) % 4);
  if (aImg) {
    for (let x = 0; x < VIEW_WIDTH; x += 128) ctx.drawImage(aImg, x, topY - 24, 128, 48);
    ctx.restore();
    return;
  }

  // 5) Chunky boiling acid blisters & sizzling surface froth domes
  for (let i = 0; i < 14; i++) {
    const seed = hash01(i * 19.3 + 4.1);
    const bx = ((i * 78 + time * (12 + seed * 14)) % (VIEW_WIDTH + 48)) - 24;
    const p = ((time * (0.95 + seed * 0.65) + seed) % 1);
    const surfY = topY + Math.sin(time * 5.2 + bx * 0.036) * 4.2;
    const by = surfY + 6 - p * 18;
    const br = (3.5 + seed * 4.5) * Math.sin(p * Math.PI);
    if (br < 1.2) continue;

    ctx.fillStyle = p < 0.75 ? 'rgba(182, 255, 92, 0.85)' : 'rgba(235, 255, 165, 0.55)';
    ctx.strokeStyle = '#204a12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp specular dot on each blister
    ctx.fillStyle = '#f8ffe0';
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, Math.max(1, br * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }

  // 6) Tiny upward sizzling acid droplets popping off surface
  for (let d = 0; d < 10; d++) {
    const seed = hash01(d * 31.7);
    const p = ((time * 1.45 + seed) % 1);
    const dx = ((d * 103 + seed * 60) % (VIEW_WIDTH - 40)) + 20;
    const dy = topY - 2 - Math.sin(p * Math.PI) * (16 + seed * 16);
    ctx.fillStyle = `rgba(210, 255, 118, ${(1 - p) * 0.85})`;
    ctx.beginPath();
    ctx.arc(dx, dy, 1.8 + (1 - p) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderWaterSurfaceVfx(ctx, wy, time, deepColor = 'rgba(18, 118, 148, 0.62)', topColor = 'rgba(42, 210, 224, 0.36)') {
  ctx.save();
  const grad = ctx.createLinearGradient(0, wy, 0, VIEW_HEIGHT);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, deepColor);
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const y = wy + Math.sin(time * 4.8 + x * 0.038) * 3.5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Subtle underwater caustic shimmer ribbons
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(165, 252, 255, 0.16)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 155 + time * 26) % (VIEW_WIDTH + 120)) - 60;
    ctx.beginPath();
    ctx.moveTo(cx, wy + 4);
    ctx.quadraticCurveTo(cx - 18 + Math.sin(time * 3 + i) * 14, wy + 42, cx - 34, VIEW_HEIGHT);
    ctx.stroke();
  }
  ctx.restore();

  // Dual-layer animated surface foam crest
  ctx.strokeStyle = 'rgba(198, 255, 255, 0.86)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const y = wy + Math.sin(time * 4.8 + x * 0.038) * 3.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const y = wy + 6 + Math.sin(time * 5.8 + x * 0.05 + 1.4) * 2.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

const WATER_PALETTES = {
  oasis: {
    backTop: [10, 112, 108], backBot: [6, 70, 84],
    frontTop: [60, 220, 190], frontBot: [20, 140, 140],
    glint: '210, 255, 245', caustic: '150, 255, 230', foam: '198, 255, 245',
  },
  river: {
    backTop: [18, 84, 138], backBot: [8, 44, 96],
    frontTop: [70, 160, 225], frontBot: [26, 90, 170],
    glint: '200, 235, 255', caustic: '140, 205, 255', foam: '205, 235, 255',
  },
};

function _waterPal(palette) {
  return typeof palette === 'string' ? (WATER_PALETTES[palette] || WATER_PALETTES.oasis) : (palette || WATER_PALETTES.oasis);
}

export function getWaterPaletteName(game) {
  return game && game.stage && game.stage.id === 'valley' ? 'river' : 'oasis';
}

function _waveY(wy, time, x) {
  return wy + Math.sin(time * 4.8 + x * 0.038) * 3.5;
}

// Back water layer: drawn behind entities. Mostly opaque body that tints the far backdrop.
export function renderWaterBackVfx(ctx, wy, time, palette = 'oasis') {
  const pal = _waterPal(palette);
  const [r1, g1, b1] = pal.backTop;
  const [r2, g2, b2] = pal.backBot;
  ctx.save();
  const grad = ctx.createLinearGradient(0, wy, 0, VIEW_HEIGHT);
  grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, 0.5)`);
  grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0.8)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  for (let x = 0; x <= VIEW_WIDTH; x += 24) ctx.lineTo(x, _waveY(wy, time, x));
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Horizontal glint bands just under the surface (depth cue)
  for (let i = 0; i < 5; i++) {
    const depth = 3 + i * 3;
    const bw = 90 + (i % 3) * 50;
    const cx = ((i * 211 + time * (14 + i * 4)) % (VIEW_WIDTH + bw * 2)) - bw;
    ctx.fillStyle = `rgba(${pal.glint}, ${0.16 - i * 0.02})`;
    ctx.fillRect(cx, wy + depth, bw, 2);
  }

  // Slow horizontal caustic patches
  ctx.globalCompositeOperation = 'lighter';
  const maxD = Math.max(20, VIEW_HEIGHT - wy - 10);
  for (let i = 0; i < 6; i++) {
    const bw = 70 + (i % 3) * 40;
    const cx = ((i * 173 + time * (9 + (i % 3) * 4)) % (VIEW_WIDTH + bw * 2)) - bw;
    const cy = wy + 22 + ((i * 37) % maxD) * 0.8 + Math.sin(time * 0.9 + i) * 4;
    ctx.fillStyle = `rgba(${pal.caustic}, ${0.07 + 0.03 * Math.sin(time * 1.6 + i * 1.7)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, bw, 5 + (i % 2) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Front water layer: drawn after entities. Light tint, surface waves, wading ripples & wake.
export function renderWaterFrontVfx(ctx, game, wy, time, palette = 'oasis') {
  const pal = _waterPal(palette);
  const [r1, g1, b1] = pal.frontTop;
  const [r2, g2, b2] = pal.frontBot;
  ctx.save();
  const grad = ctx.createLinearGradient(0, wy, 0, VIEW_HEIGHT);
  grad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, 0.12)`);
  grad.addColorStop(1, `rgba(${r2}, ${g2}, ${b2}, 0.28)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_HEIGHT);
  for (let x = 0; x <= VIEW_WIDTH; x += 24) ctx.lineTo(x, _waveY(wy, time, x));
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Dual-layer surface crest
  ctx.strokeStyle = `rgba(${pal.foam}, 0.86)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const y = _waveY(wy, time, x);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const y = wy + 6 + Math.sin(time * 5.8 + x * 0.05 + 1.4) * 2.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Wading ripples + wake
  const camX = game.camX || 0;
  const waders = [];
  const p = game.player;
  const inVehicle = game.slug && game.slug.active && game.slug.occupied;
  if (p && !inVehicle) waders.push(p);
  if (Array.isArray(game.enemies)) for (const e of game.enemies) waders.push(e);
  if (game.boss && game.boss.active && !game.boss.dead) waders.push(game.boss);

  for (let i = 0; i < waders.length; i++) {
    const e = waders[i];
    if (!(e.y > wy && e.y - 92 < wy)) continue;
    const sx = e.x - camX;
    if (sx < -80 || sx > VIEW_WIDTH + 80) continue;
    for (let k = 0; k < 2; k++) {
      const ph = (time * 0.9 + k * 0.5 + i * 0.13) % 1;
      const rx = 20 + ph * 10;
      ctx.strokeStyle = `rgba(${pal.foam}, ${0.7 * (1 - ph)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(sx, wy + 2, rx, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const vx = e.vx || 0;
    if (Math.abs(vx) > 40) {
      const dir = vx > 0 ? -1 : 1; // trail behind
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const ph = (time * 2.2 + k / 3) % 1;
        const ox = sx + dir * (10 + ph * 34);
        const lift = Math.sin(ph * Math.PI) * (7 + k * 2);
        ctx.globalAlpha = 1 - ph;
        ctx.beginPath();
        ctx.arc(ox, wy + 2, 6 + k * 2, Math.PI * 1.1, Math.PI * 1.9);
        ctx.moveTo(ox + dir * 4, wy + 2);
        ctx.lineTo(ox + dir * 6, wy + 2 - lift);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

export function renderBossCrackedVfx(ctx, sx, by, crackedTimer, time) {
  ctx.save();
  // Orbiting 3D-style dizzy stars above Boss head
  const haloY = by - 208;
  ctx.strokeStyle = 'rgba(255, 232, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, haloY, 64, 15, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = time * 5.2 + (i * Math.PI) / 2;
    const starX = sx + Math.cos(a) * 64;
    const starY = haloY + Math.sin(a) * 15;
    const depth = 0.72 + 0.28 * Math.sin(a);
    drawStarFlare(ctx, starX, starY, 11 * depth, 4 * depth, '#fff9b0', 'rgba(255, 200, 48, 0.8)', 0.95, time * 4 + i);
  }

  // Shattered golden vulnerability arcs around Boss core
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 233, 77, 0.62)';
  ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    const a0 = -time * 2.2 + (k * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(sx, by - 120, 102 + Math.sin(time * 16) * 4, a0, a0 + 0.8);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';

  ctx.font = '900 18px "Microsoft YaHei", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1c0e00';
  const label = `破防眩晕 ${crackedTimer.toFixed(1)}s · 伤害×2`;
  ctx.strokeText(label, sx, by - 238);
  ctx.fillStyle = '#ffe94d';
  ctx.fillText(label, sx, by - 238);
  ctx.restore();
}

export function renderWeakpointCoreVfx(ctx, sx, y, colorMain, colorBright, radius, time, coreImg = null) {
  const pulse = 0.82 + 0.18 * Math.sin(time * 12);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(sx, y, 2, sx, y, radius * 1.65);
  g.addColorStop(0, colorBright);
  g.addColorStop(0.45, colorMain);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, y, radius * 1.65, 0, Math.PI * 2);
  ctx.fill();

  // Rotating target brackets inviting tongue grapple
  ctx.strokeStyle = colorBright;
  ctx.lineWidth = 2.5;
  for (let k = 0; k < 3; k++) {
    const a = time * 3.2 + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(sx, y, radius * 1.05 * pulse, a, a + 1.05);
    ctx.stroke();
  }
  ctx.restore();

  // Solid metallic core housing (sprite when available, code-drawn fallback otherwise)
  if (coreImg && coreImg.complete && coreImg.naturalWidth) {
    const d = radius * 2 * (0.96 + 0.06 * Math.sin(time * 12));
    ctx.save();
    ctx.drawImage(coreImg, sx - d / 2, y - d / 2, d, d);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = colorMain;
  ctx.strokeStyle = '#121824';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, y, radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx - radius * 0.18, y - radius * 0.18, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ==================== 12. SKY FREEFALL ATMOSPHERE (Non-Repeating Multi-Depth Parallax) ====================

function _drawPainterlyCumulus(ctx, cx, cy, baseW, baseH, seed, alpha, warmTint = 1.0, imgs = null) {
  const cImg = vfx3Frame(imgs, 'cloud', ((Math.floor(Math.abs(seed)) % 3) + 3) % 3);
  if (cImg) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(cImg, cx - baseW / 2, cy - baseH / 2, baseW, baseH);
    ctx.restore();
    return;
  }
  const lobeCount = 5 + Math.floor(hash01(seed * 3.17) * 5); // 5..9 asymmetric lobes
  const lobes = [];
  const flip = hash01(seed * 9.41) > 0.5 ? 1 : -1;

  // Build organic billowy cloud profile (wider flat-ish base + asymmetric towering crowns)
  for (let i = 0; i < lobeCount; i++) {
    const t = lobeCount > 1 ? (i / (lobeCount - 1)) - 0.5 : 0; // -0.5 .. +0.5
    const arch = Math.cos(t * Math.PI); // taller near center, tapered at wings
    const jx = (hash01(seed * 13.7 + i * 5.3) - 0.5) * baseW * 0.18;
    const jy = (hash01(seed * 19.1 + i * 7.9) - 0.5) * baseH * 0.26;
    const ox = (t * baseW * 0.88 + jx) * flip;
    const oy = -arch * baseH * 0.34 + jy + (Math.abs(t) * baseH * 0.18);
    const r = baseH * (0.34 + arch * 0.26 + hash01(seed * 23.3 + i * 11.1) * 0.20);
    lobes.push({ x: cx + ox, y: cy + oy, r, arch });
  }
  // Extra crown peak on the sunlit side for classic Ghibli/Metal Slug cumulus silhouette
  const crownX = cx + (hash01(seed * 31.3) - 0.5) * baseW * 0.34;
  const crownY = cy - baseH * (0.38 + hash01(seed * 37.9) * 0.18);
  const crownR = baseH * (0.42 + hash01(seed * 41.1) * 0.16);
  lobes.push({ x: crownX, y: crownY, r: crownR, arch: 1.0 });

  ctx.save();

  // Pass 1: Cool lavender-slate underside shadow (matches bg_s7_freefall_far.jpg shadow palette)
  for (let i = 0; i < lobes.length; i++) {
    const lb = lobes[i];
    const sx = lb.x + lb.r * 0.16;
    const sy = lb.y + lb.r * 0.26;
    const sr = lb.r * 1.08;
    const g = ctx.createRadialGradient(sx, sy, sr * 0.08, sx, sy, sr);
    g.addColorStop(0, `rgba(92, 118, 170, ${alpha * 0.62})`);
    g.addColorStop(0.58, `rgba(116, 142, 192, ${alpha * 0.30})`);
    g.addColorStop(1, 'rgba(116, 142, 192, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 2: Warm creamy cumulus body
  for (let i = 0; i < lobes.length; i++) {
    const lb = lobes[i];
    const g = ctx.createRadialGradient(
      lb.x - lb.r * 0.18,
      lb.y - lb.r * 0.24,
      lb.r * 0.06,
      lb.x,
      lb.y,
      lb.r
    );
    const rHi = Math.round(255);
    const gHi = Math.round(248 + (1 - warmTint) * 5);
    const bHi = Math.round(228 + (1 - warmTint) * 20);
    g.addColorStop(0, `rgba(${rHi}, ${gHi}, ${bHi}, ${alpha * 0.92})`);
    g.addColorStop(0.55, `rgba(244, 236, 224, ${alpha * 0.66})`);
    g.addColorStop(0.84, `rgba(196, 214, 240, ${alpha * 0.24})`);
    g.addColorStop(1, 'rgba(196, 214, 240, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 3: Sunlit golden-cream top-left highlight crown
  for (let i = 0; i < lobes.length; i++) {
    const lb = lobes[i];
    if (lb.arch < 0.35 && i % 2 === 1) continue;
    const hx = lb.x - lb.r * 0.24;
    const hy = lb.y - lb.r * 0.30;
    const hr = lb.r * 0.68;
    const g = ctx.createRadialGradient(hx, hy, hr * 0.05, hx, hy, hr);
    g.addColorStop(0, `rgba(255, 250, 218, ${alpha * 0.84 * warmTint})`);
    g.addColorStop(0.5, `rgba(255, 224, 158, ${alpha * 0.34 * warmTint})`);
    g.addColorStop(1, 'rgba(255, 224, 158, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function _drawDistantSkyShip(ctx, x, y, scale, facing, variant, alpha, shipImg = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.globalAlpha = alpha;

  // W6-ART: generated distant airship sprite (192x96 drawn at 96x48 before scale); code shapes below are fallback
  if (shipImg) {
    const w = variant === 1 ? 108 : variant === 2 ? 80 : 96;
    ctx.drawImage(shipImg, -w / 2, -w / 4, w, w / 2);
    ctx.restore();
    return;
  }

  const hullColor = '#4a6e9e';
  const rimColor = '#ffe4a8';

  if (variant === 0) {
    // Sleek patrol zeppelin
    ctx.fillStyle = hullColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fins
    ctx.beginPath();
    ctx.moveTo(-28, -6); ctx.lineTo(-42, -16); ctx.lineTo(-34, -2);
    ctx.moveTo(-28, 6); ctx.lineTo(-42, 15); ctx.lineTo(-34, 2);
    ctx.fill();
    // Gondola underneath
    ctx.fillRect(-10, 11, 22, 6);
    // Sunlit upper ridge
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(2, -3, 30, 6.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else if (variant === 1) {
    // Distant sky cruiser with bridge towers
    ctx.fillStyle = hullColor;
    ctx.beginPath();
    ctx.moveTo(-44, 2); ctx.lineTo(-34, -7); ctx.lineTo(28, -7);
    ctx.lineTo(44, 0); ctx.lineTo(32, 9); ctx.lineTo(-36, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-14, -18, 16, 12);
    ctx.fillRect(6, -14, 10, 8);
    ctx.fillRect(-6, -24, 2.5, 8);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-34, -7); ctx.lineTo(28, -7);
    ctx.stroke();
  } else {
    // Small escort gunship silhouette
    ctx.fillStyle = hullColor;
    ctx.beginPath();
    ctx.moveTo(-20, 0); ctx.lineTo(-6, -7); ctx.lineTo(18, -3);
    ctx.lineTo(22, 2); ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-18, -11, 6, 8);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -7); ctx.lineTo(18, -3);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderSkyFreefallBg(ctx, bgImg, opts = {}, imgs = null) {
  const time = opts.time || 0;
  const scroll = typeof opts.scroll === 'number' ? opts.scroll : time;
  const progress = Math.max(0, Math.min(1, opts.progress || 0));
  const camX = opts.camX || 0;
  const freefallFromX = opts.freefallFromX || 6000;
  const playerY = typeof opts.playerY === 'number' ? opts.playerY : 220;

  ctx.save();

  // 1) Base sky gradient fallback (always rich sunlit azure -> golden cloud haze)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  skyGrad.addColorStop(0, '#0a4fa8');
  skyGrad.addColorStop(0.52, '#2d8be0');
  skyGrad.addColorStop(0.84, '#8bc8ee');
  skyGrad.addColorStop(1, '#f4d9a6');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // 2) Panoramic right-side-up altitude-descent vista (ZERO vertical tiling, ZERO mirror flipping!)
  if (bgImg) {
    // Smooth zoom from 1.08x (high stratosphere) -> 1.42x (approaching cloud sea & sky fortress)
    const zoom = 1.08 + progress * 0.34;
    const drawW = VIEW_WIDTH * zoom;
    const drawH = VIEW_HEIGHT * zoom;
    const maxShiftX = Math.max(0, (drawW - VIEW_WIDTH) * 0.5);
    const maxShiftY = Math.max(0, drawH - VIEW_HEIGHT);

    // Subtle horizontal parallax clamped safely inside overscan
    const rawShiftX = (camX - freefallFromX) * 0.032;
    const shiftX = Math.max(-maxShiftX, Math.min(maxShiftX, rawShiftX));
    const drawX = (VIEW_WIDTH - drawW) * 0.5 - shiftX;

    // Smooth vertical altitude sweep: starts looking higher in the blue sky, pans smoothly down toward the golden cloud sea
    const panFrac = 0.14 + progress * 0.56;
    const playerVertParallax = ((playerY - 220) / 150) * 10;
    const drawY = -Math.max(0, Math.min(maxShiftY, maxShiftY * panFrac + playerVertParallax));

    ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
  }

  // 3) Stratospheric altitude atmosphere shift (cool zenith blue early -> warm sunlit golden haze late)
  const topTintAlpha = (1 - progress) * 0.24;
  if (topTintAlpha > 0.01) {
    const topGrad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT * 0.52);
    topGrad.addColorStop(0, `rgba(8, 52, 138, ${topTintAlpha})`);
    topGrad.addColorStop(1, 'rgba(8, 52, 138, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT * 0.52);
  }
  const botWarmAlpha = 0.08 + progress * 0.22;
  const botGrad = ctx.createLinearGradient(0, VIEW_HEIGHT * 0.55, 0, VIEW_HEIGHT);
  botGrad.addColorStop(0, 'rgba(255, 224, 152, 0)');
  botGrad.addColorStop(1, `rgba(255, 220, 148, ${botWarmAlpha})`);
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, VIEW_HEIGHT * 0.55, VIEW_WIDTH, VIEW_HEIGHT * 0.45);

  // 4) Soft animated diagonal crepuscular sunbeams (harmonizing with bg_s7_freefall_far.jpg light angle)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let r = 0; r < 4; r++) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 0.85 + r * 1.9);
    const sway = Math.sin(time * 0.42 + r * 1.3) * 26;
    const bx = VIEW_WIDTH * (0.34 + r * 0.11) + sway;
    const rayW = 54 + r * 16;
    const rayGrad = ctx.createLinearGradient(bx, 0, bx + 180, VIEW_HEIGHT);
    rayGrad.addColorStop(0, `rgba(255, 246, 206, ${0.075 * pulse})`);
    rayGrad.addColorStop(0.55, `rgba(255, 230, 168, ${0.045 * pulse})`);
    rayGrad.addColorStop(1, 'rgba(255, 220, 145, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(bx - rayW * 0.35, 0);
    ctx.lineTo(bx + rayW * 0.35, 0);
    ctx.lineTo(bx + 215 + rayW * 0.9, VIEW_HEIGHT);
    ctx.lineTo(bx + 215 - rayW * 0.65, VIEW_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 5) Distant rising airship silhouettes & sparse far-sky flak puffs (monotonically seeded — never repeats!)
  const shipSpeed = 72;
  const shipStride = 320;
  const shipTravel = scroll * shipSpeed;
  const firstShipSlot = Math.floor((shipTravel - 80) / shipStride);
  const lastShipSlot = Math.floor((shipTravel + VIEW_HEIGHT + 100) / shipStride);
  for (let slot = firstShipSlot; slot <= lastShipSlot; slot++) {
    if (hash01(slot * 17.3 + 4.1) < 0.36) continue; // organic spacing
    const sy = (slot * shipStride - shipTravel) + hash01(slot * 29.7) * 90;
    const baseX = 95 + hash01(slot * 43.1 + 1.9) * (VIEW_WIDTH - 190);
    const facing = hash01(slot * 11.9) > 0.5 ? 1 : -1;
    const driftX = ((scroll * 16 * facing) + hash01(slot * 7.3) * 40) % 120;
    const sc = 0.55 + hash01(slot * 53.7) * 0.65;
    const variant = Math.floor(hash01(slot * 61.3) * 3) % 3;
    _drawDistantSkyShip(ctx, baseX + driftX * 0.4, sy, sc, facing, variant, 0.30 + sc * 0.14, opts.shipImg || null);
  }

  // Sparse far-distance flak smoke puffs blooming in the sky
  const flakSpeed = 105;
  const flakStride = 270;
  const flakTravel = scroll * flakSpeed;
  const firstFlak = Math.floor((flakTravel - 60) / flakStride);
  const lastFlak = Math.floor((flakTravel + VIEW_HEIGHT + 80) / flakStride);
  for (let slot = firstFlak; slot <= lastFlak; slot++) {
    if (hash01(slot * 21.7 + 9.2) < 0.52) continue;
    const fy = slot * flakStride - flakTravel + hash01(slot * 33.1) * 80;
    const fx = 110 + hash01(slot * 47.9) * (VIEW_WIDTH - 220);
    const fr = 16 + hash01(slot * 59.3) * 18;
    const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, fr);
    fg.addColorStop(0, 'rgba(92, 104, 128, 0.28)');
    fg.addColorStop(0.55, 'rgba(130, 146, 174, 0.14)');
    fg.addColorStop(1, 'rgba(130, 146, 174, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6) Tier A: Far-mid painterly cumulus cloud banks rising upward (unique seed per monotonic slot -> ZERO repetition!)
  const farCloudSpeed = 152;
  const farCloudStride = 250;
  const farTravel = scroll * farCloudSpeed;
  for (let lane = 0; lane < 2; lane++) {
    const laneOff = lane * 125;
    const s0 = Math.floor((farTravel + laneOff - 140) / farCloudStride);
    const s1 = Math.floor((farTravel + laneOff + VIEW_HEIGHT + 160) / farCloudStride);
    for (let slot = s0; slot <= s1; slot++) {
      const seed = slot * 19.7 + lane * 137.3 + 5.1;
      if (hash01(seed * 2.3) < 0.24) continue;
      const cy = slot * farCloudStride - (farTravel + laneOff) + (hash01(seed * 4.7) - 0.5) * 65;
      // Spread across left / center / right organically without crowding center
      const xBand = hash01(seed * 7.9);
      const cx = lane === 0
        ? (xBand * VIEW_WIDTH * 0.46 + 10)
        : (VIEW_WIDTH * 0.54 + xBand * VIEW_WIDTH * 0.44);
      const bw = 145 + hash01(seed * 11.3) * 130;
      const bh = 46 + hash01(seed * 15.1) * 40;
      const alpha = 0.24 + hash01(seed * 17.9) * 0.16;
      _drawPainterlyCumulus(ctx, cx, cy, bw, bh, seed, alpha, 0.85 + progress * 0.15, imgs);
    }
  }

  // 7) Tier B: Mid-near flanking cumulus towers rushing upward along left & right edges (organic cloud canyon!)
  const nearCloudSpeed = 310;
  const nearCloudStride = 225;
  const nearTravel = scroll * nearCloudSpeed;
  for (let side = 0; side < 2; side++) {
    const sideOff = side * 112;
    const s0 = Math.floor((nearTravel + sideOff - 160) / nearCloudStride);
    const s1 = Math.floor((nearTravel + sideOff + VIEW_HEIGHT + 190) / nearCloudStride);
    for (let slot = s0; slot <= s1; slot++) {
      const seed = slot * 29.3 + side * 263.7 + 11.7;
      const cy = slot * nearCloudStride - (nearTravel + sideOff) + (hash01(seed * 5.9) - 0.5) * 55;
      const edgeJitter = hash01(seed * 8.3) * 95;
      const cx = side === 0 ? (-42 + edgeJitter) : (VIEW_WIDTH + 42 - edgeJitter);
      const bw = 165 + hash01(seed * 12.7) * 115;
      const bh = 62 + hash01(seed * 16.3) * 46;
      const alpha = 0.42 + hash01(seed * 21.1) * 0.18;
      _drawPainterlyCumulus(ctx, cx, cy, bw, bh, seed, alpha, 1.0, imgs);
    }
  }

  // Sparse airy mid-sky cumulus wisps passing through center combat zone (low alpha for spotless readability)
  const wispSpeed = 240;
  const wispStride = 360;
  const wispTravel = scroll * wispSpeed;
  const w0 = Math.floor((wispTravel - 110) / wispStride);
  const w1 = Math.floor((wispTravel + VIEW_HEIGHT + 130) / wispStride);
  for (let slot = w0; slot <= w1; slot++) {
    const seed = slot * 41.3 + 77.9;
    if (hash01(seed * 3.1) < 0.35) continue;
    const cy = slot * wispStride - wispTravel + (hash01(seed * 6.7) - 0.5) * 80;
    const cx = 230 + hash01(seed * 10.9) * (VIEW_WIDTH - 460);
    const bw = 110 + hash01(seed * 14.3) * 85;
    const bh = 32 + hash01(seed * 18.7) * 24;
    _drawPainterlyCumulus(ctx, cx, cy, bw, bh, seed, 0.20 + hash01(seed * 23.9) * 0.12, 0.92, imgs);
  }

  ctx.restore();
}

export function renderSkyFreefallFg(ctx, opts = {}) {
  const scroll = typeof opts.scroll === 'number' ? opts.scroll : (opts.time || 0);
  const progress = Math.max(0, Math.min(1, opts.progress || 0));
  const diving = Boolean(opts.diving);
  const gliding = Boolean(opts.gliding);

  ctx.save();

  // 1) High-speed foreground mist puffs whipping along extreme left/right periphery (depth-of-field rush)
  const fgSpeed = 610;
  const fgStride = 285;
  const fgTravel = scroll * fgSpeed;
  for (let side = 0; side < 2; side++) {
    const off = side * 142;
    const s0 = Math.floor((fgTravel + off - 120) / fgStride);
    const s1 = Math.floor((fgTravel + off + VIEW_HEIGHT + 140) / fgStride);
    for (let slot = s0; slot <= s1; slot++) {
      const seed = slot * 53.1 + side * 419.3;
      if (hash01(seed * 2.9) < 0.30) continue;
      const cy = slot * fgStride - (fgTravel + off);
      const inset = hash01(seed * 7.1) * 76;
      const cx = side === 0 ? (-18 + inset) : (VIEW_WIDTH + 18 - inset);
      const rx = 56 + hash01(seed * 11.7) * 52;
      const ry = 88 + hash01(seed * 15.9) * 68;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, ry);
      g.addColorStop(0, 'rgba(255, 253, 246, 0.24)');
      g.addColorStop(0.55, 'rgba(232, 246, 255, 0.11)');
      g.addColorStop(1, 'rgba(232, 246, 255, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx / ry, 1);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, ry, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 2) Tapered aerodynamic slipstream streaks (biassed toward screen edges, intensifies on dive!)
  const streakCount = diving ? 26 : (gliding ? 12 : 18);
  for (let i = 0; i < streakCount; i++) {
    const h1 = hash01(i * 19.7 + 3.1);
    const h2 = hash01(i * 31.3 + 8.7);
    const speed = (680 + h1 * 480) * (diving ? 1.32 : (gliding ? 0.68 : 1.0));
    const len = (48 + h2 * 86) * (diving ? 1.28 : (gliding ? 0.72 : 1.0));
    // Place ~70% of streaks near outer flanks so central combat lane stays clean
    let lx;
    if (i % 3 === 0) {
      lx = 18 + h1 * 185;
    } else if (i % 3 === 1) {
      lx = VIEW_WIDTH - 18 - h1 * 185;
    } else {
      lx = 210 + h1 * (VIEW_WIDTH - 420);
    }
    const travel = scroll * speed + h2 * (VIEW_HEIGHT + 240);
    const cycle = VIEW_HEIGHT + len + 120;
    const ly = VIEW_HEIGHT + 60 - (travel % cycle);

    const isOuter = lx < 210 || lx > VIEW_WIDTH - 210;
    const alpha = (isOuter ? 0.36 : 0.18) * (diving ? 1.25 : (gliding ? 0.72 : 1.0));
    const sg = ctx.createLinearGradient(lx, ly, lx, ly + len);
    if (diving && isOuter) {
      sg.addColorStop(0, 'rgba(255, 245, 190, 0)');
      sg.addColorStop(0.28, `rgba(255, 248, 210, ${Math.min(0.62, alpha)})`);
      sg.addColorStop(1, 'rgba(255, 210, 120, 0)');
    } else {
      sg.addColorStop(0, 'rgba(235, 250, 255, 0)');
      sg.addColorStop(0.28, `rgba(238, 252, 255, ${Math.min(0.48, alpha)})`);
      sg.addColorStop(1, 'rgba(200, 238, 255, 0)');
    }
    ctx.strokeStyle = sg;
    ctx.lineWidth = isOuter ? (diving ? 2.4 : 1.8) : 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx, ly + len);
    ctx.stroke();
  }

  // 3) Final cloud-break approach mist in last ~2.2 seconds before landing on flagship deck
  if (progress > 0.88) {
    const p = (progress - 0.88) / 0.12; // 0..1
    const deckMist = ctx.createLinearGradient(0, VIEW_HEIGHT * (1 - p * 0.42), 0, VIEW_HEIGHT);
    deckMist.addColorStop(0, 'rgba(255, 248, 232, 0)');
    deckMist.addColorStop(1, `rgba(255, 248, 232, ${p * 0.45})`);
    ctx.fillStyle = deckMist;
    ctx.fillRect(0, VIEW_HEIGHT * 0.52, VIEW_WIDTH, VIEW_HEIGHT * 0.48);
  }

  ctx.restore();
}

// ==================== 13. PANORAMIC NON-MIRRORED SET-PIECE BACKDROP & RAPIDS/MINE/STORM VFX ====================

// Renders a full-frame scenic backdrop with smooth overscan pan (ZERO horizontal/vertical mirroring or tiling!)
export function renderPanoramicBackdrop(ctx, img, progress = 0.5, opts = {}) {
  if (!img) return;
  const p = Math.max(0, Math.min(1, progress));
  const overscanX = Math.max(1.02, opts.overscanX ?? 1.28);
  const overscanY = Math.max(1.0, opts.overscanY ?? 1.04);
  const bobY = opts.bobY || 0;
  const alpha = opts.alpha ?? 1;
  const rotateRad = opts.rotateRad || 0;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  if (alpha < 1) ctx.globalAlpha = alpha;

  if (Math.abs(rotateRad) > 0.0005) {
    // Guarantee mathematically that rotated rectangle covers 100% of VIEW_WIDTH x VIEW_HEIGHT (zero clipped edges!)
    const c = Math.abs(Math.cos(rotateRad));
    const s = Math.abs(Math.sin(rotateRad));
    const needW = VIEW_WIDTH * c + VIEW_HEIGHT * s;
    const needH = VIEW_WIDTH * s + VIEW_HEIGHT * c;
    const minCover = Math.max(needW / VIEW_WIDTH, needH / VIEW_HEIGHT) * 1.03;
    const scaleX = Math.max(overscanX, minCover);
    const scaleY = Math.max(overscanY, minCover);
    const drawW = VIEW_WIDTH * scaleX;
    const drawH = VIEW_HEIGHT * scaleY;
    const panBudgetX = Math.max(0, (drawW - needW) * 0.85);
    const panX = (0.5 - p) * panBudgetX;

    ctx.translate(VIEW_WIDTH * 0.5, VIEW_HEIGHT * 0.5);
    ctx.rotate(rotateRad);
    ctx.drawImage(img, -drawW * 0.5 + panX, -drawH * 0.5 + bobY, drawW, drawH);
  } else {
    const drawW = VIEW_WIDTH * overscanX;
    const drawH = VIEW_HEIGHT * overscanY;
    const maxPanX = Math.max(0, drawW - VIEW_WIDTH);
    const maxPanY = Math.max(0, drawH - VIEW_HEIGHT);
    const dx = -Math.round(p * maxPanX);
    const dy = -Math.max(0, Math.min(maxPanY, maxPanY * 0.5 - bobY));
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  ctx.restore();
}

// High-speed non-repeating river rapids foam, drifting lotus pads & sunlit spray for Oasis Lily Raft
export function renderOasisRaftRapidsVfx(ctx, scrollDist, time, imgs = null) {
  ctx.save();
  const waterTop = 376;

  // 1) Fast turquoise current streaks sweeping leftward (monotonically seeded per slot -> zero loop!)
  const stride = 145;
  const travel = scrollDist * 1.45;
  const s0 = Math.floor((travel - 120) / stride);
  const s1 = Math.floor((travel + VIEW_WIDTH + 140) / stride);
  for (let slot = s0; slot <= s1; slot++) {
    const seed = slot * 17.3 + 4.9;
    const sx = slot * stride - travel + (hash01(seed * 3.1) - 0.5) * 45;
    const sy = waterTop + 12 + hash01(seed * 7.7) * (VIEW_HEIGHT - waterTop - 22);
    const len = 48 + hash01(seed * 11.3) * 86;
    const alpha = 0.24 + hash01(seed * 15.9) * 0.26;
    const g = ctx.createLinearGradient(sx, sy, sx + len, sy);
    g.addColorStop(0, 'rgba(225, 255, 248, 0)');
    g.addColorStop(0.3, `rgba(235, 255, 252, ${alpha})`);
    g.addColorStop(1, 'rgba(180, 244, 236, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2 + hash01(seed * 19.7) * 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy + Math.sin(time * 5 + slot) * 2.5);
    ctx.stroke();
  }

  // 2) Drifting small decorative lily leaves & lotus buds sweeping down the rapids
  const miniLily = imgs?.art3_mini_lily;
  const leafStride = 230;
  const leafTravel = scrollDist * 1.15;
  const l0 = Math.floor((leafTravel - 80) / leafStride);
  const l1 = Math.floor((leafTravel + VIEW_WIDTH + 90) / leafStride);
  for (let slot = l0; slot <= l1; slot++) {
    const seed = slot * 29.1 + 13.7;
    if (hash01(seed * 2.3) < 0.32) continue;
    const lx = slot * leafStride - leafTravel;
    const ly = waterTop + 26 + hash01(seed * 8.9) * 82 + Math.sin(time * 4.2 + slot) * 3;
    if (miniLily) {
      const lw = 34 + hash01(seed * 12.1) * 22;
      const lh = lw * (miniLily.height / miniLily.width);
      ctx.drawImage(miniLily, lx - lw / 2, ly - lh / 2, lw, lh);
    } else {
      const rx = 14 + hash01(seed * 12.1) * 14;
      const ry = rx * 0.36;
      ctx.fillStyle = 'rgba(46, 152, 82, 0.58)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, 0, 0.25, Math.PI * 1.85);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.fill();
      if (hash01(seed * 16.7) > 0.6) {
        ctx.fillStyle = 'rgba(255, 196, 224, 0.72)';
        ctx.beginPath();
        ctx.arc(lx - 2, ly - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3) Subtle sparkling waterfall spray mist floating leftward across upper canyon
  for (let i = 0; i < 14; i++) {
    const h1 = hash01(i * 23.3 + 5.1);
    const h2 = hash01(i * 37.9 + 9.7);
    const px = VIEW_WIDTH + 40 - ((scrollDist * (0.55 + h1 * 0.45) + h2 * 1100) % (VIEW_WIDTH + 80));
    const py = 120 + h1 * 270 + Math.sin(time * 3 + i) * 8;
    const r = 1.6 + h2 * 2.4;
    ctx.fillStyle = `rgba(235, 252, 255, ${0.22 + h2 * 0.25})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// High-speed non-repeating mine timber posts, flickering lanterns & cave speed streaks for Cave Minecart
export function renderMinecartSpeedVfx(ctx, camX, time, imgs = null) {
  ctx.save();

  // 1) Passing mine tunnel timber beams & warm hanging lantern halos (monotonically seeded!)
  const postImg = imgs?.art3_mine_post;
  const beamStride = 340;
  const travel = camX * 0.92;
  const b0 = Math.floor((travel - 90) / beamStride);
  const b1 = Math.floor((travel + VIEW_WIDTH + 110) / beamStride);
  for (let slot = b0; slot <= b1; slot++) {
    const seed = slot * 21.7 + 3.3;
    const bx = slot * beamStride - travel + (hash01(seed * 4.1) - 0.5) * 44;
    if (postImg) {
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.drawImage(postImg, bx - 22, 60, 128, VIEW_HEIGHT - 60);
      ctx.restore();
    } else {
      // Vertical timber post silhouette (subtle translucent depth so gameplay stays crisp)
      ctx.fillStyle = 'rgba(22, 13, 8, 0.34)';
      ctx.fillRect(bx - 12, 0, 24, VIEW_HEIGHT);
      ctx.fillStyle = 'rgba(54, 34, 18, 0.26)';
      ctx.fillRect(bx - 8, 0, 6, VIEW_HEIGHT);
    }

    // Warm flickering mine lantern halo hung on alternate beams
    if (hash01(seed * 9.3) > 0.35) {
      const lx = postImg ? bx + 54 : bx + 14;
      const ly = postImg ? 165 : (112 + hash01(seed * 13.7) * 56);
      const flicker = 0.85 + 0.15 * Math.sin(time * 13 + slot * 4.1);
      const rad = (postImg ? 62 : 68) * flicker;
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, rad);
      lg.addColorStop(0, `rgba(255, 224, 132, ${(postImg ? 0.46 : 0.58) * flicker})`);
      lg.addColorStop(0.45, `rgba(255, 164, 62, ${(postImg ? 0.18 : 0.24) * flicker})`);
      lg.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
      if (!postImg) {
        ctx.fillStyle = '#ffe999';
        ctx.fillRect(bx + 11, ly - 4, 6, 8);
      }
    }
  }

  // 2) Subtle horizontal cavern speed dust streaks
  for (let i = 0; i < 14; i++) {
    const h1 = hash01(i * 19.1 + 7.3);
    const h2 = hash01(i * 31.7 + 2.9);
    const speed = 520 + h1 * 380;
    const len = 36 + h2 * 64;
    const sx = VIEW_WIDTH + 60 - ((time * speed + h2 * 1200) % (VIEW_WIDTH + 160));
    const sy = 70 + h1 * (VIEW_HEIGHT - 130);
    const g = ctx.createLinearGradient(sx, sy, sx + len, sy);
    g.addColorStop(0, 'rgba(165, 232, 255, 0)');
    g.addColorStop(0.3, 'rgba(175, 236, 255, 0.22)');
    g.addColorStop(1, 'rgba(175, 236, 255, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy);
    ctx.stroke();
  }

  ctx.restore();
}

// Diagonal wind-driven storm rain & distant lightning glint for Ocean Storm Ship-Boarding
export function renderOceanStormRainVfx(ctx, time, intensity = 1.0) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = `rgba(205, 234, 255, ${0.28 * intensity})`;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 36; i++) {
    const h1 = hash01(i * 13.7 + 2.1);
    const h2 = hash01(i * 29.3 + 6.7);
    const travel = time * (760 + h1 * 320) + h2 * 900;
    const ry = (travel % (VIEW_HEIGHT + 80)) - 40;
    const rx = ((h1 * (VIEW_WIDTH + 220) - (travel * 0.28)) % (VIEW_WIDTH + 220) + (VIEW_WIDTH + 220)) % (VIEW_WIDTH + 220) - 60;
    const len = 18 + h2 * 16;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.32, ry + len);
    ctx.stroke();
  }
  ctx.restore();
}
