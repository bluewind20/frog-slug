// T9: Frog Village Base (1.5-screen scrollable hub between Title and Stage Select)
// - 6 Buildings x 3 Levels (1=ruin, 2=repaired by totalPowsRescued, 3=upgraded with coins)
// - Ruin bg (0~2 repaired) -> Rebuilt bg (>=3 repaired)
// - Smith (weapon upgrades +30%/+60% ammo), Tailor (6 bandanas / 4 hats / 3 vehicle paints),
//   Dojo (unlock T11 frog abilities), Supply (startBuff shield/weapon), Radio (Daily Challenge preview),
//   Guard Post (spared >= 5 surrendered goat guard easter egg!)

import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from '../constants.js';
import { isTouchFont } from '../render/fontScale.js';
import { STAGES } from '../level.js';
import { FROG_ABILITIES_CFG } from './frogAbilities.js';
import {
  WEAPON_UPGRADE_COSTS,
  MAX_WEAPON_UPGRADE_LVL,
  WEAPON_LV3_SPECIALS,
  KILL_VFX_STYLES,
  isKillVfxOwned,
  getRadioDailyCoinMult,
  CHARACTER_RECRUIT_COSTS,
  CHARACTER_PASSIVE_UPGRADE_COSTS,
} from './economy.js';
import {
  CHARACTERS,
  getSelectedCharacter,
  resolveCharacterSpriteKey,
  isCharacterUnlocked,
  recruitCharacterWithCoins,
  upgradeCharacterPassive,
  getCharacterPassiveLevel,
  getCharacterPassiveCost,
} from './characters.js';
import { getDailyChallengeConfig } from './modes.js';

export { WEAPON_UPGRADE_COSTS, MAX_WEAPON_UPGRADE_LVL };

export const VILLAGE_LV3_CFG = Object.freeze({
  SMITH_DISCOUNT: 0.85,          // 铁匠铺 Lv.3 武器改装 85 折
  TAILOR_DISCOUNT: 0.80,         // 裁缝铺 Lv.3 击杀特效 8 折
  DOJO_DISCOUNT: 0.85,           // 训练场 Lv.3 角色特训 85 折
  SUPPLY_SHIELD: 80,             // 补给站 Lv.3 开局护盾 80（原 60）
  SUPPLY_BONUS_BOMBS: 2,         // 补给站 Lv.3 任意出击补给额外 +2 手雷
});

export const VILLAGE_LV3_BONUSES = Object.freeze({
  smith: 'Lv.3 实效：武器改装 85 折 + 拾取同类枪叠加 +50% 弹药',
  tailor: 'Lv.3 实效：击杀特效 8 折 + 装备特效每 10 连杀额外掉 15 币',
  dojo: 'Lv.3 实效：角色特训 85 折 + 呱鸣充能效率 +20%',
  supply: 'Lv.3 实效：开局护盾 80 + 出击补给额外附带 +2 手雷（仅战役/每日）',
  radio: 'Lv.3 实效：每日挑战赏金倍率提升至 1.50×',
  guard: 'Lv.3 实效：宽恕投降山羊额外掉 25 币并回 1 心（满血转 +30 护盾）',
});

export const VILLAGE_WIDTH = Math.round(VIEW_WIDTH * 1.5); // 1440px (1.5 screens)

export const VILLAGE_BUILDINGS = [
  {
    id: 'smith',
    name: '铁匠铺',
    desc: '武器改装：提升弹量与特效',
    x: 200,
    repairPows: 4,
    upgradeCost: 260,
    spritePrefix: 'villageSmith',
  },
  {
    id: 'tailor',
    name: '裁缝铺',
    desc: '外观定制：头巾/帽子/蛙甲涂装',
    x: 420,
    repairPows: 6,
    upgradeCost: 220,
    spritePrefix: 'villageTailor',
  },
  {
    id: 'dojo',
    name: '训练场',
    desc: '青蛙身体能力特训解锁',
    x: 640,
    repairPows: 8,
    upgradeCost: 240,
    spritePrefix: 'villageDojo',
  },
  {
    id: 'supply',
    name: '补给站',
    desc: '出击开局自带护盾或武器',
    x: 860,
    repairPows: 10,
    upgradeCost: 220,
    spritePrefix: 'villageSupply',
  },
  {
    id: 'radio',
    name: '广播站',
    desc: '每日挑战信号塔：今日种子、历史最佳与赏金倍率',
    x: 1080,
    repairPows: 15,
    upgradeCost: 200,
    spritePrefix: 'villageRadio',
  },
  {
    id: 'guard',
    name: '门卫亭',
    desc: '蛙村哨岗（宽恕 5 只山羊触发彩蛋）',
    x: 1290,
    repairPows: 12,
    upgradeCost: 180,
    spritePrefix: 'villageGuard',
  },
];

export const WEAPON_LIST = ['H', 'S', 'R', 'L', 'F', 'C', 'G'];
export const BANDANA_COLORS = [
  { id: 'red', label: '烈焰红', hex: '#ff3b3b' },
  { id: 'blue', label: '深海蓝', hex: '#3ba6ff' },
  { id: 'gold', label: '荣耀金', hex: '#ffd84d' },
  { id: 'purple', label: '晶脉紫', hex: '#c06bff' },
  { id: 'cyan', label: '霓虹青', hex: '#42fff0' },
  { id: 'pink', label: '樱花粉', hex: '#ff7ad9' },
];
export const HAT_STYLES = [
  { id: 'none', label: '无帽' },
  { id: 'helmet', label: '钢盔' },
  { id: 'beret', label: '贝雷帽' },
  { id: 'crown', label: '蛙王冠' },
];
export const VEHICLE_PAINTS = [
  { id: 'olive', label: '经典军绿', filter: 'none' },
  { id: 'crimson', label: '赤焰涂装', filter: 'hue-rotate(-75deg) saturate(1.4)' },
  { id: 'cyber', label: '星际霓虹', filter: 'hue-rotate(120deg) saturate(1.5)' },
];
export const ABILITY_LABELS = {
  charge_jump: { name: '蓄力大跳/砸地', cost: 120 },
  wall_cling: { name: '贴墙蹬跳', cost: 120 },
  water_master: { name: '水中主场', cost: 120 },
  sonic_croak: { name: '鸣囊呱鸣', cost: 150 },
  camouflage: { name: '变色伪装', cost: 150 },
};
export const SUPPLY_BUFFS = [
  { id: 'shield', name: '开局能量护盾', cost: 100 },
  { id: 'weapon_H', name: '开局蝌蚪连珠炮', cost: 100 },
  { id: 'weapon_L', name: '开局萤光束', cost: 120 },
];

export function getBuildingLevel(save, buildingId) {
  const def = VILLAGE_BUILDINGS.find((b) => b.id === buildingId);
  if (!def) return 1;
  const savedLvl = Number(save?.village?.buildings?.[buildingId] || 1);
  if (savedLvl >= 3) return 3;
  const rescued = Number(save?.stats?.totalPowsRescued || 0);
  const spared = Number(save?.stats?.spared || 0);
  const isRepaired = rescued >= def.repairPows || (buildingId === 'guard' && spared >= 5);
  return Math.max(savedLvl, isRepaired ? 2 : 1);
}

export function getRepairedCount(save) {
  let count = 0;
  for (const b of VILLAGE_BUILDINGS) {
    if (getBuildingLevel(save, b.id) >= 2) count += 1;
  }
  return count;
}

export function getVillageBgKey(save) {
  return getRepairedCount(save) >= 3 ? 'bgVillageRebuiltFar' : 'bgVillageRuinFar';
}

export function createVillageState(game) {
  const v = {
    frogX: 160,
    frogY: GROUND_Y,
    frogVx: 0,
    frogVy: 0,
    frogFacing: 1,
    frogOnGround: true,
    runTimer: 0,
    camX: 0,
    nearBuilding: null,
    activeModal: null, // null | buildingId
    modalMsg: '',
    modalMsgTimer: 0,
    getBuildingLevel(id) {
      return getBuildingLevel(game.save, id);
    },
    getRepairedCount() {
      return getRepairedCount(game.save);
    },
    getBgKey() {
      return getVillageBgKey(game.save);
    },
    get hasGoatGuard() {
      return Number(game.save?.stats?.spared || 0) >= 5;
    },
    upgradeBuilding(id) {
      const def = VILLAGE_BUILDINGS.find((b) => b.id === id);
      if (!def) return false;
      const cur = getBuildingLevel(game.save, id);
      if (cur < 2 || cur >= 3) return false;
      if ((game.save.coins || 0) < def.upgradeCost) {
        v.modalMsg = `蝌蚪币不足（需 ${def.upgradeCost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      game.save.coins -= def.upgradeCost;
      if (!game.save.village.buildings) game.save.village.buildings = {};
      game.save.village.buildings[id] = 3;
      game.saveSystem.persist();
      game.audio.playPickup(true);
      v.modalMsg = `${def.name}已升级至 Lv.3!`;
      v.modalMsgTimer = 2.0;
      return true;
    },
    upgradeWeapon(wKey) {
      if (getBuildingLevel(game.save, 'smith') < 2) {
        v.modalMsg = '铁匠铺尚未修好！';
        v.modalMsgTimer = 2.0;
        return false;
      }
      if (!game.save.village.weaponUpgrades) game.save.village.weaponUpgrades = {};
      const cur = Number(game.save.village.weaponUpgrades[wKey] || 0);
      if (cur >= MAX_WEAPON_UPGRADE_LVL) {
        v.modalMsg = `${wKey} 武器已满级！`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      const baseCost = WEAPON_UPGRADE_COSTS[cur];
      const cost = getBuildingLevel(game.save, 'smith') >= 3
        ? Math.round(baseCost * VILLAGE_LV3_CFG.SMITH_DISCOUNT)
        : baseCost;
      if ((game.save.coins || 0) < cost) {
        v.modalMsg = `蝌蚪币不足（需 ${cost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      game.save.coins -= cost;
      const nextLvl = cur + 1;
      game.save.village.weaponUpgrades[wKey] = nextLvl;
      game.saveSystem.persist();
      game.audio.playPickup(true);
      const bonusDesc = nextLvl === 1
        ? '弹量+30%'
        : nextLvl === 2
          ? '弹量+60% / 射程弹速+25%'
          : (WEAPON_LV3_SPECIALS[wKey]?.label || '满级特效');
      v.modalMsg = `${wKey} 武器改装至 Lv.${nextLvl}（${bonusDesc}）`;
      v.modalMsgTimer = 2.4;
      return true;
    },
    buyOrEquipKillVfx(styleId) {
      if (getBuildingLevel(game.save, 'tailor') < 2) return false;
      const style = KILL_VFX_STYLES.find((s) => s.id === styleId);
      if (!style) return false;
      if (!game.save.village.cosmetics) game.save.village.cosmetics = {};
      if (!Array.isArray(game.save.village.ownedCosmetics)) game.save.village.ownedCosmetics = [];
      if (isKillVfxOwned(game.save, styleId)) {
        game.save.village.cosmetics.killVfx = styleId;
        game.saveSystem.persist();
        game.audio.playStageSelect();
        v.modalMsg = `已装备击杀特效：${style.label}`;
        v.modalMsgTimer = 1.8;
        return true;
      }
      const styleCost = getBuildingLevel(game.save, 'tailor') >= 3
        ? Math.round(style.cost * VILLAGE_LV3_CFG.TAILOR_DISCOUNT)
        : style.cost;
      if ((game.save.coins || 0) < styleCost) {
        v.modalMsg = `蝌蚪币不足（需 ${styleCost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      game.save.coins -= styleCost;
      game.save.village.ownedCosmetics.push(styleId);
      game.save.village.cosmetics.killVfx = styleId;
      game.saveSystem.persist();
      game.audio.playPickup(true);
      v.modalMsg = `已购入并装备：${style.label}！`;
      v.modalMsgTimer = 2.2;
      return true;
    },
    recruitCharacter(charId) {
      const ch = CHARACTERS.find((c) => c.id === charId);
      if (!ch) return false;
      if (isCharacterUnlocked(game, charId)) {
        v.modalMsg = `${ch.short} 已解锁！`;
        v.modalMsgTimer = 1.6;
        return true;
      }
      const cost = CHARACTER_RECRUIT_COSTS[charId];
      if (!recruitCharacterWithCoins(game, charId)) {
        v.modalMsg = `蝌蚪币不足（招募需 ${cost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      v.modalMsg = `已提前招募主角：${ch.name}！`;
      v.modalMsgTimer = 2.2;
      return true;
    },
    upgradeCharacter(charId) {
      const ch = CHARACTERS.find((c) => c.id === charId);
      if (!ch || !isCharacterUnlocked(game, charId)) return false;
      const cur = getCharacterPassiveLevel(game, charId);
      if (cur >= CHARACTER_PASSIVE_UPGRADE_COSTS.length) {
        v.modalMsg = `${ch.short} 被动特训已满级！`;
        v.modalMsgTimer = 1.8;
        return false;
      }
      const cost = getCharacterPassiveCost(game, charId);
      if (!upgradeCharacterPassive(game, charId)) {
        v.modalMsg = `蝌蚪币不足（特训需 ${cost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      v.modalMsg = `${ch.short} 被动特训升至 Lv.${cur + 1}！`;
      v.modalMsgTimer = 2.2;
      return true;
    },
    setCosmetic(slot, value) {
      if (getBuildingLevel(game.save, 'tailor') < 2) return false;
      if (!game.save.village.cosmetics) game.save.village.cosmetics = {};
      game.save.village.cosmetics[slot] = value;
      game.saveSystem.persist();
      game.audio.playStageSelect();
      v.modalMsg = `外观已更新！`;
      v.modalMsgTimer = 1.6;
      return true;
    },
    unlockAbility(abilityId) {
      if (getBuildingLevel(game.save, 'dojo') < 2) return false;
      const info = ABILITY_LABELS[abilityId];
      if (!info) return false;
      if (!Array.isArray(game.save.unlocks.abilities)) game.save.unlocks.abilities = [];
      if (game.save.unlocks.abilities.includes(abilityId)) return true;
      if ((game.save.coins || 0) < info.cost) {
        v.modalMsg = `蝌蚪币不足（需 ${info.cost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      game.save.coins -= info.cost;
      game.save.unlocks.abilities.push(abilityId);
      game.saveSystem.persist();
      game.audio.playPickup(true);
      v.modalMsg = `学会能力：${info.name}！`;
      v.modalMsgTimer = 2.0;
      return true;
    },
    buyStartBuff(buffId) {
      if (getBuildingLevel(game.save, 'supply') < 2) return false;
      const info = SUPPLY_BUFFS.find((b) => b.id === buffId);
      if (!info) return false;
      if (!Array.isArray(game.save.village.ownedStartBuffs)) {
        game.save.village.ownedStartBuffs = [];
        if (game.save.village.startBuff) game.save.village.ownedStartBuffs.push(game.save.village.startBuff);
      }
      if (game.save.village.ownedStartBuffs.includes(buffId)) {
        game.save.village.startBuff = buffId;
        game.saveSystem.persist();
        game.audio.playStageSelect();
        v.modalMsg = `已装备出击补给：${info.name}（永久解锁免费切换）`;
        v.modalMsgTimer = 2.0;
        return true;
      }
      if ((game.save.coins || 0) < info.cost) {
        v.modalMsg = `蝌蚪币不足（需 ${info.cost}）`;
        v.modalMsgTimer = 2.0;
        return false;
      }
      game.save.coins -= info.cost;
      game.save.village.ownedStartBuffs.push(buffId);
      game.save.village.startBuff = buffId;
      game.saveSystem.persist();
      game.audio.playPickup(true);
      v.modalMsg = `已解锁并装备出击补给：${info.name}！`;
      v.modalMsgTimer = 2.0;
      return true;
    },
  };
  return v;
}

export function updateVillage(game, dt) {
  const v = game.village;
  if (!v) return;

  if (v.modalMsgTimer > 0) v.modalMsgTimer = Math.max(0, v.modalMsgTimer - dt);

  // ESC / Pause closes modal or exits village back to stage select
  if (game.input.pausePressed) {
    if (v.activeModal) {
      v.activeModal = null;
      return;
    }
    game.returnToTitle();
    return;
  }

  // Click handling inside active modal
  if (v.activeModal) {
    if (game.input.mouseJustLeft) {
      const mx = game.input.clickCanvasX;
      const my = game.input.clickCanvasY;
      // Close button (top-right of modal box)
      if (mx >= 720 && mx <= 795 && my >= 96 && my <= 128) {
        v.activeModal = null;
        return;
      }
      _handleModalClick(game, v, mx, my);
    }
    // Digit shortcuts 1..7 inside smith/dojo/supply modals
    const d = game.input.digitPressed;
    if (d >= 1) {
      if (v.activeModal === 'smith' && d <= WEAPON_LIST.length) {
        v.upgradeWeapon(WEAPON_LIST[d - 1]);
      } else if (v.activeModal === 'dojo' && d <= FROG_ABILITIES_CFG.ALL_IDS.length) {
        v.unlockAbility(FROG_ABILITIES_CFG.ALL_IDS[d - 1]);
      } else if (v.activeModal === 'supply' && d <= SUPPLY_BUFFS.length) {
        v.buyStartBuff(SUPPLY_BUFFS[d - 1].id);
      }
    }
    return;
  }

  // Movement in 1.5-screen village hub
  const dir = (game.input.right ? 1 : 0) - (game.input.left ? 1 : 0);
  if (dir !== 0) {
    v.frogFacing = dir;
    v.frogVx = dir * 280;
    v.runTimer += dt * 11;
  } else {
    v.frogVx = 0;
  }
  if (game.input.jumpPressed && v.frogOnGround) {
    v.frogVy = -540;
    v.frogOnGround = false;
    game.audio.playJump(false);
  }
  v.frogVy += 1520 * dt;
  v.frogX = Math.max(48, Math.min(VILLAGE_WIDTH - 48, v.frogX + v.frogVx * dt));
  v.frogY += v.frogVy * dt;
  if (v.frogY >= GROUND_Y) {
    v.frogY = GROUND_Y;
    v.frogVy = 0;
    v.frogOnGround = true;
  }

  // Smooth camera follow across 1440px hub
  const targetCam = Math.max(0, Math.min(VILLAGE_WIDTH - VIEW_WIDTH, v.frogX - VIEW_WIDTH * 0.42));
  v.camX += (targetCam - v.camX) * Math.min(1, dt * 8);

  // Find nearest building
  v.nearBuilding = null;
  let bestDist = 92;
  for (const b of VILLAGE_BUILDINGS) {
    const dist = Math.abs(v.frogX - b.x);
    if (dist < bestDist) {
      bestDist = dist;
      v.nearBuilding = b;
    }
  }

  // Interact with building via Enter / W / Up / Click
  if ((game.input.startPressed || game.input.up) && v.nearBuilding) {
    v.activeModal = v.nearBuilding.id;
    game.audio.playStageSelect();
    return;
  }

  // Click top-right "出击选关" button or directly click a building
  if (game.input.mouseJustLeft) {
    const mx = game.input.clickCanvasX;
    const my = game.input.clickCanvasY;
    if (mx >= VIEW_WIDTH - 172 && mx <= VIEW_WIDTH - 16 && my >= 14 && my <= 48) {
      game.returnToTitle();
      return;
    }
    const worldClickX = mx + v.camX;
    for (const b of VILLAGE_BUILDINGS) {
      if (Math.abs(worldClickX - b.x) < 76 && my >= 240 && my <= GROUND_Y + 10) {
        v.activeModal = b.id;
        game.audio.playStageSelect();
        return;
      }
    }
  }
}

function _handleModalClick(game, v, mx, my) {
  const id = v.activeModal;
  const lvl = getBuildingLevel(game.save, id);

  // Building Lv2 -> Lv3 upgrade button
  if (lvl === 2 && mx >= 490 && mx <= 690 && my >= 96 && my <= 128) {
    v.upgradeBuilding(id);
    return;
  }

  if (id === 'smith' && lvl >= 2) {
    for (let i = 0; i < WEAPON_LIST.length; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = 190 + col * 150;
      const by = 188 + row * 98;
      if (mx >= bx && mx <= bx + 136 && my >= by && my <= by + 82) {
        v.upgradeWeapon(WEAPON_LIST[i]);
        return;
      }
    }
  } else if (id === 'tailor' && lvl >= 2) {
    // Bandanas row
    for (let i = 0; i < BANDANA_COLORS.length; i++) {
      const bx = 195 + i * 95;
      if (mx >= bx && mx <= bx + 84 && my >= 170 && my <= 204) {
        v.setCosmetic('bandana', BANDANA_COLORS[i].id);
        return;
      }
    }
    // Hats row
    for (let i = 0; i < HAT_STYLES.length; i++) {
      const bx = 195 + i * 135;
      if (mx >= bx && mx <= bx + 122 && my >= 226 && my <= 260) {
        v.setCosmetic('hat', HAT_STYLES[i].id);
        return;
      }
    }
    // Vehicle paints row
    for (let i = 0; i < VEHICLE_PAINTS.length; i++) {
      const bx = 195 + i * 180;
      if (mx >= bx && mx <= bx + 165 && my >= 282 && my <= 316) {
        v.setCosmetic('vehiclePaint', VEHICLE_PAINTS[i].id);
        return;
      }
    }
    // W2-M2: Kill VFX row (5 buttons)
    for (let i = 0; i < KILL_VFX_STYLES.length; i++) {
      const bx = 185 + i * 118;
      if (mx >= bx && mx <= bx + 112 && my >= 342 && my <= 394) {
        v.buyOrEquipKillVfx(KILL_VFX_STYLES[i].id);
        return;
      }
    }
  } else if (id === 'dojo' && lvl >= 2) {
    const ids = FROG_ABILITIES_CFG.ALL_IDS;
    for (let i = 0; i < ids.length; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = 190 + col * 195;
      const by = 172 + row * 68;
      if (mx >= bx && mx <= bx + 182 && my >= by && my <= by + 58) {
        v.unlockAbility(ids[i]);
        return;
      }
    }
    // W2-M2: Character Recruit / Passive Upgrade row
    for (let i = 0; i < CHARACTERS.length; i++) {
      const ch = CHARACTERS[i];
      const bx = 184 + i * 148;
      if (mx >= bx && mx <= bx + 140 && my >= 330 && my <= 406) {
        if (!isCharacterUnlocked(game, ch.id)) v.recruitCharacter(ch.id);
        else v.upgradeCharacter(ch.id);
        return;
      }
    }
  } else if (id === 'radio') {
    if (mx >= 330 && mx <= 630 && my >= 358 && my <= 404) {
      v.activeModal = null;
      game.startDailyChallenge();
      return;
    }
  } else if (id === 'supply' && lvl >= 2) {
    for (let i = 0; i < SUPPLY_BUFFS.length; i++) {
      const bx = 195 + i * 192;
      if (mx >= bx && mx <= bx + 178 && my >= 205 && my <= 290) {
        v.buyStartBuff(SUPPLY_BUFFS[i].id);
        return;
      }
    }
  }
}

export function renderVillage(ctx, game) {
  const v = game.village;
  if (!v) return;

  const bgKey = getVillageBgKey(game.save);
  const bgImg = game.assets?.images?.[bgKey];
  if (bgImg) {
    const parallax = -v.camX * 0.45;
    ctx.drawImage(bgImg, parallax, 0, VIEW_WIDTH * 1.35, VIEW_HEIGHT);
  } else {
    ctx.fillStyle = '#1b3526';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Village wooden boardwalk ground
  ctx.fillStyle = 'rgba(46, 32, 18, 0.85)';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#8b6336';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 8);

  // Render 6 buildings with their 3-level sprites (G7a/G7b)
  for (const b of VILLAGE_BUILDINGS) {
    const sx = b.x - v.camX;
    if (sx < -160 || sx > VIEW_WIDTH + 160) continue;
    const lvl = getBuildingLevel(game.save, b.id);
    const key = `${b.spritePrefix}${lvl}`;
    const img = game.assets?.images?.[key];
    if (img) {
      const h = 152;
      const w = (img.width / img.height) * h;
      ctx.drawImage(img, sx - w / 2, GROUND_Y - h + 6, w, h);
    }

    // Building nameplate & level tag (only when building center is inside viewport; clamped to avoid edge clipping)
    if (sx >= 24 && sx <= VIEW_WIDTH - 24) {
      const labelX = Math.max(68, Math.min(VIEW_WIDTH - 68, sx));
      const isNear = v.nearBuilding && v.nearBuilding.id === b.id;
      ctx.save();
      const stateTxt = lvl === 1 ? `废墟(救${b.repairPows}蛙)` : lvl === 2 ? '修好' : 'Lv.3';
      const labelTxt = `${b.name} · ${stateTxt}`;
      ctx.font = '700 12px "Microsoft YaHei", Consolas, sans-serif';
      // 触屏字号放大后按文字宽度加宽标签（桌面保持 128）
      const pw = isTouchFont() ? Math.max(128, Math.ceil(ctx.measureText(labelTxt).width) + 16) : 128;
      const lx = isTouchFont() ? Math.max(pw / 2 + 4, Math.min(VIEW_WIDTH - pw / 2 - 4, sx)) : labelX;
      ctx.fillStyle = isNear ? 'rgba(30, 56, 26, 0.92)' : 'rgba(12, 18, 26, 0.78)';
      ctx.strokeStyle = isNear ? '#ffd84d' : (lvl >= 2 ? '#7dff6b' : '#8894a3');
      ctx.lineWidth = isNear ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(lx - pw / 2, GROUND_Y - 182, pw, 30, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lvl >= 2 ? '#b8ff6b' : '#cccccc';
      ctx.textAlign = 'center';
      ctx.fillText(labelTxt, lx, GROUND_Y - 163);
      ctx.restore();
    }

    // Guard Post Easter Egg: surrendered goat standing guard when spared >= 5
    if (b.id === 'guard' && v.hasGoatGuard) {
      const gImg = game.assets?.images?.goatSurrender;
      if (gImg) {
        const gh = 78;
        const gw = (gImg.width / gImg.height) * gh;
        ctx.drawImage(gImg, sx + 52 - gw / 2, GROUND_Y - gh + 2, gw, gh);
      }
      ctx.save();
      ctx.fillStyle = '#fff5cc';
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('咩！站岗中！', sx + 52, GROUND_Y - 84);
      ctx.restore();
    }
  }

  // T16 / W3-M1: Dual Ending Village Finale Landmark (x = 750) rendered on foreground lawn after buildings
  const endX = 750 - v.camX;
  if (endX > -140 && endX < VIEW_WIDTH + 140) {
    if (game.save?.ending === 'peace') {
      // Peace Ending: Sister Xinxin grazing happily on frog village lawn!
      const eatImg = game.assets?.images?.goatEat;
      if (eatImg) {
        const eh = 84;
        const ew = (eatImg.width / eatImg.height) * eh;
        ctx.drawImage(eatImg, endX - ew / 2, GROUND_Y - eh + 4, ew, eh);
      }
      ctx.save();
      const crownImg = game.assets?.images?.art2_cosmetic_crown;
      if (crownImg) {
        const ch = 22;
        const cw = (crownImg.width / crownImg.height) * ch;
        ctx.drawImage(crownImg, endX - cw / 2, GROUND_Y - 98, cw, ch);
      } else {
        ctx.fillStyle = '#ffd84d';
        ctx.beginPath();
        ctx.moveTo(endX - 10, GROUND_Y - 80);
        ctx.lineTo(endX - 6, GROUND_Y - 92);
        ctx.lineTo(endX, GROUND_Y - 84);
        ctx.lineTo(endX + 6, GROUND_Y - 92);
        ctx.lineTo(endX + 10, GROUND_Y - 80);
        ctx.closePath();
        ctx.fill();
      }

      const msg = '欣欣：咩~悦悦摘的嫩草最香，以后一起走！';
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      const tw = Math.ceil(ctx.measureText(msg).width) + 22;
      const bx = Math.max(12, Math.min(VIEW_WIDTH - tw - 12, endX - tw / 2));
      const by = GROUND_Y - 124;
      ctx.fillStyle = 'rgba(14, 24, 34, 0.88)';
      ctx.strokeStyle = '#9dff7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d4ff9c';
      ctx.textAlign = 'center';
      ctx.fillText(msg, bx + tw / 2, by + 17);
      ctx.restore();
    } else if (game.save?.ending === 'victory') {
      // Victory Ending: Golden Sisters Monument (uses NB3 monument sprite when loaded)
      ctx.save();
      const monImg = game.assets?.images?.propVictoryMonument;
      if (monImg) {
        const mh = 112;
        const mw = (monImg.width / monImg.height) * mh;
        ctx.drawImage(monImg, endX - mw / 2, GROUND_Y - mh + 4, mw, mh);
      } else {
        ctx.fillStyle = '#c99b2e';
        ctx.strokeStyle = '#5c4108';
        ctx.lineWidth = 3;
        ctx.fillRect(endX - 28, GROUND_Y - 96, 56, 96);
        ctx.strokeRect(endX - 28, GROUND_Y - 96, 56, 96);
      }

      const msg = '★ 悦悦 & 欣欣 蛙村凯旋碑 ★';
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      const tw = Math.ceil(ctx.measureText(msg).width) + 22;
      const bx = Math.max(12, Math.min(VIEW_WIDTH - tw - 12, endX - tw / 2));
      const by = GROUND_Y - 130;
      ctx.fillStyle = 'rgba(20, 16, 10, 0.88)';
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe57a';
      ctx.textAlign = 'center';
      ctx.fillText(msg, bx + tw / 2, by + 17);
      ctx.restore();
    }
  }

  // Render player frog walking in village (W2-M3: respects selected character sprite & filter)
  const fsx = v.frogX - v.camX;
  const fKey = !v.frogOnGround
    ? 'frogJump'
    : Math.abs(v.frogVx) > 10
      ? ['frogRun1', 'frogRun2', 'frogRun3'][Math.floor(v.runTimer) % 3]
      : 'frogIdle';
  const resolvedKey = resolveCharacterSpriteKey(game, fKey);
  const usedCharSprite = resolvedKey !== fKey && Boolean(game.assets?.images?.[resolvedKey]);
  const fImg = game.assets?.images?.[resolvedKey] || game.assets?.images?.[fKey];
  const ch = getSelectedCharacter(game);
  if (fImg) {
    const fh = 84;
    const fw = (fImg.width / fImg.height) * fh;
    ctx.save();
    if (!usedCharSprite && ch.id === 'red') ctx.filter = 'hue-rotate(-115deg) saturate(1.5)';
    else if (!usedCharSprite && ch.id === 'bull') ctx.filter = 'hue-rotate(-45deg) saturate(0.85) brightness(0.95)';
    else if (!usedCharSprite && ch.id === 'tree') ctx.filter = 'hue-rotate(24deg) saturate(1.35)';
    ctx.translate(fsx, v.frogY);
    if (v.frogFacing < 0) ctx.scale(-1, 1);
    ctx.drawImage(fImg, -fw / 2, -fh + 4, fw, fh);
    renderFrogCosmetics(ctx, game.save, 0, -fh + 4, game.assets?.images);
    ctx.restore();
  }

  // Top Village HUD bar
  ctx.save();
  ctx.fillStyle = 'rgba(10, 18, 22, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 58);
  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 20px "Microsoft YaHei", Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`蛙村基地 (${getRepairedCount(game.save)}/6 已修好)`, 18, 36);

  // Coins & Rescued count
  const coinImg = game.assets?.images?.coinTadpole;
  if (coinImg) ctx.drawImage(coinImg, 310, 16, 26, 26);
  ctx.fillStyle = '#ffe55c';
  ctx.font = '700 16px Consolas, monospace';
  ctx.fillText(`${game.save.coins || 0} 蝌蚪币   |   已救爷爷蛙: ${game.save.stats?.totalPowsRescued || 0}`, 344, 35);

  // Exit / Stage Select button
  ctx.fillStyle = '#2d6a3e';
  ctx.strokeStyle = '#b8ff6b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(VIEW_WIDTH - 172, 14, 156, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isTouchFont() ? '返回选关' : '返回选关 (ESC)', VIEW_WIDTH - 94, 36);
  ctx.restore();

  // Bottom prompt
  if (v.nearBuilding && !v.activeModal) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(VIEW_WIDTH / 2 - 190, VIEW_HEIGHT - 36, 380, 26);
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isTouchFont() ? `点击进入【${v.nearBuilding.name}】` : `按 Enter / ↑ 或点击进入【${v.nearBuilding.name}】`, VIEW_WIDTH / 2, VIEW_HEIGHT - 18);
    ctx.restore();
  }

  if (v.activeModal) {
    _renderVillageModal(ctx, game, v);
  }
}

function _renderVillageModal(ctx, game, v) {
  const def = VILLAGE_BUILDINGS.find((b) => b.id === v.activeModal);
  if (!def) return;
  const lvl = getBuildingLevel(game.save, def.id);

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.fillStyle = '#141d26';
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(160, 82, 640, 380, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 22px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${def.name} (Lv.${lvl})`, 188, 120);

  ctx.fillStyle = lvl >= 3 ? '#9dff8c' : '#a8c2d8';
  ctx.font = '700 12px "Microsoft YaHei", sans-serif';
  ctx.fillText(lvl >= 3 ? (VILLAGE_LV3_BONUSES[def.id] || def.desc) : `${def.desc} · ${VILLAGE_LV3_BONUSES[def.id] || ''}`, 188, 146);

  // Close button
  ctx.fillStyle = '#522222';
  ctx.fillRect(720, 96, 75, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('关闭', 757, 117);

  // Building Lv2 -> Lv3 upgrade button
  if (lvl === 2) {
    ctx.fillStyle = '#2d5a2e';
    ctx.strokeStyle = '#7dff6b';
    ctx.lineWidth = 2;
    ctx.strokeRect(490, 96, 200, 32);
    ctx.fillRect(490, 96, 200, 32);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`升级建筑 Lv.3 (${def.upgradeCost}币)`, 590, 117);
  }

  if (lvl < 2 && def.id !== 'radio') {
    ctx.fillStyle = '#ff9b6b';
    ctx.font = '700 18px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`废墟状态：累计解救 ${def.repairPows} 位爷爷蛙即可自动修好！`, 480, 265);
    ctx.fillStyle = '#cccccc';
    ctx.font = '700 14px Consolas, monospace';
    ctx.fillText(`当前进度：${game.save.stats?.totalPowsRescued || 0} / ${def.repairPows}`, 480, 298);
  } else if (def.id === 'smith') {
    for (let i = 0; i < WEAPON_LIST.length; i++) {
      const w = WEAPON_LIST[i];
      const uLvl = Number(game.save.village?.weaponUpgrades?.[w] || 0);
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = 190 + col * 150;
      const by = 188 + row * 98;
      ctx.fillStyle = uLvl >= MAX_WEAPON_UPGRADE_LVL ? '#243c24' : '#1e2c3a';
      ctx.strokeStyle = uLvl >= MAX_WEAPON_UPGRADE_LVL ? '#7dff6b' : uLvl >= 1 ? '#ffd84d' : '#5b7288';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, 136, 82);
      ctx.strokeRect(bx, by, 136, 82);

      const icon = game.assets?.images?.[`iconW${w}`];
      if (icon) ctx.drawImage(icon, bx + 8, by + 10, 38, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${w} Lv.${uLvl}/3`, bx + 52, by + 26);
      ctx.fillStyle = '#ffe55c';
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      const wCost = uLvl >= MAX_WEAPON_UPGRADE_LVL
        ? 0
        : (lvl >= 3 ? Math.round(WEAPON_UPGRADE_COSTS[uLvl] * VILLAGE_LV3_CFG.SMITH_DISCOUNT) : WEAPON_UPGRADE_COSTS[uLvl]);
      ctx.fillText(uLvl >= MAX_WEAPON_UPGRADE_LVL ? '已满级' : `${wCost}币`, bx + 52, by + 46);
      const nextHint = uLvl === 0
        ? 'Lv1: 弹量+30%'
        : uLvl === 1
          ? 'Lv2: 弹量+60%/射程'
          : (WEAPON_LV3_SPECIALS[w]?.label?.slice(0, 9) || 'Lv3 专属特效');
      ctx.fillStyle = uLvl >= MAX_WEAPON_UPGRADE_LVL ? '#9dff8c' : '#a8c8e0';
      ctx.font = '400 10px "Microsoft YaHei", sans-serif';
      ctx.fillText(nextHint, bx + 8, by + 72);
    }
  } else if (def.id === 'tailor') {
    const cos = game.save.village?.cosmetics || {};
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.fillText('头巾配色:', 195, 165);
    for (let i = 0; i < BANDANA_COLORS.length; i++) {
      const c = BANDANA_COLORS[i];
      const bx = 195 + i * 95;
      ctx.fillStyle = cos.bandana === c.id ? '#36522e' : '#1e2a38';
      ctx.strokeStyle = c.hex;
      ctx.lineWidth = 2;
      ctx.fillRect(bx, 170, 84, 34);
      ctx.strokeRect(bx, 170, 84, 34);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(c.label, bx + 42, 192);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('帽子样式:', 195, 221);
    for (let i = 0; i < HAT_STYLES.length; i++) {
      const h = HAT_STYLES[i];
      const bx = 195 + i * 135;
      ctx.fillStyle = cos.hat === h.id ? '#36522e' : '#1e2a38';
      ctx.strokeStyle = '#ffd84d';
      ctx.fillRect(bx, 226, 122, 34);
      ctx.strokeRect(bx, 226, 122, 34);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(h.label, bx + 61, 248);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84d';
    ctx.fillText('蛙甲涂装:', 195, 277);
    for (let i = 0; i < VEHICLE_PAINTS.length; i++) {
      const vp = VEHICLE_PAINTS[i];
      const bx = 195 + i * 180;
      ctx.fillStyle = cos.vehiclePaint === vp.id ? '#36522e' : '#1e2a38';
      ctx.strokeStyle = '#7dff6b';
      ctx.fillRect(bx, 282, 165, 34);
      ctx.strokeRect(bx, 282, 165, 34);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(vp.label, bx + 82, 304);
    }
    // W2-M2: Kill VFX shop row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff9ae8';
    ctx.fillText('击杀特效 (蝌蚪币购入):', 185, 336);
    const eqVfx = cos.killVfx || 'default';
    for (let i = 0; i < KILL_VFX_STYLES.length; i++) {
      const st = KILL_VFX_STYLES[i];
      const owned = isKillVfxOwned(game.save, st.id);
      const eq = eqVfx === st.id;
      const bx = 185 + i * 118;
      ctx.fillStyle = eq ? '#3a2c54' : owned ? '#22343e' : '#18202c';
      ctx.strokeStyle = eq ? '#ffe94d' : st.color;
      ctx.lineWidth = eq ? 2.5 : 1.5;
      ctx.fillRect(bx, 342, 112, 52);
      ctx.strokeRect(bx, 342, 112, 52);
      ctx.fillStyle = '#fff';
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label.slice(0, 5), bx + 56, 363);
      ctx.fillStyle = eq ? '#7dff6b' : owned ? '#9be8ff' : '#ffe55c';
      const vCost = lvl >= 3 ? Math.round(st.cost * VILLAGE_LV3_CFG.TAILOR_DISCOUNT) : st.cost;
      ctx.fillText(eq ? '已装备' : owned ? '点击装备' : `${vCost}币`, bx + 56, 384);
    }
  } else if (def.id === 'dojo') {
    const ids = FROG_ABILITIES_CFG.ALL_IDS;
    const unlocked = game.save.unlocks?.abilities || [];
    for (let i = 0; i < ids.length; i++) {
      const aid = ids[i];
      const info = ABILITY_LABELS[aid];
      const has = unlocked.includes(aid);
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = 190 + col * 195;
      const by = 172 + row * 68;
      ctx.fillStyle = has ? '#214026' : '#1e2c3a';
      ctx.strokeStyle = has ? '#7dff6b' : '#5b7288';
      ctx.fillRect(bx, by, 182, 58);
      ctx.strokeRect(bx, by, 182, 58);
      ctx.fillStyle = '#fff';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.name, bx + 91, by + 25);
      ctx.fillStyle = has ? '#7dff6b' : '#ffe55c';
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      ctx.fillText(has ? '已习得' : `${info.cost} 蝌蚪币`, bx + 91, by + 46);
    }
    // W2-M2: Character Recruit & Passive Upgrade row
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd84d';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.fillText('主角提前招募 / 道场特训 (Lv.1/Lv.2 专属强化，实效生效):', 184, 322);
    for (let i = 0; i < CHARACTERS.length; i++) {
      const ch = CHARACTERS[i];
      const unlockedChar = isCharacterUnlocked(game, ch.id);
      const pLvl = getCharacterPassiveLevel(game, ch.id);
      const bx = 184 + i * 148;
      ctx.fillStyle = unlockedChar ? '#1e3038' : '#261e28';
      ctx.strokeStyle = unlockedChar ? ch.accent : '#88728a';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, 330, 140, 76);
      ctx.strokeRect(bx, 330, 140, 76);
      ctx.fillStyle = ch.accent;
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ch.short, bx + 70, 352);
      ctx.fillStyle = '#dce8f4';
      ctx.font = '700 11px Consolas, "Microsoft YaHei", sans-serif';
      if (!unlockedChar) {
        const rCost = CHARACTER_RECRUIT_COSTS[ch.id] || 0;
        ctx.fillText('未解锁', bx + 70, 372);
        ctx.fillStyle = '#ffe55c';
        ctx.fillText(`招募 ${rCost}币`, bx + 70, 394);
      } else {
        ctx.fillText(`特训 Lv.${pLvl}/2`, bx + 70, 372);
        ctx.fillStyle = pLvl >= 2 ? '#7dff6b' : '#ffe55c';
        ctx.fillText(pLvl >= 2 ? '已满级' : `强化 ${getCharacterPassiveCost(game, ch.id)}币`, bx + 70, 394);
      }
    }
  } else if (def.id === 'supply') {
    const cur = game.save.village?.startBuff;
    const ownedList = Array.isArray(game.save.village?.ownedStartBuffs) ? game.save.village.ownedStartBuffs : (cur ? [cur] : []);
    for (let i = 0; i < SUPPLY_BUFFS.length; i++) {
      const sb = SUPPLY_BUFFS[i];
      const owned = ownedList.includes(sb.id);
      const bx = 195 + i * 192;
      ctx.fillStyle = cur === sb.id ? '#24482a' : owned ? '#1d3242' : '#1e2c3a';
      ctx.strokeStyle = cur === sb.id ? '#7dff6b' : owned ? '#66f0ff' : '#ffd84d';
      ctx.fillRect(bx, 205, 178, 85);
      ctx.strokeRect(bx, 205, 178, 85);
      ctx.fillStyle = '#fff';
      ctx.font = '700 15px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sb.name, bx + 89, 240);
      ctx.fillStyle = cur === sb.id ? '#7dff6b' : owned ? '#9be8ff' : '#ffe55c';
      ctx.fillText(cur === sb.id ? '已装备' : owned ? '已解锁 · 切换' : `${sb.cost} 蝌蚪币`, bx + 89, 268);
    }
    ctx.fillStyle = '#9bb6cc';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('永久解锁后可免费切换；仅在战役/每日生效（不带入街机与 Boss 连战）', 480, 326);
  } else if (def.id === 'radio') {
    const dailyCfg = getDailyChallengeConfig(new Date());
    const stName = STAGES[dailyCfg.stageIndex]?.name || `M${dailyCfg.stageIndex + 1}`;
    const modNames = dailyCfg.modifiers.map((m) => m.name).join(' + ');
    const coinMult = getRadioDailyCoinMult(game.save);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ef0ff';
    ctx.font = '700 15px "Microsoft YaHei", Consolas, sans-serif';
    ctx.fillText(`今日日期种子: ${dailyCfg.dateKey}   |   指定战场: ${stName}`, 195, 186);
    ctx.fillStyle = '#ffe55c';
    ctx.fillText(`今日修饰符: ${modNames}`, 195, 214);
    ctx.fillStyle = '#9dff8c';
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.fillText(`当前赏金倍率: ${coinMult.toFixed(2)}×  (Lv.1: 1.0× | Lv.2 救15蛙: 1.25× | Lv.3: 1.5×)`, 195, 240);

    // Recent daily best scores (top 3 recent)
    ctx.fillStyle = '#c8d8e8';
    ctx.fillText('最近每日最佳战绩:', 195, 270);
    const bestMap = game.save?.records?.dailyBestScores || {};
    const keys = Object.keys(bestMap).sort().reverse().slice(0, 3);
    if (keys.length === 0) {
      ctx.fillStyle = '#889bb0';
      ctx.fillText('暂无每日挑战通关记录，快来拿下首胜！', 195, 296);
    } else {
      keys.forEach((dk, idx) => {
        const rec = bestMap[dk];
        ctx.fillStyle = '#e8f4ff';
        ctx.fillText(`${dk}  —  ${rec.score} 分  |  ${rec.rank}级  |  ${rec.time}s`, 205, 296 + idx * 20);
      });
    }

    // Launch Today's Daily Challenge button
    ctx.fillStyle = '#1f6458';
    ctx.strokeStyle = '#6ef2ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(330, 358, 300, 46, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶ 立即出击今日挑战', 480, 387);
  } else if (def.id === 'guard') {
    ctx.fillStyle = '#b8ff6b';
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const spared = game.save.stats?.spared || 0;
    ctx.fillText(
      spared >= 5
        ? `已宽恕 ${spared} 只投降山羊！投降山羊正在门卫亭忠诚站岗！`
        : `已宽恕 ${spared}/5 只投降山羊，满 5 只将触发山羊门卫彩蛋！`,
      480,
      260
    );
  }

  if (v.modalMsgTimer > 0 && v.modalMsg) {
    ctx.fillStyle = '#7dff6b';
    ctx.font = '700 15px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(v.modalMsg, 480, 434);
  }
  ctx.restore();
}

// Reusable Canvas overlay for Tailor cosmetics (Bandana & Hat) on player frog — shaded Metal Slug ink style
// 头饰精灵（W6-ART）：hat id -> art2 素材 key、绘制尺寸与锚点（底边相对 headY 的偏移，sprite 内容底边像素行）
const HAT_SPRITES = {
  helmet: { key: 'art2_cosmetic_crowncap', size: 44, bottom: 41, baseY: 16 },
  crown: { key: 'art2_cosmetic_crown', size: 44, bottom: 40, baseY: 15 },
  beret: { key: 'art2_cosmetic_beanie', size: 40, bottom: 48, baseY: 17 },
};

const _bandanaTintCache = Object.create(null);
function _getBandanaSprite(img, cDef) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  if (cDef.id === 'red') return img;
  if (_bandanaTintCache[cDef.id]) return _bandanaTintCache[cDef.id];
  if (typeof document === 'undefined') return img;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = cDef.hex;
  g.globalAlpha = 0.72;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.45;
  g.drawImage(img, 0, 0);
  _bandanaTintCache[cDef.id] = c;
  return c;
}

// images 可选：game.assets.images；缺图时走下方原代码画兜底
export function renderFrogCosmetics(ctx, save, headX, headY, images) {
  const cos = save?.village?.cosmetics;
  if (!cos) return;

  if (cos.bandana) {
    const cDef = BANDANA_COLORS.find((b) => b.id === cos.bandana);
    if (cDef) {
      const bImg = _getBandanaSprite(images?.art3_cosmetic_bandana, cDef);
      if (bImg) {
        ctx.save();
        ctx.drawImage(bImg, headX - 30, headY + 4, 52, 34);
        ctx.restore();
      } else {
        ctx.save();
        ctx.strokeStyle = '#1a100c';
        ctx.lineWidth = 2;
        ctx.fillStyle = cDef.hex;
        // Fluttering tied tails behind head
        ctx.beginPath();
        ctx.moveTo(headX - 16, headY + 15);
        ctx.lineTo(headX - 31, headY + 10);
        ctx.lineTo(headX - 27, headY + 17);
        ctx.lineTo(headX - 32, headY + 23);
        ctx.lineTo(headX - 16, headY + 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Main brow strap with highlight
        ctx.beginPath();
        ctx.roundRect(headX - 18, headY + 13, 35, 7, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(headX - 15, headY + 14.5, 28, 2);
        ctx.restore();
      }
    }
  }

  const spr = HAT_SPRITES[cos.hat];
  const sprImg = spr && images?.[spr.key];
  if (sprImg && sprImg.complete && sprImg.naturalWidth) {
    ctx.save();
    const k = spr.size / 48;
    ctx.drawImage(sprImg, headX - spr.size / 2, headY + spr.baseY - spr.bottom * k, spr.size, spr.size);
    ctx.restore();
  } else if (cos.hat && cos.hat !== 'none') {
    ctx.save();
    if (cos.hat === 'helmet') {
      const hg = ctx.createLinearGradient(headX - 18, headY - 4, headX + 18, headY + 14);
      hg.addColorStop(0, '#7d966c');
      hg.addColorStop(0.55, '#536947');
      hg.addColorStop(1, '#303f29');
      ctx.fillStyle = hg;
      ctx.strokeStyle = '#181f14';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(headX, headY + 14, 18, Math.PI, 0);
      ctx.lineTo(headX + 21, headY + 16);
      ctx.lineTo(headX - 21, headY + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Helmet strap band & specular shine
      ctx.fillStyle = '#3b4a33';
      ctx.fillRect(headX - 17, headY + 10, 34, 3);
      ctx.fillStyle = 'rgba(235, 255, 210, 0.45)';
      ctx.beginPath();
      ctx.ellipse(headX - 6, headY + 4, 6, 3, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (cos.hat === 'beret') {
      const bg = ctx.createLinearGradient(headX - 20, headY, headX + 18, headY + 16);
      bg.addColorStop(0, '#e8434e');
      bg.addColorStop(0.65, '#b8202f');
      bg.addColorStop(1, '#70121c');
      ctx.fillStyle = bg;
      ctx.strokeStyle = '#24080c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(headX - 2, headY + 8, 20, 9, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold tactical beret badge
      ctx.fillStyle = '#ffd84d';
      ctx.strokeStyle = '#5c3800';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(headX + 8, headY + 8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cos.hat === 'crown') {
      const cg = ctx.createLinearGradient(headX - 14, headY - 2, headX + 14, headY + 15);
      cg.addColorStop(0, '#fff29c');
      cg.addColorStop(0.5, '#ffd038');
      cg.addColorStop(1, '#c78312');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#4a2900';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(headX - 15, headY + 15);
      ctx.lineTo(headX - 16, headY + 1);
      ctx.lineTo(headX - 6, headY + 8);
      ctx.lineTo(headX, headY - 3);
      ctx.lineTo(headX + 6, headY + 8);
      ctx.lineTo(headX + 16, headY + 1);
      ctx.lineTo(headX + 15, headY + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crown ruby & emerald gems
      ctx.fillStyle = '#ff385c';
      ctx.beginPath();
      ctx.arc(headX, headY + 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4df2b8';
      ctx.beginPath();
      ctx.arc(headX - 8, headY + 11, 1.8, 0, Math.PI * 2);
      ctx.arc(headX + 8, headY + 11, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function getVehiclePaintFilter(save) {
  const paintId = save?.village?.cosmetics?.vehiclePaint;
  const found = VEHICLE_PAINTS.find((vp) => vp.id === paintId);
  return found ? found.filter : 'none';
}
