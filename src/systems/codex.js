// T15: Complete Codex (Enemies, Fusion Weapons, Hidden Collectibles)

import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../constants.js';
import { FUSION_WEAPONS } from './fusion.js';
import { STAGE_ENV_STORIES, SISTER_LORE, getTotalSisterNotesCount } from './envNarrative.js';
import {
  startComicCutscene,
  getStageIntroComicKey,
  getStageOutroComicKey,
  playComicSequence,
  ALL_COMIC_KEYS,
} from './narrative.js';
import { STAGE_DEF_MAP, countAllHiddenZones } from '../stages/index.js';
import { drawRouteIcon } from './routes.js';
import { isTouchFont } from '../render/fontScale.js';

// 触屏字号放大后，文字按容器宽度压缩（桌面不传 maxWidth，渲染不变）
function ft(ctx, text, x, y, maxW) {
  if (isTouchFont()) ctx.fillText(text, x, y, maxW);
  else ctx.fillText(text, x, y);
}

// W6-M6 S9: 5 tabs, equal width (5 x 140 + 4 x 10 gap = 740, x 110..850)
const CODEX_TABS = [
  { id: 'enemies', label: '1. 敌人图鉴', x: 110 },
  { id: 'fusions', label: '2. 融合武器', x: 260 },
  { id: 'collectibles', label: '3. 隐藏收藏品', x: 410 },
  { id: 'sisters', label: '4. 姐妹彩蛋', x: 560 },
  { id: 'routes', label: '5. 分支路线', x: 710 },
];
const CODEX_TAB_W = 140;
const ROUTE_CODEX_STAGES = [
  { id: 'valley', label: 'M1 铁角山谷' },
  { id: 'cave', label: 'M4 幽晶洞穴' },
  { id: 'ocean', label: 'M5 怒涛海洋' },
  { id: 'sky', label: 'M7 苍穹云海' },
];

const SISTER_STAGE_META = [
  { id: 'valley', label: 'M1 铁角山谷' },
  { id: 'desert', label: 'M2 烈日沙漠' },
  { id: 'oasis', label: 'M3 翡翠绿洲' },
  { id: 'cave', label: 'M4 幽晶洞穴' },
  { id: 'ocean', label: 'M5 怒涛海洋' },
  { id: 'deepsea', label: 'M6 幽暗深海' },
  { id: 'sky', label: 'M7 苍穹云海' },
  { id: 'space', label: 'M8 银河空间站' },
];

export const ENEMY_CODEX_LIST = [
  { id: 'rifle', name: '步枪山羊', sprite: 'goatIdle', desc: '山羊帝国主力步兵，最爱啃箱子' },
  { id: 'charger', name: '冲锋角羊', sprite: 'goatCharge1', desc: '低头猛冲，撞墙会卡角晕眩' },
  { id: 'bazooka', name: '火箭筒山羊', sprite: 'goatBazooka', desc: '占据高台发射追踪导弹' },
  { id: 'shield', name: '重盾山羊', sprite: 'enemyShield', desc: '正面举盾格挡，偶尔会冲锋' },
  { id: 'pyro', name: '喷火兵山羊', sprite: 'enemyPyro', desc: '近距离喷射炽热火柱' },
  { id: 'turret', name: '自动机炮塔', sprite: 'enemyTurret', desc: '固定防御哨塔，持续压制' },
  { id: 'diver', name: '潜水鱼雷羊', sprite: 'enemyDiver', desc: '绿洲与深海专属水下突击兵' },
  { id: 'jet', name: '喷气机羊', sprite: 'enemyJet', desc: '低空俯冲，可被青蛙舌钩骑乘' },
  { id: 'astro', name: '宇航激光羊', sprite: 'enemyAstro', desc: '低重力空间站精锐步兵' },
  { id: 'ufo', name: '外星侦察碟', sprite: 'enemyUfo', desc: '悬浮发射三向等离子光球' },
  { id: 'wizard', name: '返祖巫师羊', sprite: 'art2_wizard_goat_0', desc: '法杖光球会把青蛙变回蝌蚪，快找成长虫' },
  { id: 'mech', name: '重装机甲羊', sprite: 'enemyMech', desc: '厚甲三连散射精英机甲' },
];

export const HIDDEN_COLLECTIBLES = [
  { id: 'relic_valley', stageId: 'valley', name: '铁角金蛙徽', x: 2680, y: 210, desc: '藏在山谷断崖高处的古老金徽' },
  { id: 'relic_desert', stageId: 'desert', name: '沙暴翡翠壶', x: 4080, y: 215, desc: '流沙密道深处出土的蛙族水壶' },
  { id: 'relic_oasis', stageId: 'oasis', name: '荷心夜明珠', x: 2940, y: 175, desc: '绿洲最高玉台上的发光宝珠' },
  { id: 'relic_cave', stageId: 'cave', name: '幽晶鸣囊石', x: 3250, y: 190, desc: '晶脉洞穴中自带回声的紫晶' },
  { id: 'relic_ocean', stageId: 'ocean', name: '怒涛罗盘', x: 2960, y: 210, desc: '海盗蛙船长留下的黄金罗盘' },
  { id: 'relic_deepsea', stageId: 'deepsea', name: '鲸歌海螺', x: 4280, y: 215, desc: '能让沉睡巨鲸安心入梦的海螺' },
  { id: 'relic_sky', stageId: 'sky', name: '云翼护目镜', x: 4520, y: 155, desc: '树蛙王牌飞行员的传世风镜' },
  { id: 'relic_space', stageId: 'space', name: '星际牧草罐', x: 5280, y: 185, desc: '银河大帝梦寐以求的顶级牧草' },
];

// W6-M8: form-secret relics (hidden zones). Constant only; rendering added in S6.
export const FORM_COLLECTIBLES = [
  { id: 'relic_form_tadpole', stageId: 'oasis', zoneId: 'oa_pipe', form: 'tadpole', name: '返祖琥珀', x: 980, y: 200, desc: '裹着一只古代小蝌蚪的琥珀' },
  { id: 'relic_form_balloon', stageId: 'cave', zoneId: 'ca_ledge', form: 'balloon', name: '沼光蛙灯', x: 4500, y: 150, desc: '会自己飘的萤光蛙灯' },
  { id: 'relic_form_frozen', stageId: 'deepsea', zoneId: 'ds_ice', form: 'frozen', name: '霜心蛙卵', x: 1700, y: 330, desc: '永远不化的冰晶蛙卵' },
];

export function createCodexState() {
  return {
    open: false,
    tab: 'enemies', // 'enemies' | 'fusions' | 'collectibles' | 'sisters' | 'routes'
  };
}

export function recordEnemyKillCodex(game, enemyType) {
  if (!game?.save || !enemyType) return;
  if (!game.save.codex) game.save.codex = { fusions: [], enemies: [], enemyKills: {}, collectibles: [] };
  if (!Array.isArray(game.save.codex.enemies)) game.save.codex.enemies = [];
  if (!game.save.codex.enemyKills) game.save.codex.enemyKills = {};

  if (!game.save.codex.enemies.includes(enemyType)) {
    game.save.codex.enemies.push(enemyType);
  }
  game.save.codex.enemyKills[enemyType] = (game.save.codex.enemyKills[enemyType] || 0) + 1;
  if (game.saveSystem?.persistDeferred) game.saveSystem.persistDeferred();
  else game.saveSystem?.persist();
}

export function getStageCollectible(stageId) {
  return HIDDEN_COLLECTIBLES.find((c) => c.stageId === stageId) || null;
}

export function spawnStageCollectible(game) {
  const def = getStageCollectible(game.stage?.id);
  if (!def) {
    game.stageCollectible = null;
    return;
  }
  const already = Array.isArray(game.save?.codex?.collectibles) && game.save.codex.collectibles.includes(def.id);
  game.stageCollectible = {
    ...def,
    collected: already,
    bob: 0,
  };
}

export function updateStageCollectible(game, dt) {
  const col = game.stageCollectible;
  if (!col || col.collected || game.state !== 'playing') return;
  col.bob += dt * 4.5;
  const p = game.player;
  if (Math.hypot(p.x - col.x, (p.y - 36) - col.y) < 48) {
    collectHiddenItem(game, col);
  }
}

export function collectHiddenItem(game, col) {
  if (!col || col.collected) return false;
  col.collected = true;
  if (game.save) {
    if (!game.save.codex) game.save.codex = { fusions: [], enemies: [], enemyKills: {}, collectibles: [] };
    if (!Array.isArray(game.save.codex.collectibles)) game.save.codex.collectibles = [];
    if (!game.save.codex.collectibles.includes(col.id)) {
      game.save.codex.collectibles.push(col.id);
      game.saveSystem?.persist();
    }
  }
  game.audio.playPickup(true);
  game.spawnTadpoleCoins?.(col.x, col.y - 12, 5, 10);
  game.addScore(1500, col.x, col.y - 30, `发现收藏品: ${col.name}!`, '#ffd84d');
  game.showBanner('隐藏收藏品发现!', `${col.name} 已收录图鉴!`, '#ffd84d', 2.0);
  return true;
}

export function renderStageCollectible(ctx, game) {
  const col = game.stageCollectible;
  if (!col || col.collected) return;
  const sx = col.x - game.camX;
  if (sx < -60 || sx > VIEW_WIDTH + 60) return;
  const sy = col.y + Math.sin(col.bob) * 6;

  ctx.save();
  const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 28);
  grad.addColorStop(0, 'rgba(255, 224, 90, 0.9)');
  grad.addColorStop(1, 'rgba(255, 224, 90, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, 28, 0, Math.PI * 2);
  ctx.fill();

  const img = game.assets?.images?.[`art3_${col.id}`] || game.assets?.images?.coinTadpole;
  if (img) {
    ctx.drawImage(img, sx - 20, sy - 20, 40, 40);
  } else {
    ctx.fillStyle = '#ffd84d';
    ctx.beginPath();
    ctx.arc(sx, sy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function updateCodexInput(game) {
  const cx = game.codex;
  if (!cx || !cx.open) return false;

  if (game.input.pausePressed || game.input.justPressed.has('KeyC')) {
    cx.open = false;
    return true;
  }
  if (game.input.digitPressed === 1) cx.tab = 'enemies';
  if (game.input.digitPressed === 2) cx.tab = 'fusions';
  if (game.input.digitPressed === 3) cx.tab = 'collectibles';
  if (game.input.digitPressed === 4) cx.tab = 'sisters';
  if (game.input.digitPressed === 5) cx.tab = 'routes';

  if (game.input.mouseJustLeft) {
    const mx = game.input.clickCanvasX;
    const my = game.input.clickCanvasY;
    if (mx >= 760 && mx <= 840 && my >= 68 && my <= 100) {
      cx.open = false;
      return true;
    }
    if (my >= 112 && my <= 146) {
      for (const t of CODEX_TABS) {
        if (mx >= t.x && mx <= t.x + CODEX_TAB_W) cx.tab = t.id;
      }
    }
    if (cx.tab === 'sisters') {
      const returnToSistersCodex = () => {
        game.returnToTitle();
        game.openCodex('sisters');
      };
      // Bottom left: Replay Prologue
      if (mx >= 122 && mx <= 470 && my >= 440 && my <= 472) {
        cx.open = false;
        startComicCutscene(game, 'intro', returnToSistersCodex, {
          ctaText: '按 Enter / 空格 / 点击 返回图鉴',
          touchCtaText: '点击屏幕 返回图鉴',
          onCancel: returnToSistersCodex,
        });
        return true;
      }
      // Bottom right: Watch all 17 comics in story order
      if (mx >= 490 && mx <= 838 && my >= 440 && my <= 472) {
        cx.open = false;
        playComicSequence(game, ALL_COMIC_KEYS, returnToSistersCodex, {
          lastCtaText: '按 Enter / 空格 / 点击 返回图鉴',
          lastTouchCtaText: '点击屏幕 返回图鉴',
        });
        return true;
      }
      // Click any of the 8 stage cards to watch that stage's opening + ending comic(s)
      for (let i = 0; i < SISTER_STAGE_META.length; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const bx = 122 + col * 362;
        const by = 208 + row * 56;
        if (mx >= bx && mx <= bx + 354 && my >= by && my <= by + 48) {
          const meta = SISTER_STAGE_META[i];
          const keys = [getStageIntroComicKey(meta.id), getStageOutroComicKey(meta.id)];
          if (meta.id === 'space') keys.push('space_peace');
          cx.open = false;
          playComicSequence(game, keys, returnToSistersCodex, {
            lastCtaText: '按 Enter / 空格 / 点击 返回图鉴',
            lastTouchCtaText: '点击屏幕 返回图鉴',
          });
          return true;
        }
      }
    }
  }
  return true;
}

export function renderCodexOverlay(ctx, game) {
  const cx = game.codex;
  if (!cx || !cx.open) return;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 16, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.fillStyle = '#121b26';
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(100, 56, 760, 428, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 22px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('蛙弹头 · 完整图鉴', 124, 94);

  // Close button
  ctx.fillStyle = '#5c2222';
  ctx.fillRect(760, 68, 80, 32);
  ctx.fillStyle = '#fff';
  ctx.font = '700 13px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('关闭', 800, 89);

  // 4 Tabs (T15 + W3-M2 Sisters Easter Egg Tab)
  for (const t of CODEX_TABS) {
    const active = cx.tab === t.id;
    ctx.fillStyle = active ? (t.id === 'sisters' ? '#522248' : '#2d5830') : '#1b2736';
    ctx.strokeStyle = active ? (t.id === 'sisters' ? '#ff9ae8' : '#7dff6b') : '#506478';
    ctx.lineWidth = 2;
    ctx.fillRect(t.x, 112, CODEX_TAB_W, 34);
    ctx.strokeRect(t.x, 112, CODEX_TAB_W, 34);
    ctx.fillStyle = active ? (t.id === 'sisters' ? '#ffd6f5' : '#b8ff6b') : '#b8c8d8';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.label, t.x + CODEX_TAB_W / 2, 134);
  }

  const savedEnemies = game.save?.codex?.enemies || [];
  const savedKills = game.save?.codex?.enemyKills || {};
  const savedFusions = game.save?.codex?.fusions || [];
  const savedCols = game.save?.codex?.collectibles || [];

  if (cx.tab === 'enemies') {
    for (let i = 0; i < ENEMY_CODEX_LIST.length; i++) {
      const en = ENEMY_CODEX_LIST[i];
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = 122 + col * 242;
      const by = 160 + row * 78;
      const seen = savedEnemies.includes(en.id);
      ctx.fillStyle = seen ? '#1c2b3a' : '#121820';
      ctx.strokeStyle = seen ? '#6ef2ff' : '#3a4654';
      ctx.fillRect(bx, by, 228, 68);
      ctx.strokeRect(bx, by, 228, 68);

      const img = game.assets?.images?.[en.sprite];
      if (img && seen) ctx.drawImage(img, bx + 8, by + 10, 44, 48);
      ctx.fillStyle = seen ? '#ffffff' : '#6c7a89';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ft(ctx, seen ? `${en.name} (击杀 ${savedKills[en.id] || 0})` : '??? (未遭遇)', bx + 60, by + 28, 160);
      ctx.fillStyle = '#9bb2c8';
      ctx.font = '400 11px "Microsoft YaHei", sans-serif';
      ft(ctx, seen ? en.desc.slice(0, 14) : '探索关卡解锁条目', bx + 60, by + 50, 160);
    }
  } else if (cx.tab === 'fusions') {
    const recipes = Object.values(FUSION_WEAPONS);
    const cardH = recipes.length > 4 ? 88 : 106;
    const rowStep = recipes.length > 4 ? 96 : 124;
    for (let i = 0; i < recipes.length; i++) {
      const f = recipes[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 126 + col * 356;
      const by = 162 + row * rowStep;
      const unlocked = savedFusions.includes(f.id);
      ctx.fillStyle = unlocked ? '#1e3028' : '#141a22';
      ctx.strokeStyle = unlocked ? '#ffd84d' : '#404c5c';
      ctx.fillRect(bx, by, 336, cardH);
      ctx.strokeRect(bx, by, 336, cardH);

      const img = game.assets?.images?.[f.iconKey];
      if (img && unlocked) ctx.drawImage(img, bx + 14, by + 16, 52, 52);
      ctx.fillStyle = unlocked ? '#ffd84d' : '#6f7e8e';
      ctx.font = '900 15px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ft(ctx, unlocked ? `${f.cn || f.name} (${f.pair.join(' + ')})` : `未发现融合 (${f.pair.join(' + ')})`, bx + 78, by + 34, 250);
      ctx.fillStyle = '#c0d4e6';
      ctx.font = '400 12px "Microsoft YaHei", sans-serif';
      ft(ctx, unlocked ? f.sub : (f.isCoating ? '使用舌头吞弹/吞羊后激活主武器蘸液' : '尝试在关卡中同时拾取两把武器'), bx + 78, by + 62, 250);
    }
  } else if (cx.tab === 'collectibles') {
    for (let i = 0; i < HIDDEN_COLLECTIBLES.length; i++) {
      const item = HIDDEN_COLLECTIBLES[i];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 126 + col * 356;
      const by = 156 + row * 64;
      const found = savedCols.includes(item.id);
      ctx.fillStyle = found ? '#28261a' : '#141a22';
      ctx.strokeStyle = found ? '#ffd84d' : '#3d4856';
      ctx.fillRect(bx, by, 336, 56);
      ctx.strokeRect(bx, by, 336, 56);

      const rImg = game.assets?.images?.[`art3_${item.id}`];
      const starImg = game.assets?.images?.[found ? 'art3_ui_star_on' : 'art3_ui_star_off'];
      const textX = rImg ? bx + 54 : bx + 16;
      const textW = rImg ? 268 : 304;
      if (rImg) {
        ctx.save();
        ctx.globalAlpha = found ? 1 : 0.32;
        if (!found) ctx.filter = 'brightness(0.2)';
        ctx.drawImage(rImg, bx + 8, by + 8, 40, 40);
        ctx.restore();
      }
      ctx.fillStyle = found ? '#ffd84d' : '#6f7e8e';
      ctx.font = '700 14px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      if (starImg) {
        ctx.drawImage(starImg, textX, by + 11, 14, 14);
        ft(ctx, found ? `${item.name} (${item.stageId})` : `隐藏文物 (${item.stageId})`, textX + 18, by + 24, textW - 18);
      } else {
        ft(ctx, found ? `★ ${item.name} (${item.stageId})` : `☆ 隐藏文物 (${item.stageId})`, textX, by + 24, textW);
      }
      ctx.fillStyle = '#b4c6d8';
      ctx.font = '400 12px "Microsoft YaHei", sans-serif';
      ft(ctx, found ? item.desc : '隐藏在关卡高台或密道中', textX, by + 44, textW);
    }
    // W6-M8: form-secret relics row
    const formFound = FORM_COLLECTIBLES.filter((f) => savedCols.includes(f.id)).length;
    ctx.fillStyle = '#9fe6ff';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`变身秘宝 ${formFound}/${FORM_COLLECTIBLES.length}`, 126, 414);
    const FORM_RELIC_ICON = { tadpole: 'art3_relic_tadpole', balloon: 'art3_relic_balloon', frozen: 'art3_relic_frozen' };
    const FORM_ICON = { tadpole: 'formTadpole0', balloon: 'formBalloon0', frozen: 'formFrozen0' };
    for (let i = 0; i < FORM_COLLECTIBLES.length; i++) {
      const item = FORM_COLLECTIBLES[i];
      const bx = 126 + i * 240;
      const by = 420;
      const found = savedCols.includes(item.id);
      ctx.fillStyle = found ? '#1a2a30' : '#141a22';
      ctx.strokeStyle = found ? '#6ee0ff' : '#3d4856';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, 228, 52);
      ctx.strokeRect(bx, by, 228, 52);
      const img = game.assets?.images?.[FORM_RELIC_ICON[item.form]] || game.assets?.images?.[FORM_ICON[item.form]];
      if (img) {
        const s = Math.min(40 / img.width, 40 / img.height);
        const iw = img.width * s, ih = img.height * s;
        ctx.save();
        ctx.globalAlpha = found ? 1 : 0.28;
        if (!found) ctx.filter = 'brightness(0.2)';
        ctx.drawImage(img, bx + 6 + (40 - iw) / 2, by + 6 + (40 - ih) / 2, iw, ih);
        ctx.restore();
      }
      const fStarImg = game.assets?.images?.[found ? 'art3_ui_star_on' : 'art3_ui_star_off'];
      ctx.textAlign = 'left';
      ctx.fillStyle = found ? '#6ee0ff' : '#6f7e8e';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      if (fStarImg) {
        ctx.drawImage(fStarImg, bx + 52, by + 10, 14, 14);
        ft(ctx, found ? item.name : '变身秘宝', bx + 70, by + 22, 152);
      } else {
        ft(ctx, found ? `★ ${item.name}` : '☆ 变身秘宝', bx + 54, by + 22, 168);
      }
      ctx.fillStyle = '#b4c6d8';
      ctx.font = '400 11px "Microsoft YaHei", sans-serif';
      ft(ctx, found ? `(${item.stageId})` : '需要变身才能进入的秘密房间', bx + 54, by + 40, 168);
    }
  } else if (cx.tab === 'routes') {
    ROUTE_CODEX_STAGES.forEach((st, i) => {
      const rd = STAGE_DEF_MAP[st.id]?.routes;
      const rec = game.save?.stages?.[st.id]?.routes;
      const by = 156 + i * 71;
      ctx.fillStyle = '#d6e4f2';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(st.label, 126, by + 13);
      ['A', 'B'].forEach((k, j) => {
        const bx = 126 + j * 356;
        const meta = rd ? (k === 'A' ? rd.A : rd.B) : null;
        const done = Boolean(rec?.[k]?.cleared);
        const col = k === 'A' ? '#9be36a' : '#ffb45a';
        ctx.fillStyle = done ? '#1c2b22' : '#121820';
        ctx.strokeStyle = done ? col : '#3a4654';
        ctx.lineWidth = 1.5;
        ctx.fillRect(bx, by + 18, 336, 42);
        ctx.strokeRect(bx, by + 18, 336, 42);
        ctx.save();
        ctx.fillStyle = done ? col : '#56626f';
        ctx.strokeStyle = done ? col : '#56626f';
        ctx.lineWidth = 2;
        drawRouteIcon(ctx, done ? meta?.icon : 'minecart', bx + 28, by + 39, game.assets?.images, 30, done ? 1 : 0.35);
        ctx.restore();
        ctx.fillStyle = done ? col : '#6c7a89';
        ctx.font = '700 14px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ft(ctx, `路线 ${k}：${done ? (meta?.name || '???') : '???'}`, bx + 58, by + 35, 270);
        ctx.fillStyle = '#9bb2c8';
        ctx.font = '400 11px "Microsoft YaHei", sans-serif';
        ft(ctx, done ? '已探索' : '未探索 · 通关该路线解锁', bx + 58, by + 52, 270);
      });
    });
    // Unified hidden zones footer bar (dedicated non-overlapping row for both desktop & touch)
    const hzStats = countAllHiddenZones(game.save);
    const hzComplete = hzStats.total > 0 && hzStats.found >= hzStats.total;
    ctx.fillStyle = hzComplete ? 'rgba(24, 52, 68, 0.85)' : 'rgba(18, 28, 40, 0.85)';
    ctx.strokeStyle = hzComplete ? '#6ee0ff' : '#3a4c62';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(126, 440, 692, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hzComplete ? '#9fe6ff' : '#c6d8ea';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ft(ctx, `隐藏区已发现 ${hzStats.found}/${hzStats.total}`, 140, 460, 260);
    ctx.fillStyle = '#8fa8c2';
    ctx.font = '400 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ft(ctx, `变身隐藏区 ${hzStats.formFound}/${hzStats.formTotal} · 载具隐藏区 ${hzStats.vehicleFound}/${hzStats.vehicleTotal}`, 804, 460, 400);
    ctx.textAlign = 'left';
  } else if (cx.tab === 'sisters') {
    const savedNotes = Array.isArray(game.save?.codex?.sisterNotes) ? game.save.codex.sisterNotes : [];
    const totalNotes = getTotalSisterNotesCount();
    const smashed = Number(game.save?.stats?.screensSmashed || 0);

    // Warm story summary header
    ctx.fillStyle = 'rgba(42, 20, 48, 0.85)';
    ctx.strokeStyle = '#ff9ae8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(122, 154, 716, 46, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe3f7';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `青蛙妹妹「${SISTER_LORE.frogSister}」与山羊姐姐「${SISTER_LORE.goatSister}」：虽然经常打闹吵嘴，最后发现她们还是离不开的好姐妹，未来的路还是一起走。`,
      134,
      173,
      isTouchFont() ? 700 : undefined
    );
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 11px "Microsoft YaHei", Consolas, sans-serif';
    ft(ctx, `已发现姐妹彩蛋 ${savedNotes.length}/${totalNotes}  ·  已打爆大屏幕 ${smashed} 台  ·  点击任意关卡可重温开篇与终幕漫画`, 134, 192, 700);

    // 8 Stage Sister Memory Cards (2x4)
    for (let i = 0; i < SISTER_STAGE_META.length; i++) {
      const meta = SISTER_STAGE_META[i];
      const cfg = STAGE_ENV_STORIES[meta.id] || { signs: [], screens: [] };
      const allEntries = [...(cfg.signs || []), ...(cfg.screens || [])];
      const foundEntries = allEntries.filter((it) => savedNotes.includes(it.id));
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 122 + col * 362;
      const by = 208 + row * 56;
      const hasAny = foundEntries.length > 0;

      ctx.fillStyle = hasAny ? '#261d30' : '#141a22';
      ctx.strokeStyle = hasAny ? '#ff9ae8' : '#3d4856';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, by, 354, 48);
      ctx.strokeRect(bx, by, 354, 48);

      ctx.fillStyle = hasAny ? '#ffb8ec' : '#9bb0c6';
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ft(ctx, `${meta.label} (${foundEntries.length}/${allEntries.length})`, bx + 10, by + 19, 256);

      const preview = hasAny
        ? (foundEntries[foundEntries.length - 1].sisterNote || '').slice(0, 21)
        : '点击可直接看本关开篇与终幕漫画';
      ctx.fillStyle = hasAny ? '#e4d6f5' : '#8094aa';
      ctx.font = '400 11px "Microsoft YaHei", sans-serif';
      ft(ctx, preview, bx + 10, by + 39, 256);

      // Clear clickable comic replay pill on every stage card (M1~M8)
      const pillX = bx + 274;
      const pillY = by + 11;
      ctx.fillStyle = hasAny ? '#6b295e' : '#3a2240';
      ctx.strokeStyle = hasAny ? '#ffd84d' : '#ff9ae8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, 72, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff2cc';
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▶ 看漫画', pillX + 36, pillY + 17);
    }

    // Bottom buttons: Replay Prologue (left) + Full 8-Stage Comic Theater (right)
    ctx.fillStyle = '#5c2352';
    ctx.strokeStyle = '#ff9ae8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(122, 440, 348, 32, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff0fb';
    ctx.font = '900 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶ 重温序章漫画（悦悦与欣欣）', 296, 461);

    ctx.fillStyle = '#2d4d2c';
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(490, 440, 348, 32, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5cc';
    ctx.font = '900 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶ 连播全 8 关漫画（17 套剧场）', 664, 461);
  }

  ctx.restore();
}
