// T5: Game Feel & Juice — Weapon Recoil/Shake, Tiered Hitstop, Real-dt SlowMo & CamZoom, Frog Expressions, Grandpa Quotes

export const RECOIL_MIN_AIM_X = 0.15; // 水平瞄准分量低于此阈值（朝天/朝地）时不施加水平后坐力

export const WEAPON_JUICE = {
  // recoilX: legacy pixel value (kept for reference); recoilImp: W4-M1 velocity impulse (px/s); kick: visual gun kick 0..1
  P: { shake: 0.8, recoilX: 0, recoilImp: 0, kick: 0.35, flash: 0 },
  H: { shake: 2.2, recoilX: 1, recoilImp: 55, kick: 0.55, flash: 0 },
  S: { shake: 5.5, recoilX: 4, recoilImp: 230, kick: 1.0, flash: 0 },
  R: { shake: 6.5, recoilX: 10, recoilImp: 300, kick: 1.0, flash: 0 },
  L: { shake: 2.2, recoilX: 0, recoilImp: 0, kick: 0.4, flash: 0 },
  F: { shake: 0.8, recoilX: 0, recoilImp: 0, kick: 0.3, flash: 0 },
  C: { shake: 1.5, recoilX: 0, recoilImp: 40, kick: 0.6, flash: 0.08 },
  G: { shake: 2.5, recoilX: 2, recoilImp: 90, kick: 0.7, flash: 0 },
  FS: { shake: 6.0, recoilX: 5, recoilImp: 250, kick: 1.0, flash: 0 },
  LC: { shake: 1.8, recoilX: 0, recoilImp: 30, kick: 0.6, flash: 0.06 },
  GR: { shake: 6.5, recoilX: 9, recoilImp: 280, kick: 1.0, flash: 0 },
  HC: { shake: 2.8, recoilX: 2, recoilImp: 90, kick: 0.7, flash: 0.04 },
};

export const HITSTOP_TIERS = {
  NORMAL: 0,
  NORMAL_KILL: 0.018,
  HEAVY_HIT: 0.026,
  ELITE: 0.05,
  MIDBOSS: 0.12,
  BOSS_FINAL: 0.25,
};

// P1: Boss 破甲高光镜头参数
export const BOSS_PART_BREAK_HITSTOP_SEC = 0.08;  // 破甲顿帧时长(s)
export const BOSS_PART_BREAK_SLOWMO_SCALE = 0.42; // 破甲轻慢动作倍率
export const BOSS_PART_BREAK_SLOWMO_SEC = 0.22;   // 破甲轻慢动作实时间时长(s)
export const BOSS_PART_BREAK_ZOOM = 1.045;        // 破甲瞬间微推镜头倍率
export const BOSS_PART_BREAK_ZOOM_SEC = 0.32;     // 破甲微推镜头时长(s)
export const GRANDPA_QUOTES = [
  '孩子，我年轻时也是陆战蛙！',
  '那头羊吃了我的假牙！',
  '小心，山羊会爬墙！',
  '给爷爷留两只烤全羊！',
  '蛙村的池塘还等着咱们！',
  '谢谢你！拿好这把好家伙！',
  '我差点被山羊剃光头！',
  '你的舌头比爷爷当年还长！',
  '山羊大帝其实是个吃货！',
  '别忘了去高台救其他老伙计！',
  '哇哈哈，山羊全吓跑啦！',
  '年轻人火力真猛啊！',
  '这绳子勒得我腰都酸了！',
  '帮我把那只羊的胡子扯掉！',
  '蛙村铁匠铺就靠你重建了！',
  '刚才那只羊居然想啃我拐杖！',
  '冲啊！把池塘抢回来！',
  '小心头顶，别被羊角顶着！',
  '这把枪我藏在胡子里好久了！',
  '回家请你喝最新鲜的蝌蚪汤！',
];

export function createJuiceState() {
  return {
    slowMoTimer: 0,
    zoomTimer: 0,
    zoomTarget: 1.0,
    zoomFocusX: null,
    zoomFocusY: null,
    screenFlash: 0,
    hurtFaceTimer: 0,
    grinFaceTimer: 0,
  };
}

export function applyWeaponJuice(game, weaponKey) {
  const cfg = WEAPON_JUICE[weaponKey] || WEAPON_JUICE.P;
  if (cfg.shake > 0) game.shake = Math.max(game.shake, cfg.shake);
  const p = game.player;
  if (p && !p.inSlug) {
    // W4-M1: recoil is a velocity impulse (smoothly damped in _updatePlayer), projected by horizontal aim component
    if (cfg.recoilImp > 0) {
      const horizRecoil = Math.abs(p.aimX || 0) > RECOIL_MIN_AIM_X ? -p.aimX * cfg.recoilImp : 0;
      if (horizRecoil) p.recoilVx = horizRecoil;
    }
    p.kickVisual = Math.max(p.kickVisual || 0, cfg.kick || 0);
    p.fireAnim = 0.28; // W6-M4 S1: read-only 'recently fired' timer for the render layer
  }
  if (cfg.flash > 0 && game.juice) {
    game.juice.screenFlash = Math.max(game.juice.screenFlash, cfg.flash);
  }
}

// W4-M1: Micro hitstop for heavy hits / normal kills, rate-limited (>= 0.12s) so machine-gun spray never stutters.
export const MICRO_HITSTOP_MIN_GAP = 0.12;
export function tryMicroHitstop(game, dur) {
  if (!(dur > 0)) return false;
  const now = game.time || 0;
  if (now - (game._lastMicroHitstopAt ?? -99) < MICRO_HITSTOP_MIN_GAP) return false;
  game._lastMicroHitstopAt = now;
  game.hitStop = Math.max(game.hitStop || 0, dur);
  return true;
}

export function triggerBossIntroZoom(game) {
  if (!game.juice) return;
  game.juice.zoomTarget = 0.9;
  game.juice.zoomTimer = 1.0;
  game.juice.zoomFocusX = null;
  game.juice.zoomFocusY = null;
}

export function triggerBossFinalHit(game) {
  if (!game.juice) return;
  game.hitStop = Math.max(game.hitStop, HITSTOP_TIERS.BOSS_FINAL);
  game.timeScale = 0.25;
  game.juice.slowMoTimer = 0.6;
  game.juice.zoomTarget = 1.15;
  game.juice.zoomTimer = 0.85;
  if (game.boss) {
    game.juice.zoomFocusX = game.boss.x - game.camX;
    game.juice.zoomFocusY = game.boss.y - 110;
  }
}

export function triggerBossPartBreakJuice(game, worldX, worldY) {
  if (!game?.juice) return;
  game.hitStop = Math.max(game.hitStop || 0, BOSS_PART_BREAK_HITSTOP_SEC);
  // 不覆盖已激活的更强 Boss 终结慢动作
  if (game.juice.slowMoTimer < BOSS_PART_BREAK_SLOWMO_SEC) {
    game.timeScale = Math.min(game.timeScale || 1.0, BOSS_PART_BREAK_SLOWMO_SCALE);
    game.juice.slowMoTimer = BOSS_PART_BREAK_SLOWMO_SEC;
  }
  if (game.juice.zoomTimer < BOSS_PART_BREAK_ZOOM_SEC) {
    game.juice.zoomTarget = BOSS_PART_BREAK_ZOOM;
    game.juice.zoomTimer = BOSS_PART_BREAK_ZOOM_SEC;
    game.juice.zoomFocusX = worldX - (game.camX || 0);
    game.juice.zoomFocusY = worldY;
  }
  game.juice.screenFlash = Math.max(game.juice.screenFlash || 0, 0.07);
}
export function pickGrandpaQuote(game) {
  const idx = Math.floor(game.nextRandom() * GRANDPA_QUOTES.length);
  return GRANDPA_QUOTES[idx];
}

export function updateJuice(game, rawDt) {
  const j = game.juice;
  if (!j) return;

  if (j.screenFlash > 0) j.screenFlash = Math.max(0, j.screenFlash - rawDt);
  if (j.hurtFaceTimer > 0) j.hurtFaceTimer = Math.max(0, j.hurtFaceTimer - rawDt);
  if (j.grinFaceTimer > 0) j.grinFaceTimer = Math.max(0, j.grinFaceTimer - rawDt);

  // Real-time slow-motion countdown (unaffected by timeScale!)
  if (j.slowMoTimer > 0) {
    j.slowMoTimer -= rawDt;
    if (j.slowMoTimer <= 0) {
      j.slowMoTimer = 0;
      game.timeScale = 1.0;
    }
  } else {
    game.timeScale = 1.0;
  }

  // Camera zoom countdown & smooth interpolation
  if (j.zoomTimer > 0) {
    j.zoomTimer -= rawDt;
    if (j.zoomTimer <= 0) {
      j.zoomTimer = 0;
      j.zoomTarget = 1.0;
    }
  } else {
    j.zoomTarget = 1.0;
  }
  game.camZoom += (j.zoomTarget - game.camZoom) * Math.min(1, rawDt * 8);
  if (Math.abs(game.camZoom - 1.0) < 0.002 && j.zoomTarget === 1.0) {
    game.camZoom = 1.0;
  }

  // Update player facial expression state
  const p = game.player;
  if (p) {
    if (game.state === 'victory_seq' || game.state === 'victory') p.face = 'victory';
    else if (j.hurtFaceTimer > 0) p.face = 'hurt';
    else if (j.grinFaceTimer > 0) p.face = 'grin';
    else if (p.hp < p.maxHp * 0.3) p.face = 'sweat';
    else p.face = 'normal';
  }
}

export function renderFrogFaceOverlay(ctx, game, sx) {
  const p = game.player;
  if (!p || p.inSlug || !p.face || p.face === 'normal') return;

  const headX = sx + p.facing * 6;
  const headY = p.y - (p.crouching ? 50 : 66);

  ctx.save();
  if (p.face === 'sweat') {
    // Blue cartoon sweat drop
    ctx.fillStyle = '#5ce1ff';
    ctx.strokeStyle = '#0c2a3a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(headX - p.facing * 14, headY - 12);
    ctx.quadraticCurveTo(headX - p.facing * 19, headY - 2, headX - p.facing * 14, headY + 1);
    ctx.quadraticCurveTo(headX - p.facing * 9, headY - 2, headX - p.facing * 14, headY - 12);
    ctx.fill();
    ctx.stroke();
  } else if (p.face === 'hurt') {
    // X X eyes
    ctx.strokeStyle = '#140808';
    ctx.lineWidth = 2.5;
    for (const ox of [-4, 5]) {
      const ex = headX + ox * p.facing;
      const ey = headY - 2;
      ctx.beginPath();
      ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 3, ey + 3);
      ctx.moveTo(ex + 3, ey - 3); ctx.lineTo(ex - 3, ey + 3);
      ctx.stroke();
    }
  } else if (p.face === 'grin') {
    // Big cheerful white grin
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#181810';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(headX + p.facing * 4, headY + 6, 7, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.face === 'victory') {
    // Playful victory tongue
    ctx.fillStyle = '#ff6ea8';
    ctx.strokeStyle = '#4a0c24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(headX + p.facing * 9, headY + 10, 5, 7, 0.2 * p.facing, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
