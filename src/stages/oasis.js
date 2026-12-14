import { GROUND_Y } from '../constants.js';

export default {
  id: 'oasis',
  length: 6200,
  parTime: 150,
  slugX: 2150,
  bunkerSpawn: 'shield',
  specialMedal: { id: 'high_road', desc: '荷叶漂流不落水或高台击破至少 5 敌' },
  weaponWeights: { C: 3, G: 3, H: 2, L: 1, S: 1, R: 1, F: 1 },
  segment: { type: 'lily_raft', fromX: 3600, toX: 4750 },
  platforms: [
    { x: 400, y: 355, w: 165, style: 'wood' },
    { x: 640, y: 215, w: 235, style: 'jade' },
    { x: 960, y: 345, w: 165, style: 'wood' },
    { x: 1360, y: 210, w: 220, style: 'jade' },
    { x: 1640, y: 190, w: 230, style: 'jade' },
    { x: 1920, y: 205, w: 210, style: 'jade' },
    { x: 1520, y: 355, w: 180, style: 'wood' },
    { x: 2320, y: 210, w: 235, style: 'jade' },
    { x: 2640, y: 350, w: 180, style: 'wood' },
    { x: 3260, y: 220, w: 235, style: 'jade' },
    { x: 3620, y: 345, w: 185, style: 'jade' },
    { x: 4090, y: 215, w: 235, style: 'jade' },
    { x: 4820, y: 340, w: 190, style: 'jade' },
    { x: 4980, y: 245, w: 215, style: 'jade' },
    { x: 5400, y: 345, w: 175, style: 'jade' },
    { x: 5680, y: 275, w: 175, style: 'jade' },
    // W6-M8: regress-pool pedestal (must be jumped onto)
    { x: 250, y: 400, w: 100, style: 'stone', m8: true },
  ],
  anchors: [
    { x: 880, y: 155 },
    { x: 1780, y: 120 },
    { x: 2880, y: 160 },
    { x: 3940, y: 165 },
    { x: 4680, y: 165 },
    { x: 5540, y: 175 },
  ],
  hazards: [
    { kind: 'geyser', x: 575, w: 56, phase: 0 },
    { kind: 'geyser', x: 1300, w: 56, phase: 1.5 },
    { kind: 'geyser', x: 2560, w: 56, phase: 0.8 },
    { kind: 'geyser', x: 3540, w: 56, phase: 2.1 },
    { kind: 'geyser', x: 4780, w: 56, phase: 1.2 },
  ],
  props: [
    { kind: 'crate', x: 340, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 750, y: 215, hp: 3, drop: 'JETPACK' },
    { kind: 'barrel', x: 1120, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 1740, y: 190, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 2380, y: GROUND_Y, hp: 3, drop: 'SHIELD' },
    { kind: 'barrel', x: 2720, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'secret_wall', x: 2860, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现翡翠神殿密室！+500' },
    { kind: 'crate', x: 2925, y: GROUND_Y, hp: 2, drop: 'MEDKIT' },
    { kind: 'crate', x: 3360, y: 220, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 4200, y: 215, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 5060, y: 245, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 5480, y: 345, hp: 3, drop: 'MEDKIT' },
    { kind: 'cover_wall', x: 860, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 1620, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 3760, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'sandbag' },
    // W6-M5 S4: destructible big props (goat watchtowers, biome style)
    { kind: 'watchtower', x: 780, y: GROUND_Y, hp: 10, w: 76, h: 120, deckY: GROUND_Y - 120, rider: 'shield', style: 'reed', fallDir: 1, shortcut: { w: 120, style: 'wood' } },
    // W6-M8: tadpole pipe mouth (hidden zone entrance)
    { kind: 'pipe_mouth', x: 480, y: GROUND_Y, w: 60, h: 40, hp: 1, drop: null, m8: true },
  ],
  // W6-M8: form sources + hidden zone (all entities m8:true / stripped by routes baseline check)
  formSources: [{ kind: 'regress_pool', x: 300, y: 400, w: 90, m8: true }, { kind: 'grow_bug', x: 560, y: GROUND_Y - 20, m8: true }],
  hiddenZones: [
    {
      id: 'oa_pipe', x: 480, y: 468, w: 60, h: 40, requires: 'tadpole', entry: 'pipe',
      lockCamX: 160, exitX: 540, m8: true,
      room: {
        isolation: { hideStagePlatforms: true, hideStageProps: true, hideStagePows: true, hideStageMidBg: true },
        theme: { bg: 'bgZonePipeFar', dark: 0.5, tint: 'rgba(40,120,160,0.25)' },
        waterLevelY: 120,
        spawn: { x: 220, y: 400 },
        exit: { x: 1090, w: 50, kind: 'pipe' },
        platforms: [
          { x: 420, y: 330, w: 140, style: 'stone', m8: true },
          { x: 780, y: 300, w: 140, style: 'stone', m8: true },
        ],
        props: [
          { kind: 'bubble_rock', x: 640, y: 468, hp: 3, drop: null, m8: true },
          { kind: 'bubble_rock', x: 840, y: 468, hp: 3, drop: null, m8: true },
          { kind: 'bubble_rock', x: 1000, y: 468, hp: 3, drop: null, m8: true },
        ],
        coins: Array.from({ length: 8 }, (_, i) => ({ x: 300 + i * 90, y: 330 + (i % 2) * 40, m8: true })),
        pickups: [{ kind: 'grow_bug', x: 1060, y: 440, m8: true }],
        relic: { id: 'relic_form_tadpole', x: 980, y: 200 },
      },
    },
  ],
  pows: [
    { x: 770, y: 215, drop: 'WEAPON' },
    { x: 1460, y: 210, drop: 'SHIELD' },
    { x: 2420, y: 210, drop: 'JETPACK' },
    { x: 3360, y: 220, drop: 'WEAPON' },
    { x: 4210, y: 215, drop: 'MEDKIT' },
    { x: 5060, y: 245, drop: 'OVERDRIVE' },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960] (acts), outside route fork [forkX, mergeX),
  // >=300px from every setPiece triggerX, before the boss zone.
  idleSkits: [
    { id: 'o_skit_mirror', x: 950, kind: 'mirror' },
    { id: 'o_skit_sleep', x: 2080, kind: 'sleep' },
  ],
  // W6-M5 S3a: scripted set-pieces (outside lily_raft segment and lockCamX arenas)
  setPieces: [
    { id: 'o_wall', type: 'wall_burst', triggerX: 600, wallX: 830, count: 3, types: ['rifle', 'charger', 'rifle'] },
    { id: 'o_bridge', type: 'collapse', triggerX: 3180, x: 3380, count: 3, style: 'bridge', types: ['rifle', 'shield', 'rifle'] },
    { id: 'o_paradrop', type: 'paradrop', triggerX: 3400, count: 4, types: ['rifle', 'bazooka'], spreadX: 380 },
  ],
  acts: [
    {
      id: 'o_canopy', beat: 'push', triggerX: 90, lockCamX: null,
      spawns: [['shield', 520], ['rifle', 750, 215], ['jet', 880, 185], ['charger', 980], ['diver', 1080], { type: 'wizard', x: 420, m8: true }],
    },
    {
      id: 'o_temple_lock', beat: 'mini', triggerX: 980, lockCamX: 1060,
      spawns: [['pyro', 1360], ['turret', 1680, 190], ['diver', 1760], ['jet', 1860, 175], ['shield', 1940, 0, 1.3]],
    },
    {
      id: 'o_bunker', beat: 'mini', triggerX: 2060, lockCamX: 2140,
      bannerTitle: 'OASIS STRONGHOLD!', bannerSub: '攻占神殿喷泉堡垒！',
      spawns: [['bunker', 2980], ['mech', 2440], ['jet', 2620, 180], ['turret', 2420, 210], ['ufo', 2840, 165, 1.5]],
    },
    {
      id: 'o_raft_push', beat: 'push', triggerX: 3580, lockCamX: null,
      spawns: [['diver', 3920], ['diver', 4180], ['jet', 4380, 175], ['jet', 4200, 195], ['ufo', 4560, 165]],
    },
    {
      id: 'oasis_rest', beat: 'rest', triggerX: 4760, lockCamX: null,
      spawns: [], supply: ['MEDKIT'],
    },
    {
      id: 'o_midboss', beat: 'climax', triggerX: 4880, lockCamX: 4880, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '绿洲空降王牌机甲来袭！',
      spawns: [
        { type: 'mech', x: 5560, y: GROUND_Y, isMidBoss: true, midBossHp: 64, midBossName: '绿洲空降精锐机甲' },
        { type: 'shield', x: 5320, y: GROUND_Y, delay: 0.7 },
        { type: 'jet', x: 5420, y: 175, delay: 2.0 },
      ],
    },
    {
      id: 'o_boss', beat: 'boss', triggerX: 5320, lockCamX: 5320, isBossZone: true, spawns: [],
    },
  ],
};
