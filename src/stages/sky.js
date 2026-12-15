import { GROUND_Y } from '../constants.js';

export default {
  id: 'sky',
  length: 8800,
  parTime: 205,
  slugX: 820,
  bunkerSpawn: 'jet',
  specialMedal: { id: 'air_ace', desc: '在空中或自由落体状态击落至少 5 个敌人' },
  weaponWeights: { L: 3, G: 3, C: 2, H: 1, R: 1, S: 1, F: 1 },
  segment: { type: 'freefall', fromX: 6000, toX: 7500 },
  // Unique stepped airship decks layout (distinct from deepsea & space!)
  platforms: [
    { x: 340, y: 350, w: 220, style: 'skydeck' },
    { x: 640, y: 260, w: 230, style: 'steel' },
    { x: 960, y: 195, w: 190, style: 'skydeck' },
    { x: 1380, y: 330, w: 240, style: 'skydeck' },
    { x: 1720, y: 215, w: 225, style: 'steel' },
    { x: 2000, y: 190, w: 225, style: 'skydeck' },
    { x: 2280, y: 205, w: 210, style: 'steel' },
    { x: 2240, y: 340, w: 210, style: 'skydeck' },
    { x: 2620, y: 245, w: 240, style: 'steel' },
    { x: 3060, y: 335, w: 205, style: 'skydeck' },
    { x: 3680, y: 350, w: 220, style: 'skydeck' },
    { x: 4020, y: 240, w: 245, style: 'steel', route: 'A' },
    { x: 4460, y: 195, w: 210, style: 'skydeck', route: 'A' },
    { x: 4980, y: 340, w: 230, style: 'skydeck', route: 'A' },
    { x: 5360, y: 250, w: 230, style: 'steel', route: 'A' },
    { x: 6100, y: 330, w: 210, style: 'skydeck' },
    { x: 6520, y: 230, w: 235, style: 'steel' },
    { x: 7100, y: 345, w: 210, style: 'skydeck' },
    { x: 7580, y: 280, w: 190, style: 'skydeck' },
    { x: 7900, y: 340, w: 185, style: 'skydeck' },
    { x: 8180, y: 260, w: 190, style: 'steel' },
  ],
  anchors: [
    { x: 880, y: 125 },
    { x: 1990, y: 135 },
    { x: 2140, y: 120 },
    { x: 3360, y: 140 },
    { x: 4720, y: 130, route: 'A' },
    { x: 5820, y: 140, route: 'A' },
    { x: 7520, y: 145 },
    { x: 8040, y: 155 },
  ],
  hazards: [
    { kind: 'geyser', x: 590, w: 68, phase: 0, skyWind: true },
    { kind: 'geyser', x: 2140, w: 68, phase: 1.0, skyWind: true },
    { kind: 'geyser', x: 4380, w: 68, phase: 2.0, skyWind: true, route: 'A' },
    { kind: 'geyser', x: 5980, w: 68, phase: 0.5, skyWind: true, route: 'A' },
    { kind: 'geyser', x: 7420, w: 68, phase: 1.4, skyWind: true },
  ],
  props: [
    { kind: 'crate', x: 420, y: 350, hp: 3, drop: 'JETPACK' },
    { kind: 'crate', x: 1050, y: 195, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 1830, y: 215, hp: 3, drop: 'SHIELD' },
    { kind: 'crate', x: 2100, y: 190, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 2740, y: 245, hp: 3, drop: 'WEAPON' },
    { kind: 'secret_wall', x: 3560, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现云端密舱！+500' },
    { kind: 'crate', x: 3625, y: GROUND_Y, hp: 2, drop: 'JETPACK' },
    { kind: 'crate', x: 4140, y: 240, hp: 3, drop: 'MEDKIT', route: 'A' },
    { kind: 'crate', x: 4560, y: 195, hp: 3, drop: 'OVERDRIVE', route: 'A' },
    { kind: 'crate', x: 5480, y: 250, hp: 3, drop: 'WEAPON', route: 'A' },
    { kind: 'crate', x: 6620, y: 230, hp: 3, drop: 'SHIELD' },
    { kind: 'crate', x: 7990, y: 340, hp: 3, drop: 'WEAPON' },
    { kind: 'cover_wall', x: 960, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    { kind: 'cover_wall', x: 2380, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    { kind: 'cover_wall', x: 4920, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag', route: 'A' },
    // W6-M5 S4: destructible big props (goat watchtowers, biome style)
    { kind: 'watchtower', x: 3940, y: GROUND_Y, hp: 10, w: 76, h: 140, deckY: GROUND_Y - 140, rider: 'rifle', style: 'gantry', fallDir: 1, shortcut: { w: 130, style: 'wood' }, route: 'A' },
    { kind: 'watchtower', x: 4760, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'shield', style: 'gantry', fallDir: 1, drops: ['WEAPON', 'MEDKIT'], route: 'A' },
  ],
  pows: [
    { x: 1055, y: 195, drop: 'WEAPON' },
    { x: 1845, y: 215, drop: 'SHIELD' },
    { x: 2755, y: 245, drop: 'WEAPON' },
    { x: 4570, y: 195, drop: 'OVERDRIVE', route: 'A' },
    { x: 5490, y: 250, drop: 'MEDKIT', route: 'A' },
    { x: 7660, y: 280, drop: 'WEAPON' },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960] (acts), outside route fork [forkX, mergeX),
  // >=300px from every setPiece triggerX, before the boss zone.
  idleSkits: [
    { id: 'sk_skit_camp', x: 1000, kind: 'campfire' },
    { id: 'sk_skit_sleep', x: 2150, kind: 'sleep' },
  ],
  setPieces: [
    { id: 'sk_jet_1', type: 'paradrop', skin: 'jetpack', triggerX: 700, count: 3, types: ['rifle', 'rifle', 'shield'] },
    { id: 'sk_wreck', type: 'wreck', triggerX: 3300, x: 3480, count: 3, types: ['rifle', 'shield', 'rifle'] },
    { id: 'sk_jet_2', type: 'paradrop', skin: 'jetpack', triggerX: 4300, count: 4, types: ['rifle', 'shield', 'rifle', 'rifle'], route: 'A' },
  ],
  // Rhythm variation: Mid-Boss in FIRST HALF (act 3 at x=2580)!
  acts: [
    {
      id: 'sk_airship_1', beat: 'push', triggerX: 110, lockCamX: null,
      spawns: [['jet', 560, 200], ['rifle', 700], ['jet', 880, 165], ['turret', 1020, 195], ['ufo', 1140, 180]],
    },
    {
      id: 'sk_airship_2', beat: 'mini', triggerX: 1060, lockCamX: 1120,
      spawns: [['jet', 1460, 185], ['ufo', 1660, 160], ['shield', 1800], ['jet', 1940, 215], ['mech', 2020, 0, 1.3]],
    },
    {
      id: 'sky_rest', beat: 'rest', triggerX: 2100, lockCamX: null,
      spawns: [], supply: ['MEDKIT'],
    },
    {
      id: 'sk_midboss_early', beat: 'climax', triggerX: 2240, lockCamX: 2300, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '苍穹王牌机甲抢先空降！',
      spawns: [
        { type: 'mech', x: 3080, y: GROUND_Y, isMidBoss: true, midBossHp: 78, midBossName: '苍穹王牌空战机甲' },
        { type: 'jet', x: 2820, y: 175, delay: 0.6 },
        { type: 'ufo', x: 2940, y: 155, delay: 2.0 },
      ],
    },
    {
      id: 'sk_cloud_run', beat: 'push', route: 'A', triggerX: 3820, lockCamX: null,
      spawns: [['jet', 4080, 175], ['ufo', 4280, 160], ['shield', 4460], ['turret', 4540, 195], ['jet', 4720, 195]],
    },
    {
      id: 'sk_fleet_bunker', beat: 'mini', route: 'A', triggerX: 5040, lockCamX: 5100,
      bannerTitle: 'SKY FLEET SIEGE!', bannerSub: '击沉敌方飞艇补给舱！',
      spawns: [['bunker', 5920], ['jet', 5360, 175], ['turret', 5480, 250], ['ufo', 5620, 155], ['mech', 5800]],
    },
    {
      id: 'sk_freefall_push', beat: 'push', triggerX: 6000, lockCamX: null,
      spawns: [], // 已并入自由落体第 3.5 / 7.5 / 10.5s 的屏内空降波次（mechanics/sky.js）
    },
    {
      id: 'sk_boss', beat: 'boss', triggerX: 7840, lockCamX: 7840, isBossZone: true, spawns: [],
    },
  ],
  // W6-M6: branch route. A = existing content tagged route:'A' in [forkX, mergeX); B = inside the airship (cabin mode,
  // ceiling y=170 is applied by mechanics/sky.js onRouteChange, so cabin cargo must sit below y~250).
  routes: {
    forkX: 3700,
    mergeX: 6060,
    defaultRoute: 'A',
    selector: { kind: 'lever', x: 3590, y: 300, signX: 3640, enabled: true },
    A: { id: 'updraft', name: '飞艇外上升气流', icon: 'cloud', theme: null },
    B: {
      ...{ id: 'cabin', name: '飞艇内部机舱', icon: 'gear', theme: null },
      platforms: [
        { x: 3860, y: 400, w: 200, style: 'steel' },
        { x: 4180, y: 360, w: 220, style: 'steel' },
        { x: 4520, y: 400, w: 200, style: 'steel' },
        { x: 4940, y: 400, w: 200, style: 'steel' },
        { x: 5200, y: 320, w: 220, style: 'steel' },
        { x: 5560, y: 380, w: 200, style: 'steel' },
      ],
      props: [
        { kind: 'crate', x: 4260, y: 360, hp: 3, drop: 'MEDKIT' },
        { kind: 'crate', x: 4990, y: 400, hp: 3, drop: 'WEAPON' },
        // two engine cores power the lock arena sk_engine_core (clearProps)
        { kind: 'engine_core', x: 5440, y: GROUND_Y, hp: 14, drop: null },
        { kind: 'engine_core', x: 5780, y: GROUND_Y, hp: 14, drop: null },
        { kind: 'crate', x: 5920, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
      ],
      pows: [
        { x: 4300, y: 360, drop: 'OVERDRIVE', quote: '笼子里闷死我了，多谢！' },
        { x: 5300, y: 320, drop: 'SHIELD', quote: '通风管口好挤，终于出来了！' },
      ],
      hazards: [
        { kind: 'geyser', x: 4020, w: 60, phase: 0.3, style: 'steam' },
        { kind: 'geyser', x: 4760, w: 60, phase: 1.6, style: 'steam' },
        { kind: 'geyser', x: 5120, w: 60, phase: 2.4, style: 'steam' },
      ],
      anchors: [],
      acts: [
        {
          id: 'sk_engine_1', beat: 'push', triggerX: 3820, lockCamX: null,
          spawns: [['pyro', 4140], ['shield', 4440], ['turret', 4640, 250], ['rifle', 4560, GROUND_Y, 1.0], ['pyro', 4860, GROUND_Y, 1.6], ['shield', 4980, GROUND_Y, 2.2], ['rifle', 4800, GROUND_Y, 3.0], ['charger', 4340, GROUND_Y, 0.8], ['pyro', 5010, GROUND_Y, 3.6], ['shield', 4700, GROUND_Y, 1.5], ['charger', 4620, GROUND_Y, 2.5]],
        },
        {
          id: 'sk_engine_core', beat: 'mini', triggerX: 5040, lockCamX: 5040, clearProps: ['engine_core'],
          bannerTitle: 'ENGINE CORE!', bannerSub: '击毁两台引擎核心！',
          spawns: [['rifle', 5420], ['rifle', 5700, GROUND_Y, 1.2], ['mech', 5860], ['shield', 5560, GROUND_Y, 2.0], ['jet', 5400, 235, 3.0], ['rifle', 5900, GROUND_Y, 4.0], ['mech', 5620, GROUND_Y, 3.5], ['rifle', 5800, GROUND_Y, 4.8], ['pyro', 5500, GROUND_Y, 6.2]],
        },
      ],
      setPieces: [],
    },
  },
};
