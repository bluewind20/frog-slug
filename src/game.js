// Core FROG SLUG (蛙弹头) 8-Mission Metal Slug-inspired Arcade Action Engine

import { ParticleSystem } from './particles.js';
import { initSetPieces, updateSetPieces, logEvent } from './systems/setPieces.js';
import { initIdleSkits, updateIdleSkits, skitExplosion, interruptSkit } from './systems/idleSkits.js';
import { initRoutes, updateRoutes, describeRoute } from './systems/routes.js';
import { initHiddenZones, updateHiddenZones, getZoneIsolation, describeZone } from './systems/hiddenZones.js';
import { hydrateProp, hydratePow } from './systems/entityInit.js';
import { STAGES, createStageData, pickWeightedWeapon, WORLD_WIDTH, VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from './level.js';
import { getHpTierId, getPlayerHearts, heartUnit, healPlayer } from './systems/hpTier.js';
import { vehicleDef, vehicleBodyScale, isFreeFlight, vehicleHurtChip, initVehicleRam, tryVehicleRam, updateVehicleRam, scheduleVehicleSupply, vehicleJumpOverride, onVehicleLand, vehicleSpeedOverride, isSkimming, applySkimPin, updateStriderTail, fireStriderSplash, updateBeetle, updateDragonflyDive, updateJetAfterburner, isBurrowed, WALL_KINDS, HOP_CHARGE_MOVE_MULT } from './systems/vehicles.js';
import { getStageCardRects, getTitleRects } from './hud.js';
import { renderGameWorld } from './render/worldRenderer.js';
import { createTongueState, updateTongue } from './systems/tongue.js';
import { enterForm, exitForm, updateForm, getFormMoveMult, formBlocksJump, formBlocksGrenade, fireFormWeapon, applyFormDamage, fireCdMult, describeForm, initFormSources, FORM_CFG } from './systems/frogForms.js';
import { updateGoatBrain, onEnemyKilledGoatBrain, GOAT_CFG } from './systems/goatBrain.js';
import {
  createJuiceState,
  applyWeaponJuice,
  triggerBossIntroZoom,
  pickGrandpaQuote,
  updateJuice,
  HITSTOP_TIERS,
  tryMicroHitstop,
} from './systems/juice.js';
import {
  tryWeaponFusion,
  fireFusionWeapon,
  updateFusionEffects,
  spawnFireZone,
  splitHiveRocket,
  applyRailShock,
  applySlimeSlow,
  grantSlimeCoating,
  getUpgradedBaseAmmo,
  isFusionWeapon,
  computeFusionAmmo,
  getFusionPartnerWeapons,
  FUSION_WEAPONS,
  FUSION_CONSTANTS,
  SLIME_CFG,
} from './systems/fusion.js';
import {
  getDifficultyProfile,
  getHardModeExtraSpawns,
  isHardModeActive,
  isHardModeUnlocked,
  setDifficulty,
  toggleDifficulty,
} from './systems/difficulty.js';
import {
  getWeaponUpgradeSpec,
  getEquippedKillVfx,
  spawnTadpoleCoins,
  collectTadpoleCoin,
  playKillVfx,
} from './systems/economy.js';
import {
  createFrogAbilitiesState,
  updateFrogAbilitiesPreMove,
  applyChargeJumpPower,
  updateFrogAbilitiesPostMove,
  addCroakEnergy,
  hasAbility,
  breakCamouflageForAmbush,
  FROG_ABILITIES_CFG,
} from './systems/frogAbilities.js';
import {
  initBossController,
  damageBoss,
  updateBossMain,
  updateBossHazards,
  startBossCharge,
  startBossLaser,
  startZeppelinBombRun,
  startStalactiteQuake,
  bossFireVolley,
  bossFireSpread,
  bossFireMortar,
  bossFireSeaTorpedoes,
  bossFireHomingTorpedoes,
  bossFireRadialRing,
} from './bosses/bossController.js';
import './bosses/boss5to8.js';
import { bossHitTest, spawnBossFinaleDebris, updateBossDebris } from './bosses/bossParts.js';
import {
  initStageMechanic,
  updateStageMechanic,
  getMechanicIsolation,
  getActivePlatforms,
} from './mechanics/index.js';
import './mechanics/valley.js';
import './mechanics/desert.js';
import './mechanics/oasis.js';
import './mechanics/cave.js';
import './mechanics/ocean.js';
import './mechanics/deepsea.js';
import './mechanics/sky.js';
import './mechanics/space.js';
import {
  createVillageState,
  updateVillage,
  getBuildingLevel,
  VILLAGE_LV3_CFG,
} from './systems/village.js';
import {
  getSelectedCharacter,
  cycleCharacter,
  selectCharacter,
  applyCharacterStatsToPlayer,
  applyPoisonToEnemy,
  updateCharacterEffects,
  CHAR_POISON_CFG,
  DOJO_PASSIVE_CFG,
} from './systems/characters.js';
import {
  createModeState,
  updateExtraMode,
} from './systems/modes.js';
import {
  enterMode,
  restartCurrentMode,
  exitModeToTitle,
  settleModeBossVictory,
  canUpdateCampaignHighScore,
  canAdvanceCampaignStage,
} from './systems/modeLifecycle.js';
import { createRng, normalizeSeed } from './systems/rng.js';
import {
  createCodexState,
  recordEnemyKillCodex,
  spawnStageCollectible,
  updateStageCollectible,
  updateCodexInput,
} from './systems/codex.js';
import {
  STAGE_COMICS,
  getStageIntroComicKey,
  getStageOutroComicKey,
  preloadComicCutscene,
  createNarrativeState,
  startComicCutscene,
  canOfferGrassToEmperor,
  triggerFeedGrassPeaceEnding,
  updateComicCutscene,
} from './systems/narrative.js';
import {
  initEnvNarrative,
  updateEnvNarrative,
  checkEnvScreenBulletHit,
  checkEnvScreenExplosion,
} from './systems/envNarrative.js';
import { SaveManager } from './systems/save.js';
import {
  createScoringState,
  getComboMultiplier,
  getAssistMultiplier,
  updateScoring,
  registerKill,
  refreshComboTimer,
  markSpecialChallenge,
  registerPlayerDamage,
  registerShotFired,
  registerShotHit,
  SCORING_CFG,
} from './systems/scoring.js';

const CABIN_CEIL_Y = 170; // W6-M6 S8: sky route B cabin ceiling (player feet y >= 170)
const STORAGE_KEY = 'frog_slug_high_score_v2';
const HITSTOP_SKIP_KEYS = new Set(['KeyP', 'Escape', 'KeyM', 'KeyR']);
const CRUSHABLE_ENEMY_TYPES = new Set(['rifle', 'charger', 'pyro', 'bazooka', 'shield', 'astro', 'diver']);
const MELEE_VERTICAL_AIM_CUTOFF = 0.65;      // 抬头/低头仰俯角超过此值时不触发近战舌击截胡
const MELEE_HOLD_REACH_X = 56;               // 连射/自动连射下轻武器极近身触发舌击水平距离
const ENEMY_FIRE_VIEW_PAD = 12;              // 普通敌兵允许进入射击蓄力的屏内安全边距(px)
const HEAVY_FIRE_VIEW_PAD = 20;              // 宽体敌兵(bunker/turret)右侧视野放宽边距(px)
const BUNKER_REINFORCE_VIEW_PAD = 60;        // 碉堡允许刷出增援的右侧屏外容差(px)
const MELEE_HOLD_REACH_Y = 42;               // 连射/自动连射下极近身触发舌击垂直距离
const MELEE_PROP_TAP_REACH_X = 46;           // 点射时木箱触发舌击的极近距离阈值
const HEAVY_BURST_WEAPONS = new Set(['R', 'S', 'L', 'FS', 'GR']); // 重型/爆发武器点射不被木箱抢枪口
const AIR_MOMENTUM_DRAG = 220;               // 空中顺向超速时的微弱空气阻力，保留荡索甩飞动量
const VEHICLE_BOARD_MIN_INVULN = 0.65;       // 上车保底无敌时长(秒)，不倒扣原有更长无敌帧
const VEHICLE_AUTOBOARD_RISE_VY = -80;       // 起跳上升速度快于此阈值时不自动强吸上车
const VEHICLE_HIT_MICRO_HITSTOP = 0.024;     // 载具受击微顿帧时长(秒)
const VEHICLE_DESTROY_HITSTOP = 0.045;       // 载具爆车弹射顿帧时长(秒)
const VEHICLE_DESTROY_KNOCK_VX = 140;        // 爆车弹射水平后撤脱险速度
const EMPTY_AMMO_CUE_COOLDOWN = 0.45;        // 空炮弹/空手雷提示节流间隔(秒)
const STRAFE_REAR_THREAT_RANGE = 240;        // 自瞄倒退锁定时背后此距离内有敌兵立刻解锁转身
const STRAFE_BACK_BREAK_SEC = 0.35;          // 持续按反方向超过此时长解除自瞄倒退锁定
const PLATFORM_DROP_TAP_WINDOW = 0.28;       // 桌面端双击↓穿落平台窗口(秒)
const PLATFORM_DROP_TAP_WINDOW_TOUCH = 0.36; // 触屏端双击↓穿落平台放宽窗口(秒)
const DESERT_SAND_WIND_PUSH = 68;            // 沙漠沙暴地面逆风推力(px/s)
const DESERT_SAND_WIND_HIGH_PUSH = 34;       // 沙漠沙暴高台逆风推力(px/s，地面推力减半)
const DESERT_HIGH_GROUND_OFFSET = 40;        // 距地面超过此高度视为站上高台(px)
const LOCK_EMPTY_SPAWN_LEAD_SEC = 0.45;      // 非 Boss 锁屏战场上无活敌时，最近待刷波次前移至此秒数内出场
const FLAME_PIERCE_HIT_CD = 0.18;            // 火焰穿透弹(F/FS)对同一敌人的内置命中冷却(秒)
const FLAME_ENEMY_DMG = 2.6;                 // 辣椒喷火单火球对小怪基础伤害（原 2.3）
const BOSS_DMG_MULT_F = 0.78;                // 辣椒喷火对 Boss 伤害系数（原 0.60）
const BOSS_DMG_MULT_FS = 0.68;               // 龙息霰弹对 Boss 伤害系数（原 0.52）
const BOSS_DMG_MULT_GR_MINI = 0.68;          // 蜂巢子导弹对 Boss 伤害系数（原 0.50）
const BOSS_DMG_MULT_G = 0.80;                // 蚊群追踪弹对 Boss 伤害系数（原 1.00）
const SHOTGUN_BOSS_BASE_DMG = 14;            // 芦苇散弹对 Boss 基础伤害（原 11）
const SHOTGUN_BOSS_CLOSE_DIST = 150;         // 芦苇散弹贴脸 Boss 暴击距离(px)
const SHOTGUN_BOSS_CLOSE_MULT = 1.2;         // 芦苇散弹贴脸 Boss 暴击倍率
const TESLA_SOLO_BOSS_BONUS = 0.60;          // 雷鸣电弧命中孤立 Boss 时的过载回环电弧追加伤害系数
const TESLA_BOSS_CHAIN_CHECK_R = 320;        // 雷鸣电弧判定 Boss 周围是否存在可连锁小怪的半径(px)
const MELEE_CROAK_GAIN = 8;                  // 贴脸舌击命中获得的呱鸣能量
const MELEE_KILL_BONUS_SCORE = 150;          // 贴脸舌击绝杀额外赏金
const SLIME_VULN_MULT = 1.25;                // 黏液减速小怪/精英受到的易伤倍率
const damp60 = (k, dt) => Math.pow(k, dt * 60);
const chance60 = (p, dt) => 1 - Math.pow(1 - p, dt * 60);


// Polish E3/E4/E6 可调常量
const GAMEOVER_INPUT_LOCK_SEC = 0.6;   // 战役 Game Over 结算防误触冷却(s)
const VICTORY_INPUT_LOCK_SEC = 0.4;    // 通关结算页防误触冷却(s)（<=0.45 兼容 verify_W6_M12_tally）
const CHAR_LOCK_HINT_SEC = 2.6;        // 标题页仅解锁 1 名角色时的提示气泡时长(s)
const LIVES_FLASH_SEC = 0.6;           // 掉 1 条命时 HUD LIVES 闪红放大时长(s)
// P1: Boss 击杀三幕式终结演出参数（总时长复用现有 dyingTimer，不拉长结算等待）
const BOSS_FINALE_ACT2_START = 0.85; // 剩余 dyingTimer <= 此值进入第二幕聚能白球停顿(s)
const BOSS_FINALE_ACT3_DETONATE = 0.55; // 剩余 dyingTimer <= 此值引爆第三幕终极核爆(s)
// P2: 杂兵死亡物理与连杀反馈参数
const KO_PRE_FREEZE_SEC = 0.07;        // 普通肉身山羊中弹死亡前白闪停顿帧时长(s)
const KO_BOUNCE_RESTITUTION = 0.34;    // 普通山羊砸地二次弹跳垂直衰减系数
const KO_GROUND_BLINK_SEC = 0.35;      // 普通山羊二次落地后躺地闪烁淡出时长(s)
const KO_HELMET_DROP_CHANCE = 0.45;    // 普通击杀额外抛出旋转头盔概率
const RAPID_KILL_WINDOW_SEC = 0.45;    // 短时连杀判定窗口(s)
// P3: 主角跑跳开火手感视觉参数
const FOOTSTEP_CONTACT_FRAMES = new Set([2, 6]); // 8 帧跑动动画中脚掌触地扬尘的帧索引
export class FrogSlugGame {
  constructor(canvas, assets, input, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.assets = assets;
    this.input = input;
    this.audio = audio;
    this.particles = new ParticleSystem();

    this.state = 'title'; // 'title' | 'playing' | 'paused' | 'victory_seq' | 'victory' | 'gameover'
    this.selectedStage = 0;
    this.stageIndex = 0;
    this.stage = STAGES[0];
    this.time = 0;
    this.saveSystem = new SaveManager();
    this.save = this.saveSystem.data;
    this.highScore = this.save.highScore;
    this.unlockAll = new URLSearchParams(window.location.search).get('unlockall') === '1';

    // Streamlined control assists (toggleable from top bezel & persisted in save.settings)
    const savedSettings = this.save?.settings || {};
    this.autoAim = savedSettings.autoAim !== undefined ? Boolean(savedSettings.autoAim) : true;
    {
      const ov = new URLSearchParams(window.location.search).get('hpTier');
      this.hpTierOverride = ov === 'casual' || ov === 'standard' || ov === 'arcade' ? ov : null;
    }
    this.autoFire = savedSettings.autoFire !== undefined ? Boolean(savedSettings.autoFire) : false;
    this.aimLockTarget = null;
    this.autoPaused = false;
    this._hsInput = { codes: new Set(), mouseLeft: false, mouseRight: false, mouseMiddle: false };
    this.scoring = createScoringState(this.autoAim);

    // Debug & deterministic test hooks (activated via ?debug=1)
    this.debugGodMode = false;
    this._debugNextRoll = null;
    this._debugSeed = null;

    // Persistent campaign state carried across stages
    this.score = 0;
    this.runSeed = 1;
    this._rng = createRng(this.runSeed);
    this._fxRng = createRng((this.runSeed ^ 0x517cc1b7) >>> 0);
    this.gravityBase = this.stage.gravity;
    this.gravityMods = { mechanic: 1.0, mode: 1.0 };
    this.gravity = this.stage.gravity;
    this.dailyDamageMult = 1.0;
    this.dailyScoreMult = 1.0;
    this.dailyEnemyBulletMult = 1.0;
    this.stageLength = WORLD_WIDTH;
    this.stageElapsedTime = 0;
    this.anchors = [];
    this.envParticles = [];
    this.village = createVillageState(this);
    this.mode = createModeState();
    this.codex = createCodexState();
    this.narrative = createNarrativeState();
    this.stageCollectible = null;
    this.resetWorld(0, false);
  }

  enterVillage() {
    this.assets?.preloadVillage?.();
    this.audio.stopBgm();
    this.village = createVillageState(this);
    this.state = 'village';
  }

  selectCharacter(charId) {
    return selectCharacter(this, charId);
  }

  setDifficulty(diff) {
    return setDifficulty(this, diff);
  }

  toggleDifficulty() {
    return toggleDifficulty(this);
  }

  isHardModeActive() {
    return isHardModeActive(this);
  }

  spawnTadpoleCoins(x, y, count = 1, valueEach = 5) {
    return spawnTadpoleCoins(this, x, y, count, valueEach);
  }

  grantSlimeCoating(sourceLabel = '舌枪蘸液') {
    return grantSlimeCoating(this, sourceLabel);
  }

  startDailyChallenge(dateObj) {
    return enterMode(this, 'daily', { dateObj });
  }

  startBossRush() {
    return enterMode(this, 'boss_rush');
  }

  startEndlessMode() {
    return enterMode(this, 'endless');
  }

  startArcadeMode() {
    return enterMode(this, 'arcade');
  }

  enterMode(type, params = {}) {
    return enterMode(this, type, params);
  }

  restartCurrentMode() {
    return restartCurrentMode(this);
  }

  openCodex(tab = 'enemies') {
    this.codex.open = true;
    this.codex.tab = tab;
  }

  offerGrassToEmperor() {
    return triggerFeedGrassPeaceEnding(this);
  }

  reseedRng(seed = this.runSeed) {
    const norm = normalizeSeed(seed, 1);
    this.runSeed = norm;
    this._rng = createRng(norm);
    this._fxRng = createRng((norm ^ 0x517cc1b7) >>> 0);
  }

  syncGravity() {
    const base = Number.isFinite(this.gravityBase) ? this.gravityBase : (this.stage?.gravity || 1520);
    const mech = Number.isFinite(this.gravityMods?.mechanic) ? this.gravityMods.mechanic : 1.0;
    const mode = Number.isFinite(this.gravityMods?.mode) ? this.gravityMods.mode : 1.0;
    this.gravity = Math.max(80, base * mech * mode);
    return this.gravity;
  }

  getEffectiveGravity() {
    return this.syncGravity();
  }

  setGravityBase(val) {
    if (Number.isFinite(val) && val > 0) {
      this.gravityBase = val;
    }
    return this.syncGravity();
  }

  setMechanicGravityMult(mult) {
    if (!this.gravityMods) this.gravityMods = { mechanic: 1.0, mode: 1.0 };
    this.gravityMods.mechanic = Number.isFinite(mult) && mult > 0 ? mult : 1.0;
    return this.syncGravity();
  }

  setModeGravityMult(mult) {
    if (!this.gravityMods) this.gravityMods = { mechanic: 1.0, mode: 1.0 };
    this.gravityMods.mode = Number.isFinite(mult) && mult > 0 ? mult : 1.0;
    return this.syncGravity();
  }

  getEnemyBulletSpeedMult() {
    const dailyMult = this.dailyEnemyBulletMult || 1.0;
    const diffMult = getDifficultyProfile(this).enemyBulletSpeedMult || 1.0;
    return dailyMult * diffMult;
  }

  nextRandom() {
    if (this._debugNextRoll !== null) {
      const val = this._debugNextRoll;
      this._debugNextRoll = null;
      return val;
    }
    if (this._debugSeed !== null) {
      this._debugSeed = (this._debugSeed * 1664525 + 1013904223) >>> 0;
      return this._debugSeed / 4294967296;
    }
    if (!this._rng) this.reseedRng(this.runSeed);
    return this._rng();
  }

  nextFxRandom() {
    if (!this._fxRng) this.reseedRng(this.runSeed);
    return this._fxRng();
  }

  returnToTitle() {
    this.perfGovernor?.tryRaise?.();
    exitModeToTitle(this);
  }

  // W6-M12 S4: shared end-of-run path (clear or arcade_over timeout) -> initials / board
  _arcadeFinishRun(cleared) {
    this.banner = null;
    const ar = this.mode?.arcade || {};
    const d = new Date();
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const entry = {
      score: Math.max(0, Math.floor(this.score || 0)),
      continues: ar.continues || 0,
      stage: cleared ? 8 : Math.min(8, this.stageIndex + 1),
      cleared: !!cleared,
      date,
    };
    if (this.saveSystem.qualifiesArcadeBoard(entry.score)) {
      this.arcadeEntry = { ...entry, letters: ['A', 'A', 'A'], cursor: 0, elapsed: 0 };
      this.state = 'arcade_initials';
    } else {
      this.arcadeEntry = null;
      this.arcadeBoardView = { highlight: -1, elapsed: 0 };
      this.state = 'arcade_board';
    }
  }

  _updateArcadeInitials(rawDt) {
    const e = this.arcadeEntry;
    if (!e) { this.state = 'arcade_board'; this.arcadeBoardView = { highlight: -1, elapsed: 0 }; return; }
    e.elapsed += rawDt;
    const inp = this.input;
    if (inp.anyPressed(['ArrowUp'])) e.letters[e.cursor] = String.fromCharCode(65 + (e.letters[e.cursor].charCodeAt(0) - 65 + 1) % 26);
    if (inp.anyPressed(['ArrowDown'])) e.letters[e.cursor] = String.fromCharCode(65 + (e.letters[e.cursor].charCodeAt(0) - 65 + 25) % 26);
    if (inp.anyPressed(['ArrowLeft'])) e.cursor = Math.max(0, e.cursor - 1);
    if (inp.anyPressed(['ArrowRight'])) e.cursor = Math.min(2, e.cursor + 1);
    // 触屏动作键（射=KeyJ、跳=KeyK…）不当字母输入；触屏“射”当确认
    const touchKeys = inp._touchHeld || new Set();
    const touchFireOk = inp.touchMode && touchKeys.has('KeyJ') && inp.justPressed.has('KeyJ');
    for (const code of inp.justPressed) {
      if (/^Key[A-Z]$/.test(code) && !touchKeys.has(code)) {
        e.letters[e.cursor] = code.slice(3);
        e.cursor = Math.min(2, e.cursor + 1);
      }
    }
    if (inp.anyPressed(['Backspace'])) {
      e.cursor = Math.max(0, e.cursor - 1);
      e.letters[e.cursor] = 'A';
    }
    if (inp.touchMode && inp.mouseJustLeft) {
      const mx = inp.clickCanvasX, my = inp.clickCanvasY;
      for (let i = 0; i < 3; i++) {
        const cx = VIEW_WIDTH / 2 + (i - 1) * 80;
        if (Math.abs(mx - cx) > 38) continue;
        if (my >= 200 && my < 252) { e.cursor = i; e.letters[i] = String.fromCharCode(65 + (e.letters[i].charCodeAt(0) - 65 + 1) % 26); }
        else if (my >= 252 && my <= 336) e.cursor = i;
        else if (my > 336 && my <= 384) { e.cursor = i; e.letters[i] = String.fromCharCode(65 + (e.letters[i].charCodeAt(0) - 65 + 25) % 26); }
      }
    }
    const tapOk = inp.touchMode && inp.mouseJustLeft && Math.abs(inp.clickCanvasX - VIEW_WIDTH / 2) <= 110 && inp.clickCanvasY >= 408 && inp.clickCanvasY <= 466;
    if ((inp.anyPressed(['Enter']) || tapOk || touchFireOk) && e.elapsed >= 0.2) {
      const idx = this.saveSystem.addArcadeEntry({ name: e.letters.join(''), score: e.score, continues: e.continues, stage: e.stage, cleared: e.cleared, date: e.date });
      this.arcadeBoardView = { highlight: idx, elapsed: 0 };
      this.state = 'arcade_board';
    }
  }

  goToStage(index, preserveCampaign = false) {
    this.perfGovernor?.tryRaise?.();
    const idx = Math.max(0, Math.min(STAGES.length - 1, index));
    this.selectedStage = idx;
    this.startNewGame(idx, preserveCampaign);
  }

  resetWorld(stageIndex = this.stageIndex, preserveCampaign = false) {
    const prevPlayer = preserveCampaign ? this.player : null;
    const prevScore = preserveCampaign ? this.score : 0;

    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    this.assets?.preloadStage?.(this.stageIndex);
    this.reseedRng(this.runSeed);
    const data = createStageData(this.stageIndex, this.runSeed);
    this.stage = data.stage;
    this.stageLength = data.length || this.stage.length || WORLD_WIDTH;
    this.stageElapsedTime = 0;
    this.gravityBase = this.stage.gravity;
    if (!this.gravityMods) this.gravityMods = { mechanic: 1.0, mode: 1.0 };
    this.gravityMods.mechanic = 1.0;
    this.syncGravity();

    this.platforms = (data.platforms || []).map((p) => ({ ...p })); // per-run copy: set-pieces may push terrain
    this.hazards = (data.hazards || []).map((h) => ({ ...h }));
    this.anchors = (data.anchors || []).map((a) => ({ ...a }));
    this.stageEventTimer = 5.5;
    this.sandWindActive = 0;
    this.props = data.props.map(hydrateProp);
    this.pows = data.pows.map(hydratePow);
    this.slug = {
      ...data.toadSlug,
      vx: 0,
      vy: 0,
      onGround: true,
      fireAnim: 0,
      flash: 0,
      bounce: 0,
      vulcanCd: 0,
      cannonCd: 0,
      ejectCd: 0,
    };
    initVehicleRam(this); // W6-M7 S1b
    this.encounters = data.encounters;
    this.pendingSpawns = [];
    initSetPieces(this, data.setPieces);
    initIdleSkits(this, data.idleSkits); // W6-M4 S4
    initRoutes(this, data.routes);
    initHiddenZones(this);

    this.player = {
      x: 130,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing: 1,
      aimX: 1,
      aimY: 0,
      onGround: true,
      coyoteTimer: 0,
      jumpBuffer: 0,
      dropTimer: 0,
      lastDownTap: -10,
      crouching: false,
      hp: 100,
      maxHp: 100,
      lives: prevPlayer ? Math.max(3, prevPlayer.lives) : 3,
      invuln: 0,
      weapon: prevPlayer ? prevPlayer.weapon : 'P',
      ammo: prevPlayer ? prevPlayer.ammo : 0,
      bombs: prevPlayer ? Math.max(10, prevPlayer.bombs) : 10,
      shield: prevPlayer ? prevPlayer.shield : 0,
      hasJetpack: prevPlayer ? prevPlayer.hasJetpack : (this.stage.id === 'sky' || this.stage.id === 'space'),
      jetFuel: 3,
      overdrive: 0,
      fireCd: 0,
      throwAnim: 0,
      tongueAnim: 0,
      tongueDir: 1,
      mouth: null,
      swinging: false,
      slimeAmmo: 0,
      slimeCoatCd: 0,
      devourStanceTimer: 0,
      face: 'normal',
      runTimer: 0,
      inSlug: false,
      flash: 0,
      // W4-M1: inertia / recoil impulse / pure-visual squash & stretch (updated in update, read-only in render)
      recoilVx: 0,
      kickVisual: 0,
      // W6-M4 S1: read-only animation timers for the render layer
      hurtAnim: 0,
      landAnim: 0,
      deathAnim: 0,
      fireAnim: 0,
      squashX: 1,
      squashY: 1,
      stepSoundCd: 0,
      brakeDustCd: 0,
      // W6-M8: transformation state (null | 'tadpole' | 'balloon' | 'frozen'); never inherited across stages
      form: null,
      formT: 0,
      formData: null,
      formCd: 0,
    };
    this.formStats = { entered: { tadpole: 0, balloon: 0, frozen: 0 } };
    this.tongue = createTongueState();
    this.abilities = createFrogAbilitiesState();
    this.juice = createJuiceState();
    this.timeScale = 1.0;
    this.camZoom = 1.0;
    this.runStats = { explosions: 0, secretsFound: 0, coinsCollected: 0 };

    this.enemies = [];
    this.koGoats = [];
    this.droppedProps = []; // W6-M4 S3: startle-dropped tin mugs
    this.playerBullets = [];
    this.fireZones = [];
    this.enemyBullets = [];
    this.grenades = [];
    this.pickups = [];
    initFormSources(this);
    this.bossHazards = []; // Telegraph warnings for laser beams / cave stalactites

    const bc = this.stage.boss;
    const bossHpMult = getDifficultyProfile(this).enemyHpMult || 1.0;
    const scaledBossHp = Math.round(bc.hp * bossHpMult);
    const bossArenaLeft = this.stageLength - VIEW_WIDTH;
    this.boss = {
      active: false,
      dead: false,
      x: this.stageLength + 190,
      targetX: this.stageLength - 240,
      arenaLeft: bossArenaLeft,
      baseY: GROUND_Y - bc.hoverY,
      y: GROUND_Y - bc.hoverY,
      vx: 0,
      vy: 0,
      hp: scaledBossHp,
      maxHp: scaledBossHp,
      phase: 1,
      sceneChanged: false,
      crackedTimer: 0,
      crackProps: [],
      state: 'enter',
      stateTimer: 2.0,
      fireAnim: 0,
      flash: 0,
      dyingTimer: 0,
      explodeTick: 0,
      reinforceCd: 6.5,
      pattern: bc.pattern,
      laserY: GROUND_Y - 120,
      laserX: bossArenaLeft + 340,
      sweepDir: -1,
    };

    this.camX = 0;
    this.camMinX = 0;
    this.camMaxX = this.stageLength - VIEW_WIDTH;
    this.activeLockEncounter = null;

    this.score = prevScore;
    this.scoring = createScoringState(this.autoAim);
    this.scoring.stageStartScore = prevScore;
    this.baseVictoryScore = 0;
    this.powCount = 0;
    this.timer = 99;
    this.shake = 0;
    this.hitStop = 0;
    this._rapidKills = 0;
    this._lastKillAt = -99;
    if (this._hsInput) {
      this._hsInput.codes.clear();
      this._hsInput.mouseLeft = false;
      this._hsInput.mouseRight = false;
      this._hsInput.mouseMiddle = false;
    }
    this.banner = null;
    this.showGoArrow = false;
    this.goArrowTimer = 0;
    this.particles.clear();
    this._initEnvParticles();
    applyCharacterStatsToPlayer(this);
    initStageMechanic(this);
    spawnStageCollectible(this);
    initEnvNarrative(this);

    // T9 / D9: Apply Frog Village Supply Start Buff (isolated from arcade & boss_rush)
    const startBuff = this.save?.village?.startBuff;
    const allowStartBuff = this.mode?.type !== 'arcade' && this.mode?.type !== 'boss_rush';
    if (allowStartBuff && startBuff) {
      const supplyLv3 = getBuildingLevel(this.save, 'supply') >= 3;
      if (startBuff === 'shield') {
        const addShield = supplyLv3 ? VILLAGE_LV3_CFG.SUPPLY_SHIELD : 60;
        this.player.shield = Math.min(80, (this.player.shield || 0) + addShield);
      } else if (startBuff === 'weapon_H') {
        this.player.weapon = 'H';
        this.player.ammo = getUpgradedBaseAmmo('H', this.save);
      } else if (startBuff === 'weapon_L') {
        this.player.weapon = 'L';
        this.player.ammo = getUpgradedBaseAmmo('L', this.save);
      }
      if (supplyLv3) {
        this.player.bombs = (this.player.bombs || 0) + VILLAGE_LV3_CFG.SUPPLY_BONUS_BOMBS;
      }
    }
  }

  _initEnvParticles() {
    this.envParticles = [];
    const eff = this.stage.envEffect;
    if (eff === 'none') return;
    const count = eff === 'space_stars' ? 45 : 28;
    for (let i = 0; i < count; i++) {
      this.envParticles.push({
        x: this.nextFxRandom() * VIEW_WIDTH,
        y: this.nextFxRandom() * VIEW_HEIGHT,
        r: 1.5 + this.nextFxRandom() * 3.2,
        spd: 35 + this.nextFxRandom() * 90,
        phase: this.nextFxRandom() * Math.PI * 2,
      });
    }
  }

  _startStageInternal(stageIndex = this.selectedStage, preserveCampaign = false) {
    this.audio.ensureContext();
    this.audio.playStartCoin();
    if (this.input) this.input.usingMouseAim = false;
    this.resetWorld(stageIndex, preserveCampaign);
    this.state = 'playing';
    this.showBanner(
      `MISSION ${this.stage.missionNum} START!`,
      this.stage.subtitle,
      '#ffe94d',
      2.0,
      'normal',
      { major: true }
    );
    this.audio.startBgm(this.stage.bgmKey);
  }

  startNewGame(stageIndex = this.selectedStage, preserveCampaign = false) {
    return enterMode(this, 'campaign', { stageIndex, preserveCampaign });
  }

  startStageWithIntro(stageIndex = this.selectedStage, preserveCampaign = false) {
    const idx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    const st = STAGES[idx];
    const introKey = getStageIntroComicKey(st?.id);
    if (introKey && STAGE_COMICS[introKey]) {
      this.audio?.stopBgm?.();
      startComicCutscene(this, introKey, () => {
        this.startNewGame(idx, preserveCampaign);
      });
      return true;
    }
    this.startNewGame(idx, preserveCampaign);
    return false;
  }

  // W6-S5 / E5: only opts.major banners are big center text; others default <=1.2s unless opts.keepDuration; explicit opts.priority protects tutorial banners
  showBanner(title, sub = '', color = '#fff26b', duration = 2.0, style = 'normal', opts = {}) {
    const major = !!(opts && opts.major);
    const prio = opts?.priority || 0;
    if (!major && this.banner && this.banner.timer > 0.3 && (this.banner.priority || 0) > prio) return;
    const dur = (major || opts?.keepDuration) ? duration : Math.min(duration, 1.2);
    this.banner = { title, sub, color, timer: dur, style, major, priority: prio };
  }

  get scoreMultiplier() {
    return getComboMultiplier(this.scoring ? this.scoring.combo : 0);
  }

  addScore(pts, x = null, y = null, label = null, color = '#ffe55c', applyAssists = true) {
    const dailyMult = this.dailyScoreMult || 1.0;
    const finalPts = applyAssists
      ? Math.round(pts * getComboMultiplier(this.scoring ? this.scoring.combo : 0) * getAssistMultiplier(this) * dailyMult)
      : Math.round(pts * dailyMult);
    this.score += finalPts;
    if (canUpdateCampaignHighScore(this) && this.score > this.highScore) {
      this.highScore = this.score;
      this.saveSystem.setHighScore(this.highScore);
    }
    if (x !== null && y !== null) {
      this.particles.addPopup(x, y, label || `+${finalPts}`, color, finalPts >= 500 ? 1.25 : 1.0);
    }
    return finalPts;
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.autoPaused = false;
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.autoPaused = false;
      this.audio?.resumeFromBackground?.();
    }
  }

  pauseForBackground() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.autoPaused = true;
    }
    this.audio?.suspendForBackground?.();
  }

  update(rawDt) {
    this.time += rawDt;
    this.input.inBattle = this.state === 'playing';

    if (this.input.mutePressed) {
      const m = this.audio.toggleMute();
      this.saveSystem.setSetting('mute', m);
      const btn = document.getElementById('btn-mute');
      if (btn) btn.textContent = m ? 'SFX: OFF' : 'SFX: ON';
    }

    if (this.codex && this.codex.open) {
      updateCodexInput(this);
      return;
    }

    if (this.state === 'comic') {
      updateComicCutscene(this, rawDt);
      return;
    }

    if (this.state === 'title') {
      if (this._charLockHintTimer > 0) this._charLockHintTimer = Math.max(0, this._charLockHintTimer - rawDt);
      this._updateTitleInput();
      return;
    }

    if (this.state === 'village') {
      updateVillage(this, rawDt);
      return;
    }

    if (this.input.pausePressed && (this.state === 'playing' || this.state === 'paused')) {
      this.togglePause();
      return;
    }

    if (this.input.restartPressed && this.state !== 'title' && this.state !== 'victory_seq' && this.state !== 'gameover' && this.mode?.type !== 'arcade') {
      this.restartCurrentMode();
      return;
    }

    if (this.state === 'paused') {
      // #6: on touch, tapping the canvas resumes
      if (this.input.touchMode && this.input.mouseJustLeft) this.togglePause();
      return;
    }

    // T5: Real-dt juice/slowMo/zoom/face update
    updateJuice(this, rawDt);

    if (this.state === 'victory') {
      const isArcadeTally = this.mode?.type === 'arcade' && !!this.scoring?.lastSummary?.arcadeTally;
      if (this.scoring) {
        const prevRev = this.scoring.revealTimer;
        this.scoring.revealTimer += rawDt;
        if (isArcadeTally && !this.scoring.revealSkipped) {
          // tick sound while any row is counting (row i counts in [0.3+i*0.6, 0.9+i*0.6])
          const rt = this.scoring.revealTimer;
          const counting = rt >= 0.3 && rt < 3.3;
          if (counting) {
            this._tallyTickAcc = (this._tallyTickAcc || 0) + rawDt;
            if (this._tallyTickAcc >= 0.08 || prevRev < 0.3) {
              this._tallyTickAcc = 0;
              this.audio.playLockTick();
            }
          }
        }
      }
      const revReady = !this.scoring || (this.scoring.revealTimer || 0) >= VICTORY_INPUT_LOCK_SEC;
      if (revReady && (this.input.startPressed || this.input.mouseJustLeft)) {
        if (this.scoring && !this.scoring.revealSkipped && this.scoring.revealTimer < (isArcadeTally ? 3.3 : 1.8)) {
          this.scoring.revealSkipped = true;
          this.scoring.revealTimer = isArcadeTally ? 3.4 : 5.0;
          return;
        }
        if (!canAdvanceCampaignStage(this)) {
          this.returnToTitle();
        } else if (this.stageIndex < STAGES.length - 1) {
          const nextIdx = this.stageIndex + 1;
          const nextIntroKey = getStageIntroComicKey(STAGES[nextIdx]?.id);
          if (this.mode?.type !== 'arcade' && nextIntroKey) {
            preloadComicCutscene(this, nextIntroKey);
          }
          startComicCutscene(this, this.stage.id, () => {
            if (this.mode?.type === 'arcade') {
              enterMode(this, 'arcade', { stageIndex: nextIdx, preserveCampaign: true });
            } else {
              this.startStageWithIntro(nextIdx, true);
            }
          });
        } else {
          startComicCutscene(this, 'space_victory', () => {
            if (this.mode?.type === 'arcade') {
              this.state = 'arcade_final'; this.banner = null;
              this.arcadeFinalElapsed = 0;
              this.audio.stopBgm?.();
            } else {
              this.returnToTitle();
            }
          });
        }
      }
      return;
    }

    if (this.state === 'gameover') {
      this.player.deathAnim = (this.player.deathAnim || 0) + rawDt;
      if (this.player.deathAnim >= GAMEOVER_INPUT_LOCK_SEC) {
        const isCampaign = !this.mode || this.mode.type === 'campaign';
        if (this.input.anyPressed(['Enter', 'Space', 'KeyR'])) {
          this.restartCurrentMode();
        } else if (isCampaign && this.input.justPressed.has('KeyV')) {
          this.enterVillage();
        } else if (this.input.justPressed.has('Escape')) {
          this.returnToTitle();
        } else if (this.input.mouseJustLeft) {
          const mx = this.input.clickCanvasX;
          const my = this.input.clickCanvasY;
          if (this.input.touchMode) {
            if (isCampaign) {
              if (mx >= 250 && mx <= 465 && my >= 404 && my <= 456) this.restartCurrentMode();
              else if (mx >= 495 && mx <= 710 && my >= 404 && my <= 456) this.enterVillage();
            } else if (mx >= 372 && mx <= 588 && my >= 404 && my <= 456) {
              this.restartCurrentMode();
            }
          } else {
            this.restartCurrentMode();
          }
        }
      }
      return;
    }

    if (this.state === 'arcade_continue') {
      const ac = this.arcadeContinue || (this.arcadeContinue = { timer: 10, elapsed: 0 });
      const p = this.player;
      p.deathAnim = (p.deathAnim || 0) + rawDt;
      ac.timer -= rawDt;
      ac.elapsed += rawDt;
      const giveUp = this.input.touchMode && this.input.mouseJustLeft && ac.elapsed >= 0.4 && ac.timer > 0 &&
        Math.abs(this.input.clickCanvasX - VIEW_WIDTH / 2) <= 100 && this.input.clickCanvasY >= 458;
      if (giveUp) {
        this.arcadeContinue = null;
        this.state = 'arcade_over';
        this.arcadeOverElapsed = 0;
      } else if ((this.input.startPressed || this.input.mouseJustLeft) && ac.elapsed >= 0.4 && ac.timer > 0) {
        this.mode.arcade.continues += 1;
        p.lives = 3;
        p.hp = p.maxHp;
        p.weapon = 'P';
        p.ammo = 0;
        p.bombs = Math.max(p.bombs, 8);
        p.invuln = 3;
        p.vx = 0;
        p.vy = -340;
        p.deathAnim = 0;
        if (this.timer <= 0) this.timer = 99;
        this.arcadeContinue = null;
        this.state = 'playing';
        this.audio.startBgm(this.stage.bgmKey);
        this.particles.addPopup(p.x, p.y - 88, 'CONTINUE!', '#ffe94d', 1.4);
      } else if (ac.timer <= 0) {
        ac.timer = 0;
        this.state = 'arcade_over';
        this.arcadeOverElapsed = 0;
      }
      return;
    }

    if (this.state === 'arcade_over') {
      this.player.deathAnim = (this.player.deathAnim || 0) + rawDt;
      this.arcadeOverElapsed = (this.arcadeOverElapsed || 0) + rawDt;
      if ((this.input.startPressed || this.input.mouseJustLeft) && this.arcadeOverElapsed >= 0.4) {
        this.arcadeOverElapsed = 0;
        this._arcadeFinishRun(false);
      }
      return;
    }

    if (this.state === 'arcade_final') {
      this.arcadeFinalElapsed = (this.arcadeFinalElapsed || 0) + rawDt;
      if ((this.input.anyPressed(['Enter']) || (this.input.touchMode && this.input.mouseJustLeft)) && this.arcadeFinalElapsed >= 0.5) this._arcadeFinishRun(true);
      return;
    }

    if (this.state === 'arcade_initials') {
      this._updateArcadeInitials(rawDt);
      return;
    }

    if (this.state === 'arcade_board') {
      const bv = this.arcadeBoardView || (this.arcadeBoardView = { highlight: -1, elapsed: 0 });
      bv.elapsed += rawDt;
      if ((this.input.anyPressed(['Enter', 'Space']) || this.input.mouseJustLeft) && bv.elapsed >= 0.5) {
        this.arcadeBoardView = null;
        this.arcadeEntry = null;
        this.returnToTitle();
      }
      return;
    }

    this._updateFeedbackFx(rawDt);
    if (this.hitStop > 0) {
      // Preserve combat edge-triggered inputs during hitstop so jumps/shots/bombs execute on first unfrozen frame
      for (const code of this.input.justPressed) {
        if (!HITSTOP_SKIP_KEYS.has(code)) this._hsInput.codes.add(code);
      }
      if (this.input.mouseJustLeft) this._hsInput.mouseLeft = true;
      if (this.input.mouseJustRight) this._hsInput.mouseRight = true;
      if (this.input.mouseJustMiddle) this._hsInput.mouseMiddle = true;
      this.hitStop = Math.max(0, this.hitStop - rawDt);
      return;
    }
    if (this._hsInput.codes.size > 0 || this._hsInput.mouseLeft || this._hsInput.mouseRight || this._hsInput.mouseMiddle) {
      for (const code of this._hsInput.codes) this.input.justPressed.add(code);
      if (this._hsInput.mouseLeft) this.input.mouseJustLeft = true;
      if (this._hsInput.mouseRight) this.input.mouseJustRight = true;
      if (this._hsInput.mouseMiddle) this.input.mouseJustMiddle = true;
      this._hsInput.codes.clear();
      this._hsInput.mouseLeft = false;
      this._hsInput.mouseRight = false;
      this._hsInput.mouseMiddle = false;
    }

    const dt = rawDt * (this.timeScale || 1.0);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.banner && this.banner.timer > 0) this.banner.timer -= dt;
    if (this.goArrowTimer > 0) {
      this.goArrowTimer -= dt;
      if (this.goArrowTimer <= 0) this.showGoArrow = false;
    }

    if (this.state === 'playing') {
      if (this.mode?.type === 'arcade' && this.mode.arcade) this.mode.arcade.runTime = (this.mode.arcade.runTime || 0) + dt;
      this.stageElapsedTime += dt;
      updateScoring(this, dt);
      if (this.mode?.type !== 'endless') {
        const prevTimer = this.timer;
        this.timer = Math.max(0, this.timer - dt * 0.36);
        if (this.timer <= 0 && prevTimer > 0) this._handleTimeUp();
      }
    }

    this._updateEnvParticles(dt);
    this._updateEncounters(dt);
    this._updateStageHazards(dt);
    updateStageMechanic(this, dt);
    updateExtraMode(this, dt);
    updateStageCollectible(this, dt);
    updateEnvNarrative(this, dt);
    if (canOfferGrassToEmperor(this) && this.input.justPressed.has('KeyG')) {
      triggerFeedGrassPeaceEnding(this);
      return;
    }
    this._updatePlayer(dt);
    updateVehicleRam(this, dt);
    updateStriderTail(this, dt);
    this._updateTerrainFeatures(dt);
    this._updateBarrelFuses(dt);
    this._updateToadSlugIdle(dt);
    this._updatePows(dt);
    this._updatePickups(dt);
    this._updateEnemies(dt);
    this._updateTowerRiders(dt);
    this._updateBoss(dt);
    this._updateBossHazards(dt);
    this._updateProjectiles(dt);
    this._updateGrenades(dt);
    this._updateKoGoats(dt);
    this._updateCamera(dt);
    this.particles.update(dt, GROUND_Y);

    // Boss Defeat Explosion Sequence -> Stage Victory
    if (this.state === 'victory_seq') {
      this.boss.dyingTimer -= dt;
      this.boss.explodeTick -= dt;
      if (this.boss.flash > 0) this.boss.flash = Math.max(0, this.boss.flash - dt);
      updateBossDebris(this, dt); // P1: 终结残骸在 victory_seq 期间继续落地
      if (!this.boss._dyingTotal) this.boss._dyingTotal = Math.max(1.2, this.boss.dyingTimer + dt);
      const bfx = this.boss.x;
      const bfy = this.boss.y;
      if (this.boss.dyingTimer > BOSS_FINALE_ACT2_START) {
        // 第一幕：失控加速连爆（间隔 0.24s → 0.09s）
        const fp = Math.max(0, Math.min(1, 1 - (this.boss.dyingTimer - BOSS_FINALE_ACT2_START) / Math.max(0.2, this.boss._dyingTotal - BOSS_FINALE_ACT2_START)));
        if (this.boss.explodeTick <= 0) {
          this.boss.explodeTick = 0.24 - fp * 0.15;
          this.boss.flash = 0.08; // P1: 每次小爆 Boss 本体微闪
          // W6-S8: first blast is the huge pixel fireball, the rest are large chain blasts
          this.boss.explodeCount = (this.boss.explodeCount || 0) + 1;
          const firstBlast = this.boss.explodeCount === 1;
          const ex = firstBlast ? bfx : bfx + (this.nextFxRandom() - 0.5) * 200;
          const ey = firstBlast ? bfy - 90 : bfy - 40 - this.nextFxRandom() * 160;
          this.particles.spawnExplosion(ex, ey, firstBlast ? 3.0 : 1.6);
          this.particles.spawnDirectionalSparks(ex, ey, this.nextFxRandom() < 0.5 ? 1 : -1, '#ffd84d', 6);
          this.audio.playExplosion(true);
          this.shake = Math.max(this.shake, 8 + fp * 5);
        }
      } else if (this.boss.dyingTimer > BOSS_FINALE_ACT3_DETONATE) {
        // 第二幕：核心聚能白球停顿（渲染层读取 _finaleImplode 画收缩白球）
        this.boss._finaleImplode = Math.max(0, Math.min(1, 1 - (this.boss.dyingTimer - BOSS_FINALE_ACT3_DETONATE) / (BOSS_FINALE_ACT2_START - BOSS_FINALE_ACT3_DETONATE)));
        if (!this.boss._finaleChargeSfx) {
          this.boss._finaleChargeSfx = true;
          this.audio?._playTone?.(180, 960, 0.28, 'sawtooth', 0.22);
        }
      } else if (!this.boss._finaleDetonated) {
        // 第三幕：全屏白闪 + 巨型核爆 + 冲击波 + 残骸雨
        this.boss._finaleDetonated = true;
        this.boss._finaleImplode = 0;
        this.enemyBullets = [];
        if (this.juice) this.juice.screenFlash = Math.max(this.juice.screenFlash || 0, 0.18);
        this.particles.spawnExplosion(bfx, bfy - 95, 3.8);
        this.particles.spawnExplosion(bfx - 70, bfy - 70, 2.2);
        this.particles.spawnExplosion(bfx + 70, bfy - 120, 2.2);
        this.particles.spawnShockwave(bfx, bfy - 95, 220, '#fff275', 0.42);
        this.particles.spawnShockwave(bfx, bfy - 95, 150, '#ff9d2e', 0.34);
        spawnBossFinaleDebris(this, bfx, bfy - 95);
        this.shake = Math.max(this.shake, 18);
        this.audio.playExplosion(true);
        this.particles.addPopup(bfx, bfy - 140, 'BOSS DESTROYED!', '#ffe94d', 1.35);
      }
      if (this.boss.dyingTimer <= 0) {
        for (let ci = this.pickups.length - 1; ci >= 0; ci--) {
          const pk = this.pickups[ci];
          if (pk.kind === 'COIN' && pk.bossCoin) {
            collectTadpoleCoin(this, pk);
            this.pickups.splice(ci, 1);
          }
        }
        settleModeBossVictory(this);
      }
    }
  }

  _updateTitleInput() {
    if (this.input.justPressed.has('KeyV')) {
      this.enterVillage();
      return;
    }
    if (this.input.justPressed.has('Tab')) {
      const prevId = this.save?.selectedCharacter || 'green';
      const next = cycleCharacter(this, 1);
      if (next.id === prevId) {
        this.audio.playShieldHit();
        this._charLockHintTimer = CHAR_LOCK_HINT_SEC;
      } else {
        this.audio.playStageSelect();
        this._charLockHintTimer = 0;
      }
      return;
    }
    if (this.input.justPressed.has('KeyC')) {
      this.openCodex('enemies');
      return;
    }
    if (this.input.justPressed.has('KeyI')) {
      startComicCutscene(this, 'intro', () => this.returnToTitle(), {
        ctaText: '按 Enter / 空格 / 点击 返回标题',
        touchCtaText: '点击屏幕 返回标题',
      });
      return;
    }
    if (this.input.justPressed.has('F1')) {
      this.startDailyChallenge();
      return;
    }
    if (this.input.justPressed.has('F2')) {
      this.startBossRush();
      return;
    }
    if (this.input.justPressed.has('F3')) {
      this.startEndlessMode();
      return;
    }
    if (this.input.justPressed.has('F4')) {
      this.startArcadeMode();
      return;
    }
    if (this.input.justPressed.has('KeyH')) {
      if (isHardModeUnlocked(this)) {
        this.toggleDifficulty();
        this.audio.playStageSelect();
      } else {
        this.audio.playShieldHit();
      }
      return;
    }
    const d = this.input.digitPressed;
    if (d >= 1 && d <= STAGES.length) {
      this.selectedStage = d - 1;
      this.audio.playStageSelect();
    }
    if (this.input.leftPressed) {
      this.selectedStage = (this.selectedStage + STAGES.length - 1) % STAGES.length;
      this.audio.playStageSelect();
    } else if (this.input.rightPressed) {
      this.selectedStage = (this.selectedStage + 1) % STAGES.length;
      this.audio.playStageSelect();
    }

    if (this.input.mouseJustLeft) {
      const mx = this.input.clickCanvasX;
      const my = this.input.clickCanvasY;
      // T9: Click Frog Village button on title screen
      const tr = getTitleRects(this.input.touchMode);
      const inR = (r) => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
      if (inR(tr.village)) {
        this.enterVillage();
        return;
      }
      // T13: Click Character Selector button on title screen
      if (inR(tr.char)) {
        const prevId = this.save?.selectedCharacter || 'green';
        const next = cycleCharacter(this, 1);
        if (next.id === prevId) {
          this.audio.playShieldHit();
          this._charLockHintTimer = CHAR_LOCK_HINT_SEC;
        } else {
          this.audio.playStageSelect();
          this._charLockHintTimer = 0;
        }
        return;
      }
      // T14 & T15: Click Mode / Codex pills on title screen
      if (inR(tr.daily)) { this.startDailyChallenge(); return; }
      if (inR(tr.boss)) { this.startBossRush(); return; }
      if (inR(tr.endless)) { this.startEndlessMode(); return; }
      if (inR(tr.codex)) { this.openCodex('enemies'); return; }
      // W6-M12: Click Arcade Mode pill on title screen
      if (inR(tr.arcade)) {
        this.startArcadeMode();
        return;
      }
      // W3-M2: Click Intro Story comic shortcut pill on title screen
      if (inR(tr.intro)) {
        startComicCutscene(this, 'intro', () => this.returnToTitle(), {
          ctaText: '按 Enter / 空格 / 点击 返回标题',
          touchCtaText: '点击屏幕 返回标题',
        });
        return;
      }
      // W2-M1: Click Difficulty Toggle pill on title screen
      if (inR(tr.diff)) {
        if (isHardModeUnlocked(this)) {
          this.toggleDifficulty();
          this.audio.playStageSelect();
        } else {
          this.audio.playShieldHit();
        }
        return;
      }
      const rects = getStageCardRects(this.input.touchMode);
      let clickedCard = false;
      for (const rc of rects) {
        if (mx >= rc.x && mx <= rc.x + rc.w && my >= rc.y && my <= rc.y + rc.h) {
          const unlocked = this.saveSystem.isStageUnlocked(rc.index, STAGES, this.unlockAll);
          if (!unlocked) {
            this.audio.playShieldHit();
            clickedCard = true;
            break;
          }
          if (this.selectedStage === rc.index) {
            this.startStageWithIntro(this.selectedStage, false);
            return;
          }
          this.selectedStage = rc.index;
          preloadComicCutscene(this, getStageIntroComicKey(STAGES[this.selectedStage]?.id));
          this.audio.playStageSelect();
          clickedCard = true;
          break;
        }
      }
      if (!clickedCard && inR(tr.start) && this.saveSystem.isStageUnlocked(this.selectedStage, STAGES, this.unlockAll)) {
        this.startStageWithIntro(this.selectedStage, false);
        return;
      }
    }

    if (this.input.startPressed && this.saveSystem.isStageUnlocked(this.selectedStage, STAGES, this.unlockAll)) {
      this.startStageWithIntro(this.selectedStage, false);
    }
  }

  _updateEnvParticles(dt) {
    const eff = this.stage.envEffect;
    for (const ep of this.envParticles) {
      if (eff === 'sandstorm' || eff === 'sky_clouds' || eff === 'ocean_spray') {
        ep.x -= ep.spd * 2.2 * dt;
        ep.y += Math.sin(this.time * 3 + ep.phase) * 18 * dt;
        if (ep.x < -20) { ep.x = VIEW_WIDTH + 20; ep.y = this.nextFxRandom() * VIEW_HEIGHT; }
      } else if (eff === 'underwater_bubbles') {
        ep.y -= ep.spd * 0.75 * dt;
        ep.x += Math.sin(this.time * 2.5 + ep.phase) * 22 * dt;
        if (ep.y < -15) { ep.y = VIEW_HEIGHT + 15; ep.x = this.nextFxRandom() * VIEW_WIDTH; }
      } else if (eff === 'cave_spores' || eff === 'oasis_petals') {
        ep.x -= ep.spd * 0.45 * dt;
        ep.y += Math.sin(this.time * 2 + ep.phase) * 24 * dt;
        if (ep.x < -15) { ep.x = VIEW_WIDTH + 15; ep.y = this.nextFxRandom() * (VIEW_HEIGHT - 60); }
      } else if (eff === 'space_stars') {
        ep.x -= ep.spd * 0.55 * dt;
        if (ep.x < -10) { ep.x = VIEW_WIDTH + 10; ep.y = this.nextFxRandom() * VIEW_HEIGHT; }
      }
    }
  }

  _updateEncounters(dt) {
    updateRoutes(this, dt);
    if (updateHiddenZones(this, dt)) return; // inside a hidden room: encounters / set-pieces are frozen
    updateSetPieces(this, dt);
    updateIdleSkits(this, dt); // W6-M4 S4
    // W6-M5 S5: log entering the stage's special segment once (rhythm / dead-air audit)
    const seg = this.stage && this.stage.segment;
    if (seg && !this._segLogged && this.player.x >= seg.fromX) {
      this._segLogged = true;
      logEvent(this, 'segment', seg.type);
    }
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      const sp = this.pendingSpawns[i];
      sp.delay -= dt;
      if (sp.delay <= 0) {
        this._spawnEnemy(sp);
        this.pendingSpawns.splice(i, 1);
      }
    }

    for (const enc of this.encounters) {
      if (this.activeLockEncounter) break;
      if (enc.lockCamX !== null && !enc.isBossZone && this.mechanic?.bridgeState === 'active') continue;
      if (!enc.triggered && this.player.x >= enc.triggerX) {
        enc.triggered = true;
        if (enc.lockCamX !== null) {
          this.activeLockEncounter = enc;
          if (!enc.isBossZone) logEvent(this, 'lock_start', enc.id);
          const effLockCamX = Math.min(this.camMaxX, enc.lockCamX);
          this.camMinX = Math.min(this.camMinX, effLockCamX);
          // Auto-cull any straggler enemies left behind off-screen from earlier unlocked zones so they can NEVER softlock this wave!
          this.enemies = this.enemies.filter((e) => e.x >= effLockCamX - 40);
        }
        if (enc.isBossZone) {
          this._startBossFight();
        } else if (enc.beat === 'rest') {
          // W6-M5 S5: rest stop - no enemies, 1~2 supplies ahead of the player, narrow top banner
          this.showBanner('补给站 · 喘口气', '', '#8eff6b', 1.2);
          (enc.supply || []).slice(0, 2).forEach((kind, i) => {
            this._spawnPickup(kind, this.player.x + 150 + i * 60, this.player.y - 60);
          });
          logEvent(this, 'rest', enc.id);
        } else {
          if (enc.bannerTitle) {
            this.showBanner(enc.bannerTitle, enc.bannerSub || '', enc.isMidBossZone ? '#ff6959' : '#ffd84d', 2.2, enc.isMidBossZone ? 'warning' : 'normal');
            if (enc.isMidBossZone) this.audio.playBossWarning();
          }
          for (const sp of enc.spawns) {
            if (sp.delay && sp.delay > 0) this.pendingSpawns.push({ ...sp });
            else this._spawnEnemy(sp);
          }
          for (const hsp of getHardModeExtraSpawns(this, enc)) {
            if (hsp.delay && hsp.delay > 0) this.pendingSpawns.push(hsp);
            else this._spawnEnemy(hsp);
          }
        }
      }
    }

    if (this.activeLockEncounter && !this.activeLockEncounter.isBossZone) {
      const lockEnc = this.activeLockEncounter;
      const hasLiveCombatEnemy = this.enemies.some((e) => !e.skit);
      if (!hasLiveCombatEnemy && this.pendingSpawns.length > 0) {
        let minDelay = Infinity;
        for (const sp of this.pendingSpawns) {
          if (sp.delay < minDelay) minDelay = sp.delay;
        }
        if (minDelay > LOCK_EMPTY_SPAWN_LEAD_SEC) {
          const shift = minDelay - LOCK_EMPTY_SPAWN_LEAD_SEC;
          for (const sp of this.pendingSpawns) sp.delay -= shift;
        }
      }
      // W6-M6 S7: some lock arenas also require specific props (keel charges) to be destroyed
      const propsLeft = !!lockEnc.clearProps?.some((k) => this.props.some((pr) => pr.alive && pr.kind === k));
      if (!hasLiveCombatEnemy && this.pendingSpawns.length === 0 && !propsLeft) { // W6-M4 S4: idle-skit goats never block a lock clear
        const wasMidBoss = !!this.activeLockEncounter.isMidBossZone;
        this.activeLockEncounter.cleared = true;
        logEvent(this, 'lock_end', this.activeLockEncounter.id);
        this.activeLockEncounter = null;
        this.timer = Math.min(99, this.timer + (wasMidBoss ? 35 : 25));
        this.showGoArrow = true;
        this.goArrowTimer = 3.2;
        this.audio.playPickup(wasMidBoss);
        if (wasMidBoss) {
          this.showBanner('MID-BOSS DEFEATED!', '防线突破，补给已空投！', '#8eff6b', 2.0);
          if (this.slug.active) {
            this.slug.hp = this.slug.maxHp;
            this.slug.cannonAmmo = Math.max(this.slug.cannonAmmo, 14);
          }
          this._spawnPickup('MEDKIT', this.player.x + 70, this.player.y - 60);
          this._spawnPickup('SHIELD', this.player.x + 125, this.player.y - 60);
        }
      }
    }
  }

  // W6-M4 S3: startle reaction ("!" + hop + dropped mug). Shared by first-sight discovery and idle-skit interrupts (S4).
  _goatStartle(e, dur = 0.4) {
    e.alertT = dur;
    e.alertDur = dur;
    e.vx = 0;
    e.windupTimer = 0;
    e._fireNow = false;
    const imgs = this.assets && this.assets.images;
    const mugImg = imgs && imgs.m4_tin_mug;
    const startleImg = imgs && imgs.m4_goat_startle;
    const plainGoat = e.type !== 'wizard' && !['shield', 'pyro', 'diver', 'jet', 'astro'].includes(e.type);
    e._startleArt = !!(plainGoat && mugImg && mugImg.naturalWidth && startleImg && startleImg.naturalWidth);
    if (e._startleArt) {
      const dir = e.facing === 1 ? 1 : -1;
      this.droppedProps.push({
        x: e.x + dir * 16, y: e.y - 58, vx: dir * (40 + this.nextFxRandom() * 50), vy: -260,
        rot: 0, vr: (this.nextFxRandom() < 0.5 ? -1 : 1) * 9, groundY: e.y, age: 0, life: 1.5, bounced: false, key: 'm4_tin_mug',
      });
    }
  }

  _spawnEnemy(sp) {
    const hpTable = {
      rifle: 3, charger: 5, bazooka: 4, shield: 7, pyro: 5,
      turret: 8, diver: 4, jet: 4, astro: 5, ufo: 6, mech: 10, bunker: 22, wizard: 6,
    };
    const sizeTable = {
      charger: [68, 76], turret: [76, 72], bunker: [108, 96], ufo: [78, 56], mech: [74, 96], shield: [64, 88],
    };
    const isMid = !!sp.isMidBoss;
    const rawHp = sp.midBossHp || hpTable[sp.type] || 4;
    const hpMult = getDifficultyProfile(this).enemyHpMult || 1.0;
    const baseHp = Math.max(1, Math.round(rawHp * hpMult));
    const [bw, bh] = sizeTable[sp.type] || [56, 86];
    this.enemies.push({
      type: sp.type,
      x: sp.x,
      y: sp.y,
      baseX: sp.x,
      baseY: sp.y,
      phase: this.nextRandom() * Math.PI * 2,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: baseHp,
      maxHp: baseHp,
      w: isMid ? Math.round(bw * 1.35) : bw,
      h: isMid ? Math.round(bh * 1.35) : bh,
      aiTimer: 0.45 + this.nextRandom() * 0.7,
      spawnCd: 3.4,
      spawnType: sp.spawnType || 'rifle',
      isMidBoss: isMid,
      midBossName: sp.midBossName || '',
      shootAnim: 0,
      animTimer: this.nextFxRandom() * 4,
      flash: 0,
      parachute: !!sp.parachute,
      swim: !!sp.swim,
      cryo: !!sp.cryo, // W6-M8: frost goat - every 3rd shot is an ice shard
      // W4-M1/M2: knockback, hit squash, telegraph windup & entry animation
      knockVx: 0,
      hitSquash: 0,
      windupTimer: 0,
      windupMax: 0,
      enterTimer: 0,
      enterDash: false,
      discovered: !!sp.discovered, // W6-M4 S3: false -> startle reaction on first sight
      alertT: 0,
    });
    const ne = this.enemies[this.enemies.length - 1];
    const ENTRY_TYPES = new Set(['rifle', 'charger', 'bazooka', 'shield', 'pyro', 'astro', 'mech', 'diver']);
    if (ENTRY_TYPES.has(ne.type) && !ne.parachute && !ne.swim && !ne.isMidBoss) {
      ne.enterTimer = 0.35;
      // Spawned beyond the right screen edge -> dash in; otherwise a short hop-in landing (visual)
      // (debug/test spawns pass exactPos to keep precise coordinates)
      ne.enterDash = !sp.exactPos && ne.x > this.camX + VIEW_WIDTH - 30;
    }
  }

  // W4-M2: two-stage attack rhythm — windup telegraph first, the actual shot fires only when windup completes
  _enemyFireGate(e, inRange) {
    if (this.banner?.major && this.banner.timer > 0) return false;
    if (e._fireNow) {
      e._fireNow = false;
      this.audio.playEnemyShot(e.type, e.x - this.player.x);
      return true;
    }
    if (e.windupTimer > 0 || e.enterTimer > 0) return false;
    const isWide = e.type === 'bunker' || e.type === 'turret';
    const inView = e.x >= this.camX + ENEMY_FIRE_VIEW_PAD &&
      e.x <= this.camX + VIEW_WIDTH + (isWide ? HEAVY_FIRE_VIEW_PAD : -ENEMY_FIRE_VIEW_PAD);
    if (e.aiTimer <= 0 && inRange && inView) {
      const heavy = e.type === 'bazooka' || e.type === 'mech' || e.type === 'bunker';
      e.windupTimer = heavy ? 0.38 : 0.30;
      e.windupMax = e.windupTimer;
      this.audio.playEnemyTelegraph(e.type);
    }
    return false;
  }

  getStageIsolation() {
    const iso = getMechanicIsolation(this);
    const zi = getZoneIsolation(this);
    return zi ? { ...iso, ...zi } : iso;
  }

  getActivePlatforms() {
    return getActivePlatforms(this);
  }

  _getEffectiveLockCamX(enc = this.activeLockEncounter) {
    if (!enc || enc.lockCamX === null || enc.lockCamX === undefined) return null;
    return Math.max(0, Math.min(this.camMaxX, enc.lockCamX));
  }

  _getPlayerBoundsX() {
    if (this.zoneCam) return { minX: this.zoneCam.minX + 20, maxX: this.zoneCam.minX + 940 };
    if (this.mode?.type === 'endless') return { minX: 32, maxX: VIEW_WIDTH - 32 };
    const worldMaxX = this.stageLength - 36;
    const minX = Math.min(worldMaxX - 80, this.camX + 32);
    if (this.activeLockEncounter) {
      const effLock = this._getEffectiveLockCamX(this.activeLockEncounter);
      const lockMaxX = Math.min(worldMaxX, effLock + VIEW_WIDTH - 36);
      // Safety net: if a non-boss lock zone was somehow left behind the camera, release it instead of pinning player!
      if (!this.activeLockEncounter.isBossZone && lockMaxX < minX + 64) {
        this.activeLockEncounter.cleared = true;
        this.activeLockEncounter = null;
        return { minX, maxX: worldMaxX };
      }
      return { minX, maxX: Math.max(minX + 64, lockMaxX) };
    }
    return { minX, maxX: worldMaxX };
  }

  // W4-M3: HUD heart shake/shards, red hurt pulse, low-HP warning, aim lock anim, barrel fuses (visual timers on raw dt)
  _updateFeedbackFx(dt) {
    if (this.hurtPulse > 0) this.hurtPulse = Math.max(0, this.hurtPulse - dt);
    if (this.hudHeartShake > 0) this.hudHeartShake = Math.max(0, this.hudHeartShake - dt);
    if (this.hudLivesFlash > 0) this.hudLivesFlash = Math.max(0, this.hudLivesFlash - dt);
    if (this._touchDimHintCd > 0) this._touchDimHintCd = Math.max(0, this._touchDimHintCd - dt);
    if (this.aimLockAnim > 0) this.aimLockAnim = Math.max(0, this.aimLockAnim - dt);
    if (this.hudFx && this.hudFx.length) {
      for (let i = this.hudFx.length - 1; i >= 0; i--) {
        const f = this.hudFx[i];
        f.life -= dt;
        f.vy += 520 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rot += f.vrot * dt;
        if (f.life <= 0) this.hudFx.splice(i, 1);
      }
    }
    const p = this.player;
    this.lowHpWarn = Boolean(p && this.state === 'playing' && !p.inSlug && p.hp > 0 && p.hp <= (getHpTierId(this) === 'casual' ? 30 : heartUnit(this, p) + 0.01));
  }

  _spawnHeartShards(prevHp, newHp) {
    if (!this.hudFx) this.hudFx = [];
    const totalHearts = Math.max(1, getPlayerHearts(this, this.player));
    const per = (this.player.maxHp || 100) / totalHearts;
    for (let i = 0; i < totalHearts; i++) {
      const lo = i * per;
      const hi = lo + per;
      const before = Math.max(0, Math.min(per, prevHp - lo));
      const after = Math.max(0, Math.min(per, newHp - lo));
      if (before <= after) continue;
      const cx = 86 + i * 19;
      const cy = 45;
      const n = after <= 0 ? 7 : 4;
      for (let k = 0; k < n; k++) {
        const a = -Math.PI * 0.5 + (this.nextFxRandom() - 0.5) * 2.4;
        const sp = 70 + this.nextFxRandom() * 140;
        this.hudFx.push({
          x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          rot: 0, vrot: (this.nextFxRandom() - 0.5) * 18,
          size: 2.5 + this.nextFxRandom() * 2.5,
          color: k % 2 === 0 ? '#ff3b4a' : '#ffd0d0',
          life: 0.5 + this.nextFxRandom() * 0.25,
        });
      }
      if (hi > newHp && lo < prevHp) this.hudHeartIdx = i;
    }
  }

  // W4-M3.3: barrel hiss fuse -> staggered chain detonation (boom -> BOOM -> KABOOM!)
  _updateBarrelFuses(dt) {
    for (const prop of this.props) {
      if (!prop.alive || prop.kind !== 'barrel' || !(prop.igniteTimer > 0)) continue;
      prop.igniteTimer -= dt;
      if (this.nextFxRandom() < 0.5) this.particles.spawnHitSparks(prop.x + (this.nextFxRandom() - 0.5) * 16, prop.y - (prop.h || 56) + 4, '#ffb13b', 1);
      if (this.nextFxRandom() < 0.25) this.particles.spawnFlamePuff(prop.x, prop.y - (prop.h || 56), 0, -60, 7);
      if (prop.igniteTimer <= 0) this._explodeBarrel(prop);
    }
  }

  _explodeBarrel(prop) {
    if (!prop.alive) return;
    prop.alive = false;
    prop.igniteTimer = 0;
    const lvl = prop.chainLevel || 0;
    const words = ['boom', 'BOOM!', 'KABOOM!!'];
    this.particles.addPopup(prop.x, prop.y - 70, words[Math.min(2, lvl)], lvl >= 2 ? '#ff5a2e' : '#ffb13b', 1 + Math.min(2, lvl) * 0.35);
    if (this.juice) this.juice.screenFlash = Math.max(this.juice.screenFlash || 0, 0.05 + Math.min(2, lvl) * 0.03);
    this._pendingChainLevel = lvl + 1;
    this._detonateExplosion(prop.x, prop.y - 28, 130, 14, true, this.stage?.id === 'ocean' ? 'barrel' : 'explosion');
    this._pendingChainLevel = 0;
  }

  // ==================== W4-M4: PLAYGROUND TERRAIN & WATCHTOWERS ====================
  _spawnBiomeKick(x, n = 2) {
    const sid = this.stage?.id;
    const col = sid === 'valley' ? '#7ccf4a' : sid === 'desert' ? '#e6c27a' : sid === 'oasis' ? '#8fe3ff'
      : sid === 'cave' ? '#a08f7c' : sid === 'ocean' ? '#cfeeff' : null;
    if (!col || this.getStageIsolation().hideStageGround) return;
    this.particles.spawnHitSparks(x, GROUND_Y - 3, col, n);
  }

  // W6-M5 S4: per-style debris (wood = original splinters + dust)
  _towerDebris(t) {
    const T = {
      wood: { wood: true, dust: '#cbb894', spark: '#d29349' },
      sandstone: { wood: false, dust: '#e0c48a', spark: '#e6c27a' },
      reed: { wood: true, dust: '#a8c878', spark: '#9bd36a' },
      mine: { wood: true, dust: '#8f8070', spark: '#ffd36a' },
      crowsnest: { wood: true, dust: '#cfeeff', spark: '#e9f2ff' },
      coral: { wood: false, dust: '#f2a0a8', spark: '#ff7aa8' },
      gantry: { wood: false, dust: '#b7c6d6', spark: '#ffcf5a' },
      pylon: { wood: false, dust: '#7fb8d8', spark: '#5cf2ff' },
    };
    return T[t.style] || T.wood;
  }

  _collapseWatchtower(t) {
    t.state = 'collapsing';
    t.alive = false;
    t.collapseT = 0;
    t.collapseDir = (t.fallDir === 1 || t.fallDir === -1) ? t.fallDir : (t.x >= this.player.x ? 1 : -1);
    this.hitStop = Math.max(this.hitStop, 0.045);
    this.shake = Math.max(this.shake, 10);
    const deb = this._towerDebris(t);
    for (let k = 0; k < 3; k++) {
      const bx = t.x + (k - 1) * 18;
      const by = t.y - 30 - k * 45;
      if (deb.wood) this.particles.spawnWoodSplinters(bx, by);
      else this.particles.spawnHitSparks(bx, by, deb.spark, 9);
    }
    this.particles.spawnDust(t.x, t.y, 14, deb.dust);
    this.audio.playTimber();
    this.audio.playCrateSmash();
    this.addScore(400, t.x, t.y - 170, 'TIMBER! +400', '#ffb13b');
    const quips = ['咩啊啊！', '我的塔！', '谁拆的？！', '要掉啦！'];
    for (const e of this.enemies) {
      if (e.towerRef !== t) continue;
      e.towerFalling = true;
      e.vy = -140;
      e.towerFallVx = t.collapseDir * 110;
      const q = quips[Math.floor(this.nextFxRandom() * quips.length)];
      this.particles.addPopup(e.x, e.y - 100, q, '#ffffff', 1.05);
      this.audio.playGoatBleat('death', this.nextFxRandom());
    }
  }

  // W6-M5 S4: reward once the tower has finished falling (drops in the fall direction, or a walkable fallen deck)
  _towerReward(t) {
    if (t.rewarded) return;
    t.rewarded = true;
    const dir = t.collapseDir || 1;
    if (Array.isArray(t.drops)) {
      t.drops.forEach((kind, i) => this._spawnPickup(kind, t.x + dir * (70 + i * 42), t.y - 70));
    }
    if (t.shortcut) {
      const w = t.shortcut.w || 130;
      const x = dir > 0 ? t.x + 8 : t.x - 8 - w;
      this.platforms.push({ x, y: GROUND_Y - 40, w, style: t.shortcut.style || 'wood', noDraw: true, fromTower: true });
      this.particles.addPopup(t.x + dir * (8 + w / 2), GROUND_Y - 90, '倒塌的塔身成了跳板！', '#ffd56b', 1.0);
    }
  }

  _updateTerrainFeatures(dt) {
    const p = this.player;
    const iso = this.getStageIsolation();
    // Watchtowers: spawn rider when in view, animate collapse
    if (!iso.hideStageProps) {
      for (const t of this.props) {
        if (t.kind !== 'watchtower') continue;
        if (t.wobble > 0) t.wobble = Math.max(0, t.wobble - dt);
        if (t.state === 'collapsing') {
          t.collapseT += dt;
          if (t.collapseT >= 0.9) {
            t.state = 'collapsed';
            this.particles.spawnDust(t.x + t.collapseDir * 80, t.y, 12, this._towerDebris(t).dust);
            this.shake = Math.max(this.shake, 6);
            this._towerReward(t);
          }
          continue;
        }
        if (t.state === 'collapsed') continue;
        if (!t.state) t.state = 'standing';
        if (t.rider && !t.riderDefeated && t.x > this.camX - 80 && t.x < this.camX + VIEW_WIDTH + 60
          && !this.enemies.some((e) => e.towerRef === t)) {
          this._spawnEnemy({ type: t.rider, x: t.x, y: t.deckY, exactPos: true });
          const r = this.enemies[this.enemies.length - 1];
          r.towerRef = t;
          r.enterTimer = 0;
          r.facing = -1;
        }
      }
    }
    if (iso.hideStageHazards) { p.inMud = false; return; }
    let inMud = false;
    for (const h of this.hazards) {
      if (h.kind === 'bounce_pad') {
        if (h.squash > 0) h.squash = Math.max(0, h.squash - dt);
        if (!p.inSlug && p.onGround && p.y >= GROUND_Y - 2 && p.x >= h.x && p.x <= h.x + h.w) {
          p.vy = -(h.power || 760);
          p.onGround = false;
          p.coyoteTimer = 0;
          p.squashX = 0.78;
          p.squashY = 1.28;
          h.squash = 0.3;
          this.audio.playBounce();
          this.particles.spawnHitSparks(h.x + h.w * 0.5, GROUND_Y - 6, '#9dff6b', 8);
          this.particles.addPopup(p.x, p.y - 96, '咚！', '#9dff6b', 1.2);
        }
      } else if (h.kind === 'mud_pool') {
        if (!p.inSlug && p.onGround && p.y >= GROUND_Y - 2 && p.x >= h.x && p.x <= h.x + h.w) {
          inMud = true;
          if (!p.inMud) {
            this.audio.playSplash(true);
            for (let k = 0; k < 2; k++) this.particles.spawnHitSparks(p.x, GROUND_Y - 4, '#8a6236', 6);
          } else if (Math.abs(p.vx) > 40 && this.nextFxRandom() < 0.18) {
            this.particles.spawnHitSparks(p.x, GROUND_Y - 4, '#9c7444', 2);
            this.audio.playSplash(false);
          }
        }
      }
    }
    p.inMud = inMud;
  }

  _updateTowerRiders(dt) {
    for (const e of this.enemies.slice()) {
      const t = e.towerRef;
      if (!t) continue;
      if (!e.towerFalling && (!t.state || t.state === 'standing')) {
        e.x = Math.max(t.x - 28, Math.min(t.x + 28, e.x));
        e.y = t.deckY;
        e.vx = 0;
        continue;
      }
      e.towerFalling = true;
      e.windupTimer = 0;
      e._fireNow = false;
      e.vy = (e.vy || 0) + this.gravity * dt;
      e.y += e.vy * dt;
      e.x += (e.towerFallVx || 0) * dt;
      e.stunTimer = Math.max(e.stunTimer || 0, 0.2);
      if (e.y >= GROUND_Y) {
        e.y = GROUND_Y;
        e.vy = 0;
        e.towerRef = null;
        e.towerFalling = false;
        e.baseY = GROUND_Y;
        this.particles.spawnDust(e.x, GROUND_Y, 8);
        this.audio.playLand(true);
        e.stunTimer = 1.2;
        this._damageEnemy(e, 4, e.towerFallVx || 0, true, 'normal');
      }
    }
  }

  _updateStageHazards(dt) {
    const p = this.player;
    const iso = this.getStageIsolation();
    if (iso.hideStageHazards) return;

    // Periodic Biome Tactical Events (Desert Sandstorm Gusts, Ocean Naval Artillery, Space Meteors!)
    this.stageEventTimer -= dt;
    if (this.stage.sandWind && !this.boss.active) {
      if (this.sandWindActive > 0) {
        this.sandWindActive = Math.max(0, this.sandWindActive - dt);
        const windPush = p.y < GROUND_Y - DESERT_HIGH_GROUND_OFFSET ? DESERT_SAND_WIND_HIGH_PUSH : DESERT_SAND_WIND_PUSH;
        if (!p.inSlug) p.x = Math.max(this.camX + 32, p.x - windPush * dt);
      }
    } else if (this.stage.navalArtillery && !this.boss.active && this.stageEventTimer <= 0) {
      this.stageEventTimer = 7.2;
      const tx = Math.max(this.camX + 80, Math.min(this.camX + VIEW_WIDTH - 80, p.x + (this.nextRandom() - 0.3) * 180));
      this.bossHazards.push({ kind: 'artillery', x: tx, timer: 1.05 });
    } else if (this.stage.meteorShower && !this.boss.active && this.stageEventTimer <= 0) {
      this.stageEventTimer = 6.2;
      const tx = Math.max(this.camX + 80, Math.min(this.camX + VIEW_WIDTH - 80, p.x + (this.nextRandom() - 0.3) * 220));
      this.bossHazards.push({ kind: 'meteor', x: tx, timer: 0.95 });
    }

    for (const h of this.hazards) {
      if (h.kind === 'quicksand') {
        if (!p.inSlug && p.onGround && p.y >= GROUND_Y - 4 && p.x >= h.x && p.x <= h.x + h.w) {
          const sandDrag = hasAbility(this, 'water_master') ? FROG_ABILITIES_CFG.WATER_MASTER_QUICKSAND_DRAG : 0.52;
          p.x -= p.vx * sandDrag * dt; // Slows movement in quicksand — jump over or take upper pyramid route!
          if (this.nextFxRandom() < 0.2) this.particles.spawnDust(p.x, GROUND_Y, 1, '#e6b85c');
        }
      } else if (h.kind === 'geyser') {
        const active = Math.sin(this.time * 1.9 + h.phase) > -0.45;
        h.active = active;
        // W6-M9 S10d: a frozen frog is a dead-weight ice block (no jump, half speed) and is not lifted either.
        // Deepsea's x=1230 geyser sits right in front of the M8 ice wall; lifting the block there made the
        // breakout burst land ~300px above the wall depending on the geyser phase (flaky wall break).
        if (active && p.form !== 'frozen' && Math.abs(p.x - (h.x + h.w * 0.5)) < h.w * 0.58 && p.y > 205) {
          const boostVy = h.style === 'steam' ? -340 : (h.underwater ? -420 : (p.y < 265 ? -440 : -620));
          p.vy = Math.min(p.vy, boostVy);
          p.geyserBoost = 0.32;
          p.onGround = false;
          if (this.nextFxRandom() < 0.28) this.particles.spawnBubble(p.x, p.y - 10, 5);
        }
      } else if (h.kind === 'stalactite_trap' && h.alive) {
        if (h.falling) {
          h.vy += 1200 * dt;
          h.y += h.vy * dt;
          // Crushes ANY enemy underneath for massive tactical payoff!
          for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (Math.abs(e.x - h.x) < 62 && Math.abs((e.y - e.h * 0.5) - h.y) < 55) {
              this._damageEnemy(e, 26, 0, true, 'stalactite');
              this.particles.addPopup(e.x, e.y - 95, 'CRUSHED! 落石秒杀!', '#88f0ff', 1.3);
            }
          }
          if (h.y >= GROUND_Y - 12) {
            h.alive = false;
            this._detonateExplosion(h.x, GROUND_Y - 14, 95, 16, false, 'stalactite');
          }
        }
      } else if (h.kind === 'mine' && h.alive) {
        h.bob += dt * 2.4;
        const my = h.y + Math.sin(h.bob) * 18;
        if (Math.abs(p.x - h.x) < 38 - (22 - this._playerHurtBox().halfW) && Math.abs((p.y - 44 * this._playerHurtBox().scale) - my) < 42) {
          h.alive = false;
          this._detonateExplosion(h.x, my, 130, 18, true, 'mine');
          this.hurtPlayer(20, { heavy: true });
        }
      } else if (h.kind === 'laser_gate') {
        const cyc = (this.time + h.phase) % h.period;
        h.on = cyc < h.period * 0.55;
        if (h.on && Math.abs(p.x - h.x) < 22 - (22 - this._playerHurtBox().halfW) && p.y > 210) {
          this.hurtPlayer(16);
        }
      }
    }
  }

  _startBossFight() {
    this.boss.active = true;
    this.sandWindActive = 0;
    if (this.mechanic?.id === 'desert') {
      this.mechanic.sandstormActiveLeft = 0;
      this.mechanic.sandstormMaskActive = false;
    }
    logEvent(this, 'boss', this.stage.id);
    this.boss.state = 'enter';
    this.boss.stateTimer = 2.0;
    this.boss.x = this.stageLength + 180;
    initBossController(this);
    this.timer = Math.min(99, Math.max(this.timer, 65));
    this.showBanner('WARNING!!', `${this.stage.boss.name} 出现！`, '#ff4738', 2.0, 'warning', { major: true });
    this.audio.playBossWarning();
    this.audio?.announce('boss');
    this.audio.startBgm(this.stage.bossBgmKey);
    this.shake = Math.max(this.shake, 9);
    triggerBossIntroZoom(this);
  }

  // ==================== PLAYER & VEHICLES ====================

  _updatePlayer(dt) {
    const p = this.player;
    if (this.state === 'victory_seq') {
      if (p.form) exitForm(this, 'stage_end');
      p.vx = 0;
      p.crouching = false;
      p.inSlug = false;
      return;
    }

    if (p.invuln > 0) p.invuln -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.throwAnim > 0) p.throwAnim -= dt;
    if (p.formNoThrowCd > 0) p.formNoThrowCd -= dt;
    if (p.tongueAnim > 0) p.tongueAnim -= dt;
    if (p.flash > 0) p.flash -= dt;
    if (p.dropTimer > 0) p.dropTimer -= dt;
    if (p.geyserBoost > 0) p.geyserBoost -= dt;
    if (p.overdrive > 0) p.overdrive = Math.max(0, p.overdrive - dt);
    // W4-M1: spring squash/stretch back to 1.0, decay gun kick & step/brake cooldowns
    const sqK = Math.min(1, dt * 16);
    p.squashX = (p.squashX ?? 1) + (1 - (p.squashX ?? 1)) * sqK;
    p.squashY = (p.squashY ?? 1) + (1 - (p.squashY ?? 1)) * sqK;
    if (p.kickVisual > 0) p.kickVisual = Math.max(0, p.kickVisual - dt * 9);
    if (p.hurtAnim > 0) p.hurtAnim = Math.max(0, p.hurtAnim - dt);
    if (p.landAnim > 0) p.landAnim = Math.max(0, p.landAnim - dt);
    if (p.fireAnim > 0) p.fireAnim = Math.max(0, p.fireAnim - dt);
    if (p.stepSoundCd > 0) p.stepSoundCd -= dt;
    if (p.brakeDustCd > 0) p.brakeDustCd -= dt;

    // Enter / Exit Vehicle! (Press E to toggle, OR simply walk onto an unoccupied vehicle to auto-board!)
    if (this.slug.ejectCd > 0) this.slug.ejectCd -= dt;
    const nearSlug = !p.form && this.slug.active && !this.slug.ram && Math.abs(p.x - this.slug.x) < 95 && Math.abs(p.y - this.slug.y) < 88;
    const touchSlug = !p.form && this.slug.active && !this.slug.ram && (p.onGround || p.vy >= VEHICLE_AUTOBOARD_RISE_VY) && Math.abs(p.x - this.slug.x) < 46 && Math.abs(p.y - this.slug.y) < 56;

    if (this.input.vehicleRamPressed) {
      if (p.inSlug && this.slug.active) {
        tryVehicleRam(this); // W6-M7 S1b: F = abandon-vehicle ram
      } else if (this.input.touchMode && (this._touchDimHintCd || 0) <= 0) {
        this._touchDimHintCd = 1.2;
        this.particles.addPopup(p.x, p.y - 84, '驾驶载具可用', '#ffd98a', 1.0);
      }
    }
    if (this.input.slugTogglePressed) {
      if (p.inSlug) {
        this._ejectFromSlug(false);
      } else if (nearSlug) {
        this._boardSlug();
      } else if (this.input.touchMode && (this._touchDimHintCd || 0) <= 0) {
        this._touchDimHintCd = 1.2;
        this.particles.addPopup(p.x, p.y - 84, '靠近载具可用', '#ffd98a', 1.0);
      }
    } else if (!p.inSlug && touchSlug && this.slug.ejectCd <= 0) {
      this._boardSlug();
    }

    // T2: Tongue system (grapple swing overrides normal player movement when attached)
    const tongueHandledPhysics = updateTongue(this, dt);
    if (tongueHandledPhysics) {
      const { minX, maxX } = this._getPlayerBoundsX();
      p.x = Math.max(minX, Math.min(maxX, p.x));
      this._updateAimVector(0);
      this._updatePlayerFire(dt);
      return;
    }
    // W6-M8: transformation tick (tadpole takes over movement; frozen only scales it)
    if (updateForm(this, dt)) {
      const { minX: fMinX, maxX: fMaxX } = this._getPlayerBoundsX();
      p.x = Math.max(fMinX, Math.min(fMaxX, p.x));
      this._updateAimVector(0);
      updateCharacterEffects(this, dt);
      this._updatePlayerFire(dt);
      return;
    }

    const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    // W4-M3: backpedal-fire — holding fire on a locked target ahead keeps the frog facing it while retreating,
    // but releases immediately if a rear threat enters 240px or reverse direction is held >= 0.35s
    let strafeLock = this.autoAim && this.input.fireHeld && !this.input.usingMouseAim && this.aimLockTarget
      && Math.sign(this.aimLockTarget.x - p.x) === p.facing && Math.abs(this.aimLockTarget.x - p.x) < 560;
    if (strafeLock && moveDir === -p.facing) {
      p._strafeBackSec = (p._strafeBackSec || 0) + dt;
      const rearThreat = this.enemies.some((e) => {
        if (e.dead || e.hp <= 0) return false;
        const dx = (e.x - p.x) * (-p.facing);
        return dx > 0 && dx <= STRAFE_REAR_THREAT_RANGE;
      });
      if (rearThreat || p._strafeBackSec >= STRAFE_BACK_BREAK_SEC) {
        strafeLock = false;
        p._strafeBackSec = 0;
      }
    } else {
      p._strafeBackSec = 0;
    }
    if (moveDir !== 0 && !(strafeLock && moveDir === -p.facing)) p.facing = moveDir;

    // Special 8-way FREE FLIGHT mode when piloting Sky/Astro Slug Jet OR Underwater Aqua Slug Sub!
    const isFlyingVehicle = isFreeFlight(this);

    if (isFlyingVehicle) {
      const vdef = vehicleDef(this.slug.vehicleType);
      const spd = vdef.speed;
      const vertDir = (this.input.downKey ? 1 : 0) - (this.input.up || this.input.jumpHeld ? 1 : 0);
      if (vdef.move === 'hover') {
        updateDragonflyDive(this, dt, moveDir, vertDir); // W6-M7 S5: inertial hover + dive (sets p.vx/p.vy)
      } else {
        p.vx = moveDir * spd;
        p.vy = vertDir * (vdef.vSpeed || 255);
        if (vdef.unique === 'afterburner') updateJetAfterburner(this, dt, moveDir); // W6-M7 S6
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.y = Math.max(this.mechanic?.cabin ? CABIN_CEIL_Y : 105, Math.min(GROUND_Y, p.y));
      p.onGround = p.y >= GROUND_Y - 2;
      p.crouching = false;
      this._updateAimVector(vertDir * 0.35);
      if (this.nextFxRandom() < chance60(0.45, dt)) {
        if (vehicleDef(this.slug.vehicleType).move === 'swim') this.particles.spawnBubble(p.x - p.facing * 52, p.y - 45);
        else this.particles.spawnHitSparks(p.x - p.facing * 58, p.y - 46, '#5cf2ff', 1);
      }
    } else {
      const { minX: minXPre, maxX: maxXPre } = this._getPlayerBoundsX();
      const abPre = updateFrogAbilitiesPreMove(this, dt, minXPre, maxXPre);
      const vjo = vehicleJumpOverride(this, dt); // W6-M7 S2: grasshopper charge jump
      const bo = updateBeetle(this, dt); // W6-M7 S4: beetle burrow

      const baseSpeed = p.inSlug ? (vehicleSpeedOverride(this) ?? vehicleDef(this.slug.vehicleType).speed) : (p.crouching && p.onGround ? 105 : 260);
      const mudMult = p.inMud ? (hasAbility(this, 'water_master') ? FROG_ABILITIES_CFG.WATER_MASTER_MUD_MULT : 0.5) : 1;
      const wallKickSpeedMult = (!p.inSlug && (p.wallKickBoostTimer || 0) > 0) ? DOJO_PASSIVE_CFG.TREE_LV2_WALL_SPEED_MULT : 1;
      const speed = baseSpeed * (abPre.speedMult || 1) * mudMult * wallKickSpeedMult * getFormMoveMult(this);
      if (!(this.abilities && this.abilities.wallKickLock > 0)) {
        // W4-M1: smooth inertia — snappy ground accel (~0.1s to full speed), crisp braking, softer air control
        const targetVx = vjo.charging ? moveDir * speed * HOP_CHARGE_MOVE_MULT : (bo.forceDir || moveDir) * speed;
        const reversing = moveDir !== 0 && Math.sign(p.vx) === -moveDir;
        let rate = p.onGround ? (moveDir !== 0 ? 2400 : 2800) : 1650;
        if (!p.onGround && moveDir !== 0 && Math.sign(p.vx) === moveDir && Math.abs(p.vx) > speed) {
          rate = AIR_MOMENTUM_DRAG;
        }
        if (reversing) rate += p.onGround ? 2800 : 900;
        const skimGlide = isSkimming(this); // W6-M7 S3: strider glides on the water (slow accel, long coast)
        if (skimGlide) rate = moveDir !== 0 ? 1400 : 600;
        if (reversing && p.onGround && Math.abs(p.vx) > 150 && !this.stage.swimMode && p.brakeDustCd <= 0) {
          this.particles.spawnDust(p.x, p.y, 4);
          p.brakeDustCd = 0.25;
        }
        const diff = targetVx - p.vx;
        const stepV = rate * dt;
        p.vx = Math.abs(diff) <= stepV ? targetVx : p.vx + Math.sign(diff) * stepV;
      }
      p.crouching = !p.inSlug && this.input.downKey && p.onGround;

      // Double-tap S / Down Arrow drops cleanly through one-way platforms!
      if (this.input.downPressed && p.onGround && p.y < GROUND_Y - 4) {
        const dropWin = this.input.touchMode ? PLATFORM_DROP_TAP_WINDOW_TOUCH : PLATFORM_DROP_TAP_WINDOW;
        if (this.time - p.lastDownTap < dropWin) {
          p.dropTimer = 0.24;
          p.onGround = false;
          p.y += 4;
        }
        p.lastDownTap = this.time;
      }

      this._updateAimVector(0);

      if (p.onGround) {
        p.coyoteTimer = 0.09;
        p.jetFuel = 3;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.input.jumpPressed && !vjo.skipPress && !bo.skipPress && !abPre.wallHandledJump && !abPre.slamHandledJump && !formBlocksJump(this)) {
        if (this.input.downKey && p.onGround && p.y < GROUND_Y - 4 && !(this.abilities && this.abilities.chargeReady)) {
          p.dropTimer = 0.22;
          p.onGround = false;
          p.y += 4;
        } else if (p.coyoteTimer > 0) {
          p.jumpBuffer = 0.11;
        } else if (this.stage.swimMode) {
          p.vy = -370;
          p.onGround = false;
          this.audio.playJump(true);
          this.particles.spawnBubble(p.x, p.y - 20, 5);
          this.particles.spawnBubble(p.x - p.facing * 12, p.y - 12, 4);
        } else if ((p.hasJetpack || this.stage.lowGrav) && p.jetFuel > 0) {
          p.vy = this.stage.lowGrav ? -445 : -510;
          p.jetFuel -= 1;
          p.onGround = false;
          p.squashX = 0.88; p.squashY = 1.14;
          this.audio.playJetpack();
          this.particles.spawnFlamePuff(p.x - p.facing * 10, p.y - 14, -p.vx * 0.2, 160, 12);
        } else {
          p.jumpBuffer = 0.11;
        }
      } else if (!abPre.wallHandledJump && !abPre.slamHandledJump) {
        p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      }

      if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
        const ch = getSelectedCharacter(this);
        const baseJumpPower = (this.stage.swimMode ? -430 : this.stage.lowGrav ? -505 : (p.inSlug ? vehicleDef(this.slug.vehicleType).jumpVy : -615)) * (p.inSlug ? 1 : ch.jumpMult * (p.extraJumpMult || 1));
        p.vy = applyChargeJumpPower(this, baseJumpPower);
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        // W4-M1: take-off stretch
        p.squashX = 0.80;
        p.squashY = 1.24;
        this.audio.playJump(this.stage.swimMode);
        if (this.stage.swimMode) this.particles.spawnBubble(p.x, p.y - 10, 5);
        else this.particles.spawnDust(p.x, p.y, 6);
      }

      if (!this.input.jumpHeld && p.vy < -230 && !this.stage.swimMode && !(p.geyserBoost > 0) && !(this.abilities && this.abilities.chargingJumpBoost) && !(p.inSlug && this.slug.sp?.noCut)) {
        p.vy *= damp60(0.88, dt);
      }

      const prevX = p.x;
      const prevY = p.y;
      const prevVy = p.vy;
      if (!(this.abilities && this.abilities.wallClinging)) {
        p.vy += this.gravity * dt;
      }
      if (this.stage.swimMode && p.vy > 260) p.vy = 260;
      p.x += p.vx * dt;
      // Trapezoidal vertical integration keeps jump arcs identical across 30/60/120/240Hz
      p.y += (prevVy + p.vy) * 0.5 * dt;
      // W4-M1: recoil impulse integrates as velocity and damps out in ~0.12s (bounds-clamped below)
      if (p.recoilVx) {
        p.x += p.recoilVx * dt;
        p.recoilVx *= Math.pow(0.0004, dt);
        if (Math.abs(p.recoilVx) < 3) p.recoilVx = 0;
      }
      const preLandVy = p.vy;

      const iso = this.getStageIsolation();
      if (!iso.hideStageProps) {
        for (const prop of this.props) {
          if (!prop.alive || !WALL_KINDS.includes(prop.kind) || isBurrowed(this)) continue;
          const propH = prop.h || (prop.kind === 'cover_wall' ? 58 : 110);
          const halfW = (prop.w || 42) * 0.5 + 18;
          if (p.y > prop.y - propH + 12 && p.y - 70 < prop.y) {
            if (Math.abs(p.x - prop.x) < halfW) {
              let pushLeft = prevX <= prop.x;
              if (pushLeft && prop.x - halfW < minXPre) pushLeft = false;
              else if (!pushLeft && prop.x + halfW > maxXPre) pushLeft = true;
              p.x = pushLeft ? prop.x - halfW : prop.x + halfW;
              p.vx = 0;
            }
          }
        }
      }

      const wasOnGround = p.onGround;
      p.onGround = false;
      const activePlatforms = this.getActivePlatforms();
      if (p.vy >= 0 && p.dropTimer <= 0) {
        for (const plat of activePlatforms) {
          if (p.x >= plat.x - 16 && p.x <= plat.x + plat.w + 16) {
            if (prevY <= plat.y + 8 && p.y >= plat.y) {
              p.y = plat.y;
              p.vy = 0;
              p.onGround = true;
              break;
            }
          }
        }
      }
      const minPlayerY = Math.max(p.inSlug ? 105 : 72, this.mechanic?.cabin ? CABIN_CEIL_Y : 0);
      if (p.y < minPlayerY) {
        p.y = minPlayerY;
        if (p.vy < 0) p.vy = 0;
      }
      applySkimPin(this); // W6-M7 S3: water surface is the floor for the strider
      if (p.y >= GROUND_Y) {
        p.y = GROUND_Y;
        p.vy = 0;
        p.onGround = true;
      }
      if (!wasOnGround && p.onGround) {
        if (this.stage.swimMode) this.particles.spawnBubble(p.x, p.y - 6, 4);
        else this.particles.spawnDust(p.x, p.y, 7);
        if (p.inSlug) { this.slug.bounce = 7; onVehicleLand(this, preLandVy); }
        // W4-M1: landing squash scaled by impact speed
        const landK = Math.max(0.5, Math.min(1, (preLandVy - 100) / 550));
        p.squashX = 1 + 0.26 * landK;
        p.squashY = 1 - 0.24 * landK;
        p.landAnim = 0.12;
        if (!this.stage.swimMode) this.audio.playLand(preLandVy > 700 || p.inSlug);
      }
      updateFrogAbilitiesPostMove(this, dt, wasOnGround);
      updateCharacterEffects(this, dt);
    }

    if (this.mechanic && typeof this.mechanic.lockPlayerVy === 'number') {
      p.vy = this.mechanic.lockPlayerVy;
      if (typeof this.mechanic.lockPlayerX === 'number') {
        p.x = this.mechanic.lockPlayerX;
        p.vx = 0;
      }
      if (typeof this.mechanic.lockPlayerY === 'number') {
        p.y = this.mechanic.lockPlayerY;
      }
      p.onGround = typeof this.mechanic.lockPlayerOnGround === 'boolean'
        ? this.mechanic.lockPlayerOnGround
        : false;
    }

    // Clamp X to camera & world
    const { minX, maxX } = this._getPlayerBoundsX();
    p.x = Math.max(minX, Math.min(maxX, p.x));

    // W6-M6 S8: airship cabin (sky route B) has a hard ceiling no matter how the frog got airborne (jetpack, geyser, bounce)
    if (this.mechanic?.cabin && p.y < CABIN_CEIL_Y) {
      p.y = CABIN_CEIL_Y;
      if (p.vy < 0) p.vy = 0;
    }

    // W4-M3.3: vehicles at speed crush & launch small goats
    if (p.inSlug && this.slug.active && vehicleDef(this.slug.vehicleType).unique === 'crush' && Math.abs(p.vx) > 120) this._checkVehicleCrush();

    if (Math.abs(p.vx) > 10 && p.onGround) p.runTimer += dt * 11;
    // W4-M2: soft footsteps
    // P3: 脚步起尘与跑动帧同步 — 8 帧跑动中第 2/6 帧脚掌触地瞬间扬尘
    if (!p.inSlug && p.onGround && Math.abs(p.vx) > 120 && !this.stage.swimMode) {
      const rf = Math.floor(p.runTimer) % 8;
      if (rf !== p._lastRunDustFrame && FOOTSTEP_CONTACT_FRAMES.has(rf)) {
        p._lastRunDustFrame = rf;
        this._spawnBiomeKick(p.x - p.facing * 8, 2);
        if (p.stepSoundCd <= 0) {
          this.audio.playFootstep();
          p.stepSoundCd = 0.22;
        }
      } else if (!FOOTSTEP_CONTACT_FRAMES.has(rf)) {
        p._lastRunDustFrame = -1;
      }
    } else {
      p._lastRunDustFrame = -1;
    }

    // Sync vehicle position
    if (p.inSlug) {
      this.slug.x = p.x;
      this.slug.y = p.y;
      this.slug.facing = p.facing;
      if (this.slug.bounce > 0) this.slug.bounce = Math.max(0, this.slug.bounce - dt * 32);
      if (this.slug.fireAnim > 0) this.slug.fireAnim -= dt;
      if (this.slug.vulcanCd > 0) this.slug.vulcanCd -= dt;
      if (this.slug.cannonCd > 0) this.slug.cannonCd -= dt;
    }

    this._updatePlayerFire(dt);
  }

  // W6-M8: firing/throwing section extracted so form-driven movement can reuse it
  _updatePlayerFire(dt) {
    const p = this.player;
    if (p.bombCd > 0) p.bombCd = Math.max(0, p.bombCd - (dt || 1 / 60));
    const shouldAutoFire = this.autoFire && (this.aimLockTarget !== null || this.enemies.length > 0 || (this.boss.active && !this.boss.dead));
    this._autoFiring = shouldAutoFire;
    if (this.input.fireHeld || shouldAutoFire) {
      if (p.inSlug) this._fireSlugVulcan();
      else {
        const cdBefore = p.fireCd;
        this._firePlayerWeapon();
        const mult = fireCdMult(this);
        if (mult !== 1 && p.fireCd > cdBefore) p.fireCd = cdBefore + (p.fireCd - cdBefore) * mult;
      }
    }
    if (this.input.bombPressed) {
      if (p.inSlug) this._fireSlugCannon();
      else this._throwGrenade();
    }
  }

  _checkVehicleCrush() {
    const p = this.player;
    const dir = Math.sign(p.vx) || p.facing;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!CRUSHABLE_ENEMY_TYPES.has(e.type) || e.isMidBoss || e.parachute) continue;
      const ahead = (e.x - p.x) * dir;
      if (ahead < -30 || ahead > 72) continue;
      if (Math.abs((e.y - e.h * 0.5) - (p.y - 50)) > 72) continue;
      const koBefore = this.koGoats.length;
      this._damageEnemy(e, Math.max(12, e.hp + 1), dir * 520, true, 'normal');
      if (this.koGoats.length > koBefore) {
        const k = this.koGoats[this.koGoats.length - 1];
        k.vy = -560;
        k.vrot = dir * 15;
        k.life = Math.max(k.life, 1.4);
      }
      logEvent(this, 'vehicle_unique', 'crush');
      this.addScore(300, e.x, e.y - 96, 'CRUSH! +300', '#ff9640');
      this.hitStop = Math.max(this.hitStop, 0.025);
      this.shake = Math.max(this.shake, 6);
      this.slug.bounce = 6;
      this.audio.playVehicleCrush();
    }
  }

  _boardSlug() {
    const p = this.player;
    p.inSlug = true;
    this.slug.occupied = true;
    p.x = this.slug.x;
    p.y = this.slug.y;
    p.invuln = Math.max(p.invuln || 0, VEHICLE_BOARD_MIN_INVULN);
    if (p.mouth) { p.mouth = null; p._chewT = 0; }
    this.audio.playSlugEnter();
    this.slug.boardedAt = this.time || 0;
    this.particles.addPopup(this.slug.x, this.slug.y - 105, `${this.stage.vehicleName} READY!`, '#9dff6b', 1.2);
  }

  _updateAimVector(defaultY = 0) {
    const p = this.player;
    const originX = p.x;
    const originY = p.y - (p.crouching ? 30 : 48);
    this.aimLockTarget = null;

    // 1) Direct Mouse Aim when clicking/firing with mouse!
    if (this.input.usingMouseAim && this.input.mouseX >= 0) {
      const worldMx = this.input.mouseX + this.camX;
      const worldMy = this.input.mouseY;
      const dx = worldMx - originX;
      const dy = worldMy - originY;
      const len = Math.hypot(dx, dy);
      if (len > 14) {
        if (Math.abs(dx) > 10 && (this.input.mouseDownLeft || this.input.fireHeld)) p.facing = dx >= 0 ? 1 : -1;
        p.aimX = dx / len;
        p.aimY = dy / len;
        return;
      }
    }

    // W4-M3: 8-way keyboard intent (W up / W+dir diagonal / airborne S down / S+dir diagonal down)
    const upHeld = this.input.up;
    const downHeld = this.input.downKey && !p.onGround;
    const horiz = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    let ix;
    let iy;
    if (upHeld && horiz !== 0) { ix = p.facing * Math.SQRT1_2; iy = -Math.SQRT1_2; }
    else if (upHeld) { ix = 0; iy = -1; }
    else if (downHeld && horiz !== 0) { ix = p.facing * Math.SQRT1_2; iy = Math.SQRT1_2; }
    else if (downHeld) { ix = 0; iy = 1; }
    else {
      const len = Math.hypot(p.facing, defaultY) || 1;
      ix = p.facing / len;
      iy = defaultY / len;
    }
    const vertHeld = upHeld || downHeld;

    // W4-M3: Smart cone magnet — "helps, never takes over": only snaps to targets within ±32° of the intended
    // direction (±55° for airborne targets when no vertical key is held). Never fires behind the frog.
    if (this.autoAim) {
      const baseAng = Math.atan2(iy, ix);
      let best = null;
      let bestScore = Infinity;
      const consider = (tx, ty, airborne, key, maxDist) => {
        const dx = tx - originX;
        const dy = ty - originY;
        const d = Math.hypot(dx, dy);
        if (d < 1 || d > maxDist) return;
        let da = Math.abs(Math.atan2(dy, dx) - baseAng);
        if (da > Math.PI) da = Math.PI * 2 - da;
        const cone = (airborne && !vertHeld) ? (55 * Math.PI / 180) : (32 * Math.PI / 180);
        if (da > cone) return;
        const score = d + da * 260;
        if (score < bestScore) { bestScore = score; best = { x: tx, y: ty, key }; }
      };
      for (const e of this.enemies) {
        const ex = e.x;
        const ey = e.y - e.h * 0.5;
        if (ex < this.camX - 20 || ex > this.camX + VIEW_WIDTH + 20) continue;
        const airborne = e.type === 'ufo' || e.type === 'jet' || e.parachute || e.y < GROUND_Y - 120;
        consider(ex, ey, airborne, e, 760);
      }
      if (this.boss.active && !this.boss.dead) {
        consider(this.boss.x - 20, this.boss.y - 115, this.boss.y < GROUND_Y - 140, this.boss, 820);
      }
      if (best) {
        const dx = best.x - originX;
        const dy = best.y - originY;
        const len = Math.hypot(dx, dy) || 1;
        p.aimX = dx / len;
        p.aimY = dy / len;
        if (this._aimLockKey !== best.key) {
          this._aimLockKey = best.key;
          this.aimLockAnim = 0.12;
          if (this.state === 'playing') this.audio.playLockTick();
        }
        this.aimLockTarget = { x: best.x, y: best.y };
        return;
      }
      this._aimLockKey = null;
    }

    // 3) Clean keyboard aim (8-way)
    p.aimX = ix;
    p.aimY = iy;
  }

  _ejectFromSlug(destroyed = false) {
    const p = this.player;
    p.inSlug = false;
    this.slug.occupied = false;
    this.slug.ejectCd = 2.6;
    p.vy = -450;
    p.onGround = false;
    p.invuln = 1.35;
    this.audio.playJump(this.stage.swimMode);
    if (destroyed) {
      this.slug.active = false;
      scheduleVehicleSupply(this);
      p.vx = -p.facing * VEHICLE_DESTROY_KNOCK_VX;
      this.hitStop = Math.max(this.hitStop, VEHICLE_DESTROY_HITSTOP);
      this.particles.spawnExplosion(this.slug.x, this.slug.y - 45, 1.5);
      this.audio.playExplosion(true);
      this.shake = Math.max(this.shake, 12);
      this.particles.addPopup(this.slug.x, this.slug.y - 95, 'VEHICLE EJECT!', '#ff9640', 1.3);
    } else {
      this.particles.addPopup(this.slug.x, this.slug.y - 95, 'EJECT!', '#8eff75', 1.1);
    }
  }

  _fireSlugVulcan() {
    if (isBurrowed(this)) return;
    const s = this.slug;
    const p = this.player;
    if (s.vulcanCd > 0) return;
    const rateMult = p.overdrive > 0 ? 0.62 : 1.0;
    s.vulcanCd = 0.082 * rateMult;
    s.fireAnim = 0.09;
    const dirX = p.aimX || s.facing;
    const dirY = p.aimY || 0;
    const vdef = vehicleDef(s.vehicleType);
    const bscale = vehicleBodyScale(vdef);
    const muzzleX = s.x + s.facing * 54 * bscale;
    const muzzleY = s.y - 54 * bscale + dirY * 22;

    const kind = vdef.vulcan;
    this.playerBullets.push({
      kind,
      x: muzzleX,
      y: muzzleY,
      vx: dirX * 860 + (this.nextRandom() - 0.5) * 28,
      vy: dirY * 860 + (this.nextRandom() - 0.5) * 28,
      dmg: vdef.vulcanDmg * (p.overdrive > 0 ? 1.5 : 1),
      r: 7,
      life: 1.15,
    });
    this.audio.playShot(kind === 'PLASMA' ? 'PLASMA' : 'H');
    this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 15, vdef.vulcanFlash);
    if (vdef.casing) this.particles.spawnCasing(s.x, s.y - 72 * bscale, s.facing);
  }

  _fireSlugCannon() {
    if (isBurrowed(this)) return;
    const s = this.slug;
    if (vehicleDef(s.vehicleType).cannon === 'splash') { fireStriderSplash(this); return; }
    if (s.cannonCd > 0) return;
    if (s.cannonAmmo <= 0) {
      this._playEmptyAmmoCue('炮弹空了');
      return;
    }
    const cdef = vehicleDef(s.vehicleType);
    const wmCdMult = (cdef.cannon === 'torpedo' && hasAbility(this, 'water_master')) ? FROG_ABILITIES_CFG.WATER_MASTER_VEHICLE_CD_MULT : 1.0;
    s.cannonCd = 0.42 * wmCdMult;
    s.cannonAmmo -= 1;
    s.fireAnim = 0.22;
    s.bounce = 8;
    const cscale = vehicleBodyScale(cdef);
    const muzzleX = s.x + s.facing * 58 * cscale;
    const muzzleY = s.y - 56 * cscale;

    if (cdef.cannon === 'torpedo') {
      // Aqua Slug fires Homing Heavy Torpedo!
      logEvent(this, 'vehicle_unique', 'torpedo');
      this.playerBullets.push({
        kind: 'G',
        x: muzzleX,
        y: muzzleY,
        vx: s.facing * 420,
        vy: 0,
        dmg: 11,
        r: 11,
        life: 2.6,
        homing: true,
        explosive: true,
      });
      this.audio.playShot('TORPEDO');
      this.particles.spawnBubble(muzzleX, muzzleY, 6);
    } else {
      this.grenades.push({
        kind: 'cannon',
        x: muzzleX,
        y: muzzleY,
        vx: s.facing * cdef.cannonVx,
        vy: cdef.cannonVy,
        fuse: 1.5,
        bounces: 0,
        dmg: 18,
        radius: 112,
      });
      this.audio.playShot('CANNON');
    }
    this.particles.spawnMuzzleFlash(muzzleX, muzzleY, s.facing, 0, 24);
    this.shake = Math.max(this.shake, 7);
  }

  _tryTongueMelee(fromHold = false) {
    const p = this.player;
    if (p.swinging) return false;
    if (Math.abs(p.aimY) > MELEE_VERTICAL_AIM_CUTOFF) return false;
    const reachX = p.x + p.facing * 50;
    const reachY = p.y - 44;
    let hitSomething = false;

    const iso = this.getStageIsolation();
    if (!iso.hideStagePows) {
      for (const pow of this.pows) {
        if (pow.state === 'tied' && Math.abs(pow.x - reachX) < 56 && Math.abs(pow.y - p.y) < 52) {
          this._rescuePow(pow);
          hitSomething = true;
        }
      }
    }
    const isLightWeapon = p.weapon === 'P' || p.weapon === 'H';
    let meleeAmbushMult = 1.0;
    const hitEnemyMelee = (enemy) => {
      if (meleeAmbushMult === 1.0 && p.camouflaged) meleeAmbushMult = breakCamouflageForAmbush(this);
      const wasAlive = enemy.hp > 0;
      applyPoisonToEnemy(this, enemy);
      addCroakEnergy(this, MELEE_CROAK_GAIN);
      this._damageEnemy(enemy, 5.0 * meleeAmbushMult, p.facing * 260, true); // Pierces shields!
      if (wasAlive && enemy.hp <= 0) {
        this.addScore(MELEE_KILL_BONUS_SCORE, enemy.x, enemy.y - 94, `近战绝杀 +${MELEE_KILL_BONUS_SCORE}`, '#ff9ae8');
        this.spawnTadpoleCoins(enemy.x, enemy.y - 36, 1, 5);
      }
      hitSomething = true;
    };
    for (const enemy of this.enemies) {
      if (fromHold) {
        const ey = enemy.y - enemy.h * 0.5;
        const frontalShield = enemy.type === 'shield' && enemy.aiState !== 'stuck' && enemy.facing === -p.facing
          && Math.abs(enemy.x - reachX) < 58 && Math.abs(ey - reachY) < 50;
        const dxF = (enemy.x - p.x) * p.facing;
        const closeLight = isLightWeapon && dxF >= 0 && dxF <= MELEE_HOLD_REACH_X && Math.abs(ey - reachY) < MELEE_HOLD_REACH_Y;
        if (frontalShield || closeLight) {
          hitEnemyMelee(enemy);
        }
      } else if (Math.abs(enemy.x - reachX) < 58 && Math.abs((enemy.y - enemy.h * 0.5) - reachY) < 50) {
        hitEnemyMelee(enemy);
      }
    }
    if (!fromHold && !iso.hideStageProps && !HEAVY_BURST_WEAPONS.has(p.weapon)) {
      for (const prop of this.props) {
        const dxP = (prop.x - p.x) * p.facing;
        if (prop.alive && dxP >= -8 && dxP < MELEE_PROP_TAP_REACH_X && Math.abs((prop.y - 26) - reachY) < 52) {
          this._damageProp(prop, 3);
          hitSomething = true;
        }
      }
    }

    if (hitSomething) {
      p.tongueAnim = 0.16;
      p.tongueDir = p.facing;
      p.fireCd = 0.22;
      this.audio.playTongueSlash();
      this.particles.spawnHitSparks(reachX + p.facing * 14, reachY, '#ff73b3', 10);
      tryMicroHitstop(this, 0.028);
      return true;
    }
    return false;
  }

  // ==================== 8 WEAPONS SYSTEM ====================

  _firePlayerWeapon() {
    const p = this.player;
    if (fireFormWeapon(this)) return;
    if (p.fireCd > 0) return;
    if (this._tryTongueMelee(!this.input.firePressed)) return;

    const w = p.weapon;
    const dirX = p.aimX;
    const dirY = p.aimY;
    const baseHeight = p.crouching ? 30 : 48;
    const muzzleX = p.x + dirX * 42;
    const muzzleY = p.y - baseHeight + dirY * 26;
    p.fireAnim = Math.max(p.fireAnim || 0, 0.14);
    let cdMult = p.overdrive > 0 ? 0.58 : 1.0;
    if (p.characterId === 'tree') {
      if ((p.charPassiveLevel || 0) >= 1 && !p.onGround) cdMult *= DOJO_PASSIVE_CFG.TREE_LV1_AIR_CD_MULT;
      if ((p.wallKickBoostTimer || 0) > 0) cdMult *= DOJO_PASSIVE_CFG.TREE_LV2_WALL_CD_MULT;
    }
    const ambushMult = breakCamouflageForAmbush(this);
    const dmgMult = (p.overdrive > 0 ? 1.55 : 1.0) * ambushMult;
    const upSpec = getWeaponUpgradeSpec(w, this.save);
    const spdMult = upSpec.speedMult;
    const rngMult = upSpec.rangeMult;
    const lv3 = upSpec.lv3Special;
    const slimeShot = p.slimeAmmo > 0;
    if (slimeShot) p.slimeAmmo -= 1;
    const bulletStartIdx = this.playerBullets.length;
    // W6-M12 S3a: instant-hit shots (laser / shotgun cone / instant fusion) report hits via this tracker
    const instantShot = { hit: false };
    this._instantShot = instantShot;

    if (fireFusionWeapon(this, w, muzzleX, muzzleY, dirX, dirY, cdMult, dmgMult, slimeShot)) {
      // Handled by T10 fusion system
    } else if (w === 'L') {
      // [L] LASER GUN — Instant Piercing Energy Beam across the screen!
      p.fireCd = 0.20 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('L');
      const beamLen = Math.round(780 * rngMult);
      const laserDmgMult = dmgMult * (lv3 === 'crit_beam' ? 1.35 : 1.0);
      const endX = muzzleX + dirX * beamLen;
      const endY = muzzleY + dirY * beamLen;
      this.particles.spawnLaserBeam(muzzleX, muzzleY, endX, endY, slimeShot ? '#9dff4a' : (lv3 === 'crit_beam' ? '#ffe94d' : '#5cf2ff'), lv3 === 'crit_beam' ? 18 : 14, 0.16);
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 20, slimeShot ? '#9dff4a' : '#5cf2ff');

      // Line-segment piercing check!
      const hitLine = (tx, ty, rad) => {
        const vx = tx - muzzleX;
        const vy = ty - muzzleY;
        const proj = vx * dirX + vy * dirY;
        if (proj < 0 || proj > beamLen) return false;
        const perp = Math.abs(vx * (-dirY) + vy * dirX);
        return perp <= rad;
      };
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (hitLine(e.x, e.y - e.h * 0.5, e.h * 0.52)) {
          if (slimeShot) applySlimeSlow(this, e);
          this._damageEnemy(e, 4.8 * laserDmgMult, dirX * 190, true, 'disintegrate');
          tryMicroHitstop(this, 0.022);
        }
      }
      const iso = this.getStageIsolation();
      if (!iso.hideStageProps) {
        for (const prop of this.props) {
          if (prop.alive && hitLine(prop.x, prop.y - (prop.h || 52) * 0.5, 36)) this._damageProp(prop, 4 * laserDmgMult);
        }
      }
      if (!iso.hideStagePows) {
        for (const pow of this.pows) {
          if (pow.state === 'tied' && hitLine(pow.x, pow.y - 28, 36)) this._rescuePow(pow);
        }
      }
      if (this.boss.active && !this.boss.dead && hitLine(this.boss.x, this.boss.y - 115, 115)) {
        this._damageBoss(5.2 * laserDmgMult, this.boss.x - 40, this.boss.y - 115);
      }
    } else if (w === 'F') {
      // [F] FLAME SHOT — Roaring Piercing Fire Wave!
      p.fireCd = 0.11 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('F');
      for (let k = 0; k < 2; k++) {
        const sp = (this.nextRandom() - 0.5) * 0.24;
        const ang = Math.atan2(dirY, dirX) + sp;
        const spd = (430 + this.nextRandom() * 140) * spdMult;
        this.playerBullets.push({
          kind: 'F',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          dmg: FLAME_ENEMY_DMG * dmgMult,
          r: 18,
          life: 0.44 * rngMult,
          pierce: true,
          spawnsFireZone: lv3 === 'double_fire_zone',
        });
      }
      if (lv3 === 'double_fire_zone') {
        spawnFireZone(this, p.x + Math.sign(dirX || p.facing) * 105, GROUND_Y);
        spawnFireZone(this, p.x + Math.sign(dirX || p.facing) * 185, GROUND_Y);
      }
      this.particles.spawnFlamePuff(muzzleX, muzzleY, dirX * 260, dirY * 260, 16);
    } else if (w === 'C') {
      // [C] TESLA CHAIN LIGHTNING — Arcs between up to 3 enemies (5 at Lv.3)!
      p.fireCd = 0.24 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('C');
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 18, '#72f4ff');
      this.playerBullets.push({
        kind: 'C',
        x: muzzleX,
        y: muzzleY,
        vx: dirX * 760 * spdMult,
        vy: dirY * 760 * spdMult,
        dmg: 4.5 * dmgMult,
        r: 10,
        life: 1.0 * rngMult,
        extraArcs: lv3 === 'extra_arc' ? 2 : 0,
      });
    } else if (w === 'G') {
      // [G] SEEKER HOMING SWARM — Launches 2 smart homing micro-missiles (3 at Lv.3)!
      p.fireCd = 0.30 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('G');
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 18, '#d67bff');
      const offsets = lv3 === 'triple_swarm' ? [-0.32, 0, 0.32] : [-0.28, 0.28];
      for (const offset of offsets) {
        const ang = Math.atan2(dirY, dirX) + offset;
        this.playerBullets.push({
          kind: 'G',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(ang) * 420 * spdMult,
          vy: Math.sin(ang) * 420 * spdMult,
          dmg: 5.5 * dmgMult,
          r: 8,
          life: 2.2 * rngMult,
          homing: true,
        });
      }
    } else if (w === 'S') {
      // [S] SHOTGUN CONE BLAST
      p.fireCd = 0.42 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('S');
      this.shake = Math.max(this.shake, 8);
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 34);
      this.particles.spawnCasing(p.x + p.facing * 6, p.y - baseHeight - 4, p.facing, '#ff5247'); // P3: 散弹红壳
      for (let i = 0; i < 16; i++) {
        const ang = Math.atan2(dirY, dirX) + (this.nextFxRandom() - 0.5) * 0.55;
        const spd = 260 + this.nextFxRandom() * 340;
        this.particles.particles.push({
          type: 'spark', x: muzzleX, y: muzzleY,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          radius: 5 + this.nextFxRandom() * 5, color: slimeShot ? '#9dff4a' : (i % 2 === 0 ? '#ff7b1a' : '#fff08a'),
          life: 0.22, maxLife: 0.28, gravity: 0,
        });
      }
      const coneRange = Math.round(205 * rngMult);
      const knock = lv3 === 'heavy_knockback' ? 540 : 360;
      let hitHeavy = false;
      const checkHit = (tx, ty) => {
        const dx = tx - p.x;
        const dy = ty - (p.y - baseHeight);
        const dist = Math.hypot(dx, dy);
        if (dist > coneRange || dist < 1) return false;
        return (dx / dist) * dirX + (dy / dist) * dirY > 0.7;
      };
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (checkHit(e.x, e.y - e.h * 0.5)) {
          if (slimeShot) applySlimeSlow(this, e);
          if (lv3 === 'heavy_knockback') {
            e.x += Math.sign(dirX || p.facing) * 38;
            e.stunTimer = Math.max(e.stunTimer || 0, 0.35);
          }
          const sgDist = Math.hypot(e.x - p.x, (e.y - e.h * 0.5) - (p.y - baseHeight));
          this._damageEnemy(e, 10 * dmgMult, dirX * knock, true, sgDist < 110 ? 'shotgun_close' : 'normal');
          hitHeavy = true;
        }
      }
      const iso = this.getStageIsolation();
      if (!iso.hideStageProps) {
        for (const prop of this.props) {
          if (prop.alive && checkHit(prop.x, prop.y - (prop.h || 52) * 0.5)) { this._damageProp(prop, 10); hitHeavy = true; }
        }
      }
      if (!iso.hideStagePows) {
        for (const pow of this.pows) {
          if (pow.state === 'tied' && checkHit(pow.x, pow.y - 26)) this._rescuePow(pow);
        }
      }
      if (this.boss.active && !this.boss.dead && checkHit(this.boss.x, this.boss.y - 105)) {
        const sbDist = Math.hypot(this.boss.x - p.x, (this.boss.y - 105) - (p.y - baseHeight));
        const closeCrit = sbDist < SHOTGUN_BOSS_CLOSE_DIST;
        const sgBossDmg = SHOTGUN_BOSS_BASE_DMG * dmgMult * (closeCrit ? SHOTGUN_BOSS_CLOSE_MULT : 1.0);
        this._damageBoss(sgBossDmg, muzzleX + dirX * 70, muzzleY);
        if (closeCrit) {
          this.particles.spawnHitSparks(muzzleX + dirX * 70, muzzleY, '#ffe94d', 12);
          this.particles.addPopup(this.boss.x - 30, this.boss.y - 165, '贴脸暴击!', '#ffe94d', 1.0);
        }
        hitHeavy = true;
      }
      if (hitHeavy) this.hitStop = Math.max(this.hitStop, 0.032);
    } else if (w === 'R') {
      // [R] ROCKET LAUNCHER
      p.fireCd = 0.36 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('R');
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 20);
      this.playerBullets.push({
        kind: 'R', x: muzzleX, y: muzzleY,
        vx: dirX * 360 * spdMult, vy: dirY * 360 * spdMult, ax: dirX * 680 * spdMult, ay: dirY * 680 * spdMult,
        dmg: 12 * dmgMult, r: 11, life: 1.8 * rngMult, explosive: true,
        splashRadius: lv3 === 'mega_splash' ? 148 : 105,
      });
    } else if (w === 'H') {
      // [H] HEAVY MACHINE GUN
      p.fireCd = 0.072 * cdMult;
      p.ammo -= 1;
      this.audio.playShot('H');
      const ang = Math.atan2(dirY, dirX) + (this.nextRandom() - 0.5) * 0.09;
      this.playerBullets.push({
        kind: 'H', x: muzzleX, y: muzzleY,
        vx: Math.cos(ang) * 860 * spdMult, vy: Math.sin(ang) * 860 * spdMult,
        dmg: 1.55 * dmgMult, r: 6, life: 1.1 * rngMult,
        pierce: lv3 === 'pierce',
      });
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 15);
      this.particles.spawnCasing(p.x + p.facing * 8, p.y - baseHeight - 4, p.facing);
    } else {
      // [P] DEFAULT RIBBIT RIFLE
      p.fireCd = 0.155 * cdMult;
      this.audio.playShot('P');
      this.playerBullets.push({
        kind: 'P', x: muzzleX, y: muzzleY,
        vx: dirX * 760, vy: dirY * 760,
        dmg: 1.3 * dmgMult, r: 5, life: 1.1,
      });
      this.particles.spawnMuzzleFlash(muzzleX, muzzleY, dirX, dirY, 12);
      this.particles.spawnCasing(p.x + p.facing * 6, p.y - baseHeight - 4, p.facing);
    }

    this._instantShot = null;
    {
      const newN = this.playerBullets.length - bulletStartIdx;
      if (newN > 0) {
        for (let bi = bulletStartIdx; bi < this.playerBullets.length; bi++) this.playerBullets[bi]._acc = true;
        registerShotFired(this, newN);
      } else {
        registerShotFired(this, 1);
        if (instantShot.hit) registerShotHit(this);
      }
    }

    if (slimeShot) {
      for (let bi = bulletStartIdx; bi < this.playerBullets.length; bi++) {
        this.playerBullets[bi].slimeCoated = true;
      }
    }

    if (p.weapon !== 'P' && p.ammo <= 0) {
      p.weapon = 'P';
      p.ammo = 0;
      if (this.audio.playEmptyClick) this.audio.playEmptyClick();
      else this.audio.playLockTick?.();
      this.particles.addPopup(p.x, p.y - 84, '弹药耗尽', '#cfd8dc', 0.95);
    }
    applyWeaponJuice(this, w);
  }

  _triggerChainLightning(originEnemy, dmg, extraArcs = 0) {
    const hitSet = new Set([originEnemy]);
    let curX = originEnemy.x;
    let curY = originEnemy.y - originEnemy.h * 0.5;

    for (let jump = 0; jump < 3 + extraArcs; jump++) {
      let best = null;
      let bestDist = 260;
      for (const e of this.enemies) {
        if (hitSet.has(e)) continue;
        const d = Math.hypot(e.x - curX, (e.y - e.h * 0.5) - curY);
        if (d < bestDist) { bestDist = d; best = e; }
      }
      if (best) {
        hitSet.add(best);
        this.particles.spawnLightningBolt(curX, curY, best.x, best.y - best.h * 0.5, '#72f4ff', 0.24);
        curX = best.x;
        curY = best.y - best.h * 0.5;
        this._damageEnemy(best, dmg * 0.78, 120, true);
      } else if (this.boss.active && !this.boss.dead && !hitSet.has(this.boss)) {
        const bd = Math.hypot(this.boss.x - curX, (this.boss.y - 110) - curY);
        if (bd < 300) {
          hitSet.add(this.boss);
          this.particles.spawnLightningBolt(curX, curY, this.boss.x, this.boss.y - 110, '#fff04d', 0.24);
          this._damageBoss(dmg * 0.85, this.boss.x, this.boss.y - 110);
        }
        break;
      } else {
        break;
      }
    }
  }

  _playEmptyAmmoCue(label) {
    const now = this.time || 0;
    if (now - (this._lastEmptyCueAt ?? -9) < EMPTY_AMMO_CUE_COOLDOWN) return;
    this._lastEmptyCueAt = now;
    if (this.audio.playEmptyClick) this.audio.playEmptyClick();
    else this.audio.playLockTick?.();
    if (label && this.player) {
      this.particles.addPopup(this.player.x, this.player.y - 84, label, '#cfd8dc', 0.85);
    }
  }

  _throwGrenade() {
    const p = this.player;
    if (formBlocksGrenade(this)) {
      if (!(p.formNoThrowCd > 0)) { this.particles?.addPopup?.(p.x, p.y - 60, '蝌蚪扔不动！', '#ffd84d', 0.9); p.formNoThrowCd = 1.2; }
      return;
    }
    if (p.bombCd > 0) return;
    if (p.bombs <= 0) {
      this._playEmptyAmmoCue('手雷空了');
      return;
    }
    if (this.input.usingMouseAim && this.input.mouseX >= 0) {
      const dx = this.input.mouseX + this.camX - p.x;
      if (Math.abs(dx) > 10) p.facing = dx >= 0 ? 1 : -1;
    }
    p.bombs -= 1;
    p.bombCd = 0.3 * fireCdMult(this); // W6-M8 S7: frozen doubles grenade cooldown too
    p.throwAnim = 0.24;
    const ambushMult = breakCamouflageForAmbush(this);
    const grenadeMult = (p.grenadeDmgMult || 1.0) * ambushMult;
    this.audio.playGrenadeThrow();
    this.grenades.push({
      kind: 'grenade',
      x: p.x + p.facing * 24,
      y: p.y - 54,
      vx: p.facing * 355 + p.vx * 0.35,
      vy: -430,
      fuse: 1.15,
      bounces: 0,
      dmg: 12 * grenadeMult,
      radius: 100,
    });
  }

  _updateToadSlugIdle(dt) {
    if (this.slug.flash > 0) this.slug.flash -= dt;
  }

  _rescuePow(pow) {
    if (pow.state !== 'tied') return;
    pow.state = 'untying';
    pow.timer = 0.34;
    pow.animTime = 0;
    pow.vy = -175;
    pow.onGround = false;
    pow.facing = this.player && this.player.x < pow.x ? -1 : 1;
    pow.jumpedOff = false;
    this.powCount += 1;
    this.audio.playPowRescue();
    this.triggerFanfare('rescue');
    // Burst snapped brown rope debris & celebratory dust on untie
    if (this.particles) {
      for (let i = 0; i < 6; i++) {
        this.particles.particles.push({
          type: 'debris',
          x: pow.x + (this.nextFxRandom() - 0.5) * 26,
          y: pow.y - 26 + (this.nextFxRandom() - 0.5) * 16,
          vx: (this.nextFxRandom() - 0.5) * 220,
          vy: -130 - this.nextFxRandom() * 140,
          size: 4 + this.nextFxRandom() * 3,
          color: i % 2 === 0 ? '#8c5a2b' : '#b8844c',
          rot: this.nextFxRandom() * Math.PI,
          vrot: (this.nextFxRandom() - 0.5) * 14,
          life: 0.45 + this.nextFxRandom() * 0.25,
          maxLife: 0.7,
          gravity: 560,
        });
      }
      this.particles.spawnDust(pow.x, pow.y, 6, '#e6d8b8');
    }
    const quote = pow.quote || pickGrandpaQuote(this);
    refreshComboTimer(this);
    this.addScore(500, pow.x, pow.y - 78, quote, '#96ff73');
    const powDrop = (pow.randomWeapon && getFusionPartnerWeapons(this.player?.weapon).length > 0) ? 'WEAPON' : pow.drop;
    this._spawnPickup(powDrop, pow.x + pow.facing * 22, pow.y - 38);
    this.spawnTadpoleCoins(pow.x, pow.y - 36, 3, 5);
  }

  _updatePows(dt) {
    const plats = this.getActivePlatforms ? this.getActivePlatforms() : (this.platforms || []);
    const grav = Math.max(420, (this.gravity || 1100) * 0.92);
    for (const pow of this.pows) {
      if (pow.state === 'gone') continue;
      pow.animTime = (pow.animTime || 0) + dt;
      if (pow.state === 'tied') continue;

      if (pow.state === 'untying') {
        // Joyful hop as ropes snap free
        const prevY = pow.y;
        pow.vy = (pow.vy || 0) + grav * dt;
        pow.y += pow.vy * dt;
        this._landPowOnSurface(pow, prevY, plats);
        pow.timer -= dt;
        if (pow.timer <= 0) {
          pow.state = 'giving';
          pow.timer = 0.56;
          pow.animTime = 0;
          pow.facing = this.player && this.player.x < pow.x ? -1 : 1;
        }
      } else if (pow.state === 'giving') {
        // Standing salute & handing over supplies (still obeys gravity)
        const prevY = pow.y;
        if (!pow.onGround) {
          pow.vy = (pow.vy || 0) + grav * dt;
          pow.y += pow.vy * dt;
          this._landPowOnSurface(pow, prevY, plats);
        }
        pow.timer -= dt;
        if (pow.timer <= 0) {
          pow.state = 'fleeing';
          pow.animTime = 0;
          pow.facing = -1;
          pow.vx = -235;
          pow.dustCd = 0.05;
        }
      } else if (pow.state === 'fleeing') {
        const prevY = pow.y;
        const speed = pow.onGround ? -245 : -205;
        pow.vx = speed;
        pow.x += pow.vx * dt;

        // If on an elevated platform and approaching its left edge, hop off naturally!
        if (pow.onGround && pow.y < GROUND_Y - 4) {
          const under = plats.find((pl) => pow.x >= pl.x - 6 && pow.x <= pl.x + pl.w + 6 && Math.abs(pow.y - pl.y) <= 10);
          if (!under) {
            pow.onGround = false;
            if (!pow.jumpedOff) {
              pow.vy = -215;
              pow.jumpedOff = true;
              this.particles?.spawnDust(pow.x, pow.y, 4, '#d8c8a4');
            }
          } else if (pow.x <= under.x + 18 && !pow.jumpedOff) {
            pow.onGround = false;
            pow.vy = -220;
            pow.jumpedOff = true;
            this.particles?.spawnDust(pow.x, pow.y, 4, '#d8c8a4');
          }
        }

        if (!pow.onGround) {
          pow.vy = (pow.vy || 0) + grav * dt;
          pow.y += pow.vy * dt;
          const landed = this._landPowOnSurface(pow, prevY, plats);
          if (landed) {
            this.particles?.spawnDust(pow.x, pow.y, 6, '#cbb894');
          }
        } else {
          // Footstep running dust puffs on ground
          pow.dustCd = (pow.dustCd || 0) - dt;
          if (pow.dustCd <= 0) {
            pow.dustCd = 0.16;
            this.particles?.spawnDust(pow.x + 10, pow.y, 2, '#c8b68e');
          }
        }

        if (pow.x < this.camX - 130) pow.state = 'gone';
      }
    }
  }

  _landPowOnSurface(pow, prevY, plats) {
    if ((pow.vy || 0) >= 0) {
      for (const pl of plats) {
        // During fleeing jump-off, allow dropping cleanly down to ground instead of re-snapping onto same edge
        if (pow.state === 'fleeing' && pow.jumpedOff && pl.y < GROUND_Y - 10) continue;
        if (pow.x >= pl.x - 10 && pow.x <= pl.x + pl.w + 10 && prevY <= pl.y + 8 && pow.y >= pl.y) {
          pow.y = pl.y;
          pow.vy = 0;
          pow.onGround = true;
          return true;
        }
      }
      if (pow.y >= GROUND_Y) {
        pow.y = GROUND_Y;
        pow.vy = 0;
        pow.onGround = true;
        pow.jumpedOff = false;
        return true;
      }
    }
    return false;
  }

  _spawnPickup(kind, x, y) {
    if (kind === 'WEAPON') {
      const baseWeights = this.stage?.weaponWeights || this.stageDef?.weaponWeights || { H: 1, S: 1, R: 1, L: 1, F: 1, C: 1, G: 1 };
      const partners = getFusionPartnerWeapons(this.player?.weapon);
      let weights = baseWeights;
      if (partners.length > 0) {
        weights = { ...baseWeights };
        for (const pw of partners) {
          if (weights[pw] > 0) weights[pw] = weights[pw] * FUSION_CONSTANTS.PAIR_WEIGHT_MULT;
        }
      }
      kind = pickWeightedWeapon(weights, () => this.nextRandom());
    }
    this.pickups.push({
      kind,
      x,
      y,
      vx: (this.nextRandom() - 0.5) * 90,
      vy: -250,
      bob: this.nextFxRandom() * 6,
      life: 28,
    });
  }

  _updatePickups(dt) {
    const p = this.player;
    const activePlatforms = this.pickups.length > 0 ? this.getActivePlatforms() : null;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.bob += dt * 5;
      if (pk.kind === 'grow_bug') pk.life = 1e9; // W6-M8: grow bugs never expire
      pk.life -= dt;
      if (pk.fixed) { // W6-M8: stage-placed pickups hover in place
        if (Math.abs(pk.x - p.x) < 52 && Math.abs((pk.y - 24) - (p.y - (p.form === 'tadpole' ? 20 : 42))) < 62) {
          if (pk.kind === 'COIN') {
            collectTadpoleCoin(this, pk);
            this.pickups.splice(i, 1);
          } else if (this._collectPickup(pk) !== false) {
            this.pickups.splice(i, 1);
          }
        }
        continue;
      }
      pk.vy += this.gravity * 0.68 * dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= damp60(0.96, dt);

      for (const plat of activePlatforms) {
        if (pk.vy >= 0 && pk.x >= plat.x && pk.x <= plat.x + plat.w && pk.y >= plat.y && pk.y <= plat.y + 18) {
          pk.y = plat.y;
          pk.vy = 0;
        }
      }
      if (pk.y >= GROUND_Y) { pk.y = GROUND_Y; pk.vy = 0; }

      // Magnetic attraction for Tadpole Coins within 165px of player
      if (pk.kind === 'COIN' && pk.magnet) {
        const mdx = p.x - pk.x;
        const mdy = (p.y - 38) - (pk.y - 18);
        const mdist = Math.hypot(mdx, mdy);
        if (mdist > 4 && mdist < 165) {
          const pull = (320 + (165 - mdist) * 2.2) * dt;
          pk.x += (mdx / mdist) * pull;
          pk.y += (mdy / mdist) * pull;
          pk.vy *= damp60(0.85, dt);
        }
      }

      if (Math.abs(pk.x - p.x) < 52 && Math.abs((pk.y - 24) - (p.y - (p.form === 'tadpole' ? 20 : 42))) < 62) {
        if (pk.kind === 'COIN') collectTadpoleCoin(this, pk);
        else if (this._collectPickup(pk) === false) continue;
        this.pickups.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) this.pickups.splice(i, 1);
    }
  }

  _collectPickup(pk) {
    const p = this.player;
    if (pk.kind === 'grow_bug') { // W6-M8: only tadpoles can eat it; others pass through
      if (p.form !== 'tadpole') return false;
      exitForm(this, 'grow_bug');
      addCroakEnergy(this, FORM_CFG.tadpole.growBugCroakGain);
      this.audio.playPickup(true);
      this.addScore(200, pk.x, pk.y - 45, '长大啦！+25呱鸣', '#96ff73');
      return true;
    }
    const weaponTable = {
      H: { ammo: 130, title: 'TADPOLE GATLING!', sub: '蝌蚪连珠炮，火力全开！', col: '#ffd84d' },
      S: { ammo: 24, title: 'REED SCATTER!', sub: '芦苇散弹，破盾秒杀！', col: '#ff9138' },
      R: { ammo: 20, title: 'LILY MISSILE!', sub: '荷叶飞弹，轰碎铁甲！', col: '#ff5247' },
      L: { ammo: 45, title: 'FIREFLY BEAM!', sub: '萤光束，贯穿护盾！', col: '#5cf2ff' },
      F: { ammo: 75, title: 'CHILI BLAZE!', sub: '辣椒喷火，灼烧敌群！', col: '#ff7034' },
      C: { ammo: 38, title: 'THUNDER CROAK!', sub: '雷鸣电弧，连锁电击！', col: '#fff04d' },
      G: { ammo: 30, title: 'GNAT SWARM!', sub: '蚊群追踪弹，自动锁定！', col: '#d67bff' },
    };

    if (weaponTable[pk.kind]) {
      if (tryWeaponFusion(this, pk.kind, pk.x, pk.y)) return;
      if (isFusionWeapon(p.weapon)) {
        const fDef = FUSION_WEAPONS[p.weapon];
        const maxF = computeFusionAmmo(fDef, this.save);
        if (fDef.pair.includes(pk.kind)) {
          p.ammo = Math.min(
            Math.round(maxF * FUSION_CONSTANTS.RECHARGE_CAP_MULT),
            p.ammo + Math.round(maxF * FUSION_CONSTANTS.RECHARGE_RATIO)
          );
          if (this.juice) this.juice.grinFaceTimer = 0.7;
          this.audio.playPickup(true);
          this.particles.spawnHitSparks(pk.x, pk.y - 24, fDef.color, 12);
          this.addScore(300, pk.x, pk.y - 45, '融合充能!', fDef.color);
          return;
        }
        if (p.ammo > Math.round(maxF * FUSION_CONSTANTS.PROTECT_AMMO_RATIO)) {
          this.audio.playPickup(false);
          this.spawnTadpoleCoins(pk.x, pk.y - 24, 2, 5);
          this.addScore(300, pk.x, pk.y - 45, '融合保留 · +10币', '#ffe55c');
          return;
        }
      }
      const wt = weaponTable[pk.kind];
      const baseAmmo = Math.round((getUpgradedBaseAmmo(pk.kind, this.save) || wt.ammo) * (p.pickupAmmoMult || 1.0));
      if (p.weapon === pk.kind && getBuildingLevel(this.save, 'smith') >= 3) {
        p.ammo = Math.min(baseAmmo * 2, p.ammo + Math.round(baseAmmo * 0.5));
        if (this.juice) this.juice.grinFaceTimer = 0.7;
        this.audio.playPickup(true);
        this.addScore(500, pk.x, pk.y - 45, `${wt.title} 弹药叠加!`, wt.col);
        return;
      }
      p.weapon = pk.kind;
      p.ammo = baseAmmo;
      if (this.juice) this.juice.grinFaceTimer = 0.8;
      this.audio.playPickup(true);
      this.audio?.announce('weapon_' + pk.kind);
      this.triggerFanfare('weapon');
      this.addScore(500, pk.x, pk.y - 45, wt.title, wt.col);
      this.showBanner(wt.title, wt.sub, wt.col, 1.35);
    } else if (pk.kind === 'SHIELD') {
      p.shield = Math.max(p.shield, Math.min(80, p.shield + 60));
      this.audio.playShieldHit();
      this.addScore(600, pk.x, pk.y - 45, 'ENERGY SHIELD!', '#66f0ff');
      this.showBanner('AEGIS SHIELD!', '能量护盾展开，吸收伤害！', '#66f0ff', 1.3);
    } else if (pk.kind === 'JETPACK') {
      p.hasJetpack = true;
      p.jetFuel = 3;
      this.audio.playJetpack();
      this.addScore(600, pk.x, pk.y - 45, 'JETPACK EQUIPPED!', '#ffae42');
      this.showBanner('FROG JETPACK!', '喷射背包装备，空中可喷射！', '#ffae42', 1.5);
    } else if (pk.kind === 'OVERDRIVE') {
      p.overdrive = 14;
      this.audio.playOverdrive();
      this.addScore(1000, pk.x, pk.y - 45, 'GOLDEN OVERDRIVE!', '#ffe94d');
      this.showBanner('GOLDEN OVERDRIVE!', '金蛙狂暴模式，火力飙升！', '#ffe94d', 1.5);
    } else if (pk.kind === 'MEDKIT') {
      healPlayer(this, p, 55);
      if (this.slug.active) this.slug.hp = Math.min(this.slug.maxHp, this.slug.hp + 45);
      this.audio.playPickup(false);
      this.addScore(800, pk.x, pk.y - 45, 'HP UP! +800', '#7dff75');
    } else if (pk.kind === 'BOMB') {
      p.bombs += 8;
      if (this.slug.active) this.slug.cannonAmmo += 6;
      this.audio.playPickup(false);
      this.addScore(300, pk.x, pk.y - 45, 'BOMBS +8!', '#ffc459');
    }
  }

  // ==================== 11 ENEMY ARCHETYPES AI ====================

  _updateEnemies(dt) {
    const p = this.player;
    const iso = this.getStageIsolation();
    // W6-M4 S3: dropped mugs (gravity, one bounce, fade out after 1.5s)
    if (this.droppedProps && this.droppedProps.length) {
      for (let k = this.droppedProps.length - 1; k >= 0; k--) {
        const m = this.droppedProps[k];
        m.age += dt;
        if (m.age >= m.life) { this.droppedProps.splice(k, 1); continue; }
        m.vy += 1100 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rot += m.vr * dt;
        if (m.y >= m.groundY) {
          m.y = m.groundY;
          if (!m.bounced) { m.bounced = true; m.vy = -Math.abs(m.vy) * 0.38; m.vx *= 0.6; m.vr *= 0.6; }
          else { m.vy = 0; m.vx = 0; m.vr = 0; }
        }
      }
    }
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.flash > 0) e.flash -= dt;
      if (e.hitAnim > 0) e.hitAnim -= dt;
      if (e.shootAnim > 0) e.shootAnim -= dt;
      if (e.frizzTimer > 0) e.frizzTimer = Math.max(0, e.frizzTimer - dt);
      // W6-M8: ice-burst frozen enemies skip AI, movement and firing
      if (e.frozenT > 0) {
        e.frozenT = Math.max(0, e.frozenT - dt);
        e.vx = 0;
        e.windupTimer = 0;
        e._fireNow = false;
        continue;
      }
      // W6-M4 S4: goats in an idle skit stand still, never fire (interrupted by updateIdleSkits / _damageEnemy / blasts)
      if (e.skit) {
        e.vx = 0;
        e.windupTimer = 0;
        e._fireNow = false;
        continue;
      }
      // W4-M1: damped hit knockback + hit squash timer (always lock-arena clamped)
      if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - dt);
      if (Math.abs(e.vx) > 100 && e.y >= GROUND_Y - 2 && this.nextFxRandom() < chance60(0.05, dt)) this._spawnBiomeKick(e.x - Math.sign(e.vx) * 14, 1);
      if (e.knockVx) this._applyEnemyKnock(e, dt);
      if (e.enterTimer > 0) {
        e.enterTimer = Math.max(0, e.enterTimer - dt);
        if (e.enterDash) {
          e.x -= 420 * dt;
          if (this.nextFxRandom() < chance60(0.35, dt)) this.particles.spawnDust(e.x + 14, e.y, 1);
        }
        if (e.enterTimer <= 0) this.particles.spawnDust(e.x, e.y, 4);
      }
      if (e.dousedTimer > 0) { // W6-M7 S3: strider splash mutes the goat (separate from canFire, which applyWaterToEnemies rewrites every frame)
        e.dousedTimer = Math.max(0, e.dousedTimer - dt);
        e._dripT = (e._dripT || 0) - dt;
        if (e._dripT <= 0) { e._dripT = 0.15; this.particles.spawnHitSparks(e.x + (this.nextFxRandom() - 0.5) * 30, e.y - 50 - this.nextFxRandom() * 30, '#9fe8ff', 1); }
        e.windupTimer = 0;
        e._fireNow = false;
      }
      if (e.windupTimer > 0) {
        e.windupTimer = Math.max(0, e.windupTimer - dt);
        if (e.windupTimer <= 0) e._fireNow = true;
      }
      if (e.stunTimer > 0) {
        e.windupTimer = 0;
        e._fireNow = false;
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.vx *= damp60(0.82, dt);
        continue;
      }
      if (e.canFire === false || e.dousedTimer > 0) {
        e.aiTimer = Math.max(e.aiTimer || 0, 0.25);
      }
      const prevEnemyX = e.x;
      if (p.camouflaged && !e.isMidBoss) {
        e.vx *= damp60(0.85, dt);
        continue;
      }
      e.animTimer += dt * 7;

      // W6-M4 S3: goat startle on first sight ("!" + hop + dropped mug), then normal AI (fire still uses windup)
      if (!e.discovered && !e.skit && !e.isMidBoss && e.type !== 'turret' && e.type !== 'bunker' && e.type !== 'ufo' && e.type !== 'mech'
        && e.x >= this.camX && e.x <= this.camX + VIEW_WIDTH && Math.abs(p.x - e.x) < 700) {
        e.discovered = true;
        if (!(e.enterTimer > 0 || e.parachute)) { // enterDash stays true after the dash ends, so only enterTimer marks an ongoing entry
          this._goatStartle(e, 0.4);
        }
      }
      if (e.alertT > 0) {
        e.alertT = Math.max(0, e.alertT - dt);
        e.vx = 0;
        e.windupTimer = 0;
        e._fireNow = false;
        continue;
      }

      const dx = p.x - e.x;
      const dist = Math.abs(dx);

      if (e.parachute) {
        e.vy = 95;
        e.y += e.vy * dt;
        e.x += Math.sin(this.time * 4 + i) * 35 * dt;
        if (iso.hideStageGround) {
          if (e.y > VIEW_HEIGHT + 90) {
            this.enemies.splice(i, 1);
          }
          continue;
        }
        if (e.y >= GROUND_Y) { e.y = GROUND_Y; e.vy = 0; e.parachute = false; }
        continue;
      }

      // T4: Goat Personality Brain
      const brainRes = updateGoatBrain(this, e, i, dt);
      if (brainRes === 'removed') continue;
      if (brainRes === true) {
        // Brain took over (flee/charge/eat...) -> cancel any pending telegraphed shot
        e.windupTimer = 0;
        e._fireNow = false;
        // Still apply boundary clamping UNLESS surrendering or fleeing!
        const isEscaping = e.aiState === 'surrender' || e.aiState === 'flee';
        if (this.mode?.type === 'endless') {
          // Only surrendered goats exiting for mercy removal may leave right edge; all others stay in arena
          if (!e.fleeFromSurrender) e.x = Math.min(VIEW_WIDTH - 24, e.x);
        } else if (!isEscaping) {
          if (this.activeLockEncounter && !this.activeLockEncounter.isBossZone) {
            const effLock = this._getEffectiveLockCamX(this.activeLockEncounter);
            const lockMin = effLock + 42;
            const lockMax = Math.min(this.stageLength - 24, effLock + VIEW_WIDTH - 42);
            e.x = Math.max(lockMin, Math.min(lockMax, e.x));
          } else if (e.x < this.camX - 150) {
            this.enemies.splice(i, 1);
          } else {
            e.x = Math.min(this.stageLength - 24, e.x);
          }
        }
        continue;
      }

      if (e.type === 'wizard') {
        // W6-M8: Regress Wizard Goat - keeps 360-520px away, 0.6s staff telegraph, then a slow spiral regress orb
        e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        e.vx = dist < 360 ? -e.facing * 90 : dist > 520 ? e.facing * 90 : 0;
        e.x += e.vx * dt;
        this._keepOnPlatform(e);
        if (e._fireNow) {
          e._fireNow = false;
          e.aiTimer = 3.2;
          e.shootAnim = 0.3;
          const aimX = p.x - e.x;
          const aimY = (p.y - 40) - (e.y - 74);
          const len = Math.hypot(aimX, aimY) || 1;
          this.enemyBullets.push({
            kind: 'regress', x: e.x + e.facing * 30, y: e.y - 74,
            vx: (aimX / len) * 220, vy: (aimY / len) * 220,
            r: 14, dmg: 0, life: 4.2, spin: this.nextFxRandom() * 6.28,
          });
          this.audio.playEnemyShot('astro', e.x - p.x);
        } else if (
          e.aiTimer <= 0 &&
          dist < 640 &&
          e.x >= this.camX + ENEMY_FIRE_VIEW_PAD &&
          e.x <= this.camX + VIEW_WIDTH - ENEMY_FIRE_VIEW_PAD &&
          e.windupTimer <= 0 &&
          e.enterTimer <= 0
        ) {
          e.windupTimer = 0.6;
          e.windupMax = 0.6;
          this.audio.playEnemyTelegraph('astro');
        }
      } else if (e.type === 'rifle' || e.type === 'astro') {
        e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        if (dist > 340) e.vx = e.facing * 110;
        else if (dist < 170) e.vx = -e.facing * 75;
        else e.vx = 0;
        e.x += e.vx * dt;
        this._keepOnPlatform(e);

        if (this._enemyFireGate(e, dist < 590)) {
          e.aiTimer = (e.type === 'astro' ? 1.35 : 1.55) + this.nextRandom() * 0.75;
          e.shootAnim = 0.25;
          const aimX = p.x - e.x;
          const aimY = (p.y - 42) - (e.y - 44);
          const len = Math.hypot(aimX, aimY) || 1;
          const spd = e.type === 'astro' ? 360 : 315;
          const cryoShot = e.cryo && ((e._shots = (e._shots || 0) + 1) % 3 === 1);
          this.enemyBullets.push({
            kind: cryoShot ? 'ice' : (e.type === 'astro' ? 'plasma' : 'bullet'),
            x: e.x + e.facing * 32, y: e.y - 44,
            vx: (aimX / len) * spd, vy: (aimY / len) * spd,
            r: cryoShot ? 9 : 6, dmg: cryoShot ? 10 : 14, life: 2.6,
          });
          this.particles.spawnMuzzleFlash(e.x + e.facing * 36, e.y - 44, e.facing, 0, 10);
        }
      } else if (e.type === 'charger') {
        if (e.vx === 0) e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) { e.facing = dx >= 0 ? 1 : -1; e.aiTimer = 1.6; }
        e.vx = e.facing * 265;
        e.x += e.vx * dt;
        if (this.nextFxRandom() < 0.22) this.particles.spawnDust(e.x - e.facing * 18, e.y, 1);
        if (Math.abs(e.x - p.x) < 42 - (22 - this._playerHurtBox().halfW) && Math.abs(e.y - p.y) < 55) {
          this.hurtPlayer(18, { heavy: true });
          e.facing = -e.facing;
          e.aiTimer = 1.1;
        }
      } else if (e.type === 'bazooka') {
        e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 640)) {
          e.aiTimer = 2.3 + this.nextRandom() * 0.9;
          e.shootAnim = 0.35;
          this.enemyBullets.push({
            kind: 'rocket', x: e.x + e.facing * 34, y: e.y - 52,
            vx: e.facing * 245, vy: -55, gravity: 95, r: 9, dmg: 22, life: 3.4,
          });
          this.particles.spawnMuzzleFlash(e.x + e.facing * 38, e.y - 52, e.facing, 0, 14);
        }
      } else if (e.type === 'shield') {
        // Shield Guard Goat: marches slowly toward player, blocks frontal normal bullets!
        e.facing = dx >= 0 ? 1 : -1;
        e.vx = dist > 72 ? e.facing * 72 : 0;
        e.x += e.vx * dt;
        e.aiTimer -= dt;
        if (Math.abs(e.x - p.x) < 48 - (22 - this._playerHurtBox().halfW) && Math.abs(e.y - p.y) < 58) {
          this.hurtPlayer(16);
        } else if (this._enemyFireGate(e, dist < 440)) {
          e.aiTimer = 2.0 + this.nextRandom() * 0.7;
          e.shootAnim = 0.18;
          this.enemyBullets.push({
            kind: 'bullet', x: e.x + e.facing * 32, y: e.y - 46,
            vx: e.facing * 290, vy: 0, r: 6, dmg: 14, life: 2.3,
          });
        }
      } else if (e.type === 'pyro') {
        // Pyro Goat: closes in and fires fiery arcs!
        e.facing = dx >= 0 ? 1 : -1;
        e.vx = dist > 230 ? e.facing * 125 : 0;
        e.x += e.vx * dt;
        this._keepOnPlatform(e);
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 390)) {
          e.aiTimer = 1.65 + this.nextRandom() * 0.7;
          e.shootAnim = 0.18;
          for (let k = -1; k <= 1; k++) {
            this.enemyBullets.push({
              kind: 'flame', x: e.x + e.facing * 38, y: e.y - 44,
              vx: e.facing * (250 + k * 35), vy: k * 45 - 20,
              r: 9, dmg: 15, life: 1.25,
            });
          }
          this.particles.spawnFlamePuff(e.x + e.facing * 42, e.y - 44, e.facing * 140, 0, 14);
        }
      } else if (e.type === 'bunker') {
        // Destructible Enemy Spawner Fortress Bunker! Fires twin bursts & deploys troops until destroyed!
        e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        e.spawnCd -= dt;
        if (this._enemyFireGate(e, dist < 680)) {
          e.aiTimer = e.isMidBoss ? 1.35 : 1.75;
          for (const dy of [-14, 6]) {
            this.enemyBullets.push({
              kind: 'bullet', x: e.x + e.facing * 48, y: e.y - 52 + dy,
              vx: e.facing * 355, vy: 0, r: 7, dmg: 14, life: 2.5,
            });
          }
          if (e.isMidBoss) {
            this.enemyBullets.push({
              kind: 'mortar', x: e.x, y: e.y - 88,
              vx: e.facing * (190 + this.nextRandom() * 140), vy: -390,
              gravity: 650, r: 9, dmg: 18, life: 3.0,
            });
          }
          this.particles.spawnMuzzleFlash(e.x + e.facing * 50, e.y - 52, e.facing, 0, 16);
        }
        if (e.spawnCd <= 0 && dist < 760 && e.x <= this.camX + VIEW_WIDTH + BUNKER_REINFORCE_VIEW_PAD && this.enemies.length < 5) {
          e.spawnCd = e.isMidBoss ? 4.2 : 5.2;
          this._spawnEnemy({
            type: e.spawnType || 'rifle',
            x: e.x - 52,
            y: e.y,
            swim: e.spawnType === 'diver' && this.stage.swimMode,
          });
          this.particles.addPopup(e.x, e.y - 102, '增援出击！摧毁碉堡！', '#ff8c42', 1.0);
        }
      } else if (e.type === 'turret') {
        // Stationary Armored Bunker Turret firing twin bursts!
        e.facing = dx >= 0 ? 1 : -1;
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 660)) {
          e.aiTimer = 1.85 + this.nextRandom() * 0.6;
          e.shootAnim = 0.18;
          for (const dy of [-10, 8]) {
            this.enemyBullets.push({
              kind: 'bullet', x: e.x + e.facing * 42, y: e.y - 46 + dy,
              vx: e.facing * 360, vy: 0, r: 6, dmg: 13, life: 2.4,
            });
          }
          this.particles.spawnMuzzleFlash(e.x + e.facing * 44, e.y - 46, e.facing, 0, 14);
        }
      } else if (e.type === 'diver') {
        // Scuba Harpoon Goat: swims smoothly in Deep Sea or hops on decks!
        e.facing = dx >= 0 ? 1 : -1;
        if (e.swim) {
          e.x += (dist > 280 ? e.facing * 95 : -e.facing * 45) * dt;
          e.y = e.baseY + Math.sin(this.time * 2.6 + i) * 48;
          if (this.nextFxRandom() < 0.08) this.particles.spawnBubble(e.x, e.y - 68, 3);
        } else {
          e.x += (dist > 260 ? e.facing * 100 : 0) * dt;
        }
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 580)) {
          e.aiTimer = 1.8 + this.nextRandom() * 0.8;
          e.shootAnim = 0.18;
          const aimX = p.x - e.x;
          const aimY = (p.y - 42) - (e.y - 46);
          const len = Math.hypot(aimX, aimY) || 1;
          const cryoShot = e.cryo && ((e._shots = (e._shots || 0) + 1) % 3 === 1);
          this.enemyBullets.push({
            kind: cryoShot ? 'ice' : 'harpoon', x: e.x + e.facing * 36, y: e.y - 46,
            vx: (aimX / len) * 340, vy: (aimY / len) * 340,
            r: cryoShot ? 9 : 7, dmg: cryoShot ? 10 : 15, life: 2.5,
          });
        }
      } else if (e.type === 'jet') {
        // Jetpack Sky Goat: hovers high and swoops strictly inside visible arena!
        e.facing = dx >= 0 ? 1 : -1;
        const minVisX = this.camX + 80;
        const maxVisX = this.camX + VIEW_WIDTH - 80;
        const rawTargetX = p.x + (i % 2 === 0 ? 210 : -210);
        const targetX = Math.max(minVisX, Math.min(maxVisX, rawTargetX));
        e.x += Math.sign(targetX - e.x) * Math.min(Math.abs(targetX - e.x), 145 * dt);
        e.y = Math.max(100, Math.min(GROUND_Y - 50, e.baseY + Math.sin(this.time * 3.4 + e.phase) * 44));
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 620)) {
          e.aiTimer = 1.65 + this.nextRandom() * 0.7;
          e.shootAnim = 0.18;
          const aimX = p.x - e.x;
          const aimY = (p.y - 38) - (e.y - 35);
          const len = Math.hypot(aimX, aimY) || 1;
          this.enemyBullets.push({
            kind: 'plasma', x: e.x + e.facing * 26, y: e.y - 35,
            vx: (aimX / len) * 310, vy: (aimY / len) * 310,
            r: 7, dmg: 15, life: 2.7,
          });
        }
      } else if (e.type === 'ufo') {
        // Alien Goat UFO Drone: glides smoothly anchored inside visible screen!
        e.facing = dx >= 0 ? 1 : -1;
        const minVisX = this.camX + 80;
        const maxVisX = this.camX + VIEW_WIDTH - 80;
        const anchorX = Math.max(minVisX + 60, Math.min(maxVisX - 60, e.baseX));
        e.x = anchorX + Math.sin(this.time * 1.8 + e.phase) * 95;
        e.y = Math.max(95, Math.min(GROUND_Y - 90, e.baseY + Math.cos(this.time * 2.4 + e.phase) * 34));
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 650)) {
          e.aiTimer = 2.0 + this.nextRandom() * 0.6;
          e.shootAnim = 0.18;
          for (const ang of [Math.PI * 0.35, Math.PI * 0.5, Math.PI * 0.65]) {
            this.enemyBullets.push({
              kind: 'plasma', x: e.x, y: e.y - 12,
              vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260,
              r: 8, dmg: 16, life: 2.8,
            });
          }
        }
      } else if (e.type === 'mech') {
        // Heavy Armored Mech-Goat Commando: slow, tanky, fires 3-round fan!
        e.facing = dx >= 0 ? 1 : -1;
        e.vx = dist > 260 ? e.facing * 68 : 0;
        e.x += e.vx * dt;
        e.aiTimer -= dt;
        if (this._enemyFireGate(e, dist < 620)) {
          e.aiTimer = 2.0 + this.nextRandom() * 0.6;
          e.shootAnim = 0.18;
          for (const spread of [-0.14, 0, 0.14]) {
            const baseAng = e.facing === 1 ? 0 : Math.PI;
            this.enemyBullets.push({
              kind: 'bullet', x: e.x + e.facing * 42, y: e.y - 54,
              vx: Math.cos(baseAng + spread) * 355, vy: Math.sin(baseAng + spread) * 355,
              r: 7, dmg: 16, life: 2.6,
            });
          }
          this.particles.spawnMuzzleFlash(e.x + e.facing * 48, e.y - 54, e.facing, 0, 16);
        }
      }

      if (e._waterSlow) {
        e.x = prevEnemyX + (e.x - prevEnemyX) * 0.5;
      }
      if (e.slimeTimer > 0) {
        e.x = prevEnemyX + (e.x - prevEnemyX) * SLIME_CFG.SLOW_MULT;
      }

      // Cull straggler enemies far behind camera when NOT in a locked wave;
      // during a locked wave, keep EVERY enemy strictly inside the visible arena so it can NEVER escape off-screen!
      if (this.mode?.type === 'endless') {
        // Keep endless enemies within the 1-screen arena on the right; allow reaching left gate (x <= 56)
        e.x = Math.min(VIEW_WIDTH - 24, e.x);
      } else if (this.activeLockEncounter && !this.activeLockEncounter.isBossZone) {
        const effLock = this._getEffectiveLockCamX(this.activeLockEncounter);
        const lockMin = effLock + 42;
        const lockMax = Math.min(this.stageLength - 24, effLock + VIEW_WIDTH - 42);
        e.x = Math.max(lockMin, Math.min(lockMax, e.x));
      } else if (e.x < this.camX - 150) {
        this.enemies.splice(i, 1);
      } else {
        e.x = Math.min(this.stageLength - 24, e.x);
      }
    }
  }

  _applyEnemyKnock(e, dt) {
    e.x += e.knockVx * dt;
    e.knockVx *= Math.pow(0.001, dt);
    if (Math.abs(e.knockVx) < 4) e.knockVx = 0;
    if (this.mode?.type === 'endless') {
      e.x = Math.min(VIEW_WIDTH - 24, e.x);
    } else if (this.activeLockEncounter && !this.activeLockEncounter.isBossZone) {
      const effLock = this._getEffectiveLockCamX(this.activeLockEncounter);
      const lockMin = effLock + 42;
      const lockMax = Math.min(this.stageLength - 24, effLock + VIEW_WIDTH - 42);
      e.x = Math.max(lockMin, Math.min(lockMax, e.x));
    } else {
      e.x = Math.min(this.stageLength - 24, e.x);
    }
  }

  _keepOnPlatform(e) {
    if (e.y < GROUND_Y - 10) {
      const plat = this.getActivePlatforms().find((pl) => Math.abs(pl.y - e.y) < 8 && e.x >= pl.x - 20 && e.x <= pl.x + pl.w + 20);
      if (plat) e.x = Math.max(plat.x + 18, Math.min(plat.x + plat.w - 18, e.x));
    }
  }

  _damageEnemy(enemy, dmg, knockVx = 160, pierceShield = false, damageKind = 'normal') {
    if (this._instantShot) this._instantShot.hit = true;
    // Shield Guard blocks normal frontal bullets (unless stuck!)
    if (enemy.type === 'shield' && enemy.aiState !== 'stuck' && !pierceShield && Math.sign(knockVx) !== 0 && Math.sign(knockVx) === -enemy.facing) {
      this.particles.spawnHitSparks(enemy.x + enemy.facing * 24, enemy.y - 48, '#a8d8ff', 6);
      this.audio.playShieldHit();
      return;
    }

    const dailyDmgMult = this.dailyDamageMult || 1.0;
    const slimeMult = enemy.slimeTimer > 0 ? SLIME_VULN_MULT : 1.0;
    const frozenMult = (enemy.frozenT || 0) > 0 ? FORM_CFG.frozen.frozenVulnMult : 1.0;
    const poisonVulnMult = (enemy.poisonTimer > 0 && this.player?.characterId === 'red' && (this.player?.charPassiveLevel || 0) >= 1)
      ? CHAR_POISON_CFG.LV1_VULN_MULT : 1.0;
    const finalDmg = (enemy.aiState === 'stuck' ? dmg * GOAT_CFG.STUCK_DMG_MULT : dmg) * slimeMult * frozenMult * poisonVulnMult * dailyDmgMult;
    enemy.hp -= finalDmg;
    if (enemy.isMidBoss) refreshComboTimer(this, SCORING_CFG.BOSS_HOLD_THROTTLE);
    if (enemy.poisonTimer > 0 && damageKind !== 'poison') {
      enemy.poisonTimer = Math.min(CHAR_POISON_CFG.DURATION, enemy.poisonTimer + CHAR_POISON_CFG.EXTEND_PER_HIT);
    }
    const wasSkit = !!enemy.skit; // W6-M4 S4: sneak attack bonus if the goat was still in its idle skit
    if (wasSkit) interruptSkit(this, enemy, enemy.hp <= 0);
    enemy.flash = 0.09;
    enemy.hitAnim = 0.12;
    enemy._lastDamageKind = damageKind;
    const hitDir = Math.sign(knockVx || 0);
    const isMetal = enemy.type === 'mech' || enemy.type === 'bunker' || enemy.type === 'turret' || enemy.type === 'ufo' || enemy.type === 'shield';
    if (hitDir !== 0) {
      // W4-M1: directional spray along the bullet's travel direction
      this.particles.spawnDirectionalSparks(enemy.x - hitDir * enemy.w * 0.25, enemy.y - enemy.h * 0.5, hitDir, isMetal ? '#bfe8ff' : '#ffd84d', 7);
    } else {
      this.particles.spawnHitSparks(enemy.x, enemy.y - enemy.h * 0.5, '#ffd84d', 6);
    }
    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);
      onEnemyKilledGoatBrain(this, enemy);
      if (enemy.type === 'wizard') this.pickups.push({ kind: 'grow_bug', x: enemy.x, y: enemy.y - 30, vx: 0, vy: -180, bob: 0, life: 1e9 }); // W6-M8: guaranteed antidote
      if (enemy.towerRef) enemy.towerRef.riderDefeated = true;
      playKillVfx(this, enemy.x, enemy.y - enemy.h * 0.5, enemy);
      registerKill(this);
      // P2: 短时连杀节拍（0.45s 内连续击杀 >=3 → 音高逐级上扬 + 末杀冲击环）
      const nowT = this.time || 0;
      const killDt = nowT - (this._lastKillAt ?? -99);
      this._rapidKills = (killDt >= 0 && killDt <= RAPID_KILL_WINDOW_SEC) ? Math.min(5, (this._rapidKills || 0) + 1) : 1;
      this._lastKillAt = nowT;
      if (this._rapidKills >= 3) {
        this.particles.spawnImpactRing(enemy.x, enemy.y - 36, '#ffe94d', 16);
      }
      this.audio.playHitImpact(isMetal ? 'metal' : 'flesh', this.scoring?.combo || 0, true, this._rapidKills);
      if ((this.scoring?.combo || 0) === 10) this.triggerFanfare('streak', '10 连杀！', '#ffe94d');
      if (
        (this.scoring?.combo || 0) > 0 &&
        (this.scoring.combo % 10 === 0) &&
        getBuildingLevel(this.save, 'tailor') >= 3 &&
        getEquippedKillVfx(this.save) !== 'default'
      ) {
        this.spawnTadpoleCoins(enemy.x, enemy.y - 44, 3, 5);
        this.particles.addPopup(enemy.x, enemy.y - 100, '潮流连杀 +15币!', '#ff9ae8', 1.05);
      }
      if (enemy.isMidBoss) {
        this.spawnTadpoleCoins(enemy.x, enemy.y - 42, 5, 8);
      } else if ((this.scoring?.combo || 0) >= 4) {
        this.spawnTadpoleCoins(enemy.x, enemy.y - 36, 1, 5);
      }
      // Track stage-specific special challenge kills
      if (this.scoring && !this.scoring.specialCompleted) {
        const sid = this.stage?.id;
        if (sid === 'oasis' && this.player && this.player.y < GROUND_Y - 60) {
          this.scoring.specialProgress = (this.scoring.specialProgress || 0) + 1;
          if (this.scoring.specialProgress >= 5) {
            markSpecialChallenge(this, '专属奖章：高台制霸！');
          }
        } else if (sid === 'cave' && damageKind === 'stalactite') {
          this.scoring.specialProgress = (this.scoring.specialProgress || 0) + 1;
          if (this.scoring.specialProgress >= 2) {
            markSpecialChallenge(this, '专属奖章：钟乳连杀！');
          }
        } else if (sid === 'ocean' && damageKind === 'barrel') {
          this.scoring.specialProgress = (this.scoring.specialProgress || 0) + 1;
          if (this.scoring.specialProgress >= 3) {
            markSpecialChallenge(this, '专属奖章：油桶保龄！');
          }
        } else if (sid === 'deepsea' && damageKind === 'mine') {
          this.scoring.specialProgress = (this.scoring.specialProgress || 0) + 1;
          if (this.scoring.specialProgress >= 2) {
            markSpecialChallenge(this, '专属奖章：水雷连爆！');
          }
        } else if (sid === 'sky' && this.player && (!this.player.onGround || this.mechanic?.freefallState === 'active')) {
          this.scoring.specialProgress = (this.scoring.specialProgress || 0) + 1;
          if (this.scoring.specialProgress >= 5) {
            markSpecialChallenge(this, '专属奖章：空战王牌！');
          }
        }
      }
      recordEnemyKillCodex(this, enemy.type);
      addCroakEnergy(this, FROG_ABILITIES_CFG.CROAK_KILL_GAIN);
      const ptsTable = { bunker: 900, mech: 600, ufo: 450, turret: 400, shield: 350, jet: 350, bazooka: 300, pyro: 280, astro: 300, diver: 280, charger: 250 };
      const pts = enemy.isMidBoss ? 2500 : (ptsTable[enemy.type] || 150);
      if (wasSkit) {
        this.addScore(100, enemy.x, enemy.y - 108, '偷袭！', '#ff9ad0');
        this.showBanner('偷袭！+100', '', '#ff9ad0', 1.0);
      }
      this.addScore(pts, enemy.x, enemy.y - 72, enemy.isMidBoss ? `MID-BOSS KO! +${pts}` : null, enemy.isMidBoss ? '#ffe94d' : '#ffe55c');
      if (enemy.isMidBoss) {
        this.hitStop = Math.max(this.hitStop, HITSTOP_TIERS.MIDBOSS);
      } else if (enemy.aiState === 'charging' || enemy.type === 'mech' || enemy.type === 'bunker' || enemy.type === 'ufo') {
        this.hitStop = Math.max(this.hitStop, HITSTOP_TIERS.ELITE);
      } else {
        // W4-M1: crunchy micro-freeze on normal kills (rate-limited so MG spray never stutters)
        tryMicroHitstop(this, HITSTOP_TIERS.NORMAL_KILL);
      }
      if (damageKind === 'explosion') {
        this.particles.spawnWoolPuff(enemy.x, enemy.y - 36, 14);
        this.particles.spawnWoolClumps(enemy.x, enemy.y - 36);
      }
      if (enemy.isMidBoss || enemy.type === 'bunker' || enemy.type === 'turret' || enemy.type === 'ufo' || enemy.type === 'mech') {
        this.particles.spawnExplosion(enemy.x, enemy.y - 45, enemy.isMidBoss ? 1.55 : 0.98);
        this.audio.playExplosion(enemy.isMidBoss || enemy.type === 'bunker');
      } else {
        this.audio.playGoatBleat('death', this.nextFxRandom());
      }
      const koSprite = damageKind === 'flame' ? 'goatCharred' : damageKind === 'electric' ? 'goatFrizz' : 'goatKO';
      // P2: 机械/装甲类敌人不再生成肉身山羊，改为弹地金属碎片 + 冲击环 + 电弧
      const isPureMachine = enemy.type === 'bunker' || enemy.type === 'turret' || enemy.type === 'ufo' || enemy.type === 'mech' || enemy.type === 'jet';
      if (isPureMachine) {
        const shardKeys = ['fxFXDEBRIS_03', 'fxFXDEBRIS_04', 'fxFXDEBRIS_05', 'fxFXDEBRIS_06', 'fxFXDEBRIS_07', 'fxFXDEBRIS_08'];
        const nShards = 5 + (this.nextFxRandom() < 0.5 ? 1 : 0);
        const shardFloorY = (enemy.type === 'ufo' || enemy.type === 'jet') ? GROUND_Y - 12 : Math.min(GROUND_Y - 12, enemy.y - 12);
        for (let si = 0; si < nShards; si++) {
          const sa = -Math.PI * (0.12 + 0.76 * this.nextFxRandom());
          const sp = 140 + this.nextFxRandom() * 220;
          this.koGoats.push({
            x: enemy.x + (this.nextFxRandom() - 0.5) * 30, y: enemy.y - 30 - this.nextFxRandom() * 30, floorY: shardFloorY,
            style: 'metal_shard', kind: damageKind, age: 0, bounces: 0,
            vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp - 80, rot: this.nextFxRandom() * Math.PI * 2, vrot: (this.nextFxRandom() - 0.5) * 16,
            life: 1.6, h: 20 + this.nextFxRandom() * 14, spriteKey: shardKeys[si % shardKeys.length],
          });
        }
        this.particles.spawnImpactRing(enemy.x, enemy.y - 36, '#ffae42', 18);
        for (let bi = 0; bi < 2; bi++) {
          const ba = this.nextFxRandom() * Math.PI * 2;
          const bl = 40 + this.nextFxRandom() * 30;
          this.particles.spawnLightningBolt(enemy.x, enemy.y - 40, enemy.x + Math.cos(ba) * bl, enemy.y - 40 + Math.sin(ba) * bl, '#e8fbff', 0.14);
        }
        return;
      }
      const koFloorY = (enemy.parachute || enemy.swim) ? GROUND_Y - 12 : Math.min(GROUND_Y - 12, enemy.y - 12);
      // W6-M4 S2: per-weapon death styles (plain goats only; falls back to the legacy KO if m4 art is missing)
      const m4Imgs = this.assets?.images || {};
      const plainGoat = !isMetal || enemy.type === 'shield';
      const koStyle = (!plainGoat || enemy.isMidBoss) ? null
        : (damageKind === 'flame' && m4Imgs.m4_goat_burn_0 && m4Imgs.m4_goat_burn_1) ? 'flame'
        : (damageKind === 'explosion') ? 'explosion'
        : (damageKind === 'electric' && m4Imgs.m4_goat_xray) ? 'electric'
        : (damageKind === 'shotgun_close' && m4Imgs.m4_goat_knockback) ? 'shotgun'
        : (damageKind === 'riddled') ? 'riddled'
        : (damageKind === 'disintegrate') ? 'disintegrate'
        : (damageKind === 'bubbled' && m4Imgs.m4_burp_bubble) ? 'bubbled'
        : null;
      if (koStyle) {
        const away = Math.sign(knockVx) || (this.player && enemy.x >= this.player.x ? 1 : -1) || 1;
        const base = { x: enemy.x, y: enemy.y - 22, floorY: koFloorY, kind: damageKind, style: koStyle, age: 0, bounces: 0 };
        if (koStyle === 'flame') {
          const dir = this.player ? (enemy.x >= this.player.x ? 1 : -1) : away;
          this.koGoats.push({ ...base, vx: dir * 140, vy: 0, rot: 0, vrot: 0, life: 3, runTime: 1.2, turnAt: 0.3 + this.nextFxRandom() * 0.6, turned: false,
            spriteKey: 'm4_goat_burn_0', depth: this._flameChainDepth || 0, spread: false, sparkT: 0 });
        } else if (koStyle === 'explosion') {
          this.koGoats.push({ ...base, vx: knockVx + (this.nextFxRandom() - 0.5) * 80, vy: -520, rot: 0, vrot: (knockVx >= 0 ? 1 : -1) * 14, life: 4, spriteKey: (m4Imgs.goatCharred ? 'goatCharred' : 'goatKO'), sliding: false, smokeT: 0, charred: true });
        } else if (koStyle === 'electric') {
          this.koGoats.push({ ...base, vx: 0, vy: 0, rot: 0, vrot: 0, life: 2, flashTime: 0.6, spriteKey: 'm4_goat_xray' });
        } else if (koStyle === 'riddled') {
          const pre = (enemy._lastFrame && m4Imgs[enemy._lastFrame]) ? enemy._lastFrame : 'goatIdle';
          this.koGoats.push({ ...base, vx: 0, vy: 0, rot: 0, vrot: 0, life: 2, riddleTime: 0.4, sparkT: 0, sparkOff: 0, away, jx: 0, jy: 0, h: 92, preDeath: true, flip: enemy.facing === 1 ? -1 : 1, spriteKey: pre, fallVx: away * 90 });
        } else if (koStyle === 'disintegrate') {
          const pre = (enemy._lastFrame && m4Imgs[enemy._lastFrame]) ? enemy._lastFrame : 'goatIdle';
          this.koGoats.push({ ...base, vx: 0, vy: 0, rot: 0, vrot: 0, life: 0.6, dissolveTime: 0.6, h: 92, preDeath: true, flip: enemy.facing === 1 ? -1 : 1, spriteKey: pre, px: [], pxT: 0 });
        } else if (koStyle === 'bubbled') {
          this.koGoats.push({ ...base, baseX: enemy.x, baseY: enemy.y - 22, vx: 0, vy: 0, rot: 0, vrot: 0, life: 1.4, bubbleTime: 1.4, h: 70, spriteKey: 'goatKO', bubbleKey: 'm4_burp_bubble', popped: false });
        } else {
          this.koGoats.push({ ...base, vx: away * 420, vy: 0, rot: 0, vrot: 0, life: 2, slideTime: 0.6, slideDir: away, spriteKey: 'm4_goat_knockback', startX: enemy.x });
          if (m4Imgs.m4_goat_helmet) {
            this.koGoats.push({ ...base, x: enemy.x, y: enemy.y - 70, style: 'helmet', vx: away * 60 + (this.nextFxRandom() - 0.5) * 60, vy: -480, rot: 0, vrot: away * 12, life: 3, h: 38, spriteKey: 'm4_goat_helmet', landed: false });
          }
        }
        return;
      }
      if (damageKind !== 'electric') {
        // P2: 普通肉身山羊 — 白闪停顿 → 抛飞 → 砸地弹跳 → 躺地闪烁淡出（physics 由 k.phys 标记启用，不影响旧 fall() 链）
        const away = Math.sign(knockVx) || (this.player && enemy.x >= this.player.x ? 1 : -1) || 1;
        if (m4Imgs.m4_goat_helmet && this.nextFxRandom() < KO_HELMET_DROP_CHANCE) {
          this.koGoats.push({
            x: enemy.x, y: enemy.y - 68, floorY: koFloorY,
            style: 'helmet', age: 0, bounces: 0,
            vx: away * 70 + (this.nextFxRandom() - 0.5) * 90,
            vy: -420 - this.nextFxRandom() * 90,
            rot: 0, vrot: away * 13,
            life: 2.4, h: 36, spriteKey: 'm4_goat_helmet', landed: false,
          });
        }
        // 山羊本体最后入栈（载具碾压逻辑会读取 koGoats 末项）
        this.koGoats.push({
          x: enemy.x, y: enemy.y - 22, floorY: koFloorY, phys: true,
          vx: knockVx + (this.nextFxRandom() - 0.5) * 80,
          vy: -330 - this.nextFxRandom() * 95,
          rot: 0, vrot: away * (8 + this.nextFxRandom() * 4),
          life: 2.2,
          spriteKey: koSprite,
          kind: damageKind,
          preFreeze: KO_PRE_FREEZE_SEC,
          bounces: 0,
          grounded: false,
          blinkT: 0,
        });
        return;
      }
      this.koGoats.push({
        x: enemy.x, y: enemy.y - 22,
        vx: knockVx + (this.nextFxRandom() - 0.5) * 80, vy: damageKind === 'electric' ? -140 : (-320 - this.nextFxRandom() * 90),
        rot: 0, vrot: damageKind === 'electric' ? 0 : (knockVx >= 0 ? 1 : -1) * 9,
        life: damageKind === 'electric' ? 0.55 : 1.2,
        spriteKey: koSprite,
        kind: damageKind,
      });
    } else {
      const isMachine = enemy.type === 'mech' || enemy.type === 'bunker' || enemy.type === 'turret' || enemy.type === 'ufo';
      if (!isMachine) this.audio.playGoatBleat('hit', this.nextFxRandom());
      this.audio.playHitImpact(isMetal || enemy.isMidBoss ? 'metal' : 'flesh', this.scoring?.combo || 0);
      // W4-M1: damped knockback by weight class + cartoon hit squash
      const fixed = enemy.type === 'bunker' || enemy.type === 'turret';
      const weightMult = fixed ? 0 : ((enemy.type === 'mech' || enemy.isMidBoss) ? 0.25 : 0.65);
      if (weightMult > 0 && knockVx) {
        enemy.knockVx = Math.sign(knockVx || 1) * Math.min(240, Math.abs(knockVx) * weightMult);
      }
      enemy.hitSquash = 0.14;
    }
  }

  _damageProp(prop, dmg) {
    if (!prop.alive) return;
    if (prop.kind === 'watchtower') {
      if (prop.state && prop.state !== 'standing') return;
      prop.hp -= dmg;
      prop.flash = 0.09;
      prop.wobble = 0.18;
      this.particles.spawnHitSparks(prop.x, prop.y - 60, this._towerDebris(prop).spark, 4);
      if (prop.hp <= 0) this._collapseWatchtower(prop);
      return;
    }
    if (prop.kind === 'barrel') {
      // W4-M3.3: hissing fuse first; a second hit while hissing (or a forced >=50 blast) detonates instantly;
      // explosions ignite neighbours on a 0.10s staggered chain fuse.
      prop.flash = 0.09;
      if (this._pendingChainLevel > 0) {
        if (!(prop.igniteTimer > 0) || prop.igniteTimer > 0.1) {
          prop.igniteTimer = 0.1;
          prop.chainLevel = this._pendingChainLevel;
        }
        return;
      }
      if (prop.igniteTimer > 0 || dmg >= 50) { this._explodeBarrel(prop); return; }
      prop.hp -= dmg;
      this.particles.spawnHitSparks(prop.x, prop.y - 26, '#f5c258', 5);
      if (prop.hp <= 1) {
        prop.igniteTimer = 0.28;
        prop.chainLevel = 0;
        this.audio.playShieldHit();
      }
      return;
    }
    prop.hp -= dmg;
    prop.flash = 0.09;
    this.particles.spawnHitSparks(prop.x, prop.y - 26, '#f5c258', 5);
    if (prop.hp <= 0) {
      prop.alive = false;
      if (prop.kind === 'engine_core') {
        // W6-M6 S8: airship engine core blows up (small blast hurts nearby goats)
        this._detonateExplosion(prop.x, prop.y - 40, 120, 12, true, 'explosion');
        this.particles.spawnExplosion(prop.x, prop.y - 40, 1.6);
        this.addScore(400, prop.x, prop.y - 90);
        this.spawnTadpoleCoins(prop.x, prop.y - 40, 3, 6);
      } else if (prop.kind === 'keel_charge') {
        // W6-M6 S7: hull-mounted depth charge, small blast (hurts nearby goats)
        this._detonateExplosion(prop.x, prop.y - 20, 90, 10, false, 'explosion');
        this.particles.spawnBubble(prop.x, prop.y - 20, 8);
        this.addScore(200, prop.x, prop.y - 54);
        this.spawnTadpoleCoins(prop.x, prop.y - 20, 2, 5);
      } else if (prop.kind === 'crate') {
        this.audio.playCrateSmash();
        this.particles.spawnWoodSplinters(prop.x, prop.y - 26);
        this.addScore(100, prop.x, prop.y - 54);
        if (prop.drop) {
          const propDrop = (prop.randomWeapon && getFusionPartnerWeapons(this.player?.weapon).length > 0) ? 'WEAPON' : prop.drop;
          this._spawnPickup(propDrop, prop.x, prop.y - 30);
        }
        this.spawnTadpoleCoins(prop.x, prop.y - 26, 2, 5);
      } else if (prop.kind === 'barrel') {
        prop.alive = true;
        this._explodeBarrel(prop);
      } else if (prop.kind === 'cover_wall') {
        this.audio.playCrateSmash();
        this.particles.spawnWoodSplinters(prop.x, prop.y - (prop.h || 58) * 0.5);
        this.particles.spawnDust(prop.x, prop.y - 12, 10);
        this.addScore(150, prop.x, prop.y - 54);
      } else if (prop.kind === 'dirt_wall') {
        // W6-M7 S4b: sandstone wall crumbles
        this.audio.playCrateSmash();
        this.particles.spawnDust(prop.x, prop.y - 20, 16);
        this.particles.spawnDust(prop.x, prop.y - (prop.h || 150) * 0.6, 10);
        this.particles.spawnWoodSplinters(prop.x, prop.y - (prop.h || 150) * 0.5);
        this.shake = Math.max(this.shake, 4);
        this.addScore(150, prop.x, prop.y - 90);
      } else if (prop.kind === 'secret_wall') {
        this.audio.playExplosion(false);
        this.particles.spawnExplosion(prop.x, prop.y - (prop.h || 110) * 0.5, 0.95);
        this.particles.spawnWoodSplinters(prop.x, prop.y - (prop.h || 110) * 0.5);
        this.shake = Math.max(this.shake, 7);
        if (this.runStats) this.runStats.secretsFound = (this.runStats.secretsFound || 0) + 1;
        this.addScore(500, prop.x, prop.y - 78, prop.label || '发现隐藏密室！+500', '#ffe94d');
        const drops = Array.isArray(prop.drops) ? prop.drops : (prop.drop ? [prop.drop] : []);
        drops.forEach((dk, idx) => {
          this._spawnPickup(dk, prop.x + 36 + idx * 34, prop.y - 28);
        });
        this.spawnTadpoleCoins(prop.x, prop.y - 48, 4, 10);
      } else if (prop.kind === 'baby_cage') {
        this.audio.playCrateSmash();
        this.particles.spawnWoodSplinters(prop.x, prop.y - 26);
        this.addScore(300, prop.x, prop.y - 60, '救出小蛙 +300', '#9ef5a8');
        this.spawnTadpoleCoins(prop.x, prop.y - 26, 3, 10);
      } else if (prop.kind === 'bubble_rock') {
        this.audio.playSplash(false);
        this.particles.spawnBubble(prop.x, prop.y - 24, 12);
        this.addScore(150, prop.x, prop.y - 54, '气泡晶石 +150', '#8ef0ff');
        this.spawnTadpoleCoins(prop.x, prop.y - 24, 2, 5);
      }
    }
  }

  _detonateExplosion(x, y, radius, dmg, big = false, damageKind = 'explosion', opts = null) {
    if (this.runStats) this.runStats.explosions += 1;
    if (!opts?.noFx) this.particles.spawnExplosion(x, y, big ? 1.45 : 1.05);
    this.audio.playExplosion(big);
    this.shake = Math.max(this.shake, big ? 11 : 7);
    skitExplosion(this, x, y); // W6-M4 S4: blasts within 120px wake idle-skit goats

    const iso = this.getStageIsolation();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - x, (e.y - e.h * 0.5) - y) <= radius) {
        this._damageEnemy(e, dmg, (e.x >= x ? 1 : -1) * 280, true, damageKind);
        tryMicroHitstop(this, HITSTOP_TIERS.HEAVY_HIT);
      }
    }
    if (!iso.hideStageProps) {
      for (const prop of this.props) {
        if (prop.alive && Math.hypot(prop.x - x, (prop.y - (prop.h || 52) * 0.5) - y) <= radius) {
          this._damageProp(prop, dmg);
        }
      }
      checkEnvScreenExplosion(this, x, y, radius, dmg);
    }
    if (!iso.hideStagePows) {
      for (const pow of this.pows) {
        if (pow.state === 'tied' && Math.hypot(pow.x - x, (pow.y - 24) - y) <= radius) {
          this._rescuePow(pow);
        }
      }
    }
    if (this.boss.active && !this.boss.dead) {
      if (Math.hypot(this.boss.x - x, (this.boss.y - 110) - y) <= radius + 95) {
        this._damageBoss(opts?.bossDmg ?? dmg, x, y, opts?.bossCapExempt ? { capExempt: true } : null);
      }
    }
  }

  // ==================== 8 UNIQUE MULTI-PHASE BIOME BOSSES (DELEGATED TO bossController.js) ====================

  _damageBoss(dmg, hx, hy, opts = null) {
    damageBoss(this, dmg, hx, hy, opts);
  }

  // W4-M2: arcade brass stinger + big energy popup (rate-limited)
  triggerFanfare(kind, text = '', color = '#ffe94d') {
    if ((this.time || 0) - (this._lastFanfareAt ?? -9) < 0.5) return false;
    this._lastFanfareAt = this.time || 0;
    this.audio.playFanfare(kind);
    if (text && this.player) this.particles.addPopup(this.player.x, this.player.y - 118, text, color, 1.6);
    if (this.juice) this.juice.screenFlash = Math.max(this.juice.screenFlash || 0, 0.06);
    return true;
  }
  _updateBoss(dt) { updateBossMain(this, dt); }
  _startBossCharge(msg) { startBossCharge(this, msg); }
  _startBossLaser(axis, coord, color) { startBossLaser(this, axis, coord, color); }
  _startZeppelinBombRun() { startZeppelinBombRun(this); }
  _startStalactiteQuake() { startStalactiteQuake(this); }
  _updateBossHazards(dt) { updateBossHazards(this, dt); }
  _bossFireVolley() { bossFireVolley(this); }
  _bossFireSpread(count, color, speed) { bossFireSpread(this, count, color, speed); }
  _bossFireMortar() { bossFireMortar(this); }
  _bossFireSeaTorpedoes() { bossFireSeaTorpedoes(this); }
  _bossFireHomingTorpedoes() { bossFireHomingTorpedoes(this); }
  _bossFireRadialRing(count, color) { bossFireRadialRing(this, count, color); }

  // ==================== PROJECTILES & COLLISIONS ====================

  _updateProjectiles(dt) {
    // Player bullets
    const iso = this.playerBullets.length > 0 ? this.getStageIsolation() : null;
    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const b = this.playerBullets[i];
      b.life -= dt;

      // Homing guidance for [G] Seeker Swarm & Aqua Slug Torpedoes!
      if (b.homing) {
        if ((b.homingDelay || 0) > 0) {
          b.homingDelay -= dt;
        } else {
        let tx = null, ty = null, bestD = 720;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - b.x, (e.y - e.h * 0.5) - b.y);
          if (d < bestD) { bestD = d; tx = e.x; ty = e.y - e.h * 0.5; }
        }
        if (tx === null && this.boss.active && !this.boss.dead) {
          tx = this.boss.x; ty = this.boss.y - 110;
        }
        if (tx !== null) {
          const desired = Math.atan2(ty - b.y, tx - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const newAng = cur + Math.max(-5.8 * dt, Math.min(5.8 * dt, diff));
          const spd = Math.min(680, Math.hypot(b.vx, b.vy) + 320 * dt);
          b.vx = Math.cos(newAng) * spd;
          b.vy = Math.sin(newAng) * spd;
        }
        }
        if (this.nextFxRandom() < chance60(0.5, dt)) this.particles.spawnSmoke(b.x, b.y, false, 5);
      }

      if (b.ax) b.vx += b.ax * dt;
      if (b.ay) b.vy += b.ay * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.kind === 'R' && this.nextFxRandom() < chance60(0.65, dt)) this.particles.spawnSmoke(b.x, b.y, false, 7);
      if (b.kind === 'GR_MAIN') {
        if (this.nextFxRandom() < chance60(0.65, dt)) this.particles.spawnSmoke(b.x, b.y, false, 7);
        b.splitTimer -= dt;
        if (b.splitTimer <= 1e-6) {
          splitHiveRocket(this, b);
          this.playerBullets.splice(i, 1);
          continue;
        }
      }
      if ((b.kind === 'F' || b.kind === 'FS') && this.nextFxRandom() < chance60(0.45, dt)) this.particles.spawnFlamePuff(b.x, b.y, b.vx * 0.15, -35, 11);
      if (b.spawnsFireZone && b.y >= GROUND_Y) {
        spawnFireZone(this, b.x, GROUND_Y);
        this.playerBullets.splice(i, 1);
        continue;
      }

      let hit = false;
      const accOnHit = () => { if (b._acc && !b._accHit) { b._accHit = true; registerShotHit(this); } };

      if (!iso.hideStagePows) {
        for (const pow of this.pows) {
          if (pow.state === 'tied' && Math.abs(b.x - pow.x) < 34 && Math.abs(b.y - (pow.y - 30)) < 36) {
            this._rescuePow(pow);
            if (!b.pierce) hit = true;
            break;
          }
        }
      }

      // Check shootable interactive hazards (Cave Stalactite Traps & Deep Sea Chain-Blast Mines!)
      if (!hit && !iso.hideStageHazards) {
        for (const hz of this.hazards) {
          if (hz.kind === 'stalactite_trap' && hz.alive && !hz.falling) {
            if (Math.abs(b.x - hz.x) < 34 && Math.abs(b.y - hz.y) < 42) {
              hz.falling = true;
              hz.vy = 180;
              this.audio.playCrateSmash();
              this.particles.spawnHitSparks(hz.x, hz.y, '#88f0ff', 8);
              hit = true;
              break;
            }
          } else if (hz.kind === 'mine' && hz.alive) {
            const my = hz.y + Math.sin(hz.bob) * 18;
            if (Math.abs(b.x - hz.x) < 32 && Math.abs(b.y - my) < 32) {
              hz.hp -= b.dmg;
              if (hz.hp <= 0) {
                hz.alive = false;
                this._detonateExplosion(hz.x, my, 155, 22, true, 'mine');
                this.particles.addPopup(hz.x, my - 30, 'MINE BLAST!', '#ffaa33', 1.2);
              }
              hit = true;
              break;
            }
          }
        }
      }

      if (!hit && !iso.hideStageProps) {
        for (const prop of this.props) {
          if (prop.alive && Math.abs(b.x - prop.x) < prop.w * 0.55 && Math.abs(b.y - (prop.y - prop.h * 0.5)) < prop.h * 0.55) {
            if (b.explosive) {
              if (b.kind === 'GR_MAIN') splitHiveRocket(this, b);
              this._detonateExplosion(b.x, b.y, 105, b.dmg, true);
            } else { this._damageProp(prop, b.dmg); this._spawnBulletImpactRing(b); }
            if (!b.pierce) hit = true;
            break;
          }
        }
        if (!hit && checkEnvScreenBulletHit(this, b)) {
          if (b.explosive) {
            if (b.kind === 'GR_MAIN') splitHiveRocket(this, b);
            this._detonateExplosion(b.x, b.y, 90, b.dmg, false);
          }
          if (!b.pierce) hit = true;
        }
      }

      if (!hit) {
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (Math.abs(b.x - e.x) < e.w * 0.58 + b.r * 0.5 && Math.abs(b.y - (e.y - e.h * 0.5)) < e.h * 0.58 + b.r * 0.5) {
            if (b.pierce) {
              if (b.kind === 'F' || b.kind === 'FS') {
                if (!b._hitCdMap) b._hitCdMap = new WeakMap();
                const lastAt = b._hitCdMap.get(e);
                if (lastAt !== undefined && (this.time - lastAt) < FLAME_PIERCE_HIT_CD) continue;
                b._hitCdMap.set(e, this.time);
              } else {
                if (!b._hitSet) b._hitSet = new WeakSet();
                if (b._hitSet.has(e)) continue;
                b._hitSet.add(e);
              }
            }
            if (b.explosive) {
              if (b.kind === 'GR_MAIN') splitHiveRocket(this, b);
              this._detonateExplosion(b.x, b.y, b.splashRadius || 105, b.dmg, true);
            } else if (b.kind === 'C') {
              if (b.slimeCoated) applySlimeSlow(this, e);
              this._damageEnemy(e, b.dmg, Math.sign(b.vx) * 200, true, 'electric');
              this._triggerChainLightning(e, b.dmg, b.extraArcs || 0);
            } else {
              if (b.slimeCoated) applySlimeSlow(this, e);
              const dmgType = (b.kind === 'F' || b.kind === 'FS') ? 'flame' : (b.kind === 'HC' ? 'electric'
                : b.kind === 'G' ? 'explosion' : b.kind === 'H' ? 'riddled' : b.kind === 'PLASMA' ? 'disintegrate' : b.kind === 'AQUA' ? 'bubbled' : 'normal');
              this._damageEnemy(e, b.dmg, Math.sign(b.vx) * 210, b.kind === 'F' || b.kind === 'FS' || b.kind === 'G' || b.kind === 'GR_MINI' || b.kind === 'HC' || b.kind === 'PLASMA', dmgType);
              if (b.reflectedFromDmg > 0 && !b._coinDropped) {
                b._coinDropped = true;
                this.spawnTadpoleCoins(e.x, e.y - 24, 2, 6);
              }
              if (b.shockDuration) applyRailShock(e, b.shockDuration);
            }
            accOnHit();
            this._spawnBulletImpactRing(b);
            if (!b.pierce) { hit = true; break; }
            else { b.life -= 0.08; }
          }
        }
      }

      if (!hit && this.boss.active && !this.boss.dead) {
        if (bossHitTest(this, b.x, b.y, b).hit) {
          accOnHit();
          if (b.explosive) {
            if (b.kind === 'GR_MAIN') splitHiveRocket(this, b, true);
            this._detonateExplosion(b.x, b.y, 105, b.dmg, true);
          } else {
            let bossDmg = b.reflectedFromDmg > 0
              ? Math.min(24, Math.max(14, Math.round(b.reflectedFromDmg * 1.25)))
              : b.dmg;
            // Rebalance multi-pellet / high-rate flames, homing swarm & hive mini-missiles vs Boss
            if (!(b.reflectedFromDmg > 0)) {
              if (b.kind === 'FS') bossDmg *= BOSS_DMG_MULT_FS;
              else if (b.kind === 'F') bossDmg *= BOSS_DMG_MULT_F;
              else if (b.kind === 'GR_MINI') bossDmg *= BOSS_DMG_MULT_GR_MINI;
              else if (b.kind === 'G') bossDmg *= BOSS_DMG_MULT_G;
            }
            this._damageBoss(bossDmg, b.x, b.y);
            if (b.reflectedFromDmg > 0) {
              if (!b._coinDropped) {
                b._coinDropped = true;
                this.spawnTadpoleCoins(b.x, b.y - 24, 2, 6);
              }
              if (this.stage?.id === 'desert' && this.boss.dead) {
                markSpecialChallenge(this, '专属奖章：反吐终结！');
              } else if (this.stage?.id === 'space') {
                markSpecialChallenge(this, '专属奖章：弹幕反制！');
              }
            }
            if (b.kind === 'C') {
              this.particles.spawnLightningBolt(b.x - 40, b.y, this.boss.x, this.boss.y - 120, '#72f4ff', 0.2);
              const hasChainTarget = this.enemies.some(
                (e) => e.hp > 0 && Math.hypot(e.x - this.boss.x, (e.y - e.h * 0.5) - (this.boss.y - 110)) <= TESLA_BOSS_CHAIN_CHECK_R
              );
              if (!hasChainTarget && !this.boss.dead) {
                this.particles.spawnLightningBolt(this.boss.x - 52, this.boss.y - 84, this.boss.x + 36, this.boss.y - 152, '#ffe94d', 0.24);
                this.particles.spawnHitSparks(this.boss.x, this.boss.y - 115, '#ffe94d', 8);
                this._damageBoss(bossDmg * TESLA_SOLO_BOSS_BONUS, this.boss.x, this.boss.y - 115);
              }
            }
            if (b.shockDuration) applyRailShock(this.boss, b.shockDuration);
          }
          hit = true;
        }
      }

      if (!hit && b.explosive && b.y >= GROUND_Y) {
        if (b.kind === 'GR_MAIN') splitHiveRocket(this, b);
        this._detonateExplosion(b.x, GROUND_Y - 6, 105, b.dmg, true);
        hit = true;
      }
      // W4-M1: plain bullets striking the ground pop a small impact ring + dirt puff
      if (!hit && !b.explosive && !b.pierce && b.y >= GROUND_Y && b.vy > 0 && !iso.hideStageGround && !this.stage.swimMode) {
        b.y = GROUND_Y;
        this._spawnBulletImpactRing(b);
        this.particles.spawnDust(b.x, GROUND_Y, 2);
        hit = true;
      }

      if (hit || b.life <= 0 || b.x < this.camX - 80 || b.x > this.camX + VIEW_WIDTH + 100 || b.y < -60 || b.y > VIEW_HEIGHT + 40) {
        this.playerBullets.splice(i, 1);
      }
    }

    // T10: Update fusion ground fire zones & railgun shock DoT
    updateFusionEffects(this, dt);

    // Enemy bullets
    const p = this.player;
    const hb = this._playerHurtBox();
    const pTop = hb.top;
    const pHalfW = hb.halfW;

    const ebSpeedMult = this.getEnemyBulletSpeedMult();
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (ebSpeedMult !== 1.0 && !b._dailySpeedScaled) {
        b.vx *= ebSpeedMult;
        b.vy *= ebSpeedMult;
        if (b.gravity) b.gravity *= ebSpeedMult * ebSpeedMult;
        b._dailySpeedScaled = true;
      }
      b.life -= dt;
      if (b.homing && b.life > 1.4) {
        const ang = Math.atan2((p.y - 45) - b.y, p.x - b.x);
        b.vx += Math.cos(ang) * 260 * ebSpeedMult * dt;
        b.vy += Math.sin(ang) * 260 * ebSpeedMult * dt;
        const spd = Math.hypot(b.vx, b.vy);
        const maxHomingSpd = 280 * ebSpeedMult;
        if (spd > maxHomingSpd) { b.vx = (b.vx / spd) * maxHomingSpd; b.vy = (b.vy / spd) * maxHomingSpd; }
      }
      if (b.gravity) b.vy += b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if ((b.kind === 'rocket' || b.kind === 'mortar') && this.nextFxRandom() < 0.45) {
        this.particles.spawnSmoke(b.x, b.y, false, 6);
      }

      if (Math.abs(b.x - p.x) < pHalfW + b.r && b.y >= pTop - b.r && b.y <= p.y + 4 && !(b.kind === 'regress' && p.form === 'tadpole')) {
        if (b.kind === 'regress') { // W6-M8: regress light only transforms (dmg 0); passes through tadpoles
          enterForm(this, 'tadpole', { kind: 'enemy' });
          this.particles.spawnHitSparks?.(b.x, b.y, '#b6ff8a', 8);
          this.enemyBullets.splice(i, 1);
          continue;
        }
        if (b.kind === 'mortar' || b.kind === 'rocket' || b.kind === 'stalactite') {
          this.particles.spawnExplosion(b.x, b.y, 0.85);
          this.audio.playExplosion(false);
        }
        if (b.kind === 'ice') enterForm(this, 'frozen', { kind: 'enemy' });
        this.hurtPlayer(b.dmg, { heavy: b.kind === 'mortar' || b.kind === 'rocket' || b.kind === 'stalactite' });
        this.enemyBullets.splice(i, 1);
        continue;
      }

      if (b.y >= GROUND_Y) {
        if (b.kind === 'mortar' || b.kind === 'rocket' || b.kind === 'stalactite') {
          this.particles.spawnExplosion(b.x, GROUND_Y - 6, 0.85);
          this.audio.playExplosion(false);
          if (Math.abs(b.x - p.x) < 58 && Math.abs(GROUND_Y - p.y) < 58) this.hurtPlayer(14, { heavy: true });
        }
        this.enemyBullets.splice(i, 1);
        continue;
      }

      if (b.life <= 0 || b.x < this.camX - 80 || b.x > this.camX + VIEW_WIDTH + 100 || b.y < -80) {
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  _spawnBulletImpactRing(b) {
    const sizes = { P: 9, H: 11, S: 18, C: 16, HC: 15, PLASMA: 13, AQUA: 13, SPIT_BULLET: 16, LC: 14, G: 12, GR_MINI: 12 };
    const colors = { P: '#fff2a8', H: '#ffcf4d', C: '#8ff6ff', HC: '#8ff6ff', PLASMA: '#8ff6ff', AQUA: '#7dffd0', SPIT_BULLET: '#ff9ae8', LC: '#b8fbff', G: '#e0a8ff', GR_MINI: '#ffd24d' };
    if (b.kind === 'F' || b.kind === 'FS') return;
    this.particles.spawnImpactRing(b.x, b.y, colors[b.kind] || '#fff2a8', sizes[b.kind] || 10);
  }

  _updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      g.vy += this.gravity * 0.78 * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;

      let explode = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (!e) continue;
        if (Math.abs(g.x - e.x) < 42 && Math.abs(g.y - (e.y - e.h * 0.5)) < 48) {
          // W4-M3.3: goat cannon bowls through 1~2 small goats before blowing up
          if (g.isGoatCannon && (g.pierceLeft || 0) > 0 && !e.isMidBoss && !['mech', 'bunker', 'turret', 'ufo'].includes(e.type)) {
            if (!g.bowlHits) g.bowlHits = [];
            if (g.bowlHits.includes(e)) continue;
            g.bowlHits.push(e);
            g.pierceLeft -= 1;
            this._damageEnemy(e, 8, (Math.sign(g.vx) || 1) * 420, true, 'explosion');
            this.particles.spawnWoolPuff(g.x, g.y, 8);
            this.particles.addPopup(e.x, e.y - 96, g.bowlHits.length >= 2 ? 'STRIKE!!' : 'BOWL!', '#ffe94d', 1.1 + g.bowlHits.length * 0.15);
            tryMicroHitstop(this, 0.025);
            this.audio.playVehicleCrush();
            continue;
          }
          explode = true;
          break;
        }
      }
      if (!explode && this.boss.active && !this.boss.dead) {
        if (bossHitTest(this, g.x, g.y).hit) explode = true;
      }
      if (!explode && g.y >= GROUND_Y - 6) {
        g.y = GROUND_Y - 6;
        if (g.isGoatCannon && (g.pierceLeft || 0) > 0) {
          // Rolling bowling ball: stick to the ground and keep rolling forward
          g.vy = 0;
          g.vx *= Math.pow(0.55, dt);
          g.rolling = true;
          if (Math.abs(g.vx) < 90) explode = true;
          if (this.nextFxRandom() < chance60(0.3, dt)) this.particles.spawnDust(g.x, GROUND_Y, 1);
        } else if (g.kind === 'cannon' || g.bounces >= 1) explode = true;
        else { g.vy = -g.vy * 0.52; g.vx *= 0.72; g.bounces += 1; }
      }
      if (explode || g.fuse <= 0) {
        this._detonateExplosion(g.x, g.y, g.radius, g.dmg, true);
        if (g.isGoatCannon) {
          this.particles.spawnWoolPuff(g.x, g.y, 16);
          if (g.poisoned) {
            this.particles.spawnHitSparks(g.x, g.y, '#c855ff', 14);
            for (const e of this.enemies) {
              if (Math.hypot(e.x - g.x, (e.y - e.h * 0.5) - g.y) <= (g.radius || 90) + 35) {
                applyPoisonToEnemy(this, e);
              }
            }
            if (this.boss && this.boss.active && !this.boss.dead && Math.hypot(this.boss.x - g.x, (this.boss.y - 100) - g.y) <= (g.radius || 90) + 90) {
              applyPoisonToEnemy(this, this.boss);
            }
          }
        }
        this.hitStop = Math.max(this.hitStop, 0.025);
        this.grenades.splice(i, 1);
      }
    }
  }

  _updateKoGoats(dt) {
    for (let i = this.koGoats.length - 1; i >= 0; i--) {
      const k = this.koGoats[i];
      if (k.style) { this._updateKoGoatStyled(k, dt); if (k.life <= 0) this.koGoats.splice(i, 1); continue; }
      if (k.phys) {
        // P2: 三段物理 — 受惊停顿 / 抛物线+一次弹跳 / 躺地闪烁
        if (k.preFreeze > 0) { k.preFreeze = Math.max(0, k.preFreeze - dt); continue; }
        if (k.grounded) {
          k.blinkT += dt; k.life -= dt;
          k.vx *= Math.max(0, 1 - 10 * dt); k.x += k.vx * dt;
          if (k.life <= 0) this.koGoats.splice(i, 1);
          continue;
        }
        k.life -= dt;
        k.vy += this.gravity * 0.75 * dt;
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        k.rot += k.vrot * dt;
        if (typeof k.floorY === 'number' && k.y >= k.floorY && k.vy > 0) {
          if ((k.bounces || 0) < 1) {
            k.y = k.floorY; k.bounces = 1; k.vy = -k.vy * KO_BOUNCE_RESTITUTION; k.vx *= 0.55; k.vrot *= 0.4;
            this.particles.spawnDust(k.x, k.y + 22, 4);
          } else {
            k.y = k.floorY; k.grounded = true; k.vy = 0; k.vrot = 0; k.rot = Math.round(k.rot / Math.PI) * Math.PI; k.life = KO_GROUND_BLINK_SEC;
            this.particles.spawnDust(k.x, k.y + 22, 3);
          }
        }
        if (k.life <= 0) this.koGoats.splice(i, 1);
        continue;
      }
      k.life -= dt;
      k.vy += this.gravity * 0.75 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.rot += k.vrot * dt;
      if (k.life <= 0) this.koGoats.splice(i, 1);
    }
  }

  // W6-M4 S2: styled death animations (flame / explosion / electric / shotgun / helmet / burp / riddled / disintegrate / bubbled)
  _updateKoGoatStyled(k, dt) {
    k.age += dt;
    const fall = (spriteKey, vx, vy, vrot, life, kind) => {
      k.style = null; k.spriteKey = spriteKey; k.vx = vx; k.vy = vy; k.vrot = vrot; k.life = life;
      if (kind) k.kind = kind;
    };
    if (k.style === 'flame') {
      k.life -= dt;
      if (!k.turned && k.age >= k.turnAt) { k.turned = true; k.vx = -k.vx; }
      k.x += k.vx * dt;
      k.spriteKey = Math.floor(k.age * 8) % 2 === 0 ? 'm4_goat_burn_0' : 'm4_goat_burn_1';
      k.sparkT -= dt;
      if (k.sparkT <= 0) {
        k.sparkT = 0.06;
        this.particles.spawnFlamePuff(k.x + (this.nextFxRandom() - 0.5) * 20, k.y - 34, (this.nextFxRandom() - 0.5) * 50, -70 - this.nextFxRandom() * 40, 7);
        this.particles.spawnHitSparks(k.x, k.y - 40, '#ff9a2a', 2);
      }
      if (!k.spread && k.depth < 3) {
        for (const e of this.enemies) {
          if (e.isMidBoss || e.hp <= 0) continue;
          if (e.type === 'bunker' || e.type === 'turret' || e.type === 'ufo' || e.type === 'mech') continue;
          if (Math.abs(e.x - k.x) < 40 && Math.abs((e.y - 22) - k.y) < 60) {
            k.spread = true;
            this._flameChainDepth = k.depth + 1;
            try { this._damageEnemy(e, e.hp * 2 + 5, Math.sign(e.x - k.x) * 120, true, 'flame'); } finally { this._flameChainDepth = 0; }
            break;
          }
        }
      }
      if (k.age >= k.runTime) fall('goatCharred', Math.sign(k.vx) * 120, -320, (k.vx >= 0 ? 1 : -1) * 9, 1.2);
      return;
    }
    if (k.style === 'explosion') {
      k.life -= dt;
      k.rot += k.vrot * dt;
      if (k.sliding) {
        k.vx *= Math.max(0, 1 - 4 * dt);
        k.x += k.vx * dt;
        return;
      }
      if (k.charred) {
        // P2: 焦黑山羊尾随白烟
        k.smokeT = (k.smokeT || 0) - dt;
        if (k.smokeT <= 0) { k.smokeT = 0.06; this.particles.spawnSmoke(k.x, k.y, false, 6); }
      }
      k.vy += this.gravity * 0.75 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.y >= k.floorY && k.vy > 0) {
        k.y = k.floorY;
        if (k.bounces < 1) { k.bounces++; k.vy = -k.vy * 0.45; this.particles.spawnDust(k.x, k.y + 24, 4); }
        else { k.sliding = true; k.vy = 0; k.vrot = 0; k.rot = Math.round(k.rot / Math.PI) * Math.PI; k.life = 0.5; this.particles.spawnDust(k.x, k.y + 24, 4); }
      }
      return;
    }
    if (k.style === 'metal_shard') {
      // P2: 金属碎片 — 重力下落，在 floorY 弹跳 1 次并溅 2 颗火花
      k.life -= dt;
      k.vy += this.gravity * 0.75 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.rot += k.vrot * dt;
      if (k.y >= k.floorY && k.vy > 0) {
        k.y = k.floorY;
        if (k.bounces < 1) {
          k.bounces++; k.vy = -k.vy * 0.4; k.vx *= 0.65; k.vrot *= 0.5;
          this.particles.spawnHitSparks(k.x, k.y, '#ffd84d', 2);
        } else { k.vy = 0; k.vx *= Math.max(0, 1 - 8 * dt); k.vrot = 0; }
      }
      return;
    }
    if (k.style === 'electric') {
      k.life -= dt;
      const phase = Math.min(5, Math.floor(k.age / 0.1));
      k.spriteKey = phase % 2 === 0 ? 'm4_goat_xray' : 'goatFrizz';
      if (k.age >= k.flashTime) fall('goatCharred', 0, -120, 3, 0.9, 'electric_fall');
      return;
    }
    if (k.style === 'shotgun') {
      k.life -= dt;
      const t = Math.min(1, k.age / k.slideTime);
      k.x += k.slideDir * 420 * (1 - t) * dt;
      if (k.age >= k.slideTime) fall('goatKO', k.slideDir * 90, -200, k.slideDir * 6, 1.0);
      return;
    }
    if (k.style === 'riddled') {
      k.life -= dt;
      k.jx = (this.nextFxRandom() * 2 - 1) * 3;
      k.jy = (this.nextFxRandom() * 2 - 1) * 3;
      k.sparkT -= dt;
      if (k.sparkT <= 0) {
        k.sparkT = 0.08;
        k.sparkOff += 4;
        this.particles.spawnHitSparks(k.x + k.away * k.sparkOff, k.y - 30 + (this.nextFxRandom() - 0.5) * 30, '#ffcf4d', 3);
      }
      if (k.age >= k.riddleTime) {
        k.jx = 0; k.jy = 0; k.preDeath = false; k.flip = 1; k.h = undefined;
        fall('goatKO', k.fallVx, -220, k.away * 6, 1.0);
      }
      return;
    }
    if (k.style === 'disintegrate') {
      k.life -= dt;
      const prog = Math.min(1, k.age / k.dissolveTime);
      k.prog = prog;
      k.pxT -= dt;
      if (k.pxT <= 0 && prog < 1) {
        k.pxT = 0.025;
        for (let i = 0; i < 2; i++) {
          k.px.push({ x: k.x + (this.nextFxRandom() - 0.5) * 50, y: (k.y + 26 - 92) + 92 * prog, vy: -(40 + this.nextFxRandom() * 60), t: 0, s: 2 + Math.floor(this.nextFxRandom() * 3) });
        }
      }
      for (const q of k.px) { q.t += dt; q.y += q.vy * dt; }
      k.px = k.px.filter((q) => q.t < 0.45);
      return;
    }
    if (k.style === 'bubbled') {
      k.life -= dt;
      const t = Math.min(1, k.age / k.bubbleTime);
      k.y = k.baseY - 60 * t;
      k.x = k.baseX + Math.sin(k.age * 5) * 12;
      if (k.life <= 0 && !k.popped) {
        k.popped = true;
        this.particles.spawnHitSparks(k.x, k.y, '#8fe8ff', 10);
        for (let i = 0; i < 5; i++) this.particles.spawnBubble(k.x + (this.nextFxRandom() - 0.5) * 50, k.y + (this.nextFxRandom() - 0.5) * 40, 3);
      }
      return;
    }
    if (k.style === 'helmet') {
      k.life -= dt;
      k.rot += k.vrot * dt;
      if (!k.landed) {
        k.vy += this.gravity * 0.75 * dt;
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        if (k.y >= k.floorY + 8 && k.vy > 0) { k.landed = true; k.y = k.floorY + 8; k.vx = 0; k.vrot = 0; k.life = 0.6; }
      }
      return;
    }
    if (k.style === 'burp') {
      k.life -= dt;
      const t = k.age / k.maxLife;
      k.y = k.baseY - 40 * Math.min(1, t);
      k.x = k.baseX + Math.sin(k.age * 14) * 5;
      return;
    }
    k.style = null;
  }

  // W6-M8: single source of truth for the player's hit box (tadpole is small)
  _playerHurtBox() {
    const p = this.player;
    if (isBurrowed(this)) return { halfW: 0, top: p.y + 40, bottom: p.y + 40, scale: 1 };
    if (p.inSlug) { const hb = vehicleDef(this.slug.vehicleType).hurt; return { halfW: hb.halfW, top: p.y - hb.top, bottom: p.y + 4, scale: 1 }; }
    if (p.form === 'tadpole') return { halfW: 14, top: p.y - 32, bottom: p.y + 4, scale: 0.42 };
    return { halfW: 22, top: p.crouching ? p.y - 48 : p.y - 78, bottom: p.y + 4, scale: 1 };
  }

  // opts.heavy: explosion / cannon / boss move / charge hit. Only matters while riding a vehicle (3-cell durability).
  // R-08: explicit TIME UP penalty — deducts 1 life once and resets timer on respawn instead of loop-killing every 2.4s.
  _handleTimeUp() {
    if (this.debugGodMode || this.state !== 'playing') return;
    const p = this.player;
    this.banner = { title: 'TIME UP!!', sub: '倒计时耗尽！抓紧冲刺！', timer: 2.2 };
    this.particles?.addPopup(p.x, p.y - 108, 'TIME UP!!', '#ff4d4d', 1.6);
    if (p.form) exitForm(this, 'death');
    if (p.inSlug && this.slug.active) this._ejectFromSlug(true);
    p.shield = 0;
    p.invuln = 0;
    this.hurtPlayer(999);
    if (this.state === 'playing' && p.lives > 0) {
      this.timer = 60;
    }
  }

  hurtPlayer(dmg, opts = {}) {
    const p = this.player;
    if (this.debugGodMode || p.invuln > 0 || this.state !== 'playing') return;
    if (isBurrowed(this)) return;
    const fr = applyFormDamage(this, dmg);
    if (fr.handled) return;
    dmg = fr.dmg;

    if (p.inSlug && this.slug.active) {
      const chip = vehicleHurtChip(this, dmg, !!opts.heavy);
      if (chip <= 0) return;
      this.slug.hp -= chip;
      this.slug.flash = 0.14;
      this.slug.bounce = opts.heavy ? 10 : 6;
      p.invuln = 0.8;
      this.shake = Math.max(this.shake, 7);
      this.audio.playHitImpact('metal', 0);
      if (opts.heavy) this.audio.playShieldHit();
      this.particles.spawnHitSparks(p.x, p.y - 50, '#ffd86b', 10);
      tryMicroHitstop(this, VEHICLE_HIT_MICRO_HITSTOP);
      if (this.slug.hp <= 0) { this.slug.hp = 0; this._ejectFromSlug(true); }
      return;
    }

    // Energy Shield absorbs damage first!
    if (p.shield > 0) {
      p.shield -= dmg;
      p.invuln = 0.8;
      this.shake = Math.max(this.shake, 5);
      if (p.shield <= 0) {
        p.shield = 0;
        this.audio.playShieldBreak();
        this.particles.spawnHitSparks(p.x, p.y - 45, '#66f0ff', 14);
        this.particles.addPopup(p.x, p.y - 88, 'SHIELD BREAK!', '#66f0ff', 1.15);
      } else {
        this.audio.playShieldHit();
        this.particles.spawnHitSparks(p.x, p.y - 45, '#66f0ff', 8);
      }
      return;
    }

    // D1: Only frog body HP loss clears combo and counts toward damageTaken
    registerPlayerDamage(this, dmg);
    const prevHp = p.hp;
    if (dmg < 999 && getHpTierId(this) !== 'casual') dmg = Math.ceil(heartUnit(this, p) - 1e-6);
    p.hp -= dmg;
    p.invuln = 1.25;
    p.flash = 0.2;
    p.hurtAnim = 0.35;
    if (this.juice) this.juice.hurtFaceTimer = 0.4;
    this.shake = Math.max(this.shake, 8);
    // W4-M3.2: dramatic hurt — recoil hop backwards, freeze-frame, red edge pulse, heart HUD shatter
    if (!p.swinging) {
      p.vx = -p.facing * 180;
      if (p.onGround && !this.stage.swimMode) { p.vy = -180; p.onGround = false; }
    }
    this.hitStop = Math.max(this.hitStop, 0.04);
    this.hurtPulse = 0.25;
    this.hudHeartShake = 0.45;
    this._spawnHeartShards(Math.max(0, prevHp), Math.max(0, p.hp));
    this.audio.playFrogHurt();
    this.particles.spawnHitSparks(p.x, p.y - 45, '#ff4d4d', 10);

    if (p.hp <= 0) {
      if (p.form) exitForm(this, 'death');
      p.lives -= 1;
      if (p.lives > 0) {
        p.hp = p.maxHp;
        p.bombs = Math.max(p.bombs, 8);
        p.weapon = 'P';
        p.ammo = 0;
        p.invuln = 2.4;
        p.vy = -340;
        this.hudLivesFlash = LIVES_FLASH_SEC;
        this.particles.addPopup(p.x, p.y - 88, `剩余生命 ×${p.lives}！`, '#85ff70', 1.2);
      } else {
        p.hp = 0;
        p.deathAnim = 0;
        this.saveSystem?.flush?.();
        this.state = this.mode?.type === 'arcade' ? 'arcade_continue' : 'gameover';
        if (this.state === 'arcade_continue') { this.arcadeContinue = { timer: 10, elapsed: 0 }; this.banner = null; }
        this.audio.stopBgm();
        this.audio?.announce(this.state === 'arcade_continue' ? 'continue' : 'gameover');
      }
    }
  }

  _updateCamera(dt) {
    if (this.zoneCam) { this.camX = this.zoneCam.minX; return; } // hidden room: fixed camera, no camMinX ratchet
    // 触屏：玩家屏幕位置更靠右(0.40)，避免左手拇指(摇杆)盖住青蛙；桌面保持 0.34
    let targetCam = this.player.x - VIEW_WIDTH * (this.input?.touchMode ? 0.40 : 0.34);
    if (this.activeLockEncounter) {
      targetCam = this._getEffectiveLockCamX(this.activeLockEncounter);
    }
    targetCam = Math.max(this.camMinX, Math.min(this.camMaxX, targetCam));
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);
    if (this.camX > this.camMinX + 40 && !this.activeLockEncounter) {
      this.camMinX = Math.max(this.camMinX, this.camX - 180);
    }
  }

  // W3.0 Read-Only Playthrough Snapshot (strictly zero state mutation — for non-cheat verify_playthrough.py)
  getPlaythroughSnapshot() {
    const p = this.player || {};
    const b = this.boss || {};
    const m = this.mechanic || {};
    const camL = (this.camX || 0) - 80;
    const camR = (this.camX || 0) + VIEW_WIDTH + 180;
    const activePlats = this.getActivePlatforms ? this.getActivePlatforms() : (this.platforms || []);
    return {
      state: this.state,
      modeType: this.mode?.type || 'campaign',
      stageId: this.stage?.id || null,
      swimMode: Boolean(this.stage?.swimMode),
      stageIndex: this.stageIndex,
      stageLength: this.stageLength || WORLD_WIDTH,
      camX: Math.round(this.camX || 0),
      time: Math.round((this.time || 0) * 100) / 100,
      timer: Math.round((this.timer || 0) * 10) / 10,
      score: this.score || 0,
      powCount: this.powCount || 0,
      totalPows: (this.pows || []).length,
      debugGodMode: Boolean(this.debugGodMode),
      activeLock: Boolean(this.activeLockEncounter),
      route: describeRoute(this),
      zone: describeZone(this),
      player: {
        x: Math.round(p.x || 0),
        y: Math.round(p.y || 0),
        vx: Math.round(p.vx || 0),
        vy: Math.round(p.vy || 0),
        hp: Math.round(p.hp || 0),
        maxHp: Math.round(p.maxHp || 100),
        lives: p.lives ?? 0,
        shield: Math.round(p.shield || 0),
        weapon: p.weapon || 'P',
        ammo: p.ammo || 0,
        bombs: p.bombs || 0,
        onGround: Boolean(p.onGround),
        inSlug: Boolean(p.inSlug),
        invuln: Math.round((p.invuln || 0) * 100) / 100,
        facing: p.facing || 1,
        mouthKind: p.mouth?.kind || null,
        form: p.form || null,
        hurtBox: (() => { const hb = this._playerHurtBox(); return { halfW: hb.halfW, top: Math.round(hb.top) }; })(),
        formT: Math.round((p.formT || 0) * 100) / 100,
        formGas: Math.round(p.formData?.gas || 0),
        formTaps: p.formData?.taps || 0,
        formCd: Math.round((p.formCd || 0) * 100) / 100,
      },
      enemies: (this.enemies || [])
        .filter((e) => e.x >= camL && e.x <= camR)
        .map((e) => ({
          type: e.type,
          x: Math.round(e.x),
          y: Math.round(e.y),
          hp: Math.round(e.hp),
          aiState: e.aiState || 'idle',
          isMidBoss: Boolean(e.isMidBoss),
          frozenT: Math.round((e.frozenT || 0) * 100) / 100,
          cryo: Boolean(e.cryo),
        })),
      enemyBullets: (this.enemyBullets || [])
        .filter((eb) => eb.x >= camL && eb.x <= camR)
        .map((eb) => ({
          x: Math.round(eb.x),
          y: Math.round(eb.y),
          vx: Math.round(eb.vx || 0),
          vy: Math.round(eb.vy || 0),
          r: eb.r || 6,
        })),
      boss: {
        active: Boolean(b.active),
        dead: Boolean(b.dead),
        phase: b.phase || 1,
        x: Math.round(b.x || 0),
        y: Math.round(b.y || 0),
        hp: Math.round(b.hp || 0),
        maxHp: Math.round(b.maxHp || 1),
        state: b.state || 'idle',
        crackedTimer: Math.round((b.crackedTimer || 0) * 100) / 100,
        parts: (b.parts || []).map((p) => ({ id: p.id, hp: Math.round(p.hp), maxHp: p.maxHp, broken: p.broken })),
      },
      pows: (this.pows || [])
        .filter((pw) => pw.state === 'tied' && pw.x >= camL && pw.x <= camR + 240)
        .map((pw) => ({ x: Math.round(pw.x), y: Math.round(pw.y) })),
      props: (this.props || [])
        .filter((pr) => pr.alive && pr.x >= camL && pr.x <= camR)
        .map((pr) => ({ kind: pr.kind, x: Math.round(pr.x), y: Math.round(pr.y), w: pr.w || 40, h: pr.h || 50 })),
      hazards: (this.hazards || [])
        .filter((hz) => hz.x >= camL && hz.x <= camR)
        .map((hz) => ({ kind: hz.kind, x: Math.round(hz.x), y: Math.round(hz.y || GROUND_Y), w: hz.w || 60, active: Boolean(hz.active || hz.on) })),
      forms: {
        pickups: (this.pickups || []).filter((pk) => pk.kind === 'grow_bug' && pk.x >= camL - 1200 && pk.x <= camR + 1200).map((pk) => ({ kind: pk.kind, x: Math.round(pk.x), y: Math.round(pk.y) })),
        sources: (this.formSources || []).filter((s) => s.x >= camL - 1200 && s.x <= camR + 1200).map((s) => ({ kind: s.kind, x: Math.round(s.x), y: Math.round(s.y), r: Math.round((s.w || 60) / 2) })),
      },
      platforms: activePlats
        .filter((pl) => pl.x + pl.w >= camL && pl.x <= camR)
        .map((pl) => ({ x: Math.round(pl.x), y: Math.round(pl.y), w: Math.round(pl.w) })),
      mechanic: {
        segmentActive: Boolean(m.segmentActive || m.inWorm || m.bridgeFalling),
        wormState: m.wormState || null,
        stomachWallHp: m.stomachWall?.alive ? Math.round(m.stomachWall.hp || 0) : 0,
        stomachWallX: m.stomachWall?.alive ? Math.round(m.stomachWall.x || 0) : null,
        bridgeFalling: Boolean(m.bridgeFalling),
        inTunnel: Boolean(m.inTunnel),
        stampedeState: m.stampedeState || null,
        cartActive: m.cartState === 'active',
        cartStopped: Boolean(m.cartState === 'active' && m.mineDash?.stopped),
        cartNextObstacleDx: (() => {
          const c = m.mineDash;
          if (!c || m.cartState !== 'active') return null;
          let best = null;
          for (const ob of c.obstacles || []) {
            if (ob.hit) continue;
            if (c.dual && (ob.x < c.junction + 160 || (c.committed && ob.track !== c.track))) continue;
            const dx = ob.x - c.x;
            if (dx > -40 && (best === null || dx < best)) best = Math.round(dx);
          }
          return best;
        })(),
      },
      screensAlive: (this.envNarrative?.screens || []).filter((sc) => sc.alive && !sc.broken).map((sc) => ({ id: sc.id, x: Math.round(sc.x) })),
      summary: this.scoring?.lastSummary || null,
      saveStage: this.stage?.id ? (this.save?.stages?.[this.stage.id] || null) : null,
    };
  }

  // ==================== RENDERING ====================

  render() { renderGameWorld(this); }
}
