// 8-Mission Expanded Metal Slug Campaign (8000px per stage!)
// Each stage features: unique multi-tier platform architecture (High/Low routes),
// biome-specific tactical hazards, destructible spawner bunkers, 6 combat zones,
// a unique Mid-Boss fortress/elite encounter, tactical weapon choice drops, and Final Boss!

import { WORLD_WIDTH, VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from './constants.js';
import { STAGE_DEF_MAP } from './stages/index.js';
import { vehicleDef } from './systems/vehicles.js';

export { WORLD_WIDTH, VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y };

export const STAGES = [
  {
    index: 0,
    missionNum: 1,
    id: 'valley',
    name: '铁角山谷',
    enName: 'VALLEY OF THE IRON RAM',
    subtitle: '突击铁角山谷，摧毁山羊战车！',
    farBgKey: 'bgSkyFar',
    midBgKey: 'bgMidground',
    bgmKey: 'valley',
    bossBgmKey: 'boss',
    gravity: 1520,
    swimMode: false,
    lowGrav: false,
    envEffect: 'none',
    ambientTint: null,
    platformStyleA: 'wood',
    platformStyleB: 'stone',
    vehicleType: 'grasshopper',
    vehicleName: '蛙甲·蚱蜢机甲',
    midBoss: { name: '重装铁角先锋队长 · ELITE MECH COMMANDER', type: 'mech', hp: 52 },
    boss: {
      id: 'iron_ram',
      name: '霸王钢铁山羊战车',
      rageName: '钢铁山羊王 [狂暴 PHASE 2]',
      spriteKey: 'bossIdle',
      fireKey: 'bossFire',
      damagedKey: 'bossDamaged',
      wreckKey: 'bossWreck',
      hp: 360,
      hoverY: 0,
      targetH: 240,
      pattern: 'ram_tank',
      summonType: 'rifle',
    },
  },
  {
    index: 1,
    missionNum: 2,
    id: 'desert',
    name: '烈日沙漠',
    enName: 'SUNBURST DESERT',
    subtitle: '跨越沙暴流沙，攻克蝎王要塞！',
    farBgKey: 'bgS2Far',
    midBgKey: 'bgS2Mid',
    bgmKey: 'desert',
    bossBgmKey: 'boss',
    gravity: 1520,
    swimMode: false,
    lowGrav: false,
    envEffect: 'sandstorm',
    sandWind: true, // Periodic desert sandstorm gusts!
    ambientTint: 'rgba(255, 195, 95, 0.08)',
    platformStyleA: 'sandstone',
    platformStyleB: 'wood',
    vehicleType: 'beetle',
    vehicleName: '蛙甲·甲虫钻地车',
    midBoss: { name: '沙暴重盾碉堡核心 · SAND BASTION', type: 'bunker_boss', hp: 62 },
    boss: {
      id: 'sand_scorpion',
      name: 'SAND SCORPION RAM · 沙暴蝎王羊机甲',
      rageName: 'SAND SCORPION · 烈日蝎王 [激光狂暴]',
      spriteKey: 'bossDesert',
      fireKey: 'bossDesert',
      damagedKey: 'bossDesert',
      wreckKey: 'bossDesert',
      hp: 460,
      hoverY: 0,
      targetH: 235,
      pattern: 'scorpion',
      summonType: 'pyro',
    },
  },
  {
    index: 2,
    missionNum: 3,
    id: 'oasis',
    name: '翡翠绿洲',
    enName: 'EMERALD OASIS',
    subtitle: '借喷泉跃高台，夺回翡翠绿洲！',
    farBgKey: 'bgS3Far',
    midBgKey: 'bgS3Mid',
    bgmKey: 'oasis',
    bossBgmKey: 'boss',
    gravity: 1500,
    swimMode: false,
    lowGrav: false,
    envEffect: 'oasis_petals',
    ambientTint: 'rgba(65, 240, 195, 0.06)',
    platformStyleA: 'jade',
    platformStyleB: 'wood',
    vehicleType: 'strider',
    vehicleName: '蛙甲·水黾快艇',
    midBoss: { name: '绿洲空降精锐机甲 · OASIS ACE MECH', type: 'mech', hp: 64 },
    boss: {
      id: 'oasis_barge',
      name: 'HYDRO GATOR-GOAT · 绿洲双炮鳄羊艇',
      rageName: 'HYDRO GATOR-GOAT · 狂潮炮艇 [全弹齐射]',
      spriteKey: 'bossOasis',
      fireKey: 'bossOasis',
      damagedKey: 'bossOasis',
      wreckKey: 'bossOasis',
      hp: 580,
      hoverY: 16,
      targetH: 230,
      pattern: 'hydro_barge',
      summonType: 'shield',
    },
  },
  {
    index: 3,
    missionNum: 4,
    id: 'cave',
    name: '幽晶洞穴',
    enName: 'CRYSTAL CAVERN',
    subtitle: '击落钟乳石砸敌，直捣地心巨钻！',
    farBgKey: 'bgS4Far',
    midBgKey: 'bgS4Mid',
    bgmKey: 'cave',
    bossBgmKey: 'boss',
    gravity: 1520,
    swimMode: false,
    lowGrav: false,
    envEffect: 'cave_spores',
    ambientTint: 'rgba(110, 70, 210, 0.11)',
    platformStyleA: 'crystal',
    platformStyleB: 'stone',
    vehicleType: 'tank',
    vehicleName: '蛙甲·地底战车',
    midBoss: { name: '晶脉重装母舰侦察碟 · CRYSTAL UFO CORE', type: 'ufo', hp: 66 },
    boss: {
      id: 'abyss_drill',
      name: 'ABYSS DRILL-GOAT · 地心钻头羊巨兽',
      rageName: 'ABYSS DRILL-GOAT · 震地巨钻 [地裂狂暴]',
      spriteKey: 'bossCave',
      fireKey: 'bossCave',
      damagedKey: 'bossCave',
      wreckKey: 'bossCave',
      hp: 700,
      hoverY: 0,
      targetH: 235,
      pattern: 'drill_quake',
      summonType: 'pyro',
    },
  },
  {
    index: 4,
    missionNum: 5,
    id: 'ocean',
    name: '怒涛海洋',
    enName: 'STORMY OCEAN',
    subtitle: '躲避舰炮轰炸，击沉无畏战舰！',
    farBgKey: 'bgS5Far',
    midBgKey: 'bgS5Mid',
    bgmKey: 'ocean',
    bossBgmKey: 'boss',
    gravity: 1520,
    swimMode: false,
    lowGrav: false,
    envEffect: 'ocean_spray',
    navalArtillery: true, // Periodic telegraphed warship artillery strikes!
    ambientTint: 'rgba(40, 140, 255, 0.07)',
    platformStyleA: 'steel',
    platformStyleB: 'steel',
    vehicleType: 'sub',
    vehicleName: '蛙甲·潜艇',
    midBoss: { name: '舰桥重炮塔集群 · NAVAL FORTRESS TURRET', type: 'bunker_boss', hp: 72 },
    boss: {
      id: 'iron_dreadnought',
      name: 'IRON GOAT DREADNOUGHT · 铁甲羊王无畏舰',
      rageName: 'IRON DREADNOUGHT · 无畏主炮 [怒涛齐射]',
      spriteKey: 'bossOcean',
      fireKey: 'bossOcean',
      damagedKey: 'bossOcean',
      wreckKey: 'bossOcean',
      hp: 860,
      hoverY: 8,
      targetH: 245,
      pattern: 'dreadnought',
      summonType: 'diver',
    },
  },
  {
    index: 5,
    missionNum: 6,
    id: 'deepsea',
    name: '深海幽渊',
    enName: 'DEEP SEABED',
    subtitle: '引爆海底水雷，围猎深海章鱼艇！',
    farBgKey: 'bgS6Far',
    midBgKey: 'bgS6Mid',
    bgmKey: 'deepsea',
    bossBgmKey: 'boss',
    gravity: 760,
    swimMode: true,
    lowGrav: false,
    envEffect: 'underwater_bubbles',
    ambientTint: 'rgba(18, 120, 175, 0.16)',
    platformStyleA: 'coral',
    platformStyleB: 'stone',
    vehicleType: 'sub',
    vehicleName: '蛙甲·深海潜艇',
    midBoss: { name: '深渊武装潜航指挥官 · ABYSS COMMAND UFO', type: 'ufo', hp: 74 },
    boss: {
      id: 'kraken_sub',
      name: 'KRAKEN-GOAT SUB · 深渊章鱼羊潜艇',
      rageName: 'KRAKEN-GOAT SUB · 深海霸主 [鱼雷狂潮]',
      spriteKey: 'bossDeepsea',
      fireKey: 'bossDeepsea',
      damagedKey: 'bossDeepsea',
      wreckKey: 'bossDeepsea',
      hp: 980,
      hoverY: 85,
      targetH: 230,
      pattern: 'kraken_sub',
      summonType: 'diver',
    },
  },
  {
    index: 6,
    missionNum: 7,
    id: 'sky',
    name: '云端天空',
    enName: 'CLOUD SKY FORTRESS',
    subtitle: '乘上升气流空战，强攻飞艇母舰！',
    farBgKey: 'bgS7Far',
    midBgKey: 'bgS7Mid',
    bgmKey: 'sky',
    bossBgmKey: 'boss',
    gravity: 1380,
    swimMode: false,
    lowGrav: false,
    envEffect: 'sky_clouds',
    ambientTint: 'rgba(130, 215, 255, 0.06)',
    platformStyleA: 'skydeck',
    platformStyleB: 'steel',
    vehicleType: 'dragonfly',
    vehicleName: '蛙甲·蜻蜓旋翼机',
    midBoss: { name: '苍穹王牌空战机甲 · SKY ACE COMMANDER', type: 'mech', hp: 78 },
    boss: {
      id: 'sky_zeppelin',
      name: 'SKYFORTRESS ZEPPELIN · 苍穹飞艇羊母舰',
      rageName: 'SKYFORTRESS · 空中要塞 [等离子地毯轰炸]',
      spriteKey: 'bossSky',
      fireKey: 'bossSky',
      damagedKey: 'bossSky',
      wreckKey: 'bossSky',
      hp: 1120,
      hoverY: 135,
      targetH: 220,
      pattern: 'sky_zeppelin',
      summonType: 'jet',
    },
  },
  {
    index: 7,
    missionNum: 8,
    id: 'space',
    name: '银河宇宙',
    enName: 'GALACTIC GOAT CITADEL',
    subtitle: '穿越激光陨石雨，讨伐银河大帝！',
    farBgKey: 'bgS8Far',
    midBgKey: 'bgS8Mid',
    bgmKey: 'space',
    bossBgmKey: 'final_boss',
    gravity: 880,
    swimMode: false,
    lowGrav: true,
    envEffect: 'space_stars',
    meteorShower: true, // Periodic cosmic asteroid falls!
    ambientTint: 'rgba(65, 35, 130, 0.12)',
    platformStyleA: 'space',
    platformStyleB: 'space',
    vehicleType: 'jet',
    vehicleName: '蛙甲·星际战机',
    midBoss: { name: '银河亲卫终极飞碟 · EMPEROR GUARD UFO', type: 'ufo', hp: 86 },
    boss: {
      id: 'galactic_emperor',
      name: 'GALACTIC EMPEROR GOAT · 银河大帝山羊神机',
      rageName: 'GALACTIC EMPEROR · 终极觉醒 [毁灭射线 PHASE 2]',
      spriteKey: 'bossSpace1',
      fireKey: 'bossSpace2',
      damagedKey: 'bossSpace2',
      wreckKey: 'bossSpace2',
      hp: 1380,
      hoverY: 70,
      targetH: 255,
      pattern: 'galactic_emperor',
      summonType: 'ufo',
    },
  },
];

export function createSeededRng(seed) {
  let s = (Number(seed) || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function pickWeightedWeapon(weights, rng) {
  const entries = Object.entries(weights || { H: 1, S: 1, R: 1, L: 1, F: 1, C: 1, G: 1 });
  let total = 0;
  for (const [, w] of entries) total += Math.max(0, w);
  let r = rng() * total;
  for (const [key, w] of entries) {
    r -= Math.max(0, w);
    if (r <= 0) return key;
  }
  return entries[0][0];
}

function parseWaveEntry(entry, bunkerSpawn) {
  if (Array.isArray(entry)) {
    const [type, x, y = GROUND_Y, delay = 0, swim = false] = entry;
    return {
      type,
      x,
      y: y || GROUND_Y,
      delay,
      swim,
      spawnType: type === 'bunker' ? bunkerSpawn : undefined,
    };
  }
  return {
    ...entry,
    y: entry.y || GROUND_Y,
    delay: entry.delay || 0,
    swim: !!entry.swim,
    spawnType: entry.spawnType || (entry.type === 'bunker' ? bunkerSpawn : undefined),
  };
}

export function createStageData(stageIndex = 0, runSeed = 1) {
  const idx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
  const baseStage = STAGES[idx];
  const def = STAGE_DEF_MAP[baseStage.id];
  const length = def.length || WORLD_WIDTH;
  const stage = {
    ...baseStage,
    length,
    parTime: def.parTime || 180,
    specialMedal: def.specialMedal || null,
    segment: def.segment ? { ...def.segment } : null,
    weaponWeights: def.weaponWeights ? { ...def.weaponWeights } : null,
  };

  const rng = createSeededRng((idx + 1) * 9973 + (Number(runSeed) || 1) * 313);
  const resolveDrop = (drop) => (drop === 'WEAPON' ? pickWeightedWeapon(def.weaponWeights, rng) : drop);

  const platforms = def.platforms.map((pl) => ({ ...pl }));
  const hazards = (def.hazards || []).map((h) => ({ ...h }));
  const anchors = (def.anchors || []).map((a) => ({ ...a }));
  const props = def.props.map((p) => ({ ...p, drop: resolveDrop(p.drop), randomWeapon: p.drop === 'WEAPON' }));
  const pows = def.pows.map((p) => ({ ...p, drop: resolveDrop(p.drop), randomWeapon: p.drop === 'WEAPON', rescued: false }));

  const toadSlug = {
    x: def.slugX || 1600,
    y: ['flight', 'hover'].includes(vehicleDef(stage.vehicleType).move) ? GROUND_Y - 12 : GROUND_Y,
    hp: 135,
    maxHp: 135,
    cannonAmmo: 16,
    facing: 1,
    active: true,
    occupied: false,
    vehicleType: stage.vehicleType,
  };

  const encounters = def.acts.map((act) => ({
    ...act,
    triggered: false,
    cleared: false,
    spawns: (act.spawns || []).map((sp) => parseWaveEntry(sp, def.bunkerSpawn)),
  }));

  const setPieces = (def.setPieces || []).map((s) => ({ ...s }));
  const idleSkits = (def.idleSkits || []).map((s) => ({ ...s })); // W6-M4 S4

  // W6-M6: branch routes. Resolved LAST so route B never perturbs rng consumption of route A / shared content.
  let routes = null;
  if (def.routes) {
    const rd = def.routes;
    const B = rd.B || {};
    routes = {
      forkX: rd.forkX,
      mergeX: rd.mergeX,
      defaultRoute: rd.defaultRoute || 'A',
      selector: rd.selector ? { ...rd.selector } : null,
      meta: {
        A: rd.A ? { ...rd.A } : null,
        B: { id: B.id, name: B.name, icon: B.icon, theme: B.theme || null },
      },
      B: {
        platforms: (B.platforms || []).map((pl) => ({ ...pl, route: 'B' })),
        hazards: (B.hazards || []).map((h) => ({ ...h, route: 'B' })),
        anchors: (B.anchors || []).map((a) => ({ ...a, route: 'B' })),
        props: (B.props || []).map((p) => ({ ...p, drop: resolveDrop(p.drop), randomWeapon: p.drop === 'WEAPON', route: 'B' })),
        pows: (B.pows || []).map((p) => ({ ...p, drop: resolveDrop(p.drop), randomWeapon: p.drop === 'WEAPON', rescued: false, route: 'B' })),
        encounters: (B.acts || []).map((act) => ({
          ...act,
          route: 'B',
          triggered: false,
          cleared: false,
          spawns: (act.spawns || []).map((sp) => parseWaveEntry(sp, def.bunkerSpawn)),
        })),
        setPieces: (B.setPieces || []).map((s) => ({ ...s, route: 'B' })),
        segment: B.segment ? { ...B.segment } : null,
        isolation: B.isolation ? { ...B.isolation } : null,
        stageFlags: B.stageFlags ? { ...B.stageFlags } : null,
        theme: B.theme || null,
      },
    };
  }

  // W6-M8: hidden zones / form sources are passed through verbatim (deep copy, no rng). Read by routes.js via game.stage.
  if (def.hiddenZones) stage.hiddenZones = JSON.parse(JSON.stringify(def.hiddenZones));
  if (def.vehicleZones) stage.vehicleZones = JSON.parse(JSON.stringify(def.vehicleZones)); // W6-M7 S2b (separate key keeps forms_data happy)
  if (def.formSources) stage.formSources = JSON.parse(JSON.stringify(def.formSources));

  return { stage, length, platforms, hazards, anchors, props, pows, toadSlug, encounters, setPieces, idleSkits, routes };
}
