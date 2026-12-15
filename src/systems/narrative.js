// T16 + W3.0: Inter-stage 3-4 Panel Comic Cutscenes & Dual Endings
// Integrates the heartwarming hidden sister tale:
//   - Frog Little Sister: 悦悦 (Yueyue)
//   - Goat Big Sister:    欣欣 (Xinxin)
// Supports optional full-bleed pixel-comic artwork via panel.artKey (graceful fallback to sprite).

import { VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { isTouchFont } from '../render/fontScale.js';

export const COMIC_ART_SLOTS = {
  intro: ['comicIntro1', 'comicIntro2', 'comicIntro3', 'comicIntro4'],
  cave: ['comicMid1', 'comicMid2', 'comicMid3', 'comicMid4'],
  space_victory: ['comicVictory1', 'comicVictory2', 'comicVictory3', 'comicVictory4'],
  space_peace: ['comicPeace1', 'comicPeace2', 'comicPeace3', 'comicPeace4'],
};

export const STAGE_COMICS = {
  intro: {
    title: '序章 · 池塘边的姐妹斗嘴',
    panels: [
      { bg: '#223b26', artKey: 'comicIntro1', speaker: 'frogIdle', text: '青蛙妹妹悦悦和山羊姐姐欣欣，又为草坪和遥控器吵嘴啦！' },
      { bg: '#3d2a1b', artKey: 'comicIntro2', speaker: 'goatCharge1', text: '欣欣气鼓鼓戴上大帝头盔：哼，我要建立山羊帝国抢走嫩草！' },
      { bg: '#1e3345', artKey: 'comicIntro3', speaker: 'frogThrow', text: '悦悦扛起水枪大喊：欣欣姐别跑，看我一路把你追回家！' },
      { bg: '#263829', artKey: 'comicIntro4', speaker: 'powFrog', text: '爷爷蛙笑着摇头：这俩姐妹，打闹归打闹，谁也离不开谁呀…' },
    ],
  },
  valley: {
    title: '第一章终幕 · 铁角突破',
    panels: [
      { bg: '#263829', speaker: 'frogIdle', text: '悦悦：铁角山谷的山羊兵退啦，欣欣姐肯定跑去沙漠了！' },
      { bg: '#3b2e1a', speaker: 'powFrog', text: '爷爷蛙：她临走前还偷偷留了干粮箱给妹妹呢！' },
      { bg: '#4a2b14', speaker: 'bossDesertP1', text: '前方警告：沙暴蝎王机甲正在苏醒…' },
    ],
  },
  desert: {
    title: '第二章终幕 · 沙海生还',
    panels: [
      { bg: '#4d3216', speaker: 'frogVictory', text: '悦悦：连沙虫肚子都拦不住我，欣欣姐休想甩掉我！' },
      { bg: '#163b36', speaker: 'powFrog', text: '爷爷蛙：前方翡翠绿洲的水库，正是姐姐最爱吃嫩草的地方！' },
      { bg: '#123042', speaker: 'bossOasisP1', text: '鳄羊艇已封锁河道，准备迎战涨潮！' },
    ],
  },
  oasis: {
    title: '第三章终幕 · 激流勇进',
    panels: [
      { bg: '#18423a', speaker: 'frogIdle', text: '绿洲水源夺回！荷叶边还贴着姐姐写的“别着凉”便签。' },
      { bg: '#271940', speaker: 'powFrog', text: '爷爷蛙：山羊帝国钻进幽晶洞穴了，快追！' },
      { bg: '#1e1233', speaker: 'bossCaveP1', text: '深处传来地心钻头巨兽的轰鸣声…' },
    ],
  },
  cave: {
    title: '第四章终幕 · 萤火照路（中段转折）',
    panels: [
      { bg: '#251c42', artKey: 'comicMid1', speaker: 'frogVictory', text: '悦悦冲出幽暗矿道，发现沿路萤火虫全是欣欣姐故意放的！' },
      { bg: '#2e224a', artKey: 'comicMid2', speaker: 'goatEat', text: '原来嘴硬的姐姐怕妹妹怕黑，嘴上吵架心里一直护着悦悦。' },
      { bg: '#122b44', artKey: 'comicMid3', speaker: 'powFrog', text: '爷爷蛙：舰队正驶向怒涛海洋，去把傲娇姐姐接回家吧！' },
      { bg: '#0c2238', artKey: 'comicMid4', speaker: 'bossOceanP1', text: '前方怒涛滚滚，无畏战舰主炮已瞄准甲板！' },
    ],
  },
  ocean: {
    title: '第五章终幕 · 潜入深渊',
    panels: [
      { bg: '#12304a', speaker: 'frogIdle', text: '悦悦：铁甲舰沉啦，晕船的欣欣姐竟然坐潜艇溜进深海了！' },
      { bg: '#091f36', speaker: 'powFrog', text: '爷爷蛙：小心别吵醒沉睡的深海巨鲸！' },
      { bg: '#07162b', speaker: 'bossDeepseaP1', text: '章鱼潜艇在漆黑海底亮起了红眼…' },
    ],
  },
  deepsea: {
    title: '第六章终幕 · 冲上云霄',
    panels: [
      { bg: '#0e2842', speaker: 'frogVictory', text: '深海危机解除！欣欣姐的飞艇舰队冲上云端啦！' },
      { bg: '#2a4668', speaker: 'powFrog', text: '爷爷蛙：搭上上升气流，追上去跟姐姐好好聊聊！' },
      { bg: '#3c4c6b', speaker: 'bossSkyP1', text: '苍穹母舰展开气囊，高空决战开始！' },
    ],
  },
  sky: {
    title: '第七章终幕 · 迈向星海',
    panels: [
      { bg: '#2a4a70', speaker: 'frogIdle', text: '悦悦：从山谷追到云端，最后就剩轨道空间站啦！' },
      { bg: '#1a1538', speaker: 'powFrog', text: '爷爷蛙：欣欣大帝其实又饿又想妹妹，就差个台阶下！' },
      { bg: '#100c2b', speaker: 'bossSpaceP1', text: '最终决战：银河大帝山羊神机！' },
      { bg: '#1e2c1a', speaker: 'goatSurrender', text: '提示：大帝残血显出真身时，可按 [G] 递出嫩草与姐姐和好！' },
    ],
  },
  space_victory: {
    title: '真结局 A · 银河凯旋与姐妹重逢',
    panels: [
      { bg: '#141236', artKey: 'comicVictory1', speaker: 'frogVictory', text: '悦悦一枪打飞银河大帝头盔，露出气鼓鼓的姐姐欣欣！' },
      { bg: '#26214a', artKey: 'comicVictory2', speaker: 'goatSurrender', text: '姐妹俩互瞪三秒“噗嗤”笑出声：打闹了八关，还是你懂我！' },
      { bg: '#224228', artKey: 'comicVictory3', speaker: 'powFrog', text: '爷爷蛙们齐聚蛙村竖起凯旋碑，欢迎打完架回家的姐妹俩！' },
      { bg: '#1c3a22', artKey: 'comicVictory4', speaker: 'frogIdle', text: '吵归吵、闹归闹，悦悦和欣欣拉紧双手——未来的路一起走！' },
    ],
  },
  space_peace: {
    title: '隐藏结局 B · 请姐姐吃草，永远的好姐妹',
    panels: [
      { bg: '#1c2b20', artKey: 'comicPeace1', speaker: 'frogIdle', text: '悦悦递出一大把鲜嫩牧草，大帝欣欣摘下头盔两眼放光！' },
      { bg: '#2a3d24', artKey: 'comicPeace2', speaker: 'goatSurrender', text: '欣欣红着脸：咩…笨蛋悦悦，以后吵嘴可不许再冷战啦！' },
      { bg: '#204224', artKey: 'comicPeace3', speaker: 'powFrog', text: '山羊帝国宣布停战！欣欣和悦悦一起回到暖洋洋的蛙村草坪。' },
      { bg: '#2d4d26', artKey: 'comicPeace4', speaker: 'frogVictory', text: '虽然总爱打闹吵嘴，但她们永远是离不开的好姐妹，未来的路一起走！' },
    ],
  },
};

export function createNarrativeState() {
  return {
    active: false,
    comicKey: null,
    comic: null,
    panelIndex: 0,
    onDone: null,
  };
}

export function startComicCutscene(game, comicKey, onDone) {
  const comic = STAGE_COMICS[comicKey];
  if (!comic) {
    if (onDone) onDone();
    return false;
  }
  game.assets?.preloadKeys?.(comic.panels.map((p) => p.artKey).filter(Boolean));
  game.narrative = {
    active: true,
    comicKey,
    comic,
    panelIndex: comic.panels.length, // reveal all panels cleanly with highlight
    timer: 0,
    onDone: onDone || null,
  };
  game.state = 'comic';
  return true;
}

export function canOfferGrassToEmperor(game) {
  return (
    (!game?.mode || game.mode.type === 'campaign') &&
    game?.stage?.id === 'space' &&
    game?.boss?.active &&
    !game?.boss?.dead &&
    game.boss.phase >= 3
  );
}

export function triggerFeedGrassPeaceEnding(game) {
  if (!canOfferGrassToEmperor(game)) return false;
  game.boss.dead = true;
  game.boss.hp = 0;
  game.boss.state = 'peace';
  if (game.save) {
    game.save.ending = 'peace';
    game.saveSystem?.persist();
  }
  game.audio.playMissionComplete(true);
  game.particles.addPopup(game.boss.x, game.boss.y - 140, '欣欣 & 悦悦吃草和解!!', '#b8ff6b', 1.4);
  startComicCutscene(game, 'space_peace', () => {
    game.enterVillage();
  });
  return true;
}

export function recordVictoryEnding(game) {
  if (game.stage?.id === 'space' && game.save) {
    if (game.save.ending !== 'peace') {
      game.save.ending = 'victory';
      game.saveSystem?.persist();
    }
  }
}

export function updateComicCutscene(game, dt) {
  const n = game.narrative;
  if (!n || !n.active) return;
  n.timer = (n.timer || 0) + dt;
  if (
    n.timer > 0.25 &&
    (game.input.startPressed || game.input.jumpPressed || game.input.mouseJustLeft || game.input.pausePressed)
  ) {
    const cb = n.onDone;
    n.active = false;
    n.onDone = null;
    if (cb) cb();
    else game.returnToTitle();
  }
}

function drawWrappedBubbleText(ctx, text, cx, topY, maxW, lineH = 16) {
  const chars = [...String(text || '')];
  const lines = [];
  let cur = '';
  for (const ch of chars) {
    const test = cur + ch;
    if (ctx.measureText(test).width > maxW && cur.length > 0) {
      lines.push(cur);
      cur = ch;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  const startY = lines.length <= 1 ? topY + 8 : topY;
  lines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, cx, startY + idx * lineH);
  });
}

export function renderComicCutscene(ctx, game) {
  const n = game.narrative;
  if (!n || !n.active || !n.comic) return;
  const comic = n.comic;

  ctx.save();
  ctx.fillStyle = '#0c1018';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 24px "Microsoft YaHei", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(comic.title, VIEW_WIDTH / 2, 48);

  const count = comic.panels.length;
  const cols = count <= 3 ? count : 2;
  const rows = count <= 3 ? 1 : 2;
  const pad = 20;
  const totalW = VIEW_WIDTH - 80;
  const totalH = VIEW_HEIGHT - 142;
  const pw = (totalW - pad * (cols - 1)) / cols;
  const ph = (totalH - pad * (rows - 1)) / rows;

  for (let i = 0; i < count; i++) {
    const p = comic.panels[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 40 + col * (pw + pad);
    const y = 70 + row * (ph + pad);

    ctx.fillStyle = p.bg || '#1c2430';
    ctx.fillRect(x, y, pw, ph);

    const artImg = p.artKey && game.assets?.images?.[p.artKey];
    if (artImg) {
      // Full-bleed comic panel illustration (aspect-preserving cover crop)
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      ctx.beginPath();
      ctx.rect(x + 2, y + 2, pw - 4, ph - 4);
      ctx.clip();
      const boxW = pw - 4;
      const boxH = ph - 4;
      const scale = Math.max(boxW / artImg.width, boxH / artImg.height);
      const dw = artImg.width * scale;
      const dh = artImg.height * scale;
      ctx.drawImage(artImg, x + 2 + (boxW - dw) / 2, y + 2 + (boxH - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      const img = game.assets?.images?.[p.speaker];
      if (img) {
        const ih = Math.min(ph * 0.54, 126);
        const iw = (img.width / img.height) * ih;
        ctx.drawImage(img, x + pw / 2 - iw / 2, y + 14, iw, ih);
      }
    }

    // Crisp comic border + panel number badge
    ctx.strokeStyle = '#ffd84d';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, pw, ph);

    ctx.fillStyle = 'rgba(18, 22, 32, 0.88)';
    ctx.fillRect(x + 6, y + 6, 22, 20);
    ctx.fillStyle = '#ffd84d';
    ctx.font = '900 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 17, y + 20);

    // Comic speech bubble at bottom of panel
    const bubbleH = 50;
    const bubbleY = y + ph - bubbleH - 8;
    ctx.fillStyle = 'rgba(255, 252, 238, 0.94)';
    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x + 10, bubbleY, pw - 20, bubbleH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#161616';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    drawWrappedBubbleText(ctx, isTouchFont() ? p.text.replace('可按 [G] 递出', '可点【献草】递出') : p.text, x + pw / 2, bubbleY + 21, pw - 36, 17);
  }

  ctx.fillStyle = '#b8ff6b';
  ctx.font = '700 14px "Microsoft YaHei", Consolas, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isTouchFont() ? '点击屏幕 继续下一章' : '按 Enter / 空格 / 点击 继续下一章', VIEW_WIDTH / 2, VIEW_HEIGHT - 22);
  ctx.restore();
}
