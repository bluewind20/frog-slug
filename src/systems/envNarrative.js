// W3.0 Foundation: Environmental Storytelling & Sister Easter Egg System
// Core hidden heartwarming tale woven across all 8 stages:
//   - Little Sister Frog: 悦悦 (Yueyue)
//   - Big Sister Goat:    欣欣 (Xinxin)
//   Although they bicker and roughhouse constantly, they are inseparable sisters
//   who walk the road ahead together.

import { VIEW_WIDTH, GROUND_Y } from '../constants.js';

export const SISTER_LORE = {
  frogSister: '悦悦',
  goatSister: '欣欣',
  motto: '打闹吵嘴是一时，好姐妹是一辈子，未来的路还是一起走。',
};

// Patrol goat idle document/grass chewing & sister gossip bubbles (used by goatBrain in W3-M2)
export const GOAT_IDLE_CHEW_LINES = [
  '嚼嚼…这份密报写着"不许欺负悦悦"？',
  '嚼草中…大帝姐姐其实超疼妹妹的！',
  '咔嚓咔嚓…哎呀把欣欣大帝的演讲稿嚼了！',
  '嘘！大帝偷偷往箱子里塞了悦悦爱吃的糖！',
  '嚼嚼…听说大帝戴头盔只是为了装酷…',
  '奇怪，山羊大帝和青蛙队长吵架像亲姐妹？',
  '嗯~蛙村的嫩草真香，怪不得欣欣姐馋哭了！',
  '嚼纸条：写着"吵完架记得回家吃晚饭"…',
];

// 8-stage environmental props (background bitten signs/posters + shootable Emperor broadcast screens)
export const STAGE_ENV_STORIES = {
  valley: {
    signs: [
      {
        id: 'valley_sign_nofrog',
        kind: 'sign_no_frog',
        x: 780,
        y: GROUND_Y,
        title: '禁止青蛙！',
        subtext: '(半角被羊啃掉了)',
        sisterNote: '背面小字：悦悦不许再踩姐姐欣欣的草坪！——欣',
        bitten: true,
      },
      {
        id: 'valley_poster_sister',
        kind: 'poster_empire',
        x: 3420,
        y: GROUND_Y,
        title: '山羊帝国招兵处',
        subtext: '福利：包吃嫩草',
        sisterNote: '角落涂鸦：欣欣姐别跑，快把遥控器还给我！——悦悦',
        tilt: -0.08,
      },
    ],
    screens: [
      {
        id: 'valley_screen_1',
        x: 1360,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：听着悦悦！今天这片山谷归姐姐管！',
          '欣欣大帝：不把零食交出来就别想过铁角桥！',
        ],
        smashQuip: '欣欣：喂！悦悦你怎么又把姐姐的电视打爆了！！',
        sisterNote: '铁角山谷记忆：吵完遥控器就离家建帝国的傲娇姐姐欣欣',
      },
    ],
  },
  desert: {
    signs: [
      {
        id: 'desert_sign_nofrog',
        kind: 'sign_no_frog',
        x: 920,
        y: GROUND_Y,
        title: '严禁蛙类入沙',
        subtext: '(下方被啃出牙印)',
        sisterNote: '便签：沙漠晒，水壶留给悦悦挂在前面箱子里了——欣欣',
        bitten: true,
      },
      {
        id: 'desert_poster_sister',
        kind: 'poster_empire',
        x: 4120,
        y: GROUND_Y,
        title: '帝国防晒通告',
        subtext: '大帝亲笔歪字',
        sisterNote: '涂鸦：谁说我怕晒？等抓到姐姐一起吃冰棍！——悦悦',
        tilt: 0.09,
      },
    ],
    screens: [
      {
        id: 'desert_screen_1',
        x: 1860,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：哼！沙漠这么热，妹妹你肯定追不上来！',
          '欣欣大帝：……等等，你带防晒水壶了没？',
        ],
        smashQuip: '悦悦：少啰嗦！打碎屏幕直接去前面找你算账！',
        sisterNote: '烈日沙漠记忆：嘴上嫌弃却偷偷给妹妹备好水壶的欣欣',
      },
    ],
  },
  oasis: {
    signs: [
      {
        id: 'oasis_sign_nofrog',
        kind: 'sign_no_frog',
        x: 700,
        y: GROUND_Y,
        title: '禁止蛙蛙玩水',
        subtext: '(缺了一大口)',
        sisterNote: '小纸条：过河抓紧荷叶别着凉，笨蛋悦悦——欣',
        bitten: true,
      },
      {
        id: 'oasis_poster_sister',
        kind: 'poster_empire',
        x: 2950,
        y: GROUND_Y,
        title: '绿洲牧草专供',
        subtext: '大帝严选嫩草',
        sisterNote: '悦悦留言：我就知道姐姐最爱绿洲边的小嫩草！',
        tilt: -0.07,
      },
    ],
    screens: [
      {
        id: 'oasis_screen_1',
        x: 1980,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：这片绿洲的嫩草全归本大帝所有！',
          '欣欣大帝：悦悦你要是饿了……勉强分你半片荷叶！',
        ],
        smashQuip: '欣欣：嘶——刚买的高清防水大屏又被悦悦崩了！',
        sisterNote: '翡翠绿洲记忆：一边霸占草坪一边留荷叶垫脚的姐妹默契',
      },
    ],
  },
  cave: {
    signs: [
      {
        id: 'cave_sign_nofrog',
        kind: 'sign_no_frog',
        x: 840,
        y: GROUND_Y,
        title: '洞内禁止呱叫',
        subtext: '(木板缺了半边)',
        sisterNote: '纸条：洞里太黑，姐姐特意多放了萤火虫给你照路——欣欣',
        bitten: true,
      },
      {
        id: 'cave_poster_sister',
        kind: 'poster_empire',
        x: 3860,
        y: GROUND_Y,
        title: '矿道安全守则',
        subtext: '头盔必须戴好',
        sisterNote: '悦悦涂鸦：原来萤火虫是欣欣姐放的…哼，算你还有点良心！',
        tilt: 0.08,
      },
    ],
    screens: [
      {
        id: 'cave_screen_1',
        x: 1740,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：幽晶洞穴伸手不见五指，怕黑就赶紧回家！',
          '欣欣大帝：咳，门口那群萤火虫才不是我故意留的！',
        ],
        smashQuip: '欣欣：哎呀！矿道电视修一次要两百蝌蚪币啊悦悦！！',
        sisterNote: '幽晶洞穴记忆：嘴硬心软，怕妹妹怕黑偷偷点亮满洞萤火虫',
      },
    ],
  },
  ocean: {
    signs: [
      {
        id: 'ocean_sign_nofrog',
        kind: 'sign_no_frog',
        x: 680,
        y: GROUND_Y,
        title: '甲板禁止跳蛙',
        subtext: '(被羊啃出波浪边)',
        sisterNote: '便签：海风大，别光顾着耍帅，记得拉紧头巾——欣欣',
        bitten: true,
      },
      {
        id: 'ocean_poster_sister',
        kind: 'poster_empire',
        x: 2740,
        y: GROUND_Y,
        title: '无畏舰队招募',
        subtext: '晕船可领酸梅',
        sisterNote: '悦悦涂鸦：明明每次坐船先晕的是姐姐你自己！',
        tilt: -0.09,
      },
    ],
    screens: [
      {
        id: 'ocean_screen_1',
        x: 1520,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：哈哈！本大帝的无畏战舰扬帆起航啦！',
          '欣欣大帝：呕…风浪有点大…悦悦你别笑我晕船！',
        ],
        smashQuip: '悦悦：哈哈哈！看我帮姐姐关掉晕船直播间！',
        sisterNote: '怒涛海洋记忆：互相揭短又忍不住担心的航海打闹',
      },
    ],
  },
  deepsea: {
    signs: [
      {
        id: 'deepsea_sign_nofrog',
        kind: 'sign_no_frog',
        x: 740,
        y: GROUND_Y,
        title: '深海禁止吐泡',
        subtext: '(贝壳和牙印共存)',
        sisterNote: '防水瓶信：就算你躲到海底我也追得到你！——悦悦',
        bitten: true,
      },
      {
        id: 'deepsea_poster_sister',
        kind: 'poster_empire',
        x: 3480,
        y: GROUND_Y,
        title: '潜艇食堂菜单',
        subtext: '海带丝 + 嫩青草',
        sisterNote: '欣欣批注：给妹妹留一份加甜海藻果冻！',
        tilt: 0.06,
      },
    ],
    screens: [
      {
        id: 'deepsea_screen_1',
        x: 1660,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：潜进海底总该清静了吧？',
          '欣欣大帝：……悦悦你真的一路游下来了？！',
        ],
        smashQuip: '欣欣：咕噜噜！潜艇防水显示器漏水了啦悦悦！',
        sisterNote: '幽暗深海记忆：海底再深也隔不开两个互相牵挂的姐妹',
      },
    ],
  },
  sky: {
    signs: [
      {
        id: 'sky_sign_nofrog',
        kind: 'sign_no_frog',
        x: 820,
        y: GROUND_Y,
        title: '云端禁止蹦蛙',
        subtext: '(边角缺了一块)',
        sisterNote: '纸飞机字条：小时候说好一起飞上天，怎么变成云端吵架啦？',
        bitten: true,
      },
      {
        id: 'sky_poster_sister',
        kind: 'poster_empire',
        x: 3820,
        y: GROUND_Y,
        title: '飞艇观光指南',
        subtext: '高空看日落最佳',
        sisterNote: '欣欣留言：其实高空的云真好看，真想和悦悦并肩看一次。',
        tilt: -0.07,
      },
    ],
    screens: [
      {
        id: 'sky_screen_1',
        x: 1780,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：飞艇母舰已升空！谁也拦不住本大帝！',
          '欣欣大帝：喂悦悦，高空风大，跳伞记得拉绳子啊！',
        ],
        smashQuip: '悦悦：收到啦欣欣姐！等我拆完屏幕就上来拉你回家！',
        sisterNote: '苍穹云海记忆：云端之上，嘴硬的姐姐终于藏不住想并肩的心意',
      },
    ],
  },
  space: {
    signs: [
      {
        id: 'space_sign_nofrog',
        kind: 'sign_no_frog',
        x: 780,
        y: GROUND_Y,
        title: '星际禁蛙告示',
        subtext: '(太空头盔啃痕)',
        sisterNote: '涂鸦：欣欣 & 悦悦 · 从小打闹到宇宙尽头！',
        bitten: true,
      },
      {
        id: 'space_poster_sister',
        kind: 'poster_empire',
        x: 4220,
        y: GROUND_Y,
        title: '银河姐妹公约',
        subtext: '吵架不过夜',
        sisterNote: '秘密刻字：虽然经常打闹吵嘴，未来的路还是一起走！',
        tilt: 0.05,
      },
    ],
    screens: [
      {
        id: 'space_screen_1',
        x: 1620,
        y: GROUND_Y,
        hp: 4,
        speechLines: [
          '欣欣大帝：没想到你追到太空了，不愧是我妹妹悦悦…',
          '欣欣大帝：好吧，打完这场……我们一起回家吃草吧！',
        ],
        smashQuip: '欣欣：笨蛋悦悦！最后一台星际大屏也打烂啦（笑）',
        sisterNote: '银河空间站记忆：打闹到宇宙尽头，才发现彼此是最离不开的好姐妹',
      },
    ],
  },
};

export function getTotalSisterNotesCount() {
  let total = 0;
  for (const cfg of Object.values(STAGE_ENV_STORIES)) {
    total += (cfg.signs?.length || 0) + (cfg.screens?.length || 0);
  }
  return total;
}

export function recordSisterNote(game, noteId, noteText) {
  if (!game?.save || !noteId) return false;
  if (!game.save.codex) {
    game.save.codex = { fusions: [], enemies: [], enemyKills: {}, collectibles: [], sisterNotes: [] };
  }
  if (!Array.isArray(game.save.codex.sisterNotes)) {
    game.save.codex.sisterNotes = [];
  }
  if (game.save.codex.sisterNotes.includes(noteId)) return false;
  // Respect boss_rush zero-save-pollution contract
  if (game.mode?.type === 'boss_rush') return false;
  game.save.codex.sisterNotes.push(noteId);
  game.saveSystem?.persist();
  if (noteText && game.particles) {
    game.particles.addPopup(
      game.player?.x || 200,
      (game.player?.y || GROUND_Y) - 108,
      '♥ 姐妹彩蛋已收录',
      '#ffb3e6',
      0.9
    );
  }
  return true;
}

export function initEnvNarrative(game) {
  const sid = game?.stage?.id;
  const modeType = game?.mode?.type || 'campaign';
  if (!sid || modeType === 'endless' || modeType === 'boss_rush') {
    game.envNarrative = { signs: [], screens: [] };
    return game.envNarrative;
  }
  const def = STAGE_ENV_STORIES[sid];
  if (!def) {
    game.envNarrative = { signs: [], screens: [] };
    return game.envNarrative;
  }

  const signs = (def.signs || []).map((s) => ({
    ...s,
    discovered: Boolean(game.save?.codex?.sisterNotes?.includes(s.id)),
    hoverGlow: 0,
  }));

  const screens = (def.screens || []).map((sc) => ({
    ...sc,
    w: sc.w || 124,
    h: sc.h || 84,
    mountH: sc.mountH || 124,
    maxHp: sc.hp || 4,
    hp: sc.hp || 4,
    alive: true,
    broken: false,
    flash: 0,
    speechTimer: 0,
    smokeTimer: 0,
  }));

  game.envNarrative = { signs, screens };
  return game.envNarrative;
}

export function updateEnvNarrative(game, dt) {
  const env = game.envNarrative;
  if (!env) return;
  const p = game.player;
  const iso = game.getStageIsolation ? game.getStageIsolation() : {};
  if (iso.hideStageProps) return;

  for (const s of env.signs) {
    const near = p && Math.abs(p.x - s.x) < 76 && Math.abs(p.y - s.y) < 130;
    s.hoverGlow = near ? Math.min(1, (s.hoverGlow || 0) + dt * 5) : Math.max(0, (s.hoverGlow || 0) - dt * 4);
    if (near && !s.discovered) {
      s.discovered = true;
      recordSisterNote(game, s.id, s.sisterNote);
    }
  }

  for (const sc of env.screens) {
    if (sc.flash > 0) sc.flash = Math.max(0, sc.flash - dt);
    if (sc.alive && !sc.broken) {
      sc.speechTimer = (sc.speechTimer || 0) + dt;
    } else if (sc.broken) {
      sc.smokeTimer = (sc.smokeTimer || 0) - dt;
      if (sc.smokeTimer <= 0) {
        sc.smokeTimer = 0.28;
        const topY = sc.y - sc.mountH;
        game.particles?.spawnDust(sc.x + (game.nextFxRandom() - 0.5) * 44, topY + 26, 2, '#505866');
      }
    }
  }
}

export function damageEnvScreen(game, sc, dmg = 1) {
  if (!sc || !sc.alive || sc.broken) return false;
  sc.hp -= dmg;
  sc.flash = 0.1;
  const centerY = sc.y - sc.mountH + sc.h * 0.5;
  game.particles?.spawnHitSparks(sc.x, centerY, '#7be3ff', 7);

  if (sc.hp <= 0) {
    sc.hp = 0;
    sc.alive = false;
    sc.broken = true;
    sc.smokeTimer = 0.05;
    game.audio?.playCrateSmash?.();
    game.audio?.playExplosion?.(false);
    game.particles?.spawnExplosion(sc.x, centerY, 0.85);
    game.particles?.spawnHitSparks(sc.x, centerY, '#ffe94d', 16);
    game.shake = Math.max(game.shake || 0, 5);
    game.addScore?.(300, sc.x, centerY - 46, sc.smashQuip || '大屏幕被打爆啦！+300', '#ff9ae8');
    game.spawnTadpoleCoins?.(sc.x, centerY, 3, 6);

    if (game.runStats) {
      game.runStats.screensSmashed = (game.runStats.screensSmashed || 0) + 1;
    }
    if (game.save && game.mode?.type !== 'boss_rush') {
      if (!game.save.stats) game.save.stats = {};
      game.save.stats.screensSmashed = (game.save.stats.screensSmashed || 0) + 1;
      game.saveSystem?.persist();
    }
    recordSisterNote(game, sc.id, sc.sisterNote);
  }
  return true;
}

export function checkEnvScreenBulletHit(game, b) {
  const env = game.envNarrative;
  if (!env || !env.screens || env.screens.length === 0) return false;
  for (const sc of env.screens) {
    if (!sc.alive || sc.broken) continue;
    const centerY = sc.y - sc.mountH + sc.h * 0.5;
    if (Math.abs(b.x - sc.x) < sc.w * 0.52 && Math.abs(b.y - centerY) < sc.h * 0.56) {
      damageEnvScreen(game, sc, b.dmg || 2);
      return true;
    }
  }
  return false;
}

export function checkEnvScreenExplosion(game, x, y, radius, dmg = 8) {
  const env = game.envNarrative;
  if (!env || !env.screens) return;
  for (const sc of env.screens) {
    if (!sc.alive || sc.broken) continue;
    const centerY = sc.y - sc.mountH + sc.h * 0.5;
    if (Math.hypot(sc.x - x, centerY - y) <= radius + 48) {
      damageEnvScreen(game, sc, dmg);
    }
  }
}

export function checkEnvScreenTongueHit(game, tipX, tipY) {
  const env = game.envNarrative;
  if (!env || !env.screens) return false;
  for (const sc of env.screens) {
    if (!sc.alive || sc.broken) continue;
    const centerY = sc.y - sc.mountH + sc.h * 0.5;
    if (Math.abs(tipX - sc.x) < sc.w * 0.55 && Math.abs(tipY - centerY) < sc.h * 0.6) {
      damageEnvScreen(game, sc, 4);
      return true;
    }
  }
  return false;
}

export function renderEnvNarrativeBg(ctx, game) {
  const env = game.envNarrative;
  if (!env) return;

  // 1) Background humorous bitten signs & crooked Goat Empire / Sister posters
  for (const s of env.signs) {
    const sx = Math.floor(s.x - game.camX);
    if (sx < -140 || sx > VIEW_WIDTH + 140) continue;

    ctx.save();
    if (s.kind === 'sign_no_frog') {
      const signImg = game.assets?.images?.propSignNofrog;
      if (signImg) {
        const sh = 112;
        const sw = (signImg.width / signImg.height) * sh;
        ctx.drawImage(signImg, sx - sw / 2, s.y - sh + 4, sw, sh);
      } else {
        // Wooden post
        ctx.fillStyle = '#5c3c1e';
        ctx.strokeStyle = '#1d1208';
        ctx.lineWidth = 2;
        ctx.fillRect(sx - 4, s.y - 78, 8, 78);
        ctx.strokeRect(sx - 4, s.y - 78, 8, 78);

        // Sign board with bitten top-right corner!
        const bx = sx - 52;
        const by = s.y - 114;
        const bw = 104;
        const bh = 46;
        ctx.fillStyle = '#e8d7a5';
        ctx.strokeStyle = '#2d1c0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw - 18, by);
        // Goat bite marks!
        ctx.lineTo(bx + bw - 12, by + 9);
        ctx.lineTo(bx + bw - 19, by + 16);
        ctx.lineTo(bx + bw - 8, by + 22);
        ctx.lineTo(bx + bw, by + 28);
        ctx.lineTo(bx + bw, by + bh);
        ctx.lineTo(bx, by + bh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Red crossed-out mini frog icon on left
        ctx.strokeStyle = '#d93025';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx + 15, by + 22, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#4cb83c';
        ctx.beginPath();
        ctx.arc(bx + 15, by + 22, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx + 8, by + 15);
        ctx.lineTo(bx + 22, by + 29);
        ctx.stroke();

        ctx.fillStyle = '#2b1a0c';
        ctx.font = '900 10px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(s.title, bx + 27, by + 20);
        ctx.fillStyle = '#735536';
        ctx.font = '700 8px "Microsoft YaHei", sans-serif';
        ctx.fillText(s.subtext || '(被啃了一半)', bx + 26, by + 35);
      }
    } else {
      const posterImg = game.assets?.images?.propPosterEmpire;
      if (posterImg) {
        const ph = 112;
        const pw = (posterImg.width / posterImg.height) * ph;
        ctx.drawImage(posterImg, sx - pw / 2, s.y - ph + 4, pw, ph);
      } else {
        // Crooked Goat Empire propaganda poster on wooden board
        ctx.translate(sx, s.y - 72);
        ctx.rotate(s.tilt || -0.07);
        ctx.fillStyle = '#5c3f24';
        ctx.fillRect(-4, 24, 8, 50);
        ctx.fillStyle = '#f2e3bc';
        ctx.strokeStyle = '#331d10';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-44, -40, 88, 68);
        ctx.strokeRect(-44, -40, 88, 68);
        // Red empire header bar
        ctx.fillStyle = '#b52822';
        ctx.fillRect(-42, -38, 84, 16);
        ctx.fillStyle = '#ffe96b';
        ctx.font = '900 10px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.title, 0, -26);
        // Little goat horn doodle + frog heart doodle
        ctx.fillStyle = '#3c2b1e';
        ctx.font = '700 9px "Microsoft YaHei", sans-serif';
        ctx.fillText(s.subtext || '', 0, -4);
        ctx.fillStyle = '#c43e8a';
        ctx.font = '700 8px "Microsoft YaHei", sans-serif';
        ctx.fillText('♥ 欣欣 & 悦悦', 0, 16);
      }
    }
    ctx.restore();

    // Floating sister note bubble when player walks close!
    if ((s.hoverGlow || 0) > 0.15 && s.sisterNote) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.96, s.hoverGlow);
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      const tw = Math.min(VIEW_WIDTH - 24, Math.ceil(ctx.measureText(s.sisterNote).width) + 20);
      const bx = Math.max(8, Math.min(VIEW_WIDTH - tw - 8, sx - tw / 2));
      const by = s.y - 146;
      ctx.fillStyle = 'rgba(26, 16, 36, 0.90)';
      ctx.strokeStyle = '#ff9ae8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe6f7';
      ctx.textAlign = 'center';
      ctx.fillText(s.sisterNote, bx + tw / 2, by + 16);
      ctx.restore();
    }
  }

  // 2) Destructible Emperor Xinxin Broadcast Screens (shoot to smash!)
  for (const sc of env.screens) {
    const sx = Math.floor(sc.x - game.camX);
    if (sx < -160 || sx > VIEW_WIDTH + 160) continue;

    const topY = sc.y - sc.mountH;
    const leftX = sx - sc.w / 2;

    ctx.save();
    const tvImg = sc.flash > 0 ? game.assets?.flash?.propEmperorTv : game.assets?.images?.propEmperorTv;
    if (tvImg) {
      const tw = sc.w + 16;
      const th = sc.mountH + 22;
      ctx.drawImage(tvImg, sx - tw / 2, sc.y - th + 6, tw, th);
    } else {
      // Steel support poles
      ctx.fillStyle = '#3b4452';
      ctx.strokeStyle = '#12161f';
      ctx.lineWidth = 2;
      ctx.fillRect(leftX + 14, topY + sc.h - 2, 10, sc.mountH - sc.h + 2);
      ctx.strokeRect(leftX + 14, topY + sc.h - 2, 10, sc.mountH - sc.h + 2);
      ctx.fillRect(leftX + sc.w - 24, topY + sc.h - 2, 10, sc.mountH - sc.h + 2);
      ctx.strokeRect(leftX + sc.w - 24, topY + sc.h - 2, 10, sc.mountH - sc.h + 2);

      // Outer TV housing
      ctx.fillStyle = sc.flash > 0 ? '#ffffff' : '#262d3a';
      ctx.strokeStyle = sc.broken ? '#454a54' : '#ff9b42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(leftX, topY, sc.w, sc.h, 7);
      ctx.fill();
      ctx.stroke();
    }

    // Inner display area (aligned inside TV glass bezel when sprite is active)
    const ix = tvImg ? leftX + 15 : leftX + 6;
    const iy = tvImg ? topY + 14 : topY + 6;
    const iw = tvImg ? sc.w - 30 : sc.w - 12;
    const ih = tvImg ? sc.h - 32 : sc.h - 12;

    if (!sc.broken) {
      // Live broadcast screen with Emperor Xinxin portrait + pulsing LIVE dot
      ctx.fillStyle = '#152538';
      ctx.fillRect(ix, iy, iw, ih);

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(110, 242, 255, 0.08)';
      for (let ly = iy; ly < iy + ih; ly += 6) {
        ctx.fillRect(ix, ly, iw, 2);
      }

      // Portrait of Goat Emperor Xinxin
      const pImg = game.assets?.images?.bossSpace1 || game.assets?.images?.goatIdle;
      if (pImg) {
        const ph = ih - 18;
        const pw = Math.min(54, (pImg.width / pImg.height) * ph);
        ctx.drawImage(pImg, ix + 6, iy + 8 + Math.sin(game.time * 6) * 1.5, pw, ph);
      }

      // LIVE badge
      ctx.fillStyle = Math.floor(game.time * 3) % 2 === 0 ? '#ff3838' : '#a82222';
      ctx.fillRect(ix + iw - 36, iy + 4, 32, 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LIVE', ix + iw - 20, iy + 13);

      // Mini prompt & broadcast subtitle
      ctx.fillStyle = '#ffd84d';
      ctx.font = '700 9px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('欣欣大帝', ix + 56, iy + 32);
      ctx.fillStyle = '#8ef0ff';
      ctx.font = '700 8px "Microsoft YaHei", sans-serif';
      ctx.fillText('可击碎!', ix + 56, iy + 48);

      // Speech banner floating above screen when on-screen
      const lines = sc.speechLines || [];
      if (lines.length > 0 && sx > 70 && sx < VIEW_WIDTH - 70) {
        const line = lines[Math.floor((sc.speechTimer || 0) / 3.4) % lines.length];
        ctx.font = '700 11px "Microsoft YaHei", sans-serif';
        const bw = Math.min(310, ctx.measureText(line).width + 20);
        const bLeft = Math.max(8, Math.min(VIEW_WIDTH - bw - 8, sx - bw / 2));
        const bTop = topY - 30;
        ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
        ctx.strokeStyle = '#ffd84d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bLeft, bTop, bw, 23, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff5cc';
        ctx.textAlign = 'center';
        ctx.fillText(line, bLeft + bw / 2, bTop + 15);
      }
    } else {
      // Shattered smoking dark screen!
      ctx.fillStyle = '#0d1016';
      ctx.fillRect(ix, iy, iw, ih);
      // Cracked glass spiderweb lines
      ctx.strokeStyle = '#6c7c92';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ix + iw * 0.45, iy + ih * 0.45);
      ctx.lineTo(ix + 6, iy + 8);
      ctx.moveTo(ix + iw * 0.45, iy + ih * 0.45);
      ctx.lineTo(ix + iw - 10, iy + 12);
      ctx.moveTo(ix + iw * 0.45, iy + ih * 0.45);
      ctx.lineTo(ix + iw * 0.82, iy + ih - 8);
      ctx.moveTo(ix + iw * 0.45, iy + ih * 0.45);
      ctx.lineTo(ix + 14, iy + ih - 6);
      ctx.stroke();

      // Occasional yellow electric spark
      if (Math.floor(game.time * 7 + sc.x) % 5 === 0) {
        ctx.strokeStyle = '#ffe94d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ix + iw * 0.45, iy + ih * 0.45);
        ctx.lineTo(ix + iw * 0.56, iy + ih * 0.30);
        ctx.lineTo(ix + iw * 0.64, iy + ih * 0.42);
        ctx.stroke();
      }
      ctx.fillStyle = '#8b99ad';
      ctx.font = '700 9px "Microsoft YaHei", Consolas, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('信号中断…', sx, iy + ih - 8);
    }
    ctx.restore();
  }
}
