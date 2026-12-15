// Classic SNK Neo Geo Metal Slug Arcade HUD, 8-Stage Mission Select Title Screen, Boss Warning & Victory

import { introFill } from './bosses/bossIntro.js';
import { fontPx, isTouchFont } from './render/fontScale.js';
import { STAGES, WORLD_WIDTH, VIEW_WIDTH, VIEW_HEIGHT } from './level.js';
import { getSelectedCharacter, resolveCharacterSpriteKey } from './systems/characters.js';
import { getHpTier, getPlayerHearts } from './systems/hpTier.js';
import { SCORING_CFG } from './systems/scoring.js';
import { vehicleDef, vehicleShortName, VEHICLE_CELL_HP } from './systems/vehicles.js';
import { isHardModeUnlocked, getSelectedDifficulty, isHardModeActive } from './systems/difficulty.js';
import { hasAbility } from './systems/frogAbilities.js';
import { BASE_WEAPON_AMMO, FUSION_WEAPONS, isFusionWeapon, getUpgradedBaseAmmo, computeFusionAmmo } from './systems/fusion.js';

// Polish E2/E3/E5/E8 可调常量
const VEHICLE_HUD_TOUCH_EXTRA_W = 46; // 触屏载具栏横向增量(px)，避免主炮字样撞上冲撞键帽
const BANNER_MIN_X_DESKTOP = 318;     // 非主横幅桌面左界(避开 statsPanel x<=312)
const BANNER_MIN_X_TOUCH = 370;       // 非主横幅触屏左界(避开 statsPanel x<=364)
const BANNER_MAX_X = 826;             // 非主横幅右界(避开 goArrow x=831)
const LOW_AMMO_RATIO = 0.2;           // 特种枪低弹预警阈值(剩余<=max(5, ceil(base*0.2)))
const LOW_AMMO_BLINK_HZ = 6;          // 特种枪低弹红闪频率(Hz)
const LIVES_FLASH_SEC = 0.6;          // 掉命后 LIVES 文字放大闪红时长(s)

export const WEAPON_LABELS = {
  P: { name: 'PISTOL', cn: '青蛙步枪', color: '#e6edf5' },
  H: { name: 'TADPOLE GATLING', cn: '蝌蚪连珠炮', color: '#ffd84d', iconKey: 'iconWH' },
  S: { name: 'REED SCATTER', cn: '芦苇散弹', color: '#ff8a2b', iconKey: 'iconWS' },
  R: { name: 'LILY MISSILE', cn: '荷叶飞弹', color: '#ff4b3e', iconKey: 'iconWR' },
  L: { name: 'FIREFLY BEAM', cn: '萤光束', color: '#5cf2ff', iconKey: 'iconWL' },
  F: { name: 'CHILI BLAZE', cn: '辣椒喷火', color: '#ff6e2b', iconKey: 'iconWF' },
  C: { name: 'THUNDER CROAK', cn: '雷鸣电弧', color: '#fff04d', iconKey: 'iconWC' },
  G: { name: 'GNAT SWARM', cn: '蚊群追踪弹', color: '#d67bff', iconKey: 'iconWG' },
  FS: { name: 'DRAGON BREATH', cn: '龙息霰弹 [融合]', color: '#ff6a1a', iconKey: 'iconFFS' },
  LC: { name: 'PRISM CHAIN', cn: '棱镜链光 [融合]', color: '#5cf2ff', iconKey: 'iconFLC' },
  GR: { name: 'HIVE MISSILE', cn: '蜂巢导弹 [融合]', color: '#ffd24d', iconKey: 'iconFGR' },
  HC: { name: 'RAILGUN MG', cn: '磁轨机枪 [融合]', color: '#72f4ff', iconKey: 'iconFHC' },
};

// W2-M1: Difficulty Toggle Pill Rect on Title Screen
export function getDifficultyPillRect(touch = false) {
  return touch ? { x: VIEW_WIDTH - 196, y: 192, w: 174, h: 56 } : { x: VIEW_WIDTH - 196, y: 196, w: 174, h: 30 };
}

// 标题页所有可点胶囊矩形（画面与 game.js 命中判定共用）。触屏：高度 56 逻辑 px（x 约 0.72 缩放 ≈ 40 CSS px）。
export function getTitleRects(touch = false) {
  if (!touch) {
    return {
      char: { x: 22, y: 148, w: 194, h: 38 }, village: { x: VIEW_WIDTH - 196, y: 148, w: 174, h: 38 },
      daily: { x: 230, y: 152, w: 120, h: 32 }, boss: { x: 358, y: 152, w: 126, h: 32 },
      endless: { x: 492, y: 152, w: 126, h: 32 }, codex: { x: 626, y: 152, w: 120, h: 32 },
      diff: getDifficultyPillRect(false),
      start: { x: 275, y: 404, w: 410, h: 46 },
      arcade: { x: 78, y: 408, w: 178, h: 38 }, intro: { x: 704, y: 408, w: 178, h: 38 },
    };
  }
  return {
    char: { x: 22, y: 130, w: 194, h: 56 }, village: { x: VIEW_WIDTH - 196, y: 130, w: 174, h: 56 },
    daily: { x: 230, y: 130, w: 120, h: 56 }, boss: { x: 358, y: 130, w: 126, h: 56 },
    endless: { x: 492, y: 130, w: 126, h: 56 }, codex: { x: 626, y: 130, w: 120, h: 56 },
    diff: getDifficultyPillRect(true),
    start: { x: 275, y: 408, w: 410, h: 56 },
    arcade: { x: 78, y: 408, w: 178, h: 56 }, intro: { x: 704, y: 408, w: 178, h: 56 },
  };
}

// Interactive stage card layout on Title Screen (2 rows x 4 columns)
export function getStageCardRects(touch = false) {
  const rects = [];
  const cols = 4;
  const cardW = 196;
  const cardH = touch ? 56 : 54;
  const gapX = 14;
  const gapY = touch ? 8 : 10;
  const totalW = cols * cardW + (cols - 1) * gapX;
  const startX = (VIEW_WIDTH - totalW) / 2;
  const startY = touch ? 254 : 236;
  for (let i = 0; i < STAGES.length; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    rects.push({
      index: i,
      x: startX + c * (cardW + gapX),
      y: startY + r * (cardH + gapY),
      w: cardW,
      h: cardH,
    });
  }
  return rects;
}

// 载具提示里的键盘说法 -> 触屏说法（桌面原文不变）
function touchVehicleHint(h) {
  return h.replace('按住↓', '摇杆下拉 ').replace('双击↓', '点【舌】').replace('双击→', '点【舌】')
    .replace(/^L /, '点【手雷】').replace('长按跳', '长按【跳】');
}

function drawOutlinedText(ctx, text, x, y, font, fill, stroke = '#000', lineWidth = 4, align = 'left') {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function renderTitleScreen(ctx, assets, time, highScore, selectedStage = 0, game = null) {
  const stage = STAGES[selectedStage] || STAGES[0];
  const bgImg = selectedStage === 0
    ? assets.images.titleKeyart
    : (assets.images[stage.farBgKey] || assets.images.titleKeyart);

  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  } else {
    ctx.fillStyle = '#182230';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Dramatic vignette for crisp readability over any biome preview
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.78)');
  grad.addColorStop(0.38, 'rgba(6, 10, 18, 0.35)');
  grad.addColorStop(0.68, 'rgba(6, 10, 18, 0.65)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Arcade Metallic Logo: FROG SLUG
  const bob = Math.sin(time * 3.2) * 2.5;
  ctx.save();
  ctx.translate(VIEW_WIDTH / 2, 78 + bob);
  const logoGrad = ctx.createLinearGradient(0, -40, 0, 28);
  logoGrad.addColorStop(0, '#fff7ad');
  logoGrad.addColorStop(0.42, '#ffb703');
  logoGrad.addColorStop(0.55, '#e85d04');
  logoGrad.addColorStop(1, '#ffe066');

  drawOutlinedText(ctx, 'FROG SLUG', 0, 8, '900 italic 68px Impact, "Arial Black", sans-serif', logoGrad, '#150900', 10, 'center');

  // Subtitle pill (W4-M5.4: shorter tagline)
  ctx.fillStyle = 'rgba(14, 24, 20, 0.78)';
  ctx.strokeStyle = 'rgba(255, 216, 77, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-170, 22, 340, 28, 6);
  ctx.fill();
  ctx.stroke();
  drawOutlinedText(ctx, '蛙弹头 · 小青蛙大战山羊帝国', 0, 42, '900 16px "Microsoft YaHei", Consolas, sans-serif', '#b8ff6b', '#071405', 4, 'center');
  ctx.restore();

  // Top bar
  drawOutlinedText(ctx, `HI-SCORE  ${String(highScore).padStart(7, '0')}`, VIEW_WIDTH / 2, 24, '900 14px Consolas, monospace', '#ffd84d', '#000', 4, 'center');
  drawOutlinedText(ctx, '1UP', 24, 24, '900 14px Consolas, monospace', '#7dff6b', '#000', 4, 'left');

  // W4-M5.4 / W6-ART3: secondary entries with crisp pixel icons (hit rects unchanged, see game.js title click)
  const touch = !!game?.input?.touchMode;
  const T = getTitleRects(touch);
  const tImgs = game?.assets?.images;
  const capsule = (x, y, w, h, icon, label, key, col, iconKey = null) => {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 20, 30, 0.62)';
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;
    const iImg = iconKey && tImgs?.[iconKey];
    if (iImg) {
      const sz = Math.min(22, h - 10);
      ctx.drawImage(iImg, x + 10, y + (h - sz) / 2, sz, sz);
    } else {
      ctx.textAlign = 'left';
      ctx.font = '900 14px "Segoe UI Symbol", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = col;
      ctx.fillText(icon, x + 12, y + h / 2 + 5);
    }
    ctx.textAlign = 'left';
    ctx.font = '700 12px "Microsoft YaHei", Consolas, sans-serif';
    ctx.fillStyle = '#b4bfcc';
    ctx.fillText(label, x + 34, y + h / 2 + 4);
    if (!touch) { // 触屏没有键盘，快捷键小字隐藏
      ctx.font = '700 10px Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(180, 191, 204, 0.6)';
      ctx.fillText(key, x + w - 12, y + h / 2 + 4);
    }
    ctx.restore();
  };

  const ch = getSelectedCharacter(game);
  const cap = (r, icon, label, key, col, iconKey = null) => capsule(r.x, r.y, r.w, r.h, icon, label, key, col, iconKey);
  cap(T.char, '☺', `主角 ${ch.short}`, 'Tab', ch.accent || '#7dff6b', 'art3_ui_char');
  if (game && game._charLockHintTimer > 0) {
    const hy = touch ? 192 : 191;
    const hw = 368;
    const hh = 24;
    ctx.save();
    ctx.globalAlpha = Math.min(1, game._charLockHintTimer * 2.5);
    ctx.fillStyle = 'rgba(12, 18, 28, 0.92)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(T.char.x, hy, hw, hh, 6);
    ctx.fill();
    ctx.stroke();
    drawOutlinedText(ctx, '当前仅解锁经典绿蛙 · 通关1关解锁箭毒蛙 / 救6蛙解锁大牛蛙', T.char.x + 10, touch ? 208 : 207, '700 11px "Microsoft YaHei", Consolas, sans-serif', '#ffe999', '#000', 3, 'left');
    ctx.restore();
  }
  cap(T.village, '⌂', '蛙村基地', 'V', '#9fd77a', 'art3_ui_village');
  cap(T.daily, '☀', '每日', 'F1', '#7fc9d4', 'art3_ui_daily');
  cap(T.boss, '☠', 'BOSS连战', 'F2', '#d49a6a', 'art3_ui_boss');
  cap(T.endless, '∞', '无尽羊潮', 'F3', '#d4bd6a', 'art3_ui_endless');
  cap(T.codex, '❖', '图鉴', 'C', '#b79ad4', 'art3_ui_codex');

  // Stage select header (compact)
  if (!touch) drawOutlinedText(ctx, '选择关卡  ← → / 1-8', VIEW_WIDTH / 2 - 40, 218, '700 12px "Microsoft YaHei", Consolas, sans-serif', 'rgba(255, 234, 122, 0.75)', '#000', 3, 'center');

  // W2-M1: Difficulty Toggle Capsule (Normal / Hard [H])
  {
    const dRect = T.diff;
    const hardUnlocked = isHardModeUnlocked(game);
    const isHardSel = hardUnlocked && getSelectedDifficulty(game) === 'hard';
    capsule(
      dRect.x, dRect.y, dRect.w, dRect.h,
      !hardUnlocked ? '🔒' : isHardSel ? '★' : '☆',
      !hardUnlocked ? '通关解锁困难' : isHardSel ? '困难' : '普通',
      'H',
      !hardUnlocked ? '#6e7888' : isHardSel ? '#ff6b6b' : '#7fb9d4',
      !hardUnlocked ? 'art3_ui_lock' : isHardSel ? 'art3_ui_star_on' : 'art3_ui_star_off',
    );
  }

  // 8 Stage Selector Cards (2x4)
  const rects = getStageCardRects(touch);
  const stageColors = ['#7dff6b', '#ffc84d', '#4df2c9', '#b88aff', '#4da6ff', '#38e8ff', '#8cd4ff', '#e07bff'];

  for (const rc of rects) {
    const st = STAGES[rc.index];
    const isSel = rc.index === selectedStage;
    const accent = stageColors[rc.index];
    const unlocked = game && game.saveSystem
      ? game.saveSystem.isStageUnlocked(rc.index, STAGES, game.unlockAll)
      : true;
    const rec = game && game.save && game.save.stages ? game.save.stages[st.id] : null;
    const medalCount = rec && rec.medals ? rec.medals.length : 0;
    const bestRank = rec && rec.bestRank ? rec.bestRank : null;

    ctx.save();
    ctx.fillStyle = !unlocked
      ? 'rgba(10, 12, 18, 0.72)'
      : isSel ? 'rgba(34, 48, 28, 0.94)' : 'rgba(12, 18, 28, 0.82)';
    ctx.strokeStyle = !unlocked
      ? 'rgba(90, 96, 110, 0.5)'
      : isSel ? '#ffe94d' : 'rgba(120, 145, 175, 0.65)';
    ctx.lineWidth = isSel ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(rc.x, rc.y, rc.w, rc.h, 7);
    ctx.fill();
    ctx.stroke();

    if (isSel && unlocked) {
      ctx.fillStyle = 'rgba(255, 232, 90, 0.16)';
      ctx.fillRect(rc.x + 2, rc.y + 2, rc.w - 4, rc.h - 4);
    }

    // Mini accent strip
    ctx.fillStyle = unlocked ? accent : '#4a5260';
    ctx.fillRect(rc.x + 4, rc.y + 6, 5, rc.h - 12);

    drawOutlinedText(
      ctx,
      `M${st.missionNum} · ${st.name}`,
      rc.x + 16,
      rc.y + 25,
      '900 15px "Microsoft YaHei", Consolas, sans-serif',
      !unlocked ? '#7a8494' : isSel ? '#fff899' : '#e6eff8',
      '#000',
      3,
      'left'
    );
    drawOutlinedText(
      ctx,
      unlocked ? `${medalCount}/5 奖章${bestRank ? ` · ${bestRank}级` : ''}` : '通关上一关解锁',
      rc.x + 16,
      rc.y + 44,
      '700 11px "Microsoft YaHei", Consolas, monospace',
      !unlocked ? '#707888' : isSel ? accent : '#95acc4',
      '#000',
      2.5,
      'left'
    );
    if (!unlocked && assets.images.medalLocked) {
      ctx.drawImage(assets.images.medalLocked, rc.x + rc.w - 32, rc.y + 12, 22, 28);
    } else if (unlocked && rec?.hardCleared) {
      const hRank = rec.hardBestRank ? ` ${rec.hardBestRank}` : '';
      ctx.fillStyle = 'rgba(148, 22, 26, 0.92)';
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(rc.x + rc.w - 60, rc.y + 5, 55, 17, 4);
      ctx.fill();
      ctx.stroke();
      drawOutlinedText(
        ctx,
        `★困难${hRank}`,
        rc.x + rc.w - 32.5,
        rc.y + 17,
        '900 10px "Microsoft YaHei", Consolas, sans-serif',
        '#ffe96b',
        '#000',
        2.5,
        'center'
      );
    }
    ctx.restore();
  }

  // Selected mission brief (compact, dim)
  drawOutlinedText(ctx, `${stage.name} — ${stage.subtitle}`, VIEW_WIDTH / 2, touch ? 392 : 384, '700 13px "Microsoft YaHei", Consolas, sans-serif', 'rgba(170, 240, 160, 0.85)', '#000', 3, 'center');

  // W4-M5.4 / E4: left breathing hero portrait + sparks (tucked into bottom-left corner clear of T.arcade)
  {
    const key = game ? resolveCharacterSpriteKey(game, 'frogIdle') : 'frogIdle';
    const img = assets.images[key] || assets.images.frogIdle;
    const breathe = Math.sin(time * 2.4);
    const px = 42;
    const footY = 534;
    ctx.save();
    const halo = ctx.createRadialGradient(px, footY - 44, 4, px, footY - 44, 62);
    halo.addColorStop(0, 'rgba(255, 190, 70, 0.30)');
    halo.addColorStop(1, 'rgba(255, 190, 70, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(px - 66, footY - 110, 132, 110);
    if (img) {
      const h = 88;
      const w = (img.width / img.height) * h;
      ctx.translate(px, footY);
      ctx.scale(1 - breathe * 0.015, 1 + breathe * 0.03);
      ctx.drawImage(img, -w / 2, -h, w, h);
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const cyc = (time * (0.45 + (i % 3) * 0.12) + i * 0.173) % 1;
      const sxp = px - 36 + ((i * 29) % 72) + Math.sin(time * 2 + i) * 4;
      const syp = footY - 8 - cyc * 92;
      ctx.globalAlpha = (1 - cyc) * 0.9;
      ctx.fillStyle = i % 2 ? '#ffd84d' : '#ff9a3c';
      const sz = 2 + (i % 3);
      ctx.fillRect(Math.round(sxp), Math.round(syp), sz, sz);
    }
    ctx.restore();
  }

  // W4-M5.4: giant breathing orange-gold START button (click anywhere outside other rects also starts)
  {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);
    const bw = 410;
    const bh = touch ? 56 : 46;
    const cx = VIEW_WIDTH / 2;
    const cy = touch ? 436 : 427;
    const sc = 1 + pulse * 0.04;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(255, 170, 40, 0.85)';
    ctx.shadowBlur = 14 + pulse * 16;
    const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
    bg.addColorStop(0, '#ffd04d');
    bg.addColorStop(0.5, '#ff8a1f');
    bg.addColorStop(1, '#d5520e');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 12);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 3;
    ctx.stroke();
    // glossy top highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-bw / 2 + 6, -bh / 2 + 4, bw - 12, bh * 0.38, 8);
    ctx.fill();
    drawOutlinedText(ctx, `▶ 开始战斗（第 ${stage.missionNum} 关）`, touch ? 0 : -10, 9, '900 24px "Microsoft YaHei", Impact, sans-serif', '#fffbe0', '#5a1e00', 5, 'center');
    if (!touch) { // tiny ENTER keycap（触屏隐藏）
      ctx.fillStyle = 'rgba(60, 20, 0, 0.55)';
      ctx.beginPath();
      ctx.roundRect(bw / 2 - 58, -9, 46, 18, 4);
      ctx.fill();
      ctx.font = '900 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText('ENTER', bw / 2 - 35, 4);
    }
    ctx.restore();
  }

  // W3-M2: Intro comic shortcut (low-saturation capsule, rect 704..882 x 408..446)
  cap(T.intro, '✎', '序章故事', 'I', '#c89ac0', 'art3_ui_story');
  // W6-M12: Arcade mode capsule (rect 78..256 x 408..446)
  cap(T.arcade, '★', '街机模式', 'F4', '#e0a860', 'art3_ui_arcade');
  {
    const top = game?.save?.records?.arcadeBoard?.[0];
    const topText = top ? `TOP ${top.name} ${top.score}` : '暂无纪录';
    if (game) game._titleArcadeTop = topText;
    // 触屏：纪录文字不压青蛙精灵，挪到开始按钮正下方
    drawOutlinedText(ctx, touch ? `街机 ${topText}` : topText, touch ? VIEW_WIDTH / 2 : 167, touch ? 492 : 462, '700 12px Consolas, "Microsoft YaHei", monospace', top ? '#ffd98a' : '#8e99a8', '#000', 3, 'center');
  }
}

function heartPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.95);
  ctx.bezierCurveTo(cx - r * 1.35, cy + r * 0.05, cx - r * 0.95, cy - r * 1.05, cx, cy - r * 0.35);
  ctx.bezierCurveTo(cx + r * 0.95, cy - r * 1.05, cx + r * 1.35, cy + r * 0.05, cx, cy + r * 0.95);
  ctx.closePath();
}

function drawHeartRow(ctx, game, player) {
  const tier = getHpTier(game);
  const n = getPlayerHearts(game, player);
  const per = (player.maxHp || 100) / n;
  const t = game.time || 0;
  const shake = game.hudHeartShake || 0;
  const low = tier.id === 'casual' ? player.hp <= 30 : player.hp <= per + 0.01;
  for (let i = 0; i < n; i++) {
    const fill = Math.max(0, Math.min(1, (player.hp - i * per) / per));
    let cx = 86 + i * 19;
    let cy = 45;
    if (shake > 0) {
      const amp = (shake / 0.45) * (i === game.hudHeartIdx ? 4 : 1.6);
      cx += Math.sin(t * 95 + i * 1.7) * amp;
      cy += Math.cos(t * 83 + i) * amp * 0.6;
    }
    const beat = low && fill > 0 ? 1 + Math.max(0, Math.sin(t * 7.5)) * 0.12 : 1;
    const r = 8 * beat;
    const hFull = game?.assets?.images?.art3_ui_heart_full;
    const hEmpty = game?.assets?.images?.art3_ui_heart_empty;
    ctx.save();
    if (hFull && hEmpty) {
      const sz = Math.round(18 * beat);
      const hx = cx - sz / 2;
      const hy = cy - sz / 2;
      ctx.drawImage(hEmpty, hx, hy, sz, sz);
      if (fill > 0) {
        if (fill >= 0.99) {
          ctx.drawImage(hFull, hx, hy, sz, sz);
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.rect(hx, hy, sz * fill, sz);
          ctx.clip();
          ctx.drawImage(hFull, hx, hy, sz, sz);
          ctx.restore();
        }
      }
    } else {
      heartPath(ctx, cx, cy, r);
      ctx.fillStyle = '#2a1418';
      ctx.fill();
      if (fill > 0) {
        ctx.save();
        heartPath(ctx, cx, cy, r);
        ctx.clip();
        ctx.fillStyle = fill >= 1 ? '#ff3b4a' : '#ff6a3d';
        ctx.fillRect(cx - r * 1.4, cy - r * 1.2, r * 2.8 * fill, r * 2.4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.42, cy - r * 0.35, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      heartPath(ctx, cx, cy, r);
      ctx.strokeStyle = fill > 0 ? '#ffe0e0' : '#6c5a60';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }
  // Heart shards flying off (screen space)
  if (game.hudFx && game.hudFx.length) {
    ctx.save();
    for (const f of game.hudFx) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2.2));
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = f.color;
      ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * 0.7);
      ctx.restore();
    }
    ctx.restore();
  }
}

// W4-M3.2: red edge hurt pulse + low-HP breathing corners (drawn under HUD panels)
function drawDangerVignette(ctx, game) {
  const pulse = game.hurtPulse || 0;
  const low = game.lowHpWarn ? 0.16 + (Math.sin((game.time || 0) * 3.2) * 0.5 + 0.5) * 0.16 : 0;
  const a = Math.max(low, (pulse / 0.25) * 0.42);
  if (a <= 0.005) return;
  const W = VIEW_WIDTH;
  const H = VIEW_HEIGHT;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.62);
  g.addColorStop(0, 'rgba(255, 0, 0, 0)');
  g.addColorStop(1, `rgba(220, 16, 24, ${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

const FORM_CN = { tadpole: '蝌蚪', balloon: '气球', frozen: '冰封' };
const FORM_ICON_KEY = { tadpole: 'formTadpole0', balloon: 'formBalloon0', frozen: 'formFrozen0' };
const _hudRects = [];
export function registerHudRect(r) { _hudRects.push({ ...r }); }
export function getLastHudRects() {
  return _hudRects.map((r) => ({ ...r }));
}

export function renderHud(ctx, game) {
  const { player, score, highScore, timer, powCount, slug, boss, banner, showGoArrow, time, stage } = game;
  drawDangerVignette(ctx, game);
  _hudRects.length = 0;
  const TW = isTouchFont() ? 52 : 0; // 触屏字号放大后加宽左上属性面板
  _hudRects.push({ id: 'portrait', x: 14, y: 10, w: 52, h: 80 }, { id: 'statsPanel', x: 70, y: 10, w: 242 + TW, h: 80 },
    { id: 'topCenter', x: VIEW_WIDTH / 2 - 100, y: 12, w: 200, h: 60 }, { id: 'topRight', x: VIEW_WIDTH - 224, y: 10, w: 210, h: 58 });

  // W3.0 Fix (Wave 2 Review): Compact Character Portrait Badge (14..66) + Stats Panel (70..312)
  // Leaves center x=315..645 completely clear for Timer, Mission Progress Bar & Extra Mode HUD!
  ctx.save();
  {
    const ch = getSelectedCharacter(game);
    const bx = 14;
    const by = 10;
    const bw = 52;
    const bh = 80;
    ctx.fillStyle = 'rgba(12, 17, 24, 0.86)';
    ctx.strokeStyle = ch.accent || '#7dff6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    const formImg = player.form ? game?.assets?.images?.[FORM_ICON_KEY[player.form]] : null;
    const pImg = formImg || game?.assets?.images?.[`${ch.spritePrefix}Idle`] || game?.assets?.images?.frogIdle;
    if (pImg) {
      const ph = 44;
      const pw = Math.min(44, (pImg.width / pImg.height) * ph);
      const phh = formImg ? Math.min(ph, (pImg.height / pImg.width) * pw) : ph;
      ctx.drawImage(pImg, bx + (bw - pw) / 2, by + 7 + (ph - phh) / 2, pw, phh);
    }
    const nameFont = '900 10px "Microsoft YaHei", Consolas, sans-serif';
    const nameCol = ch.accent || '#7dff6b';
    const nameChars = Array.from(ch.short);
    ctx.save();
    ctx.font = nameFont;
    const nameW = ctx.measureText(ch.short).width;
    ctx.restore();
    if (nameW <= bw - 2 || nameChars.length < 4) {
      drawOutlinedText(ctx, ch.short, bx + bw / 2, by + 71, nameFont, nameCol, '#000', 3, 'center');
    } else {
      // 触屏字号放大后一行放不下：拆成两行
      const half = Math.ceil(nameChars.length / 2);
      drawOutlinedText(ctx, nameChars.slice(0, half).join(''), bx + bw / 2, by + 62, nameFont, nameCol, '#000', 3, 'center');
      drawOutlinedText(ctx, nameChars.slice(half).join(''), bx + bw / 2, by + 77, nameFont, nameCol, '#000', 3, 'center');
    }
  }

  // Top-left Metal Slug style HUD stats panel (x=70..312)
  ctx.fillStyle = 'rgba(12, 17, 24, 0.82)';
  ctx.strokeStyle = '#6c809a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(70, 10, 242 + TW, 80, 6);
  ctx.fill();
  ctx.stroke();

  // Score & Lives
  drawOutlinedText(ctx, `1UP ${String(score).padStart(7, '0')}`, 78, 30, `900 ${fontPx(15, 16)}px Consolas, monospace`, '#fff275', '#000', 4);
  if ((game.hudLivesFlash || 0) > 0) {
    const k = Math.min(1, game.hudLivesFlash / LIVES_FLASH_SEC);
    const sc = 1 + 0.25 * k;
    const redBlink = Math.floor((game.time || 0) * 14) % 2 === 0;
    ctx.save();
    ctx.translate(304 + TW, 30);
    ctx.scale(sc, sc);
    drawOutlinedText(ctx, `LIVES x${player.lives}`, 0, 0, `900 ${fontPx(13, 16)}px Consolas, monospace`, redBlink ? '#ff4d4d' : '#ffe57a', '#000', 4, 'right');
    ctx.restore();
  } else {
    drawOutlinedText(ctx, `LIVES x${player.lives}`, 304 + TW, 30, `900 ${fontPx(13, 16)}px Consolas, monospace`, '#85ff6e', '#000', 4, 'right');
  }

  // W4-M3.2: 5 arcade frog hearts (20 HP each, partial fill) — shake & shatter on damage
  drawHeartRow(ctx, game, player);

  // Equipment Status Pills (Shield / Jetpack / Overdrive) with sprite icons
  let eqX = 196;
  const imgs = game?.assets?.images;
  if (player.shield > 0) {
    const shImg = imgs?.equipShield;
    if (shImg) {
      ctx.drawImage(shImg, eqX, 38, 14, 14);
      drawOutlinedText(ctx, `${Math.ceil(player.shield)}`, eqX + 16, 50, '900 10px Consolas, sans-serif', '#66f0ff', '#000', 3);
      eqX += 38;
    } else {
      drawOutlinedText(ctx, `盾:${Math.ceil(player.shield)}`, eqX, 50, '900 10px "Microsoft YaHei", Consolas, sans-serif', '#66f0ff', '#000', 3);
      eqX += 38;
    }
  }
  if (player.hasJetpack) {
    const jpImg = imgs?.equipJetpack;
    if (jpImg) {
      ctx.drawImage(jpImg, eqX, 38, 14, 14);
      drawOutlinedText(ctx, '喷', eqX + 15, 50, '900 10px "Microsoft YaHei", sans-serif', '#ffae42', '#000', 3);
      eqX += 29;
    } else {
      drawOutlinedText(ctx, '喷射', eqX, 50, '900 10px "Microsoft YaHei", sans-serif', '#ffae42', '#000', 3);
      eqX += 28;
    }
  }
  if (player.overdrive > 0) {
    const odImg = imgs?.equipOverdrive;
    if (odImg) {
      ctx.drawImage(odImg, eqX, 38, 14, 14);
      drawOutlinedText(ctx, `${Math.ceil(player.overdrive)}s`, eqX + 15, 50, '900 10px Consolas, sans-serif', '#ffe94d', '#000', 3);
    } else {
      drawOutlinedText(ctx, `狂${Math.ceil(player.overdrive)}s`, eqX, 50, '900 10px "Microsoft YaHei", Consolas, sans-serif', '#ffe94d', '#000', 3);
    }
  }

  // Weapon & Ammo + Bombs (E8: 6Hz low-ammo red flash + 18x18 framed grenade badge)
  const wInfo = WEAPON_LABELS[player.weapon] || WEAPON_LABELS.P;
  const ammoText = player.weapon === 'P' ? '∞' : String(player.ammo);
  const fIcon = wInfo.iconKey && imgs?.[wInfo.iconKey];
  const slimeN = player.slimeAmmo || 0;
  const wFont = slimeN > 0 ? '900 10px "Microsoft YaHei", Consolas, sans-serif' : `900 ${fontPx(12, 16)}px "Microsoft YaHei", Consolas, sans-serif`;
  const wText = (fIcon ? `${wInfo.cn} ${ammoText}` : `ARMS:${wInfo.cn} ${ammoText}`);
  const wX = fIcon ? 99 : 78;
  if (fIcon) ctx.drawImage(fIcon, 76, 60, 20, 20);
  let lowAmmo = false;
  if (player.weapon !== 'P') {
    const baseMax = isFusionWeapon(player.weapon)
      ? computeFusionAmmo(FUSION_WEAPONS[player.weapon], game.save)
      : (BASE_WEAPON_AMMO[player.weapon] ? getUpgradedBaseAmmo(player.weapon, game.save) : 30);
    lowAmmo = (player.ammo || 0) <= Math.max(5, Math.ceil(baseMax * LOW_AMMO_RATIO));
  }
  const lowBlink = lowAmmo && Math.floor((game.time || 0) * LOW_AMMO_BLINK_HZ) % 2 === 0;
  if (lowAmmo) {
    const wPrefix = fIcon ? wInfo.cn : `ARMS:${wInfo.cn}`;
    ctx.save();
    ctx.font = wFont;
    const pw = ctx.measureText(wPrefix).width;
    ctx.restore();
    drawOutlinedText(ctx, wPrefix, wX, 76, wFont, wInfo.color, '#000', 3);
    drawOutlinedText(ctx, ammoText, wX + pw + 4, 76, wFont, lowBlink ? '#ff3b3b' : '#ffe57a', '#000', 3);
  } else {
    drawOutlinedText(ctx, wText, wX, 76, wFont, wInfo.color, '#000', 3);
  }
  if (slimeN > 0) {
    ctx.save();
    ctx.font = wFont;
    const ww = ctx.measureText(wText).width;
    ctx.restore();
    drawOutlinedText(ctx, `+黏液×${slimeN}`, wX + ww + 4, 76, '900 10px "Microsoft YaHei", Consolas, sans-serif', '#b8ff5c', '#000', 3);
  }
  const bombImg = imgs?.propBombPickup;
  const bombRightX = 304 + TW;
  if (bombImg) {
    const bLabel = `×${player.bombs}`;
    ctx.save();
    ctx.font = `900 ${fontPx(12, 16)}px Consolas, monospace`;
    const bw = ctx.measureText(bLabel).width;
    const bxB = bombRightX - bw - 21;
    const byB = 61;
    ctx.fillStyle = 'rgba(26, 20, 12, 0.92)';
    ctx.strokeStyle = '#ffd46b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bxB, byB, 18, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(bombImg, bxB + 1, byB + 1, 16, 16);
    ctx.restore();
    drawOutlinedText(ctx, bLabel, bombRightX, 76, `900 ${fontPx(12, 16)}px Consolas, monospace`, '#ffb74d', '#000', 3, 'right');
  } else {
    drawOutlinedText(ctx, `BOMB:${player.bombs}`, bombRightX, 76, `900 ${fontPx(12, 16)}px Consolas, monospace`, '#ffb74d', '#000', 3, 'right');
  }

  // Rideable Vehicle HUD bar when piloting!
  if (player.inSlug && slug && slug.active) {
    const vdef = vehicleDef(slug.vehicleType);
    const vLabel = vehicleShortName(vdef);
    const vColor = vdef.color;
    const VTW = isTouchFont() ? VEHICLE_HUD_TOUCH_EXTRA_W : 0;
    ctx.fillStyle = 'rgba(16, 30, 26, 0.86)';
    ctx.strokeStyle = vColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    _hudRects.push({ id: 'vehicleBar', x: 14, y: 96, w: 265 + VTW, h: 32 });
    ctx.roundRect(14, 96, 265 + VTW, 32, 5);
    ctx.fill();
    ctx.stroke();

    drawOutlinedText(ctx, vLabel, 24, 116, '900 12px Consolas, monospace', vColor, '#000', 3);
    // 3 durability cells (1 cell = 45 hp, half-cells filled partially); last cell: red + blinking
    const cells = Math.max(0, slug.hp / VEHICLE_CELL_HP);
    const lastCell = cells > 0 && cells <= 1;
    const blinkOn = !lastCell || Math.floor((game.time || 0) * 6) % 2 === 0;
    for (let i = 0; i < 3; i++) {
      const cx = 106 + i * 32;
      const fill = Math.max(0, Math.min(1, cells - i));
      ctx.fillStyle = '#162018';
      ctx.fillRect(cx, 105, 30, 12);
      if (fill > 0 && blinkOn) {
        ctx.fillStyle = lastCell ? '#ff4c3b' : vColor;
        ctx.fillRect(cx + 1, 106, Math.round(28 * fill), 10);
      }
      ctx.strokeStyle = lastCell ? '#ff4c3b' : '#0a120c';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, 105.5, 29, 11);
    }
    if (vdef.cannon === 'splash') {
      // strider: tail-splash instead of ammo, with a cooldown bar under the label
      const tcd = slug.tail ? slug.tail.cd : 0;
      const ready = tcd <= 0;
      drawOutlinedText(ctx, '泼水', 210, 114, '900 12px "Microsoft YaHei", sans-serif', ready ? '#9be8ff' : '#8b99a3', '#000', 3);
      ctx.fillStyle = '#162018'; ctx.fillRect(208, 118, 44, 5);
      ctx.fillStyle = ready ? '#6ee3ff' : '#4a8fb0'; ctx.fillRect(208, 118, Math.round(44 * (1 - Math.min(1, tcd / 1.2))), 5);
      ctx.strokeStyle = '#0a120c'; ctx.lineWidth = 1; ctx.strokeRect(208.5, 118.5, 43, 4);
    } else {
      drawOutlinedText(ctx, `主炮:${slug.cannonAmmo}`, 210, 117, '900 12px "Microsoft YaHei", sans-serif', '#ffe57a', '#000', 3);
    }
    // F = abandon-vehicle ram keycap: green when ready, grey + seconds while cooling down
    const ramCd = game.vehicleRam ? game.vehicleRam.cd : 0;
    const ramX = 261 + VTW;
    ctx.fillStyle = ramCd > 0 ? '#3a4046' : '#2fbf5a';
    ctx.fillRect(ramX, 104, 16, 16);
    ctx.strokeStyle = ramCd > 0 ? '#6b757e' : '#b8ffcc';
    ctx.lineWidth = 1;
    ctx.strokeRect(ramX + 0.5, 104.5, 15, 15);
    const ramLbl = ramCd > 0 ? String(Math.ceil(ramCd)) : (game.input?.touchMode ? '冲' : 'F');
    const ramFont = game.input?.touchMode ? '900 11px "Microsoft YaHei", Consolas, monospace' : '900 11px Consolas, monospace';
    drawOutlinedText(ctx, ramLbl, ramX + 8, 117, ramFont, ramCd > 0 ? '#c9d1d8' : '#fff', '#000', 2, 'center');
    // special-move hint for the first 6s after boarding
    if (vdef.hint && game.mode?.type !== 'arcade' && (game.time || 0) - (slug.boardedAt ?? -99) < 6) {
      game._vehicleHintDraws = (game._vehicleHintDraws || 0) + 1; // debug counter (W6-M12 verify)
      const hintLine = game.input?.touchMode
        ? `${touchVehicleHint(vdef.hint)} · 【手雷】主炮 · 【冲撞】弃车`
        : `${vdef.hint} · 右键/L主炮 · F冲撞 · E下车`;
      drawOutlinedText(ctx, hintLine, 24, 146, '900 12px "Microsoft YaHei", sans-serif', vColor, '#000', 3);
    }
  }

  // Top-center Mission Timer (or Endless Wave Badge), Stage Badge & Real-Time Mission Progress Bar
  const isEndless = game.mode?.type === 'endless';
  const hardActive = isHardModeActive(game);
  const topCenterMain = isEndless ? `W${String(game.mode?.endless?.wave || 1).padStart(2, '0')}` : String(Math.ceil(timer)).padStart(2, '0');
  drawOutlinedText(ctx, topCenterMain, VIEW_WIDTH / 2, 40, '900 32px Impact, Consolas, monospace', isEndless ? '#8eff6b' : '#ffd93d', '#1c0b00', 6, 'center');
  drawOutlinedText(
    ctx,
    isEndless ? '无尽羊潮 · 守卫蛙村' : `M${stage.missionNum}/8 · ${stage.name}`,
    hardActive ? VIEW_WIDTH / 2 - 22 : VIEW_WIDTH / 2,
    56,
    `900 ${fontPx(12, 16)}px "Microsoft YaHei", Consolas, sans-serif`,
    isEndless ? '#9dff8c' : '#b8f4ff',
    '#000',
    3.5,
    'center'
  );
  if (hardActive) {
    drawOutlinedText(
      ctx,
      '[困难]',
      VIEW_WIDTH / 2 + 58,
      56,
      '900 12px "Microsoft YaHei", Consolas, sans-serif',
      '#ff5c5c',
      '#000',
      3.5,
      'left'
    );
  }

  // Mission Progress Bar (hidden in endless village defense mode)
  if (!isEndless) {
    const pbW = 190;
    const pbX = (VIEW_WIDTH - pbW) / 2;
    const pbY = 63;
    const stageLen = game.stageLength || WORLD_WIDTH;
    const prog = Math.max(0, Math.min(1, player.x / Math.max(1, stageLen - 400)));
    ctx.fillStyle = 'rgba(10, 16, 24, 0.85)';
    ctx.fillRect(pbX, pbY, pbW, 8);
    ctx.fillStyle = '#59e84b';
    ctx.fillRect(pbX + 1, pbY + 1, Math.round((pbW - 2) * prog), 6);
    // Dynamic Mid-boss & Final-boss milestone pips
    const midEnc = (game.encounters || []).find((e) => e.isMidBossZone);
    const midRatio = midEnc ? Math.max(0.08, Math.min(0.9, midEnc.triggerX / stageLen)) : 0.62;
    ctx.fillStyle = '#ffae2b';
    ctx.fillRect(pbX + Math.round(pbW * midRatio), pbY - 1, 3, 10);
    ctx.fillStyle = '#ff3d3d';
    ctx.fillRect(pbX + pbW - 4, pbY - 1, 4, 10);
    ctx.strokeStyle = '#7c96b2';
    ctx.lineWidth = 1;
    ctx.strokeRect(pbX, pbY, pbW, 8);
    // W6-M6 S9: route fork marker (tiny diamond below the bar; committed => chosen route colour)
    const rt = game.route;
    if (rt && rt.def && Number.isFinite(rt.def.forkX)) {
      const fx = pbX + Math.round(pbW * Math.max(0, Math.min(1, rt.def.forkX / Math.max(1, stageLen - 400))));
      const fy = pbY + 4; // centred on the bar (banner strip starts at y76, must not overlap)
      const fcol = rt.committed && rt.chosen === 'B' ? '#ffb45a' : rt.committed && rt.chosen === 'A' ? '#9be36a' : '#dfe8f2';
      ctx.fillStyle = fcol;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(fx, fy - 5); ctx.lineTo(fx + 5, fy); ctx.lineTo(fx, fy + 5); ctx.lineTo(fx - 5, fy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (rt.committed && rt.chosen) {
        ctx.fillRect(pbX + Math.min(pbW - 2, Math.max(0, fx - pbX)), pbY + 3, Math.max(0, pbW - 2 - (fx - pbX)), 2);
      }
      // drawn on the progress bar, inside the registered 'topCenter' rect (y12..72) -> no separate rect
    }
  }

  // Top-right POW rescued & High Score
  ctx.fillStyle = 'rgba(12, 17, 24, 0.82)';
  ctx.strokeStyle = '#6c809a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH - 224, 10, 210, 58, 6);
  ctx.fill();
  ctx.stroke();

  drawOutlinedText(ctx, `HI ${String(highScore).padStart(7, '0')}`, VIEW_WIDTH - 26, 31, '900 15px Consolas, monospace', '#7be3ff', '#000', 4, 'right');
  const endlessKills = Math.max(game.mode?.endless?.kills || 0, game.runStats?.kills || 0);
  drawOutlinedText(
    ctx,
    isEndless ? `本局击杀: ${endlessKills}` : `爷爷蛙营救: ${powCount}/${game.pows.length}`,
    VIEW_WIDTH - 26,
    54,
    `900 ${fontPx(13, 16)}px "Microsoft YaHei", Consolas, sans-serif`,
    isEndless ? '#9dff8c' : '#ffda6b',
    '#000',
    3,
    'right'
  );

  // T3: Combo Counter, Multiplier & Screen-Edge Glow
  if (game.scoring && game.scoring.combo > 0) {
    const mult = game.scoreMultiplier || 1;
    const col = mult >= 8 ? '#ff5ca8' : mult >= 4 ? '#ffd84d' : mult >= 2 ? '#6bff7b' : '#cfe3f5';
    if (mult >= 2) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.28 + Math.sin(time * 8) * 0.12;
      ctx.lineWidth = mult >= 4 ? 10 : 6;
      ctx.strokeRect(4, 4, VIEW_WIDTH - 8, VIEW_HEIGHT - 8);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = 'rgba(12, 17, 24, 0.84)';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    _hudRects.push({ id: 'combo', x: VIEW_WIDTH - 190, y: 74, w: 176, h: 40 });
    ctx.roundRect(VIEW_WIDTH - 190, 74, 176, 40, 6);
    ctx.fill();
    ctx.stroke();
    drawOutlinedText(ctx, `${game.scoring.combo} COMBO  x${mult}`, VIEW_WIDTH - 24, 96, `900 ${fontPx(15, 16)}px Consolas, sans-serif`, col, '#000', 3, 'right');
    const ratio = Math.max(0, Math.min(1, game.scoring.comboTimer / SCORING_CFG.COMBO_WINDOW));
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(VIEW_WIDTH - 180, 103, 156, 5);
    ctx.fillStyle = col;
    ctx.fillRect(VIEW_WIDTH - 180, 103, Math.round(156 * ratio), 5);
    ctx.restore();
  }

  // Mid-Boss HP Bar if an elite Mid-Boss is currently active!
  const activeMidBoss = game.enemies.find((e) => e.isMidBoss);
  if (activeMidBoss && !(boss && boss.active && !boss.dead)) {
    const bw = 420;
    const bx = (VIEW_WIDTH - bw) / 2;
    const by = VIEW_HEIGHT - 34;
    ctx.fillStyle = 'rgba(18, 14, 10, 0.86)';
    ctx.strokeStyle = '#ffae2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    _hudRects.push({ id: 'midBossBar', x: bx - 8, y: by - 22, w: bw + 16, h: 40 });
    ctx.roundRect(bx - 8, by - 22, bw + 16, 40, 6);
    ctx.fill();
    ctx.stroke();
    drawOutlinedText(ctx, activeMidBoss.midBossName || 'MID-BOSS', VIEW_WIDTH / 2, by - 6, '900 13px "Microsoft YaHei", Consolas, sans-serif', '#ffe066', '#000', 3, 'center');
    ctx.fillStyle = '#2b1e10';
    ctx.fillRect(bx, by, bw, 11);
    ctx.fillStyle = '#ffae2b';
    ctx.fillRect(bx + 2, by + 2, Math.round((bw - 4) * Math.max(0, activeMidBoss.hp / activeMidBoss.maxHp)), 7);
  }

  // Boss HP Bar when active
  if (boss && boss.active && !boss.dead) {
    const bw = 480;
    const bx = (VIEW_WIDTH - bw) / 2;
    const by = VIEW_HEIGHT - 34;
    ctx.fillStyle = 'rgba(15, 10, 12, 0.88)';
    ctx.strokeStyle = boss.phase >= 2 ? '#ff3b5c' : '#ff6b4a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    _hudRects.push({ id: 'bossBar', x: bx - 8, y: by - 22, w: bw + 16, h: 42 });
    ctx.roundRect(bx - 8, by - 22, bw + 16, 42, 6);
    ctx.fill();
    ctx.stroke();

    const rawBossName = boss.phase >= 2 ? stage.boss.rageName : stage.boss.name;
    const parts = rawBossName.split('·').map((s) => s.trim());
    const cnName = parts.length > 1 ? parts[1] : rawBossName;
    const enName = parts.length > 1 ? parts[0] : '';

    drawOutlinedText(
      ctx,
      cnName,
      VIEW_WIDTH / 2,
      by - 8,
      '900 14px "Microsoft YaHei", Consolas, sans-serif',
      boss.phase >= 2 ? '#ff6978' : '#ffd56b',
      '#000',
      3,
      'center'
    );
    if (enName) {
      drawOutlinedText(ctx, enName, VIEW_WIDTH / 2, by + 20, '700 9px Consolas, monospace', '#b8c8dc', '#000', 2, 'center');
    }
    if (boss.state === 'enter') {
      drawOutlinedText(ctx, '装甲展开中', bx + bw - 2, by - 8, '700 10px "Microsoft YaHei", sans-serif', '#b8c2cc', '#000', 2, 'right');
    }

    ctx.fillStyle = '#2b1313';
    ctx.fillRect(bx, by, bw, 12);
    const ratio = Math.max(0, boss.hp / boss.maxHp) * introFill(game);
    const hpGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    hpGrad.addColorStop(0, '#ff2e2e');
    hpGrad.addColorStop(0.55, '#ff8c1a');
    hpGrad.addColorStop(1, '#ffe44d');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(bx + 2, by + 2, Math.round((bw - 4) * ratio), 8);

    // W6-M9 S9 / E7: part mini bars beside main bar on desktop, or centered above main bar on touch (clears right thumb)
    const partList = Array.isArray(boss.parts) ? boss.parts : [];
    const pw = 190;
    const ph = 34;
    const touchParts = isTouchFont();
    const py = touchParts ? by - 58 : by + 20 - ph;
    for (const part of partList) {
      if (part.slot !== 'a' && part.slot !== 'b') continue;
      const px = touchParts
        ? (part.slot === 'a' ? VIEW_WIDTH / 2 - pw - 6 : VIEW_WIDTH / 2 + 6)
        : (part.slot === 'a' ? bx - 8 - 8 - pw : bx + bw + 8 + 8);
      const pr = part.broken ? 0 : Math.max(0, Math.min(1, part.hp / part.maxHp)) * introFill(game);
      _hudRects.push({ id: 'bossPart_' + part.slot, x: px, y: py, w: pw, h: ph, ratio: pr });
      const flash = !part.broken && part.hitFlash > 0;
      ctx.fillStyle = 'rgba(15, 10, 12, 0.88)';
      ctx.strokeStyle = part.broken ? '#666a70' : '#ff8a5c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 5);
      ctx.fill();
      ctx.stroke();
      drawOutlinedText(ctx, part.name || part.id, px + 8, py + 14, '700 11px "Microsoft YaHei", Consolas, sans-serif', part.broken ? '#8a8f96' : '#ffd9a0', '#000', 2, 'left');
      if (part.broken) drawOutlinedText(ctx, '已破坏', px + pw - 8, py + 14, '700 10px "Microsoft YaHei", sans-serif', '#9aa0a8', '#000', 2, 'right');
      ctx.fillStyle = '#2b1313';
      ctx.fillRect(px + 8, py + 21, pw - 16, 7);
      ctx.fillStyle = part.broken ? '#555a60' : flash ? '#ffffff' : '#ff7a3a';
      if (part.broken) ctx.fillRect(px + 8, py + 21, pw - 16, 7);
      else ctx.fillRect(px + 9, py + 22, Math.round((pw - 18) * pr), 5);
    }
  }

  // Iconic blinking "GO >>>" arrow when wave cleared! (W6-ART3 sprite with polygon fallback)
  if (showGoArrow && Math.floor(time * 4) % 2 === 0) {
    ctx.save();
    const ax = VIEW_WIDTH - 92;
    const ay = 132;
    _hudRects.push({ id: 'goArrow', x: ax - 37, y: ay - 32, w: 93, h: 64 });
    const goImg = imgs?.art3_ui_go_arrow;
    if (goImg) {
      ctx.drawImage(goImg, ax - 38, ay - 28, 92, 56);
    } else {
      ctx.fillStyle = '#ff3824';
      ctx.strokeStyle = '#fff59d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ax - 35, ay - 16);
      ctx.lineTo(ax + 12, ay - 16);
      ctx.lineTo(ax + 12, ay - 30);
      ctx.lineTo(ax + 52, ay);
      ctx.lineTo(ax + 12, ay + 30);
      ctx.lineTo(ax + 12, ay + 16);
      ctx.lineTo(ax - 35, ay + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawOutlinedText(ctx, 'GO!', ax - 6, ay + 7, '900 22px Impact, sans-serif', '#fff799', '#000', 4, 'center');
    ctx.restore();
  }

  // W6-S5 / E5: non-major banners are a slim top strip with adaptive width clamped clear of statsPanel/combo/goArrow
  if (banner && banner.timer > 0 && !banner.major) {
    const alpha = Math.min(1, banner.timer * 2.4);
    const by = 76, bh = 28;
    const tf = '900 14px "Microsoft YaHei", Consolas, sans-serif';
    const sf = '12px "Microsoft YaHei", Consolas, sans-serif';
    ctx.save();
    ctx.font = tf;
    const tw = ctx.measureText(banner.title).width;
    let sub = banner.sub ? ' \u00b7 ' + banner.sub : '';
    ctx.font = sf;
    const swFull = ctx.measureText(sub).width;
    const minX = isTouchFont() ? BANNER_MIN_X_TOUCH : BANNER_MIN_X_DESKTOP;
    const maxX = (game.scoring && game.scoring.combo > 0) ? 764 : BANNER_MAX_X;
    const bw = Math.min(maxX - minX, Math.max(320, Math.ceil(tw + swFull + 24)));
    const bx = Math.max(minX, Math.min(maxX - bw, Math.round(VIEW_WIDTH / 2 - bw / 2)));
    _hudRects.push({ id: 'banner', x: bx, y: by, w: bw, h: bh });
    ctx.globalAlpha = alpha;
    const warn = banner.style === 'warning' || banner.style === 'warn';
    ctx.fillStyle = warn ? 'rgba(170, 14, 14, 0.78)' : 'rgba(10, 14, 30, 0.62)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = banner.color || '#fff26b';
    ctx.fillRect(bx, by, 3, bh);
    ctx.textAlign = 'left';
    const maxW = bw - 16;
    let sw = swFull;
    if (tw + sw > maxW) {
      while (sub.length > 1 && tw + ctx.measureText(sub + '\u2026').width > maxW) sub = sub.slice(0, -1);
      sub += '\u2026';
      sw = ctx.measureText(sub).width;
    }
    const startX = bx + bw / 2 - Math.min(maxW, tw + sw) / 2;
    drawOutlinedText(ctx, banner.title, startX, by + 19, tf, banner.color || '#fff26b', '#000', 3, 'left');
    if (sub) drawOutlinedText(ctx, sub, startX + tw, by + 19, sf, '#ffffff', '#000', 3, 'left');
    ctx.restore();
  }

  // Center dramatic announcer banner (major only)
  if (banner && banner.timer > 0 && banner.major) {
    const alpha = Math.min(1, banner.timer * 2.4);
    _hudRects.push({ id: 'bannerMajor', x: 0, y: VIEW_HEIGHT / 2 - 58, w: VIEW_WIDTH, h: 116 });
    ctx.save();
    ctx.globalAlpha = alpha;
    if (banner.style === 'warning') {
      ctx.fillStyle = 'rgba(180, 14, 14, 0.72)';
      ctx.fillRect(0, VIEW_HEIGHT / 2 - 58, VIEW_WIDTH, 116);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(0, VIEW_HEIGHT / 2 - 58, VIEW_WIDTH, 5);
      ctx.fillRect(0, VIEW_HEIGHT / 2 + 53, VIEW_WIDTH, 5);
    }
    drawOutlinedText(
      ctx,
      banner.title,
      VIEW_WIDTH / 2,
      VIEW_HEIGHT / 2 - 4,
      '900 italic 42px Impact, "Microsoft YaHei", sans-serif',
      banner.color || '#fff26b',
      '#000',
      8,
      'center'
    );
    if (banner.sub) {
      drawOutlinedText(
        ctx,
        banner.sub,
        VIEW_WIDTH / 2,
        VIEW_HEIGHT / 2 + 30,
        '900 19px "Microsoft YaHei", Consolas, sans-serif',
        '#ffffff',
        '#000',
        5,
        'center'
      );
    }
    ctx.restore();
  }

  // W6-S4: tongue / croak bars under the player's feet + overhead status text (read-only)
  if (game.tongue && !player.inSlug && game.state === 'playing') {
    const sx = player.x - (game.camX || 0);
    const bw = 40;
    const bx = sx - bw / 2;
    const drawThin = (y, ratio, color) => {
      const full = ratio >= 1;
      ctx.save();
      ctx.globalAlpha = full ? 1 : 0.35;
      ctx.fillStyle = '#10151c';
      ctx.fillRect(bx, y, bw, 3);
      ctx.fillStyle = color;
      ctx.fillRect(bx, y, Math.round(bw * Math.max(0, Math.min(1, ratio))), 3);
      if (full) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 0.5, y - 0.5, bw + 1, 4);
      }
      ctx.restore();
    };
    const cdRatio = Math.max(0, Math.min(1, 1 - (game.tongue.cd / 0.35)));
    drawThin(player.y + 6, cdRatio, '#ff79c6');
    let barsH = 3;
    if (game.abilities && hasAbility(game, 'sonic_croak')) {
      const cRatio = Math.max(0, Math.min(1, (game.abilities.croakEnergy || 0) / 100));
      drawThin(player.y + 11, cRatio, '#4df2ff');
      barsH = 8;
    }
    if (player.form === 'balloon' || player.form === 'frozen') {
      const fd = player.formData || {};
      const isB = player.form === 'balloon';
      const r = isB ? (fd.gas || 0) / 100 : (fd.crack || 0);
      drawThin(player.y + barsH + 8, r, isB ? '#9be8ff' : '#d8f4ff');
      barsH += 5;
    }
    _hudRects.push({ id: 'playerBars', x: bx - 1, y: player.y + 5, w: bw + 2, h: barsH + 1 });

    let statusTxt = null;
    let statusCol = '#ffb8e8';
    if (player.form) {
      const fd = player.formData || {};
      statusCol = player.form === 'frozen' ? '#bfeaff' : player.form === 'balloon' ? '#ffd2f0' : '#b8ff8a';
      if (player.form === 'frozen') statusTxt = `冰封! 连按跳 ${fd.taps || 0}`;
      else if (player.form === 'balloon') statusTxt = `气球 ${Math.max(0, Math.round(fd.gas || 0))}%`;
      else statusTxt = '蝌蚪形态';
    } else if (player.mouth) statusTxt = player.mouth.kind === 'goat' ? (game.input?.touchMode ? '含羊! 点【舌】吐' : '含羊! Q吐') : (game.input?.touchMode ? '含弹! 点【舌】吐' : '含弹! Q吐');
    else if (player.swinging) { statusTxt = game.input?.touchMode ? '荡索中 点【跳】松' : '荡索中 跳松'; statusCol = '#f2d9eb'; }
    else if (game.abilities && hasAbility(game, 'sonic_croak') && (game.abilities.croakEnergy || 0) >= 100) { statusTxt = game.input?.touchMode ? '呱! 点【呱】' : '呱! [I]'; statusCol = '#d6ff80'; }
    if (statusTxt) {
      drawOutlinedText(ctx, statusTxt, sx, player.y - 100, '900 10px "Microsoft YaHei", Consolas, sans-serif', statusCol, '#000', 3, 'center');
      _hudRects.push({ id: 'playerStatusText', x: sx - 36, y: player.y - 110, w: 72, h: 13 });
    }
  }

  ctx.restore();
}

export function renderOverlayScreen(ctx, mode, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const stage = game.stage;
  const hasNext = game.stageIndex < STAGES.length - 1;
  const nextStage = hasNext ? STAGES[game.stageIndex + 1] : null;

  if (mode === 'paused') {
    const title = game.autoPaused ? 'AUTO PAUSED · 已自动暂停' : 'PAUSED · 游戏暂停';
    drawOutlinedText(ctx, title, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 22, '900 44px Impact, "Microsoft YaHei", sans-serif', '#ffe56b', '#000', 7, 'center');
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕继续游戏 · 点齿轮「选关」返回标题' : game.mode?.type === 'arcade' ? '按 P / ESC 继续游戏 · 点击右上角「选关」放弃街机' : '按 P / ESC 继续游戏 · 按 R 重开本关 · 点击右上角「选关」返回标题', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 30, '700 17px "Microsoft YaHei", sans-serif', '#e4edf5', '#000', 4, 'center');
  } else if (mode === 'victory' && game.mode?.type === 'arcade' && game.scoring?.lastSummary?.arcadeTally) {
    const titleText = hasNext ? `MISSION ${stage.missionNum} COMPLETE!` : 'ALL 8 MISSIONS COMPLETE!!';
    drawOutlinedText(ctx, titleText, VIEW_WIDTH / 2, 100, '900 italic 50px Impact, sans-serif', '#ffe94d', '#1c0b00', 9, 'center');
    const summary = game.scoring.lastSummary;
    const tally = summary.arcadeTally;
    const revT = game.scoring.revealTimer;
    ctx.fillStyle = 'rgba(18, 25, 34, 0.9)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 245, 128, 490, 252, 10);
    ctx.fill();
    ctx.stroke();
    let shownTotal = 0;
    tally.items.forEach((it, i) => {
      const t0 = 0.3 + i * 0.6;
      const k = Math.max(0, Math.min(1, (revT - t0) / 0.6));
      const v = Math.round(it.value * k);
      shownTotal += v;
      if (revT < t0) return;
      const y = 164 + i * 36;
      drawOutlinedText(ctx, it.label, VIEW_WIDTH / 2 - 220, y, '700 15px "Microsoft YaHei", Consolas, sans-serif', '#dce7f3', '#000', 3, 'left');
      drawOutlinedText(ctx, it.display, VIEW_WIDTH / 2 + 10, y, '700 15px "Microsoft YaHei", Consolas, sans-serif', '#a8bed4', '#000', 3, 'center');
      drawOutlinedText(ctx, `+${v}`, VIEW_WIDTH / 2 + 220, y, '900 17px Consolas, monospace', '#ffd84d', '#000', 3, 'right');
    });
    game._tallyShown = shownTotal;
    drawOutlinedText(ctx, '合计 TOTAL', VIEW_WIDTH / 2 - 220, 358, '900 17px "Microsoft YaHei", Consolas, sans-serif', '#ffe959', '#000', 3, 'left');
    drawOutlinedText(ctx, `+${shownTotal}`, VIEW_WIDTH / 2 + 220, 358, '900 20px Consolas, monospace', '#8eff6b', '#000', 3, 'right');
    if (revT >= 3.3) {
      const rankCol = summary.rank === 'S' ? '#ffe94d' : summary.rank === 'A' ? '#7dff6b' : summary.rank === 'B' ? '#5cf2ff' : '#d0dbe8';
      drawOutlinedText(ctx, summary.rank, VIEW_WIDTH / 2 + 330, 250, '900 italic 84px Impact, sans-serif', rankCol, '#000', 9, 'center');
      drawOutlinedText(ctx, `本次续关 ${game.mode?.arcade?.continues || 0} 次`, VIEW_WIDTH / 2, 412, '700 16px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    }
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕 继续' : '按 ENTER 继续', VIEW_WIDTH / 2, 456, '900 22px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
  } else if (mode === 'victory') {
    const titleText = hasNext ? `MISSION ${stage.missionNum} COMPLETE!` : 'ALL 8 MISSIONS COMPLETE!!';
    const subText = hasNext
      ? `${stage.name} 已被解放！准备奔赴下一战场：${nextStage.name}！`
      : '山羊银河大帝彻底覆灭！小青蛙成为海陆空宇宙传奇英雄！';

    drawOutlinedText(ctx, titleText, VIEW_WIDTH / 2, 100, '900 italic 50px Impact, sans-serif', '#ffe94d', '#1c0b00', 9, 'center');
    drawOutlinedText(ctx, subText, VIEW_WIDTH / 2, 136, '900 20px "Microsoft YaHei", sans-serif', '#96ff6b', '#000', 5, 'center');

    const powBonus = game.powCount * 1000;
    const timeBonus = Math.ceil(game.timer) * 50;
    const slugBonus = game.slug && game.slug.active && game.slug.hp > 0 ? 2000 : 0;

    ctx.fillStyle = 'rgba(18, 25, 34, 0.9)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 245, 168, 490, 196, 10);
    ctx.fill();
    ctx.stroke();

    const summary = game.scoring && game.scoring.lastSummary;
    const revT = game.scoring ? game.scoring.revealTimer : 5;
    if (summary?.isHard) {
      drawOutlinedText(
        ctx,
        '【困难模式 · 蝌蚪币 ×1.5】',
        VIEW_WIDTH / 2,
        160,
        '900 14px "Microsoft YaHei", Consolas, sans-serif',
        '#ff6b6b',
        '#000',
        4,
        'center'
      );
    } else if (game.mode?.type === 'daily' && summary) {
      const dailyBanner = summary.isNewDailyRecord
        ? '★ 今日新纪录!'
        : `今日最佳: ${summary.dailyBestScore ?? game.score}`;
      drawOutlinedText(
        ctx,
        dailyBanner,
        VIEW_WIDTH / 2,
        160,
        '900 15px "Microsoft YaHei", Consolas, sans-serif',
        summary.isNewDailyRecord ? '#ffe94d' : '#6ef2ff',
        '#000',
        4,
        'center'
      );
    }
    const stageCoins = summary?.coinsCollectedInStage || 0;
    const coinValStr = stageCoins > 0
      ? `${game.score} | 关内+${stageCoins} 结算+${summary.coinsEarned}币`
      : `${game.score} | +${summary?.coinsEarned || 0} 币`;
    const rows = summary
      ? [
          ['通关用时 (TIME)', `${summary.elapsed.toFixed(1)}s / ${summary.parTime}s (+${summary.timeScore})`],
          ['受到伤害 (DAMAGE)', `${Math.round(summary.damageTaken)} HP (+${summary.dmgScore})`],
          ['救出爷爷蛙 (RESCUE)', `${summary.powCount}/${summary.totalPows} (+${summary.rescueScore})`],
          ['最高连击 (MAX COMBO)', `${summary.maxCombo} (+${summary.comboScore})`],
          ...(((summary.formsUsed && summary.formsUsed.length) || summary.hiddenTotal > 0)
            ? [['变身 / 隐藏区', `${(summary.formsUsed || []).map((k) => FORM_CN[k] || k).join('·') || '未变身'} | 隐藏区 ${summary.hiddenFound || 0}/${summary.hiddenTotal || 0}`]]
            : []),
          ['总分 / 蝌蚪币', coinValStr],
        ]
      : [
          ['COMBAT SCORE (战斗得分)', `${game.baseVictoryScore}`],
          [`爷爷蛙营救 (${game.powCount}/${game.pows.length} 营救奖励)`, `+${powBonus}`],
          ['TIME BONUS (剩余时间奖励)', `+${timeBonus}`],
          ['VEHICLE SURVIVAL (载具存活奖励)', `+${slugBonus}`],
          ['TOTAL CAMPAIGN SCORE (总分)', `${game.score}`],
        ];
    rows.forEach(([label, val], i) => {
      if (revT < i * 0.35) return;
      const y = 196 + i * (rows.length > 5 ? 25 : 29);
      const isTotal = i === rows.length - 1;
      drawOutlinedText(ctx, label, VIEW_WIDTH / 2 - 220, y, `${isTotal ? '900 16px' : '700 14px'} "Microsoft YaHei", Consolas, sans-serif`, isTotal ? '#ffe959' : '#dce7f3', '#000', 3, 'left');
      drawOutlinedText(ctx, val, VIEW_WIDTH / 2 + 220, y, `${isTotal ? '900 18px' : '900 15px'} Consolas, monospace`, isTotal ? '#8eff6b' : '#ffd84d', '#000', 3, 'right');
    });

    // Big Rank Stamp & 5 Medal Icons (E6: clear of gold box bottom y=364, with short labels)
    if (summary && revT >= 1.55) {
      const rankCol = summary.rank === 'S' ? '#ffe94d' : summary.rank === 'A' ? '#7dff6b' : summary.rank === 'B' ? '#5cf2ff' : '#d0dbe8';
      drawOutlinedText(ctx, summary.rank, VIEW_WIDTH / 2 + 286, 276, '900 italic 84px Impact, sans-serif', rankCol, '#000', 9, 'center');
      const medalMap = [
        ['rescue', 'medalRescue', '营救'],
        ['nodmg', 'medalNodmg', '无伤'],
        ['speed', 'medalSpeed', '速通'],
        ['noaim', 'medalNoaim', '无自瞄'],
        ['special', 'medalSpecial', '专属'],
      ];
      medalMap.forEach(([mid, imgKey, shortLbl], idx) => {
        const earned = summary.medals.includes(mid);
        const mImg = game.assets.images[earned ? imgKey : 'medalLocked'];
        const mx = VIEW_WIDTH / 2 - 140 + idx * 58;
        if (mImg) {
          ctx.drawImage(mImg, mx, 374, 38, 38);
        }
        drawOutlinedText(ctx, shortLbl, mx + 19, 426, '700 11px "Microsoft YaHei", sans-serif', earned ? '#ffe98a' : '#8a95a6', '#000', 2.5, 'center');
      });
      if (game.assets.images.coinTadpole) {
        ctx.drawImage(game.assets.images.coinTadpole, VIEW_WIDTH / 2 + 168, 376, 34, 34);
      }
      if (!game.mode || game.mode.type === 'campaign') {
        const totalCoins = game.save?.coins || 0;
        drawOutlinedText(ctx, `当前持有 ${totalCoins} 蝌蚪币 · 标题页「蛙村基地」可升级武器与能力`, VIEW_WIDTH / 2, 450, '700 13px "Microsoft YaHei", sans-serif', '#b8f4c8', '#000', 3, 'center');
      }
    }

    if (summary && summary.route && revT >= 1.2) {
      const rm = game.route?.def?.meta?.[summary.route];
      const rcol = summary.route === 'B' ? '#ffb45a' : '#9be36a';
      drawOutlinedText(ctx, `路线：${rm?.name || summary.route}（已探索 ${summary.routesDone}/2）`, VIEW_WIDTH / 2 - 220, 352, '700 14px "Microsoft YaHei", Consolas, sans-serif', rcol, '#000', 3, 'left');
    }

    const tch = !!game.input?.touchMode;
    const cta = hasNext
      ? (tch ? `点击屏幕 进入 MISSION ${nextStage.missionNum}：${nextStage.name} ▶` : `按 ENTER / SPACE / 点击画面 进入 MISSION ${nextStage.missionNum}：${nextStage.name} ▶`)
      : (tch ? '点击屏幕 返回主菜单重新挑战全部 8 关！' : '按 ENTER / SPACE 返回主菜单重新挑战全部 8 关！');
    drawOutlinedText(ctx, cta, VIEW_WIDTH / 2, 484, '900 20px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
    if (!tch) drawOutlinedText(ctx, '按 R 重玩本关', VIEW_WIDTH / 2, 514, '700 14px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 3, 'center');
  } else if (mode === 'gameover') {
    const isCampaign = !game.mode || game.mode.type === 'campaign';
    const pct = Math.min(100, Math.round(((game.player?.x || 0) / Math.max(1, game.stageLength || WORLD_WIDTH)) * 100));
    const progLine = game.mode?.type === 'boss_rush'
      ? `本局推进 ${pct}%`
      : `本局推进 ${pct}% · 本局已入账 +${game.runStats?.coinsCollected || 0} 蝌蚪币`;
    drawOutlinedText(ctx, 'GAME OVER', VIEW_WIDTH / 2, 195, '900 italic 66px Impact, sans-serif', '#ff4738', '#000', 10, 'center');
    drawOutlinedText(ctx, `在 MISSION ${stage.missionNum}（${stage.name}）暂时撤退了，重整旗鼓再战！`, VIEW_WIDTH / 2, 248, '900 19px "Microsoft YaHei", sans-serif', '#ffd98a', '#000', 5, 'center');
    drawOutlinedText(ctx, `SCORE: ${String(game.score).padStart(7, '0')}`, VIEW_WIDTH / 2, 306, '900 26px Consolas, monospace', '#ffffff', '#000', 5, 'center');
    drawOutlinedText(ctx, progLine, VIEW_WIDTH / 2, 342, '700 15px "Microsoft YaHei", Consolas, sans-serif', '#9be8ff', '#000', 4, 'center');
    if (game.input?.touchMode) {
      const drawBtn = (x, y, w, h, label, bg, border, col) => {
        ctx.save();
        ctx.fillStyle = bg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();
        ctx.stroke();
        drawOutlinedText(ctx, label, x + w / 2, y + h / 2 + 7, '900 20px "Microsoft YaHei", sans-serif', col, '#000', 4, 'center');
        ctx.restore();
      };
      if (isCampaign) {
        drawBtn(250, 404, 215, 52, '再战本关', 'rgba(46, 36, 14, 0.9)', '#ffe26b', '#fff275');
        drawBtn(495, 404, 215, 52, '回蛙村升级', 'rgba(18, 44, 28, 0.9)', '#7dff8c', '#b8ff9e');
      } else {
        drawBtn(372, 404, 216, 52, '再战本关', 'rgba(46, 36, 14, 0.9)', '#ffe26b', '#fff275');
      }
    } else {
      drawOutlinedText(ctx, '按 ENTER / SPACE / R 再战本关 (RETRY)', VIEW_WIDTH / 2, 386, '900 21px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
      drawOutlinedText(ctx, isCampaign ? '[V] 去蛙村花币升级 · [ESC] 返回选关' : '[ESC] 返回选关', VIEW_WIDTH / 2, 420, '700 15px "Microsoft YaHei", Consolas, sans-serif', '#b8f4c8', '#000', 4, 'center');
    }
  } else if (mode === 'arcade_continue') {
    const ac = game.arcadeContinue || { timer: 0 };
    const n = game.mode?.arcade?.continues || 0;
    drawOutlinedText(ctx, 'CONTINUE?', VIEW_WIDTH / 2, 130, '900 italic 58px Impact, sans-serif', '#ffe94d', '#1c0b00', 9, 'center');
    const sec = Math.ceil(ac.timer);
    if (sec > 0) drawOutlinedText(ctx, String(sec), VIEW_WIDTH / 2, 265, '900 120px Impact, sans-serif', '#ff6a3d', '#000', 12, 'center');
    if (game.input?.touchMode) {
      ctx.fillStyle = 'rgba(40, 14, 14, 0.85)'; ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(VIEW_WIDTH / 2 - 100, 462, 200, 46, 10); ctx.fill(); ctx.stroke();
      drawOutlinedText(ctx, '放弃 (GIVE UP)', VIEW_WIDTH / 2, 494, '900 20px "Microsoft YaHei", sans-serif', '#ffb0a4', '#000', 4, 'center');
    }
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕 继续战斗' : '按 ENTER / SPACE / 点击 继续战斗', VIEW_WIDTH / 2, 342, '900 21px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
    drawOutlinedText(ctx, `已续关 ${n} 次 · 分数保留`, VIEW_WIDTH / 2, 376, '700 16px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    drawOutlinedText(ctx, `SCORE: ${String(game.score).padStart(7, '0')}`, VIEW_WIDTH / 2, 420, '900 26px Consolas, monospace', '#ffffff', '#000', 5, 'center');
  } else if (mode === 'arcade_over') {
    const n = game.mode?.arcade?.continues || 0;
    drawOutlinedText(ctx, 'GAME OVER', VIEW_WIDTH / 2, 195, '900 italic 66px Impact, sans-serif', '#ff4738', '#000', 10, 'center');
    drawOutlinedText(ctx, `街机挑战结束 · 到达 MISSION ${stage.missionNum}`, VIEW_WIDTH / 2, 248, '900 19px "Microsoft YaHei", sans-serif', '#ffd98a', '#000', 5, 'center');
    drawOutlinedText(ctx, `SCORE: ${String(game.score).padStart(7, '0')}`, VIEW_WIDTH / 2, 306, '900 26px Consolas, monospace', '#ffffff', '#000', 5, 'center');
    drawOutlinedText(ctx, `续关次数：${n}`, VIEW_WIDTH / 2, 344, '700 16px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕 继续' : '按 ENTER 返回标题', VIEW_WIDTH / 2, 400, '900 21px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
  } else if (mode === 'arcade_final') {
    const ar = game.mode?.arcade || { continues: 0, stageResults: [], runTime: 0 };
    const t = Math.floor(ar.runTime || 0);
    const mmss = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    drawOutlinedText(ctx, 'ALL MISSIONS CLEAR!', VIEW_WIDTH / 2, 120, '900 italic 58px Impact, sans-serif', '#ffe94d', '#1c0b00', 9, 'center');
    ctx.fillStyle = 'rgba(18, 25, 34, 0.9)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 260, 150, 520, 250, 10);
    ctx.fill();
    ctx.stroke();
    drawOutlinedText(ctx, `TOTAL SCORE  ${String(game.score).padStart(7, '0')}`, VIEW_WIDTH / 2, 205, '900 32px Consolas, monospace', '#ffffff', '#000', 5, 'center');
    drawOutlinedText(ctx, `续关次数：${ar.continues || 0}`, VIEW_WIDTH / 2 - 120, 250, '700 18px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    drawOutlinedText(ctx, `总用时：${mmss}`, VIEW_WIDTH / 2 + 120, 250, '700 18px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    drawOutlinedText(ctx, 'STAGE RANKS', VIEW_WIDTH / 2, 295, '700 13px Consolas, monospace', '#8e99a8', '#000', 3, 'center');
    const rs = ar.stageResults || [];
    for (let i = 0; i < 8; i++) {
      const r = rs[i]?.rank || '-';
      const col = r === 'S' ? '#ffe94d' : r === 'A' ? '#7dff6b' : r === 'B' ? '#5cf2ff' : '#d0dbe8';
      const cx = VIEW_WIDTH / 2 - 210 + i * 60;
      drawOutlinedText(ctx, String(i + 1), cx, 322, '700 12px Consolas, monospace', '#8e99a8', '#000', 3, 'center');
      drawOutlinedText(ctx, r, cx, 366, '900 italic 40px Impact, sans-serif', col, '#000', 6, 'center');
    }
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕 继续' : '按 ENTER 继续', VIEW_WIDTH / 2, 446, '900 21px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
  } else if (mode === 'arcade_initials') {
    const e = game.arcadeEntry || { letters: ['A', 'A', 'A'], cursor: 0, score: game.score };
    drawOutlinedText(ctx, 'NEW HIGH SCORE!', VIEW_WIDTH / 2, 130, '900 italic 52px Impact, sans-serif', '#ffe94d', '#1c0b00', 9, 'center');
    drawOutlinedText(ctx, `SCORE ${String(e.score).padStart(7, '0')}`, VIEW_WIDTH / 2, 185, '900 26px Consolas, monospace', '#ffffff', '#000', 5, 'center');
    drawOutlinedText(ctx, '输入你的名字（3 个字母）', VIEW_WIDTH / 2, 225, '700 17px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
    const blink = Math.floor((game.time || 0) * 3) % 2 === 0;
    for (let i = 0; i < 3; i++) {
      const cx = VIEW_WIDTH / 2 + (i - 1) * 80;
      const act = i === e.cursor;
      ctx.fillStyle = 'rgba(18, 25, 34, 0.92)';
      ctx.strokeStyle = act ? '#ffe94d' : '#5d6b7c';
      ctx.lineWidth = act ? 4 : 2;
      ctx.beginPath();
      ctx.roundRect(cx - 32, 252, 64, 84, 8);
      ctx.fill();
      ctx.stroke();
      drawOutlinedText(ctx, e.letters[i], cx, 315, '900 56px Impact, sans-serif', act ? '#fff275' : '#ffffff', '#000', 6, 'center');
      if (act && blink) {
        drawOutlinedText(ctx, '▲', cx, 238, '900 14px sans-serif', '#ffe94d', '#000', 3, 'center');
        drawOutlinedText(ctx, '▼', cx, 356, '900 14px sans-serif', '#ffe94d', '#000', 3, 'center');
      }
    }
    if (game.input?.touchMode) {
      for (let i = 0; i < 3; i++) {
        const cx = VIEW_WIDTH / 2 + (i - 1) * 80;
        drawOutlinedText(ctx, '▲', cx, 246, '900 26px sans-serif', '#ffe94d', '#000', 4, 'center');
        drawOutlinedText(ctx, '▼', cx, 372, '900 26px sans-serif', '#ffe94d', '#000', 4, 'center');
      }
      ctx.fillStyle = 'rgba(30, 50, 12, 0.9)'; ctx.strokeStyle = '#b6ff5c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(VIEW_WIDTH / 2 - 110, 412, 220, 50, 10); ctx.fill(); ctx.stroke();
      drawOutlinedText(ctx, 'OK 确认', VIEW_WIDTH / 2, 447, '900 24px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
    } else {
      drawOutlinedText(ctx, '↑↓ 换字母 · ←→ 移动光标 · 直接敲字母 · BACKSPACE 退格', VIEW_WIDTH / 2, 398, '700 14px "Microsoft YaHei", sans-serif', '#a8bed4', '#000', 4, 'center');
      drawOutlinedText(ctx, '按 ENTER 确认', VIEW_WIDTH / 2, 440, '900 21px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 5, 'center');
    }
  } else if (mode === 'arcade_board') {
    const board = game.save?.records?.arcadeBoard || [];
    const hl = game.arcadeBoardView?.highlight ?? -1;
    drawOutlinedText(ctx, 'ARCADE TOP 10', VIEW_WIDTH / 2, 62, '900 italic 44px Impact, sans-serif', '#ffe94d', '#1c0b00', 8, 'center');
    ctx.fillStyle = 'rgba(18, 25, 34, 0.9)';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(VIEW_WIDTH / 2 - 270, 84, 540, 372, 10);
    ctx.fill();
    ctx.stroke();
    const cols = { rank: -230, name: -150, score: 30, stage: 100, cont: 190 };
    const hdr = '700 14px Consolas, monospace';
    const X = VIEW_WIDTH / 2;
    drawOutlinedText(ctx, 'RANK', X + cols.rank, 112, hdr, '#8eff6b', '#000', 3, 'left');
    drawOutlinedText(ctx, 'NAME', X + cols.name, 112, hdr, '#8eff6b', '#000', 3, 'left');
    drawOutlinedText(ctx, 'SCORE', X + cols.score, 112, hdr, '#8eff6b', '#000', 3, 'right');
    drawOutlinedText(ctx, 'STAGE', X + cols.stage, 112, hdr, '#8eff6b', '#000', 3, 'center');
    drawOutlinedText(ctx, 'CONT', X + cols.cont, 112, hdr, '#8eff6b', '#000', 3, 'center');
    const flash = Math.floor((game.time || 0) * 4) % 2 === 0;
    for (let i = 0; i < 10; i++) {
      const y = 144 + i * 31;
      const row = board[i];
      const isHl = i === hl;
      if (isHl) {
        ctx.fillStyle = flash ? 'rgba(255, 233, 77, 0.32)' : 'rgba(255, 233, 77, 0.08)';
        ctx.fillRect(X - 258, y - 20, 516, 27);
      }
      const col = isHl ? '#fff275' : '#dce7f3';
      const f = '900 17px Consolas, monospace';
      drawOutlinedText(ctx, `${i + 1}`.padStart(2, ' '), X + cols.rank, y, f, col, '#000', 3, 'left');
      if (row) {
        drawOutlinedText(ctx, row.name, X + cols.name, y, f, col, '#000', 3, 'left');
        drawOutlinedText(ctx, String(row.score).padStart(7, '0'), X + cols.score, y, f, col, '#000', 3, 'right');
        drawOutlinedText(ctx, row.cleared ? 'CLEAR' : `${row.stage}/8`, X + cols.stage, y, f, row.cleared ? '#8eff6b' : col, '#000', 3, 'center');
        drawOutlinedText(ctx, String(row.continues), X + cols.cont, y, f, col, '#000', 3, 'center');
      } else {
        drawOutlinedText(ctx, '---', X + cols.name, y, f, '#5d6b7c', '#000', 3, 'left');
      }
    }
    drawOutlinedText(ctx, game.input?.touchMode ? '点击屏幕 返回标题' : '按 ENTER 返回标题', VIEW_WIDTH / 2, 484, '900 17px "Microsoft YaHei", Consolas, sans-serif', '#fff275', '#000', 4, 'center');
  }

  ctx.restore();
}
