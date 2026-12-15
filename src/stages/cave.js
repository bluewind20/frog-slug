import { GROUND_Y } from '../constants.js';

export default {
  id: 'cave',
  length: 8400,
  parTime: 195,
  slugX: 2860,
  bunkerSpawn: 'pyro',
  specialMedal: { id: 'stalactite_kill', desc: '用钟乳石砸死至少 2 只山羊' },
  weaponWeights: { L: 3, F: 3, C: 2, R: 1, S: 1, H: 1, G: 1 },
  segment: { type: 'minecart', fromX: 5300, toX: 6900 },
  platforms: [
    { x: 380, y: 355, w: 210, style: 'crystal' },
    { x: 680, y: 255, w: 240, style: 'crystal' },
    { x: 1010, y: 355, w: 175, style: 'stone' },
    { x: 1390, y: 340, w: 225, style: 'crystal' },
    { x: 1730, y: 215, w: 230, style: 'crystal' },
    { x: 2010, y: 195, w: 220, style: 'crystal' },
    { x: 2280, y: 210, w: 200, style: 'crystal' },
    { x: 2060, y: 345, w: 185, style: 'stone' },
    { x: 2580, y: 345, w: 215, style: 'crystal' },
    { x: 2910, y: 250, w: 240, style: 'crystal' },
    { x: 3240, y: 355, w: 175, style: 'stone' },
    { x: 3800, y: 340, w: 215, style: 'crystal' },
    { x: 4130, y: 255, w: 225, style: 'crystal' },
    { x: 4920, y: 350, w: 190, style: 'crystal' },
    { x: 5260, y: 265, w: 200, style: 'stone' },
    { x: 5880, y: 345, w: 225, style: 'crystal', route: 'A' },
    { x: 6240, y: 250, w: 240, style: 'crystal', route: 'A' },
    { x: 6620, y: 350, w: 185, style: 'stone', route: 'A' },
    { x: 7500, y: 345, w: 170, style: 'crystal' },
    { x: 7780, y: 280, w: 180, style: 'crystal' },
    // W6-M8: swamp-gas pedestal (must be jumped onto)
    { x: 3990, y: 380, w: 100, style: 'stone', m8: true },
  ],
  anchors: [
    { x: 960, y: 150 },
    { x: 2010, y: 155 },
    { x: 2140, y: 120 },
    { x: 3180, y: 150 },
    { x: 4440, y: 160 },
    { x: 6160, y: 150, route: 'A' },
    { x: 7650, y: 170 },
  ],
  hazards: [
    { kind: 'stalactite_trap', x: 930, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0 },
    { kind: 'stalactite_trap', x: 1940, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0 },
    { kind: 'stalactite_trap', x: 3010, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0 },
    { kind: 'stalactite_trap', x: 4160, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0 },
    { kind: 'stalactite_trap', x: 5240, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0 },
    { kind: 'stalactite_trap', x: 6420, y: 58, hp: 1, triggered: false, falling: false, alive: true, vy: 0, route: 'A' },
  ],
  props: [
    { kind: 'crate', x: 320, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'barrel', x: 640, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 790, y: 255, hp: 3, drop: 'SHIELD' },
    { kind: 'crate', x: 1290, y: GROUND_Y, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 1830, y: 215, hp: 3, drop: 'MEDKIT' },
    { kind: 'crate', x: 2100, y: 195, hp: 3, drop: 'OVERDRIVE' },
    { kind: 'barrel', x: 2740, y: GROUND_Y, hp: 2, drop: null },
    { kind: 'crate', x: 3020, y: 250, hp: 3, drop: 'WEAPON' },
    { kind: 'secret_wall', x: 3560, y: GROUND_Y, hp: 5, w: 44, h: 110, drops: ['WEAPON', 'OVERDRIVE'], label: '发现晶脉密室！+500' },
    { kind: 'crate', x: 3625, y: GROUND_Y, hp: 2, drop: 'SHIELD' },
    { kind: 'crate', x: 3680, y: GROUND_Y, hp: 3, drop: 'JETPACK' },
    { kind: 'crate', x: 4230, y: 255, hp: 3, drop: 'WEAPON' },
    { kind: 'crate', x: 5340, y: 265, hp: 3, drop: 'MEDKIT' },
    { kind: 'crate', x: 6340, y: 250, hp: 3, drop: 'OVERDRIVE', route: 'A' },
    { kind: 'crate', x: 7580, y: 345, hp: 3, drop: 'WEAPON' },
    { kind: 'cover_wall', x: 1040, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 2360, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    { kind: 'cover_wall', x: 4620, y: GROUND_Y, hp: 18, w: 46, h: 58, style: 'stone' },
    // W6-M5 S4: destructible big props (goat watchtowers, biome style)
    { kind: 'watchtower', x: 1280, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'pyro', style: 'mine', fallDir: 1, shortcut: { w: 130, style: 'wood' } },
    { kind: 'watchtower', x: 4760, y: GROUND_Y, hp: 10, w: 76, deckY: GROUND_Y - 150, rider: 'pyro', style: 'mine', fallDir: -1, drops: ['WEAPON', 'MEDKIT'] },
  ],
  // W6-M8: form source + hidden zone (all m8:true, stripped by routes baseline check)
  formSources: [{ kind: 'swamp_gas', x: 4040, y: 330, w: 60, m8: true }],
  hiddenZones: [
    {
      id: 'ca_ledge', x: 4080, y: 72, w: 100, h: 58, requires: 'balloon', entry: 'ledge',
      lockCamX: 3760, exitX: 4200, m8: true,
      room: {
        isolation: { hideStagePlatforms: true, hideStageProps: true, hideStagePows: true, hideStageMidBg: true },
        theme: { bg: 'bgZoneCrystalFar', dark: 0.35, tint: 'rgba(120,60,180,0.2)' },
        spawn: { x: 3900, y: 140 },
        exit: { x: 4680, w: 50, kind: 'shaft' },
        platforms: [
          { x: 4000, y: 200, w: 140, style: 'crystal', m8: true },
          { x: 4300, y: 230, w: 140, style: 'crystal', m8: true },
        ],
        hazards: [
          { kind: 'thorn', x: 4100, y: 40, w: 60, m8: true },
          { kind: 'thorn', x: 4260, y: 40, w: 60, m8: true },
          { kind: 'thorn', x: 4540, y: 40, w: 60, m8: true },
        ],
        props: [{ kind: 'baby_cage', x: 4400, y: 468, hp: 2, drop: null, m8: true }],
        coins: Array.from({ length: 8 }, (_, i) => ({ x: 3980 + i * 68, y: 170 + (i % 2) * 36, m8: true })),
        pickups: [{ kind: 'WEAPON', x: 4370, y: 205, m8: true }],
        relic: { id: 'relic_form_balloon', x: 4500, y: 150 },
      },
    },
  ],
  pows: [
    { x: 795, y: 255, drop: 'WEAPON' },
    { x: 1845, y: 215, drop: 'JETPACK' },
    { x: 3030, y: 250, drop: 'SHIELD' },
    { x: 4240, y: 255, drop: 'OVERDRIVE' },
    { x: 5355, y: 265, drop: 'MEDKIT' },
    { x: 6350, y: 250, drop: 'WEAPON', route: 'A' },
  ],
  // W6-M4 S4: idle skits. Constraints: outside every lock arena [lockCamX, +960] (acts), outside route fork [forkX, mergeX),
  // >=300px from every setPiece triggerX, before the boss zone.
  idleSkits: [
    { id: 'c_skit_camp', x: 1250, kind: 'campfire' },
    { id: 'c_skit_chess', x: 4500, kind: 'chess' },
  ],
  // W6-M5 S3a: scripted set-pieces (outside minecart segment and lockCamX arenas)
  setPieces: [
    { id: 'c_wall', type: 'wall_burst', triggerX: 800, wallX: 1060, count: 3, types: ['rifle', 'charger', 'rifle'] },
    { id: 'c_truck', type: 'truck_drop', triggerX: 3900, stopX: 4280, count: 3, types: ['rifle', 'charger', 'bazooka'] },
    { id: 'c_timber', type: 'collapse', triggerX: 7000, x: 7280, count: 3, style: 'tower', types: ['rifle', 'bazooka', 'rifle'], route: 'A' },
  ],
  // Rhythm variation: TWO CONSECUTIVE LOCKED ENCOUNTERS (act 2 & act 3)!
  acts: [
    {
      id: 'c_entry', beat: 'push', triggerX: 420, lockCamX: null,
      spawns: [['pyro', 740], ['turret', 900], ['ufo', 1020, 190], ['shield', 1140]],
    },
    {
      id: 'c_lock_1', beat: 'mini', triggerX: 1520, lockCamX: 1580,
      spawns: [['mech', 1920], ['bazooka', 1840, 215], ['pyro', 2160], ['ufo', 2240, 175], ['charger', 2360, 0, 1.3]],
    },
    {
      id: 'c_lock_2', beat: 'mini', triggerX: 2680, lockCamX: 2740,
      bannerTitle: 'CAVERN AMBUSH!', bannerSub: '连续伏击！打落钟乳石砸敌！',
      spawns: [['bunker', 3480], ['shield', 2980], ['mech', 3140], ['ufo', 3200, 170], ['pyro', 3340]],
    },
    {
      id: 'c_tunnel', beat: 'push', triggerX: 3680, lockCamX: null,
      spawns: [['pyro', 3920], ['shield', 4100], ['ufo', 4220, 170], ['turret', 4240, 255], ['mech', 4460]],
    },
    {
      id: 'cave_rest', beat: 'rest', triggerX: 4400, lockCamX: null,
      spawns: [], supply: ['MEDKIT', 'SHIELD'],
    },
    {
      id: 'c_midboss', beat: 'climax', triggerX: 4820, lockCamX: 4880, isMidBossZone: true,
      bannerTitle: 'MID-BOSS ALERT!!', bannerSub: '晶脉侦察碟封锁矿道！',
      spawns: [
        { type: 'ufo', x: 5640, y: 190, isMidBoss: true, midBossHp: 66, midBossName: '晶脉重装母舰侦察碟' },
        { type: 'pyro', x: 5360, y: GROUND_Y, delay: 0.7 },
        { type: 'pyro', x: 5500, y: GROUND_Y, delay: 2.1 },
      ],
    },
    {
      id: 'c_rail_gauntlet', beat: 'push', route: 'A', triggerX: 6020, lockCamX: null,
      spawns: [['mech', 6260], ['shield', 6440], ['ufo', 6580, 165], ['pyro', 6760, 0, 1.3]],
    },
    // W6-M6 S6: symmetric small lock arenas after the cart exit (lockCamX + 960 <= mergeX 7380)
    {
      id: 'c_river_ambush', beat: 'mini', route: 'A', triggerX: 6930, lockCamX: 6420,
      bannerTitle: 'RIVERBANK AMBUSH!', bannerSub: '地下河岸伏击！',
      spawns: [['pyro', 7060], ['rifle', 7180], ['mech', 7280], ['ufo', 7330, 170, 1.0], ['bazooka', 7340, 0, 1.2]],
    },
    {
      id: 'c_boss', beat: 'boss', triggerX: 7440, lockCamX: 7440, isBossZone: true, spawns: [],
    },
  ],
  // W6-M6: branch route skeleton. A = existing content tagged route:'A' in [forkX, mergeX); B filled in later slices.
  routes: {
    forkX: 5600,
    mergeX: 7380,
    defaultRoute: 'A',
    selector: { kind: 'track', x: 5560, y: 300, signX: 5520, enabled: true },
    A: { id: 'river', name: '地下河线', icon: 'river', theme: null },
    B: {
      ...{ id: 'viaduct', name: '高架线', icon: 'viaduct', theme: null },
      // high rail ends at 7000 on the viaduct platform chain (310 -> 380 -> ground); grandpa frog on the 250 ledge
      platforms: [
        { x: 6960, y: 310, w: 130, style: 'stone' },
        { x: 7040, y: 250, w: 110, style: 'crystal' },
        { x: 7110, y: 380, w: 110, style: 'stone' },
        // viaduct ledges the gauntlet / ambush gunners stand on (visible once the cart is over)
        { x: 6360, y: 250, w: 130, style: 'crystal' },
        { x: 6520, y: 250, w: 130, style: 'crystal' },
      ],
      props: [],
      pows: [{ x: 7060, y: 250, drop: 'WEAPON' }],
      hazards: [],
      anchors: [],
      acts: [
        {
          id: 'c_high_gauntlet', beat: 'push', triggerX: 6020, lockCamX: null,
          spawns: [['jet', 6420, 200], ['ufo', 6580, 185], ['rifle', 6700], ['rifle', 6820, 0, 1.0], ['ufo', 6760, 165, 1.3]],
        },
        {
          id: 'c_high_ambush', beat: 'mini', triggerX: 7030, lockCamX: 6420,
          bannerTitle: 'VIADUCT AMBUSH!', bannerSub: '高架线伏击！',
          spawns: [['rifle', 7120], ['rifle', 7250], ['ufo', 7240, 210, 0.6], ['ufo', 7330, 170, 1.0], ['jet', 7300, 185, 1.3]],
        },
      ],
      setPieces: [],
    },
  },
};
