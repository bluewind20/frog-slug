// T13: Playable Characters System (4 Commando Frogs: green, red, bull, tree)
// - green: Classic Frog Commando (balanced: 100 HP, 1.0x jump)
// - red:   Poison Dart Frog Xiaohong (toxic tongue DoT 3 DPS x 4s, maxHp -30% = 70)
// - bull:  Heavy Bullfrog Biggie (generous bullet swallow radius x1.6 & 6s mouth hold, jump x0.82, maxHp 125)
// - tree:  Tree Frog Feifei (hold Jump mid-air to glide vy <= 130, infinite wall cling duration)

import { CHARACTER_RECRUIT_COSTS, CHARACTER_PASSIVE_UPGRADE_COSTS } from './economy.js';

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
    jumpMult: 0.82,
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
  DPS: 3.0,
  DURATION: 4.0,
  GLIDE_MAX_VY: 130,
};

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

export function upgradeCharacterPassive(game, charId) {
  if (!game?.save || !charId) return false;
  if (!isCharacterUnlocked(game, charId)) return false;
  if (!game.save.village) game.save.village = {};
  if (!game.save.village.charUpgrades) game.save.village.charUpgrades = {};
  const cur = getCharacterPassiveLevel(game, charId);
  if (cur >= CHARACTER_PASSIVE_UPGRADE_COSTS.length) return false;
  const cost = CHARACTER_PASSIVE_UPGRADE_COSTS[cur];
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
  if (uLvl >= 2) {
    if (ch.id === 'green') p.bombs = (p.bombs || 0) + 2;
    else if (ch.id === 'bull') p.shield = Math.max(p.shield || 0, 20);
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

  // Poison Dart Frog DoT tick on enemies
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i];
    if (e.poisonTimer > 0) {
      e.poisonTimer = Math.max(0, e.poisonTimer - dt);
      e.poisonTick = (e.poisonTick || 0.5) - dt;
      if (e.poisonTick <= 0) {
        e.poisonTick = 0.5;
        const poisonMult = (ch.id === 'red' && getCharacterPassiveLevel(game, 'red') >= 2) ? 1.3 : 1.0;
        game.particles.spawnHitSparks(e.x, e.y - (e.h || 50) * 0.5, '#c855ff', 3);
        game._damageEnemy(e, CHAR_POISON_CFG.DPS * poisonMult * 0.5, 0, false);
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
      const poisonMult = (ch.id === 'red' && getCharacterPassiveLevel(game, 'red') >= 2) ? 1.3 : 1.0;
      const tickDmg = CHAR_POISON_CFG.DPS * poisonMult * 0.5;
      game.particles.spawnHitSparks(b.x, b.y - 110, '#c855ff', 5);
      game.particles.addPopup(b.x, b.y - 150, `毒 -${tickDmg.toFixed(1)}`, '#d45cff', 0.85);
      game._damageBoss(tickDmg, b.x, b.y - 110);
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
