// T16 + W3.0 + W7: Full 8-Stage Opening & Ending 4-Panel Comic Cutscenes & Dual Endings
// Integrates the heartwarming sister tale across every stage's start and finish:
//   - Frog Little Sister: 悦悦 (Yueyue)
//   - Goat Big Sister:    欣欣 (Xinxin)
// Supports full-bleed pixel-comic artwork via panel.artKey (graceful fallback to sprite).

import { VIEW_WIDTH, VIEW_HEIGHT } from '../constants.js';
import { isTouchFont } from '../render/fontScale.js';

export const STAGE_INTRO_COMIC_KEYS = Object.freeze({
  valley: 'intro',
  desert: 'desert_intro',
  oasis: 'oasis_intro',
  cave: 'cave_intro',
  ocean: 'ocean_intro',
  deepsea: 'deepsea_intro',
  sky: 'sky_intro',
  space: 'space_intro',
});

export function getStageIntroComicKey(stageId) {
  return STAGE_INTRO_COMIC_KEYS[stageId] || null;
}

export function getStageOutroComicKey(stageId) {
  if (!stageId) return null;
  if (stageId === 'space') return 'space_victory';
  return STAGE_COMICS[stageId] ? stageId : null;
}

export const COMIC_ART_SLOTS = {
  intro: ['comicIntro1', 'comicIntro2', 'comicIntro3', 'comicIntro4'],
  valley: ['comicS1Outro1', 'comicS1Outro2', 'comicS1Outro3', 'comicS1Outro4'],
  desert_intro: ['comicS2Intro1', 'comicS2Intro2', 'comicS2Intro3', 'comicS2Intro4'],
  desert: ['comicS2Outro1', 'comicS2Outro2', 'comicS2Outro3', 'comicS2Outro4'],
  oasis_intro: ['comicS3Intro1', 'comicS3Intro2', 'comicS3Intro3', 'comicS3Intro4'],
  oasis: ['comicS3Outro1', 'comicS3Outro2', 'comicS3Outro3', 'comicS3Outro4'],
  cave_intro: ['comicS4Intro1', 'comicS4Intro2', 'comicS4Intro3', 'comicS4Intro4'],
  cave: ['comicMid1', 'comicMid2', 'comicMid3', 'comicMid4'],
  ocean_intro: ['comicS5Intro1', 'comicS5Intro2', 'comicS5Intro3', 'comicS5Intro4'],
  ocean: ['comicS5Outro1', 'comicS5Outro2', 'comicS5Outro3', 'comicS5Outro4'],
  deepsea_intro: ['comicS6Intro1', 'comicS6Intro2', 'comicS6Intro3', 'comicS6Intro4'],
  deepsea: ['comicS6Outro1', 'comicS6Outro2', 'comicS6Outro3', 'comicS6Outro4'],
  sky_intro: ['comicS7Intro1', 'comicS7Intro2', 'comicS7Intro3', 'comicS7Intro4'],
  sky: ['comicS7Outro1', 'comicS7Outro2', 'comicS7Outro3', 'comicS7Outro4'],
  space_intro: ['comicS8Intro1', 'comicS8Intro2', 'comicS8Intro3', 'comicS8Intro4'],
  space_victory: ['comicVictory1', 'comicVictory2', 'comicVictory3', 'comicVictory4'],
  space_peace: ['comicPeace1', 'comicPeace2', 'comicPeace3', 'comicPeace4'],
};

export const STAGE_COMICS = {
  intro: {
    title: '序章 · 池塘边的姐妹斗嘴',
    kind: 'intro',
    panels: [
      { bg: '#223b26', artKey: 'comicIntro1', speaker: 'frogIdle', text: '青蛙妹妹悦悦和山羊姐姐欣欣，又为草坪和遥控器吵嘴啦！' },
      { bg: '#3d2a1b', artKey: 'comicIntro2', speaker: 'goatCharge1', text: '欣欣气鼓鼓戴上大帝头盔：哼，我要建立山羊帝国抢走嫩草！' },
      { bg: '#1e3345', artKey: 'comicIntro3', speaker: 'frogThrow', text: '悦悦扛起水枪大喊：欣欣姐别跑，看我一路把你追回家！' },
      { bg: '#263829', artKey: 'comicIntro4', speaker: 'powFrog', text: '爷爷蛙笑着摇头：这俩姐妹，打闹归打闹，谁也离不开谁呀…' },
    ],
  },
  valley: {
    title: '第一章终幕 · 铁角山谷的干粮箱',
    kind: 'outro',
    panels: [
      { bg: '#263829', artKey: 'comicS1Outro1', speaker: 'frogIdle', text: '铁角山谷硝烟散尽，悦悦擦擦汗：山羊战车退啦，欣欣姐去哪儿了？' },
      { bg: '#3b2e1a', artKey: 'comicS1Outro2', speaker: 'powFrog', text: '爷爷蛙笑着抱来干粮箱：看，你姐姐临走前偷偷留给妹妹的！' },
      { bg: '#3c291f', artKey: 'comicS1Outro3', speaker: 'frogVictory', text: '箱子里塞满糖果和爱心小字条，悦悦嘴角忍不住偷偷翘起来。' },
      { bg: '#4a2b14', artKey: 'comicS1Outro4', speaker: 'bossDesertP1', text: '远方沙海尘土飞扬，悦悦系紧头巾：哼，算你有良心，沙漠我追定啦！' },
    ],
  },
  desert_intro: {
    title: '第二章开篇 · 烈日下的防晒水壶',
    kind: 'intro',
    panels: [
      { bg: '#4f3518', artKey: 'comicS2Intro1', speaker: 'frogIdle', text: '烈日沙漠热浪滚滚，悦悦擦汗嘀咕：姐姐怎么偏挑这么热的地方跑！' },
      { bg: '#4a2e16', artKey: 'comicS2Intro2', speaker: 'goatIdle', text: '沙丘后，欣欣嘴硬念叨着，却悄悄把冰凉甜水壶挂在仙人掌箱上。' },
      { bg: '#3d331a', artKey: 'comicS2Intro3', speaker: 'frogVictory', text: '悦悦一眼认出姐姐绑的红蝴蝶结水壶，咕嘟咕嘟喝了个痛快！' },
      { bg: '#4a2b14', artKey: 'comicS2Intro4', speaker: 'bossDesertP1', text: '远方响起蝎王机甲轰鸣，悦悦元气满满冲上去：抓到你一起吃冰棍！' },
    ],
  },
  desert: {
    title: '第二章终幕 · 沙海冰棍的约定',
    kind: 'outro',
    panels: [
      { bg: '#4d3216', artKey: 'comicS2Outro1', speaker: 'frogVictory', text: '沙暴蝎王机甲冒着白烟停摆，悦悦叉腰大笑：连沙虫肚子都拦不住我！' },
      { bg: '#163b36', artKey: 'comicS2Outro2', speaker: 'powFrog', text: '爷爷蛙指向青草清香飘来的方向：前方翡翠绿洲，正是姐姐最爱的地方！' },
      { bg: '#3a3022', artKey: 'comicS2Outro3', speaker: 'goatIdle', text: '远方山丘上，欣欣放下望远镜悄悄松了口气，红着脸赶紧转过身去。' },
      { bg: '#14383a', artKey: 'comicS2Outro4', speaker: 'bossOasisP1', text: '悦悦扛起水枪奔向绿洲：欣欣姐别躲啦，冰棍和小嫩草都归我们俩！' },
    ],
  },
  oasis_intro: {
    title: '第三章开篇 · 翡翠绿洲的嫩草香',
    kind: 'intro',
    panels: [
      { bg: '#16423a', artKey: 'comicS3Intro1', speaker: 'frogIdle', text: '碧波荡漾的翡翠绿洲荷花盛开，悦悦深吸一口气：好凉快呀！' },
      { bg: '#1e4228', artKey: 'comicS3Intro2', speaker: 'goatEat', text: '河岸草坪上，欣欣大帝正偷偷猛嚼鲜嫩青草，嘴角还沾着草屑装威风。' },
      { bg: '#143242', artKey: 'comicS3Intro3', speaker: 'bossOasisP1', text: '听到妹妹脚步声，欣欣吓得一蹦三尺高，红着脸跳上双炮鳄羊艇！' },
      { bg: '#163d36', artKey: 'comicS3Intro4', speaker: 'frogJump', text: '悦悦笑着踩上大荷叶追击：抓现行啦，嫩草分姐姐，但你得跟我回家！' },
    ],
  },
  oasis: {
    title: '第三章终幕 · 荷叶边的暖心便签',
    kind: 'outro',
    panels: [
      { bg: '#18423a', artKey: 'comicS3Outro1', speaker: 'frogIdle', text: '翡翠绿洲重归宁静，悦悦湿漉漉爬上岸，抖落一身晶莹水花。' },
      { bg: '#223b32', artKey: 'comicS3Outro2', speaker: 'powFrog', text: '爷爷蛙递来暖呼呼的干毛巾，上面贴着姐姐歪歪扭扭的“别着凉”便签。' },
      { bg: '#2a332d', artKey: 'comicS3Outro3', speaker: 'frogVictory', text: '悦悦裹着毛巾心里甜丝丝的：嘴上说禁止玩水，还不是怕我感冒！' },
      { bg: '#1e1233', artKey: 'comicS3Outro4', speaker: 'bossCaveP1', text: '远方幽暗洞口闪着神秘紫光：山羊帝国钻进水晶洞啦，继续追！' },
    ],
  },
  cave_intro: {
    title: '第四章开篇 · 幽晶洞口的小纸条',
    kind: 'intro',
    panels: [
      { bg: '#211638', artKey: 'comicS4Intro1', speaker: 'frogIdle', text: '幽晶洞穴黑漆漆的，发光紫水晶映着矿道，悦悦缩缩脖子有点怕黑。' },
      { bg: '#2b1e3d', artKey: 'comicS4Intro2', speaker: 'crate', text: '被羊啃缺一角的木牌旁，工工整整放着一盏亮晶晶的暖黄小矿灯。' },
      { bg: '#291f42', artKey: 'comicS4Intro3', speaker: 'frogVictory', text: '几只暖金色萤火虫从矿道深处飘出来，绕着悦悦轻舞，仿佛在带路。' },
      { bg: '#22183a', artKey: 'comicS4Intro4', speaker: 'frogThrow', text: '悦悦提紧小矿灯鼓起勇气：有暖暖的亮光陪着，幽晶洞也没什么好怕的！' },
    ],
  },
  cave: {
    title: '第四章终幕 · 萤火照路（中段转折）',
    kind: 'outro',
    panels: [
      { bg: '#251c42', artKey: 'comicMid1', speaker: 'frogVictory', text: '悦悦冲出幽暗矿道，发现沿路萤火虫全是欣欣姐故意放的！' },
      { bg: '#2e224a', artKey: 'comicMid2', speaker: 'goatEat', text: '原来嘴硬的姐姐怕妹妹怕黑，嘴上吵架心里一直护着悦悦。' },
      { bg: '#122b44', artKey: 'comicMid3', speaker: 'powFrog', text: '爷爷蛙：舰队正驶向怒涛海洋，去把傲娇姐姐接回家吧！' },
      { bg: '#0c2238', artKey: 'comicMid4', speaker: 'bossOceanP1', text: '前方怒涛滚滚，无畏战舰主炮已瞄准甲板！' },
    ],
  },
  ocean_intro: {
    title: '第五章开篇 · 怒涛甲板与晕船药',
    kind: 'intro',
    panels: [
      { bg: '#12304a', artKey: 'comicS5Intro1', speaker: 'bossOceanP1', text: '海风呼呼吹过甲板，无畏战舰高高扬起山羊旗，海浪拍出雪白浪花。' },
      { bg: '#1a2f44', artKey: 'comicS5Intro2', speaker: 'goatStuck', text: '舰桥边，欣欣大帝扶着船舷头晕眼花：呜…早知道不坐大船耍酷了…' },
      { bg: '#18374e', artKey: 'comicS5Intro3', speaker: 'frogIdle', text: '悦悦跃上甲板，手里攥着从蛙村带来的酸梅糖：姐姐晕船最需要这个！' },
      { bg: '#102b42', artKey: 'comicS5Intro4', speaker: 'powFrog', text: '爷爷蛙挥旗加油：穿过炮火甲板，把晕船的傲娇姐姐接回来吧！' },
    ],
  },
  ocean: {
    title: '第五章终幕 · 晕船姐姐的酸梅罐',
    kind: 'outro',
    panels: [
      { bg: '#12304a', artKey: 'comicS5Outro1', speaker: 'frogIdle', text: '铁甲羊王舰缓缓熄火，悦悦稳稳把一罐酸梅糖放在救生艇边。' },
      { bg: '#102a42', artKey: 'comicS5Outro2', speaker: 'goatFlee', text: '欣欣红着脸抱走酸梅罐，赶紧钻进潜艇“咕噜噜”沉进海底！' },
      { bg: '#091f36', artKey: 'comicS5Outro3', speaker: 'powFrog', text: '爷爷蛙戴上护目镜提醒：潜艇潜入深海啦，小心别吵醒沉睡的大蓝鲸！' },
      { bg: '#07162b', artKey: 'comicS5Outro4', speaker: 'frogSwim', text: '悦悦套上潜水镜一头扎进碧蓝海水：潜到海底我也要把姐姐追回家！' },
    ],
  },
  deepsea_intro: {
    title: '第六章开篇 · 深海漂流瓶的约定',
    kind: 'intro',
    panels: [
      { bg: '#09223a', artKey: 'comicS6Intro1', speaker: 'frogSwim', text: '深海珊瑚发光如星空，气泡缓缓升起，悦悦像小鱼一样灵巧潜行。' },
      { bg: '#0b2944', artKey: 'comicS6Intro2', speaker: 'frogIdle', text: '一只微光漂流瓶飘到眼前，里面塞着姐姐画的歪歪扭扭海底指路图。' },
      { bg: '#0a2540', artKey: 'comicS6Intro3', speaker: 'powFrog', text: '温柔的深海巨鲸缓缓游过，吐出一串大泡泡托着悦悦向前漂浮。' },
      { bg: '#07162b', artKey: 'comicS6Intro4', speaker: 'bossDeepseaP1', text: '前方章鱼潜艇亮起探照灯，悦悦挥拳：深海再深也隔不开好姐妹！' },
    ],
  },
  deepsea: {
    title: '第六章终幕 · 海底食堂的甜果冻',
    kind: 'outro',
    panels: [
      { bg: '#0e2842', artKey: 'comicS6Outro1', speaker: 'frogVictory', text: '深渊章鱼潜艇化作满海彩泡，悦悦发现舱门边摆着一盒加甜海藻果冻！' },
      { bg: '#14334a', artKey: 'comicS6Outro2', speaker: 'frogCheeks', text: '盒盖上画着吐舌头的小青蛙，悦悦舀起一口：哇，是姐姐最拿手的味道！' },
      { bg: '#2a4668', artKey: 'comicS6Outro3', speaker: 'bossSkyP1', text: '冲出海面刹那，一艘华丽大飞艇正载着欣欣缓缓升向金色云海。' },
      { bg: '#2a4a70', artKey: 'comicS6Outro4', speaker: 'powFrog', text: '爷爷蛙展开滑翔伞大笑：搭上上升气流，去云端和姐姐好好聊聊吧！' },
    ],
  },
  sky_intro: {
    title: '第七章开篇 · 云端纸飞机的心愿',
    kind: 'intro',
    panels: [
      { bg: '#2a4a70', artKey: 'comicS7Intro1', speaker: 'frogJump', text: '阳光穿透棉花糖般的云海，悦悦乘风跃上云端甲板，红头巾迎风飞扬。' },
      { bg: '#325278', artKey: 'comicS7Intro2', speaker: 'frogIdle', text: '一架折得工工整整的纸飞机悠悠飘来，轻轻落在悦悦掌心。' },
      { bg: '#3a5678', artKey: 'comicS7Intro3', speaker: 'frogVictory', text: '展开纸飞机，上面画着两姐妹并肩坐云朵看彩虹的小画，暖洋洋的。' },
      { bg: '#3c4c6b', artKey: 'comicS7Intro4', speaker: 'bossSkyP1', text: '悦悦小心揣好纸飞机望向飞艇：欣欣姐，我也想和你并肩看云海！' },
    ],
  },
  sky: {
    title: '第七章终幕 · 云端日落与星海之约',
    kind: 'outro',
    panels: [
      { bg: '#3d3448', artKey: 'comicS7Outro1', speaker: 'frogIdle', text: '苍穹飞艇化作漫天金霞与彩带，云海染上温柔的橘色晚霞。' },
      { bg: '#1e1b3e', artKey: 'comicS7Outro2', speaker: 'goatSurrender', text: '欣欣的穿梭舱升向星空，舷窗里姐姐偷偷朝下挥挥手又害羞缩回。' },
      { bg: '#1e2c1a', artKey: 'comicS7Outro3', speaker: 'powFrog', text: '爷爷蛙递来鲜嫩牧草：姐姐又饿又想你啦，就差一个温暖的台阶下！' },
      { bg: '#141236', artKey: 'comicS7Outro4', speaker: 'bossSpaceP1', text: '提示：最终战大帝显出真身时，可按 [G] 递出嫩草与姐姐和好！' },
    ],
  },
  space_intro: {
    title: '终章开篇 · 星海尽头的姐妹公约',
    kind: 'intro',
    panels: [
      { bg: '#121030', artKey: 'comicS8Intro1', speaker: 'frogIdle', text: '浩瀚银河闪耀着蓝色星云，悦悦背着星际背包望向宏伟的山羊空间站。' },
      { bg: '#1b1840', artKey: 'comicS8Intro2', speaker: 'frogVictory', text: '玻璃廊道上刻着一行歪歪扭扭的小字和两颗爱心：姐妹吵架不过夜！' },
      { bg: '#1a1538', artKey: 'comicS8Intro3', speaker: 'goatIdle', text: '控制室里，欣欣大帝抱臂望向窗外星空轻声念叨：笨蛋妹妹别迷路呀…' },
      { bg: '#141a34', artKey: 'comicS8Intro4', speaker: 'bossSpaceP1', text: '悦悦拍拍怀里的嫩草微笑冲锋：打闹到宇宙尽头，今天一定牵你回家！' },
    ],
  },
  space_victory: {
    title: '真结局 A · 银河凯旋与姐妹重逢',
    kind: 'ending',
    panels: [
      { bg: '#141236', artKey: 'comicVictory1', speaker: 'frogVictory', text: '悦悦一枪打飞银河大帝头盔，露出气鼓鼓的姐姐欣欣！' },
      { bg: '#26214a', artKey: 'comicVictory2', speaker: 'goatSurrender', text: '姐妹俩互瞪三秒“噗嗤”笑出声：打闹了八关，还是你懂我！' },
      { bg: '#224228', artKey: 'comicVictory3', speaker: 'powFrog', text: '爷爷蛙们齐聚蛙村竖起凯旋碑，欢迎打完架回家的姐妹俩！' },
      { bg: '#1c3a22', artKey: 'comicVictory4', speaker: 'frogIdle', text: '吵归吵、闹归闹，悦悦和欣欣拉紧双手——未来的路一起走！' },
    ],
  },
  space_peace: {
    title: '隐藏结局 B · 请姐姐吃草，永远的好姐妹',
    kind: 'ending',
    panels: [
      { bg: '#1c2b20', artKey: 'comicPeace1', speaker: 'frogIdle', text: '悦悦递出一大把鲜嫩牧草，大帝欣欣摘下头盔两眼放光！' },
      { bg: '#2a3d24', artKey: 'comicPeace2', speaker: 'goatSurrender', text: '欣欣红着脸：咩…笨蛋悦悦，以后吵嘴可不许再冷战啦！' },
      { bg: '#204224', artKey: 'comicPeace3', speaker: 'powFrog', text: '山羊帝国宣布停战！欣欣和悦悦一起回到暖洋洋的蛙村草坪。' },
      { bg: '#2d4d26', artKey: 'comicPeace4', speaker: 'frogVictory', text: '虽然总爱打闹吵嘴，但她们永远是离不开的好姐妹，未来的路一起走！' },
    ],
  },
};

export const ALL_COMIC_KEYS = Object.freeze([
  'intro',
  'valley',
  'desert_intro',
  'desert',
  'oasis_intro',
  'oasis',
  'cave_intro',
  'cave',
  'ocean_intro',
  'ocean',
  'deepsea_intro',
  'deepsea',
  'sky_intro',
  'sky',
  'space_intro',
  'space_victory',
  'space_peace',
]);

export function preloadComicCutscene(game, comicKey) {
  const comic = STAGE_COMICS[comicKey];
  if (!comic) return Promise.resolve([]);
  const keys = comic.panels.map((p) => p.artKey).filter(Boolean);
  return game?.assets?.preloadKeys?.(keys) || Promise.resolve([]);
}

export function playComicSequence(game, keys, onDone, opts = {}) {
  const valid = (Array.isArray(keys) ? keys : []).filter((k) => Boolean(STAGE_COMICS[k]));
  if (valid.length === 0) {
    if (onDone) onDone();
    return false;
  }
  const finish = () => {
    if (onDone) onDone();
  };
  const step = (idx) => {
    const key = valid[idx];
    const nextKey = valid[idx + 1];
    if (nextKey) preloadComicCutscene(game, nextKey);
    const isLast = idx >= valid.length - 1;
    const progress = valid.length > 1 ? ` (${idx + 1}/${valid.length})` : '';
    const ctaText = isLast
      ? (opts.lastCtaText || `按 Enter / 空格 / 点击 返回${progress}`)
      : `按 Enter / 空格 / 点击 下一话${progress}  ·  Esc 返回`;
    const touchCtaText = isLast
      ? (opts.lastTouchCtaText || `点击屏幕 返回${progress}`)
      : `点击屏幕 下一话${progress}`;
    startComicCutscene(
      game,
      key,
      () => {
        if (isLast) finish();
        else step(idx + 1);
      },
      {
        ctaText,
        touchCtaText,
        onCancel: finish,
      }
    );
  };
  step(0);
  return true;
}

export function createNarrativeState() {
  return {
    active: false,
    comicKey: null,
    comic: null,
    panelIndex: 0,
    onDone: null,
    ctaText: null,
    touchCtaText: null,
  };
}

export function startComicCutscene(game, comicKey, onDone, opts = {}) {
  const comic = STAGE_COMICS[comicKey];
  if (!comic) {
    if (onDone) onDone();
    return false;
  }
  preloadComicCutscene(game, comicKey);
  game.narrative = {
    active: true,
    comicKey,
    comic,
    panelIndex: comic.panels.length, // reveal all panels cleanly with highlight
    timer: 0,
    onDone: onDone || null,
    onCancel: opts?.onCancel || null,
    ctaText: opts?.ctaText || null,
    touchCtaText: opts?.touchCtaText || null,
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
  if (n.timer > 0.25 && n.onCancel && game.input.pausePressed) {
    const cancelCb = n.onCancel;
    n.active = false;
    n.onDone = null;
    n.onCancel = null;
    cancelCb();
    return;
  }
  if (
    n.timer > 0.25 &&
    (game.input.startPressed || game.input.jumpPressed || game.input.mouseJustLeft || game.input.pausePressed)
  ) {
    const cb = n.onDone;
    n.active = false;
    n.onDone = null;
    n.onCancel = null;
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

function resolveComicCta(n, comic) {
  const touch = isTouchFont();
  if (touch && n.touchCtaText) return n.touchCtaText;
  if (!touch && n.ctaText) return n.ctaText;
  if (comic.kind === 'intro') {
    return touch ? '点击屏幕 开始本关' : '按 Enter / 空格 / 点击 开始本关';
  }
  if (comic.kind === 'ending') {
    return touch ? '点击屏幕 继续' : '按 Enter / 空格 / 点击 继续';
  }
  return touch ? '点击屏幕 继续下一章' : '按 Enter / 空格 / 点击 继续下一章';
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
  ctx.fillText(resolveComicCta(n, comic), VIEW_WIDTH / 2, VIEW_HEIGHT - 22);
  ctx.restore();
}
