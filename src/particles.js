// Arcade particle effects, Metal Slug layered explosions, beams, lightning, flames, bubbles & popups

import { drawStarFlare } from './render/vfxRenderer.js';
import { FX_SEQ } from './assets.js';

const MAX_PARTICLES = 280;
const MAX_CASINGS = 80;
const MAX_EXPLOSIONS = 28;
const MAX_POPUPS = 24;
const MAX_BEAMS = 24;
const MAX_BOLTS = 20;

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.casings = [];
    this.explosions = [];
    this.beams = [];
    this.bolts = [];
  }

  clear() {
    this.particles = [];
    this.popups = [];
    this.casings = [];
    this.explosions = [];
    this.beams = [];
    this.bolts = [];
  }

  addPopup(x, y, text, color = '#ffe55c', scale = 1) {
    // W4-M5.2: plain score numbers are compact/short-lived; big callouts (CRUSH!, HEAVY MG!...) get emphasis
    const str = String(text);
    const minor = scale <= 1 && /^[+\-x×]?\s*\d[\d,]*\s*(pts|PTS|分)?$/.test(str.trim());
    const life = minor ? 0.75 : 1.05;
    if (minor) {
      let n = 0;
      for (let i = this.popups.length - 1; i >= 0; i--) {
        if (this.popups[i].minor && ++n >= 6) { this.popups.splice(i, 1); break; }
      }
    }
    this.popups.push({
      x,
      y,
      vy: minor ? -40 : -48,
      text,
      color,
      scale,
      minor,
      major: !minor && (scale > 1 || /!$/.test(str)),
      life,
      maxLife: life,
    });
  }

  spawnLaserBeam(x1, y1, x2, y2, color = '#5cf2ff', width = 12, life = 0.14) {
    this.beams.push({ x1, y1, x2, y2, color, width, life, maxLife: life });
  }

  spawnLightningBolt(x1, y1, x2, y2, color = '#72f4ff', life = 0.2) {
    const segs = 6;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.bolts.push({ pts, color, life, maxLife: life });
  }

  spawnFlamePuff(x, y, vx, vy, radius = 14) {
    this.particles.push({
      type: 'flame',
      x,
      y,
      vx,
      vy,
      radius,
      color: Math.random() < 0.5 ? '#ff7b1a' : '#ffe359',
      life: 0.26 + Math.random() * 0.14,
      maxLife: 0.4,
      gravity: -65,
    });
  }

  spawnBubble(x, y, radius = 4) {
    this.particles.push({
      type: 'bubble',
      x,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: -(45 + Math.random() * 55),
      radius: radius + Math.random() * 3,
      life: 0.9 + Math.random() * 0.6,
      maxLife: 1.5,
      gravity: -12,
    });
  }

  spawnWoolPuff(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = 75 + Math.random() * 175;
      this.particles.push({
        type: 'smoke',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        radius: 5 + Math.random() * 6,
        color: Math.random() < 0.7 ? '#f7f3e6' : '#e5dcc3',
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        gravity: 340,
      });
    }
  }

  // P3: 弹壳按武器上色（默认黄铜，散弹红 #ff5247，电弧/磁轨青 #6bf0ff）
  spawnCasing(x, y, dir, color = '#f2c94c') {
    this.casings.push({
      x,
      y,
      color,
      bounces: 0,
      vx: -dir * (65 + Math.random() * 85),
      vy: -(110 + Math.random() * 90),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 18,
      life: 1.1 + Math.random() * 0.35,
      bounced: false,
    });
  }

  spawnMuzzleFlash(x, y, dirX, dirY, size = 14, color = '#fff6b0') {
    this.particles.push({
      type: 'flash',
      x,
      y,
      vx: dirX * 25,
      vy: dirY * 25,
      radius: size,
      color,
      life: 0.065,
      maxLife: 0.065,
    });
    for (let i = 0; i < 4; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const angle = Math.atan2(dirY, dirX) + spread;
      const spd = 90 + Math.random() * 140;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: 2 + Math.random() * 2,
        color: i % 2 === 0 ? '#ffd84d' : '#ff7b29',
        life: 0.14 + Math.random() * 0.1,
        maxLife: 0.24,
        gravity: 220,
      });
    }
  }

  spawnHitSparks(x, y, color = '#ffd84d', count = 7) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        radius: 2 + Math.random() * 2.5,
        color: i % 2 === 0 ? color : '#ffffff',
        life: 0.22 + Math.random() * 0.16,
        maxLife: 0.38,
        gravity: 340,
      });
    }
  }

  // W4-M1: directional hit spray — fan of sparks flying along the bullet's travel direction
  spawnDirectionalSparks(x, y, dir = 1, color = '#ffd84d', count = 7) {
    const base = dir >= 0 ? 0 : Math.PI;
    for (let i = 0; i < count; i++) {
      const a = base + (Math.random() - 0.5) * 1.25;
      const spd = 140 + Math.random() * 260;
      this.particles.push({
        type: 'streak',
        x,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        radius: 1.6 + Math.random() * 1.6,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.16 + Math.random() * 0.14,
        maxLife: 0.3,
        gravity: 520,
      });
    }
  }

  // W4-M1: expanding impact ring (hit flash) sized by weapon class
  spawnImpactRing(x, y, color = '#fff2a8', size = 10) {
    this.particles.push({
      type: 'ring', x, y, vx: 0, vy: 0, radius: size, color,
      life: 0.16, maxLife: 0.16, gravity: 0, fxRing: true,
    });
  }

  // P1: 大型双层扩散冲击波环（用于 Boss 破甲 / Boss 终结核爆 / 机械爆裂）
  spawnShockwave(x, y, maxRadius = 110, color = '#ffd84d', dur = 0.28) {
    this.particles.push({
      type: 'shockwave',
      x, y, vx: 0, vy: 0,
      radius: maxRadius,
      color,
      life: dur,
      maxLife: dur,
      gravity: 0,
    });
  }

  spawnWoodSplinters(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 90 + Math.random() * 220;
      this.particles.push({
        type: 'debris',
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 28,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        w: 6 + Math.random() * 7,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 14,
        color: i % 3 === 0 ? '#d29349' : i % 3 === 1 ? '#8a5221' : '#f2c14e',
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        gravity: 620,
      });
    }
  }

  spawnDust(x, y, count = 5, color = '#d8ccb2') {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        type: 'smoke',
        x: x + (Math.random() - 0.5) * 18,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 55,
        vy: -(18 + Math.random() * 35),
        radius: 5 + Math.random() * 6,
        color,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        gravity: -20,
      });
    }
  }

  spawnSmoke(x, y, dark = true, radius = 9) {
    this.particles.push({
      type: 'smoke',
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 24,
      vy: -(35 + Math.random() * 35),
      radius,
      color: dark ? '#41464d' : '#cfd6de',
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
      gravity: -15,
    });
  }

  spawnWoolClumps(x, y) {
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 80 + Math.random() * 160;
      this.particles.push({
        type: 'sprite', key: `fxFXDEBRIS_0${6 + (i % 3)}`, h: 14 + Math.random() * 6,
        x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 40,
        rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 10,
        life: 0.7 + Math.random() * 0.3, maxLife: 1.0, gravity: 520,
      });
    }
  }

  spawnExplosion(x, y, scale = 1.0) {
    const tier = scale < 0.7 ? 'FXS' : scale < 1.1 ? 'FXM' : scale < 2.2 ? 'FXL' : 'FXXL';
    const life = { FXS: 0.40, FXM: 0.55, FXL: 0.80, FXXL: 1.10 }[tier];
    this.explosions.push({
      x,
      y,
      scale,
      tier,
      life,
      maxLife: life,
      seed: Math.random() * 100,
    });

    if (tier === 'FXL' || tier === 'FXXL') {
      this.particles.push({
        type: 'smokecol', key: 'FXSMOKE', x, y: y + 20 * scale, vx: 0, vy: 0,
        life: 1.2, maxLife: 1.2, gravity: 0, scale,
      });
      const nd = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nd; i++) {
        const a = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
        const spd = (110 + Math.random() * 220) * Math.min(1.5, scale);
        this.particles.push({
          type: 'sprite', key: `fxFXDEBRIS_0${3 + (i % 3)}`, h: 12 + Math.random() * 8,
          x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 60,
          rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 14,
          life: 0.65 + Math.random() * 0.35, maxLife: 1.0, gravity: 620,
        });
      }
    }

    const smokeCount = Math.floor(5 * scale);
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (30 + Math.random() * 120) * scale;
      this.particles.push({
        type: 'smoke',
        x: x + (Math.random() - 0.5) * 20 * scale,
        y: y + (Math.random() - 0.5) * 20 * scale,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50 * scale,
        radius: (10 + Math.random() * 14) * scale,
        color: i % 3 === 0 ? '#2b2d31' : i % 3 === 1 ? '#57504b' : '#ff9f38',
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77,
        gravity: -40,
      });
    }

    const sparkCount = Math.floor(7 * scale);
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (110 + Math.random() * 240) * scale;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 80,
        radius: 2.5 + Math.random() * 3,
        color: i % 2 === 0 ? '#fff282' : '#ff551a',
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
        gravity: 480,
      });
    }
  }

  update(dt, groundY) {
    if (this.particles.length > MAX_PARTICLES) this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    if (this.casings.length > MAX_CASINGS) this.casings.splice(0, this.casings.length - MAX_CASINGS);
    if (this.explosions.length > MAX_EXPLOSIONS) this.explosions.splice(0, this.explosions.length - MAX_EXPLOSIONS);
    if (this.popups.length > MAX_POPUPS) this.popups.splice(0, this.popups.length - MAX_POPUPS);
    if (this.beams.length > MAX_BEAMS) this.beams.splice(0, this.beams.length - MAX_BEAMS);
    if (this.bolts.length > MAX_BOLTS) this.bolts.splice(0, this.bolts.length - MAX_BOLTS);

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].life -= dt;
      if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'debris' || p.type === 'sprite') {
        p.rot += p.vrot * dt;
        if (p.y > groundY) {
          p.y = groundY;
          p.vy *= -0.35;
          p.vx *= 0.65;
        }
      }
    }

    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.casings.splice(i, 1);
        continue;
      }
      c.vy += 680 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      if (c.y >= groundY - 2) {
        c.y = groundY - 2;
        if ((c.bounces || 0) < 2) {
          // P3: 允许弹跳 2 次，每次衰减 0.45
          c.vy = -Math.abs(c.vy) * 0.45;
          c.vx *= 0.6;
          c.vrot *= 0.5;
          c.bounces = (c.bounces || 0) + 1;
          c.bounced = true;
        } else {
          c.vy = 0;
          c.vx *= Math.pow(0.85, dt * 60);
          c.vrot = 0;
          // 落地停住后留存 0.35s 再淡出
          if (!c.settled) { c.settled = true; c.life = Math.min(Math.max(c.life, 0.35), 0.55); }
        }
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.94, dt * 60);
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  render(ctx, camX, images) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Brass bullet casings
    for (const c of this.casings) {
      const sx = c.x - camX;
      if (sx < -20 || sx > 980) continue;
      ctx.save();
      ctx.translate(sx, c.y);
      ctx.rotate(c.rot);
      if (c.life < 0.2) ctx.globalAlpha = Math.max(0, c.life / 0.2);
      // P3: 1px 深色描边 + 按武器弹壳色填充 + 白色高光点
      ctx.fillStyle = '#1b140d';
      ctx.fillRect(-4, -2.5, 8, 5);
      ctx.fillStyle = c.color || '#f2c94c';
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -1.5, 1, 1);
      ctx.restore();
    }

    // High-energy Plasma Laser Beams (multi-layered additive glow + harmonic wave + endpoint flares)
    for (const bm of this.beams) {
      const ratio = Math.max(0, bm.life / bm.maxLife);
      const alpha = Math.min(1, ratio * 1.4);
      const sx1 = bm.x1 - camX;
      const sy1 = bm.y1;
      const sx2 = bm.x2 - camX;
      const sy2 = bm.y2;
      const dx = sx2 - sx1;
      const dy = sy2 - sy1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const baseW = bm.width * (0.65 + ratio * 0.55);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // Layer 1: Wide feathered outer bloom
      ctx.globalAlpha = alpha * 0.22;
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = baseW * 2.4;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      // Layer 2: Main plasma body
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = baseW * 1.15;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      // Layer 3: Pulsing helical energy filament wrapping the beam
      const segs = Math.max(8, Math.min(28, Math.round(len / 28)));
      const phase = (bm.maxLife - bm.life) * 48;
      ctx.globalAlpha = alpha * 0.65;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, baseW * 0.16);
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const env = Math.sin(f * Math.PI);
        const off = Math.sin(f * Math.PI * 5 - phase) * baseW * 0.42 * env;
        const px = sx1 + dx * f + nx * off;
        const py = sy1 + dy * f + ny * off;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Layer 4: Incandescent white core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, baseW * 0.36 * ratio);
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
      ctx.restore();

      // Endpoint muzzle & impact star flares
      drawStarFlare(ctx, sx1, sy1, baseW * 1.35, baseW * 0.28, '#ffffff', bm.color, alpha * 0.9, phase * 0.12);
      drawStarFlare(ctx, sx2, sy2, baseW * 1.05, baseW * 0.22, '#ffffff', bm.color, alpha * 0.75, -phase * 0.12);
    }

    // Electric Tesla Bolts (additive ion glow + core + crackling micro-branches)
    for (const bolt of this.bolts) {
      const ratio = Math.max(0, bolt.life / bolt.maxLife);
      const alpha = Math.min(1, ratio * 1.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const traceBolt = () => {
        ctx.beginPath();
        bolt.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x - camX, pt.y);
          else ctx.lineTo(pt.x - camX, pt.y);
        });
      };

      // Wide electric halo
      ctx.globalAlpha = alpha * 0.28;
      ctx.strokeStyle = bolt.color;
      ctx.lineWidth = 14;
      traceBolt();
      ctx.stroke();

      // Main arc
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = bolt.color;
      ctx.lineWidth = 5.5;
      traceBolt();
      ctx.stroke();

      // White-hot core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      traceBolt();
      ctx.stroke();

      // Crackling micro-branches off mid nodes
      if (bolt.pts.length >= 4) {
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = bolt.color;
        ctx.lineWidth = 1.6;
        for (let i = 1; i < bolt.pts.length - 1; i += 2) {
          const p = bolt.pts[i];
          const px = p.x - camX;
          const dir = i % 4 === 1 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(px, p.y);
          ctx.lineTo(px + dir * 12, p.y - 10 * dir);
          ctx.lineTo(px + dir * 22, p.y - 4 * dir);
          ctx.stroke();
        }
      }
      ctx.restore();

      const lastPt = bolt.pts[bolt.pts.length - 1];
      if (lastPt) {
        drawStarFlare(ctx, lastPt.x - camX, lastPt.y, 14 * ratio, 3, '#ffffff', bolt.color, alpha * 0.85, ratio * 6);
      }
    }

    // Particles
    for (const p of this.particles) {
      const sx = p.x - camX;
      if (sx < -60 || sx > 1020) continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.type === 'smoke' ? ratio * 0.78 : Math.min(1, ratio * 1.4);

      if (p.type === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius * (1.35 - ratio * 0.45), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'flame') {
        ctx.fillStyle = ratio > 0.5 ? '#fff38a' : p.color;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius * (0.6 + (1 - ratio) * 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'bubble') {
        ctx.strokeStyle = 'rgba(180, 245, 255, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fillRect(sx - p.radius * 0.4, p.y - p.radius * 0.4, 2, 2);
      } else if (p.type === 'flash') {
        ctx.fillStyle = p.color === '#fff6b0' ? '#ff9d2e' : p.color;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius * 0.62, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'smokecol') {
        const n = FX_SEQ.FXSMOKE;
        const fi = Math.min(n - 1, Math.floor((1 - ratio) * n));
        const im = images && images[`fxFXSMOKE_${String(fi + 1).padStart(2, '0')}`];
        if (im) {
          const dh = 120 * Math.max(0.75, Math.min(1.4, p.scale / 1.8));
          const dw = dh * im.width / im.height;
          ctx.globalAlpha = 1;
          ctx.drawImage(im, Math.round(sx - dw / 2), Math.round(p.y - dh), Math.round(dw), Math.round(dh));
        }
      } else if (p.type === 'sprite') {
        const im = images && images[p.key];
        if (im) {
          const dh = p.h, dw = dh * im.width / im.height;
          ctx.save();
          ctx.translate(Math.round(sx), Math.round(p.y));
          ctx.rotate(p.rot);
          ctx.drawImage(im, Math.round(-dw / 2), Math.round(-dh / 2), Math.round(dw), Math.round(dh));
          ctx.restore();
        }
      } else if (p.type === 'ring' && p.fxRing && images && images.fxFXS_01) {
        const fi = Math.min(3, Math.floor((1 - ratio) * 4));
        const im = images[`fxFXS_0${fi + 1}`];
        if (im) {
          const dh = p.radius * 3.2, dw = dh * im.width / im.height;
          ctx.globalAlpha = 1;
          ctx.drawImage(im, Math.round(sx - dw / 2), Math.round(p.y - dh / 2), Math.round(dw), Math.round(dh));
        }
      } else if (p.type === 'ring') {
        const t = 1 - ratio;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 3.5 * ratio);
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius * (0.45 + t * 1.25), 0, Math.PI * 2);
        ctx.stroke();
        if (t < 0.35) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, p.y, p.radius * 0.42 * (1 - t), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.type === 'shockwave') {
        const t = 1 - ratio;
        const ease = 1 - Math.pow(1 - t, 3); // cubic ease-out
        const r = Math.max(8, p.radius * (0.12 + 0.88 * ease));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, ratio * 0.9);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, 7 * ratio);
        ctx.beginPath();
        ctx.arc(sx, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
        // 内圈纯白锐边
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 3 * ratio);
        ctx.beginPath();
        ctx.arc(sx, p.y, r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'streak') {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const len = Math.min(14, sp * 0.03);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.radius;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, p.y);
        ctx.lineTo(sx - (p.vx / sp) * len, p.y - (p.vy / sp) * len);
        ctx.stroke();
      } else if (p.type === 'debris') {
        ctx.save();
        ctx.translate(sx, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = '#1b140d';
        ctx.fillRect(-p.w / 2 - 1, -p.h / 2 - 1, p.w + 2, p.h + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;

    // Multi-layered cartoon explosions
    for (const e of this.explosions) {
      const sx = e.x - camX;
      if (sx < -160 || sx > 1120) continue;
      const t = 1 - e.life / e.maxLife;
      const seq = images && e.tier && images[`fx${e.tier}_01`] ? FX_SEQ[e.tier] : 0;
      if (seq) {
        const fi = Math.min(seq - 1, Math.floor(t * seq));
        const im = images[`fx${e.tier}_${String(fi + 1).padStart(2, '0')}`];
        if (im) {
          const base = { FXS: [56, 0.5], FXM: [104, 1.0], FXL: [168, 1.8], FXXL: [280, 3.0] }[e.tier];
          const dh = base[0] * Math.max(0.75, Math.min(1.35, e.scale / base[1]));
          const dw = dh * im.width / im.height;
          ctx.drawImage(im, Math.round(sx - dw / 2), Math.round(e.y - dh / 2), Math.round(dw), Math.round(dh));
          continue;
        }
      }
      const r = (20 + t * 56) * e.scale;
      const alpha = Math.max(0, 1 - t * 1.15);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fff199';
      ctx.lineWidth = Math.max(1, (1 - t) * 5 * e.scale);
      ctx.beginPath();
      ctx.arc(sx, e.y, r * 1.15, 0, Math.PI * 2);
      ctx.stroke();

      const puffs = 7;
      for (let i = 0; i < puffs; i++) {
        const ang = (i / puffs) * Math.PI * 2 + e.seed;
        const dist = r * 0.42 * t;
        const px = sx + Math.cos(ang) * dist;
        const py = e.y + Math.sin(ang) * dist - t * 14 * e.scale;
        const pr = r * (0.48 - t * 0.14);

        ctx.fillStyle = '#1f0d06';
        ctx.beginPath();
        ctx.arc(px, py, pr + 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = t < 0.35 ? '#ff5514' : '#e03e12';
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = t < 0.4 ? '#ffca28' : '#ff8c1a';
        ctx.beginPath();
        ctx.arc(px, py - pr * 0.12, pr * 0.72, 0, Math.PI * 2);
        ctx.fill();

        if (t < 0.55) {
          ctx.fillStyle = '#fff9c4';
          ctx.beginPath();
          ctx.arc(px, py - pr * 0.2, pr * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Floating arcade popups
    for (const pop of this.popups) {
      const sx = pop.x - camX;
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 2.2);
      const age = pop.maxLife - pop.life;
      // pop-in bounce: overshoot then settle
      const bounce = age < 0.2 ? 1 + Math.sin((age / 0.2) * Math.PI) * (pop.major ? 0.45 : 0.3) : 1;
      const base = pop.minor ? 12 : pop.major ? 19 : 16;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sx, pop.y);
      ctx.scale(bounce, bounce);
      ctx.font = `900 ${Math.round(base * pop.scale)}px Impact, "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = pop.minor ? 3 : 4;
      ctx.strokeStyle = '#000';
      if (pop.major) {
        ctx.shadowColor = pop.color;
        ctx.shadowBlur = 10;
      }
      ctx.strokeText(pop.text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }
}
