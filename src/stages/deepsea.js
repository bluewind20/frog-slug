import { GROUND_Y } from '../constants.js';

export default {
  id: 'deepsea',
  length: 8200,
  parTime: 200,
  slugX: 2420,
  bunkerSpawn: 'diver',
  specialMedal: { id: 'mine_chain', desc: '引爆水雷击破至少 2 个敌人' },
  weaponWeights: { C: 3, G: 3, L: 2, R: 1, H: 1, S: 1, F: 1 },
  segment: { type: 'ink_blind', fromX: 5400, toX: 6800 },
  // Unique coral reef terrace layout (no longer shared with sky/space!)
  platforms: [
    { x: 370, y: 375, w: 185, style: 'coral' },
    { x: 660, y: 245, w: 200, style: 'stone' },
    { x: 960, y: 335, w: 180, style: 'coral' },
    { x: 1360, y: 365, w: 190, style: 'coral' },
    { x: 1660, y: 210, w: 220, style: 'stone' },
    { x: 1940, y: 190, w: 220, style: 'coral' },
    { x: 2220, y: 215, w: 205, style: 'stone' },
    { x: 2000, y: 325, w: 190, style: 'coral' },
    { x: 2540, y: 355, w: 195, style: 'coral' },
    { x: 2860, y: 215, w: 225, style: 'stone' },
    { x: 3200, y: 340, w: 185, style: 'coral' },
    { x: 3760, y: 360, w: 190, style: 'stone' },
    { x: 4080, y: 230, w: 220, style: 'coral' },
    { x: 4440, y: 345, w: 175, style: 'stone' },
    { x: 4940, y: 350, w: 195, style: 'coral' },
    { x: 5280, y: 235, w: 210, style: 'stone' },
    { x: 5920, y: 360, w: 195, style: 'coral' },
    { x: 6260, y: 220, w: 230, style: 'stone' },
    { x: 6640, y: 340, w: 185, style: 'coral' },
    { x: 7310, y: 345, w: 175, style: 'coral' },
    { x: 7590, y: 270, w: 180, style: 'stone' },
    // W6-M8: frost-vent pedestal (must be jumped onto)
    { x: 1150, y: 400, w: 100, style: 'stone', m8: true },
  ],
  anchors: [
    { x: 910, y: 145 },
    { x: 1960, y: 145 },
    { x: 2080, y: 120 },
    { x: 3150, y: 140 },
    { x: 4380, y: 150 },
    { x: 6180, y: 140 },
    { x: 7450, y: 165 },
  ],
  hazards: [
    { kind: 'geyser', x: 1050, w: 64, phase: 0, underwater: true },
    { kind: 'geyser', x: 3480, w: 64, phase: 1.0, underwater: true },
    { kind: 'geyser', x: 5680, w: 64, phase: 2.0, underwater: true },
    { kind: 'mine', x: 830, y: 295, hp: 2, alive: true, bob: 0 },
    { kind: 'mine', x: 1890, y: 270, hp: 2, alive: true, bob: 1.2 },
    { kind: 'mine', x: 2990, y: 290, hp: 2, alive: true, bob: 2.4 },
    { kind: 'mine', x: 4220, y: 260, hp: 2, alive: true, bob: 0.7 },
    { kind: 'mine', x: 6390, y: 275, hp: 2, alive: true, bob: 1.9 },
  ],
  props: [
    { kind: 'crate', x: 320, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 750, y: 245, hp: 3, drop: 'SHIELD' },
    { kind: 'crate', x: 1760, y: 210, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 2040, y: 190, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 2960, y: 215, hp: 3, drop: 'MEDKIT' },
    { kind: 'secret_wall', x: 3560, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现沉船密室！+500' },
    { kind: 'crate', x: 3625, y: GROUND_Y, hp: 2, drop: 'SHIELD' },
    { kind: 'crate', x: 4180, y: 230, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 5380, y: 235, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'crate', x: 6360, y: 220, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 7390, y: 345, hp: 3, drop: 'MEDKIT' },
    { kind: 'cover_wall', x: 980, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 2080, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 4680, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    // W6-M5 S4: destructible big props (goat watchtowers, biome style)
    { kind: 'watchtower', x: 1160, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'diver', style: 'coral', fallDir: 1, drops: ['MEDKIT'] },
    { kind: 'watchtower', x: 7080, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'diver', style: 'coral', fallDir: 1, shortcut: { w: 130, style: 'wood' } },
    // W6-M8: ice wall (immune to everything except freezeBurst)
    { kind: 'ice_wall', x: 1300, y: GROUND_Y, w: 50, h: 140, hp: 999, drop: null, m8: true },
  ],
  // W6-M8: form source + hidden zone (all m8:true, stripped by routes baseline check)
  formSources: [{ kind: 'frost_vent', x: 1200, y: 400, w: 60, m8: true }],
  hiddenZones: [
    {
      id: 'ds_ice', x: 1300, y: 328, w: 50, h: 140, requires: 'frozen', entry: 'ice_wall',
      lockCamX: 980, exitX: 1340, m8: true,
      room: {
        isolation: { hideStagePlatforms: true, hideStageProps: true, hideStagePows: true, hideStageMidBg: true },
        theme: { bg: 'bgZoneIcecaveFar', dark: 0.45, tint: 'rgba(120,200,255,0.25)' },
        spawn: { x: 1020, y: 400 },
        exit: { x: 1900, w: 50, kind: 'current' },
        platforms: [
          { x: 1100, y: 380, w: 130, style: 'ice', m8: true },
          { x: 1400, y: 300, w: 130, style: 'ice', m8: true },
          { x: 1650, y: 380, w: 130, style: 'ice', m8: true },
        ],
        props: [{ kind: 'crate', x: 1460, y: 300, hp: 3, drop: 'WEAPON', m8: true }],
        coins: Array.from({ length: 8 }, (_, i) => ({ x: 1120 + i * 75, y: 340 - (i % 2) * 55, m8: true })),
        pickups: [],
        relic: { id: 'relic_form_frozen', x: 1700, y: 330 },
      },
    },
  ],
  pows: [
    { x: 760, y: 245, drop: 'WEAPON' },
    { x: 1780, y: 210, drop: 'SHIELD' },
    { x: 2975, y: 215, drop: 'WEAPON' },
    { x: 4195, y: 230, drop: 'MEDKIT' },
    { x: 5395, y: 235, drop: 'OVERDRIVE' },
    { x: 6375, y: 220, drop: 'WEAPON' },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960] (acts), outside route fork [forkX, mergeX),
  // >=300px from every setPiece triggerX, before the boss zone.
  idleSkits: [
    { id: 'ds_skit_chess', x: 1050, kind: 'chess' },
    { id: 'ds_skit_graze', x: 7030, kind: 'graze' },
  ],
  setPieces: [
    { id: 'ds_coral_wall', type: 'wall_burst', skin: 'coral', triggerX: 650, wallX: 1100, count: 3, types: ['diver', 'mech', 'diver'] },
    { id: 'ds_sub', type: 'truck_drop', skin: 'sub', triggerX: 3800, stopX: 4180, count: 3, types: ['diver', 'mech', 'diver'] },
    { id: 'ds_bell', type: 'paradrop', skin: 'bubble', triggerX: 4380, count: 3, types: ['diver', 'diver', 'rifle'] },
  ],
  acts: [
    {
      id: 'ds_reef', beat: 'push', triggerX: 380, lockCamX: null,
      spawns: [['diver', 720, 300, 0, true], ['diver', 920, 230, 0, true], ['turret', 1020, 335], ['diver', 1180], { type: 'diver', x: 900, y: 250, swim: true, cryo: true, m8: true }],
    },
    {
      id: 'ds_trench_lock', beat: 'mini', triggerX: 1460, lockCamX: 1520,
      spawns: [['diver', 1840, 255, 0, true], ['ufo', 2060, 175], ['turret', 2160], ['diver', 2280, 220, 0, true], ['mech', 2340, 0, 1.3]],
    },
    {
      id: 'ds_bunker', beat: 'mini', triggerX: 2660, lockCamX: 2720,
      bannerTitle: 'ABYSS OUTPOST!', bannerSub: '击破深海潜航增援基地！',
      spawns: [['bunker', 3480], ['diver', 2980, 240, 0, true], ['ufo', 3160, 170], ['turret', 2940, 215], ['mech', 3320]],
    },
    {
      id: 'ds_current', beat: 'push', triggerX: 3640, lockCamX: null,
      spawns: [['diver', 3920, 250, 0, true], ['ufo', 4120, 170], ['mech', 4280], ['diver', 4420, 220, 1.1, true]],
    },
    {
      id: 'deepsea_rest', beat: 'rest', triggerX: 4450, lockCamX: null,
      spawns: [], supply: ['MEDKIT', 'SHIELD'],
    },
    {
      id: 'ds_midboss', beat: 'climax', triggerX: 4780, lockCamX: 4840, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '深渊潜航指挥碟现身！',
      spawns: [
        { type: 'ufo', x: 5580, y: 190, isMidBoss: true, midBossHp: 74, midBossName: '深渊武装潜航指挥官' },
        { type: 'diver', x: 5320, y: 240, delay: 0.6, swim: true },
        { type: 'diver', x: 5460, y: 210, delay: 2.0, swim: true },
      ],
    },
    {
      id: 'ds_whale_back', beat: 'mini', triggerX: 5900, lockCamX: 5960,
      spawns: [['bunker', 6780], ['diver', 6120, 240, 0, true], ['ufo', 6320, 165], ['mech', 6540], ['ufo', 6680, 155, 1.6]],
    },
    {
      id: 'ds_boss', beat: 'boss', triggerX: 7240, lockCamX: 7240, isBossZone: true, spawns: [],
    },
  ],
};
