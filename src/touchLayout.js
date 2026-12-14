// P3a: touch landscape layout helpers (is-touch flag, gear menu, fullscreen/orientation attempt).
// Layout itself is CSS under body.is-touch; this file only flags the body and wires the gear panel.
export function initTouchLayout() {
  const forced = /[?&]touch=1\b/.test(location.search);
  const coarse = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (!forced && !coarse) return;
  document.body.classList.add('is-touch');

  const gear = document.getElementById('touch-gear');
  const panel = document.getElementById('touch-menu');
  const backdrop = document.getElementById('touch-menu-backdrop');
  const bar = document.querySelector('.bar-controls');
  if (panel && bar) {
    // MOVE (not clone) so existing click listeners keep working.
    Array.from(bar.querySelectorAll('[id^="btn-"]')).forEach((b) => panel.appendChild(b));
  }
  const setOpen = (open) => {
    if (!panel || !backdrop) return;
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
