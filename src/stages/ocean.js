import { GROUND_Y } from '../constants.js';

export default {
  id: 'ocean',
  length: 5800,
  parTime: 145,
  slugX: 680,
  bunkerSpawn: 'diver',
  specialMedal: { id: 'barrel_strike', desc: '引爆油桶炸倒至少 3 只山羊' },
  weaponWeights: { G: 3, C: 3, R: 2, L: 1, H: 1, S: 1, F: 1 },
  segment: { type: 'ship_boarding', fromX: 3400, toX: 4500 },
  platforms: [
    { x: 420, y: 355, w: 215, style: 'steel' },
    { x: 740, y: 270, w: 225, style: 'steel' },
    { x: 1320, y: 215, w: 210, style: 'steel' },
    { x: 1580, y: 195, w: 215, style: 'steel' },
    { x: 1840, y: 210, w: 205, style: 'steel' },
    { x: 1460, y: 345, w: 220, style: 'steel' },
    { x: 2420, y: 255, w: 235, style: 'steel' },
    { x: 2820, y: 345, w: 215, style: 'steel' },
    { x: 3460, y: 260, w: 220, style: 'steel', route: 'A' },
    { x: 4080, y: 260, w: 210, style: 'steel', route: 'A' },
    { x: 4520, y: 265, w: 210, style: 'steel', route: 'A' },
    { x: 4960, y: 345, w: 175, style: 'steel' },
    { x: 5240, y: 280, w: 180, style: 'steel' },
  ],
  anchors: [
    { x: 1120, y: 165 },
    { x: 1710, y: 120 },
    { x: 2340, y: 160 },
    { x: 3340, y: 155, route: 'A' },
    { x: 4280, y: 155, route: 'A' },
    { x: 5100, y: 175 },
  ],
  hazards: [],
  props: [
    { kind: 'crate', x: 340, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'barrel', x: 600, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 840, y: 270, hp: 3, drop: 'SHIELD' },
    { kind: 'barrel', x: 1540, y: 345, hp: 2, drop: null },
    { kind: 'crate', x: 1680, y: 195, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'barrel', x: 2660, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 2520, y: 255, hp: 3, drop: 'MEDKIT' },
    { kind: 'secret_wall', x: 3120, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现船舱密室！+500' },
    { kind: 'crate', x: 3185, y: GROUND_Y, hp: 2, drop: 'SHIELD' },
    { kind: 'barrel', x: 3620, y: GROUND_Y, hp: 2, drop: null, route: 'A' },
    { kind: 'crate', x: 4160, y: 260, hp: 3, drop: 'WEAPON', route: 'A' },
    { kind: 'crate', x: 4620, y: 265, hp: 3, drop: 'OVERDRIVE', route: 'A' },
    { kind: 'crate', x: 5040, y: 345, hp: 3, drop: 'WEAPON' },
    { kind: 'cover_wall', x: 1180, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    { kind: 'cover_wall', x: 2240, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    { kind: 'cover_wall', x: 3920, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag', route: 'A' },
    // W6-M5 S4: destructible big props (goat watchtowers, biome style)
    { kind: 'watchtower', x: 1040, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'rifle', style: 'crowsnest', fallDir: -1, shortcut: { w: 130, style: 'wood' } },
    { kind: 'watchtower', x: 4700, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'bazooka', style: 'crowsnest', fallDir: 1, drops: ['WEAPON', 'SHIELD'] },
  ],
  pows: [
    { x: 850, y: 270, drop: 'WEAPON' },
    { x: 1520, y: 215, drop: 'SHIELD' },
    { x: 2520, y: 255, drop: 'WEAPON' },
    { x: 3560, y: 260, drop: 'MEDKIT', route: 'A' },
    { x: 4180, y: 260, drop: 'OVERDRIVE', route: 'A' },
    { x: 4620, y: 265, drop: 'WEAPON', route: 'A' },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960] (acts), outside route fork [forkX, mergeX),
  // >=300px from every setPiece triggerX, before the boss zone.
  idleSkits: [
    { id: 'oc_skit_mirror', x: 1000, kind: 'mirror' },
    { id: 'oc_skit_camp', x: 1590, kind: 'campfire' },
  ],
  setPieces: [
    { id: 'oc_hull', type: 'wall_burst', skin: 'hull', triggerX: 700, wallX: 1000, count: 3, types: ['diver', 'shield', 'diver'] },
    { id: 'oc_boat', type: 'truck_drop', skin: 'boat', triggerX: 1300, stopX: 1640, count: 3, types: ['diver', 'rifle', 'shield'] },
    { id: 'oc_mast', type: 'collapse', skin: 'mast', style: 'mast', triggerX: 1880, x: 2080, count: 3, types: ['diver', 'rifle', 'diver'] },
    { id: 'oc_storm_drop', type: 'paradrop', triggerX: 4040, count: 3, types: ['diver', 'rifle', 'diver'], spreadX: 220, route: 'A' },
  ],
  // Rhythm variation: compact rapid-boarding stage with >= 3 unlocked run-and-gun stretches!
  acts: [
    {
      id: 'oc_deck_run', beat: 'push', triggerX: 60, lockCamX: null,
      spawns: [['diver', 480], ['turret', 700], ['jet', 860, 185], ['rifle', 840, 270], ['shield', 1020]],
    },
    {
      id: 'oc_running_fire_1', beat: 'mini', triggerX: 1020, lockCamX: null,
      bannerTitle: 'FULL STEAM AHEAD!', bannerSub: '不锁屏全速冲锋！油桶保龄清场！',
      spawns: [['diver', 1420], ['turret', 1660, 195], ['shield', 1780], ['jet', 1920, 170], ['bazooka', 1980, 210, 1.3]],
    },
    {
      id: 'ocean_rest', beat: 'rest', triggerX: 1930, lockCamX: null,
      spawns: [], supply: ['MEDKIT'],
    },
    {
      id: 'oc_midboss', beat: 'climax', triggerX: 2120, lockCamX: 2180, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '舰桥重炮塔集群火力压制！',
      spawns: [
        { type: 'bunker', x: 2940, y: GROUND_Y, isMidBoss: true, midBossHp: 56, midBossName: '舰桥重炮塔集群', spawnType: 'diver' },
        { type: 'diver', x: 2680, y: GROUND_Y, delay: 0.6 },
        { type: 'jet', x: 2780, y: 170, delay: 2.0 },
      ],
    },
    {
      id: 'oc_running_fire_2', beat: 'push', route: 'A', triggerX: 3320, lockCamX: null,
      spawns: [['shield', 3560], ['diver', 3760], ['turret', 4160, 260], ['jet', 4020, 175], ['mech', 4560]],
    },
    {
      id: 'oc_boss', beat: 'boss', triggerX: 4880, lockCamX: 4880, isBossZone: true, spawns: [],
    },
  ],
  // W6-M6: branch route skeleton. A = existing content tagged route:'A' in [forkX, mergeX); B filled in later slices.
  routes: {
    forkX: 3280,
    mergeX: 4700,
    defaultRoute: 'A',
    selector: { kind: 'lever', x: 3170, y: 300, signX: 3220, enabled: true },
    A: { id: 'boarding', name: '甲板跳帮', icon: 'ship', theme: null },
    B: {
      ...{ id: 'keel', name: '潜入船底', icon: 'sub', theme: null },
      // swimMode is toggled by mechanics/ocean.js onRouteChange (fork B on, merge off)
      platforms: [],
      props: [
        // 3 keel charges hang under the hull; oc_keel stays locked until all are shot (clearProps)
        { kind: 'keel_charge', x: 3780, y: 210, hp: 10, drop: null },
        { kind: 'keel_charge', x: 4050, y: 210, hp: 10, drop: null },
        { kind: 'keel_charge', x: 4300, y: 210, hp: 10, drop: null },
      ],
      // grandpa frogs tied to the anchor chains
      pows: [
        { x: 3560, y: 260, drop: 'MEDKIT', quote: '锚链缠得我好紧，多谢！' },
        { x: 4180, y: 300, drop: 'OVERDRIVE' },
        { x: 4620, y: 260, drop: 'WEAPON' },
      ],
      hazards: [], anchors: [],
      acts: [
        {
          id: 'oc_dive', beat: 'push', triggerX: 3360, lockCamX: null,
          spawns: [
            { type: 'diver', x: 3640, y: 230, swim: true },
            { type: 'diver', x: 3760, y: 270, swim: true, delay: 1.2 },
            { type: 'diver', x: 3880, y: 220, swim: true, delay: 2.4 },
          ],
        },
        {
          id: 'oc_keel', beat: 'mini', triggerX: 3900, lockCamX: 3720, clearProps: ['keel_charge'],
          bannerTitle: 'KEEL INFILTRATION!', bannerSub: '击毁船底的三枚深水炸弹！',
          spawns: [
            { type: 'turret', x: 4200, y: 120 },
            { type: 'turret', x: 4440, y: 120, delay: 1.5 },
            { type: 'diver', x: 4400, y: 250, swim: true, delay: 3.2 },
          ],
        },
      ],
      setPieces: [],
    },
  },
};
