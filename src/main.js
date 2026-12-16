import { loadAllAssets } from './assets.js';
import { startSetPiece, describeSetPieces, skipSetPiecesBefore } from './systems/setPieces.js';
import { commitRouteIfPassed, setPendingRoute, describeRoute } from './systems/routes.js';
import { InputManager } from './input.js';
import { ArcadeAudio } from './audio.js';
import { FrogSlugGame } from './game.js';
import { getLastHudRects } from './hud.js';
import { enterForm, exitForm, describeForm } from './systems/frogForms.js';
import { VIEW_WIDTH, VIEW_HEIGHT, GROUND_Y } from './constants.js';
import { VEHICLE_DEFS, vehicleDef, describeVehicle } from './systems/vehicles.js';
import { spawnSkit } from './systems/idleSkits.js';
import { breakBossPart, bossHitTest } from './bosses/bossParts.js';
import { initTouchLayout } from './touchLayout.js';
import { installDesktopUpdate } from './appUpdate.js';
import { IS_TOUCH_DEV } from './touchDetect.js';
import { installFontScale } from './render/fontScale.js';
import { createPerfGovernor, PERF_TIERS } from './perfGovernor.js';
import { applyHpTier, getHpTier, getHpTierId } from './systems/hpTier.js';

initTouchLayout();
installFontScale();

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const crtOverlay = document.getElementById('crt-overlay');
const btnAutoAim = document.getElementById('btn-autoaim');
const btnAutoFire = document.getElementById('btn-autofire');
const btnStages = document.getElementById('btn-stages');
const btnCrt = document.getElementById('btn-crt');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const btnDeskFs = document.getElementById('desk-fullscreen');
const btnDeskUpd = document.getElementById('desk-update');
const arcadeShell = document.getElementById('arcade-shell');
const topBarEl = document.querySelector('.top-bar');
const bottomBarEl = document.querySelector('.bottom-bar');

// Keep desktop 16:9 canvas strictly undistorted across all window heights/widths and wrap changes.
function syncDesktopLayout() {
  if (IS_TOUCH_DEV || !arcadeShell) return;
  const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
  document.body.classList.toggle('desktop-fs', fs);
  const maxOuterW = fs ? Math.max(320, window.innerWidth - 8) : Math.min(1440, Math.floor(window.innerWidth * 0.98));
  const maxOuterH = fs ? Math.max(220, window.innerHeight - 8) : Math.floor(window.innerHeight * 0.96);
  const border = 6;
  const calc = () => {
    const topH = topBarEl ? Math.ceil(topBarEl.getBoundingClientRect().height) : 38;
    const botH = bottomBarEl ? Math.ceil(bottomBarEl.getBoundingClientRect().height) : 36;
    const maxCanvasW = Math.max(320, maxOuterW - border);
    const maxCanvasH = Math.max(180, maxOuterH - topH - botH - border);
    let cw = maxCanvasW;
    let ch = (cw * 9) / 16;
    if (ch > maxCanvasH) {
      ch = maxCanvasH;
      cw = (ch * 16) / 9;
    }
    cw = Math.floor(cw);
    ch = Math.round((cw * 9) / 16);
    const frameW = Math.min(maxOuterW, Math.max(cw + border, Math.min(maxOuterW, 560)));
    arcadeShell.style.setProperty('--frame-w', `${frameW}px`);
    arcadeShell.style.setProperty('--canvas-w', `${cw}px`);
    arcadeShell.style.setProperty('--canvas-h', `${ch}px`);
  };
  calc();
  // Second pass handles cases where changing frame width causes top/bottom bars to wrap/unwrap.
  calc();
}

if (!IS_TOUCH_DEV) {
  syncDesktopLayout();
  window.addEventListener('resize', () => { syncDesktopLayout(); syncCanvasResolution(); });
  const syncFsLabel = () => {
    const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (btnDeskFs) btnDeskFs.textContent = fs ? '退出全屏' : '全屏';
    syncDesktopLayout();
    syncCanvasResolution();
  };
  document.addEventListener('fullscreenchange', syncFsLabel);
  document.addEventListener('webkitfullscreenchange', syncFsLabel);
  if (btnDeskFs) {
    btnDeskFs.addEventListener('click', () => {
      const fs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (fs) {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      } else {
        const el = document.documentElement;
        const p = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
        if (p && p.catch) p.catch(() => {});
      }
      btnDeskFs.blur();
      canvas.focus();
    });
  }
}

// Hi-DPI backing store: render the 960x540 logical view at the canvas' real on-screen pixel size
// (capped at 3x) instead of stretching a 960x540 bitmap, so text/UI/VFX stay sharp.
// P4 -> parity #2: touch devices render at up to 2.0x (GPU raster handles it); perfGovernor steps the cap down
// (2.0 -> 1.5 -> 1.0 -> 0.75) only when real frame rate drops. Desktop logic is unchanged (cap 3, floor 1, no governor).
const MAX_RENDER_SCALE = IS_TOUCH_DEV ? PERF_TIERS[0] : 3;
function naturalScale() {
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return 0;
  const visualW = document.body.classList.contains('force-landscape') ? rect.height : rect.width;
  return (visualW * (window.devicePixelRatio || 1)) / VIEW_WIDTH;
}
const governor = createPerfGovernor({
  enabled: IS_TOUCH_DEV,
  getNaturalScale: naturalScale,
  onChange: () => syncCanvasResolution(),
});
function syncCanvasResolution() {
  const nat = naturalScale();
  if (nat === 0) return;
  const cap = IS_TOUCH_DEV ? Math.min(MAX_RENDER_SCALE, governor.cap) : MAX_RENDER_SCALE;
  const scale = Math.max(IS_TOUCH_DEV ? 0.75 : 1, Math.min(cap, nat));
  const w = Math.round(VIEW_WIDTH * scale);
  const h = Math.round(VIEW_HEIGHT * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  // canvas resize resets context state; re-apply every frame (cheap)
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(w / VIEW_WIDTH, 0, 0, h / VIEW_HEIGHT, 0, 0);
}

function drawLoadingScreen(progress, label = '') {
  ctx.fillStyle = '#10151d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 32px Impact, Consolas, sans-serif';
  ctx.fillText('FROG SLUG · LOADING 8-MISSION ARCADE ROM', canvas.width / 2, canvas.height / 2 - 28);

  const bw = 440;
  const bx = (canvas.width - bw) / 2;
  const by = canvas.height / 2 + 4;
  ctx.strokeStyle = '#ffd84d';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, 24);
  ctx.fillStyle = '#7dff6b';
  ctx.fillRect(bx + 4, by + 4, Math.round((bw - 8) * progress), 16);

  ctx.fillStyle = '#b9c9dc';
  ctx.font = '700 13px Consolas, monospace';
  ctx.fillText(`${Math.round(progress * 100)}%  ${label}`, canvas.width / 2, by + 48);
}

async function boot() {
  drawLoadingScreen(0.05, 'Initializing 8-Biome Campaign...');
  const input = new InputManager(canvas);
  const audio = new ArcadeAudio();

  const assets = await loadAllAssets((prog, key) => {
    drawLoadingScreen(prog, key);
  });

  const game = new FrogSlugGame(canvas, assets, input, audio);
  window.__FROG_SLUG__ = game;
  document.body.classList.toggle('in-title', game.state === 'title');
  game.perf = governor.stats;
  game.perfGovernor = governor;

  const urlParams = new URLSearchParams(window.location.search);
  {
    // ?route=A|B pre-sets the lever (not a cheat: no debug API)
    const rp = String(urlParams.get('route') || '').toUpperCase();
    if (rp === 'A' || rp === 'B') game.routePref = rp;
  }
  if (urlParams.get('debug') === '1') {
    window.__FROG_DEBUG__ = {
      hudRects: getLastHudRects,
      accuracy() {
        const sc = game.scoring || {};
        const fired = sc.shotsFired || 0;
        const hit = sc.shotsHit || 0;
        return { fired, hit, acc: fired > 0 ? hit / fired : 0 };
      },
      eventLog() { return (game.eventLog || []).map((e) => ({ ...e })); },
      triggerSetPiece(id) {
        const sp = (game.setPieces || []).find((s) => s.id === id);
        return sp ? startSetPiece(game, sp) : false;
      },
      setPieces() { return describeSetPieces(game); },
      setRoute(k) { return setPendingRoute(game, String(k).toUpperCase()); },
      route() { return describeRoute(game); },
      setForm(kind) {
        if (!kind) exitForm(game, 'debug');
        else enterForm(game, String(kind), { kind: 'debug' });
        return describeForm(game);
      },
      form() { return describeForm(game); },
      // W6-M7: swap the stage's vehicle for `type` next to the player and board it (test helper)
      setVehicle(type, opts = {}) {
        if (!VEHICLE_DEFS[type]) return null;
        const s = game.slug;
        const p = game.player;
        if (p.inSlug) game._ejectFromSlug(false);
        s.vehicleType = type;
        s.active = true;
        s.hp = s.maxHp;
        s.cannonAmmo = 16;
        s.ejectCd = 0;
        s.fireAnim = 0;
        s.flash = 0;
        s.sp = null;
        s.ram = null;
        s.x = opts.x ?? p.x;
        s.y = ['flight', 'hover'].includes(vehicleDef(type).move) ? GROUND_Y - 12 : GROUND_Y;
        if (opts.board !== false) game._boardSlug();
        return describeVehicle(game);
      },
      vehicle() { return describeVehicle(game); },
      teleport(x) {
        const targetX = Math.max(40, Math.min(game.camMaxX + 900, Number(x) || 0));
        commitRouteIfPassed(game, targetX); // before marking encounters, so route B acts get flagged too
        game.activeLockEncounter = null;
        game.enemies = [];
        game.pendingSpawns = [];
        for (const enc of game.encounters) {
          if (enc.triggerX < targetX - 200 && !enc.isBossZone) {
            enc.triggered = true;
            enc.cleared = true;
          }
        }
        skipSetPiecesBefore(game, targetX);
        game.player.x = targetX;
        const nextCam = Math.max(0, Math.min(game.camMaxX, targetX - 260));
        game.camX = nextCam;
        game.camMinX = nextCam;
        return { x: game.player.x, camX: game.camX };
      },
      spawnEnemy(type, x, y, opts = {}) {
        const prevLen = game.enemies.length;
        game._spawnEnemy({
          type,
          x,
          y: y ?? 468,
          isMidBoss: !!opts.isMidBoss,
          midBossHp: opts.hp,
          midBossName: opts.midBossName || '',
          spawnType: opts.spawnType,
          parachute: !!opts.parachute,
          swim: !!opts.swim,
          cryo: !!opts.cryo,
          exactPos: true,
          discovered: !opts.alert, // W6-M4 S3: debug spawns skip the startle unless {alert:true}
        });
        const enemy = game.enemies[prevLen] || game.enemies[game.enemies.length - 1];
        if (enemy && opts) {
          if (typeof opts.hp === 'number') {
            enemy.hp = opts.hp;
            enemy.maxHp = opts.hp;
          }
          if (opts.aiState) enemy.aiState = opts.aiState;
        }
        return enemy;
      },
      spawnSkit(kind, x) { // W6-M4 S4: spawn an idle skit (props -> game.skitProps, goats tagged e.skit)
        return spawnSkit(game, kind, Number(x) || 0);
      },
      spawnEnemyBullet(x, y, vx, vy, dmg = 14, kind = 'bullet') {
        const bullet = { kind, x, y, vx, vy, r: 6, dmg, life: 3.0 };
        game.enemyBullets.push(bullet);
        return bullet;
      },
      setStage(i) {
        game.goToStage(Number(i) || 0, false);
        return { stageIndex: game.stageIndex, id: game.stage.id };
      },
      godMode(enabled) {
        game.debugGodMode = !!enabled;
        return game.debugGodMode;
      },
      fastForward(seconds) {
        const dt = 1 / 60;
        const steps = Math.max(1, Math.round((Number(seconds) || 0) * 60));
        for (let s = 0; s < steps; s++) {
          game.update(dt);
          input.endFrame();
        }
        return { steps, time: game.time, state: game.state };
      },
      showBossParts(on) { game._showBossParts = on === undefined ? !game._showBossParts : !!on; return game._showBossParts; },
      breakBossPart(id) { return breakBossPart(game, String(id), 'debug'); },
      bossParts() { return (game.boss?.parts || []).map((p) => ({ ...p, box: p.box.slice(), anchor: p.anchor.slice(), moves: p.moves.slice(), debris: p.debris.slice() })); },
      bossHitTest(x, y) { const r = bossHitTest(game, x, y); return { hit: r.hit, part: r.part ? r.part.id : null }; },
      setNextRoll(val) {
        game._debugNextRoll = val === null || val === undefined ? null : Number(val);
      },
      setSeed(n) {
        game._debugSeed = n === null || n === undefined ? null : (Number(n) >>> 0);
      },
    };
  }

  // UI Bezel Buttons (initialized from persisted save.settings)
  const settings = game.save?.settings || {};
  // CRT scanlines now default OFF; one-time migration for saves that persisted the old default (crt: true)
  if (!settings.crtDefaultOff) {
    game.saveSystem.setSetting('crt', false);
    game.saveSystem.setSetting('crtDefaultOff', true);
  }
  let crtOn = Boolean(game.save?.settings?.crt);
  crtOverlay.classList.toggle('crt-on', crtOn);
  btnCrt.textContent = crtOn ? 'CRT: ON' : 'CRT: OFF';

  const initialMuted = Boolean(settings.mute);
  audio.setMuted(initialMuted);
  btnMute.textContent = initialMuted ? 'SFX: OFF' : 'SFX: ON';

  if (btnAutoAim) {
    btnAutoAim.textContent = game.autoAim ? '自瞄: 开' : '自瞄: 关';
  }
  const btnKeys = document.getElementById('btn-keys');
  const hintMove = document.getElementById('hint-move');
  const hintJump = document.getElementById('hint-jump');
  const applyKeyScheme = (scheme) => {
    const v = scheme === 'simple' ? 'simple' : 'classic';
    game.input.keyScheme = v;
    if (btnKeys) btnKeys.textContent = v === 'simple' ? '键位: 简易' : '键位: 经典';
    if (hintMove) hintMove.textContent = v === 'simple' ? '移动跳' : '移动/瞄准';
    if (hintJump) hintJump.style.display = v === 'simple' ? 'none' : '';
    return v;
  };
  const touchRun = document.body.classList.contains('is-touch');
  // #10: touch runs are always classic (stick-up must aim, not jump); saved desktop preference untouched
  applyKeyScheme(touchRun ? 'classic' : settings.keyScheme);
  if (btnKeys && touchRun) btnKeys.style.display = 'none';
  if (btnKeys) {
    btnKeys.addEventListener('click', () => {
      const v = applyKeyScheme(game.input.keyScheme === 'simple' ? 'classic' : 'simple');
      game.saveSystem.setSetting('keyScheme', v);
      btnKeys.blur();
      canvas.focus();
    });
  }
  const btnHpTier = document.getElementById('btn-hptier');
  const syncHpTierBtn = () => {
    if (btnHpTier) btnHpTier.textContent = '血量: ' + getHpTier(game).label;
  };
  applyHpTier(game);
  syncHpTierBtn();
  if (btnHpTier) {
    btnHpTier.addEventListener('click', () => {
      const order = ['casual', 'standard', 'arcade'];
      const next = order[(order.indexOf(getHpTierId(game)) + 1) % order.length];
      game.hpTierOverride = null;
      game.saveSystem.setSetting('hpTier', next);
      applyHpTier(game, { fromUserToggle: true });
      syncHpTierBtn();
      btnHpTier.blur();
      canvas.focus();
    });
  }
  if (btnAutoFire) {
    btnAutoFire.textContent = game.autoFire ? '连射: 开' : '连射: 关';
  }

  btnCrt.addEventListener('click', () => {
    crtOn = !crtOn;
    crtOverlay.classList.toggle('crt-on', crtOn);
    btnCrt.textContent = crtOn ? 'CRT: ON' : 'CRT: OFF';
    game.saveSystem.setSetting('crt', crtOn);
    btnCrt.blur();
  });

  btnMute.addEventListener('click', () => {
    audio.ensureContext();
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    game.saveSystem.setSetting('mute', muted);
    btnMute.blur();
  });

  btnPause.addEventListener('click', () => {
    game.togglePause();
    btnPause.blur();
  });

  if (btnStages) {
    btnStages.addEventListener('click', () => {
      game.returnToTitle();
      btnStages.blur();
    });
  }

  if (btnAutoAim) {
    btnAutoAim.addEventListener('click', () => {
      game.autoAim = !game.autoAim;
      btnAutoAim.textContent = game.autoAim ? '自瞄: 开' : '自瞄: 关';
      game.saveSystem.setSetting('autoAim', game.autoAim);
      btnAutoAim.blur();
      canvas.focus();
    });
  }

  if (btnAutoFire) {
    btnAutoFire.addEventListener('click', () => {
      game.autoFire = !game.autoFire;
      btnAutoFire.textContent = game.autoFire ? '连射: 开' : '连射: 关';
      game.saveSystem.setSetting('autoFire', game.autoFire);
      btnAutoFire.blur();
      canvas.focus();
    });
  }

  // Auto-pause active gameplay and suspend audio on tab hide (and desktop window blur).
  // Touch devices (e.g. iPadOS Chrome/Safari WKWebView) emit spurious window.blur during edge touches,
  // notifications, system gestures, and browser bar transitions while still visible, so touch only
  // auto-pauses when actually backgrounded (visibilityState === 'hidden').
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      game.pauseForBackground();
      game.saveSystem?.flush?.();
    }
  });
  if (!IS_TOUCH_DEV) {
    installDesktopUpdate(btnDeskUpd);
    window.addEventListener('blur', () => {
      if (game.state === 'playing') {
        game.pauseForBackground();
      }
    });
  }

  let lastTs = performance.now();
  let consecutiveFrameErrors = 0;
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    governor.sample(ts);

    let ok = false;
    try {
      game.update(dt);
      document.body.classList.toggle('in-title', game.state === 'title');
      syncCanvasResolution();
      game.render();
      ok = true;
      consecutiveFrameErrors = 0;
    } finally {
      input.endFrame();
      if (!ok) consecutiveFrameErrors += 1;
      if (consecutiveFrameErrors < 30) {
        requestAnimationFrame(frame);
      }
    }
  }
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  ctx.fillStyle = '#200a0a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ff6b6b';
  ctx.font = '700 18px Consolas, monospace';
  ctx.fillText(`LOAD ERROR: ${err.message}`, 32, 60);
});
