// P3a: touch landscape layout helpers (is-touch flag, gear menu, fullscreen/orientation attempt).
// Layout itself is CSS under body.is-touch; this file only flags the body and wires the gear panel.
import { canOfferGrassToEmperor } from './systems/narrative.js';
import { hasAbility } from './systems/frogAbilities.js';
import { IS_TOUCH_DEV } from './touchDetect.js';
import { initTouchCustom, startLayoutEdit } from './touchCustom.js';
import { installUpdateButton, currentCacheVersion } from './appUpdate.js';

const TOUCH_DEFAULTS_KEY = 'frogslug_touch_defaults_v1';
const STICK_HINT_KEY = 'frogslug_stick_hint_v1'; // 触屏浮摇杆首次引导已阅标记
const STICK_HINT_DURATION_SEC = 3.0;             // 新档 M1 战役浮摇杆虚影引导时长(s)
const BATTLE_STATES = new Set(['playing', 'paused']);

export function initTouchLayout() {
  if (!IS_TOUCH_DEV) return;
  document.body.classList.add('is-touch');
  initTouchCustom();

  const gear = document.getElementById('touch-gear');
  const panel = document.getElementById('touch-menu');
  const backdrop = document.getElementById('touch-menu-backdrop');
  const bar = document.querySelector('.bar-controls');
  if (panel && bar) {
    // MOVE (not clone) so existing click listeners keep working.
    Array.from(bar.querySelectorAll('[id^="btn-"]')).forEach((b) => panel.appendChild(b));
  }
  let pausedByMenu = false;
  const setOpen = (open, keepPaused) => {
    if (!panel || !backdrop) return;
    const g = window.__FROG_SLUG__;
    if (g && !keepPaused) {
      if (open && g.state === 'playing') { g.togglePause(); pausedByMenu = true; }
      else if (!open && pausedByMenu) { if (g.state === 'paused') g.togglePause(); pausedByMenu = false; }
    }
    panel.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
  };
  const isOpen = () => !!panel && panel.classList.contains('open');
  const swallow = (ev) => { ev.stopPropagation(); };
  [gear, panel, backdrop].forEach((el) => {
    if (!el) return;
    el.addEventListener('touchstart', swallow, { passive: true });
    el.addEventListener('mousedown', swallow);
    el.addEventListener('pointerdown', swallow);
  });
  if (gear) gear.addEventListener('click', (ev) => { ev.stopPropagation(); setOpen(!isOpen()); });
  if (backdrop) backdrop.addEventListener('click', (ev) => { ev.stopPropagation(); setOpen(false); });

  // Prevent PAUSE button inside open touch menu from resuming gameplay behind the open menu
  const pauseBtn = panel && panel.querySelector('#btn-pause');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', (ev) => {
      if (!isOpen()) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      pausedByMenu = false;
      setOpen(false, true);
      const g = window.__FROG_SLUG__;
      if (g && g.state === 'paused') g.togglePause();
      pauseBtn.blur();
    }, { capture: true });
  }

  // 重开本关（等价 R 键）
  if (panel) {
    const rb = document.createElement('button');
    rb.id = 'btn-restart-level'; rb.type = 'button'; rb.className = 'mini-btn';
    rb.textContent = '重开本关';
    rb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setOpen(false);
      const g = window.__FROG_SLUG__;
      if (g) g.input.justPressed.add('KeyR');
    });
    panel.appendChild(rb);
    // 按键布局：关菜单、保持暂停，进编辑模式；保存/取消后恢复
    const lb = document.createElement('button');
    lb.id = 'btn-layout'; lb.type = 'button'; lb.className = 'mini-btn';
    lb.textContent = '按键布局';
    lb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setOpen(false, true);
      startLayoutEdit(() => {
        const g = window.__FROG_SLUG__;
        if (g && pausedByMenu) { if (g.state === 'paused') g.togglePause(); pausedByMenu = false; }
      });
    });
    panel.appendChild(lb);
    // 更新游戏（清离线缓存后重新下载最新版）
    installUpdateButton(panel, () => setOpen(false));
  }

  // 战斗按钮显隐 + 上下文键 + 触屏首次默认（自瞄/连射开）+ E7 载具/冲撞低亮态与独立浮摇杆虚影
  const croakBtn = document.getElementById('tbtn-croak');
  const grassBtn = document.getElementById('tbtn-grass');
  const slugBtn = document.querySelector('#touch-controls .tbtn.slug');
  const ramBtn = document.querySelector('#touch-controls .tbtn.ram');
  const stickHint = document.createElement('div');
  stickHint.id = 'touch-stick-hint';
  stickHint.setAttribute('aria-hidden', 'true');
  stickHint.innerHTML = '<span>按住拖动</span>';
  document.body.appendChild(stickHint);
  let stickHintDone = false;
  try { stickHintDone = localStorage.getItem(STICK_HINT_KEY) === '1'; } catch (e) { stickHintDone = true; }
  let stickHintStart = 0;
  let defaultsDone = false;
  setInterval(() => {
    const g = window.__FROG_SLUG__;
    if (!g) return;
    if (!defaultsDone) {
      defaultsDone = true;
      let applied = false;
      try { applied = !!localStorage.getItem(TOUCH_DEFAULTS_KEY); } catch (e) { applied = true; }
      if (!applied) {
        try { localStorage.setItem(TOUCH_DEFAULTS_KEY, '1'); } catch (e) { /* ignore */ }
        g.autoAim = true; g.autoFire = true;
        if (g.saveSystem) { g.saveSystem.setSetting('autoAim', true); g.saveSystem.setSetting('autoFire', true); }
        const bf = document.getElementById('btn-autofire');
        if (bf) bf.textContent = '连射: 开';
        const ba = document.getElementById('btn-autoaim');
        if (ba) ba.textContent = '自瞄: 开';
      }
    }
    const inBattle = BATTLE_STATES.has(g.state);
    document.body.classList.toggle('not-battle', !inBattle);
    let owned = false;
    try { owned = hasAbility(g, 'sonic_croak'); } catch (e) { owned = false; }
    const croakOn = inBattle && g.state === 'playing' && owned && ((g.abilities && g.abilities.croakEnergy) || 0) >= 100;
    // 街机模式不支持重开（续关流程接管），隐藏按钮
    const rbtn = document.getElementById('btn-restart-level');
    if (rbtn) rbtn.style.display = (g.mode && g.mode.type === 'arcade') ? 'none' : '';
    let grassOn = false;
    try { grassOn = inBattle && !!canOfferGrassToEmperor(g); } catch (e) { grassOn = false; }
    if (croakBtn) croakBtn.classList.toggle('show', croakOn);
    if (grassBtn) grassBtn.classList.toggle('show', grassOn);
    const p = g.player;
    const s = g.slug;
    const nearSlug = Boolean(p && !p.form && s && s.active && !s.ram && Math.abs(p.x - s.x) < 95 && Math.abs(p.y - s.y) < 88);
    const slugReady = Boolean(inBattle && p && (p.inSlug || nearSlug));
    const ramReady = Boolean(inBattle && p && p.inSlug && s && s.active && !(g.vehicleRam && g.vehicleRam.cd > 0));
    if (slugBtn) slugBtn.classList.toggle('dim', !slugReady);
    if (ramBtn) ramBtn.classList.toggle('dim', !ramReady);
    // 独立浮摇杆虚影：仅新档 M1 战役前 3 秒显示，绝不修改 #touch-stick-base 透明度
    let showHint = false;
    if (!stickHintDone && g.state === 'playing' && g.stageIndex === 0 && (!g.mode || g.mode.type === 'campaign') && !document.body.classList.contains('touch-editing')) {
      const moved = Boolean(g.input && (g.input.left || g.input.right || g.input.up || g.input.downKey));
      if (!stickHintStart) stickHintStart = performance.now();
      if (moved || (performance.now() - stickHintStart) >= STICK_HINT_DURATION_SEC * 1000) {
        stickHintDone = true;
        try { localStorage.setItem(STICK_HINT_KEY, '1'); } catch (e) { /* ignore */ }
      } else {
        showHint = true;
      }
    }
    stickHint.classList.toggle('show', showHint);
  }, 100);

  // 全屏：首次触摸自动进；被系统/返回手势退出后，下次触摸再进；菜单里手动“退出全屏”后不再自动进。
  let userExited = false;
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const enterFs = () => {
    try {
      const el = document.documentElement;
      const p = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el, { navigationUI: 'hide' });
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
    try {
      const p = screen.orientation?.lock?.('landscape');
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  };
  const autoFs = () => { if (!userExited && !isFs()) enterFs(); };
  window.addEventListener('pointerdown', autoFs, true);
  window.addEventListener('touchstart', autoFs, true);

  if (panel) {
    const fb = document.createElement('button');
    fb.id = 'btn-fullscreen'; fb.type = 'button'; fb.className = 'mini-btn';
    const label = () => { fb.textContent = isFs() ? '退出全屏' : '全屏'; };
    fb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (isFs()) { userExited = true; (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); }
      else { userExited = false; enterFs(); }
    });
    document.addEventListener('fullscreenchange', label);
    document.addEventListener('webkitfullscreenchange', label);
    label();
    panel.appendChild(fb);

    // 画质档位 / 清除 lowperf 手动恢复入口（R-03）
    const qb = document.createElement('button');
    qb.id = 'btn-quality'; qb.type = 'button'; qb.className = 'mini-btn';
    const syncQualityLabel = () => {
      const p = window.__FROG_SLUG__?.perf;
      if (!p) { qb.textContent = '画质: 2x'; return; }
      qb.textContent = p.lowPerfFlag ? `画质: ${p.tier}x(重置)` : `画质: ${p.tier}x`;
    };
    qb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const gov = window.__FROG_SLUG__?.perfGovernor;
      if (!gov) return;
      if (gov.stats.lowPerfFlag || gov.stats.tierIndex >= 2) {
        gov.resetQuality();
      } else {
        gov.setTier(gov.stats.tierIndex + 1);
      }
      syncQualityLabel();
      fill();
    });
    panel.appendChild(qb);

    // 诊断行：版本 / 显示模式 / 全屏 / 视口 / 安全区 —— 真机截图即可定位白边、缓存等问题
    const diag = document.createElement('div');
    diag.id = 'touch-diag';
    panel.appendChild(diag);
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
    document.body.appendChild(probe);
    let ver = '';
    currentCacheVersion().then((v) => { ver = v; });
    // iPad audio fix: real-device check of unlock state / sample rate / output buffer / announcer format
    const audioDiag = () => {
      try {
        const a = window.__FROG_SLUG__ && window.__FROG_SLUG__.audio;
        if (!a) return '';
        const c = a.ctx;
        const ms = (x) => (x ? Math.round(x * 1000) : '?');
        const voices = Object.values(a._voiceLoadedFrom || {});
        const mp3 = voices.filter((u) => u.endsWith('.mp3')).length;
        return c ? ` · 声音 ${c.state} ${c.sampleRate}Hz 缓冲${ms(c.baseLatency)}/${ms(c.outputLatency)}ms BGM:${a.bgmBackend || '-'} 播报${mp3}mp3/${voices.length}` +
          ` 坏${Object.keys(a._voiceBad || {}).length} 复音峰${a.sfxPeak || 0}` : ' · 声音 未创建';
      } catch (e) { return ''; }
    };
    const mode = () => ['fullscreen', 'standalone', 'minimal-ui', 'browser'].find((m) => matchMedia(`(display-mode: ${m})`).matches) || '?';
    const perfDiag = () => {
      const p = window.__FROG_SLUG__?.perf;
      return p ? ` · 画质${p.tier}x${p.lowPerfFlag ? '(lowperf)' : ''}` : '';
    };
    const fill = () => {
      syncQualityLabel();
      const cs = getComputedStyle(probe);
      const sa = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((x) => parseInt(x, 10) || 0).join('/');
      const vv = window.visualViewport;
      diag.textContent = `版本 ${ver || '无缓存'} · ${mode()} · 全屏:${isFs() ? '是' : '否'} · ` +
        `视口 ${innerWidth}×${innerHeight}${vv ? ` (vv ${Math.round(vv.width)}×${Math.round(vv.height)}+${Math.round(vv.offsetTop)})` : ''} ` +
        `屏 ${screen.width}×${screen.height} @${devicePixelRatio} · 安全区 ${sa}` + perfDiag() + audioDiag();
    };
    gear && gear.addEventListener('click', () => setTimeout(fill, 50));
    fill();
  }
}
