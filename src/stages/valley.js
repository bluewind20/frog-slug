import { GROUND_Y } from '../constants.js';

export default {
  id: 'valley',
  length: 8000,
  parTime: 185,
  slugX: 1680,
  bunkerSpawn: 'rifle',
  specialMedal: { id: 'no_vehicle', desc: '不乘坐载具通关铁角山谷' },
  weaponWeights: { H: 3, S: 3, R: 2, F: 1, L: 1, C: 1, G: 1 },
  segment: { type: 'bridge_fall', fromX: 5450, toX: 6080 },
  platforms: [
    { x: 420, y: 360, w: 165, style: 'wood' },
    { x: 760, y: 315, w: 195, style: 'stone' },
    { x: 1020, y: 215, w: 170, style: 'wood' },
    { x: 1250, y: 195, w: 165, style: 'wood' },
    { x: 1380, y: 345, w: 185, style: 'stone' },
    { x: 1710, y: 270, w: 205, style: 'wood' },
    { x: 2040, y: 355, w: 165, style: 'stone' },
    { x: 2520, y: 345, w: 185, style: 'wood' },
    { x: 2860, y: 255, w: 200, style: 'stone' },
    { x: 3190, y: 360, w: 160, style: 'wood' },
    { x: 3740, y: 345, w: 185, style: 'wood' },
    { x: 4060, y: 265, w: 200, style: 'stone' },
    { x: 4860, y: 345, w: 175, style: 'wood', route: 'A' },
    { x: 5180, y: 280, w: 185, style: 'stone', route: 'A' },
    { x: 5820, y: 350, w: 190, style: 'wood', route: 'A' },
    { x: 6150, y: 265, w: 210, style: 'stone', route: 'A' },
    { x: 6490, y: 355, w: 165, style: 'wood', route: 'A' },
    { x: 7110, y: 345, w: 165, style: 'wood' },
    { x: 7385, y: 285, w: 175, style: 'wood' },
  ],
  anchors: [
    { x: 930, y: 170 },
    { x: 1180, y: 125 },
    { x: 1960, y: 180 },
    { x: 3060, y: 175 },
    { x: 4480, y: 180 },
    { x: 5980, y: 170, route: 'A' },
    { x: 7260, y: 185 },
  ],
  // W4-M4: golden-60s playground terrain (kept clear of every lockCamX arena)
  hazards: [
    { kind: 'bounce_pad', x: 990, w: 62, power: 900 },
    { kind: 'mud_pool', x: 3420, w: 140 },
    { kind: 'bounce_pad', x: 4272, w: 62, power: 860 },
  ],
  props: [
    { kind: 'crate', x: 320, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'barrel', x: 640, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 830, y: 315, hp: 3, drop: 'BOMB' },
    { kind: 'crate', x: 1260, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'barrel', x: 1660, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 1790, y: 270, hp: 3, drop: 'MEDKIT' },
    { kind: 'crate', x: 1310, y: 195, hp: 3, drop: 'SHIELD' },
    { kind: 'secret_wall', x: 2180, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现山谷密室！+500' },
    { kind: 'crate', x: 2245, y: GROUND_Y, hp: 2, drop: 'MEDKIT' },
    { kind: 'crate', x: 2380, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'barrel', x: 2790, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 2945, y: 255, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 3620, y: GROUND_Y, hp: 3, drop: 'MEDKIT' },
    { kind: 'barrel', x: 4000, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 4540, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 5240, y: 280, hp: 3, drop: 'SHIELD', route: 'A' },
    { kind: 'crate', x: 5640, y: GROUND_Y, hp: 3, drop: 'WEAPON', route: 'A' },
    { kind: 'barrel', x: 6080, y: GROUND_Y, hp: 2, drop: null, route: 'A' },
    { kind: 'crate', x: 6780, y: GROUND_Y, hp: 3, drop: 'MEDKIT', route: 'A' },
    { kind: 'crate', x: 7180, y: 345, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 7460, y: 285, hp: 3, drop: 'WEAPON' },
    { kind: 'cover_wall', x: 920, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    { kind: 'cover_wall', x: 3180, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 5020, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag', route: 'A' },
    // W4-M4: destructible goat watchtowers (rider on top + red barrel next door)
    { kind: 'watchtower', x: 712, y: GROUND_Y, hp: 10, w: 76, h: 150, deckY: GROUND_Y - 150, rider: 'rifle', drops: ['MEDKIT'] },
    { kind: 'watchtower', x: 1500, y: GROUND_Y, hp: 10, w: 76, h: 150, deckY: GROUND_Y - 150, rider: 'bazooka', drops: ['WEAPON'] },
    { kind: 'barrel', x: 1566, y: GROUND_Y, hp: 2, drop: null },
  ],
  pows: [
    { x: 500, y: 360, drop: 'WEAPON' },
    { x: 1095, y: 215, drop: 'WEAPON' },
    { x: 1805, y: 270, drop: 'SHIELD' },
    { x: 2955, y: 255, drop: 'WEAPON' },
    { x: 4145, y: 265, drop: 'MEDKIT' },
    { x: 6240, y: 265, drop: 'OVERDRIVE', route: 'A' },
  ],
  // W6-M7 S2b: cliff-top secret room, only a full-charge grasshopper super jump reaches the hole (y<=180 = >=288px up).
  // Position: outside v_bunker arena [2400,3360], before the route fork 4560; nearest setPiece trigger v_truck@3640 is the best
  // achievable here (every x in 3360..4560 is within 300 of 3640/3960/4300; backtracking left of 1240 is blocked by the cam ratchet).
  vehicleZones: [
    {
      id: 'vl_cliff', x: 3380, y: 150, w: 130, h: 30, entry: 'ledge', requires: 'vehicle:grasshopper',
      hint: '需要蚱蜢机甲满蓄力才能跳上去', lockCamX: 3300, exitX: 3470, m7: true,
      room: {
        isolation: { hideStagePlatforms: true, hideStageProps: true, hideStagePows: true, hideStageMidBg: true },
        theme: { bg: 'bgSkyFar', dark: 0.15, tint: 'rgba(255,200,120,0.18)' },
        spawn: { x: 3380, y: 400 },
        exit: { x: 4200, w: 50, kind: 'shaft' },
        platforms: [
          { x: 3500, y: 380, w: 150, style: 'stone', m7: true },
          { x: 3700, y: 290, w: 140, style: 'stone', m7: true },
          { x: 3900, y: 200, w: 140, style: 'stone', m7: true },
          { x: 4040, y: 130, w: 120, style: 'stone', m7: true },
        ],
        coins: [
          ...[0, 1, 2].map((i) => ({ x: 3530 + i * 45, y: 350, m7: true })),
          ...[0, 1, 2].map((i) => ({ x: 3730 + i * 45, y: 260, m7: true })),
          ...[0, 1, 2].map((i) => ({ x: 3930 + i * 45, y: 170, m7: true })),
          ...[0, 1, 2].map((i) => ({ x: 4060 + i * 40, y: 100, m7: true })),
        ],
        pows: [{ x: 4100, y: 130, drop: 'MEDKIT', m7: true }],
        props: [{ kind: 'crate', x: 3960, y: 200, hp: 2, drop: 'WEAPON', m7: true }],
      },
    },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960], outside route fork [4560, 6800),
  // >=300px from every setPiece triggerX, before the boss zone. Ground is flat (GROUND_Y).
  idleSkits: [
    { id: 'v_skit_camp', x: 1180, kind: 'campfire' },
    { id: 'v_skit_sleep', x: 2310, kind: 'sleep' },
  ],
  // W6-M5: scripted set-pieces (outside lockCamX arenas)
  setPieces: [
    { id: 'v_truck', type: 'truck_drop', triggerX: 3640, stopX: 3800, count: 3, types: ['rifle', 'charger', 'rifle'] },
    { id: 'v_wall', type: 'wall_burst', triggerX: 840, wallX: 1070, count: 3, types: ['rifle', 'charger', 'rifle'] },
    { id: 'v_wreck', type: 'wreck', triggerX: 4300, x: 4640, count: 2, types: ['rifle', 'bazooka'] },
    { id: 'v_collapse', type: 'collapse', triggerX: 3960, x: 4260, count: 3, style: 'tower', types: ['rifle', 'bazooka', 'rifle'] },
    { id: 'v_paradrop', type: 'paradrop', triggerX: 6820, count: 4, types: ['rifle', 'bazooka'], spreadX: 380 },
  ],
  acts: [
    {
      id: 'v_outpost', beat: 'push', triggerX: 140, lockCamX: null,
      spawns: [['rifle', 560], ['rifle', 780], ['rifle', 840, 315], ['charger', 1020], ['shield', 1120]],
    },
    {
      id: 'v_ambush', beat: 'mini', triggerX: 1180, lockCamX: 1240,
      spawns: [['rifle', 1580], ['bazooka', 1790, 270], ['charger', 1960], ['shield', 2060], ['charger', 2130, 0, 1.3]],
    },
    {
      id: 'v_bunker', beat: 'mini', triggerX: 2340, lockCamX: 2400,
      bannerTitle: 'FORTRESS BREACH!', bannerSub: '摧毁增援碉堡，截断山羊兵线！',
      spawns: [['bunker', 3240], ['shield', 2740], ['charger', 2920], ['bazooka', 2960, 255], ['turret', 3120]],
    },
    {
      id: 'v_advance', beat: 'push', triggerX: 3580, lockCamX: null,
      spawns: [['rifle', 3860], ['pyro', 4040], ['bazooka', 4130, 265], ['shield', 4280], ['mech', 4360, 0, 1.4]],
    },
    {
      id: 'valley_rest', beat: 'rest', triggerX: 4360, lockCamX: null,
      spawns: [], supply: ['MEDKIT', 'SHIELD'],
    },
    {
      id: 'v_midboss', beat: 'climax', route: 'A', triggerX: 4680, lockCamX: 4720, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '重装铁角先锋拦截防线！',
      spawns: [
        { type: 'mech', x: 5480, y: GROUND_Y, isMidBoss: true, midBossHp: 52, midBossName: '重装铁角先锋队长' },
        { type: 'rifle', x: 5260, y: GROUND_Y, delay: 0.6 },
        { type: 'rifle', x: 5380, y: GROUND_Y, delay: 2.2 },
      ],
    },
    {
      id: 'v_gauntlet', beat: 'mini', route: 'A', triggerX: 6120, lockCamX: 5840,
      spawns: [['shield', 6280], ['charger', 6400], ['bazooka', 6570, 355], ['turret', 6660], ['mech', 6720, 0, 1.2]],
    },
    {
      id: 'v_boss', beat: 'boss', triggerX: 7040, lockCamX: 7040, isBossZone: true, spawns: [],
    },
  ],
  // W6-M6: branch route. A = existing content tagged route:'A' in [forkX, mergeX); B = mine route (walkable terrain + S4 minecart dash). Both routes: 1 grandpa frog, lockCamX + 960 <= mergeX (6800).
  routes: {
    forkX: 4560,
    mergeX: 6800,
    defaultRoute: 'A',
    selector: { kind: 'lever', x: 4450, y: 300, signX: 4500, enabled: true },
    A: { id: 'bridge', name: '断桥飞跃', icon: 'bridge', theme: null },
    B: {
      id: 'mine', name: '矿洞冲刺', icon: 'minecart',
      theme: { bg: 'bgS4MineFar', dark: 0.45, banner: ['进入矿洞！', '沿着矿道前进，小心伏击！'] },
      isolation: { hideStageMidBg: true },
      // S4: single-track minecart dash (src/mechanics/segments/minecart.js); mid-boss lock ends before fromX
      segment: {
        type: 'mine_dash', fromX: 5450, toX: 6500, speed: 330,
        stations: [
          { x: 5800, spawns: [{ type: 'pyro' }, { type: 'rifle' }] },
          { x: 6150, spawns: [{ type: 'charger' }, { type: 'bazooka' }] },
        ],
        obstacles: [{ x: 5650 }, { x: 5980 }, { x: 6330 }],
      },
      platforms: [
        { x: 4880, y: 330, w: 170, style: 'wood' },
        { x: 5200, y: 300, w: 180, style: 'wood' },
        { x: 5560, y: 345, w: 170, style: 'wood' },
        { x: 5900, y: 310, w: 190, style: 'wood' },
        { x: 6220, y: 340, w: 175, style: 'wood' },
        { x: 6540, y: 300, w: 180, style: 'wood' },
      ],
      props: [
        { kind: 'crate', x: 5240, y: 300, hp: 3, drop: 'SHIELD' },
        { kind: 'crate', x: 5660, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
        { kind: 'barrel', x: 6060, y: GROUND_Y, hp: 2, drop: null },
        { kind: 'crate', x: 6740, y: GROUND_Y, hp: 3, drop: 'MEDKIT' },
        { kind: 'cover_wall', x: 5020, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
      ],
      pows: [
        { x: 6620, y: 300, drop: 'OVERDRIVE', quote: '矿道里憋坏了，多谢！' },
      ],
      hazards: [],
      anchors: [{ x: 5980, y: 175 }],
      acts: [
        {
          id: 'v_mine_boss', beat: 'climax', triggerX: 4680, lockCamX: 4720, isMidBossZone: true,
          bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '钻岩工头堵住了矿道！',
          spawns: [
            { type: 'turret', x: 5160, y: GROUND_Y, isMidBoss: true, midBossHp: 38, midBossName: '钻岩工头' },
            { type: 'pyro', x: 5240, y: GROUND_Y, delay: 0.8 },
          ],
        },
        {
          // S4: the cart drops the frog at 6500; the exit arena triggers at 6520 and locks the camera at 5800 (right edge 6760 < 6800).
          id: 'v_mine_exit', beat: 'mini', triggerX: 6520, lockCamX: 5800,
          spawns: [['charger', 6560]], // S7 复跑后：去掉身后 6160 的 rifle（下车要掉头打，B 线系统性偏长 ~25%）
        },
      ],
      setPieces: [],
    },
  },
};
