// P3a: touch landscape layout helpers (is-touch flag, gear menu, fullscreen/orientation attempt).
// Layout itself is CSS under body.is-touch; this file only flags the body and wires the gear panel.
import { canOfferGrassToEmperor } from './systems/narrative.js';
import { hasAbility } from './systems/frogAbilities.js';
import { IS_TOUCH_DEV } from './touchDetect.js';
import { installUpdateButton } from './appUpdate.js';

const TOUCH_DEFAULTS_KEY = 'frogslug_touch_defaults_v1';
const BATTLE_STATES = new Set(['playing', 'paused']);

export function initTouchLayout() {
  if (!IS_TOUCH_DEV) return;
  document.body.classList.add('is-touch');

  const gear = document.getElementById('touch-gear');
  const panel = document.getElementById('touch-menu');
  const backdrop = document.getElementById('touch-menu-backdrop');
  const bar = document.querySelector('.bar-controls');
  if (panel && bar) {
    // MOVE (not clone) so existing click listeners keep working.
    Array.from(bar.querySelectorAll('[id^="btn-"]')).forEach((b) => panel.appendChild(b));
  }
  let pausedByMenu = false;
  const setOpen = (open) => {
    if (!panel || !backdrop) return;
    const g = window.__FROG_SLUG__;
    if (g) {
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
    // 更新游戏（清离线缓存后重新下载最新版）
    installUpdateButton(panel, () => setOpen(false));
  }

  // 战斗按钮显隐 + 上下文键 + 触屏首次默认（自瞄/连射开）
  const croakBtn = document.getElementById('tbtn-croak');
  const grassBtn = document.getElementById('tbtn-grass');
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
  }, 100);

  // First touch: try fullscreen + landscape lock, once, silently.
  let tried = false;
  const tryOnce = () => {
    if (tried) return;
    tried = true;
    window.removeEventListener('pointerdown', tryOnce, true);
    window.removeEventListener('touchstart', tryOnce, true);
    try {
      const p = document.documentElement.requestFullscreen?.();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
    try {
      const p = screen.orientation?.lock?.('landscape');
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* ignore */ }
  };
  window.addEventListener('pointerdown', tryOnce, true);
  window.addEventListener('touchstart', tryOnce, true);
}
