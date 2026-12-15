// T13: Playable Characters System (4 Commando Frogs: green, red, bull, tree)
// - green: Classic Frog Commando (balanced: 100 HP, 1.0x jump)
// - red:   Poison Dart Frog Xiaohong (toxic tongue DoT 3 DPS x 4s, maxHp -30% = 70)
// - bull:  Heavy Bullfrog Biggie (generous bullet swallow radius x1.6 & 6s mouth hold, jump x0.82, maxHp 125)
// - tree:  Tree Frog Feifei (hold Jump mid-air to glide vy <= 130, infinite wall cling duration)

import { CHARACTER_RECRUIT_COSTS, CHARACTER_PASSIVE_UPGRADE_COSTS } from './economy.js';
import { getHpTierId } from './hpTier.js';

export const CHARACTERS = [
  {
    id: 'green',
    name: '绿蛙突击手',
    short: '经典绿蛙',
    desc: '均衡全能，标准血量与跳跃',
    maxHp: 100,
    jumpMult: 1.0,
    tongueCatchMult: 1.0,
    mouthHoldSec: 4.0,
    poisonTongue: false,
    canGlide: false,
    infiniteWallCling: false,
    nativeWallCling: false,
    spritePrefix: 'frog',
    accent: '#7dff6b',
    unlockHint: '默认解锁',
  },
  {
    id: 'red',
    name: '箭毒蛙小红',
    short: '箭毒蛙',
    desc: '剧毒舌头持续掉血，血量 -30%',
    maxHp: 70,
    jumpMult: 1.05,
    tongueCatchMult: 1.0,
    mouthHoldSec: 4.0,
    poisonTongue: true,
    canGlide: false,
    infiniteWallCling: false,
    nativeWallCling: false,
    spritePrefix: 'frogRed',
    accent: '#ff5263',
    unlockHint: '通关任意 1 关解锁',
  },
  {
    id: 'bull',
    name: '牛蛙大块头',
    short: '大牛蛙',
    desc: '超宽容吞弹(1.6×)，跳得较低，高血量',
    maxHp: 125,
    jumpMult: 0.87,
    tongueCatchMult: 1.6,
    mouthHoldSec: 6.0,
    poisonTongue: false,
    canGlide: false,
    infiniteWallCling: false,
    nativeWallCling: false,
    spritePrefix: 'frogBull',
    accent: '#e6b85c',
    unlockHint: '累计救出 6 位爷爷蛙解锁',
  },
  {
    id: 'tree',
    name: '树蛙飞飞',
    short: '树蛙',
    desc: '空中长按跳滑翔，无限贴墙挂壁',
    maxHp: 90,
    jumpMult: 1.04,
    tongueCatchMult: 1.0,
    mouthHoldSec: 4.0,
    poisonTongue: false,
    canGlide: true,
    infiniteWallCling: true,
    nativeWallCling: true,
    spritePrefix: 'frogTree',
    accent: '#68ff9c',
    unlockHint: '累计救出 12 位爷爷蛙解锁',
  },
];

export const CHAR_POISON_CFG = {
  DPS: 5.0,                      // 箭毒蛙剧毒基础 DPS（原 3.0）
  DURATION: 4.0,
  EXTEND_PER_HIT: 0.3,           // 枪弹命中中毒目标延长剧毒时长(秒)
  LV1_DPS_MULT: 1.2,             // 箭毒蛙特训 Lv.1 剧毒伤害倍率
  LV2_DPS_MULT: 1.4,             // 箭毒蛙特训 Lv.2 剧毒伤害倍率
  LV1_VULN_MULT: 1.15,           // 箭毒蛙特训 Lv.1 中毒目标额外易伤倍率
  LV2_KILL_CROAK: 15,            // 箭毒蛙特训 Lv.2 毒杀回复呱鸣能量
  GLIDE_MAX_VY: 130,
};

export const DOJO_PASSIVE_CFG = Object.freeze({
  GREEN_LV1_AMMO_MULT: 1.1,      // 绿蛙 Lv.1 武器拾取弹量倍率(+10%)
  GREEN_LV2_START_BOMBS: 3,      // 绿蛙 Lv.2 开局额外手雷数
  GREEN_LV2_GRENADE_MULT: 1.2,   // 绿蛙 Lv.2 手雷伤害倍率(+20%)
  BULL_ARCADE_SHIELD: 25,        // 牛蛙街机档自带初始防弹护盾
  BULL_LV1_SHIELD: 25,           // 牛蛙 Lv.1 开局护盾(+25，可与补给站叠加封顶 80)
  BULL_LV1_TONGUE_CD_MULT: 0.72, // 牛蛙 Lv.1 舌头冷却倍率
  BULL_LV2_SHIELD: 40,           // 牛蛙 Lv.2 开局护盾(+40，可与补给站叠加封顶 80)
  BULL_LV2_SPIT_MULT: 1.3,       // 牛蛙 Lv.2 反吐弹幕伤害倍率(+30%)
  TREE_LV1_AIR_CD_MULT: 0.88,    // 树蛙 Lv.1 空中射速提升(冷却×0.88)
  TREE_LV2_WALL_BOOST_SEC: 1.5,  // 树蛙 Lv.2 蹬墙后增益时长(秒)
  TREE_LV2_WALL_SPEED_MULT: 1.15,// 树蛙 Lv.2 蹬墙后移速倍率
  TREE_LV2_WALL_CD_MULT: 0.88,   // 树蛙 Lv.2 蹬墙后射速冷却倍率
  DOJO_LV3_DISCOUNT: 0.85,       // 训练场 Lv.3 角色特训费用折扣
});

export function getCharacterDef(charId) {
  return CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
}

export function getSelectedCharacter(game) {
  const id = game?.save?.selectedCharacter || 'green';
  return getCharacterDef(id);
}

export function isCharacterUnlocked(game, charId) {
  if (charId === 'green') return true;
  if (game?.unlockAll) return true;
  const list = game?.save?.unlocks?.characters;
  if (Array.isArray(list) && list.includes(charId)) return true;

  // Dynamic unlock progression
  const rescued = Number(game?.save?.stats?.totalPowsRescued || 0);
  const clearedAny = Object.values(game?.save?.stages || {}).some((s) => s && s.cleared);
  if (charId === 'red' && clearedAny) return true;
  if (charId === 'bull' && rescued >= 6) return true;
  if (charId === 'tree' && rescued >= 12) return true;
  return false;
}

export function selectCharacter(game, charId) {
  const def = getCharacterDef(charId);
  if (!isCharacterUnlocked(game, def.id)) return false;
  if (game?.save) {
    game.save.selectedCharacter = def.id;
    if (!Array.isArray(game.save.unlocks.characters)) game.save.unlocks.characters = ['green'];
    if (!game.save.unlocks.characters.includes(def.id)) game.save.unlocks.characters.push(def.id);
    if (game.saveSystem) game.saveSystem.persist();
  }
  return true;
}

export function cycleCharacter(game, delta = 1) {
  const curId = game?.save?.selectedCharacter || 'green';
  const curIdx = Math.max(0, CHARACTERS.findIndex((c) => c.id === curId));
  for (let step = 1; step <= CHARACTERS.length; step++) {
    const idx = (curIdx + delta * step + CHARACTERS.length * 4) % CHARACTERS.length;
    const cand = CHARACTERS[idx];
    if (isCharacterUnlocked(game, cand.id)) {
      selectCharacter(game, cand.id);
      return cand;
    }
  }
  return CHARACTERS[0];
}

export function getCharacterPassiveLevel(game, charId) {
  const raw = Number(game?.save?.village?.charUpgrades?.[charId] || 0);
  return Math.max(0, Math.min(CHARACTER_PASSIVE_UPGRADE_COSTS.length, Math.floor(raw)));
}

export function recruitCharacterWithCoins(game, charId) {
  if (!game?.save || !charId) return false;
  if (isCharacterUnlocked(game, charId)) return true;
  const cost = CHARACTER_RECRUIT_COSTS[charId];
  if (!cost) return false;
  if ((game.save.coins || 0) < cost) return false;
  game.save.coins -= cost;
  if (!game.save.unlocks) game.save.unlocks = { abilities: [], characters: ['green'] };
  if (!Array.isArray(game.save.unlocks.characters)) game.save.unlocks.characters = ['green'];
  if (!game.save.unlocks.characters.includes(charId)) {
    game.save.unlocks.characters.push(charId);
  }
  game.saveSystem?.persist();
  game.audio?.playPickup(true);
  return true;
}

export function getCharacterPassiveCost(game, charId) {
  const cur = getCharacterPassiveLevel(game, charId);
  if (cur >= CHARACTER_PASSIVE_UPGRADE_COSTS.length) return 0;
  const base = CHARACTER_PASSIVE_UPGRADE_COSTS[cur];
  const dojoLv3 = Number(game?.save?.village?.buildings?.dojo || 1) >= 3;
  return dojoLv3 ? Math.round(base * DOJO_PASSIVE_CFG.DOJO_LV3_DISCOUNT) : base;
}

export function upgradeCharacterPassive(game, charId) {
  if (!game?.save || !charId) return false;
  if (!isCharacterUnlocked(game, charId)) return false;
  if (!game.save.village) game.save.village = {};
  if (!game.save.village.charUpgrades) game.save.village.charUpgrades = {};
  const cur = getCharacterPassiveLevel(game, charId);
  if (cur >= CHARACTER_PASSIVE_UPGRADE_COSTS.length) return false;
  const cost = getCharacterPassiveCost(game, charId);
  if ((game.save.coins || 0) < cost) return false;
  game.save.coins -= cost;
  game.save.village.charUpgrades[charId] = cur + 1;
  game.saveSystem?.persist();
  game.audio?.playPickup(true);
  return true;
}

export function applyCharacterStatsToPlayer(game) {
  const ch = getSelectedCharacter(game);
  const p = game.player;
  if (!p) return ch;
  const uLvl = getCharacterPassiveLevel(game, ch.id);
  const hpBonus = uLvl >= 2 ? 30 : uLvl >= 1 ? 15 : 0;
  p.characterId = ch.id;
  p.charPassiveLevel = uLvl;
  p.maxHp = ch.maxHp + hpBonus;
  p.hp = p.maxHp;
  p.gliding = false;
  p.extraJumpMult = (ch.id === 'tree' && uLvl >= 2) ? 1.06 : 1.0;
  p.pickupAmmoMult = (ch.id === 'green' && uLvl >= 1) ? DOJO_PASSIVE_CFG.GREEN_LV1_AMMO_MULT : 1.0;
  p.grenadeDmgMult = (ch.id === 'green' && uLvl >= 2) ? DOJO_PASSIVE_CFG.GREEN_LV2_GRENADE_MULT : 1.0;
  p.tongueCdMult = (ch.id === 'bull' && uLvl >= 1) ? DOJO_PASSIVE_CFG.BULL_LV1_TONGUE_CD_MULT : 1.0;
  p.spitDmgMult = (ch.id === 'bull' && uLvl >= 2) ? DOJO_PASSIVE_CFG.BULL_LV2_SPIT_MULT : 1.0;
  p.wallKickBoostTimer = 0;

  if (ch.id === 'green' && uLvl >= 2) {
    p.bombs = (p.bombs || 0) + DOJO_PASSIVE_CFG.GREEN_LV2_START_BOMBS;
  }
  if (ch.id === 'bull') {
    let bullShield = uLvl >= 2 ? DOJO_PASSIVE_CFG.BULL_LV2_SHIELD : uLvl >= 1 ? DOJO_PASSIVE_CFG.BULL_LV1_SHIELD : 0;
    if (getHpTierId(game) === 'arcade') bullShield += DOJO_PASSIVE_CFG.BULL_ARCADE_SHIELD;
    if (bullShield > 0) p.shield = Math.min(80, (p.shield || 0) + bullShield);
  }
  return ch;
}

export function applyPoisonToEnemy(game, enemy) {
  const ch = getSelectedCharacter(game);
  if (!ch.poisonTongue || !enemy) return false;
  enemy.poisonTimer = CHAR_POISON_CFG.DURATION;
  enemy.poisonTick = 0.5;
  const popY = enemy === game.boss ? enemy.y - 160 : enemy.y - (enemy.h || 60);
  game.particles.addPopup(enemy.x, popY, '剧毒!', '#d45cff', 0.95);
  return true;
}

export function updateCharacterEffects(game, dt) {
  const ch = getSelectedCharacter(game);
  const p = game.player;
  if (!p) return;

  // Tree Frog gliding while holding Jump in mid-air falling
  if (ch.canGlide && !p.onGround && !p.inSlug && !p.swinging && game.input.jumpHeld && p.vy > CHAR_POISON_CFG.GLIDE_MAX_VY) {
    p.vy = CHAR_POISON_CFG.GLIDE_MAX_VY;
    p.gliding = true;
  } else {
    p.gliding = false;
  }

  if (p.wallKickBoostTimer > 0) p.wallKickBoostTimer = Math.max(0, p.wallKickBoostTimer - dt);

  // Poison Dart Frog DoT tick on enemies
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.poisonTimer > 0) {
      e.poisonTimer = Math.max(0, e.poisonTimer - dt);
      e.poisonTick = (e.poisonTick || 0.5) - dt;
      if (e.poisonTick <= 0) {
        e.poisonTick = 0.5;
        const rLvl = ch.id === 'red' ? getCharacterPassiveLevel(game, 'red') : 0;
        const poisonMult = rLvl >= 2 ? CHAR_POISON_CFG.LV2_DPS_MULT : rLvl >= 1 ? CHAR_POISON_CFG.LV1_DPS_MULT : 1.0;
        const wasAlive = e.hp > 0;
        game.particles.spawnHitSparks(e.x, e.y - (e.h || 50) * 0.5, '#c855ff', 3);
        game._damageEnemy(e, CHAR_POISON_CFG.DPS * poisonMult * 0.5, 0, false, 'poison');
        if (wasAlive && e.hp <= 0 && rLvl >= 2) {
          if (game.abilities) game.abilities.croakEnergy = Math.min(100, (game.abilities.croakEnergy || 0) + CHAR_POISON_CFG.LV2_KILL_CROAK);
          game.spawnTadpoleCoins?.(e.x, e.y - 36, 1, 5);
        }
      }
    }
  }

  // W2-M3: Poison Dart Frog DoT tick on Boss
  const b = game.boss;
  if (b && b.active && !b.dead && b.poisonTimer > 0) {
    b.poisonTimer = Math.max(0, b.poisonTimer - dt);
    b.poisonTick = (b.poisonTick || 0.5) - dt;
    if (b.poisonTick <= 0) {
      b.poisonTick = 0.5;
      const rLvl = ch.id === 'red' ? getCharacterPassiveLevel(game, 'red') : 0;
      const poisonMult = rLvl >= 2 ? CHAR_POISON_CFG.LV2_DPS_MULT : rLvl >= 1 ? CHAR_POISON_CFG.LV1_DPS_MULT : 1.0;
      const tickDmg = CHAR_POISON_CFG.DPS * poisonMult * 0.5;
      game.particles.spawnHitSparks(b.x, b.y - 110, '#c855ff', 5);
      game.particles.addPopup(b.x, b.y - 150, `毒 -${tickDmg.toFixed(1)}`, '#d45cff', 0.85);
      game._damageBoss(tickDmg, b.x, b.y - 110, { isPoisonTick: true });
    }
  }
}

const BASE_POSE_SUFFIX = {
  frogIdle: 'Idle',
  frogRun1: 'Run1',
  frogRun2: 'Run2',
  frogRun3: 'Run3',
  frogJump: 'Jump',
  frogCrouch: 'Crouch',
  frogThrow: 'Throw',
  frogVictory: 'Victory',
};

export function resolveCharacterSpriteKey(game, baseKey) {
  const ch = getSelectedCharacter(game);
  if (ch.id === 'green') return baseKey;
  const suffix = BASE_POSE_SUFFIX[baseKey];
  if (suffix) {
    const candidate = `${ch.spritePrefix}${suffix}`;
    if (game.assets?.images?.[candidate]) return candidate;
  }
  return baseKey;
}
