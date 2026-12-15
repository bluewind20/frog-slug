// W4: Game-feel VFX helpers — PURE RENDER (never mutate gameplay state; deterministic flicker only, no RNG)
import { drawStarFlare } from './vfxRenderer.js';
import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../level.js';

// Deterministic hash noise for flicker (render-only, no RNG state)
function hn(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------- W4-M1.3: Weapon signature attachment VFX at the muzzle ----------------
// P3: 开火瞬间分层枪口焰（P/H 十字星焰 · S/FS 扇形爆燃 · L/C/LC/HC 菱形光环）——纯渲染，确定性闪烁
function drawKickFlash(ctx, mx, my, ang, w, time, kick) {
  if (!(kick > 0.25)) return;
  const k = Math.min(1, kick);
  ctx.save();
  ctx.translate(mx, my);
  ctx.globalCompositeOperation = 'lighter';
  if (w === 'P' || w === 'H') {
    // 2 帧交替旋转 0 / 0.35rad 的尖锐黄白十字星焰
    ctx.rotate(ang + (Math.floor(time * 40) % 2 === 1 ? 0.35 : 0));
    const L = (w === 'H' ? 15 : 12) + k * 8;
    const T = 2.2 + k * 1.2;
    ctx.fillStyle = `rgba(255, 226, 120, ${0.55 + k * 0.4})`;
    ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -T); ctx.lineTo(L, 0); ctx.lineTo(0, T); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -L); ctx.lineTo(T, 0); ctx.lineTo(0, L); ctx.lineTo(-T, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + k * 0.35})`;
    ctx.beginPath(); ctx.arc(0, 0, 2.6 + k * 1.4, 0, Math.PI * 2); ctx.fill();
  } else if (w === 'S' || w === 'FS') {
    // 宽 45° 扇形橙红爆燃锥 + 白色根部核心
    ctx.rotate(ang);
    const R = 30 + k * 26;
    const half = Math.PI / 8;
    ctx.fillStyle = w === 'FS' ? `rgba(255, 80, 20, ${0.3 + k * 0.35})` : `rgba(255, 130, 30, ${0.3 + k * 0.35})`;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -half, half); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + k * 0.4})`;
    ctx.beginPath(); ctx.arc(2, 0, 5 + k * 4, 0, Math.PI * 2); ctx.fill();
  } else if (w === 'L' || w === 'C' || w === 'LC' || w === 'HC') {
    // 青白色菱形光环 + 细十字闪芒
    ctx.rotate(ang);
    const R = 9 + k * 9;
    ctx.strokeStyle = `rgba(150, 250, 255, ${0.5 + k * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(R, 0); ctx.lineTo(0, R * 0.7); ctx.lineTo(-R, 0); ctx.lineTo(0, -R * 0.7); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + k * 0.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-R * 1.8, 0); ctx.lineTo(R * 1.8, 0); ctx.moveTo(0, -R * 1.2); ctx.lineTo(0, R * 1.2); ctx.stroke();
  }
  ctx.restore();
}

export function renderWeaponAttachmentVfx(ctx, mx, my, aimX, aimY, facing, weapon, time, kick = 0, imgs = null) {
  const w = weapon || 'P';
  drawKickFlash(ctx, mx, my, Math.atan2(aimY, aimX), w, time, kick);
  if (w === 'P') return;
  const ang = Math.atan2(aimY, aimX);
  ctx.save();
  if (w === 'H') {
    // Overheat red glow + two orbiting golden casings
    const heat = 0.35 + kick * 0.4;
    const g = ctx.createRadialGradient(mx, my, 1, mx, my, 16);
    g.addColorStop(0, `rgba(255, 120, 60, ${heat})`);
    g.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mx, my, 16, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 2; i++) {
      const a = time * 22 + i * Math.PI;
      const cx = mx - aimX * 18 + Math.cos(a) * 7;
      const cy = my - 8 + Math.sin(a) * 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a * 1.5);
      ctx.fillStyle = '#f5c749';
      ctx.fillRect(-2.5, -1.2, 5, 2.4);
      ctx.restore();
    }
  } else if (w === 'S' || w === 'FS') {
    // Hot muzzle fan + shockwave arc on kick
    ctx.translate(mx, my);
    ctx.rotate(ang);
    const fan = 0.5 + kick * 0.9;
    ctx.globalCompositeOperation = 'lighter';
    // W6-ART W14: muzzle flash frames (kick 1 -> 0 maps frame 0 -> 3); fallback to code fan
    const mf = kick > 0.75 ? 0 : kick > 0.5 ? 1 : kick > 0.25 ? 2 : 3;
    const mimg = imgs && imgs['vfx3_muzzle_' + mf];
    if (mimg && mimg.width) {
      if (kick > 0.03) {
        const sc = w === 'FS' ? 1.25 : 1;
        ctx.drawImage(mimg, 0, -16 * sc, 48 * sc, 32 * sc);
      }
    } else {
    ctx.fillStyle = w === 'FS' ? `rgba(255, 90, 20, ${0.25 + kick * 0.45})` : `rgba(255, 150, 40, ${0.2 + kick * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 14 + kick * 26, -0.42 * fan, 0.42 * fan);
    ctx.closePath();
    ctx.fill();
    }
    if (kick > 0.25) {
      ctx.strokeStyle = `rgba(255, 240, 180, ${kick * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, 0, 22 + (1 - kick) * 26, -0.6, 0.6);
      ctx.stroke();
    }
    if (w === 'FS') {
      const fl = 5 + hn(Math.floor(time * 24)) * 4;
      ctx.fillStyle = 'rgba(255, 200, 80, 0.8)';
      ctx.beginPath(); ctx.ellipse(4, 0, fl, fl * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (w === 'L' || w === 'LC') {
    // Cyan guide line + charging ring
    ctx.strokeStyle = 'rgba(120, 250, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 60;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + aimX * 170, my + aimY * 170);
    ctx.stroke();
    ctx.setLineDash([]);
    const r = 5 + (Math.sin(time * 14) * 0.5 + 0.5) * 4;
    ctx.strokeStyle = w === 'LC' ? 'rgba(255, 240, 140, 0.9)' : 'rgba(140, 250, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.stroke();
  } else if (w === 'F') {
    // Dancing pilot flame
    const fl = 6 + hn(Math.floor(time * 20)) * 5;
    ctx.translate(mx, my);
    ctx.rotate(ang);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 110, 30, 0.75)';
    ctx.beginPath(); ctx.ellipse(fl * 0.6, -1, fl, fl * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 150, 0.9)';
    ctx.beginPath(); ctx.ellipse(fl * 0.35, -1, fl * 0.45, fl * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  } else if (w === 'C' || w === 'HC') {
    // Blue electric arcs wrapping the gun body
    ctx.strokeStyle = 'rgba(120, 230, 255, 0.9)';
    ctx.lineWidth = 1.4;
    const seed = Math.floor(time * 18);
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      const bx = mx - aimX * 26;
      const by = my - aimY * 14;
      ctx.moveTo(bx, by);
      for (let s = 1; s <= 4; s++) {
        const f = s / 4;
        const px = bx + (mx - bx) * f + (hn(seed * 7 + s + k * 13) - 0.5) * 8;
        const py = by + (my - by) * f + (hn(seed * 11 + s + k * 17) - 0.5) * 10 - 2;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (w === 'G' || w === 'GR') {
    // Purple target-lock dot
    const pulse = 3 + (Math.sin(time * 12) * 0.5 + 0.5) * 3;
    ctx.fillStyle = w === 'GR' ? '#ffd24d' : '#d67bff';
    ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(mx + aimX * 6, my + aimY * 6, pulse, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(mx + aimX * 6, my + aimY * 6, pulse * 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (w === 'R') {
    const sm = (time * 3) % 1;
    ctx.fillStyle = `rgba(200, 200, 200, ${0.35 * (1 - sm)})`;
    ctx.beginPath(); ctx.arc(mx - aimX * 6 - facing * 4, my - 6 - sm * 14, 3 + sm * 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------------- W4-M1.3: speed-line trail (call inside bullet-rotated space, bullet heading +x) ----------------
const TRAIL_COLORS = {
  P: '255, 214, 120', H: '255, 170, 60', C: '120, 240, 255', HC: '120, 240, 255', PLASMA: '120, 240, 255',
  AQUA: '110, 255, 200', G: '214, 123, 255', R: '255, 150, 70', GR_MAIN: '255, 210, 80', GR_MINI: '255, 210, 80',
  SPIT_BULLET: '255, 140, 230', LC: '200, 250, 255',
};
export function renderBulletTrail(ctx, b) {
  if (b.kind === 'F' || b.kind === 'FS') return;
  const sp = Math.hypot(b.vx || 0, b.vy || 0);
  if (sp < 120) return;
  const len = Math.max(10, Math.min(46, sp * 0.042));
  const rgb = TRAIL_COLORS[b.kind] || '255, 214, 120';
  const wdt = Math.max(2, (b.r || 5) * 0.9);
  const g = ctx.createLinearGradient(-len, 0, 0, 0);
  g.addColorStop(0, `rgba(${rgb}, 0)`);
  g.addColorStop(1, `rgba(${rgb}, 0.65)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.lineTo(-2, -wdt * 0.5);
  ctx.lineTo(-2, wdt * 0.5);
  ctx.closePath();
  ctx.fill();
}

// ---------------- W4-M2.1: enemy windup telegraph (shrinking red/gold star) ----------------
export function renderEnemyTelegraphVfx(ctx, x, y, progress, heavy, time) {
  // progress: 0 (just started) -> 1 (about to fire)
  const r = (heavy ? 26 : 20) * (1.15 - progress * 0.75);
  const alpha = 0.55 + progress * 0.45;
  const core = progress > 0.6 ? '#ffffff' : '#fff2a0';
  const glow = heavy ? '#ff3b2a' : (Math.floor(time * 20) % 2 === 0 ? '#ff4030' : '#ffc23a');
  drawStarFlare(ctx, x, y, r, r * 0.22, core, glow, alpha, time * 6);
  ctx.save();
  ctx.strokeStyle = `rgba(255, 70, 50, ${0.35 + progress * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------- W4-M4.1: destructible goat watchtower (built from existing wood platform art) ----------------
function drawStrut(ctx, img, x, topY, w, h) {
  if (!img) {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(x, topY, w, h);
    return;
  }
  const tileH = Math.max(8, (img.height / img.width) * w);
  for (let y = topY; y < topY + h; y += tileH) {
    const hh = Math.min(tileH, topY + h - y);
    ctx.drawImage(img, 0, 0, img.width, img.height * (hh / tileH), x, y, w, hh);
  }
}

function drawWoodTower(ctx, t, imgs, time, h, deckW) {
  // legs
  drawStrut(ctx, imgs.platWoodStrut, -deckW * 0.42, -h, 14, h);
  drawStrut(ctx, imgs.platWoodStrut, deckW * 0.42 - 14, -h, 14, h);
  // cross braces
  ctx.strokeStyle = '#5a3416';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-deckW * 0.38, -h + 18); ctx.lineTo(deckW * 0.38, -18);
  ctx.moveTo(deckW * 0.38, -h + 18); ctx.lineTo(-deckW * 0.38, -18);
  ctx.moveTo(-deckW * 0.4, -h * 0.5); ctx.lineTo(deckW * 0.4, -h * 0.5);
  ctx.stroke();
  ctx.strokeStyle = '#a8703a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // deck
  if (imgs.platWoodDeck) ctx.drawImage(imgs.platWoodDeck, -deckW / 2, -h - 6, deckW, 24);
  else { ctx.fillStyle = '#9a6430'; ctx.fillRect(-deckW / 2, -h - 6, deckW, 20); }
  // railing posts
  ctx.fillStyle = '#6b3f1c';
  ctx.fillRect(-deckW / 2 + 2, -h - 34, 7, 30);
  ctx.fillRect(deckW / 2 - 9, -h - 34, 7, 30);
  ctx.fillRect(-deckW / 2 + 2, -h - 36, deckW - 4, 6);
  // goat army flag
  const wave = Math.sin(time * 6 + t.x * 0.01);
  ctx.fillStyle = '#4a2a12';
  ctx.fillRect(deckW / 2 - 8, -h - 92, 4, 60);
  ctx.fillStyle = '#c8302a';
  ctx.beginPath();
  ctx.moveTo(deckW / 2 - 4, -h - 92);
  ctx.quadraticCurveTo(deckW / 2 + 16, -h - 92 + wave * 5, deckW / 2 + 34, -h - 84 + wave * 3);
  ctx.lineTo(deckW / 2 - 4, -h - 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e2c0';
  ctx.beginPath();
  ctx.arc(deckW / 2 + 10, -h - 82 + wave * 2, 4, 0, Math.PI * 2);
  ctx.fill();
}

// ---- W6-M5 S4: per-biome watchtower looks (all procedural, origin = tower base centre, deck top at -h) ----
function towerPoly(ctx, pts, fill, stroke, lw = 2) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function towerPennant(ctx, x, topY, len, col, wave, trim) {
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 2, topY, 4, 60);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x + 2, topY);
  ctx.quadraticCurveTo(x + len * 0.5, topY + wave * 5, x + len, topY + 8 + wave * 3);
  ctx.lineTo(x + 2, topY + 24);
  ctx.closePath();
  ctx.fill();
  if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function drawSandstoneTower(ctx, t, imgs, time, h, deckW) {
  towerPoly(ctx, [[-40, 0], [-32, -h], [32, -h], [40, 0]], '#d9b574', '#7a5a2c', 2.5);
  towerPoly(ctx, [[8, 0], [14, -h], [32, -h], [40, 0]], 'rgba(120,80,30,0.28)', null);
  ctx.strokeStyle = 'rgba(110,78,36,0.55)';
  ctx.lineWidth = 1.5;
  for (let y = -22, r = 0; y > -h; y -= 22, r++) {
    ctx.beginPath(); ctx.moveTo(-38 + (-y) * 0.05, y); ctx.lineTo(38 - (-y) * 0.05, y); ctx.stroke();
    for (let x = -26 + (r % 2) * 13; x < 30; x += 26) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 22); ctx.stroke(); }
  }
  ctx.fillStyle = '#3a2410';
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12, -26); ctx.arc(0, -26, 12, Math.PI, 0); ctx.lineTo(12, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(-5, -h * 0.55, 10, 22);
  // overhanging deck + merlons
  ctx.fillStyle = '#c9a45f'; ctx.fillRect(-deckW / 2, -h - 8, deckW, 18);
  ctx.strokeStyle = '#7a5a2c'; ctx.lineWidth = 2; ctx.strokeRect(-deckW / 2, -h - 8, deckW, 18);
  ctx.fillStyle = '#d9b574';
  for (let i = 0; i < 5; i++) { const x = -deckW / 2 + 4 + i * 21; ctx.fillRect(x, -h - 30, 13, 22); ctx.strokeRect(x, -h - 30, 13, 22); }
  towerPennant(ctx, deckW / 2 - 6, -h - 92, 34, '#e0782a', Math.sin(time * 6 + t.x * 0.01), '#7a3a10');
}

function drawReedTower(ctx, t, imgs, time, h, deckW) {
  const poles = [-deckW * 0.4, -deckW * 0.14, deckW * 0.14, deckW * 0.4];
  poles.forEach((px, i) => {
    ctx.fillStyle = i % 2 ? '#4f8a34' : '#6fae45';
    ctx.fillRect(px - 4, -h, 8, h);
    ctx.fillStyle = '#2f5a20';
    for (let y = -h + 16; y < 0; y += 26) ctx.fillRect(px - 5, y, 10, 3);
  });
  ctx.strokeStyle = '#d8c07a'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-deckW * 0.4, -h + 14); ctx.lineTo(deckW * 0.4, -14);
  ctx.moveTo(deckW * 0.4, -h + 14); ctx.lineTo(-deckW * 0.4, -14);
  ctx.moveTo(-deckW * 0.4, -h * 0.5); ctx.lineTo(deckW * 0.4, -h * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#c9b36a'; ctx.fillRect(-deckW / 2, -h - 6, deckW, 14);
  ctx.strokeStyle = '#7f6a2c'; ctx.lineWidth = 1.5;
  for (let x = -deckW / 2 + 8; x < deckW / 2; x += 9) { ctx.beginPath(); ctx.moveTo(x, -h - 6); ctx.lineTo(x, -h + 8); ctx.stroke(); }
  ctx.fillStyle = '#4f8a34';
  ctx.fillRect(-deckW / 2 + 2, -h - 34, 6, 30); ctx.fillRect(deckW / 2 - 8, -h - 34, 6, 30);
  ctx.fillRect(-deckW / 2 + 2, -h - 36, deckW - 4, 5);
  // thatch awning
  towerPoly(ctx, [[-deckW / 2 - 6, -h - 78], [deckW / 2 + 6, -h - 78], [deckW / 2 - 6, -h - 96], [-deckW / 2 + 6, -h - 96]], '#b79a4a', '#7f6a2c', 2);
  ctx.strokeStyle = '#7f6a2c'; ctx.lineWidth = 1;
  for (let x = -deckW / 2 + 4; x < deckW / 2; x += 10) { ctx.beginPath(); ctx.moveTo(x, -h - 96); ctx.lineTo(x - 2, -h - 78); ctx.stroke(); }
  towerPennant(ctx, deckW / 2 + 8, -h - 100, 26, '#2fbfa8', Math.sin(time * 6 + t.x * 0.01), '#145a50');
}

function drawMineTower(ctx, t, imgs, time, h, deckW) {
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(-deckW * 0.42, -h, 14, h); ctx.fillRect(deckW * 0.42 - 14, -h, 14, h);
  ctx.fillStyle = '#8a8f98';
  for (let y = -h + 20; y < 0; y += 36) { ctx.fillRect(-deckW * 0.42 - 1, y, 16, 5); ctx.fillRect(deckW * 0.42 - 15, y, 16, 5); }
  ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-deckW * 0.36, -h + 18); ctx.lineTo(deckW * 0.36, -18);
  ctx.moveTo(deckW * 0.36, -h + 18); ctx.lineTo(-deckW * 0.36, -18);
  ctx.stroke();
  // ore crate + rail stub at foot
  ctx.fillStyle = '#6b6258'; ctx.fillRect(-14, -22, 28, 22);
  ctx.fillStyle = '#7ec4ff'; ctx.fillRect(-8, -28, 6, 6); ctx.fillRect(2, -26, 7, 5);
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-deckW / 2, -h - 6, deckW, 16);
  ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 2; ctx.strokeRect(-deckW / 2, -h - 6, deckW, 16);
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(-deckW / 2 + 2, -h - 32, 7, 28); ctx.fillRect(deckW / 2 - 9, -h - 32, 7, 28);
  ctx.fillRect(-deckW / 2 + 2, -h - 34, deckW - 4, 5);
  // hanging lantern
  const lx = deckW / 2 - 6;
  const sw = Math.sin(time * 2.2 + t.x * 0.01) * 3;
  ctx.fillStyle = '#2e2014'; ctx.fillRect(lx - 2, -h - 86, 4, 52);
  ctx.strokeStyle = '#8a8f98'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx, -h - 84); ctx.lineTo(lx + 22 + sw, -h - 84); ctx.lineTo(lx + 22 + sw, -h - 66); ctx.stroke();
  const alive = !t.state || t.state === 'standing';
  const fl = alive ? 0.8 + 0.2 * Math.sin(time * 17 + t.x) : 0.3;
  ctx.fillStyle = `rgba(255,190,70,${0.95 * fl})`;
  ctx.beginPath(); ctx.arc(lx + 22 + sw, -h - 58, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 2; ctx.stroke();
  if (alive) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(lx + 22 + sw, -h - 58, 2, lx + 22 + sw, -h - 58, 46);
    g.addColorStop(0, `rgba(255,170,60,${0.45 * fl})`); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.fillRect(lx - 30, -h - 110, 104, 104); ctx.restore();
  }
}

function drawCrowsnestTower(ctx, t, imgs, time, h, deckW) {
  ctx.fillStyle = '#7b5a3a'; ctx.fillRect(-6, -h, 12, h);
  ctx.fillStyle = '#4a3320';
  for (let y = -h + 22; y < 0; y += 30) ctx.fillRect(-7, y, 14, 4);
  ctx.strokeStyle = '#d8c9a0'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (const sx of [-1, 1]) { ctx.moveTo(sx * deckW * 0.4, -h + 8); ctx.lineTo(sx * 46, -4); ctx.moveTo(sx * deckW * 0.4, -h + 8); ctx.lineTo(sx * 22, -h * 0.45); }
  ctx.stroke();
  ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 3;
  for (let y = -16; y > -h + 10; y -= 14) { ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y); ctx.stroke(); }
  // barrel-shaped crow's nest
  towerPoly(ctx, [[-deckW * 0.32, -h + 6], [deckW * 0.32, -h + 6], [deckW * 0.5, -h - 30], [-deckW * 0.5, -h - 30]], '#8a6238', '#3e2a14', 2.5);
  ctx.strokeStyle = '#3e2a14'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14, -h + 6); ctx.lineTo(i * 18, -h - 30); ctx.stroke(); }
  ctx.fillStyle = '#6b6f78'; ctx.fillRect(-deckW * 0.52, -h - 34, deckW * 1.04, 8);
  ctx.fillStyle = '#a8703a'; ctx.fillRect(-deckW / 2, -h - 6, deckW, 6);
  // mast head + sail pennant
  ctx.fillStyle = '#7b5a3a'; ctx.fillRect(-3, -h - 96, 6, 64);
  const w = Math.sin(time * 6 + t.x * 0.01);
  ctx.fillStyle = '#e9f2ff';
  ctx.beginPath(); ctx.moveTo(3, -h - 94); ctx.quadraticCurveTo(24, -h - 92 + w * 5, 42, -h - 82 + w * 3); ctx.lineTo(3, -h - 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1f4f8f'; ctx.fillRect(8, -h - 82, 14, 6);
}

function drawCoralTower(ctx, t, imgs, time, h, deckW) {
  towerPoly(ctx, [[-30, 0], [-16, -h], [16, -h], [30, 0]], '#d96a78', '#8a2f45', 2.5);
  ctx.fillStyle = '#f09aa0';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-14 + (i % 2) * 24, -18 - i * (h / 6.5), 7 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
  // branching lobes
  ctx.strokeStyle = '#e8828c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -h * 0.35); ctx.lineTo(-44, -h * 0.55); ctx.lineTo(-44, -h * 0.72);
  ctx.moveTo(14, -h * 0.5); ctx.lineTo(42, -h * 0.66);
  ctx.stroke();
  ctx.fillStyle = '#ffb08a';
  for (const [x, y] of [[-44, -h * 0.74], [42, -h * 0.68]]) { ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); }
  ctx.lineCap = 'butt';
  // shell deck
  ctx.fillStyle = '#f2c0a0';
  ctx.beginPath(); ctx.ellipse(0, -h, deckW / 2, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8506a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(168,80,106,0.6)'; ctx.lineWidth = 1.5;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -h - 12); ctx.lineTo(i * 8, -h + 2); ctx.stroke(); }
  // spiny rails
  ctx.fillStyle = '#e8828c';
  for (const x of [-46, -30, 30, 46]) { ctx.beginPath(); ctx.moveTo(x - 5, -h - 4); ctx.lineTo(x, -h - 32 - (Math.abs(x) > 40 ? 6 : 0)); ctx.lineTo(x + 5, -h - 4); ctx.fill(); }
  // seaweed streamers
  ctx.strokeStyle = '#3fcf8a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    ctx.beginPath(); ctx.moveTo(deckW / 2 - 8 + k * 6, -h - 4);
    for (let i = 1; i <= 6; i++) ctx.lineTo(deckW / 2 - 8 + k * 6 + Math.sin(time * 4 + i * 0.9 + k) * 6, -h - 4 - i * 11);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(190,240,255,0.7)';
  for (let i = 0; i < 3; i++) { const ph = (time * 0.6 + i / 3) % 1; ctx.beginPath(); ctx.arc(-20 + i * 20, -h - 40 - ph * 40, 2 + i, 0, Math.PI * 2); ctx.fill(); }
}

function drawGantryTower(ctx, t, imgs, time, h, deckW) {
  ctx.fillStyle = '#7f93a8';
  ctx.fillRect(-deckW * 0.42, -h, 10, h); ctx.fillRect(deckW * 0.42 - 10, -h, 10, h);
  ctx.strokeStyle = '#b7c6d6'; ctx.lineWidth = 3;
  ctx.beginPath();
  const seg = 30;
  for (let y = 0, d = 1; y > -h + seg; y -= seg, d = -d) {
    ctx.moveTo(d > 0 ? -deckW * 0.42 + 10 : deckW * 0.42 - 10, y);
    ctx.lineTo(d > 0 ? deckW * 0.42 - 10 : -deckW * 0.42 + 10, y - seg);
  }
  ctx.stroke();
  ctx.fillStyle = '#2f3b48';
  for (let y = -10; y > -h; y -= 30) { ctx.fillRect(-deckW * 0.42 + 3, y, 3, 3); ctx.fillRect(deckW * 0.42 - 7, y, 3, 3); }
  // deck with hazard stripes
  ctx.fillStyle = '#4a5a6a'; ctx.fillRect(-deckW / 2 - 4, -h - 6, deckW + 8, 14);
  ctx.save(); ctx.beginPath(); ctx.rect(-deckW / 2 - 4, -h + 2, deckW + 8, 6); ctx.clip();
  ctx.fillStyle = '#f2c230';
  for (let x = -deckW / 2 - 8; x < deckW / 2 + 8; x += 16) { ctx.beginPath(); ctx.moveTo(x, -h + 8); ctx.lineTo(x + 8, -h + 8); ctx.lineTo(x + 16, -h + 2); ctx.lineTo(x + 8, -h + 2); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = '#b7c6d6'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-deckW / 2, -h - 6); ctx.lineTo(-deckW / 2, -h - 36); ctx.lineTo(deckW / 2, -h - 36); ctx.lineTo(deckW / 2, -h - 6);
  ctx.moveTo(-deckW / 2, -h - 21); ctx.lineTo(deckW / 2, -h - 21);
  ctx.stroke();
  // antenna + blinking beacon + pennant
  ctx.fillStyle = '#7f93a8'; ctx.fillRect(deckW / 2 - 8, -h - 96, 4, 60);
  const alive = !t.state || t.state === 'standing';
  const blink = alive && Math.floor(time * 2.5) % 2 === 0;
  ctx.fillStyle = blink ? '#ff4a3a' : '#7a2a24';
  ctx.beginPath(); ctx.arc(deckW / 2 - 6, -h - 100, 5, 0, Math.PI * 2); ctx.fill();
  const w = Math.sin(time * 7 + t.x * 0.01);
  ctx.fillStyle = '#f2f6fa';
  ctx.beginPath(); ctx.moveTo(deckW / 2 - 4, -h - 90); ctx.quadraticCurveTo(deckW / 2 + 14, -h - 90 + w * 5, deckW / 2 + 30, -h - 82 + w * 3); ctx.lineTo(deckW / 2 - 4, -h - 68); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d83a3a'; ctx.fillRect(deckW / 2 + 2, -h - 86, 10, 6);
}

function drawPylonTower(ctx, t, imgs, time, h, deckW) {
  const alive = !t.state || t.state === 'standing';
  const pulse = alive ? 0.6 + 0.4 * Math.sin(time * 4 + t.x * 0.01) : 0.25;
  towerPoly(ctx, [[-26, 0], [-14, -h], [14, -h], [26, 0]], '#2b3a55', '#0f1626', 2.5);
  ctx.strokeStyle = `rgba(92,242,255,${0.55 + 0.4 * pulse})`; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -h + 4); ctx.moveTo(-14, -h * 0.3); ctx.lineTo(14, -h * 0.3); ctx.moveTo(-10, -h * 0.65); ctx.lineTo(10, -h * 0.65); ctx.stroke();
  // base plate
  ctx.fillStyle = '#1b2640'; ctx.fillRect(-40, -8, 80, 10);
  // hex deck pad + glow rim
  towerPoly(ctx, [[-deckW / 2, -h - 2], [-deckW / 2 + 14, -h - 14], [deckW / 2 - 14, -h - 14], [deckW / 2, -h - 2], [deckW / 2 - 14, -h + 10], [-deckW / 2 + 14, -h + 10]], '#34476b', `rgba(92,242,255,${0.6 + 0.4 * pulse})`, 2.5);
  // floating ring segments + antenna orb
  const bob = Math.sin(time * 2.5 + t.x) * 3;
  ctx.strokeStyle = '#7f8fb8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -h - 62 + bob, 26, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -h - 62 + bob, 26, Math.PI * 0.05, Math.PI * 0.45); ctx.stroke();
  ctx.fillStyle = `rgba(92,242,255,${0.6 + 0.4 * pulse})`;
  ctx.beginPath(); ctx.arc(0, -h - 62 + bob, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7f8fb8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-deckW / 2 + 6, -h - 14); ctx.lineTo(-deckW / 2 + 6, -h - 38); ctx.moveTo(deckW / 2 - 6, -h - 14); ctx.lineTo(deckW / 2 - 6, -h - 38); ctx.stroke();
  if (alive) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -h - 62 + bob, 2, 0, -h - 62 + bob, 48);
    g.addColorStop(0, `rgba(92,242,255,${0.4 * pulse})`); g.addColorStop(1, 'rgba(92,242,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-50, -h - 112, 100, 100); ctx.restore();
  }
}

const TOWER_DRAWERS = {
  wood: drawWoodTower,
  sandstone: drawSandstoneTower,
  reed: drawReedTower,
  mine: drawMineTower,
  crowsnest: drawCrowsnestTower,
  coral: drawCoralTower,
  gantry: drawGantryTower,
  pylon: drawPylonTower,
};

// W6-ART W4: sprite towers. fy = deck-floor y inside the 128x192 sprite (measured); base is the bottom edge.
const TOWER_SPRITES = {
  wood: { key: 'art2_tower_valley', fy: 86 },
  sandstone: { key: 'art2_tower_desert', fy: 42 },
  reed: { key: 'art2_tower_oasis', fy: 92 },
  mine: { key: 'art2_tower_cave', fy: 75 },
  crowsnest: { key: 'art2_tower_ocean', fy: 78 },
  coral: { key: 'art2_tower_deepsea', fy: 92 },
  gantry: { key: 'art2_tower_sky', fy: 56 },
  pylon: { key: 'art2_tower_space', fy: 58 },
};
function drawSpriteTower(ctx, style, imgs, h) {
  const def = TOWER_SPRITES[style];
  const img = def && imgs[def.key];
  if (!img || !img.width) return false;
  const s = h / (192 - def.fy); // deck floor -> -h, sprite bottom -> 0
  ctx.drawImage(img, -64 * s, -192 * s, 128 * s, 192 * s);
  return true;
}

export function renderWatchtower(ctx, t, sx, imgs, time) {
  const h = t.h || 150;
  const deckW = 104;
  let ang = 0;
  let alpha = 1;
  if (t.state === 'collapsing') {
    const k = Math.min(1, (t.collapseT || 0) / 0.9);
    ang = (t.collapseDir || 1) * k * k * 1.45;
  } else if (t.state === 'collapsed') {
    ang = (t.collapseDir || 1) * 1.45;
    alpha = 0.88;
  } else if (t.wobble > 0) {
    ang = Math.sin(time * 60) * 0.035 * (t.wobble / 0.18);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sx, t.y);
  ctx.rotate(ang);
  if (!drawSpriteTower(ctx, t.style || 'wood', imgs, h)) {
    const draw = TOWER_DRAWERS[t.style] || drawWoodTower;
    draw(ctx, t, imgs, time, h, deckW);
  }
  if (t.flash > 0 && t.state === 'standing') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
    ctx.fillRect(-deckW / 2, -h - 36, deckW, h + 36);
  }
  ctx.restore();
}

// ---------------- W4-M4.2: giant bounce lily pad & mud pool ----------------
function _okImg(img) { return !!(img && img.complete && img.naturalWidth); }

export function renderBouncePad(ctx, h, sx, time, imgs) {
  const w = h.w || 60;
  const cx = sx + w / 2;
  const sq = Math.max(0, (h.squash || 0) / 0.3);
  const bump = Math.sin(sq * Math.PI) * 10;
  ctx.save();
  // W6-ART W7: lily pad sprite (frame 1 while stomped/bouncing), code-drawn fallback below
  const padImg = imgs && (h.squash > 0 ? imgs.art2_lily_pad_1 : imgs.art2_lily_pad_0);
  const useSprite = _okImg(padImg);
  let padY = GROUND_Y - 12 + sq * 4 - bump * 0.2;
  if (useSprite) {
    ctx.drawImage(padImg, cx - 48, GROUND_Y + 4 - 48, 96, 48);
    padY = GROUND_Y - 24;
  } else {
  ctx.strokeStyle = '#3b6b2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const yy = GROUND_Y - (i / 6) * (10 - sq * 6);
    ctx.lineTo(cx + (i % 2 === 0 ? -8 : 8), yy);
  }
  ctx.stroke();
  // pad
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.ellipse(cx, padY, w * 0.62 * (1 + sq * 0.12), 9 * (1 - sq * 0.35), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5fcf4a';
  ctx.beginPath();
  ctx.ellipse(cx, padY - 2, w * 0.56 * (1 + sq * 0.12), 6.5 * (1 - sq * 0.35), 0, 0.25, Math.PI * 2 - 0.25);
  ctx.lineTo(cx, padY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b4d1e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  }
  // pulsing up chevrons (visual hint instead of text)
  const t = (time * 1.6) % 1;
  ctx.strokeStyle = `rgba(157, 255, 107, ${0.75 * (1 - t)})`;
  ctx.lineWidth = 3;
  for (let k = 0; k < 2; k++) {
    const yy = padY - 18 - t * 26 - k * 10;
    ctx.beginPath();
    ctx.moveTo(cx - 8, yy + 6); ctx.lineTo(cx, yy); ctx.lineTo(cx + 8, yy + 6);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderMudPool(ctx, h, sx, time, imgs) {
  const w = h.w || 120;
  const mudImg = imgs && imgs.art2_mud_pool;
  if (_okImg(mudImg)) {
    // W6-ART W7: mud sprite, stretched over the hazard width, sitting on the ground line
    ctx.save();
    ctx.drawImage(mudImg, sx - 8, GROUND_Y - 14, w + 16, 30);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.fillStyle = '#5a3c1e';
  ctx.beginPath();
  ctx.ellipse(sx + w / 2, GROUND_Y + 2, w / 2 + 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5530';
  ctx.beginPath();
  ctx.ellipse(sx + w / 2, GROUND_Y, w / 2, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 160, 110, 0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const ph = (time * 0.7 + i / 3) % 1;
    const rx = 6 + ph * 22;
    const px = sx + w * (0.22 + i * 0.28);
    ctx.globalAlpha = 1 - ph;
    ctx.beginPath();
    ctx.ellipse(px, GROUND_Y, rx, rx * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // slow bubbles
  for (let i = 0; i < 2; i++) {
    const ph = (time * 0.9 + i * 0.5) % 1;
    ctx.fillStyle = `rgba(160, 120, 80, ${1 - ph})`;
    ctx.beginPath();
    ctx.arc(sx + w * (0.35 + i * 0.3), GROUND_Y - 2 - ph * 5, 2 + ph * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------- W4-M4.3: living world (pure visual, sine-driven) ----------------
const LIVING = {
  valley: { birds: '#2b2a2a', flags: true, grass: '#24461a', grassHi: '#3d6e28' },
  desert: { birds: '#3a2a1a', flags: true, grass: '#6e5326', grassHi: '#9c7a3c' },
  oasis: { birds: '#1f3a3a', flags: false, grass: '#1d4d34', grassHi: '#2f7a4c' },
  ocean: { birds: '#f2f6fa', flags: false, grass: null },
  sky: { birds: '#ffffff', flags: false, grass: null },
  cave: { birds: null, flags: false, grass: '#2a2238', grassHi: '#3c3150' },
  deepsea: { birds: null, flags: false, grass: '#174a3a', grassHi: '#2a7a5a' },
};

export function renderLivingWorldBg(ctx, game) {
  const cfg = LIVING[game.stage?.id];
  if (!cfg) return;
  const t = game.time || 0;
  const camX = game.camX || 0;
  const imgs = game.assets?.images;
  ctx.save();
  const indoors = Boolean(
    game.hiddenZone?.active ||
    game.mechanic?.swimMode ||
    game.mechanic?.inSecretTunnel ||
    game.mechanic?.wormState === 'inside' ||
    (game.route?.active && game.route?.chosen === 'B' && (game.stage?.id === 'ocean' || game.stage?.id === 'sky'))
  );
  if (cfg.birds && !indoors) {
    const b0 = imgs?.art3_bg_bird_0;
    const b1 = imgs?.art3_bg_bird_1;
    ctx.strokeStyle = cfg.birds;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const span = VIEW_WIDTH + 240;
      const bx = ((i * 337 + t * (38 + i * 9) - camX * 0.25) % span + span) % span - 120;
      const by = 70 + i * 26 + Math.sin(t * 1.3 + i * 2.1) * 10;
      if (b0 && b1) {
        const bi = Math.sin(t * 9 + i * 1.7) >= 0 ? b0 : b1;
        ctx.drawImage(bi, bx - 16, by - 11, 32, 22);
      } else {
        const flap = Math.sin(t * 9 + i * 1.7) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by - flap);
        ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 4, bx + 9, by - flap);
        ctx.stroke();
      }
    }
  }
  if (cfg.flags && !game.activeLockEncounter?.isBossZone) {
    // Wind-blown goat-army banners planted along the route (world-anchored)
    const flagImg = imgs?.art3_goat_banner;
    const first = Math.floor((camX - 200) / 1150);
    for (let k = first; k <= first + 2; k++) {
      const wx = k * 1150 + 380;
      const fx = wx - camX;
      if (fx < -80 || fx > VIEW_WIDTH + 80) continue;
      if (flagImg) {
        const sway = Math.sin(t * 4 + k) * 0.03;
        ctx.save();
        ctx.translate(fx, GROUND_Y);
        ctx.rotate(sway);
        ctx.drawImage(flagImg, -20, -124, 62, 124);
        ctx.restore();
      } else {
        ctx.fillStyle = '#3c2a1a';
        ctx.fillRect(fx, GROUND_Y - 118, 4, 118);
        ctx.fillStyle = k % 2 === 0 ? '#b8322a' : '#c9852a';
        ctx.beginPath();
        ctx.moveTo(fx + 4, GROUND_Y - 116);
        for (let s = 1; s <= 6; s++) {
          const px = fx + 4 + s * 7;
          ctx.lineTo(px, GROUND_Y - 116 + Math.sin(t * 7 + s * 0.9 + k) * 3 * (s / 6));
        }
        for (let s = 6; s >= 0; s--) {
          const px = fx + 4 + s * 7;
          ctx.lineTo(px, GROUND_Y - 92 + Math.sin(t * 7 + s * 0.9 + k + 0.4) * 3 * (s / 6));
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

export function renderLivingWorldFg(ctx, game) {
  const cfg = LIVING[game.stage?.id];
  if (!cfg || !cfg.grass) return;
  const t = game.time || 0;
  const off = (game.camX || 0) * 1.15;
  const spacing = 150;
  const first = Math.floor(off / spacing) - 1;
  ctx.save();
  for (let k = first; k < first + Math.ceil(VIEW_WIDTH / spacing) + 3; k++) {
    if (((k * 7919) >>> 0) % 3 === 0) continue; // sparse
    const bx = k * spacing - off + (((k * 131) >>> 0) % 50);
    const baseY = VIEW_HEIGHT + 4;
    const blades = 5;
    for (let b = 0; b < blades; b++) {
      const sway = Math.sin(t * 2.2 + k * 0.7 + b * 0.5) * 6;
      const hgt = 26 + ((k * 31 + b * 17) % 22);
      const x0 = bx + b * 5;
      ctx.fillStyle = b % 2 === 0 ? cfg.grass : cfg.grassHi;
      ctx.beginPath();
      ctx.moveTo(x0 - 3, baseY);
      ctx.quadraticCurveTo(x0 + sway * 0.4, baseY - hgt * 0.6, x0 + sway, baseY - hgt);
      ctx.quadraticCurveTo(x0 + sway * 0.4 + 2, baseY - hgt * 0.55, x0 + 3, baseY);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------- W4-M5.1: Icon cues replacing verbose world labels ----------------
// Secret wall: pulsing golden crack glow + deterministic falling grit (no text)
export function renderSecretWallCue(ctx, wx, wy, w, h, time, seed = 0) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4.2 + seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255, 216, 77, ${0.35 + pulse * 0.55})`;
  ctx.lineWidth = 2 + pulse * 2.5;
  ctx.shadowColor = '#ffd84d';
  ctx.shadowBlur = 6 + pulse * 10;
  ctx.beginPath();
  ctx.moveTo(wx + w * 0.25, wy + 12);
  ctx.lineTo(wx + w * 0.6, wy + h * 0.36);
  ctx.lineTo(wx + w * 0.35, wy + h * 0.62);
  ctx.lineTo(wx + w * 0.72, wy + h - 14);
  ctx.moveTo(wx + w * 0.6, wy + h * 0.36);
  ctx.lineTo(wx + w * 0.86, wy + h * 0.44);
  ctx.stroke();
  ctx.restore();
  // grit pebbles trickling down the crack
  ctx.save();
  ctx.fillStyle = '#c9a66b';
  for (let i = 0; i < 3; i++) {
    const cyc = (time * 0.9 + i * 0.37 + seed * 0.13) % 1;
    const gx = wx + w * (0.3 + 0.35 * hn(i + seed * 7.3)) + Math.sin(cyc * 6 + i) * 2;
    const gy = wy + h * 0.2 + cyc * h * 0.85;
    ctx.globalAlpha = 1 - cyc;
    ctx.fillRect(Math.round(gx), Math.round(gy), 3, 3);
  }
  ctx.restore();
}

// Shootable stalactite: pulsing crosshair reticle under the tip
export function renderShootReticle(ctx, x, y, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 6);
  const r = 8 + pulse * 3;
  ctx.save();
  ctx.strokeStyle = `rgba(142, 244, 255, ${0.55 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r - 5, y); ctx.lineTo(x - r + 3, y);
  ctx.moveTo(x + r - 3, y); ctx.lineTo(x + r + 5, y);
  ctx.moveTo(x, y - r - 5); ctx.lineTo(x, y - r + 3);
  ctx.moveTo(x, y + r - 3); ctx.lineTo(x, y + r + 5);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4d';
  ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  ctx.restore();
}

// Boardable vehicle: bouncing green down-arrow + minimal [E] key badge (touch: '上车')
export function renderBoardCue(ctx, x, y, time, touchMode = false) {
  const bob = Math.abs(Math.sin(time * 5)) * 7;
  const ay = y - bob;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b1a06';
  ctx.fillStyle = '#9dff6b';
  ctx.beginPath();
  ctx.moveTo(x - 6, ay - 14);
  ctx.lineTo(x + 6, ay - 14);
  ctx.lineTo(x + 6, ay - 4);
  ctx.lineTo(x + 12, ay - 4);
  ctx.lineTo(x, ay + 8);
  ctx.lineTo(x - 12, ay - 4);
  ctx.lineTo(x - 6, ay - 4);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  // [E] keycap badge (touch: '上车' capsule)
  const bw = touchMode ? 30 : 16;
  const bx = x + (touchMode ? 16 : 18), by = ay - 16;
  ctx.fillStyle = 'rgba(12, 20, 10, 0.82)';
  ctx.strokeStyle = '#9dff6b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx, by, bw, 16, 4); else ctx.rect(bx, by, bw, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eaffdc';
  ctx.font = touchMode ? '900 11px "Microsoft YaHei", sans-serif' : '900 11px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(touchMode ? '上车' : 'E', bx + bw / 2, by + 8.5);
  ctx.restore();
}
